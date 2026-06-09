/** Map in-game club shorthand to names TheSportsDB recognises */
export const CLUB_ALIASES: Record<string, string> = {
  "Man City": "Manchester City",
  "Man United": "Manchester United",
  "Nott'm Forest": "Nottingham Forest",
  "Atlético": "Atletico Madrid",
  "Leverkusen": "Bayer Leverkusen",
  "Dortmund": "Borussia Dortmund",
  "Inter": "Inter Milan",
  "Milan": "AC Milan",
  "PSG": "Paris Saint-Germain",
  "Bayern": "Bayern Munich",
  "Brighton": "Brighton and Hove Albion",
  "Wolves": "Wolverhampton Wanderers",
  "Leipzig": "RB Leipzig",
  "Sporting": "Sporting CP",
  "Galatasaray": "Galatasaray",
  "Free Agent": "",
  "Athletic": "Athletic Bilbao",
  "Crystal Palace": "Crystal Palace",
  "Real Madrid": "Real Madrid",
  "Real Betis": "Real Betis",
  "Real Sociedad": "Real Sociedad",
  "Al-Nassr": "Al-Nassr",
  "Al-Ittihad": "Al-Ittihad",
  "Al-Hilal": "Al-Hilal",
  "Inter Miami": "Inter Miami",
  "Atalanta": "Atalanta",
  "Benfica": "Benfica",
  "Porto": "FC Porto",
  "Hoffenheim": "Hoffenheim",
  "Monaco": "Monaco",
  "Marseille": "Marseille",
  "Lille": "Lille",
  "Lyon": "Lyon",
  "Mainz": "Mainz",
  "Ajax": "Ajax",
  "Southampton": "Southampton",
  "Everton": "Everton",
  "Leicester": "Leicester",
  "West Ham": "West Ham",
  "Bournemouth": "Bournemouth",
  "Brentford": "Brentford",
  "Fulham": "Fulham",
  "Sunderland": "Sunderland",
  "Trabzonspor": "Trabzonspor",
  "Arsenal": "Arsenal",
  "Barcelona": "Barcelona",
  "Aston Villa": "Aston Villa",
  "Newcastle": "Newcastle United",
  "Chelsea": "Chelsea",
  "Liverpool": "Liverpool",
  "Tottenham": "Tottenham Hotspur",
  "Roma": "Roma",
  "Napoli": "Napoli",
  "Juventus": "Juventus",
  "Fenerbahçe": "Fenerbahçe",
  "Fenerbahce": "Fenerbahçe",
};

export function resolveClubName(club: string): string {
  return CLUB_ALIASES[club] ?? club;
}

export function clubMatches(candidate: string, target: string): boolean {
  const a = normalize(resolveClubName(candidate));
  const b = normalize(resolveClubName(target));
  if (!a || !b) return false;
  return a.includes(b) || b.includes(a);
}

function normalize(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}
