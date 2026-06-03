-- SpeakAI Database Schema
-- Run in Supabase SQL editor

-- Users (extends Supabase auth.users)
create table if not exists public.profiles (
  id uuid references auth.users on delete cascade primary key,
  username text unique not null,
  avatar_url text,
  level integer default 1,
  total_xp integer default 0,
  streak_days integer default 0,
  last_active_date date,
  created_at timestamptz default now()
);

-- Speech sessions
create table if not exists public.speech_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete cascade,
  scenario_type text not null,  -- 'job_interview' | 'spin_challenge' | 'debate' | ...
  transcript text,
  duration_ms integer,
  -- Score columns (denormalized for fast querying)
  score_clarity integer,
  score_confidence integer,
  score_persuasion integer,
  score_emotional_tone integer,
  score_filler_words integer,
  score_overall integer,
  feedback text,
  filler_words_list text[],
  word_count integer,
  words_per_minute integer,
  created_at timestamptz default now()
);

-- Debate rooms
create table if not exists public.debate_rooms (
  id uuid primary key default gen_random_uuid(),
  topic text not null,
  status text default 'waiting',  -- 'waiting' | 'in_progress' | 'completed'
  created_at timestamptz default now(),
  ended_at timestamptz
);

-- Debate participants
create table if not exists public.debate_participants (
  id uuid primary key default gen_random_uuid(),
  room_id uuid references public.debate_rooms(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete cascade,
  side text not null,  -- 'for' | 'against'
  final_score integer default 0,
  is_winner boolean default false,
  is_ai boolean default false
);

-- Spin challenge topics (seed data)
create table if not exists public.spin_topics (
  id uuid primary key default gen_random_uuid(),
  text text not null,
  category text not null,
  difficulty text not null,
  active boolean default true
);

-- RLS Policies
alter table public.profiles enable row level security;
alter table public.speech_sessions enable row level security;
alter table public.debate_rooms enable row level security;
alter table public.debate_participants enable row level security;

create policy "Users can view own profile" on public.profiles for select using (auth.uid() = id);
create policy "Users can update own profile" on public.profiles for update using (auth.uid() = id);

create policy "Users can view own sessions" on public.speech_sessions for select using (auth.uid() = user_id);
create policy "Users can insert own sessions" on public.speech_sessions for insert with check (auth.uid() = user_id);

create policy "Anyone can view debate rooms" on public.debate_rooms for select using (true);
create policy "Authenticated users can create rooms" on public.debate_rooms for insert with check (auth.role() = 'authenticated');

-- Indexes
create index if not exists idx_speech_sessions_user on public.speech_sessions(user_id, created_at desc);
create index if not exists idx_debate_participants_room on public.debate_participants(room_id);

-- Handle new user signup
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, username, avatar_url)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'username', split_part(new.email, '@', 1)),
    new.raw_user_meta_data->>'avatar_url'
  );
  return new;
end;
$$ language plpgsql security definer;

create or replace trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
