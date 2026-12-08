/**
 * Page addresses as Vercel Analytics records them: the page only, nothing
 * after "?" or "#". The tutor form link carries the term code
 * (/availability?code=...), and that code is what lets someone into the form,
 * so it must not end up in the analytics dashboard.
 */
export function analyticsUrl(url: string): string {
  const cut = url.search(/[?#]/);
  return cut === -1 ? url : url.slice(0, cut);
}
