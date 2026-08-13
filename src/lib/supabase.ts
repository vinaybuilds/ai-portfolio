import { createClient, type Session, type SupabaseClient } from "@supabase/supabase-js";

let client: SupabaseClient | null = null;

export function supabase(): SupabaseClient | null {
  const url = import.meta.env.VITE_SUPABASE_URL;
  const key = import.meta.env.VITE_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  if (!client) client = createClient(url, key);
  return client;
}

export async function currentSession(): Promise<Session | null> {
  const sb = supabase();
  if (!sb) return null;
  const { data } = await sb.auth.getSession();
  return data.session;
}

export async function sendMagicLink(email: string): Promise<void> {
  const sb = supabase();
  if (!sb) {
    throw new Error(
      "auth is not configured. add supabase keys, or this preview cannot send a magic link.",
    );
  }
  const { error } = await sb.auth.signInWithOtp({
    email,
    options: { emailRedirectTo: window.location.origin },
  });
  if (error) throw new Error(error.message.toLowerCase());
}

export async function signOut(): Promise<void> {
  await supabase()?.auth.signOut();
}

export async function paddlePortal(): Promise<string | null> {
  const sb = supabase();
  if (!sb) return null;
  const { data } = await sb
    .from("profiles")
    .select("paddle_customer_id")
    .maybeSingle();
  return (data?.paddle_customer_id as string | null) ?? null;
}
