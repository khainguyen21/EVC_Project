"use client";

import { useCallback, useEffect, useState } from "react";
import { type AdminTerm, type Holiday } from "@/types";
import { useToast } from "@/components/admin/ToastProvider";
import ConfirmModal from "@/components/admin/ConfirmModal";
import BuildingHoursEditor from "@/components/admin/BuildingHoursEditor";
import { formatTermDate, getTermLifecycle } from "@/utils/term";
import { formatDateRange, groupClosedDays, type ClosedDayGroup } from "@/utils/closedDayGroups";
import { useCampusNow } from "@/hooks/useCampusNow";
import { adminFetch, errorMessage } from "@/lib/adminFetch";
import { rememberTerm } from "@/lib/rememberedTerm";
import { announceSubmissionsChanged } from "@/lib/submissionEvents";
import {
  AlertTriangle,
  CalendarDays,
  CalendarOff,
  CheckCircle2,
  Copy,
  Link2,
  Plus,
  RefreshCw,
  Trash2,
  X,
} from "lucide-react";

// Shared field styling so the forms match the rest of the admin panel.
const labelStyle: React.CSSProperties = {
  fontSize: "0.95rem",
  fontWeight: "600",
  color: "#475569",
};

const inputStyle: React.CSSProperties = {
  padding: "12px 16px",
  border: "2px solid #e2e8f0",
  borderRadius: "12px",
  fontSize: "1rem",
  outline: "none",
  transition: "border-color 0.2s",
  background: "white",
};

const focusInput = (e: React.FocusEvent<HTMLInputElement>) =>
  (e.target.style.borderColor = "#10b981");
const blurInput = (e: React.FocusEvent<HTMLInputElement>) =>
  (e.target.style.borderColor = "#e2e8f0");

const NOTICE_TONES = {
  danger: { bg: "#fef2f2", border: "#fca5a5", color: "#991b1b" },
  info: { bg: "#eff6ff", border: "#bfdbfe", color: "#1e40af" },
} as const;

