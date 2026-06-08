import {
  buildRoundCases,
  generateBankerOffer,
  POSITIONS,
  type CaseOption,
  type SquadPlayer,
} from "./squad-pools";

export type SquadPhase =
  | "welcome"
  | "picking"
  | "case_decision"
  | "banker_decision"
  | "repick"
  | "reveal_missed"
  | "finished";

export type RoundResult = {
  positionId: string;
  label: string;
  cases: CaseOption[];
  finalPlayer: SquadPlayer;
  finalCase: number | null;
  fromOffer: boolean;
};

export type SquadGameState = {
  phase: SquadPhase;
  roundIndex: number;
  currentCases: CaseOption[];
  openedCases: number[];
  pendingPlayer: SquadPlayer | null;
  pendingCase: number | null;
  bankerOffer: SquadPlayer | null;
  squad: SquadPlayer[];
  roundResults: RoundResult[];
  hostMessage: string;
};

export function createSquadInitialState(): SquadGameState {
  return {
    phase: "welcome",
    roundIndex: 0,
    currentCases: [],
    openedCases: [],
    pendingPlayer: null,
    pendingCase: null,
    bankerOffer: null,
    squad: [],
    roundResults: [],
    hostMessage: "",
  };
}

function squadPlayerNames(squad: SquadPlayer[]): string[] {
  return squad.map((p) => p.name);
}

function freshRoundState(
  roundIndex: number,
  squad: SquadPlayer[],
): Pick<
  SquadGameState,
  | "currentCases"
  | "openedCases"
  | "pendingPlayer"
  | "pendingCase"
  | "bankerOffer"
  | "hostMessage"
> {
  const position = POSITIONS[roundIndex];
  return {
    currentCases: buildRoundCases(position.id, squadPlayerNames(squad)),
    openedCases: [],
    pendingPlayer: null,
    pendingCase: null,
    bankerOffer: null,
    hostMessage: position.hostLine,
  };
}

function finalizeRound(
  state: SquadGameState,
  player: SquadPlayer,
  caseNumber: number | null,
  fromOffer: boolean,
): Partial<SquadGameState> {
  const position = POSITIONS[state.roundIndex];

  return {
    phase: "reveal_missed",
    pendingPlayer: player,
    pendingCase: caseNumber,
    bankerOffer: null,
    squad: [...state.squad, player],
    roundResults: [
      ...state.roundResults,
      {
        positionId: position.id,
        label: position.label,
        cases: state.currentCases,
        finalPlayer: player,
        finalCase: caseNumber,
        fromOffer,
      },
    ],
  };
}

export function startSquadGame(): Partial<SquadGameState> {
  return {
    phase: "picking",
    roundIndex: 0,
    squad: [],
    roundResults: [],
    ...freshRoundState(0, []),
  };
}

export function pickCase(
  state: SquadGameState,
  caseNumber: number,
): Partial<SquadGameState> {
  if (state.openedCases.includes(caseNumber)) return {};

  const picked = state.currentCases.find((c) => c.caseNumber === caseNumber);
  if (!picked) return {};

  const openedCases = [...state.openedCases, caseNumber];
  const position = POSITIONS[state.roundIndex];

  // Repick: one chance only, then locked in
  if (state.phase === "repick") {
    return {
      openedCases,
      hostMessage: `Case ${caseNumber} — ${picked.player.name}. That's your final pick.`,
      ...finalizeRound(state, picked.player, caseNumber, false),
    };
  }

  // Initial pick → keep or listen to the Banker
  return {
    openedCases,
    pendingPlayer: picked.player,
    pendingCase: caseNumber,
    bankerOffer: null,
    phase: "case_decision",
    hostMessage: `Case ${caseNumber} holds ${picked.player.name}. Keep your pick, or hear what the Banker has to say.`,
  };
}

export function listenToBankerOffer(
  state: SquadGameState,
): Partial<SquadGameState> {
  if (state.phase !== "case_decision" || !state.pendingPlayer) return {};

  const position = POSITIONS[state.roundIndex];
  const offer = generateBankerOffer(
    position.id,
    state.currentCases,
    squadPlayerNames(state.squad),
  );

  return {
    bankerOffer: offer,
    phase: "banker_decision",
    hostMessage: `The Banker offers ${offer.name}. Take the deal, or pick one more case — your last chance.`,
  };
}

export function keepCasePlayer(state: SquadGameState): Partial<SquadGameState> {
  if (!state.pendingPlayer || state.phase !== "case_decision") return {};
  return {
    hostMessage: `Keeping ${state.pendingPlayer.name} from your case.`,
    ...finalizeRound(
      state,
      state.pendingPlayer,
      state.pendingCase,
      false,
    ),
  };
}

export function acceptBankerOffer(state: SquadGameState): Partial<SquadGameState> {
  if (!state.bankerOffer || state.phase !== "banker_decision") return {};
  return {
    hostMessage: `Deal! ${state.bankerOffer.name} joins the squad.`,
    ...finalizeRound(state, state.bankerOffer, null, true),
  };
}

export function chooseRepick(state: SquadGameState): Partial<SquadGameState> {
  if (state.phase !== "banker_decision") return {};

  const remaining = state.currentCases.length - state.openedCases.length;

  if (remaining === 0) {
    return keepCasePlayer({
      ...state,
      phase: "case_decision",
      hostMessage: "No cases left — you're keeping your original pick.",
    });
  }

  return {
    phase: "repick",
    bankerOffer: null,
    hostMessage: `Pick one more case — ${remaining} left. Whoever is inside joins your squad.`,
  };
}

export function advanceRound(state: SquadGameState): Partial<SquadGameState> {
  const nextIndex = state.roundIndex + 1;

  if (nextIndex >= POSITIONS.length) {
    return {
      phase: "finished",
      roundIndex: nextIndex,
      pendingPlayer: null,
      pendingCase: null,
      bankerOffer: null,
      hostMessage: "Transfer window closed. Time to rate the squad.",
    };
  }

  return {
    phase: "picking",
    roundIndex: nextIndex,
    ...freshRoundState(nextIndex, state.squad),
  };
}
