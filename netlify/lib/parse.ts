import type { Persona, SimulationResult } from "../../src/types.ts";

const VERDICTS = new Set(["DELETED", "IGNORED", "SKIMMED", "REPLIED"]);
const SEVERITIES = new Set(["fatal", "bad", "neutral", "good"]);

export function asPersona(raw: unknown, fallbackLabel: string): Persona {
  const o = (raw ?? {}) as Record<string, unknown>;
  const sick = Array.isArray(o.three_specific_things_they_are_sick_of_seeing)
    ? (o.three_specific_things_they_are_sick_of_seeing as unknown[]).map(String)
    : [];
  return {
    daily_inbox_volume: Number(o.daily_inbox_volume) || 80,
    typical_day: String(o.typical_day ?? ""),
    what_they_are_measured_on: String(o.what_they_are_measured_on ?? ""),
    current_quarter_pressure: String(o.current_quarter_pressure ?? ""),
    cold_email_fatigue_level: clamp(
      Number(o.cold_email_fatigue_level) || 7,
      1,
      10,
    ),
    what_makes_them_reply: String(o.what_makes_them_reply ?? ""),
    what_makes_them_delete_instantly: String(
      o.what_makes_them_delete_instantly ?? "",
    ),
    three_specific_things_they_are_sick_of_seeing: sick.slice(0, 3),
    label: String(o.label ?? fallbackLabel).slice(0, 80),
  };
}

export function asSimulation(raw: unknown): SimulationResult {
  const o = (raw ?? {}) as Record<string, unknown>;
  const pane = (o.preview_pane ?? {}) as Record<string, unknown>;
  const annotationsRaw = Array.isArray(o.annotations) ? o.annotations : [];
  const verdict = VERDICTS.has(String(o.verdict))
    ? (o.verdict as SimulationResult["verdict"])
    : "DELETED";
  const annotations = annotationsRaw.slice(0, 7).map((item) => {
    const a = (item ?? {}) as Record<string, unknown>;
    const severity = SEVERITIES.has(String(a.severity))
      ? (a.severity as SimulationResult["annotations"][number]["severity"])
      : "bad";
    return {
      quoted_line: String(a.quoted_line ?? ""),
      reaction: String(a.reaction ?? ""),
      severity,
    };
  });
  return {
    preview_pane: {
      subject: String(pane.subject ?? ""),
      first_line_visible: String(pane.first_line_visible ?? ""),
    },
    opened: Boolean(o.opened),
    seconds_on_screen: Number(o.seconds_on_screen) || 0,
    verdict,
    score: clamp(Math.round(Number(o.score) || 0), 0, 100),
    annotations,
    would_reply_text:
      verdict === "REPLIED" ? String(o.would_reply_text ?? "") : "",
    single_biggest_problem: String(o.single_biggest_problem ?? ""),
  };
}

function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, n));
}
