export type Verdict = "DELETED" | "IGNORED" | "SKIMMED" | "REPLIED";
export type Severity = "fatal" | "bad" | "neutral" | "good";
export type Tier = "free" | "pro" | "team" | "agency";

export interface Persona {
  daily_inbox_volume: number;
  typical_day: string;
  what_they_are_measured_on: string;
  current_quarter_pressure: string;
  cold_email_fatigue_level: number;
  what_makes_them_reply: string;
  what_makes_them_delete_instantly: string;
  three_specific_things_they_are_sick_of_seeing: string[];
  label: string;
}

export interface Annotation {
  quoted_line: string;
  reaction: string;
  severity: Severity;
}

export interface SimulationResult {
  preview_pane: {
    subject: string;
    first_line_visible: string;
  };
  opened: boolean;
  seconds_on_screen: number;
  verdict: Verdict;
  score: number;
  annotations: Annotation[];
  would_reply_text: string;
  single_biggest_problem: string;
}

export interface RewriteResult {
  rewritten_email: string;
  changes: Array<{ removed: string; added: string; why: string }>;
  predicted_new_score: number;
}

export interface SharedResult {
  id: string;
  score: number;
  verdict: Verdict;
  persona_label: string;
  result: SimulationResult;
  persona: Persona;
  email_preview: string;
  created_at: string;
}

export interface UsageState {
  used: number;
  remaining: number | null;
  unlimited: boolean;
  totalSimulated: number;
  requiresAuth: boolean;
  requiresPay: boolean;
  tier: Tier;
}

export interface SseStatusEvent {
  type: "status";
  message: string;
}

export interface SseDeltaEvent {
  type: "delta";
  text: string;
}

export interface SsePersonaEvent {
  type: "persona";
  persona: Persona;
}

export interface SseResultEvent {
  type: "result";
  result: SimulationResult;
  shareId: string;
  percentile: number;
  usage: UsageState;
  avgScore: number | null;
  showServicesNudge: boolean;
}

export interface SseErrorEvent {
  type: "error";
  message: string;
}

export type SseEvent =
  | SseStatusEvent
  | SseDeltaEvent
  | SsePersonaEvent
  | SseResultEvent
  | SseErrorEvent;
