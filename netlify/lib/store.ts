import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { nanoid } from "nanoid";
import type {
  Persona,
  SharedResult,
  SimulationResult,
  Tier,
  Verdict,
} from "../../src/types.ts";
import { cacheGet, cacheSet } from "./redis.ts";

const THIRTY_DAYS = 60 * 60 * 24 * 30;

type Profile = {
  id: string;
  email: string | null;
  tier: Tier;
  paddle_customer_id: string | null;
  paddle_subscription_id: string | null;
};

const FILE = join(tmpdir(), "coldsim-store.json");

const mem = {
  shared: new Map<string, SharedResult>(),
  profiles: new Map<string, Profile>(),
  benchmarks: [] as Array<{ score: number; persona_category: string }>,
  personas: new Map<string, Persona>(),
};

hydrate();

function hydrate() {
  if (!existsSync(FILE)) return;
  try {
    const raw = JSON.parse(readFileSync(FILE, "utf8")) as {
      shared?: SharedResult[];
      benchmarks?: Array<{ score: number; persona_category: string }>;
    };
    for (const row of raw.shared ?? []) mem.shared.set(row.id, row);
    mem.benchmarks = raw.benchmarks ?? [];
  } catch {
    return;
  }
}

function persist() {
  writeFileSync(
    FILE,
    JSON.stringify({
      shared: [...mem.shared.values()],
      benchmarks: mem.benchmarks,
    }),
  );
}

function service(): SupabaseClient | null {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false } });
}

export function personaHash(description: string): string {
  return createHash("sha256")
    .update(description.trim().toLowerCase())
    .digest("hex");
}

export async function getCachedPersona(
  description: string,
): Promise<Persona | null> {
  const hash = personaHash(description);
  const cached = await cacheGet(`persona:${hash}`);
  if (cached) return JSON.parse(cached) as Persona;
  const db = service();
  if (db) {
    const { data } = await db
      .from("persona_cache")
      .select("persona")
      .eq("hash", hash)
      .maybeSingle();
    if (data?.persona) return data.persona as Persona;
  }
  return mem.personas.get(hash) ?? null;
}

export async function savePersona(
  description: string,
  persona: Persona,
): Promise<void> {
  const hash = personaHash(description);
  const payload = JSON.stringify(persona);
  await cacheSet(`persona:${hash}`, payload, THIRTY_DAYS);
  mem.personas.set(hash, persona);
  const db = service();
  if (db) {
    await db.from("persona_cache").upsert({ hash, persona });
  }
}

export async function saveSharedResult(input: {
  result: SimulationResult;
  persona: Persona;
  emailPreview: string;
}): Promise<SharedResult> {
  const row: SharedResult = {
    id: nanoid(12),
    score: input.result.score,
    verdict: input.result.verdict,
    persona_label: input.persona.label,
    result: input.result,
    persona: input.persona,
    email_preview: input.emailPreview.slice(0, 280),
    created_at: new Date().toISOString(),
  };
  mem.shared.set(row.id, row);
  const db = service();
  if (db) {
    const { data, error } = await db
      .from("shared_results")
      .insert({
        id: row.id,
        score: row.score,
        verdict: row.verdict,
        persona_label: row.persona_label,
        result: row.result,
        persona: row.persona,
        email_preview: row.email_preview,
      })
      .select("id")
      .single();
    if (!error && data?.id) row.id = data.id as string;
  }
  persist();
  return row;
}

export async function getSharedResult(
  id: string,
): Promise<SharedResult | null> {
  const local = mem.shared.get(id);
  if (local) return local;
  hydrate();
  const again = mem.shared.get(id);
  if (again) return again;
  const db = service();
  if (!db) return null;
  const { data } = await db
    .from("shared_results")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (!data) return null;
  return {
    id: data.id as string,
    score: data.score as number,
    verdict: data.verdict as Verdict,
    persona_label: data.persona_label as string,
    result: data.result as SimulationResult,
    persona: data.persona as Persona,
    email_preview: data.email_preview as string,
    created_at: data.created_at as string,
  };
}

export async function logBenchmark(
  score: number,
  personaCategory: string,
): Promise<void> {
  mem.benchmarks.push({ score, persona_category: personaCategory });
  persist();
  const db = service();
  if (db) {
    await db.from("benchmarks").insert({
      score,
      persona_category: personaCategory,
    });
  }
}

export async function totalSimulated(): Promise<number> {
  const db = service();
  if (db) {
    const { count } = await db
      .from("benchmarks")
      .select("*", { count: "exact", head: true });
    if (typeof count === "number") return count;
  }
  return mem.benchmarks.length;
}

