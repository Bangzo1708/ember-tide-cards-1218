// Duel state and rules for Ember Tide. Pure data plus transitions, so the
// same logic drives live play, the screenshot states, and node-side tests.
import { buildDeck, cardById, seededRandom, suitBeats } from "./cards.js";
import { chooseIntent } from "./opponent.js";

export const MAX_LIFE = 40;
export const RIVAL_MAX_LIFE = 60; // Vexa is a boss: simulated duels ended too fast at 40
export const HAND_SIZE = 5;
export const ENERGY_PER_TURN = 3;

export function newDuel(seed = 1218) {
  const random = seededRandom(seed);
  const state = {
    phase: "title", // title | player | rival | victory | defeat
    round: 1,
    score: 0,
    chain: 0,
    bestChain: 0,
    lastSuitPlayed: null,
    counterPlayed: false,
    playedThisTurn: [],
    log: [],
    random,
    player: freshDuellist(buildDeck(random), MAX_LIFE),
    rival: freshDuellist(buildDeck(random), RIVAL_MAX_LIFE),
    intent: null,
  };
  drawCards(state, state.player, HAND_SIZE);
  drawCards(state, state.rival, HAND_SIZE);
  state.intent = chooseIntent(state);
  return state;
}

function freshDuellist(deck, maxLife) {
  return { life: maxLife, maxLife, shield: 0, energy: ENERGY_PER_TURN, hand: [], deck, discard: [] };
}

export function startDuel(state) {
  state.phase = "player";
  state.log = ["The duel begins. Read Vexa's intent, then answer it."];
  return state;
}

export function drawCards(state, duellist, count) {
  for (let i = 0; i < count; i++) {
    if (duellist.deck.length === 0) {
      duellist.deck = duellist.discard.splice(0).reverse();
      if (duellist.deck.length === 0) return;
    }
    if (duellist.hand.length < 8) duellist.hand.push(duellist.deck.pop());
  }
}

// Why a card can or cannot be played right now; the hand greys out and
// tags counter cards from this.
export function playability(state, handIndex) {
  const card = cardById(state.player.hand[handIndex]);
  if (!card || state.phase !== "player") return { ok: false, reason: "wait" };
  if (card.cost > state.player.energy) return { ok: false, reason: "energy" };
  const countersIntent = state.intent && suitBeats(card.suit, state.intent.suit);
  return { ok: true, countersIntent };
}

export function playCard(state, handIndex) {
  const check = playability(state, handIndex);
  if (!check.ok) return null;
  const [cardId] = state.player.hand.splice(handIndex, 1);
  const card = cardById(cardId);
  state.player.energy -= card.cost;

  // Chaining currents is the heart of the duel: repeat a current for
  // Resonance power, or flow into the current that beats your last card
  // to win energy back. Either way the chain grows your score.
  let bonus = 0;
  let chainNote = "";
  if (state.lastSuitPlayed === card.suit) {
    bonus = 2;
    chainNote = "Resonance +2";
  } else if (state.lastSuitPlayed && suitBeats(card.suit, state.lastSuitPlayed)) {
    state.player.energy = Math.min(6, state.player.energy + 1);
    chainNote = "Flow +1 energy";
  }
  if (state.lastSuitPlayed) state.chain += 1;
  else state.chain = 1;
  state.bestChain = Math.max(state.bestChain, state.chain);
  state.lastSuitPlayed = card.suit;
  if (check.countersIntent) state.counterPlayed = true;

  const power = card.power + bonus;
  const events = applyCardEffect(state, state.player, state.rival, card, power);
  state.playedThisTurn.push(cardId);
  state.player.discard.push(cardId);
  state.score += power * 10 + (state.chain - 1) * 15;
  pushLog(state, `You play ${card.name}${chainNote ? ` (${chainNote})` : ""}.`);
  settlePhase(state);
  return { card, power, chainNote, events };
}

function applyCardEffect(state, self, foe, card, power) {
  const events = [];
  if (card.kind === "strike" || card.kind === "gambit") {
    const dealt = dealDamage(foe, power);
    events.push({ type: "damage", target: foe === state.rival ? "rival" : "player", amount: dealt });
    if (card.kind === "gambit") drawCards(state, self, 1);
  } else if (card.kind === "shield") {
    self.shield += power;
    events.push({ type: "shield", target: self === state.player ? "player" : "rival", amount: power });
  } else if (card.kind === "mend") {
    const healed = Math.min(self.maxLife - self.life, power);
    self.life += healed;
    events.push({ type: "heal", target: self === state.player ? "player" : "rival", amount: healed });
  } else if (card.kind === "surge") {
    drawCards(state, self, card.power);
    if (card.id === "tailwind") self.energy = Math.min(6, self.energy + 1);
    events.push({ type: "draw", target: "player", amount: card.power });
  }
  return events;
}

export function dealDamage(duellist, amount) {
  const blocked = Math.min(duellist.shield, amount);
  duellist.shield -= blocked;
  const through = amount - blocked;
  duellist.life = Math.max(0, duellist.life - through);
  return through;
}

// Ending the turn hands the table to Vexa: her telegraphed intent lands,
// blunted if you answered it with the countering current, then a fresh
// round deals you back up.
export function endPlayerTurn(state) {
  if (state.phase !== "player") return [];
  state.phase = "rival";
  // A shield Vexa raised last round weathers: it halves before she acts,
  // so one Harbour Wall cannot wall off the duel forever.
  state.rival.shield = Math.floor(state.rival.shield / 2);
  const events = [];
  const intent = state.intent;
  if (intent) {
    let power = intent.power;
    if (state.counterPlayed && intent.kind === "strike") {
      power = Math.ceil(power / 2);
      pushLog(state, "Your counter current blunts Vexa's strike!");
    }
    if (intent.kind === "strike") {
      const dealt = dealDamage(state.player, power);
      events.push({ type: "damage", target: "player", amount: dealt });
      pushLog(state, `Vexa strikes for ${power}.`);
    } else if (intent.kind === "shield") {
      state.rival.shield += power;
      events.push({ type: "shield", target: "rival", amount: power });
      pushLog(state, `Vexa raises ${power} shield.`);
    } else if (intent.kind === "mend") {
      const healed = Math.min(state.rival.maxLife - state.rival.life, power);
      state.rival.life += healed;
      events.push({ type: "heal", target: "rival", amount: healed });
      pushLog(state, `Vexa mends ${healed} life.`);
    }
    if (state.rival.hand.length > 0) state.rival.discard.push(state.rival.hand.pop());
  }
  settlePhase(state);
  if (state.phase === "rival") {
    state.round += 1;
    state.player.energy = ENERGY_PER_TURN;
    state.player.shield = Math.floor(state.player.shield / 2);
    state.chain = 0;
    state.lastSuitPlayed = null;
    state.counterPlayed = false;
    state.playedThisTurn = [];
    drawCards(state, state.player, Math.max(0, HAND_SIZE - state.player.hand.length) + 1);
    drawCards(state, state.rival, 1);
    state.intent = chooseIntent(state);
    state.phase = "player";
  }
  return events;
}

function settlePhase(state) {
  if (state.rival.life <= 0) {
    state.phase = "victory";
    state.score += 500 + state.player.life * 25;
    pushLog(state, "Vexa's banner falls. Victory!");
  } else if (state.player.life <= 0) {
    state.phase = "defeat";
    pushLog(state, "The tide takes your banner. Defeat.");
  }
}

export function pushLog(state, line) {
  state.log.push(line);
  if (state.log.length > 4) state.log.splice(0, state.log.length - 4);
}
