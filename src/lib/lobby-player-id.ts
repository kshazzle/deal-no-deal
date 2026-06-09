const PLAYER_ID_KEY = "dond-player-id";

export function getOrCreatePlayerId(): string {
  if (typeof window === "undefined") return "";
  let id = sessionStorage.getItem(PLAYER_ID_KEY);
  if (!id) {
    id = crypto.randomUUID();
    sessionStorage.setItem(PLAYER_ID_KEY, id);
  }
  return id;
}

export function rememberLobbyPlayer(code: string, playerId: string): void {
  if (typeof window === "undefined") return;
  sessionStorage.setItem(`dond-lobby-code-${code.toUpperCase()}`, playerId);
}

export function getRememberedLobbyPlayer(code: string): string | null {
  if (typeof window === "undefined") return null;
  return sessionStorage.getItem(`dond-lobby-code-${code.toUpperCase()}`);
}