export async function percentileFor(score: number): Promise<number> {
  const scores = mem.benchmarks.map((b) => b.score);
  const db = service();
  if (db) {
    const { data } = await db.from("benchmarks").select("score");
    if (data && data.length > 0) {
      const all = data.map((row) => row.score as number);
      const below = all.filter((s) => s < score).length;
      return Math.round((below / all.length) * 100);
    }
  }
  if (scores.length === 0) return 31;
  const below = scores.filter((s) => s < score).length;
  return Math.round((below / scores.length) * 100);
}

export async function averageScoreForVisitor(
  visitorKey: string,
): Promise<number | null> {
  const raw = await cacheGet(`scores:${visitorKey}`);
  if (!raw) return null;
  const scores = JSON.parse(raw) as number[];
  if (!scores.length) return null;
  return Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
}

export async function rememberVisitorScore(
  visitorKey: string,
  score: number,
): Promise<number[]> {
  const raw = await cacheGet(`scores:${visitorKey}`);
  const scores = raw ? (JSON.parse(raw) as number[]) : [];
  scores.push(score);
  await cacheSet(`scores:${visitorKey}`, JSON.stringify(scores), THIRTY_DAYS);
  return scores;
}

export async function profileFromAccessToken(
  accessToken: string,
): Promise<Profile | null> {
  const url = process.env.SUPABASE_URL;
  const anon = process.env.SUPABASE_ANON_KEY;
  if (!url || !anon) return null;
  const client = createClient(url, anon, {
    global: { headers: { Authorization: `Bearer ${accessToken}` } },
    auth: { persistSession: false },
  });
  const { data } = await client.auth.getUser(accessToken);
  if (!data.user) return null;
  const db = service();
  if (!db) {
    const existing = mem.profiles.get(data.user.id);
    if (existing) return existing;
    const created: Profile = {
      id: data.user.id,
      email: data.user.email ?? null,
      tier: "free",
      paddle_customer_id: null,
      paddle_subscription_id: null,
    };
    mem.profiles.set(created.id, created);
    return created;
  }
  const { data: row } = await db
    .from("profiles")
    .select("*")
    .eq("id", data.user.id)
    .maybeSingle();
  if (row) {
    return {
      id: row.id as string,
      email: row.email as string | null,
      tier: (row.tier as Tier) ?? "free",
      paddle_customer_id: row.paddle_customer_id as string | null,
      paddle_subscription_id: row.paddle_subscription_id as string | null,
    };
  }
  const profile: Profile = {
    id: data.user.id,
    email: data.user.email ?? null,
    tier: "free",
    paddle_customer_id: null,
    paddle_subscription_id: null,
  };
  await db.from("profiles").insert(profile);
  return profile;
}

export async function setProfileTier(opts: {
  email?: string;
  paddleCustomerId?: string;
  paddleSubscriptionId?: string;
  tier: Tier;
}): Promise<void> {
  const db = service();
  if (!db) {
    for (const profile of mem.profiles.values()) {
      if (
        (opts.email && profile.email === opts.email) ||
        (opts.paddleCustomerId &&
          profile.paddle_customer_id === opts.paddleCustomerId)
      ) {
        profile.tier = opts.tier;
        profile.paddle_customer_id =
          opts.paddleCustomerId ?? profile.paddle_customer_id;
        profile.paddle_subscription_id =
          opts.paddleSubscriptionId ?? profile.paddle_subscription_id;
      }
    }
    return;
  }
  if (opts.email) {
    await db
      .from("profiles")
      .update({
        tier: opts.tier,
        paddle_customer_id: opts.paddleCustomerId ?? null,
        paddle_subscription_id: opts.paddleSubscriptionId ?? null,
      })
      .eq("email", opts.email);
  }
  if (opts.paddleCustomerId) {
    await db
      .from("profiles")
      .update({
        tier: opts.tier,
        paddle_subscription_id: opts.paddleSubscriptionId ?? null,
      })
      .eq("paddle_customer_id", opts.paddleCustomerId);
  }
}

export function categoryFromLabel(label: string): string {
  const lower = label.toLowerCase();
  if (lower.includes("sales")) return "sales";
  if (lower.includes("market")) return "marketing";
  if (lower.includes("founder") || lower.includes("ceo")) return "founder";
  if (lower.includes("engineer") || lower.includes("cto")) return "engineering";
  if (lower.includes("product")) return "product";
  if (lower.includes("recruit") || lower.includes("talent")) return "recruiting";
  return "other";
}

export { type Profile };
