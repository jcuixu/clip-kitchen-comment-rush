"use strict";

const STORAGE_KEY = "clip-kitchen-save-v1";
const RUN_SECONDS = 60;
const MAX_CHAOS = 100;
const COMBO_HIGHLIGHT_STREAK = 5;
const ENABLE_PLAYABLES_ADS = false;

const TYPES = {
  question: {
    label: "Question",
    target: "qa",
    color: "#4ea1ff",
    text: ["How?", "Next step?", "Explain?", "Recipe?", "Why?"],
  },
  praise: {
    label: "Praise",
    target: "heart",
    color: "#ff6f91",
    text: ["So good!", "Love it!", "Clean run", "Learned it", "Again!"],
  },
  meme: {
    label: "Meme",
    target: "highlight",
    color: "#ffd166",
    text: ["Clip it!", "Iconic", "LOL", "Peak moment", "There it is"],
  },
  spam: {
    label: "Spam",
    target: "block",
    color: "#a8b3bd",
    text: ["Click now", "Bots", "Link drop", "Prize!", "Repost"],
  },
  argue: {
    label: "Argument",
    target: "block",
    color: "#ff4f6d",
    text: ["No spam", "Drama", "Off topic", "Keep calm", "Arguing"],
  },
};

const ZONES = [
  { id: "qa", label: "Q&A", hint: "Questions", key: "1", color: "#4ea1ff" },
  { id: "heart", label: "Heart", hint: "Praise", key: "2", color: "#ff6f91" },
  { id: "highlight", label: "Highlight", hint: "Memes", key: "3", color: "#ffd166" },
  { id: "block", label: "Block", hint: "Spam/Drama", key: "4", color: "#66d685" },
];

const ROOMS = [
  { id: "gaming", name: "Gaming", label: "Gaming Room", unlock: 0, accent: "#38d9c3" },
  { id: "music", name: "Music", label: "Music Room", unlock: 16000, accent: "#b58cff" },
  { id: "food", name: "Food", label: "Food Room", unlock: 32000, accent: "#ffb36b" },
  { id: "study", name: "Study", label: "Study Room", unlock: 48000, accent: "#7bd88f" },
  { id: "sports", name: "Sports", label: "Sports Room", unlock: 64000, accent: "#4ea1ff" },
];

const SEEDS = [
  { name: "warmup", interval: 1180, speed: 58, weights: { question: 4, praise: 4, meme: 3, spam: 2, argue: 1 } },
  { name: "meme-rush", interval: 980, speed: 66, weights: { question: 2, praise: 3, meme: 6, spam: 2, argue: 2 } },
  { name: "qa-night", interval: 1040, speed: 64, weights: { question: 7, praise: 2, meme: 2, spam: 2, argue: 1 } },
  { name: "spam-wave", interval: 920, speed: 70, weights: { question: 3, praise: 3, meme: 2, spam: 5, argue: 2 } },
  { name: "argument-hour", interval: 900, speed: 73, weights: { question: 3, praise: 2, meme: 3, spam: 2, argue: 5 } },
  { name: "shorts-peak", interval: 780, speed: 82, weights: { question: 3, praise: 5, meme: 5, spam: 3, argue: 2 } },
  { name: "mod-shift", interval: 840, speed: 78, weights: { question: 4, praise: 4, meme: 3, spam: 4, argue: 4 } },
  { name: "finale", interval: 720, speed: 88, weights: { question: 5, praise: 4, meme: 5, spam: 4, argue: 4 } },
];

const elements = {
  canvas: document.getElementById("gameCanvas"),
  toast: document.getElementById("toast"),
  startPanel: document.getElementById("startPanel"),
  pausePanel: document.getElementById("pausePanel"),
  gameOverPanel: document.getElementById("gameOverPanel"),
  resultTitle: document.getElementById("resultTitle"),
  resultSummary: document.getElementById("resultSummary"),
  startButton: document.getElementById("startButton"),
  restartButton: document.getElementById("restartButton"),
  resumeButton: document.getElementById("resumeButton"),
  pauseButton: document.getElementById("pauseButton"),
  sdkStatus: document.getElementById("sdkStatus"),
  scoreValue: document.getElementById("scoreValue"),
  timeValue: document.getElementById("timeValue"),
  chaosValue: document.getElementById("chaosValue"),
  bestValue: document.getElementById("bestValue"),
  comboValue: document.getElementById("comboValue"),
  chaosBar: document.getElementById("chaosBar"),
  roomName: document.getElementById("roomName"),
  roomButtons: document.getElementById("roomButtons"),
  powerHint: document.getElementById("powerHint"),
  pinCount: document.getElementById("pinCount"),
  slowCount: document.getElementById("slowCount"),
  shieldCount: document.getElementById("shieldCount"),
  boostCount: document.getElementById("boostCount"),
};

const ctx = elements.canvas.getContext("2d");
const playables = createPlayablesAdapter();

const state = {
  mode: "boot",
  paused: false,
  width: 1,
  height: 1,
  dpr: Math.max(1, window.devicePixelRatio || 1),
  score: 0,
  bestScore: 0,
  timeLeft: RUN_SECONDS,
  chaos: 0,
  combo: 0,
  multiplier: 1,
  bubbles: [],
  particles: [],
  feedbacks: [],
  shockwaves: [],
  highlightBanner: null,
  zones: [],
  dragged: null,
  pointerId: null,
  spawnClock: 0,
  lastTime: 0,
  seedIndex: 0,
  random: seededRandom(42),
  runNumber: 0,
  matchCounts: {},
  zoneProgress: {},
  powers: { pin: 1, slow: 1, shield: 1, boost: 1 },
  slowUntil: 0,
  boostUntil: 0,
  audioEnabled: true,
  selectedRoom: "gaming",
  unlockedRooms: ["gaming"],
  saveReady: false,
  audio: null,
  toastTimer: 0,
};

