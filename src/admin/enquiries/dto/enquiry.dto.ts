import { Transform, Type } from "class-transformer";
import {
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from "class-validator";
import { trim } from "../../../common/transforms.js";

export const ENQUIRY_TYPES = ["general", "trials", "partnership", "media"] as const;
export type EnquiryTypeValue = (typeof ENQUIRY_TYPES)[number];

export class ListEnquiriesDto {
  @IsOptional()
  @IsIn(["new", "handled"])
  status?: "new" | "handled";

  @IsOptional()
  @IsIn(ENQUIRY_TYPES)
  type?: EnquiryTypeValue;

  // Searches name, email, organisation, subject and message.
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(100)
  q?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(10000)
  page?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  pageSize?: number;
}

export class UpdateEnquiryDto {
  @IsBoolean()
  handled!: boolean;
}
