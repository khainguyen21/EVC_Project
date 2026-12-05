import Image from 'next/image'
import Link from 'next/link'
import { AlertTriangle, ArrowRight, CalendarPlus, Check, CheckCircle2, Circle, CircleDashed, Clock, Globe, LogOut, MapPin, Users } from 'lucide-react'
import { logout } from '@/app/actions/auth'
import { ChecklistTermPicker, CopyFormLink, StepLink } from '@/components/admin/DashboardChecklist'
import { overpass } from '@/components/fonts'
import styles from '@/components/admin/AdminDashboard.module.css'
import { hereStep, stepLook, termFinished, type ChecklistStep, type TermStatusKind } from '@/utils/adminChecklist'
import type { DashboardChecklist } from '@/app/admin/page'

/**
 * The Dashboard as drawn: the green sign with the term and "Your terms", then
 * the four steps as a route, then Manage Staff. admin/page.tsx loads the data.
 *
 * checklist: undefined = it failed to load, null = there are no terms yet.
 */
export default function DashboardView({
  checklist,
  termAlert,
}: {
  checklist: DashboardChecklist | undefined
  termAlert: string | null
}) {
  const doneCount = checklist ? checklist.steps.filter((s) => s.state === 'done').length : 0
  // Steps 1 to 3 done: the same "Done" the term's status says, even though
  // step 4 (printing) can't be ticked off.
  const finished = checklist ? termFinished(checklist.steps) : false
  const here = checklist ? hereStep(checklist.steps) : null

  return (
    <div className={`${overpass.variable} ${styles.page}`}>
      <header className={styles.sign}>
        <div className={styles.signFrame}>
          <div className={styles.signTop}>
            <Image
              src="/img/EVClogo.png"
              alt="Evergreen Valley College logo"
              className={styles.logo}
              width={400}
              height={300}
              priority
            />
            <form action={logout}>
              <button type="submit" className={styles.signButton}>
                <LogOut size={16} aria-hidden="true" />
                Sign Out
              </button>
            </form>
          </div>

          <h1 className={styles.title}>
            <span className={styles.srOnly}>Dashboard: </span>
            {checklist ? checklist.term.name : 'Dashboard'}
          </h1>
          <p className={styles.lede}>
            {checklist && finished ? (
              <>
                <strong>Done. On the website now.</strong> Print or save the PDF in step 4 whenever you need a fresh
                copy.
              </>
            ) : (
              <>
                {checklist && (
                  <>
                    <strong>
                      {doneCount} of {checklist.steps.length} steps done.
                    </strong>{' '}
                  </>
                )}
                Your work for each term, in order. Each step shows where things stand and opens the page to do it.
              </>
            )}
          </p>
          {checklist && (
            <div className={styles.meter} aria-hidden="true">
              {checklist.steps.map((s) => (
                <span
                  key={s.number}
                  className={`${styles.meterBar} ${s.state === 'done' || finished ? styles.meterBarDone : ''}`}
                />
              ))}
            </div>
          )}

          {checklist && checklist.overview.length < 2 && <ShownStatus checklist={checklist} />}

          {checklist && (
            <TermOverview rows={checklist.overview} terms={checklist.terms} shownId={checklist.term.id} />
          )}
        </div>
      </header>

      {termAlert && (
        <Link href="/admin/terms" className={styles.alert}>
          <AlertTriangle size={20} aria-hidden="true" />
          <span>
            {termAlert}{' '}
            <span className={styles.alertLink}>
              Manage terms
              <ArrowRight size={16} aria-hidden="true" />
            </span>
          </span>
        </Link>
      )}

      {checklist === undefined ? (
        <p className={styles.notice}>
          <AlertTriangle size={20} aria-hidden="true" />
          <span>The checklist didn&apos;t load. Refresh the page to try again. The pages in the sidebar still work.</span>
        </p>
      ) : checklist === null ? (
        <p className={styles.notice}>
          <CalendarPlus size={20} aria-hidden="true" />
          <span>
            No terms yet. Start with step 1:{' '}
            <Link href="/admin/terms" className={styles.inlineLink}>
              add a term on Terms &amp; Holidays
            </Link>
            .
          </span>
        </p>
      ) : (
        <section aria-labelledby="steps-title">
          <div className={styles.routeHead}>
            <h2 id="steps-title" className={styles.routeTitle}>
              Steps for {checklist.term.name}
            </h2>
          </div>

          <ol className={styles.route}>
            {checklist.steps.map((step) => (
              <StepRow
                key={step.number}
                step={step}
                termId={checklist.term.id}
                here={here}
                formCode={step.number === 1 ? checklist.term.availabilityCode : null}
              />
            ))}
          </ol>

          {checklist.nextTermMissing && (
            <p className={styles.nextTerm}>
              <CalendarPlus size={20} aria-hidden="true" />
              <span>
                Getting ready for next term? Add it on{' '}
                <Link href="/admin/terms" className={styles.inlineLink}>
                  Terms &amp; Holidays
                </Link>
                . This checklist moves to the new term once it&apos;s added.
              </span>
            </p>
          )}
        </section>
      )}

      <section className={styles.anytime} aria-labelledby="anytime-title">
        <div className={styles.anytimeText}>
          <h2 id="anytime-title" className={styles.anytimeTitle}>
            Anytime: Manage Staff
          </h2>
          <p className={styles.anytimeLede}>
            Fix one tutor&apos;s details on the public schedule, or add professors and staff. Not part of the steps above.
          </p>
        </div>
        <Link href="/admin/tutors" className={styles.button}>
          <Users size={18} aria-hidden="true" />
          Open Manage Staff
        </Link>
      </section>
    </div>
  )
}