boot();

async function boot() {
  renderRooms();
  attachEvents();
  resizeCanvas();
  await loadSave();
  await syncAudioState();
  playables.firstFrameReady();
  elements.startPanel.hidden = false;
  state.mode = "ready";
  updateHud();
  draw(performance.now());
  playables.gameReady();
  requestAnimationFrame(loop);
}

function attachEvents() {
  window.addEventListener("resize", resizeCanvas);
  elements.startButton.addEventListener("click", startGame);
  elements.restartButton.addEventListener("click", startGame);
  elements.resumeButton.addEventListener("click", () => setPaused(false));
  elements.pauseButton.addEventListener("click", () => setPaused(true));
  window.addEventListener("keydown", onKeyDown);

  document.querySelectorAll(".power-button").forEach((button) => {
    button.addEventListener("click", () => usePower(button.dataset.power));
  });

  elements.canvas.addEventListener("pointerdown", onPointerDown);
  elements.canvas.addEventListener("pointermove", onPointerMove);
  elements.canvas.addEventListener("pointerup", onPointerUp);
  elements.canvas.addEventListener("pointercancel", releaseDrag);
  elements.canvas.addEventListener("mousedown", onMouseDown);
  window.addEventListener("mousemove", onMouseMove);
  window.addEventListener("mouseup", onMouseUp);
  elements.canvas.addEventListener("touchstart", onTouchStart, { passive: false });
  window.addEventListener("touchmove", onTouchMove, { passive: false });
  window.addEventListener("touchend", onTouchEnd);
  window.addEventListener("touchcancel", releaseDrag);

  if (!playables.hasSdk()) {
    document.addEventListener("visibilitychange", () => {
      if (document.hidden && state.mode === "playing") {
        setPaused(true, "system");
      }
    });
  }

  playables.bindSystem({
    pause: () => setPaused(true, "system"),
    resume: () => setPaused(false, "system"),
    audio: (enabled) => setAudioEnabled(enabled),
  });
}

function createPlayablesAdapter() {
  const api = () => window.ytgame;
  const hasSdk = () => Boolean(api() && api().game);

  return {
    hasSdk,
    firstFrameReady() {
      tryCall(() => api().game.firstFrameReady());
      updateSdkStatus(hasSdk());
    },
    gameReady() {
      tryCall(() => api().game.gameReady());
      updateSdkStatus(hasSdk());
    },
    async loadData() {
      try {
        if (api()?.game?.loadData) {
          return await api().game.loadData();
        }
      } catch (error) {
        console.warn("Playables loadData failed", error);
      }
      return localStorage.getItem(STORAGE_KEY) || "";
    },
    async saveData(value) {
      try {
        if (api()?.game?.saveData) {
          await api().game.saveData(value);
          return;
        }
      } catch (error) {
        console.warn("Playables saveData failed", error);
      }
      localStorage.setItem(STORAGE_KEY, value);
    },
    async isAudioEnabled() {
      try {
        if (api()?.system?.isAudioEnabled) {
          return await api().system.isAudioEnabled();
        }
      } catch (error) {
        console.warn("Playables isAudioEnabled failed", error);
      }
      return true;
    },
    sendScore(value) {
      const score = Math.max(0, Math.trunc(Number(value) || 0));
      tryCall(() => api().engagement.sendScore({ value: score }));
    },
    requestInterstitial() {
      tryCall(() => api().ads.requestInterstitialAd());
    },
    bindSystem(handlers) {
      tryCall(() => api().system.onPause(handlers.pause));
      tryCall(() => api().system.onResume(handlers.resume));
      tryCall(() => api().system.onAudioEnabledChange(handlers.audio));
    },
  };
}

function tryCall(fn) {
  try {
    const result = fn();
    if (result && typeof result.catch === "function") {
      result.catch(() => null);
    }
  } catch (error) {
    return null;
  }
  return true;
}

function updateSdkStatus(hasSdk) {
  elements.sdkStatus.textContent = hasSdk ? "Playables SDK ready" : "Local mode";
}

async function loadSave() {
  const raw = await playables.loadData();
  let save = {};
  try {
    save = raw ? JSON.parse(raw) : {};
  } catch (error) {
    save = {};
  }

  state.bestScore = Number(save.bestScore) || 0;
  state.runNumber = Number(save.runs) || 0;
  state.seedIndex = Number(save.lastSeed) || 0;
  state.selectedRoom = save.selectedRoom || "gaming";
  state.unlockedRooms = Array.isArray(save.unlockedRooms) && save.unlockedRooms.length ? save.unlockedRooms : ["gaming"];
  refreshUnlocks();
  if (!state.unlockedRooms.includes(state.selectedRoom)) {
    state.selectedRoom = "gaming";
  }
  state.saveReady = true;
  renderRooms();
}

async function saveGame() {
  if (!state.saveReady) return;
  refreshUnlocks();
  const save = {
    version: 1,
    bestScore: state.bestScore,
    runs: state.runNumber,
    lastSeed: state.seedIndex,
    selectedRoom: state.selectedRoom,
    unlockedRooms: state.unlockedRooms,
  };
  await playables.saveData(JSON.stringify(save));
}

function refreshUnlocks() {
  ROOMS.forEach((room) => {
    if (state.bestScore >= room.unlock && !state.unlockedRooms.includes(room.id)) {
      state.unlockedRooms.push(room.id);
    }
  });
}

