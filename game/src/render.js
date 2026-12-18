// Rendering the Ember Tide table: portrait plates, life bars, the rival's
// telegraphed intent, both hands, the played zone, combo meter, fate
// ledger, and the title / victory / defeat overlays. One render(state)
// redraws everything from the rules state, so screenshots and live play
// show exactly the same table.
import { SUITS, SUIT_ORDER, cardById } from "./cards.js";
import { MAX_LIFE, playability } from "./state.js";
import { intentHeadline, intentHint } from "./opponent.js";

const $ = (id) => document.getElementById(id);

export function cardHtml(card, { keyIndex = null, playable = true, counter = false, played = false, tilt = 0, delay = 0 } = {}) {
  const suit = SUITS[card.suit];
  const tag = counter ? `<span class="counter-tag">COUNTERS INTENT</span>` : "";
  const key = keyIndex !== null ? `<span class="card-key">${keyIndex + 1}</span>` : "";
  const classes = `card suit-${card.suit}${played ? " played-card" : ""}`;
  const style = `style="--tilt:${tilt}deg;animation-delay:${delay}s"`;
  const inner = `${tag}
    <span class="card-top"><span class="card-cost" title="Energy cost">${card.cost}</span>
    <span class="card-suit" style="color:${suit.colour}">${suit.shape}</span></span>
    <span class="card-art">${card.glyph}</span>
    <span class="card-name">${card.name}</span>
    <span class="card-effect">${card.text}</span>${key}`;
  if (played) return `<div class="${classes}" ${style}>${inner}</div>`;
  return `<button type="button" class="${classes}" data-hand-index="${keyIndex}" ${style} ${playable ? "" : "disabled"} aria-label="${card.name}, cost ${card.cost}">${inner}</button>`;
}

function renderCurrentsWheel() {
  $("currents-wheel").innerHTML = SUIT_ORDER.map((suitId) => {
    const suit = SUITS[suitId];
    const beaten = SUITS[suit.beats];
    return `<div class="current-chip" style="color:${suit.colour};border-color:${suit.colour}">${suit.shape} ${suit.name}<small>beats ${beaten.shape} ${beaten.name}</small></div>`;
  }).join("");
}

function renderPlate(prefix, duellist) {
  const fill = $(`${prefix}-life-fill`);
  fill.style.width = `${Math.max(0, (duellist.life / duellist.maxLife) * 100)}%`;
  $(`${prefix}-life-text`).textContent = `❤ ${duellist.life} / ${duellist.maxLife}`;
  const shield = duellist.shield > 0 ? `<span class="shield-chip">🛡 Shield ${duellist.shield}</span>` : "";
  const handNote = prefix === "opponent" ? `${duellist.hand.length} cards in hand` : "";
  $(`${prefix}-status`).innerHTML = shield + handNote;
}

function renderIntent(state) {
  const bubble = $("intent-bubble");
  if (!state.intent || state.phase === "victory" || state.phase === "defeat") {
    bubble.innerHTML = `<div class="intent-head">VEXA'S INTENT</div><div class="intent-main">— the duel is decided —</div>`;
    return;
  }
  bubble.innerHTML = `
    <div class="intent-head">⚠ VEXA'S INTENT — READ &amp; COUNTER</div>
    <div class="intent-main">${intentHeadline(state.intent)}</div>
    <div class="intent-hint">${intentHint(state.intent)}</div>`;
}

function renderOpponentHand(state) {
  $("opponent-hand").innerHTML = state.rival.hand.map((_, i) => {
    const tilt = (i - (state.rival.hand.length - 1) / 2) * 5;
    return `<div class="card-back" style="transform:rotate(${tilt}deg) translateY(${Math.abs(tilt) * 0.7}px)">✦</div>`;
  }).join("");
  $("opponent-deck").innerHTML = `<div class="deck-pile">✦</div>DECK <strong>${state.rival.deck.length}</strong>`;
}

function renderPlayedZone(state) {
  const zone = $("played-cards");
  if (state.playedThisTurn.length === 0) {
    zone.innerHTML = `<div class="played-empty">Play cards from your hand —<br>chain currents for Resonance &amp; Flow</div>`;
  } else {
    zone.innerHTML = state.playedThisTurn
      .map((cardId, i) => cardHtml(cardById(cardId), { played: true, delay: i * 0.05 }))
      .join("");
  }
  const meter = $("combo-meter");
  if (state.chain >= 2) meter.textContent = `🔥 CHAIN ×${state.chain} — keep the current flowing!`;
  else if (state.chain === 1) meter.textContent = `Chain started — same current +2, beating current +1 energy`;
  else meter.textContent = "";
}

function renderLedger(state) {
  $("ledger-log").innerHTML = state.log.slice(-4).map((line) => `<div>• ${line}</div>`).join("");
}

