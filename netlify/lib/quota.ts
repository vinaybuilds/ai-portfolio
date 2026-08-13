import type { Tier, UsageState } from "../../src/types.ts";
import { cacheGet, cacheSet, incrWithTtl } from "./redis.ts";
import { profileFromAccessToken, type Profile } from "./store.ts";

const THIRTY_DAYS = 60 * 60 * 24 * 30;
const RATE_WINDOW = 60 * 10;
const RATE_MAX = 20;
const FREE_RUNS = 3;

export function clientIp(req: Request): string {
  const nf = req.headers.get("x-nf-client-connection-ip");
  if (nf) return nf;
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return req.headers.get("x-real-ip") ?? "0.0.0.0";
}

export function visitorKey(ip: string, fingerprint: string): string {
  return `quota:${ip}:${fingerprint || "anon"}`;
}

export async function enforceIpRateLimit(ip: string): Promise<boolean> {
  const count = await incrWithTtl(`rl:${ip}`, RATE_WINDOW);
  return count > RATE_MAX;
}

export async function getUsed(ip: string, fingerprint: string): Promise<number> {
  const raw = await cacheGet(visitorKey(ip, fingerprint));
  return raw ? Number(raw) : 0;
}

export async function incrementUsed(
  ip: string,
  fingerprint: string,
): Promise<number> {
  const key = visitorKey(ip, fingerprint);
  const used = (await getUsed(ip, fingerprint)) + 1;
  await cacheSet(key, String(used), THIRTY_DAYS);
  return used;
}

export function isPaid(tier: Tier): boolean {
  return tier === "pro" || tier === "team" || tier === "agency";
}

export async function resolveAccess(req: Request): Promise<{
  profile: Profile | null;
  ip: string;
  fingerprint: string;
  used: number;
  usage: UsageState;
}> {
  const ip = clientIp(req);
  const fingerprint = req.headers.get("x-fingerprint") ?? "";
  const auth = req.headers.get("authorization");
  const token = auth?.startsWith("Bearer ") ? auth.slice(7) : "";
  const profile = token ? await profileFromAccessToken(token) : null;
  const tier: Tier = profile?.tier ?? "free";
  const unlimited = isPaid(tier);
  const used = unlimited ? 0 : await getUsed(ip, fingerprint);
  const remaining = unlimited ? null : Math.max(0, FREE_RUNS - used);
  return {
    profile,
    ip,
    fingerprint,
    used,
    usage: {
      used,
      remaining,
      unlimited,
      totalSimulated: 0,
      requiresAuth: !unlimited && used >= 1 && !profile,
      requiresPay: !unlimited && used >= FREE_RUNS,
      tier,
    },
  };
}

export function gateMessage(usage: UsageState): string | null {
  if (usage.requiresPay) {
    return "that was run 3. run 4 costs $20/month. the inbox does not get nicer if you wait.";
  }
  if (usage.requiresAuth) {
    return "runs 2 and 3 need an email. magic link, one field, then you can keep going.";
  }
  return null;
}