function renderRooms() {
  elements.roomButtons.innerHTML = "";
  ROOMS.forEach((room) => {
    const isUnlocked = state.unlockedRooms.includes(room.id);
    const button = document.createElement("button");
    button.className = `room-button${state.selectedRoom === room.id ? " is-active" : ""}`;
    button.type = "button";
    button.innerHTML = `<span>${room.label}</span><small>${isUnlocked ? room.name : formatNumber(room.unlock)}</small>`;
    button.addEventListener("click", () => {
      if (!isUnlocked) {
        showToast(`Reach ${formatNumber(room.unlock)} Views to unlock ${room.label}.`);
        return;
      }
      state.selectedRoom = room.id;
      saveGame();
      renderRooms();
      updateHud();
      draw(performance.now());
    });
    elements.roomButtons.appendChild(button);
  });
}

function startGame() {
  ensureAudio();
  const profile = SEEDS[state.seedIndex % SEEDS.length];
  state.mode = "playing";
  state.paused = false;
  state.score = 0;
  state.timeLeft = RUN_SECONDS;
  state.chaos = 0;
  state.combo = 0;
  state.multiplier = 1;
  state.bubbles = [];
  state.particles = [];
  state.feedbacks = [];
  state.shockwaves = [];
  state.highlightBanner = null;
  state.dragged = null;
  state.pointerId = null;
  state.spawnClock = 280;
  state.matchCounts = {};
  state.zoneProgress = {};
  state.powers = { pin: 1, slow: 1, shield: 1, boost: 1 };
  state.slowUntil = 0;
  state.boostUntil = 0;
  state.random = seededRandom(Date.now() + state.seedIndex * 9973 + state.runNumber * 241);
  elements.startPanel.hidden = true;
  elements.pausePanel.hidden = true;
  elements.gameOverPanel.hidden = true;
  showToast(`Seed ${profile.name}: run started.`);
  updateHud();
}

function finishGame(reason) {
  if (state.mode !== "playing") return;
  state.mode = "over";
  state.paused = false;
  releaseDrag();
  state.runNumber += 1;
  state.seedIndex = (state.seedIndex + 1) % SEEDS.length;
  const oldBest = state.bestScore;
  if (state.score > state.bestScore) {
    state.bestScore = state.score;
    playables.sendScore(state.bestScore);
  }
  saveGame();
  if (ENABLE_PLAYABLES_ADS && state.runNumber % 3 === 0) {
    playables.requestInterstitial();
  }
  const bestLine = state.bestScore > oldBest ? "New best!" : `Best ${formatNumber(state.bestScore)}`;
  elements.resultTitle.textContent = reason === "chaos" ? "Chaos Overload" : "Run Complete";
  elements.resultSummary.textContent = `This run scored ${formatNumber(state.score)} Views. ${bestLine} No more content is required to finish this run.`;
  elements.gameOverPanel.hidden = false;
  updateHud();
}

function loop(time) {
  const dt = Math.min(48, time - (state.lastTime || time));
  state.lastTime = time;
  if (state.mode === "playing" && !state.paused) {
    update(dt, time);
  }
  draw(time);
  requestAnimationFrame(loop);
}

function update(dt, time) {
  state.timeLeft = Math.max(0, state.timeLeft - dt / 1000);
  state.spawnClock -= dt;
  const profile = SEEDS[state.seedIndex % SEEDS.length];
  const pressure = 1 - state.timeLeft / RUN_SECONDS;
  const interval = Math.max(430, profile.interval - pressure * 230);
  if (state.spawnClock <= 0) {
    spawnBubble(profile, time);
    state.spawnClock = interval * randomBetween(0.82, 1.18);
  }

  const slowFactor = state.slowUntil > time ? 0.46 : 1;
  state.bubbles.forEach((bubble) => {
    if (bubble === state.dragged) return;
    bubble.x += bubble.vx * dt * 0.001 * slowFactor;
    bubble.y += bubble.vy * dt * 0.001 * slowFactor;
    bubble.rotation += bubble.spin * dt * 0.001;
    bubble.life += dt;
    const sidePad = bubble.radius + 6;
    if (bubble.x < sidePad || bubble.x > state.width - sidePad) {
      bubble.vx *= -0.9;
      bubble.x = clamp(bubble.x, sidePad, state.width - sidePad);
    }
  });

  for (let i = state.bubbles.length - 1; i >= 0; i -= 1) {
    const bubble = state.bubbles[i];
    if (bubble !== state.dragged && bubble.y - bubble.radius > state.height + 4) {
      state.bubbles.splice(i, 1);
      addChaos(8);
      showToast("Missed comment. Chaos rising.");
    }
  }

  state.particles = state.particles.filter((particle) => {
    particle.life -= dt;
    particle.x += particle.vx * dt * 0.001;
    particle.y += particle.vy * dt * 0.001;
    particle.alpha = Math.max(0, particle.life / particle.maxLife);
    return particle.life > 0;
  });
  state.feedbacks = state.feedbacks.filter((feedback) => {
    feedback.life -= dt;
    feedback.y += feedback.vy * dt * 0.001;
    feedback.scale = 1 + Math.sin((1 - feedback.life / feedback.maxLife) * Math.PI) * 0.12;
    feedback.alpha = Math.max(0, feedback.life / feedback.maxLife);
    return feedback.life > 0;
  });
  state.shockwaves = state.shockwaves.filter((wave) => {
    wave.life -= dt;
    wave.radius += wave.speed * dt * 0.001;
    wave.alpha = Math.max(0, wave.life / wave.maxLife);
    return wave.life > 0;
  });
  if (state.highlightBanner) {
    state.highlightBanner.life -= dt;
    state.highlightBanner.alpha = Math.max(0, state.highlightBanner.life / state.highlightBanner.maxLife);
    if (state.highlightBanner.life <= 0) {
      state.highlightBanner = null;
    }
  }

  if (state.timeLeft <= 0) finishGame("time");
  if (state.chaos >= MAX_CHAOS) finishGame("chaos");
  updateHud();
}

