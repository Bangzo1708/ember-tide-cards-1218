// Card catalogue for Ember Tide: the four currents (suits), told apart by
// colour and shape, and every card either duellist can hold. A card's power
// is its readable value; its cost is paid in energy orbs.
export const SUITS = {
  ember: { id: "ember", name: "Ember", shape: "▲", glyph: "🔥", colour: "#ff8c42", beats: "gale", counteredBy: "tide" },
  tide: { id: "tide", name: "Tide", shape: "●", glyph: "🌊", colour: "#4dc3ff", beats: "ember", counteredBy: "stone" },
  gale: { id: "gale", name: "Gale", shape: "◆", glyph: "🌀", colour: "#3fe0a8", beats: "stone", counteredBy: "ember" },
  stone: { id: "stone", name: "Stone", shape: "■", glyph: "🪨", colour: "#c39bff", beats: "tide", counteredBy: "gale" },
};

export const SUIT_ORDER = ["ember", "tide", "gale", "stone"];

// kind: strike (damage), shield (block), mend (heal), surge (draw + energy),
// gambit (damage and draw). `power` is the big readable value on the card.
export const CARD_LIBRARY = [
  { id: "ember-lance", name: "Ember Lance", suit: "ember", cost: 1, kind: "strike", power: 6, glyph: "🔥", text: "Deal <strong>6</strong> damage" },
  { id: "cinder-volley", name: "Cinder Volley", suit: "ember", cost: 2, kind: "strike", power: 10, glyph: "☄️", text: "Deal <strong>10</strong> damage" },
  { id: "heart-of-coals", name: "Heart of Coals", suit: "ember", cost: 1, kind: "mend", power: 5, glyph: "🧡", text: "Mend <strong>5</strong> life" },
  { id: "tide-wall", name: "Tide Wall", suit: "tide", cost: 1, kind: "shield", power: 8, glyph: "🌊", text: "Gain <strong>8</strong> shield" },
  { id: "riptide", name: "Riptide", suit: "tide", cost: 2, kind: "gambit", power: 7, glyph: "🐚", text: "Deal <strong>7</strong>, draw 1" },
  { id: "deep-current", name: "Deep Current", suit: "tide", cost: 0, kind: "surge", power: 2, glyph: "💧", text: "Draw <strong>2</strong> cards" },
  { id: "gale-dart", name: "Gale Dart", suit: "gale", cost: 0, kind: "strike", power: 4, glyph: "🍃", text: "Deal <strong>4</strong> damage" },
  { id: "storm-sickle", name: "Storm Sickle", suit: "gale", cost: 2, kind: "strike", power: 11, glyph: "🌪️", text: "Deal <strong>11</strong> damage" },
  { id: "tailwind", name: "Tailwind", suit: "gale", cost: 1, kind: "surge", power: 1, glyph: "🪶", text: "Draw <strong>1</strong>, +1 energy" },
  { id: "stone-aegis", name: "Stone Aegis", suit: "stone", cost: 2, kind: "shield", power: 13, glyph: "🛡️", text: "Gain <strong>13</strong> shield" },
  { id: "quarry-slam", name: "Quarry Slam", suit: "stone", cost: 3, kind: "strike", power: 15, glyph: "⛰️", text: "Deal <strong>15</strong> damage" },
  { id: "moss-and-rain", name: "Moss & Rain", suit: "stone", cost: 1, kind: "mend", power: 7, glyph: "🌿", text: "Mend <strong>7</strong> life" },
];

export function cardById(id) {
  return CARD_LIBRARY.find((card) => card.id === id);
}

export function suitOf(card) {
  return SUITS[card.suit];
}

// The current that counters a suit: playing it against an intent of that
// suit blunts the rival's move, and chaining it after the beaten suit
// grants Flow energy.
export function counterSuit(suitId) {
  return SUITS[suitId].counteredBy;
}

export function suitBeats(attackerSuit, defenderSuit) {
  return SUITS[attackerSuit].beats === defenderSuit;
}

// A fresh shuffled deck: two copies of every card, seeded so a duel can be
// replayed and screenshot states stay deterministic.
export function buildDeck(random) {
  const deck = [];
  for (const card of CARD_LIBRARY) deck.push(card.id, card.id);
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

export function seededRandom(seed) {
  let state = (seed >>> 0) || 1;
  return function nextRandom() {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}
