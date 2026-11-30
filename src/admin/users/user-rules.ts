import type { RoleName } from "../../auth/auth.types.js";

type Target = { role: RoleName; active: boolean };
type Change = { role?: RoleName; active?: boolean };

// People cannot demote or lock out their own account. Another administrator
// has to do it. (Changing their own name is fine.)
export function selfChangeError(
  actorId: string,
  targetId: string,
  target: Target,
  change: Change,
): string | null {
  if (actorId !== targetId) return null;
  const changesRole = change.role !== undefined && change.role !== target.role;
  const deactivates = change.active === false && target.active;
  return changesRole || deactivates
    ? "You cannot change your own role or deactivate your own account. Ask another administrator to do it."
    : null;
}

// True when the change would take admin access away from an active administrator
// (by demoting them or deactivating them).
export function removesAdminAccess(target: Target, change: Change): boolean {
  if (target.role !== "admin" || !target.active) return false;
  const role = change.role ?? target.role;
  const active = change.active ?? target.active;
  return role !== "admin" || !active;
}
