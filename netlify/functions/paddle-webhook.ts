import { Paddle, Environment } from "@paddle/paddle-node-sdk";
import { corsHeaders, json, text } from "../lib/http.ts";
import { seenOnce } from "../lib/redis.ts";
import { setProfileTier } from "../lib/store.ts";
import type { Tier } from "../../src/types.ts";

export default async function handler(req: Request): Promise<Response> {
  if (req.method === "OPTIONS") {
    return new Response("", { headers: corsHeaders });
  }
  if (req.method !== "POST") {
    return json({ message: "method not allowed" }, 405);
  }

  const secret = process.env.PADDLE_WEBHOOK_SECRET;
  const apiKey = process.env.PADDLE_API_KEY;
  if (!secret || !apiKey) {
    return json({ message: "paddle is not configured on this server." }, 500);
  }

  const signature = req.headers.get("paddle-signature") ?? "";
  const raw = await req.text();
  if (!signature) {
    return json({ message: "missing paddle signature." }, 400);
  }

  const paddle = new Paddle(apiKey, {
    environment:
      process.env.VITE_PADDLE_ENV === "production"
        ? Environment.production
        : Environment.sandbox,
  });

  let event: {
    eventId?: string;
    eventType?: string;
    data?: Record<string, unknown>;
  };
  try {
    event = (await paddle.webhooks.unmarshal(
      raw,
      secret,
      signature,
    )) as unknown as typeof event;
  } catch {
    return json({ message: "invalid paddle signature." }, 400);
  }

  const eventId = String(event.eventId ?? "");
  if (eventId && (await seenOnce(`paddle:${eventId}`, 60 * 60 * 24 * 30))) {
    return text("replay ignored", 200);
  }

  const data = (event.data ?? {}) as Record<string, unknown>;
  const custom =
    (data.customData as Record<string, string> | undefined) ??
    ((data.custom_data as Record<string, string> | undefined) ?? {});
  const customer = (data.customer as Record<string, unknown> | undefined) ?? {};
  const email =
    custom.email ||
    String(customer.email ?? data.email ?? "");
  const customerId = String(data.customerId ?? customer.id ?? "");
  const subscriptionId = String(data.id ?? data.subscriptionId ?? "");
  const items = (data.items as Array<Record<string, unknown>>) ?? [];
  const priceId = String(
    (items[0]?.price as Record<string, unknown> | undefined)?.id ??
      items[0]?.priceId ??
      "",
  );
  const status = String(data.status ?? "");

  let tier: Tier = "pro";
  const blob = `${priceId} ${JSON.stringify(data)}`.toLowerCase();
  if (blob.includes("agency")) tier = "agency";
  else if (blob.includes("team")) tier = "team";
  else tier = "pro";

  const canceled =
    event.eventType === "subscription.canceled" ||
    status === "canceled" ||
    status === "past_due";

  await setProfileTier({
    email: email || undefined,
    paddleCustomerId: customerId || undefined,
    paddleSubscriptionId: subscriptionId || undefined,
    tier: canceled ? "free" : tier,
  });

  return text("ok", 200);
}
