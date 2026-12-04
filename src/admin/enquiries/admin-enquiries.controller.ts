import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Query,
  UseGuards,
} from "@nestjs/common";
import { AuthGuard } from "../../auth/auth.guard.js";
import type { AuthUser } from "../../auth/auth.types.js";
import { CurrentUser } from "../../auth/current-user.decorator.js";
import { Roles } from "../../auth/roles.decorator.js";
import { AdminEnquiriesService } from "./admin-enquiries.service.js";
import { ListEnquiriesDto, UpdateEnquiryDto } from "./dto/enquiry.dto.js";

// Messages from the public contact form. Editors and administrators can read
// and handle them. Only administrators can delete.
@Controller("admin/enquiries")
@UseGuards(AuthGuard)
export class AdminEnquiriesController {
  constructor(private readonly enquiries: AdminEnquiriesService) {}

  @Get()
  list(@Query() query: ListEnquiriesDto) {
    return this.enquiries.list(query);
  }

  @Get(":id")
  get(@Param("id") id: string) {
    return this.enquiries.get(id);
  }

  @Patch(":id")
  setHandled(
    @Param("id") id: string,
    @Body() dto: UpdateEnquiryDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.enquiries.setHandled(id, dto.handled, user);
  }

  @Delete(":id")
  @Roles("admin")
  @HttpCode(204)
  async remove(@Param("id") id: string, @CurrentUser() user: AuthUser) {
    await this.enquiries.remove(id, user);
  }
}
