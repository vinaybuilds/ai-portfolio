import type { Persona, SimulationResult } from "../types";

const severityBorder: Record<string, string> = {
  fatal: "border-accent",
  bad: "border-accent/70",
  neutral: "border-muted",
  good: "border-primary",
};

export default function ResultPanel(props: {
  result: SimulationResult;
  persona: Persona | null;
  percentile: number;
  onRewrite: () => void;
  onShare: () => void;
  rewriteBusy: boolean;
  shareNote: string | null;
}) {
  const { result } = props;
  return (
    <div className="flex flex-col gap-6">
      <div>
        <div className="font-mono leading-none tracking-tight text-primary">
          <span className="text-[96px]">{result.score}</span>
          <span className="text-2xl text-muted ml-2">/100</span>
        </div>
        <p className="mt-2 font-mono text-accent tracking-[0.35em] text-sm">
          {result.verdict}
        </p>
        <p className="mt-3 text-secondary text-sm">
          {result.score < 40
            ? `${props.percentile}th percentile. most cold email dies here.`
            : `${props.percentile}th percentile of emails we have simulated.`}
          {props.persona
            ? ` this one was aimed at a ${props.persona.label.toLowerCase()}.`
            : ""}{" "}
          they had it on screen for {result.seconds_on_screen}s
          {result.opened ? "." : ", and they never opened it."}
        </p>
      </div>

      <div className="rounded-card border border-line bg-elevated p-4">
        <p className="text-muted text-sm mb-2">what they saw</p>
        <p className="text-primary">{result.preview_pane.subject || "(no subject)"}</p>
        <p className="text-secondary text-sm mt-1 truncate">
          {result.preview_pane.first_line_visible}
        </p>
      </div>

      <div className="flex flex-col gap-3">
        {result.annotations.map((row, i) => (
          <div
            key={`${row.quoted_line}-${i}`}
            className={`pl-3 border-l-2 rounded-none ${severityBorder[row.severity]}`}
          >
            <p className="text-[13px] text-secondary">{row.quoted_line}</p>
            <p className="text-primary mt-1">{row.reaction}</p>
          </div>
        ))}
      </div>

      {result.single_biggest_problem ? (
        <p className="text-secondary">{result.single_biggest_problem}</p>
      ) : null}

      {result.would_reply_text ? (
        <div className="rounded-card border border-line p-4">
          <p className="text-muted text-sm mb-1">what they would type back</p>
          <p className="text-primary">{result.would_reply_text}</p>
        </div>
      ) : null}

      <div className="flex gap-3">
        <button
          type="button"
          onClick={props.onRewrite}
          disabled={props.rewriteBusy}
          className="h-nav px-4 rounded-btn bg-btn text-btn-text font-medium disabled:opacity-40"
        >
          rewrite this
        </button>
        <button
          type="button"
          onClick={props.onShare}
          className="h-nav px-4 rounded-btn border border-line text-primary"
        >
          share score
        </button>
      </div>
      {props.shareNote ? (
        <p className="text-secondary text-sm">{props.shareNote}</p>
      ) : null}
    </div>
  );
}