function spawnBubble(profile, time) {
  const typeId = weightedPick(profile.weights);
  const type = TYPES[typeId];
  const radius = randomBetween(34, 46);
  const fromLeft = state.random() > 0.5;
  const x = randomBetween(radius + 20, state.width - radius - 20);
  const y = -radius - randomBetween(0, 40);
  const bubble = {
    id: `${typeId}-${time}-${state.random()}`,
    typeId,
    target: type.target,
    label: type.label,
    text: pick(type.text),
    color: type.color,
    radius,
    x,
    y,
    vx: randomBetween(10, 32) * (fromLeft ? 1 : -1),
    vy: profile.speed * randomBetween(0.88, 1.2),
    spin: randomBetween(-0.22, 0.22),
    rotation: randomBetween(-0.1, 0.1),
    life: 0,
  };
  state.bubbles.push(bubble);
}

function resolveBubble(bubble, zoneId, power) {
  const index = state.bubbles.indexOf(bubble);
  if (index < 0) return;
  state.bubbles.splice(index, 1);
  const correct = bubble.target === zoneId;
  const zone = ZONES.find((item) => item.id === zoneId) || ZONES[0];
  if (correct) {
    const boost = state.boostUntil > performance.now() ? 2 : 1;
    state.combo += 1;
    state.multiplier = Math.min(4, 1 + Math.floor(state.combo / 5) * 0.25) * boost;
    const base = power ? 620 : 440;
    const score = Math.round((base + state.combo * 42) * state.multiplier);
    state.score += score;
    state.chaos = Math.max(0, state.chaos - 2);
    state.matchCounts[bubble.typeId] = (state.matchCounts[bubble.typeId] || 0) + 1;
    const typeHighlightReady = state.matchCounts[bubble.typeId] >= 3;
    const comboHighlightReady = !typeHighlightReady && state.combo > 0 && state.combo % COMBO_HIGHLIGHT_STREAK === 0;
    state.zoneProgress[zone.id] = {
      color: bubble.color,
      count: state.matchCounts[bubble.typeId],
      label: bubble.label,
      until: performance.now() + 2200,
    };
    addFeedback({
      x: bubble.x,
      y: bubble.y - bubble.radius - 8,
      text: `COMBO ${state.combo}`,
      subtext: `+${formatNumber(score)} · x${state.multiplier.toFixed(2)}`,
      color: bubble.color,
      size: state.combo >= 5 ? 22 : 17,
    });
    if (typeHighlightReady || comboHighlightReady) {
      if (typeHighlightReady) {
        state.matchCounts[bubble.typeId] = 0;
      }
      state.zoneProgress[zone.id].count = Math.max(3, state.zoneProgress[zone.id].count);
      const bonus = Math.round((typeHighlightReady ? 1800 : 1600) * state.multiplier);
      state.score += bonus;
      triggerHighlight(zone, bubble, bonus, typeHighlightReady ? "Triple Highlight!" : `${COMBO_HIGHLIGHT_STREAK}-Streak Highlight!`);
      showToast(`${typeHighlightReady ? "Triple Highlight" : "Streak Highlight"} +${formatNumber(bonus)}`);
    } else {
      burst(bubble.x, bubble.y, bubble.color, 10);
      showToast(`Sorted correctly +${formatNumber(score)}`);
    }
    playTone(520 + Math.min(600, state.combo * 18), 0.04, "sine");
  } else {
    resetCombo();
    addChaos(14);
    burst(bubble.x, bubble.y, "#ff4f6d", 8);
    showToast(`Wrong station: ${bubble.label} belongs in ${zoneName(bubble.target)}.`);
    playTone(150, 0.08, "sawtooth");
  }
  updateHud();
}

function resetCombo() {
  state.combo = 0;
  state.multiplier = state.boostUntil > performance.now() ? 2 : 1;
  state.zoneProgress = {};
}

function addChaos(value) {
  state.chaos = clamp(state.chaos + value, 0, MAX_CHAOS);
}

function addFeedback({ x, y, text, subtext, color, size }) {
  state.feedbacks.push({
    x,
    y,
    text,
    subtext,
    color,
    size,
    vy: -46,
    life: 950,
    maxLife: 950,
    alpha: 1,
    scale: 1,
  });
}

function triggerHighlight(zone, bubble, bonus, title) {
  const x = zone.x + zone.w / 2;
  const y = zone.y + zone.h / 2;
  burst(x, y, bubble.color, 34);
  state.shockwaves.push({
    x,
    y,
    radius: 22,
    speed: 520,
    color: bubble.color,
    life: 780,
    maxLife: 780,
    alpha: 1,
  });
  state.highlightBanner = {
    text: title,
    subtext: `${bubble.label} moment +${formatNumber(bonus)}`,
    color: bubble.color,
    life: 1350,
    maxLife: 1350,
    alpha: 1,
  };
  addFeedback({
    x,
    y: y - 42,
    text: "HIGHLIGHT x3",
    subtext: `+${formatNumber(bonus)} bonus`,
    color: bubble.color,
    size: 26,
  });
  playTone(880, 0.09, "triangle");
  window.setTimeout(() => playTone(1110, 0.08, "sine"), 80);
}

