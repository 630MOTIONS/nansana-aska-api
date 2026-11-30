import { SetMetadata } from "@nestjs/common";

export const ALLOW_PASSWORD_CHANGE_KEY = "allowPasswordChange";

// Marks a route that someone with a temporary password may still call: finding
// out who they are, signing out, and changing the password. Every other
// guarded route refuses them until they have chosen a new password.
export const AllowPasswordChange = () =>
  SetMetadata(ALLOW_PASSWORD_CHANGE_KEY, true);
