import { completeJson, modelForTier, tryParseJson } from "../lib/claude.ts";
import { corsHeaders, json, looksNonEnglish } from "../lib/http.ts";
import { isPaid, resolveAccess } from "../lib/quota.ts";
import { REWRITER_SYSTEM } from "../lib/prompts.ts";
import type { Annotation, Persona, SimulationResult } from "../../src/types.ts";

export default async function handler(req: Request): Promise<Response> {
  if (req.method === "OPTIONS") {
    return new Response("", { headers: corsHeaders });
  }
  if (req.method !== "POST") {
    return json({ message: "method not allowed" }, 405);
  }

  const access = await resolveAccess(req);
  if (!isPaid(access.usage.tier)) {
    return json(
      {
        message:
          "rewrite is pro. $20/month. the original email is still sitting in their trash either way.",
      },
      402,
    );
  }

  const body = (await req.json()) as {
    email?: string;
    persona?: Persona;
    annotations?: Annotation[];
    result?: SimulationResult;
  };
  const email = (body.email ?? "").trim();
  if (!email) return json({ message: "paste an email first." }, 400);
  if (email.length > 4000) {
    return json(
      {
        message:
          "cut this to 4000 characters. nobody reads past that, including this person.",
      },
      400,
    );
  }
  if (!body.persona || !body.annotations) {
    return json({ message: "run a simulation before asking for a rewrite." }, 400);
  }

  const note = looksNonEnglish(email)
    ? "this email is not in english. they still live in an english-first inbox. rewriting anyway."
    : null;

  try {
    const raw = await completeJson({
      system: REWRITER_SYSTEM,
      user: JSON.stringify({
        original_email: email,
        persona: body.persona,
        annotations: body.annotations,
        verdict: body.result?.verdict,
        single_biggest_problem: body.result?.single_biggest_problem,
      }),
      model: modelForTier(true),
    });
    const parsed = tryParseJson(raw) as {
      rewritten_email?: string;
      changes?: Array<{ removed?: string; added?: string; why?: string }>;
      predicted_new_score?: number;
    } | null;
    if (!parsed) {
      return json(
        {
          message:
            "claude returned garbage. we retried once. this rewrite failed.",
        },
        502,
      );
    }
    return json({
      note,
      rewritten_email: String(parsed.rewritten_email ?? ""),
      changes: (parsed.changes ?? []).map((c) => ({
        removed: String(c.removed ?? ""),
        added: String(c.added ?? ""),
        why: String(c.why ?? ""),
      })),
      predicted_new_score: Number(parsed.predicted_new_score) || 0,
    });
  } catch (error) {
    const text = error instanceof Error ? error.message : String(error);
    if (text === "missing_anthropic_key") {
      return json(
        {
          message:
            "the rewriter cannot reach claude. ANTHROPIC_API_KEY is not set on the server.",
        },
        500,
      );
    }
    if (text === "upstream_rate_limit") {
      return json(
        {
          message:
            "too many attempts from this network. wait and try again.",
        },
        429,
      );
    }
    return json(
      { message: "the rewrite failed before a new draft came back." },
      500,
    );
  }
}
