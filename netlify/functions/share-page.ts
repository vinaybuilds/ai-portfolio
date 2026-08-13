import { getSharedResult } from "../lib/store.ts";

export default async function handler(req: Request): Promise<Response> {
  const url = new URL(req.url);
  const id =
    url.searchParams.get("id") ?? url.pathname.split("/").filter(Boolean).pop() ?? "";
  const origin = process.env.SITE_URL || `${url.protocol}//${url.host}`;
  const row = id ? await getSharedResult(id) : null;
  const title = row
    ? `${row.score}/100 · ${row.verdict} · coldsim`
    : "coldsim";
  const description = row
    ? `${row.persona_label}. they ${row.verdict.toLowerCase()} it.`
    : "paste a cold email. find out if they would actually reply.";
  const image = `${origin}/.netlify/functions/og-image?id=${encodeURIComponent(id)}`;
  const canonical = `${origin}/r/${id}`;

  let html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${escapeHtml(title)}</title>
    <meta name="description" content="${escapeHtml(description)}" />
    <meta property="og:title" content="${escapeHtml(title)}" />
    <meta property="og:description" content="${escapeHtml(description)}" />
    <meta property="og:image" content="${escapeHtml(image)}" />
    <meta property="og:url" content="${escapeHtml(canonical)}" />
    <meta property="og:type" content="website" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${escapeHtml(title)}" />
    <meta name="twitter:description" content="${escapeHtml(description)}" />
    <meta name="twitter:image" content="${escapeHtml(image)}" />
  </head>
  <body style="background:#212121;color:#ECECEC;font-family:ui-sans-serif,-apple-system,'Segoe UI',Helvetica,sans-serif">
    <p>opening result…</p>
  </body>
</html>`;

  try {
    const indexRes = await fetch(`${origin}/index.html`);
    if (indexRes.ok) {
      html = await indexRes.text();
      const tags = `
    <title>${escapeHtml(title)}</title>
    <meta name="description" content="${escapeHtml(description)}" />
    <meta property="og:title" content="${escapeHtml(title)}" />
    <meta property="og:description" content="${escapeHtml(description)}" />
    <meta property="og:image" content="${escapeHtml(image)}" />
    <meta property="og:url" content="${escapeHtml(canonical)}" />
    <meta property="og:type" content="website" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:image" content="${escapeHtml(image)}" />`;
      html = html.replace("<!--og-meta-->", tags);
      html = html.replace("<title>Coldsim</title>", `<title>${escapeHtml(title)}</title>`);
    }
  } catch {
    // fall back to the static document above
  }

  return new Response(html, {
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}
