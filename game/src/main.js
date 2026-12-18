// Ember Tide boot and turn loop: wires the rules state to the table
// renderer, input, procedural sound and effects. A ?shot= request renders
// one deterministic screenshot state instead of dealing a fresh duel.
import { endPlayerTurn, newDuel, playCard, startDuel } from "./state.js";
import { render } from "./render.js";
import { bindInput, fitStageToWindow } from "./input.js";
import { readShotRequest, shotState } from "./shots.js";
import { celebrateVictory, floatEvent, showTurnBanner } from "./effects.js";
import {
  isMuted, playCardSound, playDefeatDirge, playHurtSound,
  playTurnSound, playVictoryFanfare, toggleMute,
} from "./audio.js";

let state = null;
let busy = false;

function refresh() {
  render(state);
  document.getElementById("mute-button").textContent = isMuted() ? "✕" : "♪";
}

function announceEndIfDecided() {
  if (state.phase === "victory") {
    showTurnBanner("VICTORY!");
    playVictoryFanfare();
    celebrateVictory();
  } else if (state.phase === "defeat") {
    showTurnBanner("DEFEAT");
    playDefeatDirge();
  }
}

function handlePlayCard(handIndex) {
  if (busy || !state || state.phase !== "player") return;
  const result = playCard(state, handIndex);
  if (!result) return;
  playCardSound(result.card);
  refresh();
  result.events.forEach((event, i) => setTimeout(() => floatEvent(event), 90 + i * 140));
  if (result.chainNote) showTurnBanner(result.chainNote.toUpperCase());
  announceEndIfDecided();
}

function handleEndTurn() {
  if (busy || !state || state.phase !== "player") return;
  busy = true;
  showTurnBanner("VEXA ANSWERS…");
  playTurnSound();
  setTimeout(() => {
    const events = endPlayerTurn(state);
    refresh();
    events.forEach((event, i) => setTimeout(() => floatEvent(event), 90 + i * 160));
    if (events.some((event) => event.type === "damage" && event.target === "player" && event.amount > 0)) {
      playHurtSound();
    }
    announceEndIfDecided();
    if (state.phase === "player") showTurnBanner(`ROUND ${state.round} — YOUR MOVE`);
    busy = false;
  }, 620);
}

function handleStart() {
  if (!state || state.phase !== "title") return;
  startDuel(state);
  playTurnSound();
  refresh();
  showTurnBanner("ROUND 1 — READ HER INTENT");
}

function handleRestart() {
  state = newDuel(Math.floor(Math.random() * 100000) + 1);
  busy = false;
  startDuel(state);
  playTurnSound();
  refresh();
  showTurnBanner("A NEW DUEL — YOUR MOVE");
}

function handleConfirm() {
  if (!state) return;
  if (state.phase === "title") handleStart();
  else if (state.phase === "victory" || state.phase === "defeat") handleRestart();
  else handleEndTurn();
}

function bootEmberTide() {
  fitStageToWindow();
  const shot = readShotRequest();
  if (shot) document.body.classList.add("shot-mode");
  state = shot ? shotState(shot.shot, shot.seed) : newDuel(1218);
  if (!state) state = newDuel(1218);
  bindInput({
    onPlayCard: handlePlayCard,
    onEndTurn: handleEndTurn,
    onStart: handleStart,
    onRestart: handleRestart,
    onConfirm: handleConfirm,
    onToggleMute: () => { toggleMute(); refresh(); },
  });
  refresh();
}

bootEmberTide();
