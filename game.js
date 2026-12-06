"use strict";

/**
 * Horology Rheostat — Upgraded Pocket-Watch Simulation Puzzle
 * States: MENU | PLAYING | PAUSED | LEVEL_COMPLETE | GAME_OVER
 * Level 1: Mechanical Training (2 nodes, 2 conveyors, basic gears, no hazards)
 * Level 2: Advanced Mechanism (4 nodes, 4 conveyors, moving puzzle rings, slipping mainspring hazards)
 */

const CONFIG = {
  WIDTH: 960,
  HEIGHT: 560,
  MIN_RES: 0.2,
  MAX_RES: 1.4,
  RES_STEP: 0.15,
  COG_RADIUS: 18,
  WARNING_DIST: 58,
  STORAGE_KEY: "horology_rheostat_best_v1",
};

const GAME_STATES = {
  MENU: "MENU",
  PLAYING: "PLAYING",
  PAUSED: "PAUSED",
  LEVEL_COMPLETE: "LEVEL_COMPLETE",
  GAME_OVER: "GAME_OVER",
};

const LEVELS = [
  {
    id: 1,
    name: "Mechanical Training",
    timeLimit: 45,
    nodes: [
      { id: "R1", x: 135, y: 165, resistance: 0.7, baseSpeed: 135, trackIndex: 0 },
      { id: "R2", x: 135, y: 395, resistance: 0.5, baseSpeed: 135, trackIndex: 1 },
    ],
    tracks: [
      { x1: 235, y1: 165, x2: 865, y2: 395, spawnInterval: 2.8 },
      { x1: 235, y1: 395, x2: 865, y2: 165, spawnInterval: 3.1 },
    ],
    gears: [
      { x: 550, y: 280, radius: 60, teeth: 14, speedFactor: 1.0 },
      { x: 385, y: 155, radius: 38, teeth: 10, speedFactor: -1.4 },
      { x: 715, y: 405, radius: 42, teeth: 11, speedFactor: -1.2 },
    ],
    obstacles: [],
    hasSlippingCoils: false,
  },
  {
    id: 2,
    name: "Advanced Mechanism",
    timeLimit: 60,
    nodes: [
      { id: "R1", x: 120, y: 100, resistance: 0.6, baseSpeed: 150, trackIndex: 0 },
      { id: "R2", x: 120, y: 220, resistance: 0.8, baseSpeed: 150, trackIndex: 1 },
      { id: "R3", x: 120, y: 340, resistance: 0.5, baseSpeed: 150, trackIndex: 2 },
      { id: "R4", x: 120, y: 460, resistance: 0.9, baseSpeed: 150, trackIndex: 3 },
    ],
    tracks: [
      { x1: 220, y1: 100, x2: 870, y2: 420, spawnInterval: 2.6 },
      { x1: 220, y1: 220, x2: 870, y2: 220, spawnInterval: 2.8 },
      { x1: 220, y1: 340, x2: 870, y2: 340, spawnInterval: 3.0 },
      { x1: 220, y1: 460, x2: 870, y2: 140, spawnInterval: 2.7 },
    ],
    gears: [
      { x: 545, y: 280, radius: 68, teeth: 16, speedFactor: 1.1 },
      { x: 390, y: 175, radius: 40, teeth: 10, speedFactor: -1.5 },
      { x: 700, y: 385, radius: 44, teeth: 11, speedFactor: -1.3 },
      { x: 700, y: 175, radius: 36, teeth: 9, speedFactor: 1.6 },
    ],
    obstacles: [
      { x: 470, y: 140, baseY: 140, amp: 85, freq: 1.35, radius: 18 },
      { x: 640, y: 410, baseY: 410, amp: 85, freq: 1.65, radius: 18 },
    ],
    hasSlippingCoils: true,
  },
];

const hasDOM = typeof document !== "undefined";
const canvas = hasDOM ? document.getElementById("gameCanvas") : null;
const ctx = canvas ? canvas.getContext("2d") : null;