function usePower(power) {
  if (state.mode !== "playing" || state.paused || !state.powers[power]) return;
  if (power === "pin" && !state.bubbles.length) {
    showToast("No comment is ready to pin.");
    return;
  }
  ensureAudio();
  state.powers[power] -= 1;
  const now = performance.now();
  if (power === "pin") {
    const bubble = state.bubbles[0];
    if (bubble) {
      resolveBubble(bubble, bubble.target, true);
    }
  }
  if (power === "slow") {
    state.slowUntil = now + 5200;
    showToast("Slow Mode enabled.");
    playTone(380, 0.08, "triangle");
  }
  if (power === "shield") {
    let cleared = 0;
    for (let i = state.bubbles.length - 1; i >= 0; i -= 1) {
      const bubble = state.bubbles[i];
      if (bubble.target === "block") {
        state.bubbles.splice(i, 1);
        state.score += 520;
        cleared += 1;
        burst(bubble.x, bubble.y, "#66d685", 6);
      }
    }
    state.chaos = Math.max(0, state.chaos - 18);
    showToast(cleared ? `Mod Shield cleared ${cleared}.` : "Mod Shield lowered chaos.");
    playTone(280, 0.08, "square");
  }
  if (power === "boost") {
    state.boostUntil = now + 8000;
    state.multiplier = Math.max(state.multiplier, 2);
    showToast("Trend Boost doubled Views.");
    playTone(740, 0.08, "sine");
  }
  updateHud();
}

function setPaused(paused, reason) {
  if (state.mode !== "playing") return;
  state.paused = paused;
  elements.pausePanel.hidden = !paused;
  if (paused) releaseDrag();
  if (reason !== "system") playTone(paused ? 240 : 460, 0.04, "triangle");
}

async function syncAudioState() {
  setAudioEnabled(await playables.isAudioEnabled());
}

function setAudioEnabled(enabled) {
  state.audioEnabled = Boolean(enabled);
}

function ensureAudio() {
  if (!state.audioEnabled) return;
  if (!state.audio) {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (AudioContext) {
      state.audio = new AudioContext();
    }
  }
  if (state.audio?.state === "suspended") {
    state.audio.resume();
  }
}

function playTone(freq, duration, type) {
  if (!state.audioEnabled || !state.audio) return;
  const osc = state.audio.createOscillator();
  const gain = state.audio.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.value = 0.03;
  gain.gain.exponentialRampToValueAtTime(0.0001, state.audio.currentTime + duration);
  osc.connect(gain);
  gain.connect(state.audio.destination);
  osc.start();
  osc.stop(state.audio.currentTime + duration);
}

function onPointerDown(event) {
  const point = eventToPoint(event);
  if (!beginDrag(point.x, point.y, event.pointerId)) return;
  event.preventDefault();
  tryCall(() => elements.canvas.setPointerCapture(event.pointerId));
}

function onPointerMove(event) {
  if (!state.dragged || event.pointerId !== state.pointerId) return;
  const point = eventToPoint(event);
  moveDrag(point.x, point.y);
}

function onPointerUp(event) {
  if (!state.dragged || event.pointerId !== state.pointerId) return;
  finishDrag();
}

function onMouseDown(event) {
  if (state.pointerId !== null) return;
  const point = eventToPoint(event);
  if (!beginDrag(point.x, point.y, "mouse")) return;
  event.preventDefault();
}

function onMouseMove(event) {
  if (!state.dragged || state.pointerId !== "mouse") return;
  const point = eventToPoint(event);
  moveDrag(point.x, point.y);
}

function onMouseUp() {
  if (!state.dragged || state.pointerId !== "mouse") return;
  finishDrag();
}

function onTouchStart(event) {
  if (state.pointerId !== null || !event.changedTouches.length) return;
  const point = touchToPoint(event.changedTouches[0]);
  if (!beginDrag(point.x, point.y, "touch")) return;
  event.preventDefault();
}

function onTouchMove(event) {
  if (!state.dragged || state.pointerId !== "touch" || !event.changedTouches.length) return;
  const point = touchToPoint(event.changedTouches[0]);
  moveDrag(point.x, point.y);
  event.preventDefault();
}

function onTouchEnd() {
  if (!state.dragged || state.pointerId !== "touch") return;
  finishDrag();
}

function onKeyDown(event) {
  if (event.key === "Escape") {
    if (state.mode === "playing" && state.paused) {
      setPaused(false, "keyboard");
    } else if (state.mode === "over") {
      startGame();
    }
    return;
  }

  const zoneIndex = ["1", "2", "3", "4"].indexOf(event.key);
  if (zoneIndex < 0 || state.mode !== "playing" || state.paused) return;
  const bubble = state.bubbles
    .filter((item) => item !== state.dragged && item.y > -item.radius)
    .sort((a, b) => b.y - a.y)[0];
  if (!bubble) {
    showToast("No comment is ready to sort.");
    return;
  }
  resolveBubble(bubble, ZONES[zoneIndex].id, false);
}

function beginDrag(x, y, pointerId) {
  if (state.mode !== "playing" || state.paused) return false;
  ensureAudio();
  const bubble = findBubble(x, y);
  if (!bubble) return false;
  state.dragged = bubble;
  state.pointerId = pointerId;
  bubble.dragOffsetX = bubble.x - x;
  bubble.dragOffsetY = bubble.y - y;
  return true;
}

function moveDrag(x, y) {
  state.dragged.x = clamp(x + state.dragged.dragOffsetX, state.dragged.radius, state.width - state.dragged.radius);
  state.dragged.y = clamp(y + state.dragged.dragOffsetY, state.dragged.radius, state.height - state.dragged.radius);
}

