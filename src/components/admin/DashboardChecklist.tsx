"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import { ArrowRight, Check, Copy } from "lucide-react";
import { useToast } from "@/components/admin/ToastProvider";
import { rememberTerm } from "@/lib/rememberedTerm";
import type { StepLook } from "@/utils/adminChecklist";
import styles from "@/components/admin/AdminDashboard.module.css";

/**
 * The Dashboard's few interactive bits. The checklist itself is drawn on the
 * server (admin/page.tsx); these only switch terms, copy the form link and
 * open a step on the same term.
 */

export function ChecklistTermPicker({
  terms,
  selectedId,
}: {
  terms: { id: number; name: string }[];
  selectedId: number;
}) {
  const router = useRouter();
  if (terms.length < 2) return null;
  return (
    <label className={styles.picker}>
      Term
      <select
        value={selectedId}
        onChange={(e) => router.push(`/admin?term=${e.target.value}`)}
        className={styles.pickerSelect}
      >
        {terms.map((t) => (
          <option key={t.id} value={t.id}>
            {t.name}
          </option>
        ))}
      </select>
    </label>
  );
}

/**
 * Opens a step's page on this term: the planner and Tutor Availability open
 * on the term William last picked, so pick it for him on the way.
 */
export function StepLink({
  href,
  termId,
  label,
  look,
}: {
  href: string;
  termId: number;
  label: string;
  /** primary = the step to do next, quiet = a step that has to wait. */
  look: StepLook;
}) {
  return (
    <Link
      href={href}
      onClick={() => rememberTerm(termId)}
      className={look === "primary" ? styles.buttonPrimary : look === "quiet" ? styles.buttonQuiet : styles.button}
    >
      {label}
      <ArrowRight size={16} aria-hidden="true" />
    </Link>
  );
}

// The Clipboard API can reject, or wait forever on a permission prompt, so
// give it a moment and then report honestly whether the copy happened.
function copyToClipboard(text: string): Promise<boolean> {
  return Promise.race([
    navigator.clipboard
      ? navigator.clipboard.writeText(text).then(
          () => true,
          () => false,
        )
      : Promise.resolve(false),
    new Promise<boolean>((resolve) => setTimeout(() => resolve(false), 1500)),
  ]);
}

// The site's address never changes while the page is open.
const noChanges = () => () => {};

export function CopyFormLink({ code }: { code: string }) {
  const { showToast } = useToast();
  const [copied, setCopied] = useState(false);
  // The site's address is only known in the browser, so the server's copy
  // shows the path and the full link fills in once the page loads.
  const origin = useSyncExternalStore(
    noChanges,
    () => window.location.origin,
    () => "",
  );
  const link = `${origin}/availability?code=${encodeURIComponent(code)}`;

  const copy = async () => {
    if (await copyToClipboard(link)) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      showToast("Link copied. Paste it into your email to tutors.", "success");
    } else {
      showToast("Couldn't copy. Select the link and copy it by hand.", "error");
    }
  };

  return (
    <div className={styles.formLink}>
      <code className={styles.formLinkText}>{link}</code>
      <button
        type="button"
        onClick={copy}
        className={copied ? styles.button : styles.buttonPrimary}
      >
        {copied ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
        {copied ? "Copied" : "Copy link"}
      </button>
    </div>
  );
}