const ui = hasDOM
  ? {
      levelBadge: document.getElementById("levelBadge"),
      levelSubtitle: document.getElementById("levelSubtitle"),
      stabilityFill: document.getElementById("stabilityFill"),
      hudStability: document.getElementById("hudStability"),
      hudScore: document.getElementById("hudScore"),
      hudBest: document.getElementById("hudBest"),
      hudTimer: document.getElementById("hudTimer"),
      hudNode: document.getElementById("hudNode"),
      hudSpeed: document.getElementById("hudSpeed"),
      hudCombo: document.getElementById("hudCombo"),
      resDownBtn: document.getElementById("resDownBtn"),
      resUpBtn: document.getElementById("resUpBtn"),
      soundBtn: document.getElementById("soundBtn"),
      pauseBtn: document.getElementById("pauseBtn"),
      levelsBtn: document.getElementById("levelsBtn"),
      restartBtn: document.getElementById("restartBtn"),
      menuOverlay: document.getElementById("menuOverlay"),
      playBtn: document.getElementById("playBtn"),
      menuLevelsBtn: document.getElementById("menuLevelsBtn"),
      levelSelectOverlay: document.getElementById("levelSelectOverlay"),
      selectLvl1Btn: document.getElementById("selectLvl1Btn"),
      selectLvl2Btn: document.getElementById("selectLvl2Btn"),
      closeLevelsBtn: document.getElementById("closeLevelsBtn"),
      pauseOverlay: document.getElementById("pauseOverlay"),
      resumeBtn: document.getElementById("resumeBtn"),
      pauseRestartBtn: document.getElementById("pauseRestartBtn"),
      pauseMenuBtn: document.getElementById("pauseMenuBtn"),
      resultOverlay: document.getElementById("resultOverlay"),
      resultCard: document.getElementById("resultCard"),
      resultTitle: document.getElementById("resultTitle"),
      resultBody: document.getElementById("resultBody"),
      nextLevelBtn: document.getElementById("nextLevelBtn"),
      retryBtn: document.getElementById("retryBtn"),
      resultMenuBtn: document.getElementById("resultMenuBtn"),
    }
  : null;

const audio = {
  ctx: null,
  enabled: true,
  ensure() {
    if (!this.enabled || typeof window === "undefined") return null;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === "suspended") this.ctx.resume().catch(() => {});
    return this.ctx;
  },
  play(freq, dur, type = "sine", gainVal = 0.06) {
    const ac = this.ensure();
    if (!ac) return;
    const now = ac.currentTime;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    g.gain.setValueAtTime(gainVal, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(g);
    g.connect(ac.destination);
    osc.start(now);
    osc.stop(now + dur);
  },
  sfx(kind) {
    if (!this.enabled) return;
    if (kind === "dial") this.play(580, 0.05, "triangle", 0.05);
    else if (kind === "warn") this.play(740, 0.08, "sine", 0.04);
    else if (kind === "hit") this.play(150, 0.22, "sawtooth", 0.1);
    else if (kind === "win") {
      [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => this.play(f, 0.15, "triangle", 0.07), i * 80));
    }
  },
  toggle() {
    this.enabled = !this.enabled;
    if (hasDOM && ui.soundBtn) ui.soundBtn.textContent = this.enabled ? "Sound: ON" : "Sound: OFF";
  },
};

let bestScore = loadBestScore();
let state = null;
let lastTime = 0;

function loadBestScore() {
  try {
    if (typeof localStorage === "undefined") return 0;
    return Number(localStorage.getItem(CONFIG.STORAGE_KEY)) || 0;
  } catch {
    return 0;
  }
}

function saveBestScore(score) {
  if (score <= bestScore) return;
  bestScore = score;
  try {
    if (typeof localStorage !== "undefined") localStorage.setItem(CONFIG.STORAGE_KEY, String(bestScore));
  } catch {
    // Ignore storage errors
  }
}

