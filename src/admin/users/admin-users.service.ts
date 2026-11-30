import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from "@nestjs/common";
import type { AuthUser } from "../../auth/auth.types.js";
import { hashPassword } from "../../auth/password.js";
import { generateTemporaryPassword } from "../../auth/temporary-password.js";
import { Prisma } from "../../generated/prisma/client.js";
import { PrismaService } from "../../prisma/prisma.service.js";
import { CreateUserDto, UpdateUserDto } from "./dto/user.dto.js";
import { removesAdminAccess, selfChangeError } from "./user-rules.js";

const select = {
  id: true,
  email: true,
  name: true,
  role: true,
  active: true,
  mustChangePassword: true,
  lastLoginAt: true,
  createdAt: true,
} satisfies Prisma.UserSelect;

type Row = Prisma.UserGetPayload<{ select: typeof select }>;

function toDto(row: Row) {
  return {
    id: row.id,
    email: row.email,
    name: row.name,
    role: row.role,
    active: row.active,
    mustChangePassword: row.mustChangePassword,
    lastLoginAt: row.lastLoginAt ? row.lastLoginAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
  };
}

@Injectable()
export class AdminUsersService {
  private readonly logger = new Logger(AdminUsersService.name);

  constructor(private readonly prisma: PrismaService) {}

  async list() {
    const rows = await this.prisma.user.findMany({
      orderBy: [{ active: "desc" }, { role: "asc" }, { name: "asc" }],
      select,
    });
    return rows.map(toDto);
  }

  async get(id: string) {
    const row = await this.prisma.user.findUnique({ where: { id }, select });
    if (!row) throw new NotFoundException("User not found.");
    return toDto(row);
  }

  // Creates the account with a random temporary password, returned once. It is
  // never stored or logged in readable form.
  async create(dto: CreateUserDto, actor: AuthUser) {
    const taken = () =>
      new ConflictException("A user with that email address already exists.");

    const existing = await this.prisma.user.findUnique({
      where: { email: dto.email },
      select: { id: true },
    });
    if (existing) throw taken();

    const temporaryPassword = generateTemporaryPassword();
    try {
      const row = await this.prisma.user.create({
        data: {
          email: dto.email,
          name: dto.name,
          role: dto.role,
          passwordHash: await hashPassword(temporaryPassword),
          mustChangePassword: true,
        },
        select,
      });
      this.logger.log(`${actor.email} added ${dto.role} ${dto.email}`);
      return { user: toDto(row), temporaryPassword };
    } catch (error) {
      // Two people adding the same email at the same moment.
      if ((error as { code?: string }).code === "P2002") throw taken();
      throw error;
    }
  }

  async update(id: string, dto: UpdateUserDto, actor: AuthUser) {
    const current = await this.prisma.user.findUnique({
      where: { id },
      select: { role: true, active: true },
    });
    if (!current) throw new NotFoundException("User not found.");

    const change = { role: dto.role, active: dto.active };

    const selfError = selfChangeError(actor.id, id, current, change);
    if (selfError) throw new BadRequestException(selfError);

    if (removesAdminAccess(current, change)) {
      const others = await this.prisma.user.count({
        where: { role: "admin", active: true, id: { not: id } },
      });
      if (others === 0) {
        throw new BadRequestException(
          "There must always be at least one active administrator.",
        );
      }
    }

    const data: Prisma.UserUpdateInput = {};
    if (dto.name !== undefined) data.name = dto.name;
    if (dto.role !== undefined) data.role = dto.role;
    if (dto.active !== undefined) data.active = dto.active;
    if (Object.keys(data).length === 0) {
      throw new BadRequestException("Nothing to change.");
    }

    await this.prisma.user.update({ where: { id }, data });
    if (dto.active === false) {
      await this.prisma.session.deleteMany({ where: { userId: id } });
    }

    this.logger.log(`${actor.email} updated user ${id}`);
    return this.get(id);
  }

  // A new temporary password, returned once. It ends every session of that
  // person and makes them choose a new password at their next sign-in.
  async resetPassword(id: string, actor: AuthUser) {
    if (id === actor.id) {
      throw new BadRequestException(
        "Use My account to change your own password.",
      );
    }
    const exists = await this.prisma.user.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!exists) throw new NotFoundException("User not found.");

    const temporaryPassword = generateTemporaryPassword();
    await this.prisma.user.update({
      where: { id },
      data: {
        passwordHash: await hashPassword(temporaryPassword),
        mustChangePassword: true,
      },
    });
    await this.prisma.session.deleteMany({ where: { userId: id } });

    this.logger.log(`${actor.email} reset the password of user ${id}`);
    return { user: await this.get(id), temporaryPassword };
  }

  // Only deactivated people can be deleted, which also keeps the last
  // administrator safe.
  async remove(id: string, actor: AuthUser) {
    if (id === actor.id) {
      throw new BadRequestException("You cannot delete your own account.");
    }
    const row = await this.prisma.user.findUnique({
      where: { id },
      select: { active: true },
    });
    if (!row) throw new NotFoundException("User not found.");
    if (row.active) {
      throw new BadRequestException(
        "Deactivate this person before deleting them.",
      );
    }

    await this.prisma.user.delete({ where: { id } });
    this.logger.log(`${actor.email} deleted user ${id}`);
  }
}
