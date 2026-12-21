import { toRoleFilter, type RoleFilter } from "@/utils/staffDirectory";

/**
 * The role button William last picked on Manage Staff, so opening Edit on a
 * tutor and coming back keeps the list he was looking at. Kept for this
 * browser tab only, like the remembered term (rememberedTerm.ts).
 *
 * Storage can be unavailable (private windows, blocked site data), and then
 * the page simply shows everyone.
 */
const KEY = "admin-staff-role";

export function readRememberedStaffRole(): RoleFilter {
  try {
    return toRoleFilter(sessionStorage.getItem(KEY));
  } catch {
    return "all";
  }
}

export function rememberStaffRole(role: RoleFilter) {
  try {
    sessionStorage.setItem(KEY, role);
  } catch {
    // Not remembered; the page still works.
  }
}
