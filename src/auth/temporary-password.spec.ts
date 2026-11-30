import { describe, expect, it } from "vitest";
import { generateTemporaryPassword } from "./temporary-password.js";

describe("generateTemporaryPassword", () => {
  it("is 24 URL-safe characters, long enough for the password rules", () => {
    expect(generateTemporaryPassword()).toMatch(/^[A-Za-z0-9_-]{24}$/);
  });

  it("is different every time", () => {
    const passwords = new Set(
      Array.from({ length: 50 }, () => generateTemporaryPassword()),
    );
    expect(passwords.size).toBe(50);
  });
});
