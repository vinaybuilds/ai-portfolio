import "./load-env.ts";
import { createServer, type IncomingMessage } from "node:http";
import simulate from "../netlify/functions/simulate.ts";
import rewrite from "../netlify/functions/rewrite.ts";
import ogImage from "../netlify/functions/og-image.ts";
import paddleWebhook from "../netlify/functions/paddle-webhook.ts";
import usage from "../netlify/functions/usage.ts";
import result from "../netlify/functions/result.ts";
import sharePage from "../netlify/functions/share-page.ts";

const routes: Record<string, (req: Request) => Promise<Response>> = {
  "/.netlify/functions/simulate": simulate,
  "/.netlify/functions/rewrite": rewrite,
  "/.netlify/functions/og-image": ogImage,
  "/.netlify/functions/paddle-webhook": paddleWebhook,
  "/.netlify/functions/usage": usage,
  "/.netlify/functions/result": result,
  "/.netlify/functions/share-page": sharePage,
};

const server = createServer(async (req, res) => {
  try {
    const host = req.headers.host ?? "127.0.0.1:8888";
    const url = new URL(req.url ?? "/", `http://${host}`);
    const handler = routes[url.pathname];
    if (!handler) {
      res.statusCode = 404;
      res.end("not found");
      return;
    }
    const request = await toRequest(req, url);
    const response = await handler(request);
    res.statusCode = response.status;
    response.headers.forEach((value, key) => {
      res.setHeader(key, value);
    });
    if (!response.body) {
      res.end();
      return;
    }
    const reader = response.body.getReader();
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      res.write(Buffer.from(value));
    }
    res.end();
  } catch (error) {
    res.statusCode = 500;
    res.end(error instanceof Error ? error.message : "server error");
  }
});

async function toRequest(req: IncomingMessage, url: URL): Promise<Request> {
  const headers = new Headers();
  for (const [key, value] of Object.entries(req.headers)) {
    if (!value) continue;
    if (Array.isArray(value)) headers.set(key, value.join(", "));
    else headers.set(key, value);
  }
  const method = req.method ?? "GET";
  const hasBody = method !== "GET" && method !== "HEAD";
  const chunks: Buffer[] = [];
  if (hasBody) {
    for await (const chunk of req) {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
    }
  }
  return new Request(url, {
    method,
    headers,
    body: hasBody ? Buffer.concat(chunks) : undefined,
  });
}

server.listen(8888, "127.0.0.1", () => {
  console.log("coldsim api on :8888");
});