function createLevelState(levelIndex, gameState = GAME_STATES.PLAYING) {
  const idx = Math.max(0, Math.min(LEVELS.length - 1, levelIndex));
  const spec = LEVELS[idx];
  return {
    gameState,
    levelIndex: idx,
    levelId: spec.id,
    levelName: spec.name,
    timeLeft: spec.timeLimit,
    score: 0,
    combo: 1,
    comboTimer: 0,
    stability: 100,
    hitCooldown: 0,
    warnCooldown: 0,
    elapsed: 0,
    selectedNodeIdx: 0,
    slipTimer: 5.5,
    nodes: spec.nodes.map((n) => ({ ...n })),
    tracks: spec.tracks.map((t) => ({ ...t, spawnTimer: 0.4 })),
    gears: spec.gears.map((g) => ({ ...g, angle: 0 })),
    obstacles: spec.obstacles.map((o) => ({ ...o })),
    cogs: [],
    warnings: [],
  };
}

function hideAllOverlays() {
  if (!hasDOM) return;
  ui.menuOverlay.classList.add("hidden");
  ui.levelSelectOverlay.classList.add("hidden");
  ui.pauseOverlay.classList.add("hidden");
  ui.resultOverlay.classList.add("hidden");
}

function startLevel(levelIndex) {
  state = createLevelState(levelIndex, GAME_STATES.PLAYING);
  hideAllOverlays();
  updateHUD();
}

function restartLevel() {
  startLevel(state ? state.levelIndex : 0);
}

function pauseGame() {
  if (!state || state.gameState !== GAME_STATES.PLAYING) return;
  state.gameState = GAME_STATES.PAUSED;
  if (hasDOM) ui.pauseOverlay.classList.remove("hidden");
  updateHUD();
}

function resumeGame() {
  if (!state || state.gameState !== GAME_STATES.PAUSED) return;
  state.gameState = GAME_STATES.PLAYING;
  if (hasDOM) ui.pauseOverlay.classList.add("hidden");
  updateHUD();
}

function togglePause() {
  if (!state) return;
  if (state.gameState === GAME_STATES.PLAYING) pauseGame();
  else if (state.gameState === GAME_STATES.PAUSED) resumeGame();
}

function showMainMenu() {
  if (!state) state = createLevelState(0, GAME_STATES.MENU);
  else state.gameState = GAME_STATES.MENU;
  hideAllOverlays();
  if (hasDOM) ui.menuOverlay.classList.remove("hidden");
  updateHUD();
}

function getConveyorSpeed(node) {
  return Math.round(node.baseSpeed * (1.6 - node.resistance));
}

function adjustResistance(delta) {
  if (!state || state.gameState !== GAME_STATES.PLAYING) return;
  const node = state.nodes[state.selectedNodeIdx];
  if (!node) return;
  node.resistance = Math.max(
    CONFIG.MIN_RES,
    Math.min(CONFIG.MAX_RES, Math.round((node.resistance + delta) * 100) / 100)
  );
  audio.sfx("dial");
  updateHUD();
}

function selectNode(idx) {
  if (!state || idx < 0 || idx >= state.nodes.length) return;
  state.selectedNodeIdx = idx;
  updateHUD();
}

function triggerEnd(won, reason) {
  if (!state) return;
  state.gameState = won ? GAME_STATES.LEVEL_COMPLETE : GAME_STATES.GAME_OVER;
  saveBestScore(state.score);
  if (won) audio.sfx("win");
  if (!hasDOM) return;
  ui.resultOverlay.classList.remove("hidden");
  ui.resultCard.classList.toggle("lose", !won);
  if (won) {
    const hasNext = state.levelIndex < LEVELS.length - 1;
    ui.resultTitle.textContent = hasNext ? `LEVEL ${state.levelId} CALIBRATED!` : "MASTER HOROLOGIST!";
    ui.resultBody.textContent = `${reason} Score: ${state.score} | Best: ${bestScore}`;
    ui.nextLevelBtn.classList.toggle("hidden", !hasNext);
  } else {
    ui.resultTitle.textContent = "SYSTEM FAILURE";
    ui.resultBody.textContent = `${reason} Final Score: ${state.score}`;
    ui.nextLevelBtn.classList.add("hidden");
  }
  updateHUD();
}

