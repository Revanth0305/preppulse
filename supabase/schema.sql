-- PrepPulse Cloud Sync Schema (Free Supabase Postgres + RLS)
-- Run this once inside your Supabase Dashboard -> SQL Editor.

create table if not exists public.preppulse_states (
  user_id uuid primary key references auth.users (id) on delete cascade,
  schema_version integer not null default 1,
  state jsonb not null,
  updated_at timestamptz not null default now()
);

-- Strictly isolate every row to the signed-in owner (zero cross-user access)
alter table public.preppulse_states enable row level security;

drop policy if exists "Users read their own PrepPulse state" on public.preppulse_states;
create policy "Users read their own PrepPulse state"
  on public.preppulse_states
  for select
  using (auth.uid() = user_id);

drop policy if exists "Users insert their own PrepPulse state" on public.preppulse_states;
create policy "Users insert their own PrepPulse state"
  on public.preppulse_states
  for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users update their own PrepPulse state" on public.preppulse_states;
create policy "Users update their own PrepPulse state"
  on public.preppulse_states
  for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users delete their own PrepPulse state" on public.preppulse_states;
create policy "Users delete their own PrepPulse state"
  on public.preppulse_states
  for delete
  using (auth.uid() = user_id);
