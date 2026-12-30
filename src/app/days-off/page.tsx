import type { Metadata } from "next";
import DayOffForm from "@/components/daysOff/DayOffForm";
import PublicPage from "@/components/PublicPage";
import { dayOffCodeWorks } from "@/lib/daysOff";
import sign from "@/components/SchedulePage.module.css";
import styles from "@/components/PublicPage.module.css";

// William can replace the link at any moment, so never cache this page.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Tutor Day Off | EVC Tutor Schedule",
  // Reached only through the link William sends tutors.
  robots: { index: false, follow: false },
};

export default async function DaysOffPage({
  searchParams,
}: {
  searchParams: Promise<{ code?: string | string[] }>;
}) {
  const raw = (await searchParams).code;
  const code = (Array.isArray(raw) ? raw[0] : raw)?.trim();
  const works = await dayOffCodeWorks(code).catch((error) => {
    console.error("[days-off page]", error);
    return false;
  });

  if (!code || !works) {
    return (
      <PublicPage title="Tutor day off">
        <div className={sign.notice} role="status">
          <h2 className={sign.noticeTitle}>This link doesn&apos;t work.</h2>
          <p className={sign.noticeText}>
            Use the newest link William sent you. If you need a day off now, email{" "}
            <a href="mailto:william.nguyen@evc.edu">william.nguyen@evc.edu</a>.
          </p>
        </div>
      </PublicPage>
    );
  }

  return (
    <PublicPage
      title="Can’t make your shift?"
      lede="Pick the shifts you’ll miss. William gets an email, and the schedule shows students that you’re off."
    >
      <div className={styles.form}>
        <DayOffForm code={code} />
      </div>
    </PublicPage>
  );
}
