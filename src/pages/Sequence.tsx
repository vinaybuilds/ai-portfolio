import { useState } from "react";
import { Link } from "react-router-dom";
import InlineMessage from "../components/InlineMessage";
import { streamSimulate } from "../lib/api";
import { pushRecent } from "../lib/recent";
import { PRESET_PERSONA_LABEL } from "../lib/copy";
import type { SimulationResult, UsageState } from "../types";
import Page from "../components/Page";

export default function Sequence(props: {
  usage: UsageState | null;
  onRan: () => void;
}) {
  const [persona, setPersona] = useState(PRESET_PERSONA_LABEL);
  const [emails, setEmails] = useState(["", "", "", ""]);
  const [results, setResults] = useState<SimulationResult[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");

  const locked = props.usage && !props.usage.unlimited;

  const run = async () => {
    if (locked) return;
    setBusy(true);
    setError(null);
    setResults([]);
    const collected: SimulationResult[] = [];
    try {
      for (let i = 0; i < 4; i++) {
        const email = emails[i].trim();
        if (!email) {
          setError(`email ${i + 1} is empty.`);
          break;
        }
        setStatus(`email ${i + 1} of 4 is on their screen`);
        await streamSimulate({ email, persona }, (event) => {
          if (event.type === "error") setError(event.message);
          if (event.type === "result") {
            collected.push(event.result);
            setResults([...collected]);
            pushRecent({
              id: event.shareId,
              score: event.result.score,
              verdict: event.result.verdict,
              persona_label: `${persona} · seq ${i + 1}`,
              at: new Date().toISOString(),
            });
            props.onRan();
          }
        });
      }
    } finally {
      setBusy(false);
      setStatus("");
    }
  };

  return (
    <Page>
      <h1 className="text-[22px]">4-email sequence</h1>
      <p className="text-secondary">
        four touches, same person. most sequences are four versions of the same ignore.
      </p>
      {locked ? (
        <div className="rounded-card border border-line p-4">
          <InlineMessage>
            sequence sim is pro. run one email on the free tier, or pay $20/month.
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
      {emails.map((value, i) => (
        <textarea
          key={i}
          value={value}
          onChange={(e) => {
            const next = [...emails];
            next[i] = e.target.value;
            setEmails(next);
          }}
          rows={5}
          placeholder={`email ${i + 1}`}
          className="w-full rounded-card bg-elevated p-3 font-mono text-[13px] text-primary"
        />
      ))}
      {error ? <InlineMessage>{error}</InlineMessage> : null}
      {status ? <p className="text-secondary">{status}</p> : null}
      <button
        type="button"
        disabled={busy || Boolean(locked)}
        onClick={() => void run()}
        className="self-start h-nav px-4 rounded-btn bg-btn text-btn-text font-medium disabled:opacity-40"
      >
        run sequence
      </button>
      {results.map((result, i) => (
        <div key={i} className="rounded-card border border-line p-4">
          <p className="font-mono text-accent tracking-[0.35em] text-sm">
            {result.verdict}
          </p>
          <p className="font-mono text-primary mt-1">{result.score}/100</p>
          <p className="text-secondary mt-2">{result.single_biggest_problem}</p>
        </div>
      ))}
    </Page>
  );
}