function Notice({
  tone,
  icon,
  children,
}: {
  tone: keyof typeof NOTICE_TONES;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  const t = NOTICE_TONES[tone];
  return (
    <div
      role="status"
      style={{
        display: "flex",
        alignItems: "flex-start",
        gap: "12px",
        padding: "16px 20px",
        marginBottom: "24px",
        background: t.bg,
        border: `1px solid ${t.border}`,
        borderRadius: "14px",
        color: t.color,
        lineHeight: 1.6,
      }}
    >
      <span style={{ flexShrink: 0, marginTop: "2px" }}>{icon}</span>
      <span>{children}</span>
    </div>
  );
}

export default function ManageTermsPage() {
  const { showToast } = useToast();
  const [terms, setTerms] = useState<AdminTerm[]>([]);
  // The last term published from the Shift Planner: its student tutors are
  // the ones on the public schedule. Null before the first publish.
  const [publishedTermId, setPublishedTermId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  // Tracked separately from `terms`: a failed load must never be mistaken for
  // "there are no terms yet", which would arm the auto-activate rule below.
  const [loadError, setLoadError] = useState(false);
  // Campus today, for warning when the active term has already ended.
  const now = useCampusNow();

  // Confirm modal state
  const [confirmModal, setConfirmModal] = useState<{
    message: string;
    onConfirm: () => void;
    confirmLabel?: string;
    icon?: string;
  } | null>(null);

  // Add-term form state
  const [isAdding, setIsAdding] = useState(false);
  const [newName, setNewName] = useState("");
  const [newStart, setNewStart] = useState("");
  const [newEnd, setNewEnd] = useState("");
  const [newActive, setNewActive] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // One in-progress holiday draft per term, keyed by term id
  const [holidayDrafts, setHolidayDrafts] = useState<
    Record<number, { name: string; date: string }>
  >({});

  const fetchTerms = useCallback(() => {
    setLoadError(false);
    fetch("/api/terms")
      .then(async (res) => {
        if (!res.ok) throw new Error(`GET /api/terms returned ${res.status}`);
        return res.json();
      })
      .then((data) => {
        setTerms(data.terms ?? []);
        setPublishedTermId(data.publishedTermId ?? null);
        setLoading(false);
      })
      .catch((error) => {
        console.error("Error fetching terms:", error);
        // Deliberately leaves `terms` untouched — see loadError above.
        setLoadError(true);
        setLoading(false);
      });
  }, []);

  useEffect(() => {
    fetchTerms();
  }, [fetchTerms]);

  // "This is the first term ever" is only safe to infer from a list that
  // actually loaded; on a failed request the array is empty for the wrong
  // reason, and auto-activating would deactivate the real term.
  const isFirstTerm = !loading && !loadError && terms.length === 0;

  const activeTerm = terms.find((t) => t.isActive) ?? null;
  const publishedTerm = terms.find((t) => t.id === publishedTermId) ?? null;
  const activeLifecycle =
    now && activeTerm ? getTermLifecycle(activeTerm, now.date) : null;

  const handleAddTerm = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const res = await fetch("/api/terms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newName,
          startDate: newStart,
          endDate: newEnd,
          // The very first term becomes active automatically.
          isActive: newActive || isFirstTerm,
        }),
      });

      if (res.ok) {
        // Tutor Availability and the Shift Planner open on the term just
        // added, since that's the one he's about to work on.
        const created: { term?: { id?: unknown; holidays?: unknown } } | null =
          await res.json().catch(() => null);
        if (typeof created?.term?.id === "number") rememberTerm(created.term.id);
        const closedDays = Array.isArray(created?.term?.holidays)
          ? created.term.holidays.length
          : 0;
        setIsAdding(false);
        setNewName("");
        setNewStart("");
        setNewEnd("");
        setNewActive(false);
        fetchTerms();
        showToast(
          closedDays > 0
            ? `Term added with ${closedDays} EVC closed day${closedDays === 1 ? "" : "s"}. Check them below.`
            : "Term added successfully!",
          "success",
        );
      } else {
        const errorData = await res.json();
        showToast(errorData?.error || "Failed to add term.", "error");
      }
    } catch {
      showToast("Network error. Please try again.", "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  const activate = async (term: AdminTerm) => {
    try {
      const res = await fetch(`/api/terms/${term.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: true }),
      });
      if (res.ok) {
        fetchTerms();
        showToast(`${term.name} is now the active term.`, "success");
      } else {
        const errorData = await res.json();
        showToast(errorData?.error || "Failed to activate term.", "error");
      }
    } catch {
      showToast("Network error. Please try again.", "error");
    }
  };

  // Set Active changes the dates, not the tutors. Publishing does both, so
  // say so when another term's tutors are the ones students see.
  const handleSetActive = (term: AdminTerm) => {
    if (!publishedTerm || publishedTerm.id === term.id) {
      activate(term);
      return;
    }
    setConfirmModal({
      message: `The public schedule shows ${publishedTerm.name}'s tutors. Setting ${term.name} active changes only the homepage dates and closed days, not the tutors. To put up ${term.name}'s tutors, publish it from the Shift Planner instead, which also makes it active.`,
      confirmLabel: "Set it active anyway",
      icon: "📅",
      onConfirm: () => {
        setConfirmModal(null);
        activate(term);
      },
    });
  };

  const handleDeleteTerm = (term: AdminTerm) => {
    setConfirmModal({
      message: `This will permanently remove ${term.name}, its ${term.holidays.length} closed day${term.holidays.length === 1 ? "" : "s"} and its ${term.submissionCount} tutor availability submission${term.submissionCount === 1 ? "" : "s"}.${term.isActive ? " It is the active term, so the homepage banner will lose its dates until another term is activated." : ""}`,
      onConfirm: async () => {
        setConfirmModal(null);
        try {
          const res = await fetch(`/api/terms/${term.id}`, {
            method: "DELETE",
          });
          if (res.ok) {
            fetchTerms();
            // Its submissions went with it; the sidebar's pending count may drop.
            announceSubmissionsChanged();
            showToast("Term deleted.", "success");
          } else {
            const errorData = await res.json();
            showToast(errorData?.error || "Failed to delete.", "error");
          }
        } catch {
          showToast("Network error. Please try again.", "error");
        }
      },
    });
  };

  const formLink = (code: string) =>
    `${window.location.origin}/availability?code=${encodeURIComponent(code)}`;

  // The Clipboard API can reject, or wait forever on a permission prompt, so
  // give it a moment and then report honestly whether the copy happened.
  const copyToClipboard = (text: string): Promise<boolean> =>
    Promise.race([
      navigator.clipboard
        ? navigator.clipboard.writeText(text).then(
            () => true,
            () => false,
          )
        : Promise.resolve(false),
      new Promise<boolean>((resolve) => setTimeout(() => resolve(false), 1500)),
    ]);

  // Opening the form and replacing its link are the same request: a new code.
  const issueFormLink = async (term: AdminTerm) => {
    const replacing = term.availabilityCode !== null;
    try {
      const { availabilityCode } = await adminFetch<{ availabilityCode: string }>(
        `/api/terms/${term.id}/availability-link`,
        { method: "POST" },
      );
      fetchTerms();
      const copied = await copyToClipboard(formLink(availabilityCode));
      const copyNote = copied
        ? "Link copied; paste it into your email."
        : "Copy the link below into your email.";
      showToast(
        replacing
          ? `New link made; the old one no longer works. ${copyNote}`
          : `Form open for ${term.name}. ${copyNote}`,
        "success",
      );
    } catch (error) {
      showToast(errorMessage(error, "Failed to create the link."), "error");
    }
  };

  const handleNewLink = (term: AdminTerm) =>
    setConfirmModal({
      message: `Make a new link for ${term.name}? The current link stops working, so anyone who hasn't submitted yet will need the new one.`,
      confirmLabel: "Yes, make a new link",
      icon: "🔗",
      onConfirm: () => {
        setConfirmModal(null);
        issueFormLink(term);
      },
    });

  const handleCloseForm = (term: AdminTerm) =>
    setConfirmModal({
      message: `Close the availability form for ${term.name}? The link stops working. The ${term.submissionCount} submission${term.submissionCount === 1 ? " already received is" : "s already received are"} kept.`,
      confirmLabel: "Yes, close it",
      icon: "🔒",
      onConfirm: async () => {
        setConfirmModal(null);
        try {
          await adminFetch(`/api/terms/${term.id}/availability-link`, {
            method: "DELETE",
          });
          fetchTerms();
          showToast(`Form closed for ${term.name}.`, "success");
        } catch (error) {
          showToast(errorMessage(error, "Failed to close the form."), "error");
        }
      },
    });

  const copyLink = async (code: string) => {
    if (await copyToClipboard(formLink(code))) {
      showToast("Link copied.", "success");
    } else {
      showToast("Couldn't copy. Select the link and copy it by hand.", "error");
    }
  };

  const updateDraft = (
    termId: number,
    patch: Partial<{ name: string; date: string }>,
  ) =>
    setHolidayDrafts((prev) => {
      const current = prev[termId] ?? { name: "", date: "" };
      return { ...prev, [termId]: { ...current, ...patch } };
    });

  const handleAddHoliday = async (term: AdminTerm, e: React.FormEvent) => {
    e.preventDefault();
    const draft = holidayDrafts[term.id];
    if (!draft?.name || !draft?.date) return;

    try {
      const res = await fetch(`/api/terms/${term.id}/holidays`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(draft),
      });
      if (res.ok) {
        setHolidayDrafts((prev) => ({
          ...prev,
          [term.id]: { name: "", date: "" },
        }));
        fetchTerms();
        showToast("Closed day added.", "success");
      } else {
        const errorData = await res.json();
        showToast(errorData?.error || "Failed to add closed day.", "error");
      }
    } catch {
      showToast("Network error. Please try again.", "error");
    }
  };

  // For a term made before new terms got EVC's closed days, or to bring back
  // one removed by mistake. Days already listed are left alone.
  const handleAddEvcDays = async (term: AdminTerm) => {
    try {
      const { added, found } = await adminFetch<{ added: number; found: number }>(
        `/api/terms/${term.id}/holidays/defaults`,
        { method: "POST" },
      );
      fetchTerms();
      showToast(
        found === 0
          ? `No EVC closed days fall between ${formatTermDate(term.startDate)} and ${formatTermDate(term.endDate)}.`
          : added === 0
            ? "Every EVC closed day for these dates is already listed."
            : `Added ${added} EVC closed day${added === 1 ? "" : "s"}.`,
        "success",
      );
    } catch (error) {
      showToast(errorMessage(error, "Failed to add closed days."), "error");
    }
  };

  // One pill can stand for a run of days (Spring Break), so removing it
  // removes every day in the run.
  const handleDeleteClosedDays = (term: AdminTerm, group: ClosedDayGroup<Holiday>) => {
    const count = group.days.length;
    setConfirmModal({
      message:
        count === 1
          ? `Remove "${group.name}" from ${term.name}? Tutoring will show as open that day.`
          : `Remove "${group.name}" (${formatDateRange(group.start, group.end)}, ${count} days) from ${term.name}? Tutoring will show as open those days.`,
      onConfirm: async () => {
        setConfirmModal(null);
        const results = await Promise.all(
          group.days.map((day) =>
            fetch(`/api/terms/${term.id}/holidays/${day.id}`, { method: "DELETE" })
              .then((res) => res.ok)
              .catch(() => false),
          ),
        );
        const removed = results.filter(Boolean).length;
        fetchTerms();
        if (removed === count) {
          showToast(count === 1 ? "Closed day removed." : `Removed ${count} closed days.`, "success");
        } else if (removed === 0) {
          showToast("Couldn't remove it. Please try again.", "error");
        } else {
          showToast(`Removed ${removed} of ${count} days. Press × again for the rest.`, "error");
        }
      },
    });
  };

  return (
    <div style={{ animation: "fadeIn 0.5s ease" }}>
      {confirmModal && (
        <ConfirmModal
          message={confirmModal.message}
          onConfirm={confirmModal.onConfirm}
          confirmLabel={confirmModal.confirmLabel}
          icon={confirmModal.icon}
          onCancel={() => setConfirmModal(null)}
        />
      )}

      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          marginBottom: "40px",
        }}
      >
        <div>
          <h1
            style={{
              fontSize: "2.5rem",
              fontWeight: "800",
              color: "#0f172a",
              letterSpacing: "-0.03em",
              marginBottom: "8px",
            }}
          >
            Terms &amp; Holidays
          </h1>
          <p style={{ color: "#64748b", fontSize: "1.1rem" }}>
            The active term sets the homepage dates and pauses &ldquo;Available
            Now&rdquo; on closed days and between semesters. Publishing a
            term from the Shift Planner also makes it active.
          </p>
        </div>

        <button
          onClick={() => setIsAdding(!isAdding)}
          style={{
            display: "flex",
            alignItems: "center",
            gap: "8px",
            padding: "12px 24px",
            background: isAdding
              ? "white"
              : "linear-gradient(135deg, #10b981 0%, #059669 100%)",
            color: isAdding ? "#ef4444" : "white",
            border: isAdding ? "1px solid #fca5a5" : "none",
            borderRadius: "12px",
            cursor: "pointer",
            fontWeight: "600",
            fontSize: "0.95rem",
            boxShadow: isAdding
              ? "none"
              : "0 8px 20px -8px rgba(16, 185, 129, 0.5)",
            transition: "all 0.2s",
            flexShrink: 0,
          }}
        >
          {isAdding ? (
            "Cancel"
          ) : (
            <>
              <Plus size={20} /> Add Term
            </>
          )}
        </button>
      </div>

      {/* A term nobody rolled forward reads as "Semester Over" to students,
          and the only place that is visible is here — so say it loudly. */}
      {activeLifecycle === "ended" && activeTerm && (
        <Notice tone="danger" icon={<AlertTriangle size={20} />}>
          <strong>{activeTerm.name} ended on {formatTermDate(activeTerm.endDate)}.</strong>{" "}
          Students currently see &ldquo;Semester Over&rdquo; and live
          availability is switched off. Publish the next term from the Shift
          Planner, which makes it active, or set it active below.
        </Notice>
      )}

      {activeLifecycle === "upcoming" && activeTerm && (
        <Notice tone="info" icon={<CalendarDays size={20} />}>
          <strong>{activeTerm.name} has not started yet.</strong> Until{" "}
          {formatTermDate(activeTerm.startDate)}, students see &ldquo;Not Yet In
          Session&rdquo; and live availability is switched off.
        </Notice>
      )}

      {!loading && !loadError && terms.length > 0 && !activeTerm && (
        <Notice tone="danger" icon={<AlertTriangle size={20} />}>
          <strong>No term is active.</strong>{" "}
          The homepage banner has no dates and closed days are not applied.
          Pick a term below and choose &ldquo;Set Active&rdquo;.
        </Notice>
      )}

      {loadError && (
        <Notice tone="danger" icon={<AlertTriangle size={20} />}>
          <strong>Could not load terms.</strong> This list may be incomplete, so
          adding a term right now could change which one is active. Retry before
          making changes.
          <button
            onClick={fetchTerms}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              marginLeft: "12px",
              padding: "6px 14px",
              background: "white",
              color: "#b91c1c",
              border: "1px solid #fca5a5",
              borderRadius: "8px",
              fontWeight: 600,
              fontSize: "0.85rem",
              cursor: "pointer",
            }}
          >
            <RefreshCw size={14} /> Retry
          </button>
        </Notice>
      )}

      {isAdding && (
        <div
          style={{
            padding: "32px",
            marginBottom: "32px",
            backgroundColor: "white",
            borderRadius: "24px",
            border: "1px solid #e2e8f0",
            boxShadow: "0 10px 30px -10px rgba(0,0,0,0.05)",
            animation: "slideDown 0.3s ease",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "12px",
              marginBottom: "24px",
            }}
          >
            <div
              style={{
                width: "40px",
                height: "40px",
                borderRadius: "10px",
                background: "#ecfdf5",
                color: "#10b981",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <CalendarDays size={20} />
            </div>
            <h3
              style={{
                fontSize: "1.25rem",
                fontWeight: "700",
                color: "#0f172a",
                margin: 0,
              }}
            >
              Add New Term
            </h3>
          </div>

          <form
            onSubmit={handleAddTerm}
            style={{
              display: "flex",
              gap: "20px",
              alignItems: "flex-end",
              flexWrap: "wrap",
            }}
          >
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "8px",
                flex: "1 1 220px",
              }}
            >
              <label style={labelStyle}>Term Name</label>
              <input
                required
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="e.g. Spring 2027"
                style={inputStyle}
                onFocus={focusInput}
                onBlur={blurInput}
              />
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
              <label style={labelStyle}>First Day</label>
              <input
                required
                type="date"
                value={newStart}
                onChange={(e) => setNewStart(e.target.value)}
                style={inputStyle}
                onFocus={focusInput}
                onBlur={blurInput}
              />
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
              <label style={labelStyle}>Last Day</label>
              <input
                required
                type="date"
                value={newEnd}
                min={newStart || undefined}
                onChange={(e) => setNewEnd(e.target.value)}
                style={inputStyle}
                onFocus={focusInput}
                onBlur={blurInput}
              />
            </div>

            <label
              style={{
                ...labelStyle,
                display: "flex",
                alignItems: "center",
                gap: "8px",
                padding: "12px 0",
                cursor: "pointer",
              }}
            >
              <input
                type="checkbox"
                checked={newActive || isFirstTerm}
                disabled={isFirstTerm}
                onChange={(e) => setNewActive(e.target.checked)}
              />
              Make this the active term
            </label>
            {newActive && publishedTerm && (
              <p style={{ color: "#92400e", fontSize: "0.9rem", margin: "0 0 12px" }}>
                The public schedule keeps {publishedTerm.name}&apos;s tutors until you
                publish this term from the Shift Planner, which also makes it active.
              </p>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              style={{
                padding: "12px 24px",
                background: "linear-gradient(135deg, #10b981 0%, #059669 100%)",
                color: "white",
                border: "none",
                borderRadius: "12px",
                cursor: isSubmitting ? "not-allowed" : "pointer",
                fontWeight: "600",
                fontSize: "0.95rem",
                opacity: isSubmitting ? 0.7 : 1,
              }}
            >
              {isSubmitting ? "Saving…" : "Save Term"}
            </button>
          </form>
        </div>
      )}

      {loading ? (
        <p style={{ color: "#64748b" }}>Loading terms…</p>
      ) : loadError && terms.length === 0 ? null : terms.length === 0 ? (
        <div
          style={{
            padding: "48px 32px",
            textAlign: "center",
            backgroundColor: "white",
            borderRadius: "24px",
            border: "1px dashed #cbd5e1",
            color: "#64748b",
          }}
        >
          <CalendarOff size={36} style={{ marginBottom: "12px", opacity: 0.6 }} />
          <p style={{ fontWeight: 600, color: "#0f172a", marginBottom: "4px" }}>
            No terms yet
          </p>
          <p>
            Add a term to put its dates on the homepage and to keep
            &ldquo;Available Now&rdquo; quiet on holidays.
          </p>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
          {terms.map((term) => {
            const draft = holidayDrafts[term.id] ?? { name: "", date: "" };
            return (
              <div
                key={term.id}
                style={{
                  padding: "28px 32px",
                  backgroundColor: "white",
                  borderRadius: "24px",
                  border: term.isActive
                    ? "2px solid #10b981"
                    : "1px solid #e2e8f0",
                  boxShadow: "0 10px 30px -10px rgba(0,0,0,0.05)",
                }}
              >
                {/* Term header */}
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "flex-start",
                    gap: "16px",
                    flexWrap: "wrap",
                    marginBottom: "20px",
                  }}
                >
                  <div>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "12px",
                        marginBottom: "6px",
                      }}
                    >
                      <h3
                        style={{
                          fontSize: "1.35rem",
                          fontWeight: "700",
                          color: "#0f172a",
                          margin: 0,
                        }}
                      >
                        {term.name}
                      </h3>
                      {term.isActive && (
                        <span
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "6px",
                            padding: "4px 12px",
                            borderRadius: "999px",
                            background: "#ecfdf5",
                            color: "#059669",
                            fontSize: "0.8rem",
                            fontWeight: "700",
                          }}
                        >
                          <CheckCircle2 size={14} /> Active
                        </span>
                      )}
                      {now && getTermLifecycle(term, now.date) !== "current" && (
                        <span
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            padding: "4px 12px",
                            borderRadius: "999px",
                            background: "#f1f5f9",
                            color: "#475569",
                            fontSize: "0.8rem",
                            fontWeight: "700",
                          }}
                        >
                          {getTermLifecycle(term, now.date) === "ended"
                            ? "Ended"
                            : "Not started"}
                        </span>
                      )}
                    </div>
                    <p
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "8px",
                        color: "#64748b",
                        margin: 0,
                      }}
                    >
                      <CalendarDays size={16} />
                      {formatTermDate(term.startDate)} → {formatTermDate(term.endDate)}
                    </p>
                  </div>

                  <div style={{ display: "flex", gap: "10px" }}>
                    {!term.isActive && (
                      <button
                        onClick={() => handleSetActive(term)}
                        style={{
                          padding: "10px 18px",
                          background: "white",
                          color: "#059669",
                          border: "1px solid #a7f3d0",
                          borderRadius: "12px",
                          cursor: "pointer",
                          fontWeight: "600",
                          fontSize: "0.9rem",
                        }}
                      >
                        Set Active
                      </button>
                    )}
                    <button
                      onClick={() => handleDeleteTerm(term)}
                      title="Delete term"
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "6px",
                        padding: "10px 16px",
                        background: "white",
                        color: "#ef4444",
                        border: "1px solid #fca5a5",
                        borderRadius: "12px",
                        cursor: "pointer",
                        fontWeight: "600",
                        fontSize: "0.9rem",
                      }}
                    >
                      <Trash2 size={16} /> Delete
                    </button>
                  </div>
                </div>

                {/* Tutor availability form */}
                <div
                  style={{
                    borderTop: "1px solid #f1f5f9",
                    padding: "20px 0",
                  }}
                >
                  <h4
                    style={{
                      fontSize: "0.8rem",
                      fontWeight: "700",
                      letterSpacing: "0.06em",
                      textTransform: "uppercase",
                      color: "#64748b",
                      margin: "0 0 12px 0",
                    }}
                  >
                    Tutor Availability Form ({term.submissionCount} received)
                  </h4>

                  {term.availabilityCode ? (
                    <div
                      style={{
                        display: "flex",
                        gap: "10px",
                        alignItems: "center",
                        flexWrap: "wrap",
                      }}
                    >
                      <code
                        style={{
                          flex: "1 1 320px",
                          padding: "10px 14px",
                          background: "#ecfdf5",
                          border: "1px solid #a7f3d0",
                          borderRadius: "12px",
                          color: "#065f46",
                          fontSize: "0.9rem",
                          overflowWrap: "anywhere",
                        }}
                      >
                        {formLink(term.availabilityCode)}
                      </code>
                      <button
                        onClick={() => copyLink(term.availabilityCode!)}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "6px",
                          padding: "10px 18px",
                          background: "#0f172a",
                          color: "white",
                          border: "none",
                          borderRadius: "12px",
                          cursor: "pointer",
                          fontWeight: "600",
                          fontSize: "0.9rem",
                        }}
                      >
                        <Copy size={16} /> Copy Link
                      </button>
                      <button
                        onClick={() => handleNewLink(term)}
                        style={{
                          padding: "10px 16px",
                          background: "white",
                          color: "#475569",
                          border: "1px solid #cbd5e1",
                          borderRadius: "12px",
                          cursor: "pointer",
                          fontWeight: "600",
                          fontSize: "0.9rem",
                        }}
                      >
                        New Link
                      </button>
                      <button
                        onClick={() => handleCloseForm(term)}
                        style={{
                          padding: "10px 16px",
                          background: "white",
                          color: "#ef4444",
                          border: "1px solid #fca5a5",
                          borderRadius: "12px",
                          cursor: "pointer",
                          fontWeight: "600",
                          fontSize: "0.9rem",
                        }}
                      >
                        Close Form
                      </button>
                    </div>
                  ) : (
                    <div
                      style={{
                        display: "flex",
                        gap: "16px",
                        alignItems: "center",
                        flexWrap: "wrap",
                      }}
                    >
                      <p style={{ color: "#94a3b8", fontSize: "0.9rem", margin: 0 }}>
                        Closed. Open it to get a link for your email asking
                        tutors for their {term.name} availability.
                      </p>
                      <button
                        onClick={() => issueFormLink(term)}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "6px",
                          padding: "10px 18px",
                          background: "white",
                          color: "#059669",
                          border: "1px solid #a7f3d0",
                          borderRadius: "12px",
                          cursor: "pointer",
                          fontWeight: "600",
                          fontSize: "0.9rem",
                        }}
                      >
                        <Link2 size={16} /> Open Form
                      </button>
                    </div>
                  )}
                </div>

                {/* Building hours */}
                <div
                  style={{
                    borderTop: "1px solid #f1f5f9",
                    padding: "20px 0",
                  }}
                >
                  <h4
                    style={{
                      fontSize: "0.8rem",
                      fontWeight: "700",
                      letterSpacing: "0.06em",
                      textTransform: "uppercase",
                      color: "#64748b",
                      margin: "0 0 12px 0",
                    }}
                  >
                    Building Hours
                  </h4>
                  <BuildingHoursEditor term={term} onSaved={fetchTerms} />
                </div>

                {/* Closed days */}
                <div
                  style={{
                    borderTop: "1px solid #f1f5f9",
                    paddingTop: "20px",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: "12px",
                      flexWrap: "wrap",
                      margin: "0 0 12px 0",
                    }}
                  >
                    <h4
                      style={{
                        fontSize: "0.8rem",
                        fontWeight: "700",
                        letterSpacing: "0.06em",
                        textTransform: "uppercase",
                        color: "#64748b",
                        margin: 0,
                      }}
                    >
                      Closed Days ({term.holidays.length})
                    </h4>
                    <button
                      type="button"
                      onClick={() => handleAddEvcDays(term)}
                      title="Adds the EVC holidays and breaks that fall in this term's dates. Days already listed stay as they are."
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "6px",
                        padding: "6px 12px",
                        background: "white",
                        color: "#334155",
                        border: "1px solid #cbd5e1",
                        borderRadius: "10px",
                        cursor: "pointer",
                        fontWeight: "600",
                        fontSize: "0.8rem",
                      }}
                    >
                      <CalendarOff size={14} /> Add EVC Closed Days
                    </button>
                  </div>

                  {term.holidays.length === 0 ? (
                    <p style={{ color: "#94a3b8", fontSize: "0.9rem", margin: "0 0 16px 0" }}>
                      No closed days yet. Press Add EVC Closed Days, or add a day
                      below, so tutors aren&apos;t shown as available.
                    </p>
                  ) : (
                    <ul
                      style={{
                        listStyle: "none",
                        padding: 0,
                        margin: "0 0 16px 0",
                        display: "flex",
                        flexWrap: "wrap",
                        gap: "8px",
                      }}
                    >
                      {groupClosedDays(term.holidays).map((group) => (
                        <li
                          key={group.days[0].id}
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "8px",
                            padding: "6px 6px 6px 14px",
                            borderRadius: "999px",
                            background: "#fffbeb",
                            border: "1px solid #fcd34d",
                            color: "#92400e",
                            fontSize: "0.85rem",
                            fontWeight: "600",
                          }}
                        >
                          {group.name}
                          <span style={{ fontWeight: 500, opacity: 0.8 }}>
                            {formatDateRange(group.start, group.end)}
                            {group.days.length > 1 && ` · ${group.days.length} days`}
                          </span>
                          <button
                            onClick={() => handleDeleteClosedDays(term, group)}
                            title={
                              group.days.length === 1
                                ? `Remove ${group.name}`
                                : `Remove all ${group.days.length} days of ${group.name}`
                            }
                            aria-label={
                              group.days.length === 1
                                ? `Remove ${group.name}`
                                : `Remove all ${group.days.length} days of ${group.name}`
                            }
                            style={{
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              width: "22px",
                              height: "22px",
                              borderRadius: "50%",
                              border: "none",
                              background: "rgba(146, 64, 14, 0.1)",
                              color: "#92400e",
                              cursor: "pointer",
                            }}
                          >
                            <X size={12} />
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}

                  <form
                    onSubmit={(e) => handleAddHoliday(term, e)}
                    style={{
                      display: "flex",
                      gap: "12px",
                      alignItems: "center",
                      flexWrap: "wrap",
                    }}
                  >
                    <input
                      required
                      type="text"
                      value={draft.name}
                      onChange={(e) =>
                        updateDraft(term.id, { name: e.target.value })
                      }
                      placeholder="e.g. Veterans Day"
                      style={{ ...inputStyle, padding: "10px 14px", flex: "1 1 200px" }}
                      onFocus={focusInput}
                      onBlur={blurInput}
                    />
                    <input
                      required
                      type="date"
                      value={draft.date}
                      min={term.startDate}
                      max={term.endDate}
                      onChange={(e) =>
                        updateDraft(term.id, { date: e.target.value })
                      }
                      style={{ ...inputStyle, padding: "10px 14px" }}
                      onFocus={focusInput}
                      onBlur={blurInput}
                    />
                    <button
                      type="submit"
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "6px",
                        padding: "10px 18px",
                        background: "#0f172a",
                        color: "white",
                        border: "none",
                        borderRadius: "12px",
                        cursor: "pointer",
                        fontWeight: "600",
                        fontSize: "0.9rem",
                      }}
                    >
                      <Plus size={16} /> Add Closed Day
                    </button>
                  </form>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
