(() => {
  "use strict";

  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");

  const hudStage = document.getElementById("hudStage");
  const hudTarget = document.getElementById("hudTarget");
  const hudMoves = document.getElementById("hudMoves");
  const hudEqualized = document.getElementById("hudEqualized");
  const hudTime = document.getElementById("hudTime");
  const startOverlay = document.getElementById("startOverlay");
  const endOverlay = document.getElementById("endOverlay");
  const endEyebrow = document.getElementById("endEyebrow");
  const endTitle = document.getElementById("endTitle");
  const endSummary = document.getElementById("endSummary");
  const startBtn = document.getElementById("startBtn");
  const retryBtn = document.getElementById("retryBtn");
  const nextBtn = document.getElementById("nextBtn");
  const resetBtn = document.getElementById("resetBtn");
  const muteBtn = document.getElementById("muteBtn");

  const W = canvas.width;
  const H = canvas.height;

  const GRAVITY = 1550;
  const MOVE_SPEED = 275;
  const JUMP_VEL = -620;
  const COYOTE_TIME = 0.09;
  const JUMP_BUFFER = 0.1;

  const ROTOR_ANGLES = [0, 30, 60, 90];
  const ROTOR_FLOWS = [2, 4, 6, 8];
  const VANE_RESISTANCES = [0, 2, 4];
  const VANE_LABELS = ["LOW", "MED", "HIGH"];

  // Separate per-stage constraint rules (Level 2 only)
  const STAGE_CONSTRAINTS = Object.freeze({
    1: {
      id: "highPressureVane",
      minResistanceIdx: 1,
      label: "VANE >= MED REQUIRED",
    },
  });

  const AUGER_WARNING_SEC = 1.2;
  const AUGER_ACTIVE_SEC = 2.4;
  const AUGER_RECOVERY_SEC = 1.4;
  const AUGER_CYCLE_SEC = AUGER_WARNING_SEC + AUGER_ACTIVE_SEC + AUGER_RECOVERY_SEC;

  const TOWER_XS = [180, 480, 780];
  const TOWER_WIDTH = 176;

  const STAGES = [
    {
      name: "Tutorial: Intake Gallery",
      augersActive: false,
      target: 12,
      moves: 8,
      spawn: { x: 85, y: 454 },
      platforms: [
        { x: 30, y: 494, w: 900, h: 46, kind: "floor" },
        // Left tower terraces
        { x: 75, y: 400, w: 210, h: 15, kind: "catwalk" },
        { x: 105, y: 306, w: 170, h: 15, kind: "catwalk" },
        // Center tower terraces
        { x: 365, y: 400, w: 230, h: 15, kind: "catwalk" },
        { x: 390, y: 306, w: 180, h: 15, kind: "catwalk" },
        { x: 415, y: 212, w: 130, h: 15, kind: "catwalk" },
        // Right tower terraces
        { x: 675, y: 400, w: 210, h: 15, kind: "catwalk" },
        { x: 685, y: 306, w: 170, h: 15, kind: "catwalk" },
        // Connecting catwalk bridges
        { x: 292, y: 353, w: 66, h: 12, kind: "bridge" },
        { x: 592, y: 353, w: 66, h: 12, kind: "bridge" },
      ],
      rotors: [
        { tower: 0, x: 145, y: 368, angleIdx: 0 },
        { tower: 0, x: 215, y: 274, angleIdx: 1 },
        { tower: 1, x: 445, y: 274, angleIdx: 2 },
        { tower: 1, x: 480, y: 180, angleIdx: 1 },
        { tower: 2, x: 745, y: 368, angleIdx: 3 },
        { tower: 2, x: 805, y: 274, angleIdx: 0 },
      ],
      augers: [
        { x: 330, y: 472, r: 21, patrol: 0 },
        { x: 630, y: 472, r: 21, patrol: 0 },
        { x: 480, y: 378, r: 18, patrol: 45 },
      ],
    },
    {
      name: "Central Dryer Stack",
      augersActive: true,
      augerTiming: { warning: 0.9, active: 2.7, recovery: 1.2 },
      target: 14,
      moves: 8,
      spawn: { x: 85, y: 454 },
      platforms: [
        { x: 30, y: 494, w: 900, h: 46, kind: "floor" },
        { x: 75, y: 400, w: 200, h: 15, kind: "catwalk" },
        { x: 95, y: 306, w: 170, h: 15, kind: "catwalk" },
        { x: 120, y: 212, w: 130, h: 15, kind: "catwalk" },
        { x: 375, y: 400, w: 210, h: 15, kind: "catwalk" },
        { x: 390, y: 306, w: 180, h: 15, kind: "catwalk" },
        { x: 415, y: 212, w: 130, h: 15, kind: "catwalk" },
        { x: 685, y: 400, w: 200, h: 15, kind: "catwalk" },
        { x: 695, y: 306, w: 170, h: 15, kind: "catwalk" },
        { x: 710, y: 212, w: 130, h: 15, kind: "catwalk" },
        { x: 286, y: 260, w: 78, h: 12, kind: "bridge" },
        { x: 596, y: 260, w: 78, h: 12, kind: "bridge" },
      ],
      rotors: [
        { tower: 0, x: 155, y: 368, angleIdx: 1 },
        { tower: 0, x: 185, y: 180, angleIdx: 2 },
        { tower: 1, x: 445, y: 274, angleIdx: 3 },
        { tower: 1, x: 485, y: 180, angleIdx: 3 },
        { tower: 2, x: 755, y: 368, angleIdx: 2 },
        { tower: 2, x: 775, y: 180, angleIdx: 2 },
      ],
      augers: [
        { x: 330, y: 472, r: 21, patrol: 50 },
        { x: 630, y: 472, r: 21, patrol: 50 },
        { x: 180, y: 284, r: 17, patrol: 35 },
        { x: 780, y: 284, r: 17, patrol: 35 },
      ],
    },
    {
      name: "High Baffle Gallery",
      augersActive: true,
      augerTiming: { warning: 0.8, active: 2.8, recovery: 1.1 },
      target: 16,
      moves: 8,
      spawn: { x: 480, y: 454 },
      platforms: [
        { x: 30, y: 494, w: 900, h: 46, kind: "floor" },
        { x: 75, y: 400, w: 205, h: 15, kind: "catwalk" },
        { x: 95, y: 306, w: 175, h: 15, kind: "catwalk" },
        { x: 115, y: 212, w: 140, h: 15, kind: "catwalk" },
        { x: 375, y: 400, w: 210, h: 15, kind: "catwalk" },
        { x: 390, y: 306, w: 180, h: 15, kind: "catwalk" },
        { x: 410, y: 212, w: 140, h: 15, kind: "catwalk" },
        { x: 680, y: 400, w: 205, h: 15, kind: "catwalk" },
        { x: 690, y: 306, w: 175, h: 15, kind: "catwalk" },
        { x: 705, y: 212, w: 140, h: 15, kind: "catwalk" },
        { x: 288, y: 353, w: 74, h: 12, kind: "bridge" },
        { x: 598, y: 353, w: 74, h: 12, kind: "bridge" },
      ],
      rotors: [
        { tower: 0, x: 135, y: 368, angleIdx: 0 },
        { tower: 0, x: 205, y: 274, angleIdx: 0 },
        { tower: 0, x: 185, y: 180, angleIdx: 2 },
        { tower: 1, x: 430, y: 368, angleIdx: 0 },
        { tower: 1, x: 515, y: 274, angleIdx: 1 },
        { tower: 1, x: 480, y: 180, angleIdx: 1 },
        { tower: 2, x: 745, y: 368, angleIdx: 3 },
        { tower: 2, x: 805, y: 274, angleIdx: 3 },
        { tower: 2, x: 775, y: 180, angleIdx: 2 },
      ],
      augers: [
        { x: 240, y: 472, r: 21, patrol: 45 },
        { x: 720, y: 472, r: 21, patrol: 45 },
        { x: 480, y: 284, r: 18, patrol: 50 },
        { x: 325, y: 331, r: 16, patrol: 0 },
        { x: 635, y: 331, r: 16, patrol: 0 },
      ],
    },
  ];

  // Audio synthesizer (Web Audio API, unlocked only after user input)
  let audioCtx = null;
  let audioUnlocked = false;
  let muted = false;

  function unlockAudio() {
    audioUnlocked = true;
    if (muted) return;
    try {
      if (!audioCtx) {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        if (!AudioContext) return;
        audioCtx = new AudioContext();
      }
      if (audioCtx.state === "suspended") {
        audioCtx.resume();
      }
    } catch (_) {
      // Ignore audio restrictions
    }
  }

  function playTone(freq, duration, type = "sine", gainVal = 0.08, slideTo = null, delay = 0) {
    if (muted || !audioUnlocked) return;
    try {
      if (!audioCtx) {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        if (!AudioContext) return;
        audioCtx = new AudioContext();
      }
      if (audioCtx.state === "suspended") {
        audioCtx.resume();
      }
      const now = audioCtx.currentTime + delay;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo !== null) {
        osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
      }
      gain.gain.setValueAtTime(gainVal, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + duration);
    } catch (_) {
      // Ignore audio restrictions
    }
  }

  function playCue(kind, detail = 0) {
    if (kind === "validAction") {
      playTone(300 + detail * 45, 0.075, "triangle", 0.06, 440 + detail * 55);
    } else if (kind === "refund") {
      playTone(587.33, 0.11, "triangle", 0.08, 880);
    } else if (kind === "warning") {
      playTone(230, 0.08, "sawtooth", 0.055, 185, 0);
      playTone(230, 0.08, "sawtooth", 0.055, 185, 0.1);
    } else if (kind === "hazardHit") {
      playTone(155, 0.18, "sawtooth", 0.085, 90);
    } else if (kind === "completion") {
      playTone(523.25, 0.12, "triangle", 0.08, null, 0);
      playTone(659.25, 0.12, "triangle", 0.08, null, 0.1);
      playTone(783.99, 0.2, "triangle", 0.09, null, 0.2);
    } else if (kind === "failure") {
      playTone(220, 0.22, "sawtooth", 0.075, 130);
    }
  }

  // Input state
  const keys = {
    left: false,
    right: false,
    jumpHeld: false,
  };

  // Game state
  let mode = "title"; // "title" | "playing" | "won" | "lost"
  let stageIdx = 0;
  let movesLeft = 0;
  let movesUsed = 0;
  let refundsEarned = 0;
  let platforms = [];
  let rotors = [];
  let augers = [];
  let towers = [];
  let popups = [];
  let dustMotes = [];
  let windParticles = [];
  let time = 0;
  let elapsedTime = 0;
  let lastTimestamp = 0;
  let hitFlash = 0;
  let resultCount = 0;
  let firstInteractionDone = false;
  let prefersReducedMotion =
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const telemetry = {
    fastest: 0,
    slowest: 0,
    spread: 0,
    allSpinning: true,
  };
  const augerCycle = {
    timer: 0,
    phase: "idle",
  };

  const player = {
    x: 85,
    y: 510,
    w: 24,
    h: 36,
    vx: 0,
    vy: 0,
    facing: 1,
    grounded: false,
    coyoteTimer: 0,
    jumpBufferTimer: 0,
    invulnTimer: 0,
    lastSafeX: 85,
    lastSafeY: 510,
    walkCycle: 0,
    reachTimer: 0,
  };

  function initAmbientParticles() {
    dustMotes = Array.from({ length: 42 }, () => ({
      x: Math.random() * W,
      y: Math.random() * H,
      r: 1 + Math.random() * 2,
      vx: -8 + Math.random() * 16,
      vy: 6 + Math.random() * 14,
      alpha: 0.15 + Math.random() * 0.35,
    }));

    windParticles = Array.from({ length: 30 }, () => ({
      tower: Math.floor(Math.random() * 3),
      y: 110 + Math.random() * 420,
      offsetX: -48 + Math.random() * 96,
      len: 10 + Math.random() * 18,
    }));
  }

  function loadStage(index) {
    stageIdx = index;
    const def = STAGES[stageIdx];
    movesLeft = def.moves;
    movesUsed = 0;
    refundsEarned = 0;
    hitFlash = 0;
    elapsedTime = 0;
    resultCount = 0;
    firstInteractionDone = index !== 0;
    augerCycle.timer = 0;
    augerCycle.phase = def.augersActive ? "warning" : "idle";
    popups = [];

    platforms = def.platforms.map((p) => ({ ...p }));
    rotors = def.rotors.map((r, i) => ({
      id: i,
      tower: r.tower,
      x: r.x,
      y: r.y,
      position: { x: r.x, y: r.y },
      shape: { kind: "circle", radius: 24 },
      angleIdx: r.angleIdx,
      state: "idle",
      resetValue: { angleIdx: r.angleIdx, state: "idle" },
      spin: i * 0.8,
      pulse: 0,
      invalidTimer: 0,
    }));
    augers = def.augers.map((a, i) => ({
      baseX: a.x,
      x: a.x,
      y: a.y,
      position: { x: a.x, y: a.y },
      shape: { kind: "circle", radius: a.r },
      r: a.r,
      patrol: a.patrol,
      phase: i * 1.1,
      state: def.augersActive ? "warning" : "idle",
      resetValue: { x: a.x, y: a.y, phase: i * 1.1, state: def.augersActive ? "warning" : "idle" },
      spin: 0,
    }));

    towers = TOWER_XS.map((cx, idx) => ({
      id: idx,
      cx,
      position: { x: cx - 82, y: 12 },
      shape: { kind: "rect", width: 164, height: 76 },
      wind: 0,
      displayWind: 0,
      anemometerAngle: 0,
      resistanceIdx: 0,
      vaneAnim: 0,
      refundClaimed: false,
      flashTimer: 0,
      invalidTimer: 0,
      state: "idle",
      resetValue: { wind: 0, resistanceIdx: 0, refundClaimed: false, state: "idle" },
    }));

    player.x = def.spawn.x;
    player.y = def.spawn.y;
    player.vx = 0;
    player.vy = 0;
    player.facing = 1;
    player.grounded = false;
    player.coyoteTimer = 0;
    player.jumpBufferTimer = 0;
    player.invulnTimer = 0;
    player.lastSafeX = def.spawn.x;
    player.lastSafeY = def.spawn.y;
    player.walkCycle = 0;
    player.reachTimer = 0;

    recomputeTowerWinds(false);
    updateTelemetry();
    updateHud();
  }

  function towerMeetsConstraint(tower) {
    const constraint = STAGE_CONSTRAINTS[stageIdx];
    if (!constraint) return true;
    return tower.resistanceIdx >= constraint.minResistanceIdx;
  }

  function isTowerCompleted(tower) {
    const target = STAGES[stageIdx].target;
    return tower.wind === target && tower.wind > 0 && towerMeetsConstraint(tower);
  }

  function recomputeTowerWinds(triggerFeedback = true) {
    const target = STAGES[stageIdx].target;
    for (const t of towers) {
      const prevCompleted = t.state === "completed";
      let sum = 0;
      for (const r of rotors) {
        if (r.tower === t.id) {
          sum += ROTOR_FLOWS[r.angleIdx];
        }
      }
      t.wind = Math.max(0, sum - VANE_RESISTANCES[t.resistanceIdx]);
      const completed = isTowerCompleted(t);
      t.state = completed ? "completed" : "idle";
      if (!triggerFeedback) {
        t.displayWind = t.wind;
        t.resetValue.wind = t.wind;
        t.resetValue.state = t.state;
      }

      if (triggerFeedback && t.wind === target && !towerMeetsConstraint(t)) {
        t.invalidTimer = 0.55;
        playCue("warning");
        addPopup(t.cx, 110, STAGE_CONSTRAINTS[stageIdx].label, "#df5b3c");
      } else if (triggerFeedback && completed && !prevCompleted) {
        t.flashTimer = 0.8;
        if (!t.refundClaimed) {
          t.refundClaimed = true;
          movesLeft += 1;
          refundsEarned += 1;
          addPopup(t.cx, 110, "+1 MOVE REFUND!", "#57c4b6");
          playCue("refund");
        } else {
          addPopup(t.cx, 110, "TARGET MATCHED", "#f4c86a");
          playCue("validAction", 3);
        }
      }
    }
    for (const r of rotors) {
      const t = towers[r.tower];
      if (t && t.state === "completed") {
        r.state = "completed";
      } else if (r.state !== "selected") {
        r.state = "idle";
      }
      if (!triggerFeedback) {
        r.resetValue.state = r.state;
      }
    }
    updateTelemetry();
    updateHud();
  }

  function addPopup(x, y, text, color) {
    popups.push({ x, y, text, color, life: 1.25, maxLife: 1.25 });
  }

  function formatElapsed(sec) {
    const mins = Math.floor(sec / 60);
    const rem = sec - mins * 60;
    const secs = Math.floor(rem);
    const tenths = Math.floor((rem - secs) * 10);
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}.${tenths}`;
  }

  function updateHud() {
    const target = STAGES[stageIdx].target;
    const matchedCount = towers.filter((t) => isTowerCompleted(t)).length;

    hudStage.textContent = `${stageIdx + 1} / ${STAGES.length}`;
    hudTarget.textContent = `${target} kts`;
    hudMoves.textContent = String(movesLeft).padStart(2, "0");
    hudMoves.classList.toggle("low-moves", movesLeft <= 2);

    hudEqualized.textContent = `${matchedCount} / 3`;
    hudEqualized.classList.toggle("matched", matchedCount === 3);

    hudTime.textContent = formatElapsed(elapsedTime);
    hudTime.classList.toggle("frozen", mode === "won" || mode === "lost");
  }

  function startShift(index = 0) {
    clearHeldInputs();
    pointer.active = false;
    canvas.style.cursor = "default";
    loadStage(index);
    mode = "playing";
    startOverlay.classList.add("hidden");
    endOverlay.classList.add("hidden");
    playTone(330, 0.12, "triangle", 0.08, 440);
  }

  function showEndOverlay(won, reason = "") {
    if (mode !== "playing") return;
    resultCount += 1;
    mode = won ? "won" : "lost";
    updateHud();
    endOverlay.classList.remove("hidden");

    if (won) {
      const hasNext = stageIdx < STAGES.length - 1;
      endEyebrow.textContent = hasNext ? "ELEVATOR BALANCED" : "SECTOR G0535 COMPLETE";
      endTitle.textContent = hasNext ? `${STAGES[stageIdx].name} Cleared` : "All Granary Towers Equalized!";
      const winReason =
        reason ||
        `All 3 towers equalized at ${STAGES[stageIdx].target} kts with all rotors spinning (${formatElapsed(elapsedTime)}).`;
      endSummary.textContent =
        `${winReason} Completed in ${movesUsed} adjustment${movesUsed === 1 ? "" : "s"} ` +
        `(${refundsEarned} exact-match refund${refundsEarned === 1 ? "" : "s"}, ${movesLeft} move${movesLeft === 1 ? "" : "s"} left).`;
      nextBtn.classList.toggle("hidden", !hasNext);
      retryBtn.textContent = hasNext ? "Replay Elevator" : "Play Again";
      playCue("completion");
    } else {
      endEyebrow.textContent = "MOVE BUDGET EXHAUSTED";
      endTitle.textContent = "Draft Imbalance";
      const lossReason =
        reason ||
        `Move budget exhausted (0 moves left) before all 3 towers reached ${STAGES[stageIdx].target} kts.`;
      endSummary.textContent =
        `${lossReason} Plan your rotor angles for exact-match refunds and steer clear of clogged auger hoppers.`;
      nextBtn.classList.add("hidden");
      retryBtn.textContent = "Retry Elevator";
      playCue("failure");
    }
  }

  function checkEndConditions() {
    if (mode !== "playing") return;
    const target = STAGES[stageIdx].target;
    const allEqualized =
      towers.every((t) => isTowerCompleted(t) && t.state === "completed") &&
      telemetry.allSpinning &&
      telemetry.spread === 0 &&
      movesLeft >= 0;

    if (allEqualized) {
      showEndOverlay(true);
      return;
    }

    if (movesLeft <= 0) {
      const constraint = STAGE_CONSTRAINTS[stageIdx];
      const allAtTargetWind = towers.every((t) => t.wind === target);
      const matchedCount = towers.filter((t) => isTowerCompleted(t)).length;
      let reason = `Move budget exhausted (0 moves left) before any tower reached ${target} kts.`;
      if (allAtTargetWind && constraint) {
        reason = `Move budget exhausted: all towers reached ${target} kts without meeting ${constraint.label}.`;
      } else if (matchedCount > 0) {
        reason = `Move budget exhausted (0 moves left): only ${matchedCount}/3 towers equalized to ${target} kts (spread ${telemetry.spread} kts).`;
      }
      showEndOverlay(false, reason);
    }
  }

  function circleIntersectsRect(cx, cy, cr, rx, ry, rw, rh) {
    const closestX = Math.max(rx, Math.min(cx, rx + rw));
    const closestY = Math.max(ry, Math.min(cy, ry + rh));
    const dx = cx - closestX;
    const dy = cy - closestY;
    return dx * dx + dy * dy <= cr * cr;
  }

  function getNearestRotor() {
    const px = player.x + player.w / 2;
    const py = player.y + player.h / 2;
    let best = null;
    let bestDist = Infinity;
    for (const r of rotors) {
      if (!circleIntersectsRect(r.x, r.y, r.shape.radius + 14, player.x, player.y, player.w, player.h)) {
        continue;
      }
      const dist = Math.hypot(px - r.x, py - r.y);
      if (dist < bestDist) {
        bestDist = dist;
        best = r;
      }
    }
    return best;
  }

  function performAction(action, targetId) {
    if (mode !== "playing" || movesLeft <= 0) return false;

    if (action === "angleRotor") {
      const rotor = rotors.find((r) => r.id === targetId);
      if (!rotor) return false;
      rotor.angleIdx = (rotor.angleIdx + 1) % ROTOR_ANGLES.length;
      rotor.pulse = 1;
      firstInteractionDone = true;
      player.reachTimer = 0.22;
      movesLeft -= 1;
      movesUsed += 1;
      playCue("validAction", rotor.angleIdx);
      addPopup(rotor.x, rotor.y - 28, `${ROTOR_ANGLES[rotor.angleIdx]}° (+${ROTOR_FLOWS[rotor.angleIdx]} kts)`, "#f5efe6");
    } else if (action === "adjustVane") {
      const tower = towers[targetId];
      if (!tower) return false;
      const nextIdx = (tower.resistanceIdx + 1) % VANE_RESISTANCES.length;
      const rotorSum = rotors
        .filter((r) => r.tower === tower.id)
        .reduce((acc, r) => acc + ROTOR_FLOWS[r.angleIdx], 0);
      const nextWind = rotorSum - VANE_RESISTANCES[nextIdx];
      if (nextWind <= 0) {
        tower.invalidTimer = 0.45;
        addPopup(tower.cx, 98, "KEEP SPINNING (>0 kts)", "#df5b3c");
        playCue("warning");
        return false;
      }
      tower.resistanceIdx = nextIdx;
      tower.flashTimer = 0.45;
      firstInteractionDone = true;
      movesLeft -= 1;
      movesUsed += 1;
      const drag = VANE_RESISTANCES[tower.resistanceIdx];
      playCue("validAction", tower.resistanceIdx + 1);
      addPopup(tower.cx, 98, `VANE ${VANE_LABELS[tower.resistanceIdx]} (-${drag} kts)`, "#f4c86a");
    } else {
      return false;
    }

    recomputeTowerWinds(true);
    checkEndConditions();
    return true;
  }

  function tryAngleRotor() {
    const rotor = getNearestRotor();
    if (!rotor) return;
    performAction("angleRotor", rotor.id);
  }

  function handleAugerCollision() {
    if (!STAGES[stageIdx].augersActive || augerCycle.phase !== "active") return;
    if (player.invulnTimer > 0 || mode !== "playing") return;
    const px = player.x + player.w / 2;
    const py = player.y + player.h / 2;

    for (const a of augers) {
      if (circleIntersectsRect(a.x, a.y, a.shape.radius - 2, player.x, player.y, player.w, player.h)) {
        player.invulnTimer = 1.1;
        hitFlash = 0.35;
        movesLeft = Math.max(0, movesLeft - 1);
        player.x = player.lastSafeX;
        player.y = player.lastSafeY;
        player.vx = 0;
        player.vy = -120;
        addPopup(px, py - 24, "CLOGGED AUGER! -1 MOVE", "#df5b3c");
        playCue("hazardHit");
        updateHud();

        if (movesLeft <= 0) {
          showEndOverlay(false);
        }
        break;
      }
    }
  }

  function updatePhysics(dt) {
    // Horizontal movement
    let moveDir = 0;
    if (keys.left) moveDir -= 1;
    if (keys.right) moveDir += 1;

    if (moveDir !== 0) {
      player.facing = moveDir;
      player.vx = moveDir * MOVE_SPEED;
      if (player.grounded) {
        player.walkCycle += dt * 12;
      }
    } else {
      player.vx *= Math.pow(0.0005, dt);
      if (Math.abs(player.vx) < 4) player.vx = 0;
    }

    // Timers
    if (player.grounded) {
      player.coyoteTimer = COYOTE_TIME;
    } else {
      player.coyoteTimer = Math.max(0, player.coyoteTimer - dt);
    }
    if (player.jumpBufferTimer > 0) {
      player.jumpBufferTimer = Math.max(0, player.jumpBufferTimer - dt);
    }
    if (player.invulnTimer > 0) {
      player.invulnTimer = Math.max(0, player.invulnTimer - dt);
    }
    if (player.reachTimer > 0) {
      player.reachTimer = Math.max(0, player.reachTimer - dt);
    }

    // Jump execution
    if (player.jumpBufferTimer > 0 && player.coyoteTimer > 0) {
      player.vy = JUMP_VEL;
      player.grounded = false;
      player.coyoteTimer = 0;
      player.jumpBufferTimer = 0;
      playTone(210, 0.09, "sine", 0.06, 360);
    }

    // Variable jump height cut
    if (!keys.jumpHeld && player.vy < -180) {
      player.vy += GRAVITY * 1.4 * dt;
    }

    player.vy = Math.min(900, player.vy + GRAVITY * dt);

    // Move X + wall bounds
    player.x += player.vx * dt;
    if (player.x < 34) {
      player.x = 34;
      player.vx = 0;
    }
    if (player.x + player.w > W - 34) {
      player.x = W - 34 - player.w;
      player.vx = 0;
    }

    // Move Y + platform collisions (one-way catwalks, solid floor)
    const prevBottom = player.y + player.h;
    player.y += player.vy * dt;
    player.grounded = false;

    for (const p of platforms) {
      const withinX = player.x + player.w > p.x + 3 && player.x < p.x + p.w - 3;
      if (!withinX) continue;

      if (player.vy >= 0 && prevBottom <= p.y + 8 && player.y + player.h >= p.y) {
        player.y = p.y - player.h;
        player.vy = 0;
        player.grounded = true;

        // Record safe respawn spot away from augers
        const nearAuger = augers.some(
          (a) => Math.hypot(player.x + player.w / 2 - a.x, player.y + player.h / 2 - a.y) < a.r + 36
        );
        if (!nearAuger) {
          player.lastSafeX = player.x;
          player.lastSafeY = player.y;
        }
      }
    }

    // Auger hazard cycle: visible warning -> active interval -> recovery window
    if (STAGES[stageIdx].augersActive) {
      const timing = STAGES[stageIdx].augerTiming || {
        warning: AUGER_WARNING_SEC,
        active: AUGER_ACTIVE_SEC,
        recovery: AUGER_RECOVERY_SEC,
      };
      const cycleSec = timing.warning + timing.active + timing.recovery;
      const prevPhase = augerCycle.phase;
      augerCycle.timer = (augerCycle.timer + dt) % cycleSec;
      augerCycle.phase =
        augerCycle.timer < timing.warning
          ? "warning"
          : augerCycle.timer < timing.warning + timing.active
            ? "active"
            : "recovery";
      if (augerCycle.phase === "warning" && prevPhase !== "warning") {
        playCue("warning");
      }

      for (const a of augers) {
        a.state = augerCycle.phase;
        if (augerCycle.phase === "warning") {
          a.spin += dt * 1.6;
        } else if (augerCycle.phase === "active") {
          a.spin += dt * 11;
          if (a.patrol > 0) {
            a.x = a.baseX + Math.sin(elapsedTime * 1.7 + a.phase) * a.patrol;
          }
        } else {
          a.spin += dt * 0.8;
        }
      }
      handleAugerCollision();
    }
  }

  function updateTelemetry() {
    if (towers.length === 0) return;
    let fastest = -Infinity;
    let slowest = Infinity;
    let allSpinning = true;

    for (const t of towers) {
      if (t.wind > fastest) fastest = t.wind;
      if (t.wind < slowest) slowest = t.wind;
      if (t.wind <= 0) allSpinning = false;
    }

    telemetry.fastest = fastest;
    telemetry.slowest = slowest;
    telemetry.spread = fastest - slowest;
    telemetry.allSpinning = allSpinning;
  }

  function updateAmbient(dt) {
    time += dt;
    if (hitFlash > 0) hitFlash = Math.max(0, hitFlash - dt);

    updateTelemetry();

    const motionScale = prefersReducedMotion ? 0.15 : 1;
    for (const t of towers) {
      t.displayWind += (t.wind - t.displayWind) * Math.min(1, dt * (prefersReducedMotion ? 25 : 8));
      t.vaneAnim += (t.resistanceIdx - t.vaneAnim) * Math.min(1, dt * (prefersReducedMotion ? 25 : 10));
      // Keep all towers visibly spinning (tied to silo-chute wind speed)
      t.anemometerAngle += dt * Math.max(0.4, (0.8 + t.displayWind * 0.45) * motionScale);
      if (t.flashTimer > 0) t.flashTimer = Math.max(0, t.flashTimer - dt);
      if (t.invalidTimer > 0) t.invalidTimer = Math.max(0, t.invalidTimer - dt);
    }

    for (const r of rotors) {
      const flow = ROTOR_FLOWS[r.angleIdx];
      r.spin += dt * (1.2 + flow * 0.55) * motionScale;
      if (r.pulse > 0) r.pulse = Math.max(0, r.pulse - dt * 3);
      if (r.invalidTimer > 0) r.invalidTimer = Math.max(0, r.invalidTimer - dt);
    }

    if (!prefersReducedMotion) {
      for (const d of dustMotes) {
        d.x += d.vx * dt;
        d.y += d.vy * dt;
        if (d.y > H) {
          d.y = -4;
          d.x = Math.random() * W;
        }
        if (d.x < 0) d.x = W;
        if (d.x > W) d.x = 0;
      }

      for (const wp of windParticles) {
        const t = towers[wp.tower];
        const speed = 40 + (t ? t.displayWind * 14 : 60);
        wp.y -= speed * dt;
        if (wp.y < 100) {
          wp.y = 485;
          wp.offsetX = -52 + Math.random() * 104;
        }
      }
    }

    for (let i = popups.length - 1; i >= 0; i--) {
      const p = popups[i];
      p.y -= 28 * dt;
      p.life -= dt;
      if (p.life <= 0) popups.splice(i, 1);
    }
  }

  function drawBackground() {
    // Low-contrast muted backdrop so foreground platforms, rotors & player pop
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, "#120f0c");
    grad.addColorStop(0.55, "#191410");
    grad.addColorStop(1, "#100d0a");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Distant background grain elevator silhouettes & roof trusses
    ctx.fillStyle = "#16120e";
    for (let x = 20; x < W; x += 145) {
      ctx.fillRect(x, 60, 86, 434);
    }

    // Overhead steel roof trusses
    ctx.strokeStyle = "#221c16";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 92);
    ctx.lineTo(W, 92);
    for (let x = 0; x < W; x += 60) {
      ctx.moveTo(x, 68);
      ctx.lineTo(x + 30, 92);
      ctx.lineTo(x + 60, 68);
    }
    ctx.stroke();

    // Clerestory warm sunbeams (soft, low contrast)
    ctx.save();
    for (let i = 0; i < 3; i++) {
      const sx = TOWER_XS[i];
      const beam = ctx.createLinearGradient(sx, 0, sx + 70, H);
      beam.addColorStop(0, "rgba(244, 200, 106, 0.055)");
      beam.addColorStop(1, "rgba(244, 200, 106, 0)");
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(sx - 55, 0);
      ctx.lineTo(sx + 55, 0);
      ctx.lineTo(sx + 135, H);
      ctx.lineTo(sx - 15, H);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Silo towers & corrugated walls (muted background)
    const target = STAGES[stageIdx].target;
    for (const t of towers) {
      const left = t.cx - TOWER_WIDTH / 2;
      const matched = t.wind === target;

      ctx.fillStyle = "#1c1713";
      ctx.fillRect(left, 94, TOWER_WIDTH, 400);

      // Subtle corrugation ribs
      ctx.strokeStyle = "rgba(255, 255, 255, 0.025)";
      ctx.lineWidth = 1;
      for (let x = left + 14; x < left + TOWER_WIDTH; x += 16) {
        ctx.beginPath();
        ctx.moveTo(x, 98);
        ctx.lineTo(x, 492);
        ctx.stroke();
      }

      // Silo border
      ctx.strokeStyle = matched ? "rgba(87, 196, 182, 0.45)" : "#2b241d";
      ctx.lineWidth = matched ? 2 : 1.5;
      ctx.strokeRect(left, 94, TOWER_WIDTH, 400);
    }

    // Muted chute ducts connecting each rotor to its tower gauge
    ctx.strokeStyle = "#29221b";
    ctx.lineWidth = 8;
    for (const r of rotors) {
      const t = towers[r.tower];
      if (!t) continue;
      ctx.beginPath();
      ctx.moveTo(r.x, r.y);
      ctx.lineTo(r.x, 94);
      ctx.stroke();
    }

    // Updraft wind streaks inside each silo
    ctx.save();
    for (const wp of windParticles) {
      const t = towers[wp.tower];
      if (!t) continue;
      const matched = t.wind === target;
      ctx.strokeStyle = matched ? "rgba(87, 196, 182, 0.22)" : "rgba(244, 200, 106, 0.12)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(t.cx + wp.offsetX, wp.y);
      ctx.lineTo(t.cx + wp.offsetX, wp.y - wp.len);
      ctx.stroke();
    }
    ctx.restore();

    // Floating grain dust motes
    for (const d of dustMotes) {
      ctx.fillStyle = `rgba(244, 200, 106, ${d.alpha * 0.7})`;
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawTowerGauges(nearestRotor) {
    const target = STAGES[stageIdx].target;
    for (const t of towers) {
      const cx = t.cx;
      const cy = 50;
      const matched = isTowerCompleted(t);
      const isSelected = !matched && mode === "playing" && nearestRotor && nearestRotor.tower === t.id;
      t.state = matched ? "completed" : isSelected ? "selected" : "idle";

      // Gauge housing with distinct idle / selected / completed / invalid styling
      const shakeX = !prefersReducedMotion && t.invalidTimer > 0 ? Math.sin(t.invalidTimer * 48) * 3.5 : 0;
      const gx = t.position.x + shakeX;
      const gy = t.position.y;
      ctx.fillStyle = t.state === "completed" ? "#15221f" : t.state === "selected" ? "#261f16" : "#1d1813";
      ctx.strokeStyle =
        t.invalidTimer > 0 ? "#df5b3c" : t.state === "completed" ? "#57c4b6" : t.state === "selected" ? "#f4c86a" : "#4b4034";
      ctx.lineWidth = t.state === "idle" && t.invalidTimer <= 0 ? 2 : 3;
      ctx.beginPath();
      ctx.roundRect(gx, gy, t.shape.width, t.shape.height, 8);
      ctx.fill();
      ctx.stroke();

      // Clear success outline on equalized tower
      if (t.state === "completed") {
        ctx.strokeStyle = "rgba(166, 236, 227, 0.7)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(gx - 3, gy - 3, t.shape.width + 6, t.shape.height + 6, 10);
        ctx.stroke();
      } else if (t.invalidTimer > 0) {
        // Distinct invalid-action cue
        ctx.strokeStyle = "rgba(223, 91, 60, 0.85)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(gx - 3, gy - 3, t.shape.width + 6, t.shape.height + 6, 10);
        ctx.stroke();
      }

      // Animated vane-resistance baffle indicator bar on bottom of gauge
      const vaneRatio = t.vaneAnim / 2;
      ctx.fillStyle = "#2b241d";
      ctx.fillRect(gx + 10, gy + t.shape.height - 8, 52, 4);
      ctx.fillStyle = t.vaneAnim > 0.1 ? "#f4c86a" : "#57c4b6";
      ctx.fillRect(gx + 10, gy + t.shape.height - 8, 12 + vaneRatio * 40, 4);

      if (t.flashTimer > 0) {
        ctx.fillStyle = `rgba(87, 196, 182, ${t.flashTimer * 0.25})`;
        ctx.beginPath();
        ctx.roundRect(t.position.x, t.position.y, t.shape.width, t.shape.height, 8);
        ctx.fill();
      }

      // Spinning top cup anemometer icon on left of gauge
      const ax = cx - 48;
      const ay = cy;
      ctx.save();
      ctx.translate(ax, ay);
      ctx.rotate(t.anemometerAngle);
      ctx.strokeStyle = "#b8aa96";
      ctx.lineWidth = 2;
      for (let i = 0; i < 3; i++) {
        const a = (i * Math.PI * 2) / 3;
        const tipX = Math.cos(a) * 16;
        const tipY = Math.sin(a) * 16;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(tipX, tipY);
        ctx.stroke();
        ctx.fillStyle = matched ? "#57c4b6" : "#e6a946";
        ctx.beginPath();
        ctx.arc(tipX, tipY, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = "#f5efe6";
      ctx.beginPath();
      ctx.arc(0, 0, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Tower label + wind readout + vane resistance binding
      ctx.fillStyle = "#b8aa96";
      ctx.font = "700 10px Segoe UI, sans-serif";
      ctx.textAlign = "left";
      ctx.fillText(`TOWER ${t.id + 1} [${t.id + 1}]`, cx - 18, 28);

      ctx.fillStyle = matched ? "#57c4b6" : t.wind > target ? "#df5b3c" : "#f4c86a";
      ctx.font = "800 22px Segoe UI, sans-serif";
      ctx.fillText(`${t.wind} kts`, cx - 18, 53);

      const drag = VANE_RESISTANCES[t.resistanceIdx];
      ctx.fillStyle = matched ? "#57c4b6" : "#9c8d7a";
      ctx.font = "600 9.5px Segoe UI, sans-serif";
      const roleTag =
        telemetry.spread > 0
          ? t.wind === telemetry.fastest
            ? " • FAST"
            : t.wind === telemetry.slowest
              ? " • SLOW"
              : ""
          : "";
      const statusText = matched ? "EQUALIZED" : `TGT ${target} • VANE -${drag}${roleTag}`;
      ctx.fillText(statusText, cx - 18, 72);
    }

    const constraint = STAGE_CONSTRAINTS[stageIdx];
    const hasAugers = STAGES[stageIdx].augersActive;
    const stripW = constraint ? 520 : hasAugers ? 410 : 310;
    ctx.fillStyle = "rgba(18, 14, 10, 0.82)";
    ctx.beginPath();
    ctx.roundRect(W / 2 - stripW / 2, 92, stripW, 18, 4);
    ctx.fill();
    ctx.fillStyle = telemetry.spread === 0 && telemetry.allSpinning ? "#57c4b6" : "#d9cbb8";
    ctx.font = "700 10px Consolas, monospace";
    ctx.textAlign = "center";
    let summary = `FASTEST ${telemetry.fastest} kts  |  SLOWEST ${telemetry.slowest} kts  |  SPREAD ${telemetry.spread} kts`;
    if (hasAugers) summary += "  |  AUGERS ACTIVE";
    if (constraint) summary += `  |  ${constraint.label}`;
    ctx.fillText(summary, W / 2, 104);
  }

  function drawPlatforms() {
    for (const p of platforms) {
      if (p.kind === "floor") {
        ctx.fillStyle = "#322920";
        ctx.fillRect(p.x, p.y, p.w, p.h);
        ctx.fillStyle = "#4d4032";
        ctx.fillRect(p.x, p.y, p.w, 6);
      } else if (p.kind === "bridge") {
        ctx.fillStyle = "#443a30";
        ctx.fillRect(p.x, p.y, p.w, p.h);
        ctx.strokeStyle = "#6d5d4d";
        ctx.lineWidth = 1.5;
        ctx.strokeRect(p.x, p.y, p.w, p.h);
      } else {
        // Catwalk terrace
        ctx.fillStyle = "#3a3128";
        ctx.fillRect(p.x, p.y, p.w, p.h);
        ctx.fillStyle = "#e6a946";
        ctx.fillRect(p.x, p.y, p.w, 3);
        ctx.strokeStyle = "#5c4e40";
        ctx.lineWidth = 1;
        for (let rx = p.x + 12; rx < p.x + p.w - 6; rx += 22) {
          ctx.beginPath();
          ctx.moveTo(rx, p.y + 4);
          ctx.lineTo(rx + 8, p.y + p.h - 2);
          ctx.stroke();
        }
      }
    }
  }

  function drawRotors(nearestRotor) {
    const target = STAGES[stageIdx].target;
    for (const r of rotors) {
      const isNear = mode === "playing" && nearestRotor && nearestRotor.id === r.id;
      const isHovered =
        mode === "playing" && pointer.active && Math.hypot(pointer.x - r.x, pointer.y - r.y) <= r.shape.radius + 4;
      const towerCompleted = towers[r.tower] && isTowerCompleted(towers[r.tower]);
      r.state = towerCompleted ? "completed" : isNear || isHovered ? "selected" : "idle";

      const angleDeg = ROTOR_ANGLES[r.angleIdx];
      const flow = ROTOR_FLOWS[r.angleIdx];

      // Chute duct behind rotor with distinct idle / selected / completed / invalid contrast
      const rShakeX = !prefersReducedMotion && r.invalidTimer > 0 ? Math.sin(r.invalidTimer * 48) * 3 : 0;
      const rx = r.x + rShakeX;
      ctx.fillStyle = r.state === "completed" ? "#13211e" : r.state === "selected" ? "#261f16" : "#191511";
      ctx.strokeStyle =
        r.invalidTimer > 0 ? "#df5b3c" : r.state === "completed" ? "#57c4b6" : r.state === "selected" ? "#ffe082" : "#56493c";
      ctx.lineWidth = r.state === "idle" && r.invalidTimer <= 0 ? 1.5 : 2.5;
      ctx.beginPath();
      ctx.arc(rx, r.y, r.shape.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      if (r.state === "completed") {
        ctx.strokeStyle = "rgba(166, 236, 227, 0.75)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(rx, r.y, r.shape.radius + 5, 0, Math.PI * 2);
        ctx.stroke();
      } else if (r.invalidTimer > 0) {
        ctx.strokeStyle = "rgba(223, 91, 60, 0.9)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(rx, r.y, r.shape.radius + 5, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Selected corner bracket highlight
      if (isNear || isHovered) {
        ctx.strokeStyle = "#ffe082";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(r.x, r.y, r.shape.radius + 6, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Angle baffle arc indicator
      ctx.strokeStyle = r.state === "completed" ? "#57c4b6" : "#e6a946";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(r.x, r.y, 27, -Math.PI / 2, -Math.PI / 2 + (angleDeg * Math.PI) / 180 + 0.2);
      ctx.stroke();

      // Spinning 3-cup rotor
      ctx.save();
      ctx.translate(r.x, r.y);
      ctx.rotate(r.spin);
      ctx.strokeStyle = r.state === "completed" ? "#a6ece3" : "#d9cbb8";
      ctx.lineWidth = 2;
      for (let i = 0; i < 3; i++) {
        const a = (i * Math.PI * 2) / 3;
        const cx = Math.cos(a) * 14;
        const cy = Math.sin(a) * 14;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(cx, cy);
        ctx.stroke();

        ctx.fillStyle =
          r.state === "completed" ? "#57c4b6" : r.state === "selected" ? "#ffe082" : "#c9933b";
        ctx.beginPath();
        ctx.arc(cx, cy, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = "#f5efe6";
      ctx.beginPath();
      ctx.arc(0, 0, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Pulse ring on adjust
      if (r.pulse > 0) {
        ctx.strokeStyle = `rgba(244, 200, 106, ${r.pulse})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(r.x, r.y, 26 + (1 - r.pulse) * 18, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Badge showing angle & flow
      ctx.fillStyle = "rgba(20, 16, 12, 0.88)";
      ctx.beginPath();
      ctx.roundRect(r.x - 24, r.y + 27, 48, 16, 4);
      ctx.fill();
      ctx.fillStyle = "#f4c86a";
      ctx.font = "700 10px Consolas, monospace";
      ctx.textAlign = "center";
      ctx.fillText(`${angleDeg}° +${flow}`, r.x, r.y + 39);

      if (isNear) {
        ctx.fillStyle = "#1a140d";
        ctx.beginPath();
        ctx.roundRect(r.x - 36, r.y - 46, 72, 18, 4);
        ctx.fill();
        ctx.strokeStyle = "#f4c86a";
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.fillStyle = "#f4c86a";
        ctx.font = "800 10px Segoe UI, sans-serif";
        ctx.fillText("[E] ANGLE", r.x, r.y - 34);
      }
    }
  }

  function drawAugers() {
    const active = STAGES[stageIdx].augersActive;
    for (const a of augers) {
      if (!active) {
        // Inactive tutorial hazard: dimmed, bolted down, clearly safe
        ctx.fillStyle = "#1c1815";
        ctx.strokeStyle = "#4d4339";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(a.x, a.y, a.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.strokeStyle = "#3f362e";
        ctx.lineWidth = 2.5;
        for (let i = 0; i < 4; i++) {
          const ang = (i * Math.PI) / 2;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(a.x + Math.cos(ang) * (a.r - 4), a.y + Math.sin(ang) * (a.r - 4));
          ctx.stroke();
        }

        ctx.fillStyle = "#7b6e5e";
        ctx.font = "700 8px Segoe UI, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("LOCKED", a.x, a.y + a.r + 10);
        continue;
      }

      const phase = augerCycle.phase;
      const isWarning = phase === "warning";
      const isActive = phase === "active";

      // Outer phase ring
      if (isWarning) {
        const pulse = 0.5 + 0.5 * Math.sin(time * 14);
        ctx.strokeStyle = `rgba(244, 200, 106, ${pulse})`;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(a.x, a.y, a.r + 6, 0, Math.PI * 2);
        ctx.stroke();
      } else if (isActive) {
        ctx.strokeStyle = "rgba(223, 91, 60, 0.7)";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(a.x, a.y, a.r + 5, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Hopper housing
      ctx.fillStyle = isActive ? "#2b1612" : isWarning ? "#292014" : "#182220";
      ctx.strokeStyle = isActive ? "#df5b3c" : isWarning ? "#f4c86a" : "#57c4b6";
      ctx.lineWidth = isActive ? 2.5 : 2;
      ctx.beginPath();
      ctx.arc(a.x, a.y, a.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Spinning auger blades
      ctx.save();
      ctx.translate(a.x, a.y);
      ctx.rotate(a.spin);
      ctx.strokeStyle = isActive ? "#ff8566" : isWarning ? "#f4c86a" : "#6ea89f";
      ctx.lineWidth = 3;
      for (let i = 0; i < 4; i++) {
        const ang = (i * Math.PI) / 2;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(ang) * (a.r - 4), Math.sin(ang) * (a.r - 4));
        ctx.stroke();
      }
      ctx.fillStyle = isActive ? "#df5b3c" : isWarning ? "#f4c86a" : "#57c4b6";
      ctx.beginPath();
      ctx.arc(0, 0, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Phase tag
      ctx.fillStyle = isActive ? "#ff8566" : isWarning ? "#f4c86a" : "#57c4b6";
      ctx.font = "700 8px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(isActive ? "SURGE" : isWarning ? "WARN" : "COOL", a.x, a.y + a.r + 10);
    }
  }

  function drawPlayer() {
    if (player.invulnTimer > 0 && Math.floor(time * 18) % 2 === 0) return;

    const cx = player.x + player.w / 2;
    const bottom = player.y + player.h;
    const stride = player.grounded ? Math.sin(player.walkCycle) * 4 : 3;

    ctx.save();
    // Legs
    ctx.strokeStyle = "#3c4b5c";
    ctx.lineWidth = 4.5;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(cx - 4, bottom - 12);
    ctx.lineTo(cx - 4 - stride, bottom - 2);
    ctx.moveTo(cx + 4, bottom - 12);
    ctx.lineTo(cx + 4 + stride, bottom - 2);
    ctx.stroke();

    // Coveralls torso
    ctx.fillStyle = "#486581";
    ctx.beginPath();
    ctx.roundRect(player.x + 4, player.y + 12, player.w - 8, 16, 4);
    ctx.fill();

    // Arm reaching when angling a rotor
    ctx.strokeStyle = "#f0c9a0";
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(cx, player.y + 16);
    if (player.reachTimer > 0) {
      ctx.lineTo(cx + player.facing * 16, player.y + 10);
    } else {
      ctx.lineTo(cx + player.facing * 8, player.y + 23);
    }
    ctx.stroke();

    // Head + brass goggles + hard hat
    ctx.fillStyle = "#f0c9a0";
    ctx.beginPath();
    ctx.arc(cx, player.y + 8, 7, 0, Math.PI * 2);
    ctx.fill();

    // Hard hat
    ctx.fillStyle = "#f4c86a";
    ctx.beginPath();
    ctx.arc(cx, player.y + 6, 8, Math.PI, 0);
    ctx.fill();
    ctx.fillRect(cx - 9, player.y + 5, 18, 2.5);

    // Goggle glint
    ctx.fillStyle = "#57c4b6";
    ctx.fillRect(cx + (player.facing > 0 ? 1 : -5), player.y + 7, 4, 2.5);
    ctx.restore();
  }

  function drawPopups() {
    for (const p of popups) {
      const alpha = Math.min(1, p.life / (p.maxLife * 0.5));
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = "800 13px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = "#120e0a";
      ctx.fillText(p.text, p.x + 1, p.y + 1);
      ctx.fillStyle = p.color;
      ctx.fillText(p.text, p.x, p.y);
      ctx.restore();
    }

    if (hitFlash > 0) {
      ctx.fillStyle = `rgba(223, 91, 60, ${hitFlash * 0.45})`;
      ctx.fillRect(0, 0, W, H);
    }
  }

  function drawTutorialHint() {
    if (mode !== "playing" || firstInteractionDone || stageIdx !== 0) return;
    const firstRotor = rotors[0];
    if (!firstRotor) return;

    const pulse = 0.55 + 0.45 * Math.sin(time * 5);
    ctx.save();
    ctx.strokeStyle = `rgba(244, 200, 106, ${pulse})`;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(firstRotor.x, firstRotor.y, 33 + Math.sin(time * 5) * 3, 0, Math.PI * 2);
    ctx.stroke();

    const hintX = firstRotor.x + 26;
    const hintY = firstRotor.y - 62;
    ctx.fillStyle = "rgba(18, 14, 10, 0.94)";
    ctx.strokeStyle = "#f4c86a";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(hintX - 115, hintY - 14, 230, 24, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#ffe8ad";
    ctx.font = "700 11px Segoe UI, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("Jump up & press [E] or Click to angle", hintX, hintY + 2);
    ctx.restore();
  }

  function render() {
    drawBackground();
    const nearestRotor = mode === "playing" ? getNearestRotor() : null;
    drawTowerGauges(nearestRotor);
    drawPlatforms();
    drawRotors(nearestRotor);
    drawAugers();
    drawPlayer();
    drawTutorialHint();
    drawPopups();
  }

  function tick(timestamp) {
    if (!lastTimestamp) lastTimestamp = timestamp;
    const dt = Math.min(0.05, (timestamp - lastTimestamp) / 1000);
    lastTimestamp = timestamp;

    updateAmbient(dt);
    if (mode === "playing") {
      elapsedTime += dt;
      updatePhysics(dt);
      checkEndConditions();
      updateHud();
    }
    render();

    requestAnimationFrame(tick);
  }

  const heldActionKeys = new Set();

  // Event listeners
  window.addEventListener("keydown", (e) => {
    unlockAudio();
    const code = e.code;
    if (code === "ArrowLeft" || code === "KeyA") {
      keys.left = true;
    } else if (code === "ArrowRight" || code === "KeyD") {
      keys.right = true;
    } else if (code === "ArrowUp" || code === "KeyW" || code === "Space") {
      if (mode === "playing") e.preventDefault();
      if (!keys.jumpHeld) {
        player.jumpBufferTimer = JUMP_BUFFER;
      }
      keys.jumpHeld = true;
    } else if ((code === "KeyE" || code === "Enter") && !e.repeat && !heldActionKeys.has(code)) {
      heldActionKeys.add(code);
      if (mode === "playing") {
        e.preventDefault();
        tryAngleRotor();
      }
    } else if ((code === "Digit1" || code === "Digit2" || code === "Digit3") && !e.repeat && !heldActionKeys.has(code)) {
      heldActionKeys.add(code);
      if (mode === "playing") {
        e.preventDefault();
        const towerIdx = Number(code.slice(-1)) - 1;
        performAction("adjustVane", towerIdx);
      }
    } else if (code === "KeyR" && !e.repeat) {
      if (mode === "playing" || mode === "lost" || mode === "won") {
        startShift(stageIdx);
      }
    } else if (code === "KeyM" && !e.repeat) {
      muted = !muted;
      muteBtn.textContent = muted ? "Sound: Off" : "Sound: On";
    }
  });

  function clearHeldInputs() {
    keys.left = false;
    keys.right = false;
    keys.jumpHeld = false;
    player.jumpBufferTimer = 0;
    heldActionKeys.clear();
  }

  window.addEventListener("blur", clearHeldInputs);
  if (typeof document !== "undefined" && document.addEventListener) {
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) clearHeldInputs();
    });
  }

  window.addEventListener("keyup", (e) => {
    const code = e.code;
    heldActionKeys.delete(code);
    if (code === "ArrowLeft" || code === "KeyA") {
      keys.left = false;
    } else if (code === "ArrowRight" || code === "KeyD") {
      keys.right = false;
    } else if (code === "ArrowUp" || code === "KeyW" || code === "Space") {
      keys.jumpHeld = false;
    }
  });

  const pointer = {
    x: -1,
    y: -1,
    active: false,
  };

  function getCanvasCoords(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) {
      return { x: 0, y: 0 };
    }
    return {
      x: ((clientX - rect.left) * canvas.width) / rect.width,
      y: ((clientY - rect.top) * canvas.height) / rect.height,
    };
  }

  window.__G0535_MAP_POINTER__ = getCanvasCoords;
  window.__G0535_SET_PLAYER_POS__ = (x, y) => {
    player.x = x;
    player.y = y;
    player.vx = 0;
    player.vy = 0;
  };
  window.__G0535_GET_SNAPSHOT__ = () => ({
    stageIdx,
    mode,
    resultCount,
    movesLeft,
    elapsedTime,
    hudTime: hudTime.textContent,
    firstInteractionDone,
    platformCount: platforms.length,
    popupsCount: popups.length,
    telemetry: { ...telemetry },
    augerCycle: { ...augerCycle },
    player: { x: player.x, y: player.y },
    rotors: rotors.map((r) => ({
      id: r.id,
      position: { ...r.position },
      shape: { ...r.shape },
      angleIdx: r.angleIdx,
      state: r.state,
      resetValue: { ...r.resetValue },
    })),
    towers: towers.map((t) => ({
      id: t.id,
      position: { ...t.position },
      shape: { ...t.shape },
      wind: t.wind,
      resistanceIdx: t.resistanceIdx,
      state: t.state,
      resetValue: { ...t.resetValue },
    })),
    augers: augers.map((a) => ({
      position: { ...a.position },
      shape: { ...a.shape },
      x: a.x,
      y: a.y,
      state: a.state,
      resetValue: { ...a.resetValue },
    })),
  });

  canvas.addEventListener("pointermove", (e) => {
    const pt = getCanvasCoords(e.clientX, e.clientY);
    pointer.x = pt.x;
    pointer.y = pt.y;
    pointer.active = true;
    const hoveringRotor = mode === "playing" && rotors.some((r) => Math.hypot(pt.x - r.x, pt.y - r.y) <= 28);
    const hoveringGauge =
      mode === "playing" &&
      towers.some(
        (t) =>
          pt.x >= t.position.x &&
          pt.x <= t.position.x + t.shape.width &&
          pt.y >= t.position.y &&
          pt.y <= t.position.y + t.shape.height
      );
    canvas.style.cursor = hoveringRotor || hoveringGauge ? "pointer" : "default";
  });

  canvas.addEventListener("pointerleave", () => {
    pointer.active = false;
    canvas.style.cursor = "default";
  });

  canvas.addEventListener("pointerdown", (e) => {
    unlockAudio();
    if (mode !== "playing") return;
    const pt = getCanvasCoords(e.clientX, e.clientY);

    const clickedGauge = towers.find(
      (t) =>
        pt.x >= t.position.x &&
        pt.x <= t.position.x + t.shape.width &&
        pt.y >= t.position.y &&
        pt.y <= t.position.y + t.shape.height
    );
    if (clickedGauge) {
      performAction("adjustVane", clickedGauge.id);
      return;
    }

    const clickedRotor = rotors.find((r) => Math.hypot(pt.x - r.x, pt.y - r.y) <= 30);
    if (!clickedRotor) return;

    const nearest = getNearestRotor();
    if (nearest && nearest.id === clickedRotor.id) {
      performAction("angleRotor", clickedRotor.id);
    } else {
      clickedRotor.invalidTimer = 0.4;
      addPopup(clickedRotor.x, clickedRotor.y - 28, "MOVE CLOSER", "#df5b3c");
    }
  });

  startBtn.addEventListener("click", () => {
    unlockAudio();
    startShift(0);
  });
  retryBtn.addEventListener("click", () => startShift(mode === "won" && stageIdx === STAGES.length - 1 ? 0 : stageIdx));
  nextBtn.addEventListener("click", () => startShift(Math.min(STAGES.length - 1, stageIdx + 1)));
  resetBtn.addEventListener("click", () => startShift(stageIdx));
  muteBtn.addEventListener("click", () => {
    muted = !muted;
    muteBtn.textContent = muted ? "Sound: Off" : "Sound: On";
  });

  // Boot
  initAmbientParticles();
  loadStage(0);
  requestAnimationFrame(tick);
})();
