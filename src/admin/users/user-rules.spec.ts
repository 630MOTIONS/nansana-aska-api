import { describe, expect, it } from "vitest";
import { removesAdminAccess, selfChangeError } from "./user-rules.js";

const activeAdmin = { role: "admin", active: true } as const;
const activeEditor = { role: "editor", active: true } as const;

describe("selfChangeError", () => {
  it("lets people rename themselves", () => {
    expect(selfChangeError("a", "a", activeAdmin, {})).toBeNull();
    expect(selfChangeError("a", "a", activeAdmin, { role: "admin" })).toBeNull();
  });

  it("blocks demoting or deactivating yourself", () => {
    expect(selfChangeError("a", "a", activeAdmin, { role: "editor" })).not.toBeNull();
    expect(selfChangeError("a", "a", activeAdmin, { active: false })).not.toBeNull();
  });

  it("does not apply to other people", () => {
    expect(selfChangeError("a", "b", activeAdmin, { active: false })).toBeNull();
  });
});

describe("removesAdminAccess", () => {
  it("is true when an active admin is demoted or deactivated", () => {
    expect(removesAdminAccess(activeAdmin, { role: "editor" })).toBe(true);
    expect(removesAdminAccess(activeAdmin, { active: false })).toBe(true);
  });

  it("is false for other changes and for people who are not active admins", () => {
    expect(removesAdminAccess(activeAdmin, {})).toBe(false);
    expect(removesAdminAccess(activeEditor, { active: false })).toBe(false);
    expect(
      removesAdminAccess({ role: "admin", active: false }, { role: "editor" }),
    ).toBe(false);
  });
});
