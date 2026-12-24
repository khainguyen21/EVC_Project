"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  LayoutDashboard,
  Users,
  CalendarDays,
  CalendarX2,
  ArrowLeft,
  Inbox,
  LayoutGrid,
  Printer,
} from "lucide-react";
import { SUBMISSIONS_CHANGED } from "@/lib/submissionEvents";
import { overpass } from "@/components/fonts";
import styles from "@/components/admin/AdminShell.module.css";

interface NavItem {
  name: string;
  hint: string;
  href: string;
  icon: typeof LayoutDashboard;
  step?: number;
  badge?: number;
}

export default function Sidebar() {
  const pathname = usePathname();
  const [pending, setPending] = useState(0);

  // Pending availability submissions, refreshed on navigation and whenever
  // the inbox changes one. A failure just hides the badge.
  useEffect(() => {
    const load = () =>
      fetch("/api/submissions/pending")
        .then((res) => (res.ok ? res.json() : { pending: 0 }))
        .then((data) => setPending(data.pending ?? 0))
        .catch(() => setPending(0));
    load();
    window.addEventListener(SUBMISSIONS_CHANGED, load);
    return () => window.removeEventListener(SUBMISSIONS_CHANGED, load);
  }, [pathname]);

  // In the order William works each term, numbered like the Dashboard's
  // checklist, so "step 3" is the same page in both places.
  const groups: { label: string | null; items: NavItem[] }[] = [
    {
      label: null,
      items: [
        {
          name: "Dashboard",
          hint: "Where this term stands",
          href: "/admin",
          icon: LayoutDashboard,
        },
      ],
    },
    {
      label: "Each term",
      items: [
        {
          step: 1,
          name: "Terms & Holidays",
          hint: "Dates, hours, form link",
          href: "/admin/terms",
          icon: CalendarDays,
        },
        {
          step: 2,
          name: "Tutor Availability",
          hint: "Approve tutors' replies",
          href: "/admin/availability",
          icon: Inbox,
          badge: pending,
        },
        {
          step: 3,
          name: "Shift Planner",
          hint: "Place shifts, then publish",
          href: "/admin/planner",
          icon: LayoutGrid,
        },
        {
          step: 4,
          name: "Print Schedule",
          hint: "Wall copy and PDF",
          href: "/admin/print",
          icon: Printer,
        },
      ],
    },
    {
      label: "Anytime",
      items: [
        {
          name: "Days Off",
          hint: "Who's off, link for tutors",
          href: "/admin/days-off",
          icon: CalendarX2,
        },
        {
          name: "Manage Staff",
          hint: "Fix a tutor, add staff",
          href: "/admin/tutors",
          icon: Users,
        },
      ],
    },
  ];

  // A tutor's own page (/admin/tutors/12) still lights up Manage Staff.
  const isActive = (href: string) =>
    href === "/admin"
      ? pathname === href
      : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <aside className={`${overpass.variable} ${styles.sidebar}`}>
      <Link
        href="/admin"
        className={styles.brand}
       
      >
        <span className={styles.brandFrame}>
<span className={styles.brandText}>
            <span className={styles.brandSmall}>EVC Tutor Schedule</span>
            <span className={styles.brandName}>Admin Panel</span>
          </span>
        </span>
      </Link>

      <nav className={styles.nav} aria-label="Admin pages">
        {groups.map((group) => {
          const labelId =
            group.label &&
            `nav-${group.label.toLowerCase().replace(/\W+/g, "-")}`;
          return (
            <div key={group.label ?? "home"}>
              {group.label && (
                <p id={labelId || undefined} className={styles.groupLabel}>
                  {group.label}
                </p>
              )}
              <ul
                className={styles.group}
                aria-labelledby={labelId || undefined}
              >
                {group.items.map((item) => (
                  <li key={item.href}>
                    <NavLink item={item} active={isActive(item.href)} />
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </nav>

      <Link href="/" className={styles.back}>
        <ArrowLeft size={18} aria-hidden="true" />
        Back to Public
      </Link>
    </aside>
  );
}

function NavLink({ item, active }: { item: NavItem; active: boolean }) {
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      className={`${styles.item} ${active ? styles.itemActive : ""}`}
    >
      {item.step ? (
        <span className={styles.plate} aria-hidden="true">
          <span>{item.step}</span>
        </span>
      ) : (
        <span className={styles.icon} aria-hidden="true">
          <Icon size={20} />
        </span>
      )}
      <span className={styles.itemText}>
        <span className={styles.itemName}>
          {item.step ? (
            <span className={styles.srOnly}>Step {item.step}: </span>
          ) : null}
          {item.name}
        </span>
        <span className={styles.itemHint}>{item.hint}</span>
      </span>
      {item.badge ? (
        <span className={styles.badge} title={`${item.badge} waiting`}>
          {item.badge}
          <span className={styles.srOnly}> waiting</span>
        </span>
      ) : null}
    </Link>
  );
}
