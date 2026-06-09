-- Multiplayer shared-pool lobbies

create table if not exists public.lobbies (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  host_player_id uuid not null,
  max_players int not null check (max_players between 2 and 5),
  status text not null default 'waiting' check (status in ('waiting', 'playing', 'finished')),
  round_index int not null default 0,
  lobby_phase text not null default 'picking' check (lobby_phase in ('picking', 'reveal', 'finished')),
  shared_cases jsonb not null default '[]'::jsonb,
  taken_cases jsonb not null default '[]'::jsonb,
  turn_seat int not null default 0,
  round_first_seat int not null default 0,
  host_message text not null default '',
  seed text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.lobby_players (
  id uuid primary key default gen_random_uuid(),
  lobby_id uuid not null references public.lobbies(id) on delete cascade,
  display_name text not null,
  seat_order int not null,
  personal_phase text check (personal_phase is null or personal_phase in ('case_decision', 'banker_decision', 'repick')),
  pending_player jsonb,
  pending_case int,
  banker_offer jsonb,
  squad jsonb not null default '[]'::jsonb,
  round_results jsonb not null default '[]'::jsonb,
  picked_this_round boolean not null default false,
  final_score int,
  last_seen_at timestamptz not null default now(),
  unique (lobby_id, seat_order),
  unique (lobby_id, display_name)
);

create index if not exists lobby_players_lobby_id_idx on public.lobby_players(lobby_id);
create index if not exists lobbies_code_idx on public.lobbies(code);

alter table public.lobbies enable row level security;
alter table public.lobby_players enable row level security;

create policy "lobbies_select_anon"
  on public.lobbies for select
  to anon, authenticated
  using (true);

create policy "lobby_players_select_anon"
  on public.lobby_players for select
  to anon, authenticated
  using (true);

-- Writes go through service role only (no insert/update policies for anon)

alter table public.lobbies replica identity full;
alter table public.lobby_players replica identity full;

alter publication supabase_realtime add table public.lobbies;
alter publication supabase_realtime add table public.lobby_players;
