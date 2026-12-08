"use client";

import { Analytics } from "@vercel/analytics/next";
import { analyticsUrl } from "@/utils/analyticsUrl";

/**
 * Counts visits for the Analytics tab in Vercel. No cookies and no names:
 * only which page was opened. Sends nothing outside the live site.
 */
export default function SiteAnalytics() {
  return <Analytics beforeSend={(event) => ({ ...event, url: analyticsUrl(event.url) })} />;
}
