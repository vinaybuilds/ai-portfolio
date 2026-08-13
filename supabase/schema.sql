-- profiles, runs, shared results, benchmarks, persona cache
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  tier text not null default 'free',
  paddle_customer_id text,
  paddle_subscription_id text,
  created_at timestamptz not null default now()
);

create table if not exists public.runs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles (id) on delete set null,
  persona_label text,
  score int,
  verdict text,
  created_at timestamptz not null default now()
);

create table if not exists public.shared_results (
  id text primary key,
  score int not null,
  verdict text not null,
  persona_label text not null,
  result jsonb not null,
  persona jsonb,
  email_preview text,
  created_at timestamptz not null default now()
);

create table if not exists public.benchmarks (
  id uuid primary key default gen_random_uuid(),
  score int not null,
  persona_category text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.persona_cache (
  hash text primary key,
  persona jsonb not null,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
alter table public.runs enable row level security;
alter table public.shared_results enable row level security;
alter table public.benchmarks enable row level security;
alter table public.persona_cache enable row level security;

create policy "profiles self" on public.profiles
  for select using (auth.uid() = id);

create policy "shared results are public" on public.shared_results
  for select using (true);

create policy "benchmarks are public counts" on public.benchmarks
  for select using (true);

create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, email)
  values (new.id, new.email);
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
