-- Run this in Supabase SQL Editor: https://supabase.com/dashboard/project/inmemfgpjwdoevcvqigi/sql

-- ── Profiles (extends auth.users) ────────────────────────────────────────────
create table if not exists public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  username    text unique,
  avatar_url  text,
  level       int  not null default 1,
  total_xp    int  not null default 0,
  streak_days int  not null default 0,
  last_active date,
  created_at  timestamptz not null default now()
);
alter table public.profiles enable row level security;
create policy "profiles: own read"   on public.profiles for select using (auth.uid() = id);
create policy "profiles: own write"  on public.profiles for update using (auth.uid() = id);
create policy "profiles: any read"   on public.profiles for select using (true);

-- Auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer as $$
begin
  insert into public.profiles (id, username)
  values (new.id, coalesce(new.raw_user_meta_data->>'username', split_part(new.email, '@', 1)));
  return new;
end;
$$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ── Speech sessions ───────────────────────────────────────────────────────────
create table if not exists public.speech_sessions (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid references public.profiles(id) on delete cascade,
  scenario_type   text not null,
  overall_score   int  not null,
  clarity         int,
  confidence      int,
  persuasion      int,
  emotional_tone  int,
  filler_words    int,
  word_count      int,
  duration_mins   numeric(6,2),
  feedback        text,
  created_at      timestamptz not null default now()
);
alter table public.speech_sessions enable row level security;
create policy "sessions: own read"  on public.speech_sessions for select using (auth.uid() = user_id);
create policy "sessions: own write" on public.speech_sessions for insert with check (auth.uid() = user_id);

-- ── Debate rooms ──────────────────────────────────────────────────────────────
create table if not exists public.debate_rooms (
  id           uuid primary key default gen_random_uuid(),
  topic        text not null,
  status       text not null default 'waiting',
  invite_code  text unique default substr(md5(random()::text), 1, 8),
  created_by   uuid references public.profiles(id),
  created_at   timestamptz not null default now(),
  ends_at      timestamptz
);
alter table public.debate_rooms enable row level security;
create policy "rooms: any read"   on public.debate_rooms for select using (true);
create policy "rooms: auth write" on public.debate_rooms for insert with check (auth.uid() = created_by);
create policy "rooms: auth update" on public.debate_rooms for update using (auth.uid() = created_by);

-- ── Debate participants ───────────────────────────────────────────────────────
create table if not exists public.debate_participants (
  id        uuid primary key default gen_random_uuid(),
  room_id   uuid references public.debate_rooms(id) on delete cascade,
  user_id   uuid references public.profiles(id),
  username  text not null,
  side      text not null,
  is_ai     boolean not null default false,
  score     int not null default 0
);
alter table public.debate_participants enable row level security;
create policy "participants: any read"   on public.debate_participants for select using (true);
create policy "participants: auth write" on public.debate_participants for insert with check (auth.uid() = user_id or is_ai = true);

-- ── Debate invites ────────────────────────────────────────────────────────────
create table if not exists public.debate_invites (
  id           uuid primary key default gen_random_uuid(),
  room_id      uuid references public.debate_rooms(id) on delete cascade,
  invite_code  text unique not null default substr(md5(random()::text), 1, 10),
  invited_by   uuid references public.profiles(id),
  invited_email text,
  status       text not null default 'pending',
  created_at   timestamptz not null default now(),
  expires_at   timestamptz not null default now() + interval '7 days'
);
alter table public.debate_invites enable row level security;
create policy "invites: any read"  on public.debate_invites for select using (true);
create policy "invites: own write" on public.debate_invites for insert with check (auth.uid() = invited_by);
