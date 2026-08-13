import { initializePaddle, type Paddle } from "@paddle/paddle-js";

let paddle: Paddle | null = null;

export async function getPaddle(): Promise<Paddle | null> {
  const token = import.meta.env.VITE_PADDLE_CLIENT_TOKEN;
  if (!token) return null;
  if (paddle) return paddle;
  paddle =
    (await initializePaddle({
      token,
      environment:
        import.meta.env.VITE_PADDLE_ENV === "production"
          ? "production"
          : "sandbox",
    })) ?? null;
  return paddle;
}

export async function openCheckout(priceId: string, email?: string) {
  const client = await getPaddle();
  if (!client || !priceId) {
    throw new Error(
      "paddle checkout is not configured. set the client token and price ids.",
    );
  }
  client.Checkout.open({
    items: [{ priceId, quantity: 1 }],
    customer: email ? { email } : undefined,
  });
}

export const prices = {
  proMonthly: import.meta.env.VITE_PADDLE_PRICE_PRO_MONTHLY,
  proAnnual: import.meta.env.VITE_PADDLE_PRICE_PRO_ANNUAL,
  teamMonthly: import.meta.env.VITE_PADDLE_PRICE_TEAM_MONTHLY,
  teamAnnual: import.meta.env.VITE_PADDLE_PRICE_TEAM_ANNUAL,
  agencyMonthly: import.meta.env.VITE_PADDLE_PRICE_AGENCY_MONTHLY,
  agencyAnnual: import.meta.env.VITE_PADDLE_PRICE_AGENCY_ANNUAL,
};
