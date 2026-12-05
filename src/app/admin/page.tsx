import { redirect } from 'next/navigation'
import DashboardView from '@/components/admin/DashboardView'
import { prisma } from '@/lib/client'
import { getSession } from '@/lib/session'
import { getActiveTermSafe } from '@/lib/activeTerm'
import { TERM_INCLUDE, serializeTerm } from '@/lib/terms'
import { loadPublishPlan } from '@/lib/publish'
import { getCampusNow } from '@/utils/availability'
import { formatTermDate, getTermLifecycle } from '@/utils/term'
import { samePublicRows } from '@/utils/publish'
import {
  buildChecklist,
  buildingsWithHours,
  needsNextTerm,
  pickChecklistTerm,
  shortDate,
  startsSoonLabel,
  termStatus,
  termToWaitFor,
  termsForOverview,
  type ChecklistInput,
} from '@/utils/adminChecklist'
import type { PublicTutorRow } from '@/utils/publish'

// The admin must always see the real current state — never a build-time
// snapshot of which term is active.
export const dynamic = 'force-dynamic'

type OverviewTerm = ReturnType<typeof serializeTerm> & { availabilityCode: string | null }

/** Everything the checklist needs for one term, read from the database. */
async function loadChecklistInput(
  term: OverviewTerm,
  terms: OverviewTerm[],
  today: string,
  publicTermId: number | null,
): Promise<ChecklistInput> {
  const [counts, plan, lastForTerm] = await Promise.all([
    prisma.availabilitySubmission.groupBy({
      by: ['status'],
      where: { termId: term.id },
      _count: { _all: true },
    }),
    loadPublishPlan(term.id),
    prisma.publication.findFirst({
      where: { termId: term.id },
      orderBy: { createdAt: 'desc' },
      select: { createdAt: true, published: true },
    }),
  ])
  const count = (s: string) => counts.find((c) => c.status === s)?._count._all ?? 0
  const waitFor = termToWaitFor(term, terms, today)
  return {
    term: {
      ...term,
      holidayCount: term.holidays.length,
      buildingsWithHours: buildingsWithHours(term.buildingHours),
    },
    replies: { pending: count('pending'), approved: count('approved'), declined: count('declined') },
    plan: {
      withShifts: plan.tutors.length,
      approvedNoShifts: plan.noShifts.length,
      needsReview: plan.needsReview.length,
    },
    publish: {
      lastPublishedAt: lastForTerm?.createdAt.toISOString() ?? null,
      // Only ever written by publishTerm.
      changedSince:
        lastForTerm !== null && !samePublicRows(plan.tutors, lastForTerm.published as PublicTutorRow[]),
      onPublicSite: publicTermId === term.id,
      waitFor: waitFor && { name: waitFor.name, endDate: waitFor.endDate },
    },
  }
}

async function loadChecklist(pickedId: number | null) {
  const today = getCampusNow().date
  const [rows, lastPublication] = await Promise.all([
    prisma.term.findMany({ include: TERM_INCLUDE, orderBy: { startDate: 'desc' } }),
    prisma.publication.findFirst({ orderBy: { createdAt: 'desc' }, select: { termId: true } }),
  ])
  const terms = rows.map((row) => ({ ...serializeTerm(row), availabilityCode: row.availabilityCode }))
  const term = pickChecklistTerm(terms, today, pickedId)
  if (!term) return null
  const publicTermId = lastPublication?.termId ?? null

  // The shown term is always in the overview, so its input is loaded once
  // and shared with the checklist below.
  const overviewTerms = termsForOverview(terms, today, publicTermId, term.id)
  const inputs = await Promise.all(
    overviewTerms.map((t) => loadChecklistInput(t, terms, today, publicTermId)),
  )
  const shownInput = inputs[overviewTerms.findIndex((t) => t.id === term.id)]

  return {
    term,
    terms: terms.map((t) => ({ id: t.id, name: t.name })),
    steps: buildChecklist(shownInput),
    overview: overviewTerms.map((t, i) => {
      const status = termStatus(inputs[i])
      return {
        id: t.id,
        name: t.name,
        dates: `${shortDate(t.startDate)} to ${shortDate(t.endDate)}`,
        onPublicSite: t.id === publicTermId,
        status,
        // Only worth saying while there's still work to do for it.
        startsSoon: status.kind === 'done' ? null : startsSoonLabel(today, t.startDate),
      }
    }),
    nextTermMissing: needsNextTerm(term, terms, today),
  }
}

export default async function AdminDashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ term?: string | string[] }>
}) {
  // The proxy already guards /admin; checked again because this page shows
  // the private form link.
  if (!(await getSession())) redirect('/admin/login')

  const raw = (await searchParams).term
  const parsed = Number(Array.isArray(raw) ? raw[0] : raw)
  const pickedId = Number.isInteger(parsed) && parsed > 0 ? parsed : null

  // Surfaced here because this is the first page after login: if the active
  // term has lapsed, students are seeing "Semester Over" right now.
  const activeTerm = await getActiveTermSafe()
  const lifecycle = activeTerm ? getTermLifecycle(activeTerm, getCampusNow().date) : null
  const termAlert =
    !activeTerm
      ? 'No term is active, so the homepage banner has no dates and closed days are not applied.'
      : lifecycle === 'ended'
        ? `${activeTerm.name} ended on ${formatTermDate(activeTerm.endDate)}. Students see “Semester Over” and live availability is switched off.`
        : lifecycle === 'upcoming'
          ? `${activeTerm.name} starts ${formatTermDate(activeTerm.startDate)}. Until then students see “Not Yet In Session”.`
          : null

  let checklist: DashboardChecklist | undefined
  try {
    checklist = await loadChecklist(pickedId)
  } catch (error) {
    console.error('[admin dashboard checklist]', error)
    checklist = undefined
  }

  return <DashboardView checklist={checklist} termAlert={termAlert} />
}

export type DashboardChecklist = Awaited<ReturnType<typeof loadChecklist>>
