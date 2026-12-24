import { createHash, timingSafeEqual } from "node:crypto";

const digest = (text: string) => createHash("sha256").update(text).digest();

/**
 * Whether what someone typed matches a secret, taking the same time however
 * much of it is right. A plain === stops at the first wrong letter, which can
 * hint at how close a guess is. A secret that isn't set never matches.
 */
export function sameSecret(typed: unknown, secret: string | undefined): boolean {
  if (typeof typed !== "string" || !secret) return false;
  return timingSafeEqual(digest(typed), digest(secret));
}
