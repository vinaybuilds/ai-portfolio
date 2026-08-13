import { corsHeaders, json } from "../lib/http.ts";
import { getSharedResult } from "../lib/store.ts";

export default async function handler(req: Request): Promise<Response> {
  if (req.method === "OPTIONS") {
    return new Response("", { headers: corsHeaders });
  }
  const url = new URL(req.url);
  const id = url.searchParams.get("id") ?? "";
  if (!id) return json({ message: "missing id" }, 400);
  const row = await getSharedResult(id);
  if (!row) return json({ message: "this share link does not exist." }, 404);
  return json(row);
}
