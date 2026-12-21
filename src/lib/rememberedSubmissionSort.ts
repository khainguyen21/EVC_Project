import { toSubmissionSort, type SubmissionSort } from "@/utils/submissionOrder";

/**
 * The order William last picked on Tutor Availability, so leaving for the
 * planner and coming back keeps it. Kept for this browser tab only, like the
 * remembered term (rememberedTerm.ts).
 *
 * Storage can be unavailable (private windows, blocked site data), and then
 * the page simply opens A to Z.
 */
const KEY = "admin-submission-sort";

export function readRememberedSubmissionSort(): SubmissionSort {
  try {
    return toSubmissionSort(sessionStorage.getItem(KEY));
  } catch {
    return "name";
  }
}

export function rememberSubmissionSort(sort: SubmissionSort) {
  try {
    sessionStorage.setItem(KEY, sort);
  } catch {
    // Not remembered; the page still works.
  }
}
