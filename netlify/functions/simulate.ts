import { completeJson, modelForTier, tryParseJson } from "../lib/claude.ts";
import { corsHeaders, looksNonEnglish, sseChunk, sseHeaders } from "../lib/http.ts";
import { asPersona, asSimulation } from "../lib/parse.ts";
import {
  PERSONA_BUILDER_SYSTEM,
  simulatorSystem,
} from "../lib/prompts.ts";
import {
  enforceIpRateLimit,
  gateMessage,
  incrementUsed,
  isPaid,
  resolveAccess,
} from "../lib/quota.ts";
import {
  categoryFromLabel,
  getCachedPersona,
  logBenchmark,
  percentileFor,
  rememberVisitorScore,
  averageScoreForVisitor,
  savePersona,
  saveSharedResult,
  totalSimulated,
} from "../lib/store.ts";

export default async function handler(req: Request): Promise<Response> {
  if (req.method === "OPTIONS") {
    return new Response("", { headers: corsHeaders });
  }
  if (req.method !== "POST") {
    return new Response("method not allowed", { status: 405, headers: corsHeaders });
  }

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const send = (data: unknown) => {
        controller.enqueue(encoder.encode(sseChunk(data)));
      };
      try {
        await runSimulate(req, send);
      } catch (error) {
        send({ type: "error", message: messageFor(error) });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, { headers: sseHeaders() });
}

async function runSimulate(
  req: Request,
  send: (data: unknown) => void,
) {
  const access = await resolveAccess(req);
  if (await enforceIpRateLimit(access.ip)) {
    send({
      type: "error",
      message: "too many attempts from this network. wait ten minutes and try again.",
    });
    return;
  }

  const body = (await req.json()) as {
    email?: string;
    persona?: string;
    mode?: string;
    subjects?: string[];
    sequence?: string[];
  };
  const email = (body.email ?? "").trim();
  const personaInput = (body.persona ?? "").trim();

  if (!email) {
    send({ type: "error", message: "paste an email first." });
    return;
  }
  if (email.length > 4000) {
    send({
      type: "error",
      message:
        "cut this to 4000 characters. nobody reads past that, including this person.",
    });
    return;
  }
  if (!personaInput) {
    send({
      type: "error",
      message: "describe who this is going to. a title and company is enough.",
    });
    return;
  }

  const blocked = gateMessage(access.usage);
  if (blocked) {
    send({ type: "error", message: blocked, usage: access.usage });
    return;
  }

  if (looksNonEnglish(email)) {
    send({
      type: "status",
      message:
        "this email is not in english. they still live in an english-first inbox. running anyway.",
    });
  }

  const paid = isPaid(access.usage.tier);
  const model = modelForTier(paid);

  send({ type: "status", message: "building a picture of this person" });
  let persona = await getCachedPersona(personaInput);
  if (!persona) {
    const personaRaw = await completeJson({
      system: PERSONA_BUILDER_SYSTEM,
      user: personaInput,
      model,
      onDelta: (text) => send({ type: "delta", text }),
    });
    const parsed = tryParseJson(personaRaw);
    if (!parsed) {
      send({
        type: "error",
        message:
          "claude returned garbage while building the persona. we retried once. this run failed.",
      });
      return;
    }
    persona = asPersona(parsed, personaInput);
    await savePersona(personaInput, persona);
  }
  send({ type: "persona", persona });

  send({ type: "status", message: "they opened their laptop. 9:47am." });
  let simRaw: string;
  try {
    simRaw = await completeJson({
      system: simulatorSystem(JSON.stringify(persona)),
      user: `The email:\n${email}`,
      model,
      onDelta: (text) => send({ type: "delta", text }),
    });
  } catch (error) {
    if (error instanceof Error && error.message === "malformed_json") {
      send({
        type: "error",
        message:
          "claude returned garbage. we retried once. this run failed.",
      });
      return;
    }
    throw error;
  }

  const parsedSim = tryParseJson(simRaw);
  if (!parsedSim) {
    send({
      type: "error",
      message: "claude returned garbage. we retried once. this run failed.",
    });
    return;
  }

  const result = asSimulation(parsedSim);
  const shared = await saveSharedResult({
    result,
    persona,
    emailPreview: email,
  });
  await logBenchmark(result.score, categoryFromLabel(persona.label));
  const visitor = `${access.ip}:${access.fingerprint}`;
  const scores = await rememberVisitorScore(visitor, result.score);
  if (!paid) await incrementUsed(access.ip, access.fingerprint);
  const used = paid ? 0 : access.used + 1;
  const total = await totalSimulated();
  const percentile = await percentileFor(result.score);
  const avg = await averageScoreForVisitor(visitor);

  send({
    type: "result",
    result,
    shareId: shared.id,
    percentile,
    usage: {
      used,
      remaining: paid ? null : Math.max(0, 3 - used),
      unlimited: paid,
      totalSimulated: total,
      requiresAuth: !paid && used >= 1 && !access.profile,
      requiresPay: !paid && used >= 3,
      tier: access.usage.tier,
    },
    avgScore: avg,
    showServicesNudge: !paid && scores.length >= 3,
  });
}

function messageFor(error: unknown): string {
  const text = error instanceof Error ? error.message : String(error);
  if (text === "missing_anthropic_key") {
    return "the simulator cannot reach claude. ANTHROPIC_API_KEY is not set on the server.";
  }
  if (text === "upstream_rate_limit") {
    return "anthropic rate-limited this request. wait a minute and run it again.";
  }
  if (text === "malformed_json") {
    return "claude returned garbage. we retried once. this run failed.";
  }
  return "the simulator failed before a verdict came back. try again.";
}

export const config = { path: "/.netlify/functions/simulate" };