function update(dt) {
  if (!state || state.gameState !== GAME_STATES.PLAYING) return;
  const spec = LEVELS[state.levelIndex];
  state.elapsed += dt;
  state.timeLeft = Math.max(0, state.timeLeft - dt);
  if (state.hitCooldown > 0) state.hitCooldown = Math.max(0, state.hitCooldown - dt);
  if (state.warnCooldown > 0) state.warnCooldown = Math.max(0, state.warnCooldown - dt);

  state.comboTimer += dt;
  if (state.comboTimer >= 6) {
    state.comboTimer = 0;
    state.combo = Math.min(5, state.combo + 1);
  }
  state.score += Math.round(dt * 20 * state.combo);

  if (state.timeLeft <= 0) {
    state.score += Math.round(state.stability * 5);
    triggerEnd(true, "The pocket watch kept perfect time!");
    return;
  }

  if (spec.hasSlippingCoils) {
    state.slipTimer -= dt;
    if (state.slipTimer <= 0) {
      state.slipTimer = 6.0;
      const n = state.nodes[Math.floor(Math.random() * state.nodes.length)];
      n.resistance = Math.max(CONFIG.MIN_RES, Math.min(CONFIG.MAX_RES, n.resistance - 0.25));
    }
  }

  const avgFactor = state.nodes.reduce((acc, n) => acc + (1.6 - n.resistance), 0) / state.nodes.length;
  for (const g of state.gears) {
    g.angle += g.speedFactor * avgFactor * dt;
  }

  for (const o of state.obstacles) {
    o.y = o.baseY + Math.sin(state.elapsed * o.freq) * o.amp;
  }

  for (let tIdx = 0; tIdx < state.tracks.length; tIdx++) {
    const tr = state.tracks[tIdx];
    tr.spawnTimer -= dt;
    if (tr.spawnTimer <= 0) {
      tr.spawnTimer = tr.spawnInterval;
      state.cogs.push({
        trackIndex: tIdx,
        progress: 0,
        x: tr.x1,
        y: tr.y1,
        radius: CONFIG.COG_RADIUS,
        angle: 0,
      });
    }
  }

  for (let i = state.cogs.length - 1; i >= 0; i--) {
    const c = state.cogs[i];
    const tr = state.tracks[c.trackIndex];
    const node = state.nodes.find((n) => n.trackIndex === c.trackIndex);
    const speed = node ? getConveyorSpeed(node) : 100;
    const len = Math.hypot(tr.x2 - tr.x1, tr.y2 - tr.y1);
    c.progress += (speed * dt) / len;
    c.x = tr.x1 + (tr.x2 - tr.x1) * c.progress;
    c.y = tr.y1 + (tr.y2 - tr.y1) * c.progress;
    c.angle += (speed * dt) / c.radius;

    if (c.progress >= 1) {
      state.cogs.splice(i, 1);
      state.score += 40 * state.combo;
    }
  }

  // Collision & Warning Detection
  state.warnings = [];
  let collided = false;

  for (let i = 0; i < state.cogs.length; i++) {
    const a = state.cogs[i];
    for (let j = i + 1; j < state.cogs.length; j++) {
      const b = state.cogs[j];
      if (a.trackIndex === b.trackIndex) continue;
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (d < a.radius + b.radius - 3) {
        collided = true;
      } else if (d < CONFIG.WARNING_DIST) {
        state.warnings.push({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
      }
    }
    for (const o of state.obstacles) {
      const d = Math.hypot(a.x - o.x, a.y - o.y);
      if (d < a.radius + o.radius - 2) {
        collided = true;
      } else if (d < CONFIG.WARNING_DIST) {
        state.warnings.push({ x: (a.x + o.x) / 2, y: (a.y + o.y) / 2 });
      }
    }
  }

  if (state.warnings.length > 0 && state.warnCooldown <= 0) {
    state.warnCooldown = 0.65;
    audio.sfx("warn");
  }

  if (collided) {
    state.combo = 1;
    state.comboTimer = 0;
    state.stability = 0;
    audio.sfx("hit");
    triggerEnd(false, "Gear collision! The pocket-watch mechanism jammed.");
  }
}

function formatTime(sec) {
  const s = Math.max(0, Math.ceil(sec));
  const m = Math.floor(s / 60);
  return `${String(m).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

function updateHUD() {
  if (!hasDOM || !state) return;
  ui.levelBadge.textContent = `LVL ${state.levelId} / ${LEVELS.length}`;
  ui.levelSubtitle.textContent = state.levelName;
  ui.stabilityFill.style.width = `${state.stability}%`;
  ui.hudStability.textContent = `${state.stability}%`;
  ui.hudScore.textContent = `${state.score}`;
  ui.hudBest.textContent = `${Math.max(bestScore, state.score)}`;
  ui.hudTimer.textContent = formatTime(state.timeLeft);
  const node = state.nodes[state.selectedNodeIdx];
  ui.hudNode.textContent = node ? `${node.id}: ${node.resistance.toFixed(1)}Ω` : "--";
  ui.hudSpeed.textContent = node ? `${getConveyorSpeed(node)}` : "0";
  ui.hudCombo.textContent = `x${state.combo}`;
  ui.pauseBtn.textContent = state.gameState === GAME_STATES.PAUSED ? "Resume" : "Pause";
}

function drawGear(x, y, radius, teeth, angle, fill, stroke) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = fill;
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < teeth * 2; i++) {
    const r = i % 2 === 0 ? radius : radius - 7;
    const a = (i * Math.PI) / teeth;
    if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.3, 0, Math.PI * 2);
  ctx.fillStyle = "#0a1424";
  ctx.fill();
  ctx.restore();
}

function render() {
  if (!ctx || !state) return;
  ctx.clearRect(0, 0, CONFIG.WIDTH, CONFIG.HEIGHT);

  ctx.fillStyle = "#0a1424";
  ctx.fillRect(0, 0, CONFIG.WIDTH, CONFIG.HEIGHT);

  // Pocket-watch bezel & rotating clock hands
  ctx.strokeStyle = "rgba(230, 193, 90, 0.25)";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(545, 280, 260, 0, Math.PI * 2);
  ctx.stroke();

  ctx.save();
  ctx.translate(545, 280);
  ctx.strokeStyle = "rgba(230, 193, 90, 0.16)";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(Math.cos(state.elapsed * 0.25) * 140, Math.sin(state.elapsed * 0.25) * 140);
  ctx.stroke();
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(Math.cos(state.elapsed * 1.1) * 200, Math.sin(state.elapsed * 1.1) * 200);
  ctx.stroke();
  ctx.restore();

  for (const g of state.gears) {
    drawGear(g.x, g.y, g.radius, g.teeth, g.angle, "rgba(205, 127, 50, 0.22)", "#cd7f32");
  }

  for (const tr of state.tracks) {
    ctx.strokeStyle = "#1e293b";
    ctx.lineWidth = 14;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(tr.x1, tr.y1);
    ctx.lineTo(tr.x2, tr.y2);
    ctx.stroke();
    ctx.strokeStyle = "rgba(230, 193, 90, 0.22)";
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  state.nodes.forEach((n, idx) => {
    const selected = idx === state.selectedNodeIdx;
    ctx.beginPath();
    ctx.arc(n.x, n.y, 26, 0, Math.PI * 2);
    ctx.fillStyle = selected ? "#4b391a" : "#162235";
    ctx.fill();
    ctx.lineWidth = selected ? 3.5 : 2;
    ctx.strokeStyle = selected ? "#fbbf24" : "#cd7f32";
    ctx.stroke();
    ctx.fillStyle = "#fef3c7";
    ctx.font = "bold 11px Segoe UI, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(n.id, n.x, n.y - 3);
    ctx.fillStyle = "#fdba74";
    ctx.fillText(`${n.resistance.toFixed(1)}Ω`, n.x, n.y + 12);
    ctx.textAlign = "left";
  });

  for (const o of state.obstacles) {
    ctx.beginPath();
    ctx.arc(o.x, o.y, o.radius, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(239, 68, 68, 0.35)";
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = "#ef4444";
    ctx.stroke();
  }

  for (const c of state.cogs) {
    drawGear(c.x, c.y, c.radius, 8, c.angle, "#e6c15a", "#fef3c7");
  }

  // Collision warning rings
  for (const w of state.warnings) {
    ctx.beginPath();
    ctx.arc(w.x, w.y, 26 + Math.sin(state.elapsed * 18) * 4, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(251, 191, 36, 0.85)";
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }
}

function gameLoop(ts) {
  if (!lastTime) lastTime = ts;
  const dt = Math.min(0.05, (ts - lastTime) / 1000);
  lastTime = ts;
  update(dt);
  updateHUD();
  render();
  if (typeof requestAnimationFrame !== "undefined") requestAnimationFrame(gameLoop);
}

if (hasDOM) {
  canvas.addEventListener("click", (evt) => {
    if (!state) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((evt.clientX - rect.left) / rect.width) * CONFIG.WIDTH;
    const y = ((evt.clientY - rect.top) / rect.height) * CONFIG.HEIGHT;
    const idx = state.nodes.findIndex((n) => Math.hypot(n.x - x, n.y - y) <= 30);
    if (idx !== -1) selectNode(idx);
  });

  window.addEventListener("keydown", (e) => {
    const k = e.key.toLowerCase();
    if (k === "1") selectNode(0);
    if (k === "2") selectNode(1);
    if (k === "3") selectNode(2);
    if (k === "4") selectNode(3);
    if (k === "w" || e.key === "ArrowUp") adjustResistance(CONFIG.RES_STEP);
    if (k === "s" || e.key === "ArrowDown") adjustResistance(-CONFIG.RES_STEP);
    if (k === "p" || e.key === "Escape") togglePause();
  });

  ui.playBtn.addEventListener("click", () => startLevel(0));
  ui.menuLevelsBtn.addEventListener("click", () => {
    hideAllOverlays();
    ui.levelSelectOverlay.classList.remove("hidden");
  });
  ui.selectLvl1Btn.addEventListener("click", () => startLevel(0));
  ui.selectLvl2Btn.addEventListener("click", () => startLevel(1));
  ui.closeLevelsBtn.addEventListener("click", () => {
    ui.levelSelectOverlay.classList.add("hidden");
    if (state && state.gameState === GAME_STATES.MENU) ui.menuOverlay.classList.remove("hidden");
  });
  ui.levelsBtn.addEventListener("click", () => {
    if (state && state.gameState === GAME_STATES.PLAYING) state.gameState = GAME_STATES.PAUSED;
    hideAllOverlays();
    ui.levelSelectOverlay.classList.remove("hidden");
  });
  ui.resDownBtn.addEventListener("click", () => adjustResistance(-CONFIG.RES_STEP));
  ui.resUpBtn.addEventListener("click", () => adjustResistance(CONFIG.RES_STEP));
  ui.soundBtn.addEventListener("click", () => audio.toggle());
  ui.pauseBtn.addEventListener("click", togglePause);
  ui.resumeBtn.addEventListener("click", resumeGame);
  ui.pauseRestartBtn.addEventListener("click", restartLevel);
  ui.pauseMenuBtn.addEventListener("click", showMainMenu);
  ui.restartBtn.addEventListener("click", restartLevel);
  ui.retryBtn.addEventListener("click", restartLevel);
  ui.resultMenuBtn.addEventListener("click", showMainMenu);
  ui.nextLevelBtn.addEventListener("click", () => {
    if (state && state.levelIndex < LEVELS.length - 1) startLevel(state.levelIndex + 1);
  });

  state = createLevelState(0, GAME_STATES.MENU);
  updateHUD();
  requestAnimationFrame(gameLoop);
} else {
  startLevel(0);
}

const HorologyAPI = {
  CONFIG,
  GAME_STATES,
  LEVELS,
  startLevel,
  restartLevel,
  pauseGame,
  resumeGame,
  togglePause,
  showMainMenu,
  selectNode,
  adjustResistance,
  step: update,
  getState: () => state,
};

if (typeof window !== "undefined") window.HorologyRheostat = HorologyAPI;
if (typeof module !== "undefined" && module.exports) module.exports = HorologyAPI;
