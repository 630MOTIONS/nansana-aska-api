import { Injectable, Logger, NotFoundException } from "@nestjs/common";
import type { AuthUser } from "../../auth/auth.types.js";
import { Prisma } from "../../generated/prisma/client.js";
import { PrismaService } from "../../prisma/prisma.service.js";
import { ListEnquiriesDto } from "./dto/enquiry.dto.js";
import { previewOf } from "./preview.js";

const DEFAULT_PAGE_SIZE = 20;

const select = {
  id: true,
  fullName: true,
  email: true,
  phone: true,
  organisation: true,
  type: true,
  subject: true,
  message: true,
  consent: true,
  createdAt: true,
  handledAt: true,
} satisfies Prisma.EnquirySelect;

type Row = Prisma.EnquiryGetPayload<{ select: typeof select }>;

// For the list: no full message, just a short preview.
function toSummary(row: Row) {
  return {
    id: row.id,
    fullName: row.fullName,
    email: row.email,
    type: row.type,
    subject: row.subject,
    preview: previewOf(row.message),
    createdAt: row.createdAt.toISOString(),
    handledAt: row.handledAt ? row.handledAt.toISOString() : null,
  };
}

function toDetail(row: Row) {
  return {
    ...toSummary(row),
    phone: row.phone,
    organisation: row.organisation,
    message: row.message,
    consent: row.consent,
  };
}

@Injectable()
export class AdminEnquiriesService {
  private readonly logger = new Logger(AdminEnquiriesService.name);

  constructor(private readonly prisma: PrismaService) {}

  async list(query: ListEnquiriesDto) {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? DEFAULT_PAGE_SIZE;
    const term = query.q?.trim();

    const where: Prisma.EnquiryWhereInput = {
      ...(query.status === "new" ? { handledAt: null } : {}),
      ...(query.status === "handled" ? { handledAt: { not: null } } : {}),
      ...(query.type ? { type: query.type } : {}),
      ...(term
        ? {
            OR: [
              { fullName: { contains: term, mode: "insensitive" } },
              { email: { contains: term, mode: "insensitive" } },
              { organisation: { contains: term, mode: "insensitive" } },
              { subject: { contains: term, mode: "insensitive" } },
              { message: { contains: term, mode: "insensitive" } },
            ],
          }
        : {}),
    };

    const [rows, total, newCount] = await Promise.all([
      this.prisma.enquiry.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
        select,
      }),
      this.prisma.enquiry.count({ where }),
      // How many are still waiting, whatever the filters are.
      this.prisma.enquiry.count({ where: { handledAt: null } }),
    ]);

    return { items: rows.map(toSummary), total, page, pageSize, newCount };
  }

  async get(id: string) {
    const row = await this.prisma.enquiry.findUnique({ where: { id }, select });
    if (!row) throw new NotFoundException("Enquiry not found.");
    return toDetail(row);
  }

  async setHandled(id: string, handled: boolean, actor: AuthUser) {
    const exists = await this.prisma.enquiry.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!exists) throw new NotFoundException("Enquiry not found.");

    await this.prisma.enquiry.update({
      where: { id },
      data: { handledAt: handled ? new Date() : null },
    });
    this.logger.log(
      `${actor.email} marked enquiry ${id} as ${handled ? "handled" : "new"}`,
    );
    return this.get(id);
  }

  async remove(id: string, actor: AuthUser) {
    const exists = await this.prisma.enquiry.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!exists) throw new NotFoundException("Enquiry not found.");

    await this.prisma.enquiry.delete({ where: { id } });
    this.logger.log(`${actor.email} deleted enquiry ${id}`);
  }
}
