UPDATE public.lobby_players SET personal_phase = NULL
  WHERE personal_phase IN ('case_decision', 'banker_decision', 'repick');

ALTER TABLE public.lobbies DROP CONSTRAINT IF EXISTS lobbies_lobby_phase_check;
ALTER TABLE public.lobbies ADD CONSTRAINT lobbies_lobby_phase_check
  CHECK (lobby_phase IN ('picking', 'banker', 'repick', 'reveal', 'finished'));

ALTER TABLE public.lobbies ADD COLUMN IF NOT EXISTS shared_banker_offer jsonb;

ALTER TABLE public.lobby_players DROP CONSTRAINT IF EXISTS lobby_players_personal_phase_check;
ALTER TABLE public.lobby_players ADD CONSTRAINT lobby_players_personal_phase_check
  CHECK (personal_phase IS NULL OR personal_phase IN ('banker_decision', 'repick', 'declined'));
