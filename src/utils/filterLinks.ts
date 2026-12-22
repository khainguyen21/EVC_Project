import type { Day } from "@/types";

/** The public schedule's three filters. "" means that filter is off. */
export interface ScheduleFilters {
  search: string;
  subject: string;
  day: Day;
}

const DAYS: Day[] = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];

/**
 * The end of the page's address for these filters, so the link can be shared:
 * { search: "math 71", subject: "", day: "Monday" } gives
 * "?search=math+71&day=Monday". Every filter off gives "".
 */
export function filtersToQuery({ search, subject, day }: ScheduleFilters): string {
  const params = new URLSearchParams();
  if (search.trim()) params.set("search", search.trim());
  if (subject) params.set("subject", subject);
  if (day) params.set("day", day);
  const query = params.toString();
  return query && `?${query}`;
}

/**
 * The filters in a link's ending, the other way round. Anyone can type
 * anything in an address, so a day that isn't a weekday is ignored. Search and
 * subject are never both on (see useSchedule), so search wins.
 */
export function filtersFromQuery(query: string): ScheduleFilters {
  const params = new URLSearchParams(query);
  const search = params.get("search")?.trim() ?? "";
  const subject = params.get("subject")?.trim() ?? "";
  const day = params.get("day")?.trim().toLowerCase();
  return {
    search,
    subject: search ? "" : subject,
    day: DAYS.find((d) => d.toLowerCase() === day) ?? "",
  };
}
