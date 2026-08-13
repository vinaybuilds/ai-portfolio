import { corsHeaders, json } from "../lib/http.ts";
import { resolveAccess } from "../lib/quota.ts";
import { totalSimulated } from "../lib/store.ts";

export default async function handler(req: Request): Promise<Response> {
  if (req.method === "OPTIONS") {
    return new Response("", { headers: corsHeaders });
  }
  const access = await resolveAccess(req);
  const total = await totalSimulated();
  return json({
    ...access.usage,
    totalSimulated: total,
  });
}
