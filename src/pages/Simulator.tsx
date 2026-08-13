import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import Composer from "../components/Composer";
import InlineMessage from "../components/InlineMessage";
import ResultPanel from "../components/ResultPanel";
import AuthCapture from "../components/AuthCapture";
import { rewriteEmail, streamSimulate } from "../lib/api";
import { exportResult, pushRecent } from "../lib/recent";
import { PRESET_PERSONA_LABEL } from "../lib/copy";
import type { Persona, SimulationResult, UsageState } from "../types";
import Page from "../components/Page";

export default function Simulator(props: {
  usage: UsageState | null;
  onRan: () => void;
}) {
  const [params] = useSearchParams();
  const [email, setEmail] = useState(params.get("email") ?? "");
  const [personaInput, setPersonaInput] = useState(
    params.get("persona") ?? PRESET_PERSONA_LABEL,
  );
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [streamText, setStreamText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<SimulationResult | null>(null);
  const [persona, setPersona] = useState<Persona | null>(null);
  const [shareId, setShareId] = useState<string | null>(null);
  const [percentile, setPercentile] = useState(0);
  const [shareNote, setShareNote] = useState<string | null>(null);
  const [rewriteBusy, setRewriteBusy] = useState(false);
  const [rewrite, setRewrite] = useState<{
    rewritten_email: string;
    changes: Array<{ removed: string; added: string; why: string }>;
    predicted_new_score: number;
    note?: string | null;
  } | null>(null);
  const [nudge, setNudge] = useState<{ avg: number } | null>(null);
  const autoRan = useRef(false);

  const reset = () => {
    setResult(null);
    setPersona(null);
    setError(null);
    setStatus("");
    setStreamText("");
    setShareId(null);
    setRewrite(null);
    setNudge(null);
    setShareNote(null);
    setEmail("");
    setPersonaInput(PRESET_PERSONA_LABEL);
  };

  useEffect(() => {
    const onNew = () => reset();
    window.addEventListener("coldsim:new", onNew);
    return () => window.removeEventListener("coldsim:new", onNew);
  }, []);

  const run = async (nextEmail = email, nextPersona = personaInput) => {
    setBusy(true);
    setError(null);
    setResult(null);
    setRewrite(null);
    setStatus("sending");
    setStreamText("");
    let personaNow: Persona | null = null;
    try {
      await streamSimulate({ email: nextEmail, persona: nextPersona }, (event) => {
        if (event.type === "status") setStatus(event.message);
        if (event.type === "delta") setStreamText((prev) => prev + event.text);
        if (event.type === "persona") {
          personaNow = event.persona;
          setPersona(event.persona);
        }
        if (event.type === "error") setError(event.message);
        if (event.type === "result") {
          setResult(event.result);
          setShareId(event.shareId);
          setPercentile(event.percentile);
          setStatus("");
          setStreamText("");
          pushRecent({
            id: event.shareId,
            score: event.result.score,
            verdict: event.result.verdict,
            persona_label: personaNow?.label ?? nextPersona,
            at: new Date().toISOString(),
          });
          if (event.showServicesNudge && event.avgScore != null) {
            setNudge({ avg: event.avgScore });
          }
          props.onRan();
        }
      });
    } catch {
      setError("the simulator failed before a verdict came back. try again.");
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    if (autoRan.current) return;
    const qEmail = params.get("email");
    const qPersona = params.get("persona");
    if (qEmail && qPersona) {
      autoRan.current = true;
      setEmail(qEmail);
      setPersonaInput(qPersona);
      void run(qEmail, qPersona);
    }
  }, [params]);

  return (
    <Page>
      <div className="flex items-baseline justify-between gap-4">
        <p className="text-secondary text-sm">
          {props.usage
            ? `${props.usage.totalSimulated.toLocaleString()} emails simulated.`
            : "emails simulated."}
        </p>
      </div>

      {!result && !busy ? (
        <div>
          <p className="text-primary text-[22px] leading-8">
            paste a cold email. we will tell you if they would actually reply.
          </p>
          <p className="text-secondary mt-2">
            the number is the point. most of these die in the preview pane.
          </p>
        </div>
      ) : null}

      {error ? <InlineMessage>{error}</InlineMessage> : null}

      {error?.includes("runs 2 and 3") ? (
        <AuthCapture message={error} />
      ) : null}

      {error?.includes("run 4") ? (
        <div className="rounded-card border border-line p-4">
          <InlineMessage>{error}</InlineMessage>
          <Link
            to="/pricing"
            className="inline-flex mt-3 h-nav px-4 rounded-btn bg-btn text-btn-text font-medium items-center"
          >
            see plans
          </Link>
        </div>
      ) : null}

      {busy ? (
        <div className="flex flex-col gap-3">
          <p className="text-secondary">{status || "working"}</p>
          {streamText ? (
            <p className="whitespace-pre-wrap text-muted text-sm leading-6 max-h-48 overflow-auto">
              {streamText}
            </p>
          ) : null}
        </div>
      ) : null}

      {result ? (
        <ResultPanel
          result={result}
          persona={persona}
          percentile={percentile}
          rewriteBusy={rewriteBusy}
          shareNote={shareNote}
          onShare={async () => {
            if (!shareId) return;
            const url = `${window.location.origin}/r/${shareId}`;
            await navigator.clipboard.writeText(url);
            setShareNote("copied. that url is public.");
          }}
          onRewrite={async () => {
            setRewriteBusy(true);
            setError(null);
            try {
              const out = await rewriteEmail({
                email,
                persona,
                annotations: result.annotations,
                result,
              });
              setRewrite(out);
            } catch (err) {
              setError(err instanceof Error ? err.message : "rewrite failed.");
            } finally {
              setRewriteBusy(false);
            }
          }}
        />
      ) : null}

      {rewrite ? (
        <div className="rounded-card border border-line p-4 flex flex-col gap-3">
          {rewrite.note ? <InlineMessage>{rewrite.note}</InlineMessage> : null}
          <p className="text-muted text-sm">
            predicted {rewrite.predicted_new_score}/100
          </p>
          <pre className="font-mono text-[13px] whitespace-pre-wrap text-primary">
            {rewrite.rewritten_email}
          </pre>
          <div className="flex flex-col gap-2">
            {rewrite.changes.map((change, i) => (
              <p key={i} className="text-sm text-secondary">
                {change.why}
              </p>
            ))}
          </div>
          {result ? (
            <button
              type="button"
              className="self-start h-nav px-4 rounded-btn border border-line"
              onClick={() => exportResult(result, persona?.label ?? personaInput)}
            >
              export json
            </button>
          ) : null}
        </div>
      ) : null}

      {nudge ? (
        <div className="rounded-card border border-line p-4">
          <p className="text-primary">
            your emails average {nudge.avg}/100. we run outbound for companies
            who'd rather not think about this.
          </p>
          <Link to="/services" className="inline-block mt-3 text-accent">
            book a call
          </Link>
        </div>
      ) : null}

      <div className="flex-1" />
      <Composer
        email={email}
        persona={personaInput}
        busy={busy}
        onEmail={setEmail}
        onPersona={setPersonaInput}
        onSubmit={() => void run()}
      />
    </Page>
  );
}
