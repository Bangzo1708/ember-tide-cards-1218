// Captain Vexa, the rival: she telegraphs one clear intent each round so
// her move can be read and countered, and she adapts — pressing a wounded
// player, sheltering when hurt, mending when desperate.
import { SUITS } from "./cards.js";

// Intent powers are tuned against simulated duels: Vexa must threaten a
// real defeat inside six rounds, or countering her intent means nothing.
const INTENT_MOVES = {
  ember: [
    { kind: "strike", power: 19, label: "Cinder Broadside", verb: "strikes" },
    { kind: "strike", power: 16, label: "Ember Surge", verb: "strikes" },
  ],
  tide: [
    { kind: "strike", power: 14, label: "Riptide Lash", verb: "strikes" },
    { kind: "shield", power: 12, label: "Harbour Wall", verb: "raises shield" },
  ],
  gale: [
    { kind: "strike", power: 16, label: "Storm Sickle", verb: "strikes" },
    { kind: "strike", power: 13, label: "Gale Feint", verb: "strikes" },
  ],
  stone: [
    { kind: "shield", power: 15, label: "Stone Aegis", verb: "raises shield" },
    { kind: "mend", power: 10, label: "Moss & Rain", verb: "mends" },
  ],
};

export function chooseIntent(state) {
  const { rival, player } = state;
  const roll = state.random();
  let suit;
  if (rival.life <= 12 && roll < 0.55) suit = "stone"; // desperate: shelter or mend
  else if (player.life <= 14 && roll < 0.7) suit = roll < 0.4 ? "ember" : "gale"; // press the kill
  else if (player.shield >= 10 && roll < 0.5) suit = "ember"; // burn through a big shield
  else suit = ["ember", "tide", "gale", "stone"][Math.floor(state.random() * 4)];

  const moves = INTENT_MOVES[suit];
  const move = moves[Math.floor(state.random() * moves.length)];
  // Late rounds hit harder, so turtling behind shield forever loses.
  const escalation = Math.min(4, Math.floor((state.round - 1) / 3));
  const power = move.power + (move.kind === "strike" ? escalation : Math.floor(escalation / 2));
  return { suit, kind: move.kind, power, label: move.label, verb: move.verb };
}

export function intentHeadline(intent) {
  const suit = SUITS[intent.suit];
  const amount = intent.kind === "strike" ? `${intent.power} damage`
    : intent.kind === "shield" ? `${intent.power} shield`
    : `${intent.power} life`;
  return `${suit.glyph} ${intent.label} — ${amount}`;
}

export function intentHint(intent) {
  const counter = SUITS[SUITS[intent.suit].counteredBy];
  if (intent.kind === "strike") {
    return `Answer with ${counter.shape} ${counter.name} to blunt it, or raise shield.`;
  }
  if (intent.kind === "shield") return "Strike now, before her wall goes up.";
  return "Finish her this turn, or she mends back.";
}
