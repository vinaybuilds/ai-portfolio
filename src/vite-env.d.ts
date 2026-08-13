/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL: string;
  readonly VITE_SUPABASE_ANON_KEY: string;
  readonly VITE_PADDLE_CLIENT_TOKEN: string;
  readonly VITE_PADDLE_ENV: string;
  readonly VITE_PADDLE_PRICE_PRO_MONTHLY: string;
  readonly VITE_PADDLE_PRICE_PRO_ANNUAL: string;
  readonly VITE_PADDLE_PRICE_TEAM_MONTHLY: string;
  readonly VITE_PADDLE_PRICE_TEAM_ANNUAL: string;
  readonly VITE_PADDLE_PRICE_AGENCY_MONTHLY: string;
  readonly VITE_PADDLE_PRICE_AGENCY_ANNUAL: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
