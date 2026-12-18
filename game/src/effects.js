// Table effects for Ember Tide: floating damage numbers, suit-coloured
// sparks, screen shake and the turn banner. Pure DOM, driven by the event
// lists the state rules return, so what you see is what the rules did.
const EVENT_STYLE = {
  damage: { colour: "#ff5d73", prefix: "−", suffix: " ❤" },
  shield: { colour: "#7fc4ff", prefix: "+", suffix: " 🛡" },
  heal: { colour: "#6ff2a8", prefix: "+", suffix: " ❤" },
  draw: { colour: "#ffd166", prefix: "+", suffix: " ✦ cards" },
};

function stagePoint(selector) {
  const stage = document.getElementById("stage");
  const target = document.querySelector(selector);
  if (!stage || !target) return { x: 640, y: 360 };
  const stageBox = stage.getBoundingClientRect();
  const box = target.getBoundingClientRect();
  const scale = stageBox.width / 1280 || 1;
  return {
    x: (box.left + box.width / 2 - stageBox.left) / scale,
    y: (box.top + box.height / 2 - stageBox.top) / scale,
  };
}

export function floatEvent(event) {
  const layer = document.getElementById("fx-layer");
  if (!layer || event.amount === 0) return;
  const style = EVENT_STYLE[event.type] || EVENT_STYLE.damage;
  const anchor = event.target === "rival" ? "#opponent-portrait" : "#player-plate";
  const point = stagePoint(anchor);
  const number = document.createElement("div");
  number.className = "float-number";
  number.textContent = `${style.prefix}${event.amount}${style.suffix}`;
  number.style.left = `${point.x}px`;
  number.style.top = `${point.y - 30}px`;
  number.style.color = style.colour;
  layer.appendChild(number);
  burstSparks(point.x, point.y, style.colour, event.type === "damage" ? 16 : 10);
  setTimeout(() => number.remove(), 1250);
  if (event.type === "damage") shakeStage();
}

export function burstSparks(x, y, colour, count = 12) {
  const layer = document.getElementById("fx-layer");
  if (!layer) return;
  for (let i = 0; i < count; i++) {
    const spark = document.createElement("div");
    spark.className = "spark";
    const angle = (i / count) * Math.PI * 2 + Math.random() * 0.5;
    const distance = 46 + Math.random() * 78;
    spark.style.left = `${x}px`;
    spark.style.top = `${y}px`;
    spark.style.background = colour;
    spark.style.boxShadow = `0 0 9px ${colour}`;
    spark.style.setProperty("--dx", `${Math.cos(angle) * distance}px`);
    spark.style.setProperty("--dy", `${Math.sin(angle) * distance - 26}px`);
    layer.appendChild(spark);
    setTimeout(() => spark.remove(), 850);
  }
}

export function shakeStage() {
  const stage = document.getElementById("stage");
  if (!stage) return;
  stage.classList.remove("shake");
  void stage.offsetWidth; // restart the animation cleanly
  stage.classList.add("shake");
  setTimeout(() => stage.classList.remove("shake"), 450);
}

let bannerTimer = null;
export function showTurnBanner(text) {
  const banner = document.getElementById("turn-banner");
  if (!banner) return;
  banner.textContent = text;
  banner.classList.add("show");
  clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => banner.classList.remove("show"), 1050);
}

export function celebrateVictory() {
  const colours = ["#ffd166", "#ff8c42", "#4dc3ff", "#3fe0a8", "#c39bff"];
  colours.forEach((colour, i) => {
    setTimeout(() => burstSparks(300 + i * 170, 250 + (i % 2) * 130, colour, 22), i * 150);
  });
}
