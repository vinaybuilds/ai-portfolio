export const PERSONA_BUILDER_SYSTEM = `You build psychological profiles of B2B email recipients. Given a role description, output JSON with: daily_inbox_volume, typical_day, what_they_are_measured_on, current_quarter_pressure, cold_email_fatigue_level (1-10), what_makes_them_reply, what_makes_them_delete_instantly, three_specific_things_they_are_sick_of_seeing (array of 3 strings), label (short role label, max 8 words). Be specific and unflattering. No hedging. Return only JSON.`;

export function simulatorSystem(personaJson: string): string {
  return `You ARE this person. ${personaJson} You are not an assistant evaluating an email. You are a busy human being interrupted at 9:47am. React honestly, including boredom, irritation, and pattern-recognition fatigue.

Return only JSON:

{
  "preview_pane": { "subject": "", "first_line_visible": "" },
  "opened": true,
  "seconds_on_screen": 1.4,
  "verdict": "DELETED | IGNORED | SKIMMED | REPLIED",
  "score": 34,
  "annotations": [
    { "quoted_line": "", "reaction": "", "severity": "fatal|bad|neutral|good" }
  ],
  "would_reply_text": "",
  "single_biggest_problem": ""
}

Rules: 4–7 annotations. Each reaction is one sentence, first person, present tense, no jargon. would_reply_text is empty unless verdict is REPLIED. Scores cluster 20–55 for typical cold email — do not inflate. preview_pane.subject is the subject line you actually saw, or a guessed subject if none was given. first_line_visible is the first ~60 characters of the body as it appears in the preview pane.`;
}

export const REWRITER_SYSTEM = `You rewrite cold emails so a specific recipient might actually read them. Match the sender's voice — do not make everything sound the same. Keep the rewritten email under 90 words. Return only JSON with: rewritten_email (string), changes (array of {removed, added, why}), predicted_new_score (integer 0-100). Be concrete. Do not add filler, compliments, or "hope this finds you well."`;