function renderPlayerHand(state) {
  const hand = $("player-hand");
  hand.innerHTML = state.player.hand.map((cardId, i) => {
    const card = cardById(cardId);
    const check = playability(state, i);
    const tilt = (i - (state.player.hand.length - 1) / 2) * 2.4;
    return cardHtml(card, {
      keyIndex: i,
      playable: check.ok,
      counter: Boolean(check.ok && check.countersIntent),
      tilt,
      delay: i * 0.07,
    });
  }).join("");
  $("player-deck").innerHTML = `<div class="deck-pile">✦</div>DECK <strong>${state.player.deck.length}</strong> · DISCARD <strong>${state.player.discard.length}</strong>`;
}

function renderEnergy(state) {
  const orbs = [];
  const total = Math.max(3, state.player.energy);
  for (let i = 0; i < total; i++) {
    orbs.push(`<span class="energy-orb${i < state.player.energy ? "" : " spent"}"></span>`);
  }
  $("energy-orbs").innerHTML = `ENERGY ${orbs.join("")} <strong>${state.player.energy}</strong>`;
}

function titleOverlayHtml() {
  const fan = ["ember-lance", "tide-wall", "storm-sickle", "stone-aegis"]
    .map((id, i) => cardHtml(cardById(id), { played: false, playable: false, tilt: (i - 1.5) * 7, delay: i * 0.09 })
      .replace("<button", "<div").replace("</button>", "</div>").replace(" disabled", ""))
    .join("");
  return `<div class="overlay overlay-title">
    <div class="over-kicker">A DUEL OF CURRENTS, CHAINS AND COUNTERS</div>
    <h1>EMBER TIDE</h1>
    <div class="over-sub">Out-duel Captain Vexa: read her telegraphed intent, answer with the countering current, and chain your cards into Resonance and Flow.</div>
    <div class="title-fan">${fan}</div>
    <div class="how-row">
      <div class="how-card"><strong>1 · READ THE INTENT</strong>Vexa shows her next move. Counter its suit to blunt it, or raise shield.</div>
      <div class="how-card"><strong>2 · CHAIN CURRENTS</strong>Same current again: +2 power. The current that beats your last: +1 energy.</div>
      <div class="how-card"><strong>3 · BREAK HER 60 LIFE</strong>Spend 3 energy a turn. First banner to fall loses — victory or defeat.</div>
    </div>
    <button type="button" class="big-button" data-action="start">⚔ START THE DUEL</button>
    <div class="over-sub" style="font-size:16px;margin-top:10px">Mouse or keys 1–5 to play · Space ends turn · R restarts</div>
  </div>`;
}

function endOverlayHtml(state) {
  const won = state.phase === "victory";
  const title = won ? "VICTORY!" : "DEFEAT";
  const sub = won
    ? "Vexa's banner snaps in the harbour wind. The currents sing your name, Tidekeeper."
    : "Your banner sinks beneath the harbour swell. Vexa keeps the tide — this time.";
  return `<div class="overlay overlay-end">
    <div class="over-kicker">${won ? "THE DUEL IS YOURS" : "THE TIDE PREVAILS"}</div>
    <h1 class="${won ? "" : "defeat"}">${title}</h1>
    <div class="over-sub">${sub}</div>
    <div class="score-board">
      <div class="score-cell"><div class="score-label">FINAL SCORE</div><div class="score-value">${state.score}</div></div>
      <div class="score-cell"><div class="score-label">ROUNDS</div><div class="score-value">${state.round}</div></div>
      <div class="score-cell"><div class="score-label">BEST CHAIN</div><div class="score-value">×${Math.max(1, state.bestChain)}</div></div>
      <div class="score-cell"><div class="score-label">YOUR LIFE</div><div class="score-value">❤ ${state.player.life}</div></div>
    </div>
    <div class="end-stamp ${won ? "win" : "loss"}">${won ? "★ VICTORY ★" : "✕ DEFEAT ✕"}</div>
    <button type="button" class="big-button" data-action="restart">↻ DUEL AGAIN</button>
  </div>`;
}

export function render(state) {
  $("round-number").textContent = state.round;
  $("score-number").textContent = state.score;
  renderCurrentsWheel();
  renderPlate("opponent", state.rival);
  renderPlate("player", state.player);
  renderIntent(state);
  renderOpponentHand(state);
  renderPlayedZone(state);
  renderLedger(state);
  renderPlayerHand(state);
  renderEnergy(state);
  $("end-turn-button").disabled = state.phase !== "player";
  const overlay = $("overlay-root");
  if (state.phase === "title") overlay.innerHTML = titleOverlayHtml();
  else if (state.phase === "victory" || state.phase === "defeat") overlay.innerHTML = endOverlayHtml(state);
  else overlay.innerHTML = "";
}
