import { Transform } from "class-transformer";
import {
  IsBoolean,
  IsEmail,
  IsIn,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from "class-validator";
import { trim } from "../../../common/transforms.js";

export const ROLE_VALUES = ["admin", "editor"] as const;
export type RoleValue = (typeof ROLE_VALUES)[number];

const lowerCaseEmail = ({ value }: { value: unknown }) =>
  typeof value === "string" ? value.trim().toLowerCase() : value;

export class CreateUserDto {
  @Transform(trim)
  @IsString()
  @MinLength(2)
  @MaxLength(80)
  name!: string;

  @Transform(lowerCaseEmail)
  @IsEmail()
  @MaxLength(254)
  email!: string;

  @IsIn(ROLE_VALUES)
  role!: RoleValue;
}

export class UpdateUserDto {
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MinLength(2)
  @MaxLength(80)
  name?: string;

  @IsOptional()
  @IsIn(ROLE_VALUES)
  role?: RoleValue;

  @IsOptional()
  @IsBoolean()
  active?: boolean;
}
