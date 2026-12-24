import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

type Row = { id: number; ipHash: string; createdAt: Date };
type Where = { id?: number; ipHash?: string; createdAt?: { gte?: Date; lt?: Date } };
const table = vi.hoisted(() => ({ rows: [] as Row[], nextId: 1 }));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/client", () => {
  const matches = (row: Row, where: Where) =>
    (where.id === undefined || row.id === where.id) &&
    (where.ipHash === undefined || row.ipHash === where.ipHash) &&
    (!where.createdAt?.gte || row.createdAt >= where.createdAt.gte) &&
    (!where.createdAt?.lt || row.createdAt < where.createdAt.lt);
  return {
    prisma: {
      submissionAttempt: {
        create: async ({ data }: { data: { ipHash: string } }) => {
          const row = { id: table.nextId++, createdAt: new Date(), ...data };
          table.rows.push(row);
          return row;
        },
        count: async ({ where }: { where: Where }) => table.rows.filter((r) => matches(r, where)).length,
        deleteMany: async ({ where }: { where: Where }) => {
          table.rows = table.rows.filter((r) => !matches(r, where));
        },
      },
    },
  };
});

import {
  MAX_ID_TRIES,
  MAX_LOGIN_TRIES,
  allowLoginAttempt,
  allowSubmissionAttempt,
  clearLoginAttempts,
  limitIdGuesses,
} from "./rateLimit";

const from = (ip: string) => new Headers({ "x-forwarded-for": ip });
const MINUTE = 60 * 1000;

async function tries(count: number, ip = "1.1.1.1") {
  const results: boolean[] = [];
  for (let i = 0; i < count; i++) results.push(await allowLoginAttempt(from(ip)));
  return results.filter(Boolean).length;
}

beforeEach(() => {
  table.rows = [];
  vi.useFakeTimers({ now: new Date("2027-01-14T10:00:00-08:00") });
});
afterEach(() => vi.useRealTimers());

describe("allowLoginAttempt", () => {
  it("allows 10 tries, then makes the network wait", async () => {
    expect(await tries(MAX_LOGIN_TRIES + 5)).toBe(MAX_LOGIN_TRIES);
  });

  it("lets it try again after 15 minutes, even if it kept trying meanwhile", async () => {
    await tries(MAX_LOGIN_TRIES);
    vi.advanceTimersByTime(14 * MINUTE);
    expect(await tries(20)).toBe(0);
    vi.advanceTimersByTime(MINUTE + 1);
    expect(await tries(1)).toBe(1);
  });

  it("never lets a burst sent at the same moment go over the limit", async () => {
    const burst = await Promise.all(
      Array.from({ length: 100 }, () => allowLoginAttempt(from("1.1.1.1"))),
    );
    expect(burst.filter(Boolean).length).toBeLessThanOrEqual(MAX_LOGIN_TRIES);
  });

  it("counts each network on its own", async () => {
    await tries(MAX_LOGIN_TRIES);
    expect(await tries(1, "2.2.2.2")).toBe(1);
  });

  it("starts over after a correct password", async () => {
    await tries(MAX_LOGIN_TRIES - 1);
    await clearLoginAttempts(from("1.1.1.1"));
    expect(await tries(MAX_LOGIN_TRIES)).toBe(MAX_LOGIN_TRIES);
  });

  it("doesn't use up the tutor form's limit, or the other way round", async () => {
    const form = () =>
      allowSubmissionAttempt(new Request("https://example.com", { headers: from("1.1.1.1") }));
    await tries(MAX_LOGIN_TRIES);
    for (let i = 0; i < 50; i++) expect(await form()).toBe(true);
    expect(await form()).toBe(false);
    await clearLoginAttempts(from("1.1.1.1"));
    expect(await form()).toBe(false);
    expect(await tries(1)).toBe(1);
  });

  it("never stores the address itself", async () => {
    await tries(1, "203.0.113.7");
    expect(JSON.stringify(table.rows)).not.toContain("203.0.113.7");
  });
});

describe("limitIdGuesses", () => {
  const wrong = () => limitIdGuesses(from("1.1.1.1"), async () => null);
  const right = () => limitIdGuesses(from("1.1.1.1"), async () => "Maria");

  it("never limits IDs that match", async () => {
    for (let i = 0; i < 100; i++) expect(await right()).toEqual({ allowed: true, found: "Maria" });
  });

  it("stops after 20 that don't, without looking the next one up", async () => {
    for (let i = 0; i < MAX_ID_TRIES; i++) expect((await wrong()).allowed).toBe(true);
    let looked = false;
    const result = await limitIdGuesses(from("1.1.1.1"), async () => (looked = true));
    expect(result).toEqual({ allowed: false });
    expect(looked).toBe(false);
  });

  it("doesn't let one real ID reset the count and keep the guessing going", async () => {
    let checked = 0;
    for (let i = 0; i < 100; i++) {
      if ((await wrong()).allowed) checked++;
      await right();
    }
    expect(checked).toBe(MAX_ID_TRIES);
  });
});
