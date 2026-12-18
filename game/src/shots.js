// Deterministic screenshot states for Ember Tide. Each ?shot= mode builds
// a real duel through the same rules state the game plays with, arranged
// at the moment that shows that screen best: the cover mid-duel, the
// title, the victory flourish and the defeat. No image is composited;
// the browser renders the game's own table.
import { newDuel, startDuel } from "./state.js";

function arrangeCoverDuel(state) {
  startDuel(state);
  state.round = 4;
  state.score = 1240;
  state.chain = 2;
  state.bestChain = 3;
  state.lastSuitPlayed = "gale";
  state.player.life = 28;
  state.player.shield = 6;
  state.player.energy = 2;
  state.player.hand = ["tide-wall", "ember-lance", "gale-dart", "moss-and-rain", "quarry-slam"];
  state.player.deck = state.player.deck.slice(0, 14);
  state.player.discard = ["deep-current", "tailwind", "heart-of-coals"];
  state.rival.life = 34;
  state.rival.shield = 4;
  state.rival.hand = ["cinder-volley", "stone-aegis", "riptide", "gale-dart", "ember-lance"];
  state.rival.deck = state.rival.deck.slice(0, 15);
  state.playedThisTurn = ["deep-current", "storm-sickle"];
  state.intent = { suit: "ember", kind: "strike", power: 16, label: "Ember Surge", verb: "strikes" };
  state.log = [
    "Vexa raised 4 shield.",
    "Deep Current: draw 2.",
    "Storm Sickle: Flow +1 ⚡",
    "Chain ×2 — counter her Ember!",
  ];
  return state;
}

function arrangeVictoryDuel(state) {
  arrangeCoverDuel(state);
  state.phase = "victory";
  state.round = 7;
  state.score = 2985;
  state.bestChain = 4;
  state.chain = 3;
  state.player.life = 18;
  state.player.shield = 3;
  state.player.hand = ["tide-wall", "gale-dart", "moss-and-rain"];
  state.rival.life = 0;
  state.rival.shield = 0;
  state.rival.hand = ["stone-aegis", "riptide"];
  state.playedThisTurn = ["cinder-volley", "quarry-slam"];
  state.log = ["You play Cinder Volley (Resonance +2).", "Quarry Slam lands for 15!", "Vexa's banner falls. Victory!"];
  return state;
}

function arrangeDefeatDuel(state) {
  arrangeCoverDuel(state);
  state.phase = "defeat";
  state.round = 8;
  state.score = 1610;
  state.bestChain = 3;
  state.chain = 0;
  state.player.life = 0;
  state.player.shield = 0;
  state.player.energy = 0;
  state.player.hand = ["deep-current", "tailwind", "heart-of-coals", "gale-dart"];
  state.rival.life = 24;
  state.rival.shield = 9;
  state.rival.hand = ["cinder-volley", "ember-lance", "storm-sickle", "riptide"];
  state.playedThisTurn = ["tide-wall"];
  state.log = ["You raise Tide Wall, but too late.", "Vexa strikes for 12 through the spray.", "The tide takes your banner. Defeat."];
  return state;
}

export function shotState(shotName, seed = 1218) {
  const state = newDuel(seed);
  if (shotName === "cover") return arrangeCoverDuel(state);
  if (shotName === "win") return arrangeVictoryDuel(state);
  if (shotName === "loss") return arrangeDefeatDuel(state);
  if (shotName === "title") {
    arrangeCoverDuel(state);
    state.phase = "title";
    return state;
  }
  return null;
}

export function readShotRequest() {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get("shot");
  if (!shot) return null;
  return { shot, seed: Number(params.get("seed") || 1218) };
}