function finishDrag() {
  const bubble = state.dragged;
  const point = { x: bubble.x, y: bubble.y };
  const zone = state.zones.find((item) => insideRect(point.x, point.y, item));
  releaseDrag();
  if (zone) {
    resolveBubble(bubble, zone.id, false);
  }
}

function releaseDrag() {
  if (typeof state.pointerId === "number") {
    tryCall(() => elements.canvas.releasePointerCapture(state.pointerId));
  }
  if (state.dragged) {
    delete state.dragged.dragOffsetX;
    delete state.dragged.dragOffsetY;
  }
  state.dragged = null;
  state.pointerId = null;
}

function eventToPoint(event) {
  const rect = elements.canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * state.width,
    y: ((event.clientY - rect.top) / rect.height) * state.height,
  };
}

function touchToPoint(touch) {
  const rect = elements.canvas.getBoundingClientRect();
  return {
    x: ((touch.clientX - rect.left) / rect.width) * state.width,
    y: ((touch.clientY - rect.top) / rect.height) * state.height,
  };
}

function findBubble(x, y) {
  for (let i = state.bubbles.length - 1; i >= 0; i -= 1) {
    const bubble = state.bubbles[i];
    const dx = x - bubble.x;
    const dy = y - bubble.y;
    if (Math.hypot(dx, dy) <= bubble.radius + 8) return bubble;
  }
  return null;
}

function resizeCanvas() {
  const rect = elements.canvas.getBoundingClientRect();
  state.dpr = Math.max(1, Math.min(2.5, window.devicePixelRatio || 1));
  state.width = Math.max(320, Math.floor(rect.width));
  state.height = Math.max(420, Math.floor(rect.height));
  elements.canvas.width = Math.floor(state.width * state.dpr);
  elements.canvas.height = Math.floor(state.height * state.dpr);
  ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
  layoutZones();
}

function layoutZones() {
  const gap = clamp(state.width * 0.014, 6, 12);
  const margin = clamp(state.width * 0.028, 10, 18);
  const zoneHeight = clamp(state.height * 0.14, 72, 108);
  const y = state.height - zoneHeight - margin;
  const w = (state.width - margin * 2 - gap * (ZONES.length - 1)) / ZONES.length;
  state.zones = ZONES.map((zone, index) => ({
    ...zone,
    x: margin + index * (w + gap),
    y,
    w,
    h: zoneHeight,
  }));
}

function draw(time) {
  const room = ROOMS.find((item) => item.id === state.selectedRoom) || ROOMS[0];
  ctx.clearRect(0, 0, state.width, state.height);
  drawBackground(room, time);
  drawKitchenTop(room);
  state.zones.forEach((zone) => drawZone(zone));
  drawShockwaves();
  drawBubbles();
  drawParticles();
  drawFeedbacks();
  drawOverlays(time);
}

function drawBackground(room, time) {
  const gradient = ctx.createLinearGradient(0, 0, state.width, state.height);
  gradient.addColorStop(0, "#101820");
  gradient.addColorStop(0.52, "#182633");
  gradient.addColorStop(1, "#2c1e2b");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, state.width, state.height);

  ctx.save();
  ctx.globalAlpha = 0.12;
  ctx.fillStyle = room.accent;
  for (let i = 0; i < 14; i += 1) {
    const x = ((i * 137 + time * 0.018) % (state.width + 160)) - 80;
    const y = 54 + ((i * 89) % Math.max(160, state.height - 220));
    roundedRect(x, y, 86, 22, 11);
    ctx.fill();
  }
  ctx.restore();
}

function drawKitchenTop(room) {
  const topH = clamp(state.height * 0.13, 72, 104);
  ctx.save();
  const panel = ctx.createLinearGradient(0, 0, state.width, topH);
  panel.addColorStop(0, "rgba(255,255,255,0.11)");
  panel.addColorStop(1, "rgba(255,255,255,0.03)");
  ctx.fillStyle = panel;
  roundedRect(16, 16, state.width - 32, topH, 8);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.14)";
  ctx.stroke();

  ctx.fillStyle = room.accent;
  roundedRect(30, 32, 6, topH - 32, 4);
  ctx.fill();

  ctx.fillStyle = "#f7fbff";
  ctx.font = "900 24px Inter, system-ui, sans-serif";
  ctx.textBaseline = "top";
  ctx.fillText(`${room.label} · Comment Rush`, 46, 28);

  ctx.fillStyle = "rgba(247,251,255,0.66)";
  ctx.font = "800 13px Inter, system-ui, sans-serif";
  ctx.fillText("Drag bubbles into the matching creator station", 46, 60);
  ctx.restore();
}

