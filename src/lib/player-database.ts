import { EXTRA_PLAYERS } from "./player-database-extra";
import {
  tierFromRating,
  type PlayerTier,
  type SquadPlayer,
} from "./player-types";

type PlayerSeed = Omit<SquadPlayer, "tier"> & { tier?: PlayerTier };

function withTier(p: PlayerSeed): SquadPlayer {
  return { ...p, tier: p.tier ?? tierFromRating(p.rating) };
}

function mapPool(seeds: PlayerSeed[]): SquadPlayer[] {
  return seeds.map(withTier);
}

function mergePools(
  base: Record<string, SquadPlayer[]>,
): Record<string, SquadPlayer[]> {
  const merged: Record<string, SquadPlayer[]> = {};

  for (const position of Object.keys(base)) {
    const names = new Set<string>();
    const combined: SquadPlayer[] = [];

    for (const player of base[position]) {
      if (names.has(player.name)) continue;
      combined.push(player);
      names.add(player.name);
    }

    for (const seed of EXTRA_PLAYERS[position] ?? []) {
      if (names.has(seed.name)) continue;
      combined.push(withTier(seed));
      names.add(seed.name);
    }

    merged[position] = combined;
  }

  return merged;
}

const BASE_DATABASE: Record<string, SquadPlayer[]> = {
  striker: mapPool([
    { name: "Erling Haaland", club: "Man City", rating: 94, nationality: "🇳🇴" },
    { name: "Kylian Mbappé", club: "Real Madrid", rating: 93, nationality: "🇫🇷" },
    { name: "Harry Kane", club: "Bayern Munich", rating: 91, nationality: "🏴󠁧󠁢󠁥󠁮󠁧󠁿" },
    { name: "Lautaro Martínez", club: "Inter", rating: 90, nationality: "🇦🇷" },
    { name: "Victor Osimhen", club: "Galatasaray", rating: 89, nationality: "🇳🇬" },
    { name: "Alexander Isak", club: "Newcastle", rating: 88, nationality: "🇸🇪" },
    { name: "Viktor Gyökeres", club: "Sporting", rating: 87, nationality: "🇸🇪" },
    { name: "Marcus Thuram", club: "Inter", rating: 86, nationality: "🇫🇷" },
    { name: "Dušan Vlahović", club: "Juventus", rating: 85, nationality: "🇷🇸" },
    { name: "Benjamin Šeško", club: "Leipzig", rating: 84, nationality: "🇸🇮" },
    { name: "Julian Alvarez", club: "Atlético", rating: 86, nationality: "🇦🇷" },
    { name: "Nicolas Jackson", club: "Chelsea", rating: 82, nationality: "🇸🇳" },
    { name: "Jonathan David", club: "Lille", rating: 81, nationality: "🇨🇦" },
    { name: "Rasmus Højlund", club: "Man United", rating: 80, nationality: "🇩🇰" },
    { name: "João Pedro", club: "Brighton", rating: 81, nationality: "🇧🇷" },
    { name: "Evan Ferguson", club: "Brighton", rating: 77, nationality: "🇮🇪" },
    { name: "Danny Welbeck", club: "Brighton", rating: 76, nationality: "🏴󠁧󠁢󠁥󠁮󠁧󠁿" },
    { name: "Igor Thiago", club: "Brentford", rating: 74, nationality: "🇧🇷" },
    { name: "Ferran Torres", club: "Barcelona", rating: 82, nationality: "🇪🇸" },
    { name: "Richarlison", club: "Tottenham", rating: 79, nationality: "🇧🇷" },
    { name: "Luis Díaz", club: "Bayern", rating: 87, nationality: "🇨🇴" },
    { name: "Samu Omorodion", club: "Porto", rating: 78, nationality: "🇪🇸" },
    { name: "Gift Orban", club: "Lyon", rating: 77, nationality: "🇳🇬" },
    { name: "Paulo Dybala", club: "Roma", rating: 85, nationality: "🇦🇷" },
    { name: "Tammy Abraham", club: "Roma", rating: 80, nationality: "🏴󠁧󠁢󠁥󠁮󠁧󠁿" },
    { name: "Gonçalo Ramos", club: "PSG", rating: 83, nationality: "🇵🇹" },
    { name: "Cody Gakpo", club: "Liverpool", rating: 84, nationality: "🇳🇱" },
    { name: "Jean-Philippe Krasso", club: "Sassuolo", rating: 75, nationality: "🇨🇮" },
    { name: "Beto", club: "Everton", rating: 76, nationality: "🇵🇹" },
    { name: "Odsonne Édouard", club: "Leicester", rating: 78, nationality: "🇫🇷" },
  ]),
  winger: mapPool([
    { name: "Lamine Yamal", club: "Barcelona", rating: 92, nationality: "🇪🇸" },
    { name: "Mohamed Salah", club: "Liverpool", rating: 91, nationality: "🇪🇬" },
    { name: "Bukayo Saka", club: "Arsenal", rating: 90, nationality: "🏴󠁧󠁢󠁥󠁮󠁧󠁿" },
    { name: "Vinícius Jr", club: "Real Madrid", rating: 93, nationality: "🇧🇷" },
    { name: "Raphinha", club: "Barcelona", rating: 87, nationality: "🇧🇷" },
    { name: "Khvicha Kvaratskhelia", club: "PSG", rating: 88, nationality: "🇬🇪" },
    { name: "Leroy Sané", club: "Bayern", rating: 86, nationality: "🇩🇪" },
    { name: "Christian Pulisic", club: "AC Milan", rating: 84, nationality: "🇺🇸" },
    { name: "Karim Adeyemi", club: "Dortmund", rating: 83, nationality: "🇩🇪" },
    { name: "Noni Madueke", club: "Chelsea", rating: 82, nationality: "🏴󠁧󠁢󠁥󠁮󠁧󠁿" },
    { name: "Iliman Ndiaye", club: "Everton", rating: 80, nationality: "🇸🇳" },
    { name: "Yankuba Minteh", club: "Brighton", rating: 77, nationality: "🇬🇲" },
    { name: "Antony", club: "Real Betis", rating: 78, nationality: "🇧🇷" },
    { name: "Brennan Johnson", club: "Tottenham", rating: 80, nationality: "🏴󠁧󠁢󠁷󠁬󠁳󠁿" },
    { name: "Jeremy Doku", club: "Man City", rating: 85, nationality: "🇧🇪" },
    { name: "Nico Williams", club: "Athletic", rating: 86, nationality: "🇪🇸" },
    { name: "Kingsley Coman", club: "Bayern", rating: 84, nationality: "🇫🇷" },
    { name: "Jack Grealish", club: "Man City", rating: 83, nationality: "🏴󠁧󠁢󠁥󠁮󠁧󠁿" },
    { name: "Mikel Oyarzabal", club: "Real Sociedad", rating: 84, nationality: "🇪🇸" },
    { name: "Wilfried Zaha", club: "Galatasaray", rating: 81, nationality: "🇨🇮" },
    { name: "Adama Traoré", club: "Fulham", rating: 76, nationality: "🇪🇸" },
    { name: "Moussa Diaby", club: "Al-Ittihad", rating: 82, nationality: "🇫🇷" },
    { name: "Jota Silva", club: "Nott'm Forest", rating: 75, nationality: "🇵🇹" },
    { name: "Anthony Elanga", club: "Newcastle", rating: 79, nationality: "🇸🇪" },
    { name: "Luis Sinisterra", club: "Bournemouth", rating: 78, nationality: "🇨🇴" },
    { name: "Morgan Rogers", club: "Aston Villa", rating: 83, nationality: "🏴󠁧󠁢󠁥󠁮󠁧󠁿" },
    { name: "Xavi Simons", club: "Leipzig", rating: 85, nationality: "🇳🇱" },
    { name: "Jamie Gittens", club: "Dortmund", rating: 81, nationality: "🏴󠁧󠁢󠁥󠁮󠁧󠁿" },
    { name: "Crysencio Summerville", club: "West Ham", rating: 77, nationality: "🇳🇱" },
    { name: "Kaio Jorge", club: "Cruzeiro", rating: 74, nationality: "🇧🇷" },
  ]),
  midfielder: mapPool([
    { name: "Pedri", club: "Barcelona", rating: 91, nationality: "🇪🇸" },
    { name: "Jude Bellingham", club: "Real Madrid", rating: 93, nationality: "🏴󠁧󠁢󠁥󠁮󠁧󠁿" },
    { name: "Declan Rice", club: "Arsenal", rating: 88, nationality: "🏴󠁧󠁢󠁥󠁮󠁧󠁿" },
    { name: "Bruno Guimarães", club: "Newcastle", rating: 87, nationality: "🇧🇷" },
    { name: "Vitinha", club: "PSG", rating: 86, nationality: "🇵🇹" },
    { name: "Alexis Mac Allister", club: "Liverpool", rating: 86, nationality: "🇦🇷" },
    { name: "Rodri", club: "Man City", rating: 92, nationality: "🇪🇸" },
    { name: "Federico Valverde", club: "Real Madrid", rating: 89, nationality: "🇺🇾" },
    { name: "João Neves", club: "PSG", rating: 85, nationality: "🇵🇹" },
    { name: "Koke", club: "Atlético", rating: 83, nationality: "🇪🇸" },
    { name: "Youri Tielemans", club: "Aston Villa", rating: 82, nationality: "🇧🇪" },
    { name: "Tijjani Reijnders", club: "AC Milan", rating: 84, nationality: "🇳🇱" },
    { name: "Dani Parejo", club: "Villarreal", rating: 81, nationality: "🇪🇸" },
    { name: "Elliot Anderson", club: "Newcastle", rating: 81, nationality: "🏴󠁧󠁢󠁥󠁮󠁧󠁿" },
    { name: "Khephren Thuram", club: "Juventus", rating: 82, nationality: "🇫🇷" },
    { name: "Aleksandar Pavlović", club: "Bayern", rating: 79, nationality: "🇷🇸" },
    { name: "Ismaël Koné", club: "Marseille", rating: 78, nationality: "🇨🇦" },
    { name: "Joey Veerman", club: "PSV", rating: 80, nationality: "🇳🇱" },
    { name: "Florian Wirtz", club: "Liverpool", rating: 90, nationality: "🇩🇪" },
    { name: "Jamal Musiala", club: "Bayern", rating: 89, nationality: "🇩🇪" },
    { name: "Martin Ødegaard", club: "Arsenal", rating: 88, nationality: "🇳🇴" },
    { name: "Sandro Tonali", club: "Newcastle", rating: 85, nationality: "🇮🇹" },
    { name: "Enzo Fernández", club: "Chelsea", rating: 84, nationality: "🇦🇷" },
    { name: "Moisés Caicedo", club: "Chelsea", rating: 85, nationality: "🇪🇨" },
    { name: "Scott McTominay", club: "Napoli", rating: 83, nationality: "🏴󠁧󠁢󠁳󠁣󠁴󠁿" },
    { name: "Conor Gallagher", club: "Atlético", rating: 82, nationality: "🏴󠁧󠁢󠁥󠁮󠁧󠁿" },
    { name: "Casemiro", club: "Man United", rating: 81, nationality: "🇧🇷" },
    { name: "James Ward-Prowse", club: "West Ham", rating: 79, nationality: "🏴󠁧󠁢󠁥󠁮󠁧󠁿" },
    { name: "Lewis Miley", club: "Newcastle", rating: 76, nationality: "🏴󠁧󠁢󠁥󠁮󠁧󠁿" },
    { name: "Warren Zaïre-Emery", club: "PSG", rating: 83, nationality: "🇫🇷" },
  ]),
  fullback: mapPool([
    { name: "Achraf Hakimi", club: "PSG", rating: 89, nationality: "🇲🇦" },
    { name: "Trent Alexander-Arnold", club: "Liverpool", rating: 86, nationality: "🏴󠁧󠁢󠁥󠁮󠁧󠁿" },
    { name: "Theo Hernández", club: "AC Milan", rating: 86, nationality: "🇫🇷" },
    { name: "Álex Grimaldo", club: "Leverkusen", rating: 85, nationality: "🇪🇸" },
    { name: "João Cancelo", club: "Al-Hilal", rating: 85, nationality: "🇵🇹" },
    { name: "Konrad Laimer", club: "Bayern", rating: 84, nationality: "🇦🇹" },
    { name: "Andrew Robertson", club: "Liverpool", rating: 83, nationality: "🏴󠁧󠁢󠁳󠁣󠁴󠁿" },
    { name: "Giovanni Di Lorenzo", club: "Napoli", rating: 83, nationality: "🇮🇹" },
    { name: "Daniel Muñoz", club: "Crystal Palace", rating: 82, nationality: "🇨🇴" },
    { name: "Matheus Nunes", club: "Man City", rating: 81, nationality: "🇵🇹" },
    { name: "Malo Gusto", club: "Chelsea", rating: 81, nationality: "🇫🇷" },
    { name: "Nordi Mukiele", club: "PSG", rating: 78, nationality: "🇫🇷" },
    { name: "Ola Aina", club: "Nott'm Forest", rating: 77, nationality: "🇳🇬" },
    { name: "Timothy Castagne", club: "Fulham", rating: 78, nationality: "🇧🇪" },
    { name: "Alistair Johnston", club: "Celtic", rating: 76, nationality: "🇨🇦" },
    { name: "Kyle Walker", club: "Man City", rating: 84, nationality: "🏴󠁧󠁢󠁥󠁮󠁧󠁿" },
    { name: "Denzel Dumfries", club: "Inter", rating: 85, nationality: "🇳🇱" },
    { name: "Ben White", club: "Arsenal", rating: 82, nationality: "🏴󠁧󠁢󠁥󠁮󠁧󠁿" },
    { name: "Pedro Porro", club: "Tottenham", rating: 83, nationality: "🇪🇸" },
    { name: "Riccardo Calafiori", club: "Arsenal", rating: 81, nationality: "🇮🇹" },
    { name: "Alphonso Davies", club: "Bayern", rating: 87, nationality: "🇨🇦" },
    { name: "Nuno Mendes", club: "PSG", rating: 86, nationality: "🇵🇹" },
    { name: "Destiny Udogie", club: "Tottenham", rating: 82, nationality: "🇮🇹" },
    { name: "Luke Shaw", club: "Man United", rating: 80, nationality: "🏴󠁧󠁢󠁥󠁮󠁧󠁿" },
    { name: "Emerson Royal", club: "Milan", rating: 79, nationality: "🇧🇷" },
    { name: "Maxence Lacroix", club: "Wolfsburg", rating: 80, nationality: "🇫🇷" },
    { name: "Jeremie Frimpong", club: "Leverkusen", rating: 84, nationality: "🇳🇱" },
    { name: "Tariq Lamptey", club: "Brighton", rating: 77, nationality: "🇬🇭" },
    { name: "Sergiño Dest", club: "PSV", rating: 78, nationality: "🇺🇸" },
    { name: "Trai Hume", club: "Sunderland", rating: 76, nationality: "🏴󠁧󠁢󠁥󠁮󠁧󠁿" },
  ]),
  centerback: mapPool([
    { name: "Virgil van Dijk", club: "Liverpool", rating: 90, nationality: "🇳🇱" },
    { name: "Rúben Dias", club: "Man City", rating: 89, nationality: "🇵🇹" },
    { name: "William Saliba", club: "Arsenal", rating: 88, nationality: "🇫🇷" },
    { name: "Antonio Rüdiger", club: "Real Madrid", rating: 87, nationality: "🇩🇪" },
    { name: "Alessandro Bastoni", club: "Inter", rating: 87, nationality: "🇮🇹" },
    { name: "Bremer", club: "Juventus", rating: 86, nationality: "🇧🇷" },
    { name: "Marquinhos", club: "PSG", rating: 86, nationality: "🇧🇷" },
    { name: "Dayot Upamecano", club: "Bayern", rating: 85, nationality: "🇫🇷" },
    { name: "Fikayo Tomori", club: "AC Milan", rating: 83, nationality: "🏴󠁧󠁢󠁥󠁮󠁧󠁿" },
    { name: "Kalidou Koulibaly", club: "Al-Hilal", rating: 83, nationality: "🇸🇳" },
    { name: "Benjamin Pavard", club: "Inter", rating: 80, nationality: "🇫🇷" },
    { name: "Malo Gusto", club: "Chelsea", rating: 81, nationality: "🇫🇷" },
    { name: "Joël Matip", club: "Free Agent", rating: 76, nationality: "🇨🇲" },
    { name: "Gabriel Magalhães", club: "Arsenal", rating: 87, nationality: "🇧🇷" },
    { name: "Eder Militão", club: "Real Madrid", rating: 86, nationality: "🇧🇷" },
    { name: "Aurélien Tchouaméni", club: "Real Madrid", rating: 85, nationality: "🇫🇷" },
    { name: "Cristian Romero", club: "Tottenham", rating: 86, nationality: "🇦🇷" },
    { name: "Josko Gvardiol", club: "Man City", rating: 85, nationality: "🇭🇷" },
    { name: "Milan Škriniar", club: "PSG", rating: 84, nationality: "🇸🇰" },
    { name: "Merih Demiral", club: "Al-Ahli", rating: 81, nationality: "🇹🇷" },
    { name: "Nikola Milenković", club: "Nott'm Forest", rating: 82, nationality: "🇷🇸" },
    { name: "Wesley Fofana", club: "Chelsea", rating: 83, nationality: "🇫🇷" },
    { name: "Matthijs de Ligt", club: "Man United", rating: 84, nationality: "🇳🇱" },
    { name: "Leny Yoro", club: "Man United", rating: 79, nationality: "🇫🇷" },
    { name: "Pau Torres", club: "Aston Villa", rating: 82, nationality: "🇪🇸" },
    { name: "Robin Le Normand", club: "Atlético", rating: 84, nationality: "🇫🇷" },
    { name: "Danilo", club: "Botafogo", rating: 77, nationality: "🇧🇷" },
    { name: "Chancel Mbemba", club: "Marseille", rating: 80, nationality: "🇨🇩" },
    { name: "Diego Carlos", club: "Aston Villa", rating: 79, nationality: "🇧🇷" },
    { name: "Marc Guéhi", club: "Crystal Palace", rating: 84, nationality: "🏴󠁧󠁢󠁥󠁮󠁧󠁿" },
  ]),
};

export const PLAYER_DATABASE = mergePools(BASE_DATABASE);
