import { randomBytes } from "node:crypto";

// 18 random bytes become 24 URL-safe characters (144 bits of randomness).
export function generateTemporaryPassword(): string {
  return randomBytes(18).toString("base64url");
}