function drawZone(zone) {
  const active = state.dragged && insideRect(state.dragged.x, state.dragged.y, zone);
  ctx.save();
  ctx.shadowColor = active ? zone.color : "transparent";
  ctx.shadowBlur = active ? 22 : 0;
  ctx.fillStyle = active ? colorWithAlpha(zone.color, 0.22) : "rgba(255,255,255,0.08)";
  roundedRect(zone.x, zone.y, zone.w, zone.h, 8);
  ctx.fill();
  ctx.strokeStyle = active ? zone.color : "rgba(255,255,255,0.16)";
  ctx.lineWidth = active ? 2 : 1;
  ctx.stroke();

  ctx.fillStyle = zone.color;
  ctx.font = `900 ${Math.max(15, Math.min(22, zone.w * 0.17))}px Inter, system-ui, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(zone.label, zone.x + zone.w / 2, zone.y + zone.h * 0.42);

  ctx.fillStyle = "rgba(247,251,255,0.74)";
  ctx.font = `800 ${Math.max(11, Math.min(13, zone.w * 0.12))}px Inter, system-ui, sans-serif`;
  ctx.fillText(zone.hint, zone.x + zone.w / 2, zone.y + zone.h * 0.68);

  const progress = state.zoneProgress[zone.id];
  if (progress && progress.until > performance.now()) {
    const dotRadius = Math.max(4, Math.min(6, zone.w * 0.035));
    const dotGap = dotRadius * 2.7;
    const startX = zone.x + zone.w / 2 - dotGap;
    const dotY = zone.y + 14;
    ctx.fillStyle = "rgba(247,251,255,0.18)";
    ctx.strokeStyle = colorWithAlpha(progress.color, 0.7);
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.arc(startX + i * dotGap, dotY, dotRadius, 0, Math.PI * 2);
      if (i < progress.count) {
        ctx.fillStyle = progress.color;
        ctx.fill();
      } else {
        ctx.fillStyle = "rgba(247,251,255,0.18)";
        ctx.fill();
      }
      ctx.stroke();
    }
    ctx.fillStyle = progress.color;
    ctx.font = "900 10px Inter, system-ui, sans-serif";
    ctx.fillText(`${progress.label} highlight ${Math.min(progress.count, 3)}/3`, zone.x + zone.w / 2, zone.y - 10);
  }
  ctx.restore();
}

function drawBubbles() {
  const sorted = [...state.bubbles].sort((a, b) => (a === state.dragged ? 1 : 0) - (b === state.dragged ? 1 : 0));
  sorted.forEach((bubble) => {
    ctx.save();
    ctx.translate(bubble.x, bubble.y);
    ctx.rotate(bubble.rotation);
    ctx.shadowColor = "rgba(0,0,0,0.28)";
    ctx.shadowBlur = bubble === state.dragged ? 28 : 14;
    ctx.shadowOffsetY = bubble === state.dragged ? 9 : 5;

    const gradient = ctx.createRadialGradient(-bubble.radius * 0.25, -bubble.radius * 0.35, 3, 0, 0, bubble.radius);
    gradient.addColorStop(0, "rgba(255,255,255,0.95)");
    gradient.addColorStop(0.34, bubble.color);
    gradient.addColorStop(1, shadeColor(bubble.color, -26));
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(0, 0, bubble.radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.lineWidth = 2;
    ctx.strokeStyle = "rgba(255,255,255,0.52)";
    ctx.stroke();
    ctx.shadowBlur = 0;

    ctx.fillStyle = getReadableTextColor(bubble.color);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    fitText(ctx, bubble.text, bubble.radius * 1.52, 15, "900");
    ctx.fillText(bubble.text, 0, -2);

    ctx.globalAlpha = 0.72;
    fitText(ctx, bubble.label, bubble.radius * 1.28, 10, "800");
    ctx.fillText(bubble.label, 0, bubble.radius * 0.44);
    ctx.restore();
  });
}

function drawParticles() {
  ctx.save();
  state.particles.forEach((particle) => {
    ctx.globalAlpha = particle.alpha;
    ctx.fillStyle = particle.color;
    ctx.beginPath();
    ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.restore();
}

function drawShockwaves() {
  ctx.save();
  state.shockwaves.forEach((wave) => {
    ctx.globalAlpha = wave.alpha * 0.82;
    ctx.strokeStyle = wave.color;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(wave.x, wave.y, wave.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = wave.alpha * 0.28;
    ctx.lineWidth = 18;
    ctx.stroke();
  });
  ctx.restore();
}

function drawFeedbacks() {
  ctx.save();
  state.feedbacks.forEach((feedback) => {
    ctx.globalAlpha = feedback.alpha;
    ctx.translate(feedback.x, feedback.y);
    ctx.scale(feedback.scale, feedback.scale);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.shadowColor = colorWithAlpha(feedback.color, 0.85);
    ctx.shadowBlur = 18;
    ctx.fillStyle = feedback.color;
    ctx.font = `900 ${feedback.size}px Inter, system-ui, sans-serif`;
    ctx.fillText(feedback.text, 0, 0);
    if (feedback.subtext) {
      ctx.shadowBlur = 0;
      ctx.fillStyle = "#f7fbff";
      ctx.font = "900 12px Inter, system-ui, sans-serif";
      ctx.fillText(feedback.subtext, 0, feedback.size * 0.88);
    }
    ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
  });
  ctx.restore();
}

function drawOverlays(time) {
  drawComboHud(time);
  drawHighlightBanner();
  if (state.slowUntil > time) {
    drawChip("SLOW MODE", 22, state.height - 152, "#38d9c3");
  }
  if (state.boostUntil > time) {
    drawChip("TREND BOOST", 22, state.height - 186, "#ffd166");
  }
}

function drawComboHud(time) {
  if (state.mode !== "playing" || state.combo <= 0) return;
  const pulse = 1 + Math.sin(time * 0.012) * 0.04;
  ctx.save();
  ctx.translate(24, 116);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = "rgba(16,24,32,0.78)";
  ctx.strokeStyle = state.combo >= COMBO_HIGHLIGHT_STREAK ? "#ffd166" : "rgba(255,255,255,0.18)";
  roundedRect(0, 0, 178, 48, 8);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = state.combo >= COMBO_HIGHLIGHT_STREAK ? "#ffd166" : "#38d9c3";
  ctx.font = "900 18px Inter, system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(`COMBO ${state.combo}`, 14, 20);
  ctx.fillStyle = "#f7fbff";
  ctx.font = "900 11px Inter, system-ui, sans-serif";
  ctx.fillText(`Highlight ${state.combo % COMBO_HIGHLIGHT_STREAK || COMBO_HIGHLIGHT_STREAK}/${COMBO_HIGHLIGHT_STREAK} · x${state.multiplier.toFixed(2)}`, 14, 36);
  ctx.restore();
}

function drawHighlightBanner() {
  if (!state.highlightBanner) return;
  const banner = state.highlightBanner;
  const alpha = Math.min(1, banner.alpha * 1.6);
  const width = Math.min(520, state.width - 48);
  const height = 86;
  const x = (state.width - width) / 2;
  const y = Math.max(112, state.height * 0.24);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.shadowColor = colorWithAlpha(banner.color, 0.9);
  ctx.shadowBlur = 30;
  const gradient = ctx.createLinearGradient(x, y, x + width, y + height);
  gradient.addColorStop(0, colorWithAlpha(banner.color, 0.92));
  gradient.addColorStop(1, "rgba(255,209,102,0.92)");
  ctx.fillStyle = gradient;
  roundedRect(x, y, width, height, 8);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = "rgba(255,255,255,0.62)";
  ctx.stroke();
  ctx.fillStyle = getReadableTextColor(banner.color);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `900 ${Math.min(34, width * 0.07)}px Inter, system-ui, sans-serif`;
  ctx.fillText(banner.text, x + width / 2, y + 34);
  ctx.font = "900 15px Inter, system-ui, sans-serif";
  ctx.fillText(banner.subtext, x + width / 2, y + 62);
  ctx.restore();
}

function drawChip(text, x, y, color) {
  ctx.save();
  ctx.fillStyle = colorWithAlpha(color, 0.22);
  ctx.strokeStyle = color;
  roundedRect(x, y, 116, 26, 8);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#f7fbff";
  ctx.font = "900 11px Inter, system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, x + 58, y + 13);
  ctx.restore();
}

function burst(x, y, color, count) {
  for (let i = 0; i < count; i += 1) {
    const angle = state.random() * Math.PI * 2;
    const speed = randomBetween(70, 180);
    state.particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      size: randomBetween(2, 5),
      color,
      life: randomBetween(320, 620),
      maxLife: 620,
      alpha: 1,
    });
  }
}

function updateHud() {
  const room = ROOMS.find((item) => item.id === state.selectedRoom) || ROOMS[0];
  elements.scoreValue.textContent = formatNumber(state.score);
  elements.timeValue.textContent = Math.ceil(state.timeLeft).toString();
  elements.chaosValue.textContent = `${Math.round(state.chaos)}%`;
  elements.bestValue.textContent = formatNumber(state.bestScore);
  elements.comboValue.textContent = `Combo ${state.combo} · x${state.multiplier.toFixed(2)}`;
  elements.chaosBar.style.width = `${state.chaos}%`;
  elements.roomName.textContent = room.name;
  elements.pinCount.textContent = state.powers.pin;
  elements.slowCount.textContent = state.powers.slow;
  elements.shieldCount.textContent = state.powers.shield;
  elements.boostCount.textContent = state.powers.boost;
  elements.powerHint.textContent = state.mode === "playing" ? "Ready" : "Next run";
  elements.pauseButton.disabled = state.mode !== "playing";
}

function showToast(message) {
  elements.toast.textContent = message;
  elements.toast.classList.add("is-visible");
  clearTimeout(state.toastTimer);
  state.toastTimer = window.setTimeout(() => {
    elements.toast.classList.remove("is-visible");
  }, 1100);
}

function weightedPick(weights) {
  const entries = Object.entries(weights);
  const total = entries.reduce((sum, [, value]) => sum + value, 0);
  let needle = state.random() * total;
  for (const [key, value] of entries) {
    needle -= value;
    if (needle <= 0) return key;
  }
  return entries[0][0];
}

function pick(items) {
  return items[Math.floor(state.random() * items.length)];
}

function randomBetween(min, max) {
  return min + state.random() * (max - min);
}

function seededRandom(seed) {
  let t = seed >>> 0;
  return function random() {
    t += 0x6d2b79f5;
    let value = t;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function formatNumber(value) {
  return Math.round(value).toLocaleString("en-US");
}

function zoneName(id) {
  const zone = ZONES.find((item) => item.id === id);
  return zone ? zone.label : id;
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function insideRect(x, y, rect) {
  return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}

function roundedRect(x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function shadeColor(hex, percent) {
  const number = parseInt(hex.replace("#", ""), 16);
  const amount = Math.round(2.55 * percent);
  const red = clamp((number >> 16) + amount, 0, 255);
  const green = clamp(((number >> 8) & 0x00ff) + amount, 0, 255);
  const blue = clamp((number & 0x0000ff) + amount, 0, 255);
  return `#${(0x1000000 + red * 0x10000 + green * 0x100 + blue).toString(16).slice(1)}`;
}

function colorWithAlpha(hex, alpha) {
  const number = parseInt(hex.replace("#", ""), 16);
  const red = (number >> 16) & 255;
  const green = (number >> 8) & 255;
  const blue = number & 255;
  return `rgba(${red}, ${green}, ${blue}, ${alpha})`;
}

function getReadableTextColor(hex) {
  const number = parseInt(hex.replace("#", ""), 16);
  const red = (number >> 16) & 255;
  const green = (number >> 8) & 255;
  const blue = number & 255;
  const luminance = (0.299 * red + 0.587 * green + 0.114 * blue) / 255;
  return luminance > 0.62 ? "#101820" : "#ffffff";
}

function fitText(context, text, maxWidth, size, weight) {
  let fontSize = size;
  do {
    context.font = `${weight} ${fontSize}px Inter, system-ui, sans-serif`;
    if (context.measureText(text).width <= maxWidth) break;
    fontSize -= 1;
  } while (fontSize >= 8);
}
