// Mouse and keyboard input for Ember Tide: click a card (or press 1–8)
// to play it, Space or the brass button ends the turn, Enter starts,
// R restarts and M mutes. All gestures funnel into the same handlers the
// main loop supplies, so input never touches rules directly.
export function bindInput(handlers) {
  document.getElementById("player-hand").addEventListener("click", (event) => {
    const button = event.target.closest("[data-hand-index]");
    if (button && !button.disabled) handlers.onPlayCard(Number(button.dataset.handIndex));
  });

  document.getElementById("end-turn-button").addEventListener("click", () => handlers.onEndTurn());
  document.getElementById("mute-button").addEventListener("click", () => handlers.onToggleMute());

  document.getElementById("overlay-root").addEventListener("click", (event) => {
    const button = event.target.closest("[data-action]");
    if (!button) return;
    if (button.dataset.action === "start") handlers.onStart();
    if (button.dataset.action === "restart") handlers.onRestart();
  });

  window.addEventListener("keydown", (event) => {
    if (event.repeat) return;
    const key = event.key.toLowerCase();
    if (key >= "1" && key <= "8") handlers.onPlayCard(Number(key) - 1);
    else if (key === " " || key === "enter") {
      event.preventDefault();
      handlers.onConfirm();
    } else if (key === "e") handlers.onEndTurn();
    else if (key === "r") handlers.onRestart();
    else if (key === "m") handlers.onToggleMute();
  });
}

// Keep the 1280×720 table fully visible on any desktop window by scaling
// the whole stage, never by reflowing cards into illegibility.
export function fitStageToWindow() {
  const stage = document.getElementById("stage");
  const apply = () => {
    const scale = Math.min(window.innerWidth / 1280, window.innerHeight / 720, 1.6);
    stage.style.transform = `scale(${scale})`;
  };
  apply();
  window.addEventListener("resize", apply);
}