/**
 * The tag next to a step's title. Step 4 is never "done" (printing can't be
 * tracked), so once it can be done it says "Ready" rather than nagging "To do".
 */
function stepTag(step: ChecklistStep): { kind: 'done' | 'todo' | 'ready' | 'waiting'; label: string } {
  if (step.state === 'done') return { kind: 'done', label: 'Done' }
  if (step.state === 'waiting') return { kind: 'waiting', label: 'Not yet' }
  return step.number === 4 ? { kind: 'ready', label: 'Ready' } : { kind: 'todo', label: 'To do' }
}

function StepRow({
  step,
  termId,
  here,
  formCode,
}: {
  step: ChecklistStep
  termId: number
  here: ChecklistStep['number'] | null
  formCode: string | null
}) {
  const look = stepLook(step, here)
  const isHere = look === 'primary'
  const tag = stepTag(step)
  const TagIcon = tag.kind === 'done' ? Check : tag.kind === 'waiting' ? Clock : Circle
  return (
    <li
      className={`${styles.step} ${isHere ? styles.stepHere : ''}`}
      data-state={step.state}
      aria-current={isHere ? 'step' : undefined}
    >
      <div className={styles.stepPlate} aria-hidden="true">
        {step.state === 'done' ? <Check size={24} strokeWidth={3} /> : <span>{step.number}</span>}
      </div>

      <div className={styles.stepBody}>
        {isHere && (
          <p className={styles.here}>
            <MapPin size={15} aria-hidden="true" />
            You are here
          </p>
        )}
        <div className={styles.stepHead}>
          <h3 className={styles.stepTitle}>
            Step {step.number}. {step.title}
          </h3>
          <span className={styles.stepTag} data-kind={tag.kind}>
            <TagIcon size={13} strokeWidth={2.5} aria-hidden="true" /> {tag.label}
          </span>
        </div>
        <p className={styles.stepSummary}>{step.summary}</p>
        {step.details.length > 0 && (
          <ul className={styles.stepDetails}>
            {step.details.map((d) => (
              <li key={d}>{d}</li>
            ))}
          </ul>
        )}
        {formCode && <CopyFormLink code={formCode} />}
      </div>

      <div className={styles.stepAction}>
        <StepLink
          href={step.href}
          termId={termId}
          label={step.linkLabel}
          look={look}
        />
      </div>
    </li>
  )
}

type Checklist = NonNullable<DashboardChecklist>
type OverviewRow = Checklist['overview'][number]

const STATUS_ICON: Record<TermStatusKind, typeof Circle> = {
  done: CheckCircle2,
  attention: AlertTriangle,
  progress: Circle,
  waiting: Clock,
  notStarted: CircleDashed,
}

/**
 * Every current term at a glance, listed on the sign like its destinations,
 * so the one that needs work stands out and it's obvious which term the steps
 * below are for. Each row opens that term's checklist; the picker reaches
 * older terms too.
 */
function TermOverview({
  rows,
  terms,
  shownId,
}: {
  rows: OverviewRow[]
  terms: Checklist['terms']
  shownId: number
}) {
  const showRows = rows.length >= 2
  if (!showRows && terms.length < 2) return null
  return (
    <section className={styles.signPanel} aria-labelledby={showRows ? 'your-terms' : undefined}>
      <div className={styles.signPanelHead}>
        {showRows && (
          <h2 id="your-terms" className={styles.signHeading}>
            Your terms
          </h2>
        )}
        <ChecklistTermPicker terms={terms} selectedId={shownId} />
      </div>
      {showRows && (
        <ul className={styles.terms}>
          {rows.map((row) => {
            const shown = row.id === shownId
            const Icon = STATUS_ICON[row.status.kind]
            return (
              <li key={row.id}>
                <Link
                  href={`/admin?term=${row.id}`}
                  aria-current={shown ? 'true' : undefined}
                  className={`${styles.termRow} ${shown ? styles.termRowShown : ''}`}
                >
                  <span className={styles.termText}>
                    <span className={styles.termName}>{row.name}</span>
                    <span className={styles.termDates}>{row.dates}</span>
                    {row.startsSoon && (
                      <span className={styles.termSoon}>
                        <Clock size={14} aria-hidden="true" /> {row.startsSoon}
                      </span>
                    )}
                    {row.onPublicSite && (
                      <span className={styles.termWeb}>
                        <Globe size={14} aria-hidden="true" /> On the website
                      </span>
                    )}
                  </span>
                  <span className={styles.termRight}>
                    <span className={styles.termStatus} data-kind={row.status.kind}>
                      <Icon size={15} aria-hidden="true" /> {row.status.label}
                    </span>
                    <span className={styles.termGo}>
                      {shown ? (
                        'Showing below'
                      ) : (
                        <>
                          <span className={styles.termGoText}>Open</span>
                          <ArrowRight size={15} aria-hidden="true" />
                        </>
                      )}
                    </span>
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}

/**
 * With one term there is no "Your terms" list, so the sign says where that
 * term stands itself (for example "Ready. Publish after Fall 2026 ends").
 */
function ShownStatus({ checklist }: { checklist: Checklist }) {
  const row = checklist.overview.find((r) => r.id === checklist.term.id)
  if (!row) return null
  const Icon = STATUS_ICON[row.status.kind]
  return (
    <p className={styles.shownStatus}>
      <span className={styles.termStatus} data-kind={row.status.kind}>
        <Icon size={15} aria-hidden="true" /> {row.status.label}
      </span>
      {row.startsSoon && (
        <span className={styles.termSoon}>
          <Clock size={14} aria-hidden="true" /> {row.startsSoon}
        </span>
      )}
    </p>
  )
}
