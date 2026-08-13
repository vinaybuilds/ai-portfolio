import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import satori from "satori";
import { Resvg } from "@resvg/resvg-js";
import { corsHeaders } from "../lib/http.ts";
import { getSharedResult } from "../lib/store.ts";

const here = dirname(fileURLToPath(import.meta.url));
const fontDir = join(here, "..", "fonts");

function loadFont(name: string): Buffer {
  return readFileSync(join(fontDir, name));
}

export default async function handler(req: Request): Promise<Response> {
  const url = new URL(req.url);
  const id = url.searchParams.get("id") ?? "";
  if (!id) {
    return new Response("missing id", { status: 400, headers: corsHeaders });
  }
  const row = await getSharedResult(id);
  if (!row) {
    return new Response("not found", { status: 404, headers: corsHeaders });
  }

  const sans = loadFont("sans.ttf");
  const mono = loadFont("mono.ttf");

  const svg = await satori(
    {
      type: "div",
      props: {
        style: {
          width: "1200px",
          height: "630px",
          backgroundColor: "#212121",
          color: "#ECECEC",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: "72px",
          fontFamily: "Sans",
        },
        children: [
          {
            type: "div",
            props: {
              style: {
                display: "flex",
                alignItems: "flex-end",
                fontFamily: "Mono",
                fontSize: 160,
                lineHeight: 1,
                letterSpacing: "-4px",
              },
              children: [
                { type: "span", props: { children: String(row.score) } },
                {
                  type: "span",
                  props: {
                    style: {
                      fontSize: 40,
                      color: "#8F8F8F",
                      marginLeft: 12,
                      marginBottom: 18,
                    },
                    children: "/100",
                  },
                },
              ],
            },
          },
          {
            type: "div",
            props: {
              style: {
                marginTop: 24,
                fontFamily: "Mono",
                fontSize: 36,
                color: "#D97757",
                letterSpacing: "6px",
              },
              children: row.verdict,
            },
          },
          {
            type: "div",
            props: {
              style: {
                marginTop: 28,
                fontSize: 28,
                color: "#B4B4B4",
              },
              children: row.persona_label,
            },
          },
          {
            type: "div",
            props: {
              style: {
                marginTop: 48,
                fontSize: 22,
                color: "#8F8F8F",
              },
              children: "coldsim",
            },
          },
        ],
      },
    } as never,
    {
      width: 1200,
      height: 630,
      fonts: [
        { name: "Sans", data: sans, weight: 400, style: "normal" },
        { name: "Mono", data: mono, weight: 400, style: "normal" },
      ],
    },
  );

  const png = new Resvg(svg, {
    fitTo: { mode: "width", value: 1200 },
  })
    .render()
    .asPng();

  return new Response(new Uint8Array(png), {
    headers: {
      "content-type": "image/png",
      "cache-control": "public, max-age=86400",
      ...corsHeaders,
    },
  });
}
