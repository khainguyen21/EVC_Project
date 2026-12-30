import 'dotenv/config'
import { writeFileSync } from 'fs'
import { Pool } from 'pg'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '../src/generated/prisma'

/**
 * Puts back the student tutors a mistaken Publish removed.
 *
 * Publish keeps the tutors it removed on its Publication row ("replaced").
 * This script copies them back onto the public schedule, makes the term you
 * name active again, and deletes that Publication so the planner shows the
 * term as never published. Professors and staff are never touched.
 *
 * Step 1, read only (writes a backup file, changes nothing):
 *   DOTENV_CONFIG_PATH=.env.live npx ts-node --project prisma/tsconfig.json prisma/undo-last-publish.ts check
 *
 * Step 2, using the numbers step 1 printed:
 *   DOTENV_CONFIG_PATH=.env.live npx ts-node --project prisma/tsconfig.json prisma/undo-last-publish.ts apply <publicationId> <termIdToMakeActive>
 *
 * Leave out DOTENV_CONFIG_PATH to run it against the test database in .env.
 */

type Row = {
  name: string
  subjects: { name: string; field: string }[]
  schedules: { day: string; start: string; end: string; location: string }[]
  studentId?: string | null
}

const pool = new Pool({ connectionString: process.env.DATABASE_URL })
const prisma = new PrismaClient({ adapter: new PrismaPg(pool) })

function host(): string {
  try {
    return new URL(process.env.DATABASE_URL ?? '').hostname
  } catch {
    return '(DATABASE_URL missing or unreadable)'
  }
}

function sortedNames(names: string[]): string {
  return JSON.stringify([...names].sort())
}

async function load() {
  const [terms, publications, tutorsNow] = await Promise.all([
    prisma.term.findMany({ orderBy: { startDate: 'asc' }, select: { id: true, name: true, isActive: true } }),
    prisma.publication.findMany({
      orderBy: { createdAt: 'desc' },
      take: 3,
      include: { term: { select: { name: true } } },
    }),
    prisma.tutor.findMany({
      where: { type: 'tutor' },
      include: { subjects: true, schedules: true },
      orderBy: { name: 'asc' },
    }),
  ])
  return { terms, publications, tutorsNow }
}

function saveBackup(state: Awaited<ReturnType<typeof load>>): string {
  const latest = state.publications[0]
  const file = `publish-backup-${latest?.id ?? 'none'}-${Date.now()}.json`
  writeFileSync(file, JSON.stringify({ databaseHost: host(), savedAt: new Date().toISOString(), ...state }, null, 2))
  return file
}

async function check() {
  const state = await load()
  const { terms, publications, tutorsNow } = state
  console.log(`Database: ${host()}\n`)

  console.log('Terms:')
  for (const t of terms) console.log(`  id ${t.id}  ${t.name}${t.isActive ? '   <- active now' : ''}`)

  console.log('\nLatest publishes (newest first):')
  for (const p of publications) {
    const replaced = p.replaced as Row[]
    const published = p.published as Row[]
    console.log(
      `  publication ${p.id}  ${p.term.name}  at ${p.createdAt.toISOString()}  ` +
        `removed ${replaced.length} tutors (${replaced.reduce((n, t) => n + t.schedules.length, 0)} shifts), ` +
        `put up ${published.length}`,
    )
  }

  console.log(`\nStudent tutors on the public schedule now: ${tutorsNow.length}`)
  for (const t of tutorsNow.slice(0, 5)) console.log(`  ${t.name} (${t.schedules.length} shifts)`)
  if (tutorsNow.length > 5) console.log(`  ...and ${tutorsNow.length - 5} more`)

  const latest = publications[0]
  if (latest) {
    const restore = latest.replaced as Row[]
    console.log(
      `\napply ${latest.id} <termId> would put back ${restore.length} tutors with ` +
        `${restore.reduce((n, t) => n + t.subjects.length, 0)} subjects and ` +
        `${restore.reduce((n, t) => n + t.schedules.length, 0)} shifts.`,
    )
  }
  console.log(`\nBackup saved to ${saveBackup(state)} (nothing in the database was changed).`)
}

async function apply(publicationId: number, termId: number) {
  const state = await load()
  const latest = state.publications[0]
  const term = state.terms.find((t) => t.id === termId)

  // Every check runs before anything is written.
  if (!latest) throw new Error('There is no publish to undo.')
  if (latest.id !== publicationId) {
    throw new Error(`The latest publish is ${latest.id}, not ${publicationId}. Run "check" again.`)
  }
  if (!term) throw new Error(`There is no term with id ${termId}. Run "check" to see the ids.`)
  const restore = latest.replaced as Row[]
  if (restore.length === 0) throw new Error('That publish removed no tutors, so there is nothing to put back.')
  const published = latest.published as Row[]
  if (sortedNames(state.tutorsNow.map((t) => t.name)) !== sortedNames(published.map((t) => t.name))) {
    throw new Error(
      'The student tutors on the schedule are not the ones that publish put up, so something changed ' +
        'since. Stopping so nothing newer is lost.',
    )
  }

  console.log(`Database: ${host()}`)
  console.log(`Backup saved to ${saveBackup(state)}`)

  const previous = state.publications[1]
  const result = await prisma.$transaction(async (tx) => {
    // Subjects and shifts go with them (onDelete: Cascade).
    const removed = await tx.tutor.deleteMany({ where: { type: 'tutor' } })

    const created = await tx.tutor.createManyAndReturn({
      data: restore.map((t) => ({ name: t.name, type: 'tutor', studentId: t.studentId ?? null })),
      select: { id: true, name: true },
    })
    if (created.length !== restore.length || created.some((row, i) => row.name !== restore[i].name)) {
      throw new Error('Created tutors came back out of order; nothing was changed.')
    }
    await tx.subject.createMany({
      data: restore.flatMap((t, i) => t.subjects.map((s) => ({ name: s.name, field: s.field, tutorId: created[i].id }))),
    })
    await tx.schedule.createMany({
      data: restore.flatMap((t, i) =>
        t.schedules.map((s) => ({ day: s.day, start: s.start, end: s.end, location: s.location, tutorId: created[i].id })),
      ),
    })

    await tx.publication.delete({ where: { id: latest.id } })
    if (previous) {
      await tx.siteSettings.update({ where: { id: 1 }, data: { scheduleLastUpdated: previous.createdAt } })
    }
    await tx.term.updateMany({ where: { isActive: true, id: { not: termId } }, data: { isActive: false } })
    await tx.term.update({ where: { id: termId }, data: { isActive: true } })

    return { removed: removed.count, created: created.length }
  })

  console.log(
    `Done. Took off ${result.removed} tutor(s), put back ${result.created}, ` +
      `made "${term.name}" the active term and removed publication ${latest.id}.`,
  )
}

async function main() {
  const [mode, a, b] = process.argv.slice(2)
  if (mode === 'check') return check()
  if (mode === 'apply' && /^\d+$/.test(a ?? '') && /^\d+$/.test(b ?? '')) return apply(Number(a), Number(b))
  console.error('Use "check", or "apply <publicationId> <termIdToMakeActive>".')
  process.exitCode = 1
}

main()
  .catch((error) => {
    console.error(`❌ ${error instanceof Error ? error.message : String(error)}`)
    process.exitCode = 1
  })
  .finally(async () => {
    await prisma.$disconnect()
    await pool.end()
  })
