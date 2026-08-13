import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import ResultPanel from "../components/ResultPanel";
import InlineMessage from "../components/InlineMessage";
import { getResult } from "../lib/api";
import type { SharedResult } from "../types";
import Page from "../components/Page";

export default function Share() {
  const { id } = useParams();
  const [row, setRow] = useState<SharedResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [shareNote, setShareNote] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    getResult(id)
      .then((data) => {
        setRow(data as SharedResult);
        document.title = `${(data as SharedResult).score}/100 · ${(data as SharedResult).verdict} · coldsim`;
        const image = `${window.location.origin}/.netlify/functions/og-image?id=${id}`;
        setMeta("og:image", image);
        setMeta("twitter:image", image);
      })
      .catch((err: Error) => setError(err.message));
  }, [id]);

  if (error) {
    return (
      <Page>
        <InlineMessage>{error}</InlineMessage>
        <Link to="/" className="text-accent">
          run your own
        </Link>
      </Page>
    );
  }

  if (!row) {
    return (
      <Page>
        <p className="text-secondary">loading the score card</p>
      </Page>
    );
  }

  return (
    <Page>
      <p className="text-muted text-sm">{row.persona_label}</p>
      <ResultPanel
        result={row.result}
        persona={row.persona}
        percentile={row.score}
        rewriteBusy={false}
        shareNote={shareNote}
        onRewrite={() => {
          window.location.href = `/?email=${encodeURIComponent(row.email_preview)}&persona=${encodeURIComponent(row.persona_label)}`;
        }}
        onShare={async () => {
          await navigator.clipboard.writeText(window.location.href);
          setShareNote("copied. that url is public.");
        }}
      />
    </Page>
  );
}

function setMeta(property: string, content: string) {
  let el = document.querySelector(`meta[property="${property}"]`);
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute("property", property);
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
}
