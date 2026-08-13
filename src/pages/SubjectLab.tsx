import { useState } from "react";
import { Link } from "react-router-dom";
import InlineMessage from "../components/InlineMessage";
import { streamSimulate } from "../lib/api";
import { pushRecent } from "../lib/recent";
import { PRESET_PERSONA_LABEL } from "../lib/copy";
import type { SimulationResult, UsageState } from "../types";
import Page from "../components/Page";

export default function SubjectLab(props: {
  usage: UsageState | null;
  onRan: () => void;
}) {
  const [persona, setPersona] = useState(PRESET_PERSONA_LABEL);
  const [body, setBody] = useState("");
  const [a, setA] = useState("");
  const [b, setB] = useState("");
  const [results, setResults] = useState<[SimulationResult, SimulationResult] | null>(
    null,
  );
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const locked = props.usage && !props.usage.unlimited;

  const runOne = async (subject: string) => {
    let found: SimulationResult | null = null;
    await streamSimulate(
      { email: `Subject: ${subject}\n\n${body}`, persona },
      (event) => {
        if (event.type === "error") setError(event.message);
        if (event.type === "result") {
          found = event.result;
          pushRecent({
            id: event.shareId,
            score: event.result.score,
            verdict: event.result.verdict,
            persona_label: `${subject.slice(0, 32)}`,
            at: new Date().toISOString(),
          });
          props.onRan();
        }
      },
    );
    return found;
  };

  return (
    <Page>
      <h1 className="text-[22px]">subject-line a/b lab</h1>
      <p className="text-secondary">
        same body. two subjects. the preview pane is where most of this is decided.
      </p>
      {locked ? (
        <div className="rounded-card border border-line p-4">
          <InlineMessage>
            the a/b lab is pro. $20/month, or keep guessing subjects for free.
          </InlineMessage>
          <Link
            to="/pricing"
            className="inline-flex mt-3 h-nav px-4 rounded-btn bg-btn text-btn-text font-medium items-center"
          >
            see plans
          </Link>
        </div>
      ) : null}
      <input
        value={persona}
        onChange={(e) => setPersona(e.target.value)}
        className="h-nav px-3 rounded-btn bg-elevated text-primary"
        placeholder="who is this going to"
      />
      <input
        value={a}
        onChange={(e) => setA(e.target.value)}
        className="h-nav px-3 rounded-btn bg-elevated text-primary"
        placeholder="subject a"
      />
      <input
        value={b}
        onChange={(e) => setB(e.target.value)}
        className="h-nav px-3 rounded-btn bg-elevated text-primary"
        placeholder="subject b"
      />
      <textarea
        value={body}
        onChange={(e) => setBody(e.target.value)}
        rows={8}
        placeholder="email body"
        className="w-full rounded-card bg-elevated p-3 font-mono text-[13px] text-primary"
      />
      {error ? <InlineMessage>{error}</InlineMessage> : null}
      <button
        type="button"
        disabled={busy || Boolean(locked)}
        onClick={async () => {
          setBusy(true);
          setError(null);
          try {
            const first = await runOne(a);
            const second = await runOne(b);
            if (first && second) setResults([first, second]);
          } finally {
            setBusy(false);
          }
        }}
        className="self-start h-nav px-4 rounded-btn bg-btn text-btn-text font-medium disabled:opacity-40"
      >
        run a/b
      </button>
      {results ? (
        <div className="grid grid-cols-2 gap-3">
          {results.map((result, i) => (
            <div key={i} className="rounded-card border border-line p-4">
              <p className="text-muted text-sm">{i === 0 ? "a" : "b"}</p>
              <p className="font-mono text-primary text-[32px]">{result.score}</p>
              <p className="font-mono text-accent tracking-[0.35em] text-sm mt-1">
                {result.verdict}
              </p>
              <p className="text-secondary mt-2 text-sm">
                {result.preview_pane.subject}
              </p>
            </div>
          ))}
        </div>
      ) : null}
    </Page>
  );
}
