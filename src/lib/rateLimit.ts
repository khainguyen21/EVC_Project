import "server-only";
import { createHash } from "node:crypto";
import { prisma } from "@/lib/client";

const WINDOW_MS = 60 * 60 * 1000;
const MAX_PER_WINDOW = 50;
/** Wrong sign-ins from one network in 15 minutes before it has to wait. */
export const MAX_LOGIN_TRIES = 10;
const LOGIN_WINDOW_MS = 15 * 60 * 1000;

/** `purpose` keeps sign-ins and form submissions from using up each other's limit. */
function hashIp(headers: Headers, purpose = ""): string {
  const ip =
    headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    headers.get("x-real-ip") ||
    "unknown";
  return createHash("sha256")
    .update(`${process.env.SESSION_SECRET ?? ""}:${purpose}${ip}`)
    .digest("hex");
}

/**
 * Records one public submission attempt and says whether it is allowed:
 * at most 50 per IP per hour. Tutors on campus Wi-Fi share a few public
 * addresses, so the limit has to cover a whole room of them.
 *
 * Counted in the database because Vercel runs many short-lived instances and
 * an in-memory counter would reset between them. IPs are hashed with the
 * session secret, so the table never holds a raw address.
 */
export async function allowSubmissionAttempt(request: Request): Promise<boolean> {
  const ipHash = hashIp(request.headers);
  const since = new Date(Date.now() - WINDOW_MS);
  const recent = await prisma.submissionAttempt.count({
    where: { ipHash, createdAt: { gte: since } },
  });
  if (recent >= MAX_PER_WINDOW) return false;

  await prisma.submissionAttempt.create({ data: { ipHash } });
  // Nothing older than the window matters; keep the table from growing.
  await prisma.submissionAttempt.deleteMany({
    where: { createdAt: { lt: since } },
  });
  return true;
}

/**
 * Counts a sign-in before its password is checked, and says whether this
 * network may still try. Counting first means a burst of guesses sent at the
 * same moment can't all slip in under the limit.
 *
 * Campus Wi-Fi shares a few public addresses, so the wait is short, and tries
 * made while waiting aren't counted: they would only push the wait back.
 */
export async function allowLoginAttempt(headers: Headers): Promise<boolean> {
  const ipHash = hashIp(headers, "login:");
  const { id } = await prisma.submissionAttempt.create({ data: { ipHash } });
  const recent = await prisma.submissionAttempt.count({
    where: { ipHash, createdAt: { gte: new Date(Date.now() - LOGIN_WINDOW_MS) } },
  });
  if (recent > MAX_LOGIN_TRIES) {
    await prisma.submissionAttempt.deleteMany({ where: { id } });
    return false;
  }
  await prisma.submissionAttempt.deleteMany({
    where: { createdAt: { lt: new Date(Date.now() - WINDOW_MS) } },
  });
  return true;
}

/** A correct password clears the count, so only wrong ones add up. */
export async function clearLoginAttempts(headers: Headers): Promise<void> {
  await prisma.submissionAttempt.deleteMany({ where: { ipHash: hashIp(headers, "login:") } });
}
