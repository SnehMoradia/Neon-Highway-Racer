/* ==========================================================================
   Turbo Rush — Crazy Car Racing (Pure Vanilla JavaScript + HTML5 Canvas)
   Zero external dependencies · Works directly in browser & under Vite
   ========================================================================== */

(function initTurboRush(globalScope) {
  'use strict';

  // ==========================================================================
  // 1. PURE GAME DATA & RULES (Decoupled for deterministic unit testing)
  // ==========================================================================

  const STORAGE_KEY = 'turbo_rush_save_v1';
  const LANE_COUNT = 4;

  const CAR_CATALOG = [
    {
      id: 'redline',
      name: 'Redline GT',
      role: 'Balanced street coupe',
      cost: 0,
      bodyColor: '#e63946',
      trimColor: '#ffd166',
      accentColor: '#ffffff',
      cabinColor: '#101b2e',
      spoiler: 'street',
      speedBonus: 1.0,
      handlingBonus: 1.0,
      nitroEfficiency: 1.0,
      stats: { speed: 74, handling: 78, nitro: 74 },
    },
    {
      id: 'cobalt',
      name: 'Cobalt Apex',
      role: 'Nimble corner carver',
      cost: 50,
      bodyColor: '#2563eb',
      trimColor: '#38e8ff',
      accentColor: '#e0f2fe',
      cabinColor: '#0c162b',
      spoiler: 'gt',
      speedBonus: 1.05,
      handlingBonus: 1.14,
      nitroEfficiency: 1.05,
      stats: { speed: 80, handling: 92, nitro: 78 },
    },
    {
      id: 'solar',
      name: 'Solar Drift',
      role: 'High-boost highway tuner',
      cost: 120,
      bodyColor: '#f59e0b',
      trimColor: '#111827',
      accentColor: '#fef08a',
      cabinColor: '#161b26',
      spoiler: 'wing',
      speedBonus: 1.09,
      handlingBonus: 1.08,
      nitroEfficiency: 1.22,
      stats: { speed: 86, handling: 84, nitro: 92 },
    },
    {
      id: 'viper',
      name: 'Emerald Viper',
      role: 'Track-spec supercar',
      cost: 250,
      bodyColor: '#10b981',
      trimColor: '#052e16',
      accentColor: '#a7f3d0',
      cabinColor: '#0b1918',
      spoiler: 'wing',
      speedBonus: 1.15,
      handlingBonus: 1.18,
      nitroEfficiency: 1.18,
      stats: { speed: 93, handling: 94, nitro: 88 },
    },
    {
      id: 'obsidian',
      name: 'Obsidian Hyper',
      role: 'Apex prototype hypercar',
      cost: 450,
      bodyColor: '#1f2937',
      trimColor: '#ff3b4e',
      accentColor: '#38e8ff',
      cabinColor: '#050810',
      spoiler: 'hyper',
      speedBonus: 1.22,
      handlingBonus: 1.24,
      nitroEfficiency: 1.32,
      stats: { speed: 100, handling: 100, nitro: 100 },
    },
  ];

  const ENVIRONMENTS = {
    coast: {
      id: 'coast',
      name: 'Sunset Coast',
      shoulderA: '#236e4d',
      shoulderB: '#1c5a3f',
      oceanStrip: '#0e6087',
      roadMain: '#283042',
      roadCenterTint: '#30394e',
      kerbA: '#ff5252',
      kerbB: '#f8fafc',
      laneDash: '#ffd56b',
      edgeLine: '#f8fafc',
      headlightAlpha: 0.14,
      propType: 'palm',
      ambientSky: 'rgba(255, 145, 77, 0.10)',
    },
    metro: {
      id: 'metro',
      name: 'Neon Metro',
      shoulderA: '#12182b',
      shoulderB: '#0c1120',
      oceanStrip: '#192342',
      roadMain: '#181e2c',
      roadCenterTint: '#20283a',
      kerbA: '#38e8ff',
      kerbB: '#17253f',
      laneDash: '#38e8ff',
      edgeLine: '#ff4fa8',
      headlightAlpha: 0.28,
      propType: 'lamp',
      ambientSky: 'rgba(56, 232, 255, 0.08)',
    },
    canyon: {
      id: 'canyon',
      name: 'Alpine Pass',
      shoulderA: '#334c43',
      shoulderB: '#283c36',
      oceanStrip: '#435866',
      roadMain: '#2c323c',
      roadCenterTint: '#353c48',
      kerbA: '#ff8a2b',
      kerbB: '#e2e8f0',
      laneDash: '#f1f5f9',
      edgeLine: '#ffb82e',
      headlightAlpha: 0.16,
      propType: 'pine',
      ambientSky: 'rgba(148, 197, 255, 0.07)',
    },
    desert: {
      id: 'desert',
      name: 'Desert Strip',
      shoulderA: '#b86b35',
      shoulderB: '#9e5829',
      oceanStrip: '#cf8246',
      roadMain: '#302b2b',
      roadCenterTint: '#3a3434',
      kerbA: '#ffb82e',
      kerbB: '#27201e',
      laneDash: '#ffe082',
      edgeLine: '#f8fafc',
      headlightAlpha: 0.12,
      propType: 'cactus',
      ambientSky: 'rgba(255, 196, 87, 0.09)',
    },
  };

  const ENV_ORDER = ['coast', 'metro', 'canyon', 'desert'];

  const ENEMY_PALETTES = [
    { body: '#3b82f6', trim: '#dbeafe' },
    { body: '#f97316', trim: '#ffedd5' },
    { body: '#a855f7', trim: '#f3e8ff' },
    { body: '#ec4899', trim: '#fce7f3' },
    { body: '#14b8a6', trim: '#ccfbf1' },
    { body: '#eab308', trim: '#fef9c3' },
    { body: '#e2e8f0', trim: '#475569' },
  ];

  function createDefaultSave() {
    return {
      highScore: 0,
      coins: 0,
      unlockedCars: ['redline'],
      selectedCar: 'redline',
      selectedEnv: 'coast',
      muted: false,
    };
  }

  function sanitizeSave(raw) {
    const fallback = createDefaultSave();
    if (!raw || typeof raw !== 'object') return fallback;
    const validIds = new Set(CAR_CATALOG.map((c) => c.id));
    const unlocked = Array.isArray(raw.unlockedCars)
      ? Array.from(new Set(['redline', ...raw.unlockedCars.filter((id) => validIds.has(id))]))
      : ['redline'];
    const selectedCar = unlocked.includes(raw.selectedCar) ? raw.selectedCar : 'redline';
    const selectedEnv = ENVIRONMENTS[raw.selectedEnv] ? raw.selectedEnv : 'coast';
    return {
      highScore: Math.max(0, Math.floor(Number(raw.highScore) || 0)),
      coins: Math.max(0, Math.floor(Number(raw.coins) || 0)),
      unlockedCars: unlocked,
      selectedCar,
      selectedEnv,
      muted: Boolean(raw.muted),
    };
  }

  function getCarById(carId) {
    return CAR_CATALOG.find((c) => c.id === carId) || CAR_CATALOG[0];
  }

  function purchaseOrSelectCar(saveData, carId) {
    const car = CAR_CATALOG.find((c) => c.id === carId);
    if (!car) return { ok: false, reason: 'not_found', save: saveData };

    if (saveData.unlockedCars.includes(carId)) {
      return {
        ok: true,
        action: 'selected',
        save: { ...saveData, selectedCar: carId },
      };
    }

    if (saveData.coins < car.cost) {
      return { ok: false, reason: 'insufficient_coins', save: saveData };
    }

    return {
      ok: true,
      action: 'unlocked',
      save: {
        ...saveData,
        coins: saveData.coins - car.cost,
        unlockedCars: [...saveData.unlockedCars, carId],
        selectedCar: carId,
      },
    };
  }

  function computeDifficulty(score, elapsedSec) {
    const s = Math.max(0, Number(score) || 0);
    const t = Math.max(0, Number(elapsedSec) || 0);
    const progress = Math.min(1, s / 6500 + t / 180);
    const tier = Math.min(10, 1 + Math.floor(s / 600));
    return {
      tier,
      progress,
      baseRoadSpeed: Math.round(390 + progress * 470),
      spawnInterval: Number(Math.max(0.46, 1.24 - progress * 0.76).toFixed(3)),
      laneChangeChance: t < 8 ? 0 : Math.min(0.36, 0.08 + progress * 0.28),
      hazardChance: t < 6 ? 0 : Math.min(0.20, 0.05 + progress * 0.15),
    };
  }

  function getEnvironmentForScore(startEnvId, score) {
    const startIndex = Math.max(0, ENV_ORDER.indexOf(startEnvId));
    const shifts = Math.floor(Math.max(0, score) / 1500);
    const envId = ENV_ORDER[(startIndex + shifts) % ENV_ORDER.length];
    return ENVIRONMENTS[envId];
  }

  function pickSafeTrafficLane(existingObstacles, laneCount, spawnY, minGap, randomFn) {
    const rng = typeof randomFn === 'function' ? randomFn : Math.random;
    const blockedLanes = new Set();

    for (let i = 0; i < existingObstacles.length; i++) {
      const obs = existingObstacles[i];
      if (Math.abs(obs.y - spawnY) < minGap) {
        blockedLanes.add(obs.lane);
        if (typeof obs.targetLane === 'number' && obs.targetLane >= 0) {
          blockedLanes.add(obs.targetLane);
        }
      }
    }

    // Always keep at least one lane completely clear so the player is never walled
    if (blockedLanes.size >= laneCount - 1) {
      return -1;
    }

    const candidates = [];
    for (let lane = 0; lane < laneCount; lane++) {
      if (!blockedLanes.has(lane)) {
        candidates.push(lane);
      }
    }
    if (candidates.length === 0) return -1;
    return candidates[Math.floor(rng() * candidates.length)];
  }

  function checkRectCollision(a, b, padRatio) {
    const pad = typeof padRatio === 'number' ? padRatio : 0.14;
    const ax = a.x + a.w * pad;
    const ay = a.y + a.h * pad;
    const aw = a.w * (1 - pad * 2);
    const ah = a.h * (1 - pad * 2);

    const bx = b.x + b.w * pad;
    const by = b.y + b.h * pad;
    const bw = b.w * (1 - pad * 2);
    const bh = b.h * (1 - pad * 2);

    return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
  }

  function updateNitro(currentNitro, wasBoosting, wantsBoost, dt, efficiency) {
    const eff = Math.max(0.5, Number(efficiency) || 1);
    let active = false;
    let nitro = Math.max(0, Math.min(100, currentNitro));

    if (wantsBoost && (wasBoosting ? nitro > 0.5 : nitro >= 12)) {
      active = true;
      nitro = Math.max(0, nitro - (34 / eff) * dt);
      if (nitro <= 0.2) {
        nitro = 0;
        active = false;
      }
    } else {
      active = false;
      nitro = Math.min(100, nitro + 10.5 * eff * dt);
    }

    return { nitro, active };
  }

  function calculateScoreGain(distanceDelta, isNitro, isDoubleScore) {
    const mult = (isNitro ? 2 : 1) * (isDoubleScore ? 2 : 1);
    return Math.max(0, distanceDelta * 0.12 * mult);
  }

  const CrazyCarLogic = {
    CAR_CATALOG,
    ENVIRONMENTS,
    ENV_ORDER,
    LANE_COUNT,
    createDefaultSave,
    sanitizeSave,
    getCarById,
    purchaseOrSelectCar,
    computeDifficulty,
    getEnvironmentForScore,
    pickSafeTrafficLane,
    checkRectCollision,
    updateNitro,
    calculateScoreGain,
  };

  globalScope.CrazyCarLogic = CrazyCarLogic;

  // Allow unit tests in Node to import pure logic without running browser DOM setup
  if (typeof document === 'undefined' || typeof window === 'undefined') {
    return;
  }

  // ==========================================================================
  // 2. PROCEDURAL WEB AUDIO SYNTHESIZER (Zero external audio files)
  // ==========================================================================

  class SoundEngine {
    constructor(initiallyMuted) {
      this.ctx = null;
      this.muted = Boolean(initiallyMuted);
      this.unlocked = false;
      this.engineOsc = null;
      this.engineGain = null;
      this.engineFilter = null;
      this.noiseBuffer = null;
    }

    unlock() {
      this.unlocked = true;
      if (!this.muted) {
        this.ensureContext();
      }
    }

    ensureContext() {
      if (this.muted || !this.unlocked) return null;
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        try {
          this.ctx = new AudioCtx();
          this.noiseBuffer = this.createNoiseBuffer(this.ctx);
        } catch {
          return null;
        }
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    createNoiseBuffer(ctx) {
      const length = Math.floor(ctx.sampleRate * 0.6);
      const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      return buffer;
    }

    setMuted(muted) {
      this.muted = Boolean(muted);
      if (this.muted) {
        this.stopEngine();
      }
    }

    startEngine() {
      const ctx = this.ensureContext();
      if (!ctx || this.engineOsc) return;
      try {
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.value = 64;
        filter.type = 'lowpass';
        filter.frequency.value = 210;
        gain.gain.value = 0.001;
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        this.engineOsc = osc;
        this.engineFilter = filter;
        this.engineGain = gain;
      } catch {
        this.engineOsc = null;
      }
    }

    updateEngine(speedRatio, isNitro) {
      if (this.muted || !this.ctx || !this.engineOsc || !this.engineGain || !this.engineFilter) {
        return;
      }
      const now = this.ctx.currentTime;
      const targetFreq = 58 + speedRatio * 96 + (isNitro ? 44 : 0);
      const targetCutoff = 190 + speedRatio * 340 + (isNitro ? 360 : 0);
      const targetVol = isNitro ? 0.06 : 0.036;
      this.engineOsc.frequency.setTargetAtTime(targetFreq, now, 0.08);
      this.engineFilter.frequency.setTargetAtTime(targetCutoff, now, 0.08);
      this.engineGain.gain.setTargetAtTime(targetVol, now, 0.1);
    }

    stopEngine() {
      if (this.engineGain && this.ctx) {
        try {
          this.engineGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.04);
        } catch {}
      }
      if (this.engineOsc) {
        try {
          this.engineOsc.stop(this.ctx.currentTime + 0.08);
        } catch {}
      }
      this.engineOsc = null;
      this.engineFilter = null;
      this.engineGain = null;
    }

    playCoin(streak) {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const pitchBoost = Math.min(10, streak || 0) * 38;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(760 + pitchBoost, now);
      osc.frequency.exponentialRampToValueAtTime(1280 + pitchBoost, now + 0.11);
      gain.gain.setValueAtTime(0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.17);
    }

    playBonusGem() {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const notes = [880, 1174.66, 1567.98];
      notes.forEach((freq, idx) => {
        const now = ctx.currentTime + idx * 0.045;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now);
        gain.gain.setValueAtTime(0.1, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.19);
      });
    }

    playPowerup() {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((freq, idx) => {
        const now = ctx.currentTime + idx * 0.055;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now);
        gain.gain.setValueAtTime(0.11, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.23);
      });
    }

    playNearMiss() {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      if (this.noiseBuffer) {
        const src = ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(1400, now);
        filter.frequency.exponentialRampToValueAtTime(340, now + 0.18);
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.09, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
        src.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        src.start(now);
        src.stop(now + 0.19);
      }
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(620, now);
      osc.frequency.exponentialRampToValueAtTime(980, now + 0.09);
      gain.gain.setValueAtTime(0.07, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.13);
    }

    playNitroStart() {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      if (this.noiseBuffer) {
        const src = ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(320, now);
        filter.frequency.exponentialRampToValueAtTime(1600, now + 0.22);
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.14, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
        src.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        src.start(now);
        src.stop(now + 0.29);
      }
    }

    playLaneWarning() {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(540, now);
      gain.gain.setValueAtTime(0.035, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.07);
    }

    playShieldBreak() {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(720, now);
      osc.frequency.exponentialRampToValueAtTime(140, now + 0.26);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.29);
    }

    playCrash() {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      if (this.noiseBuffer) {
        const src = ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(900, now);
        filter.frequency.exponentialRampToValueAtTime(90, now + 0.45);
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.24, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
        src.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        src.start(now);
        src.stop(now + 0.5);
      }
      const boom = ctx.createOscillator();
      const bGain = ctx.createGain();
      boom.type = 'sawtooth';
      boom.frequency.setValueAtTime(140, now);
      boom.frequency.exponentialRampToValueAtTime(34, now + 0.38);
      bGain.gain.setValueAtTime(0.2, now);
      bGain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
      boom.connect(bGain);
      bGain.connect(ctx.destination);
      boom.start(now);
      boom.stop(now + 0.42);
    }

    playUiClick() {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(640, now);
      osc.frequency.exponentialRampToValueAtTime(420, now + 0.05);
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.07);
    }

    playUnlock() {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
      notes.forEach((f, idx) => {
        const now = ctx.currentTime + idx * 0.06;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f, now);
        gain.gain.setValueAtTime(0.11, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.26);
      });
    }
  }

  // ==========================================================================
  // 3. ZERO-GC POOLED PARTICLE RING BUFFER
  // ==========================================================================

  class ParticlePool {
    constructor(capacity) {
      this.capacity = capacity;
      this.cursor = 0;
      this.items = new Array(capacity);
      for (let i = 0; i < capacity; i++) {
        this.items[i] = {
          active: false,
          x: 0,
          y: 0,
          vx: 0,
          vy: 0,
          size: 4,
          life: 0,
          maxLife: 1,
          color: '#ffffff',
          shape: 'circle',
        };
      }
    }

    clear() {
      for (let i = 0; i < this.capacity; i++) {
        this.items[i].active = false;
      }
    }

    emit(x, y, vx, vy, size, life, color, shape) {
      const p = this.items[this.cursor];
      this.cursor = (this.cursor + 1) % this.capacity;
      p.active = true;
      p.x = x;
      p.y = y;
      p.vx = vx;
      p.vy = vy;
      p.size = size;
      p.life = life;
      p.maxLife = life;
      p.color = color;
      p.shape = shape || 'circle';
    }

    burst(x, y, count, colors, speedMin, speedMax, sizeMin, sizeMax, lifeMin, lifeMax) {
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = speedMin + Math.random() * (speedMax - speedMin);
        const size = sizeMin + Math.random() * (sizeMax - sizeMin);
        const life = lifeMin + Math.random() * (lifeMax - lifeMin);
        const color = colors[i % colors.length];
        this.emit(
          x,
          y,
          Math.cos(angle) * speed,
          Math.sin(angle) * speed,
          size,
          life,
          color,
          i % 3 === 0 ? 'square' : 'circle'
        );
      }
    }

    update(dt) {
      for (let i = 0; i < this.capacity; i++) {
        const p = this.items[i];
        if (!p.active) continue;
        p.life -= dt;
        if (p.life <= 0) {
          p.active = false;
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.96;
        p.vy *= 0.96;
      }
    }

    draw(ctx) {
      for (let i = 0; i < this.capacity; i++) {
        const p = this.items[i];
        if (!p.active) continue;
        const alpha = Math.max(0, p.life / p.maxLife);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        if (p.shape === 'square') {
          const s = p.size * (0.5 + 0.5 * alpha);
          ctx.fillRect(p.x - s * 0.5, p.y - s * 0.5, s, s);
        } else {
          ctx.beginPath();
          ctx.arc(p.x, p.y, Math.max(1, p.size * alpha), 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
    }
  }

  // ==========================================================================
  // 4. DOM REFERENCES & STORAGE HELPERS
  // ==========================================================================

  function loadSave() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return createDefaultSave();
      return sanitizeSave(JSON.parse(raw));
    } catch {
      return createDefaultSave();
    }
  }

  function persistSave(save) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
    } catch {
      // Ignore storage quota / private mode failures
    }
  }

  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');

  const dom = {
    hudScore: document.getElementById('hud-score'),
    hudBest: document.getElementById('hud-best'),
    hudCoins: document.getElementById('hud-coins'),
    hudEnv: document.getElementById('hud-env'),
    hudDifficulty: document.getElementById('hud-difficulty'),
    hudComboWrap: document.getElementById('hud-combo-wrap'),
    hudCombo: document.getElementById('hud-combo'),
    hudSpeed: document.getElementById('hud-speed'),
    hudBanner: document.getElementById('hud-banner'),
    nitroPanel: document.querySelector('.nitro-panel'),
    nitroProgress: document.getElementById('nitro-progressbar'),
    nitroFill: document.getElementById('nitro-fill'),
    nitroTrail: document.getElementById('nitro-trail'),
    puShield: document.getElementById('pu-shield'),
    puShieldTime: document.getElementById('pu-shield-time'),
    puMagnet: document.getElementById('pu-magnet'),
    puMagnetTime: document.getElementById('pu-magnet-time'),
    puDouble: document.getElementById('pu-double'),
    puDoubleTime: document.getElementById('pu-double-time'),
    btnMute: document.getElementById('btn-mute'),
    iconSoundOn: document.getElementById('icon-sound-on'),
    iconSoundOff: document.getElementById('icon-sound-off'),
    btnPause: document.getElementById('btn-pause'),
    btnQuickRestart: document.getElementById('btn-quick-restart'),
    titleScreen: document.getElementById('title-screen'),
    titleBest: document.getElementById('title-best'),
    titleCoins: document.getElementById('title-coins'),
    titleCarName: document.getElementById('title-car-name'),
    titleGarageCount: document.getElementById('title-garage-count'),
    envButtons: Array.from(document.querySelectorAll('.env-btn')),
    btnPlay: document.getElementById('btn-play'),
    btnGarage: document.getElementById('btn-garage'),
    garageModal: document.getElementById('garage-modal'),
    garageCoins: document.getElementById('garage-coins'),
    garageGrid: document.getElementById('garage-grid'),
    btnCloseGarage: document.getElementById('btn-close-garage'),
    pauseScreen: document.getElementById('pause-screen'),
    pauseScore: document.getElementById('pause-score'),
    pauseBest: document.getElementById('pause-best'),
    pauseCoins: document.getElementById('pause-coins'),
    btnResume: document.getElementById('btn-resume'),
    btnPauseRestart: document.getElementById('btn-pause-restart'),
    btnPauseMenu: document.getElementById('btn-pause-menu'),
    gameoverScreen: document.getElementById('gameover-screen'),
    gameoverRecord: document.getElementById('gameover-record'),
    overScore: document.getElementById('over-score'),
    overBest: document.getElementById('over-best'),
    overCoins: document.getElementById('over-coins'),
    overSpeed: document.getElementById('over-speed'),
    overSummary: document.getElementById('over-summary'),
    btnPlayAgain: document.getElementById('btn-play-again'),
    btnOverGarage: document.getElementById('btn-over-garage'),
    btnOverMenu: document.getElementById('btn-over-menu'),
    touchButtons: Array.from(document.querySelectorAll('.touch-btn')),
  };

  // ==========================================================================
  // 5. GAME STATE & LAYOUT GEOMETRY
  // ==========================================================================

  let saveData = loadSave();
  const sound = new SoundEngine(saveData.muted);
  const particles = new ParticlePool(240);

  let viewWidth = window.innerWidth;
  let viewHeight = window.innerHeight;
  let roadGeometry = {
    x: 0,
    width: 440,
    laneWidth: 110,
    kerbWidth: 14,
  };

  let gameState = 'title'; // 'title' | 'playing' | 'paused' | 'gameover'
  let garageReturnState = 'title';

  const input = {
    left: false,
    right: false,
    up: false,
    down: false,
    nitro: false,
  };

  const keysHeld = new Set();

  const run = {
    score: 0,
    displayScore: -1,
    displayCoins: -1,
    displaySpeed: -1,
    displayTier: -1,
    displayEnvId: '',
    runCoins: 0,
    distanceMeters: 0,
    elapsedSec: 0,
    peakKmh: 0,
    nearMissCount: 0,
    comboCount: 0,
    comboTimer: 0,
    coinStreak: 0,
    coinStreakTimer: 0,
    roadScroll: 0,
    roadSpeed: 390,
    nitro: 100,
    nitroTrail: 100,
    lastNitroStep: -1,
    lastNitroTrailStep: -1,
    nitroActive: false,
    shieldActive: false,
    invulnTimer: 0,
    magnetTimer: 0,
    doubleTimer: 0,
    spawnTimer: 0.9,
    coinTimer: 1.1,
    powerupTimer: 8.5,
    hitstop: 0,
    hitFlash: 0,
    trauma: 0,
    crashSequence: 0,
    isCrashing: false,
    bannerText: '',
    bannerTimer: 0,
    currentEnv: ENVIRONMENTS[saveData.selectedEnv] || ENVIRONMENTS.coast,
    obstacles: [],
    coins: [],
    powerups: [],
    popups: [],
    props: [],
    ambientCars: [],
    player: {
      x: 0,
      y: 0,
      w: 50,
      h: 94,
      vx: 0,
      vy: 0,
      tilt: 0,
      scaleX: 1,
      scaleY: 1,
    },
  };

  function computeRoadGeometry() {
    const minRoad = Math.min(viewWidth - 28, 320);
    const idealRoad = Math.min(540, Math.max(minRoad, Math.round(viewWidth * 0.44)));
    const roadWidth = Math.min(viewWidth - 24, idealRoad);
    const laneWidth = roadWidth / LANE_COUNT;
    const kerbWidth = Math.max(10, Math.round(laneWidth * 0.12));
    roadGeometry = {
      x: Math.round((viewWidth - roadWidth) / 2),
      width: roadWidth,
      laneWidth,
      kerbWidth,
    };

    const carW = Math.round(Math.max(38, Math.min(54, laneWidth * 0.46)));
    const carH = Math.round(carW * 1.88);
    run.player.w = carW;
    run.player.h = carH;

    // Keep player inside road bounds after resize
    const minX = roadGeometry.x + 8;
    const maxX = roadGeometry.x + roadGeometry.width - run.player.w - 8;
    if (run.player.x === 0) {
      run.player.x = getLaneCenterX(1) - run.player.w / 2;
      run.player.y = Math.round(viewHeight * 0.74);
    } else {
      run.player.x = Math.max(minX, Math.min(maxX, run.player.x));
      run.player.y = Math.max(
        Math.round(viewHeight * 0.24),
        Math.min(Math.round(viewHeight * 0.84) - run.player.h, run.player.y)
      );
    }
  }

  function getLaneCenterX(laneIndex) {
    return roadGeometry.x + (laneIndex + 0.5) * roadGeometry.laneWidth;
  }

  function resizeCanvas() {
    viewWidth = window.innerWidth;
    viewHeight = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(viewWidth * dpr);
    canvas.height = Math.round(viewHeight * dpr);
    canvas.style.width = `${viewWidth}px`;
    canvas.style.height = `${viewHeight}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    computeRoadGeometry();
    seedRoadsideProps();
  }

  function seedRoadsideProps() {
    run.props = [];
    const spacing = 115;
    const count = Math.ceil((viewHeight + 240) / spacing);
    for (let i = 0; i < count; i++) {
      const y = i * spacing - 100;
      run.props.push({
        side: -1,
        y,
        offset: 24 + (i % 3) * 28,
        scale: 0.85 + ((i * 19) % 10) * 0.035,
      });
      run.props.push({
        side: 1,
        y: y + spacing * 0.5,
        offset: 24 + ((i + 1) % 3) * 28,
        scale: 0.85 + ((i * 23) % 10) * 0.035,
      });
    }
  }

  function seedAmbientTitleTraffic() {
    run.ambientCars = [];
    for (let i = 0; i < 4; i++) {
      const lane = i === 1 ? 3 : i;
      const palette = ENEMY_PALETTES[(i * 2) % ENEMY_PALETTES.length];
      run.ambientCars.push({
        lane,
        x: getLaneCenterX(lane) - run.player.w / 2,
        y: (i * viewHeight) / 4 - 60,
        w: run.player.w,
        h: run.player.h,
        speed: 130 + i * 28,
        palette,
      });
    }
  }

  // ==========================================================================
  // 6. UI SYNCHRONIZATION & GARAGE RENDERER
  // ==========================================================================

  function syncMuteIcon() {
    dom.iconSoundOn.hidden = saveData.muted;
    dom.iconSoundOff.hidden = !saveData.muted;
    dom.btnMute.setAttribute('aria-pressed', saveData.muted ? 'true' : 'false');
  }

  function syncTitleUi() {
    const car = getCarById(saveData.selectedCar);
    dom.titleBest.textContent = saveData.highScore.toLocaleString();
    dom.titleCoins.textContent = saveData.coins.toLocaleString();
    dom.titleCarName.textContent = car.name;
    dom.titleGarageCount.textContent = `${saveData.unlockedCars.length}/${CAR_CATALOG.length}`;
    dom.envButtons.forEach((btn) => {
      const active = btn.dataset.env === saveData.selectedEnv;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
  }

  function buildCarPreviewSvg(car) {
    return `
      <svg class="car-preview-svg" viewBox="0 0 56 96" aria-hidden="true">
        <rect x="3" y="16" width="7" height="19" rx="2" fill="#090d16" />
        <rect x="46" y="16" width="7" height="19" rx="2" fill="#090d16" />
        <rect x="3" y="61" width="7" height="19" rx="2" fill="#090d16" />
        <rect x="46" y="61" width="7" height="19" rx="2" fill="#090d16" />
        <rect x="8" y="6" width="40" height="84" rx="12" fill="${car.bodyColor}" stroke="#060912" stroke-width="2" />
        <rect x="24" y="8" width="8" height="80" fill="${car.trimColor}" />
        <path d="M14 27 Q28 21 42 27 L39 46 Q28 43 17 46 Z" fill="${car.cabinColor}" />
        <rect x="16" y="54" width="24" height="16" rx="4" fill="${car.cabinColor}" opacity="0.85" />
        <rect x="12" y="8" width="8" height="4" rx="2" fill="#fff8cc" />
        <rect x="36" y="8" width="8" height="4" rx="2" fill="#fff8cc" />
        <rect x="12" y="84" width="10" height="4" rx="1.5" fill="#ff3b4e" />
        <rect x="34" y="84" width="10" height="4" rx="1.5" fill="#ff3b4e" />
      </svg>
    `;
  }

  function renderGarage() {
    dom.garageCoins.textContent = saveData.coins.toLocaleString();
    dom.garageGrid.innerHTML = '';

    CAR_CATALOG.forEach((car) => {
      const unlocked = saveData.unlockedCars.includes(car.id);
      const selected = saveData.selectedCar === car.id;
      const canAfford = saveData.coins >= car.cost;

      const card = document.createElement('article');
      card.className = `car-card${selected ? ' is-selected' : ''}`;

      let btnLabel = 'Select';
      let btnClass = 'car-action-btn';
      let btnDisabled = false;
      if (selected) {
        btnLabel = 'Selected';
        btnClass += ' is-active';
      } else if (!unlocked) {
        btnLabel = `Unlock · ${car.cost} Coins`;
        btnClass += ' is-buy';
        btnDisabled = !canAfford;
      }

      card.innerHTML = `
        <div class="car-card-top">
          ${buildCarPreviewSvg(car)}
          <div class="car-info">
            <h3 class="car-name">${car.name}</h3>
            <p class="car-role">${car.role}</p>
          </div>
        </div>
        <div class="car-stats">
          <div class="car-stat-row">
            <span>Speed</span>
            <div class="car-stat-bar"><div class="car-stat-fill" style="width:${car.stats.speed}%"></div></div>
          </div>
          <div class="car-stat-row">
            <span>Handling</span>
            <div class="car-stat-bar"><div class="car-stat-fill" style="width:${car.stats.handling}%"></div></div>
          </div>
          <div class="car-stat-row">
            <span>Nitro</span>
            <div class="car-stat-bar"><div class="car-stat-fill" style="width:${car.stats.nitro}%"></div></div>
          </div>
        </div>
        <button type="button" class="${btnClass}" data-car-id="${car.id}" ${btnDisabled ? 'disabled' : ''}>
          ${btnLabel}
        </button>
      `;

      const actionBtn = card.querySelector('button');
      actionBtn.addEventListener('click', () => {
        const result = purchaseOrSelectCar(saveData, car.id);
        if (!result.ok) return;
        saveData = result.save;
        persistSave(saveData);
        if (result.action === 'unlocked') {
          sound.playUnlock();
        } else {
          sound.playUiClick();
        }
        renderGarage();
        syncTitleUi();
      });

      dom.garageGrid.appendChild(card);
    });
  }

  function showBanner(text) {
    run.bannerText = text;
    run.bannerTimer = 2.4;
    dom.hudBanner.textContent = text;
    dom.hudBanner.hidden = false;
  }

  function clearInputs() {
    keysHeld.clear();
    input.left = false;
    input.right = false;
    input.up = false;
    input.down = false;
    input.nitro = false;
    dom.touchButtons.forEach((btn) => btn.classList.remove('is-pressed'));
  }

  function setGameState(nextState) {
    gameState = nextState;
    document.body.dataset.state = nextState;
    dom.titleScreen.hidden = nextState !== 'title';
    dom.pauseScreen.hidden = nextState !== 'paused';
    dom.gameoverScreen.hidden = nextState !== 'gameover';
    if (nextState !== 'title' && nextState !== 'gameover') {
      dom.garageModal.hidden = true;
    }
    if (nextState !== 'playing') {
      sound.stopEngine();
    }
  }

  function openGarage(returnState) {
    garageReturnState = returnState;
    renderGarage();
    dom.garageModal.hidden = false;
    sound.playUiClick();
  }

  function closeGarage() {
    dom.garageModal.hidden = true;
    sound.playUiClick();
    if (garageReturnState === 'title') {
      syncTitleUi();
    }
  }

  function startNewGame() {
    if (document.activeElement && typeof document.activeElement.blur === 'function') {
      document.activeElement.blur();
    }
    clearInputs();
    particles.clear();

    run.score = 0;
    run.displayScore = -1;
    run.displayCoins = -1;
    run.displaySpeed = -1;
    run.displayTier = -1;
    run.displayEnvId = '';
    run.runCoins = 0;
    run.distanceMeters = 0;
    run.elapsedSec = 0;
    run.peakKmh = 120;
    run.nearMissCount = 0;
    run.comboCount = 0;
    run.comboTimer = 0;
    run.coinStreak = 0;
    run.coinStreakTimer = 0;
    run.roadSpeed = 390;
    run.nitro = 100;
    run.nitroTrail = 100;
    run.lastNitroStep = -1;
    run.lastNitroTrailStep = -1;
    run.nitroActive = false;
    run.shieldActive = false;
    run.invulnTimer = 0;
    run.magnetTimer = 0;
    run.doubleTimer = 0;
    // Opening 2.2s calm stretch ensures player survives initial seconds without input
    run.spawnTimer = 2.1;
    run.coinTimer = 0.85;
    run.powerupTimer = 7.5;
    run.hitstop = 0;
    run.hitFlash = 0;
    run.trauma = 0;
    run.crashSequence = 0;
    run.isCrashing = false;
    run.bannerTimer = 0;
    dom.hudBanner.hidden = true;

    run.currentEnv = ENVIRONMENTS[saveData.selectedEnv] || ENVIRONMENTS.coast;
    run.obstacles = [];
    run.coins = [];
    run.powerups = [];
    run.popups = [];

    run.player.x = getLaneCenterX(1) - run.player.w / 2;
    run.player.y = Math.round(viewHeight * 0.74);
    run.player.vx = 0;
    run.player.vy = 0;
    run.player.tilt = 0;
    run.player.scaleX = 1;
    run.player.scaleY = 1;

    dom.hudBest.textContent = saveData.highScore.toLocaleString();
    updateHud(true);

    setGameState('playing');
    sound.startEngine();
    showBanner(run.currentEnv.name);
  }

  function pauseGame() {
    if (gameState !== 'playing' || run.isCrashing) return;
    clearInputs();
    dom.pauseScore.textContent = Math.round(run.score).toLocaleString();
    dom.pauseBest.textContent = Math.max(saveData.highScore, Math.round(run.score)).toLocaleString();
    dom.pauseCoins.textContent = run.runCoins.toLocaleString();
    setGameState('paused');
    sound.playUiClick();
  }

  function resumeGame() {
    if (gameState !== 'paused') return;
    if (document.activeElement && typeof document.activeElement.blur === 'function') {
      document.activeElement.blur();
    }
    clearInputs();
    setGameState('playing');
    sound.startEngine();
    sound.playUiClick();
  }

  function returnToTitle() {
    clearInputs();
    run.currentEnv = ENVIRONMENTS[saveData.selectedEnv] || ENVIRONMENTS.coast;
    seedAmbientTitleTraffic();
    syncTitleUi();
    setGameState('title');
    sound.playUiClick();
  }

  function finalizeGameOver() {
    const finalScore = Math.round(run.score);
    const isNewRecord = finalScore > saveData.highScore;
    if (isNewRecord) {
      saveData.highScore = finalScore;
    }
    saveData.coins += run.runCoins;
    persistSave(saveData);

    dom.gameoverRecord.hidden = !isNewRecord;
    dom.overScore.textContent = finalScore.toLocaleString();
    dom.overBest.textContent = saveData.highScore.toLocaleString();
    dom.overCoins.textContent = `+${run.runCoins.toLocaleString()}`;
    dom.overSpeed.textContent = `${Math.round(run.peakKmh)} km/h`;
    dom.overSummary.textContent = `Distance ${Math.round(run.distanceMeters).toLocaleString()}m · Near Misses ${run.nearMissCount} · Bank ${saveData.coins.toLocaleString()} coins`;

    syncTitleUi();
    setGameState('gameover');
  }

  // ==========================================================================
  // 7. SPAWNING LOGIC (Traffic Archetypes, Coins, Power-Ups)
  // ==========================================================================

  function addPopup(x, y, text, color) {
    run.popups.push({
      x,
      y,
      text,
      color: color || '#ffffff',
      life: 0.95,
      maxLife: 0.95,
    });
  }

  function spawnTrafficEntity(diff) {
    const spawnY = -140;
    const minGap = Math.max(175, run.player.h * 2.15);
    const lane = pickSafeTrafficLane(run.obstacles, LANE_COUNT, spawnY, minGap);
    if (lane < 0) return;

    // During opening 3.2 seconds, keep the player's starting lane (lane 1) clear
    if (run.elapsedSec < 3.2 && lane === 1) {
      return;
    }

    const roll = Math.random();
    let type = 'sedan';
    if (roll < diff.hazardChance) {
      type = 'barrier';
    } else if (roll < diff.hazardChance + diff.laneChangeChance) {
      type = 'coupe';
    } else if (roll < diff.hazardChance + diff.laneChangeChance + 0.22) {
      type = 'truck';
    }

    const baseW = run.player.w;
    const baseH = run.player.h;
    const palette = ENEMY_PALETTES[Math.floor(Math.random() * ENEMY_PALETTES.length)];

    let w = baseW;
    let h = baseH;
    let relativeSpeed = 0.56 + Math.random() * 0.16;

    if (type === 'truck') {
      w = Math.round(baseW * 1.12);
      h = Math.round(baseH * 1.62);
      relativeSpeed = 0.44 + Math.random() * 0.08;
    } else if (type === 'coupe') {
      w = Math.round(baseW * 0.96);
      h = Math.round(baseH * 0.96);
      relativeSpeed = 0.65 + Math.random() * 0.12;
    } else if (type === 'barrier') {
      w = Math.round(roadGeometry.laneWidth * 0.7);
      h = Math.round(baseW * 0.62);
      relativeSpeed = 0; // Stationary on road surface
    }

    const x = getLaneCenterX(lane) - w / 2;

    run.obstacles.push({
      type,
      lane,
      targetLane: -1,
      laneChangeState: 'idle', // 'idle' | 'telegraph' | 'shifting' | 'done'
      telegraphTimer: 0,
      shiftDir: 0,
      x,
      y: spawnY - h * 0.3,
      w,
      h,
      relativeSpeed,
      palette,
      nearMissed: false,
      hitFlash: 0,
    });
  }

  function spawnCoinLine() {
    const lane = Math.floor(Math.random() * LANE_COUNT);
    const count = 3 + Math.floor(Math.random() * 4);
    const isBonusGemRow = Math.random() < 0.16;
    const centerX = getLaneCenterX(lane);

    for (let i = 0; i < count; i++) {
      const isGem = isBonusGemRow && i === count - 1;
      run.coins.push({
        x: centerX,
        y: -50 - i * 54,
        radius: isGem ? 15 : 13,
        value: isGem ? 5 : 1,
        points: isGem ? 120 : 25,
        kind: isGem ? 'gem' : 'coin',
        phase: i * 0.6,
      });
    }
  }

  function spawnPowerup() {
    const lane = Math.floor(Math.random() * LANE_COUNT);
    const types = ['shield', 'magnet', 'double', 'nitro'];
    const kind = types[Math.floor(Math.random() * types.length)];
    run.powerups.push({
      x: getLaneCenterX(lane),
      y: -60,
      radius: 19,
      kind,
      phase: 0,
    });
  }

  // ==========================================================================
  // 8. SIMULATION UPDATE LOOP (Clamped dt + Hitstop + Juice)
  // ==========================================================================

  function updateTitleAmbient(dt) {
    const speed = 260;
    run.roadScroll = (run.roadScroll + speed * dt) % 120;
    run.currentEnv = ENVIRONMENTS[saveData.selectedEnv] || ENVIRONMENTS.coast;

    for (let i = 0; i < run.props.length; i++) {
      const p = run.props[i];
      p.y += speed * dt;
      if (p.y > viewHeight + 90) {
        p.y -= viewHeight + 220;
      }
    }

    // Gentle heroic cruise for player car on title screen
    const targetX = getLaneCenterX(1) - run.player.w / 2 + Math.sin(performance.now() * 0.0011) * 14;
    run.player.x += (targetX - run.player.x) * Math.min(1, dt * 4);
    run.player.y = Math.round(viewHeight * 0.74);
    run.player.tilt = Math.cos(performance.now() * 0.0011) * 0.04;

    for (let i = 0; i < run.ambientCars.length; i++) {
      const car = run.ambientCars[i];
      car.x = getLaneCenterX(car.lane) - car.w / 2;
      car.y += car.speed * dt;
      if (car.y > viewHeight + 120) {
        car.y = -130;
      }
    }
  }

  function updatePlaying(dt) {
    // Tick visual trauma, flash, and banner in real dt
    if (run.hitFlash > 0) run.hitFlash = Math.max(0, run.hitFlash - dt);
    if (run.trauma > 0) run.trauma = Math.max(0, run.trauma - dt * 1.9);
    if (run.bannerTimer > 0) {
      run.bannerTimer -= dt;
      if (run.bannerTimer <= 0) {
        dom.hudBanner.hidden = true;
      }
    }

    particles.update(dt);
    for (let i = run.popups.length - 1; i >= 0; i--) {
      const pop = run.popups[i];
      pop.life -= dt;
      pop.y -= 54 * dt;
      if (pop.life <= 0) run.popups.splice(i, 1);
    }

    // Crash beat before presenting Game Over modal
    if (run.isCrashing) {
      run.crashSequence -= dt;
      if (run.crashSequence <= 0) {
        run.isCrashing = false;
        finalizeGameOver();
      }
      return;
    }

    // Hitstop freeze frame (physics pause while shake & sparks continue)
    if (run.hitstop > 0) {
      run.hitstop -= dt;
      return;
    }

    const carSpec = getCarById(saveData.selectedCar);
    run.elapsedSec += dt;

    const diff = computeDifficulty(run.score, run.elapsedSec);

    // Nitro update
    const wasNitro = run.nitroActive;
    const nitroResult = updateNitro(
      run.nitro,
      wasNitro,
      input.nitro,
      dt,
      carSpec.nitroEfficiency
    );
    run.nitro = nitroResult.nitro;
    run.nitroActive = nitroResult.active;
    run.nitroTrail += (run.nitro - run.nitroTrail) * Math.min(1, dt * 4.5);
    if (run.nitroActive && !wasNitro) {
      sound.playNitroStart();
      run.player.scaleX = 0.88;
      run.player.scaleY = 1.14;
      run.trauma = Math.min(1, run.trauma + 0.16);
    }

    // Timers
    if (run.invulnTimer > 0) run.invulnTimer = Math.max(0, run.invulnTimer - dt);
    if (run.magnetTimer > 0) run.magnetTimer = Math.max(0, run.magnetTimer - dt);
    if (run.doubleTimer > 0) run.doubleTimer = Math.max(0, run.doubleTimer - dt);
    if (run.comboTimer > 0) {
      run.comboTimer -= dt;
      if (run.comboTimer <= 0) run.comboCount = 0;
    }
    if (run.coinStreakTimer > 0) {
      run.coinStreakTimer -= dt;
      if (run.coinStreakTimer <= 0) run.coinStreak = 0;
    }

    // Highway speed calculation
    const accelOffset = (input.up ? 105 : 0) - (input.down ? 125 : 0);
    const nitroBoost = run.nitroActive ? 310 : 0;
    const targetSpeed = Math.max(
      240,
      diff.baseRoadSpeed * carSpec.speedBonus + accelOffset + nitroBoost
    );
    run.roadSpeed += (targetSpeed - run.roadSpeed) * Math.min(1, dt * 6.5);

    const kmh = Math.round(run.roadSpeed * 0.34);
    if (kmh > run.peakKmh) run.peakKmh = kmh;
    sound.updateEngine(Math.min(1, (run.roadSpeed - 240) / 760), run.nitroActive);

    const distPx = run.roadSpeed * dt;
    run.roadScroll = (run.roadScroll + distPx) % 120;
    run.distanceMeters += distPx * 0.045;
    run.score += calculateScoreGain(distPx, run.nitroActive, run.doubleTimer > 0);

    // Dynamic road environment cycling every 1500 score points
    const nextEnv = getEnvironmentForScore(saveData.selectedEnv, run.score);
    if (nextEnv.id !== run.currentEnv.id) {
      run.currentEnv = nextEnv;
      showBanner(`Entering ${nextEnv.name}`);
      sound.playPowerup();
    }

    // Player movement with snappy acceleration & smooth tilt
    const steerInput = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    const vertInput = (input.down ? 1 : 0) - (input.up ? 1 : 0);
    const maxSteerSpeed = (390 + roadGeometry.laneWidth * 1.1) * carSpec.handlingBonus;
    const maxVertSpeed = 300 * carSpec.handlingBonus;

    run.player.vx += (steerInput * maxSteerSpeed - run.player.vx) * Math.min(1, dt * 15);
    run.player.vy += (vertInput * maxVertSpeed - run.player.vy) * Math.min(1, dt * 12);

    run.player.x += run.player.vx * dt;
    run.player.y += run.player.vy * dt;

    const minX = roadGeometry.x + 8;
    const maxX = roadGeometry.x + roadGeometry.width - run.player.w - 8;
    const minY = Math.round(viewHeight * 0.22);
    const maxY = Math.round(viewHeight * 0.85) - run.player.h;

    if (run.player.x < minX) {
      run.player.x = minX;
      run.player.vx = 0;
    } else if (run.player.x > maxX) {
      run.player.x = maxX;
      run.player.vx = 0;
    }
    if (run.player.y < minY) {
      run.player.y = minY;
      run.player.vy = 0;
    } else if (run.player.y > maxY) {
      run.player.y = maxY;
      run.player.vy = 0;
    }

    const targetTilt = (run.player.vx / maxSteerSpeed) * 0.16;
    run.player.tilt += (targetTilt - run.player.tilt) * Math.min(1, dt * 14);
    run.player.scaleX += (1 - run.player.scaleX) * Math.min(1, dt * 10);
    run.player.scaleY += (1 - run.player.scaleY) * Math.min(1, dt * 10);

    // Exhaust particles (richer during nitro)
    if (run.nitroActive || Math.random() < 0.35) {
      const px = run.player.x + run.player.w * 0.5;
      const py = run.player.y + run.player.h;
      const offset = run.player.w * 0.22;
      if (run.nitroActive) {
        particles.emit(
          px - offset + (Math.random() - 0.5) * 4,
          py,
          (Math.random() - 0.5) * 24,
          220 + Math.random() * 140,
          5 + Math.random() * 3,
          0.22,
          Math.random() < 0.5 ? '#38e8ff' : '#ffb82e',
          'circle'
        );
        particles.emit(
          px + offset + (Math.random() - 0.5) * 4,
          py,
          (Math.random() - 0.5) * 24,
          220 + Math.random() * 140,
          5 + Math.random() * 3,
          0.22,
          Math.random() < 0.5 ? '#ffb82e' : '#ff5252',
          'circle'
        );
      } else {
        particles.emit(
          px + (Math.random() < 0.5 ? -offset : offset),
          py + 2,
          (Math.random() - 0.5) * 16,
          90 + Math.random() * 40,
          3.5,
          0.26,
          'rgba(226, 232, 240, 0.45)',
          'circle'
        );
      }
    }

    // Update roadside scenery
    for (let i = 0; i < run.props.length; i++) {
      const p = run.props[i];
      p.y += distPx;
      if (p.y > viewHeight + 90) {
        p.y -= viewHeight + 220;
      }
    }

    // Spawners
    run.spawnTimer -= dt;
    if (run.spawnTimer <= 0) {
      spawnTrafficEntity(diff);
      run.spawnTimer = diff.spawnInterval * (0.85 + Math.random() * 0.3);
    }

    run.coinTimer -= dt;
    if (run.coinTimer <= 0) {
      spawnCoinLine();
      run.coinTimer = 1.9 + Math.random() * 1.4;
    }

    run.powerupTimer -= dt;
    if (run.powerupTimer <= 0) {
      spawnPowerup();
      run.powerupTimer = 10 + Math.random() * 6;
    }

    // Update traffic & check collisions / near misses
    for (let i = run.obstacles.length - 1; i >= 0; i--) {
      const obs = run.obstacles[i];
      const obsSpeed = obs.type === 'barrier' ? run.roadSpeed : run.roadSpeed * obs.relativeSpeed;
      obs.y += obsSpeed * dt;

      // Lane-switcher coupe telegraph & smooth shift
      if (obs.type === 'coupe') {
        if (obs.laneChangeState === 'idle' && obs.y > 40 && obs.y < viewHeight * 0.42) {
          const candidates = [];
          if (obs.lane > 0) candidates.push(obs.lane - 1);
          if (obs.lane < LANE_COUNT - 1) candidates.push(obs.lane + 1);
          // Only shift into a lane that isn't occupied nearby
          const clearLane = candidates.find(
            (cand) =>
              !run.obstacles.some(
                (other) =>
                  other !== obs &&
                  (other.lane === cand || other.targetLane === cand) &&
                  Math.abs(other.y - obs.y) < 170
              )
          );
          if (typeof clearLane === 'number') {
            obs.targetLane = clearLane;
            obs.shiftDir = clearLane > obs.lane ? 1 : -1;
            obs.laneChangeState = 'telegraph';
            obs.telegraphTimer = 0.62;
            sound.playLaneWarning();
          } else {
            obs.laneChangeState = 'done';
          }
        } else if (obs.laneChangeState === 'telegraph') {
          obs.telegraphTimer -= dt;
          if (obs.telegraphTimer <= 0) {
            obs.laneChangeState = 'shifting';
          }
        } else if (obs.laneChangeState === 'shifting') {
          const destX = getLaneCenterX(obs.targetLane) - obs.w / 2;
          const step = roadGeometry.laneWidth * 1.8 * dt;
          if (Math.abs(destX - obs.x) <= step) {
            obs.x = destX;
            obs.lane = obs.targetLane;
            obs.targetLane = -1;
            obs.laneChangeState = 'done';
          } else {
            obs.x += Math.sign(destX - obs.x) * step;
          }
        }
      }

      // Collision check
      if (run.invulnTimer <= 0 && checkRectCollision(run.player, obs, 0.14)) {
        if (run.shieldActive) {
          run.shieldActive = false;
          run.invulnTimer = 1.25;
          run.hitstop = 0.045;
          run.hitFlash = 0.09;
          run.trauma = 0.55;
          sound.playShieldBreak();
          particles.burst(
            obs.x + obs.w / 2,
            obs.y + obs.h / 2,
            24,
            ['#38e8ff', '#a5f3fc', '#ffffff', '#ffb82e'],
            90,
            340,
            3,
            7,
            0.25,
            0.55
          );
          addPopup(run.player.x + run.player.w / 2, run.player.y - 12, 'SHIELD SAVED!', '#38e8ff');
          run.obstacles.splice(i, 1);
          continue;
        } else {
          // Crash -> Hitstop + sparks + brief beat -> Game Over
          run.isCrashing = true;
          run.crashSequence = 0.46;
          run.hitFlash = 0.12;
          run.trauma = 0.95;
          sound.stopEngine();
          sound.playCrash();
          particles.burst(
            run.player.x + run.player.w / 2,
            run.player.y + run.player.h * 0.3,
            34,
            ['#ff3b4e', '#ffb82e', '#ffffff', '#fb923c', '#94a3b8'],
            80,
            420,
            4,
            10,
            0.3,
            0.75
          );
          return;
        }
      }

      // Near-miss bonus check (passing closely beside traffic)
      if (!obs.nearMissed && obs.y > run.player.y + run.player.h * 0.45) {
        const horizDist = Math.abs(
          obs.x + obs.w * 0.5 - (run.player.x + run.player.w * 0.5)
        );
        const closeThreshold = (obs.w + run.player.w) * 0.5 + roadGeometry.laneWidth * 0.42;
        if (horizDist < closeThreshold) {
          obs.nearMissed = true;
          run.nearMissCount += 1;
          run.comboCount = Math.min(8, run.comboCount + 1);
          run.comboTimer = 3.2;
          const mult = run.doubleTimer > 0 ? 2 : 1;
          const bonus = 40 * run.comboCount * mult;
          run.score += bonus;
          run.nitro = Math.min(100, run.nitro + 9);
          sound.playNearMiss();
          addPopup(
            run.player.x + run.player.w * 0.5,
            run.player.y - 10,
            `NEAR MISS +${bonus}`,
            '#2ee58d'
          );
          particles.burst(
            run.player.x + run.player.w * 0.5,
            run.player.y + run.player.h * 0.4,
            6,
            ['#2ee58d', '#ffffff'],
            60,
            160,
            2.5,
            4.5,
            0.18,
            0.35
          );
        } else {
          obs.nearMissed = true;
        }
      }

      if (obs.y > viewHeight + 180) {
        run.obstacles.splice(i, 1);
      }
    }

    // Update coins & magnet attraction
    const playerCenterX = run.player.x + run.player.w * 0.5;
    const playerCenterY = run.player.y + run.player.h * 0.5;

    for (let i = run.coins.length - 1; i >= 0; i--) {
      const c = run.coins[i];
      c.phase += dt * 7;
      c.y += run.roadSpeed * 0.82 * dt;

      if (run.magnetTimer > 0) {
        const dx = playerCenterX - c.x;
        const dy = playerCenterY - c.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 240 && dist > 1) {
          const pull = 620 * dt;
          c.x += (dx / dist) * pull;
          c.y += (dy / dist) * pull;
        }
      }

      const hitDist = Math.hypot(playerCenterX - c.x, playerCenterY - c.y);
      if (hitDist < run.player.w * 0.55 + c.radius) {
        run.runCoins += c.value;
        const mult = run.doubleTimer > 0 ? 2 : 1;
        const pts = c.points * mult;
        run.score += pts;
        run.nitro = Math.min(100, run.nitro + (c.kind === 'gem' ? 14 : 4));
        run.coinStreak += 1;
        run.coinStreakTimer = 1.4;
        if (c.kind === 'gem') {
          sound.playBonusGem();
          addPopup(c.x, c.y - 10, `BONUS +${pts}`, '#2ee58d');
          particles.burst(c.x, c.y, 12, ['#2ee58d', '#a7f3d0', '#ffffff'], 60, 210, 3, 6, 0.2, 0.45);
        } else {
          sound.playCoin(run.coinStreak);
          particles.burst(c.x, c.y, 6, ['#ffb82e', '#fef08a', '#ffffff'], 50, 150, 2.5, 5, 0.16, 0.34);
        }
        run.coins.splice(i, 1);
        continue;
      }

      if (c.y > viewHeight + 60) {
        run.coins.splice(i, 1);
      }
    }

    // Update power-ups
    for (let i = run.powerups.length - 1; i >= 0; i--) {
      const pu = run.powerups[i];
      pu.phase += dt * 4.5;
      pu.y += run.roadSpeed * 0.72 * dt;

      const dist = Math.hypot(playerCenterX - pu.x, playerCenterY - pu.y);
      if (dist < run.player.w * 0.55 + pu.radius) {
        sound.playPowerup();
        if (pu.kind === 'shield') {
          run.shieldActive = true;
          addPopup(pu.x, pu.y - 12, 'SHIELD READY', '#38e8ff');
          particles.burst(pu.x, pu.y, 14, ['#38e8ff', '#ffffff'], 80, 220, 3, 6, 0.22, 0.5);
        } else if (pu.kind === 'magnet') {
          run.magnetTimer = 9.0;
          addPopup(pu.x, pu.y - 12, 'COIN MAGNET', '#ff4fa8');
          particles.burst(pu.x, pu.y, 14, ['#ff4fa8', '#fbcfe8', '#ffffff'], 80, 220, 3, 6, 0.22, 0.5);
        } else if (pu.kind === 'double') {
          run.doubleTimer = 10.0;
          addPopup(pu.x, pu.y - 12, '2X SCORE', '#2ee58d');
          particles.burst(pu.x, pu.y, 14, ['#2ee58d', '#a7f3d0', '#ffffff'], 80, 220, 3, 6, 0.22, 0.5);
        } else if (pu.kind === 'nitro') {
          run.nitro = Math.min(100, run.nitro + 60);
          addPopup(pu.x, pu.y - 12, 'NITRO +60%', '#ffb82e');
          particles.burst(pu.x, pu.y, 14, ['#ffb82e', '#fef08a', '#ffffff'], 80, 220, 3, 6, 0.22, 0.5);
        }
        run.powerups.splice(i, 1);
        continue;
      }

      if (pu.y > viewHeight + 80) {
        run.powerups.splice(i, 1);
      }
    }

    updateHud(false);
  }

  function updateHud(force) {
    const roundedScore = Math.round(run.score);
    if (force || roundedScore !== run.displayScore) {
      run.displayScore = roundedScore;
      dom.hudScore.textContent = roundedScore.toLocaleString();
      const liveBest = Math.max(saveData.highScore, roundedScore);
      dom.hudBest.textContent = liveBest.toLocaleString();
    }

    if (force || run.runCoins !== run.displayCoins) {
      run.displayCoins = run.runCoins;
      dom.hudCoins.textContent = run.runCoins.toLocaleString();
    }

    const kmh = Math.round(run.roadSpeed * 0.34);
    if (force || kmh !== run.displaySpeed) {
      run.displaySpeed = kmh;
      dom.hudSpeed.textContent = String(kmh);
    }

    const diff = computeDifficulty(run.score, run.elapsedSec);
    if (force || diff.tier !== run.displayTier) {
      run.displayTier = diff.tier;
      dom.hudDifficulty.textContent = `Tier ${diff.tier}`;
    }

    if (force || run.currentEnv.id !== run.displayEnvId) {
      run.displayEnvId = run.currentEnv.id;
      dom.hudEnv.textContent = run.currentEnv.name;
    }

    if (run.comboCount > 0 && run.comboTimer > 0) {
      dom.hudComboWrap.hidden = false;
      dom.hudCombo.textContent = `Near Miss x${run.comboCount}`;
    } else {
      dom.hudComboWrap.hidden = true;
    }

    const nitroStep = Math.round(Math.max(0, Math.min(100, run.nitro)) * 2);
    if (force || nitroStep !== run.lastNitroStep) {
      run.lastNitroStep = nitroStep;
      const nitroRatio = nitroStep / 200;
      dom.nitroFill.style.transform = `scaleX(${nitroRatio.toFixed(3)})`;
      dom.nitroProgress.setAttribute('aria-valuenow', String(Math.round(run.nitro)));
    }
    const trailStep = Math.round(Math.max(0, Math.min(100, run.nitroTrail)) * 2);
    if (force || trailStep !== run.lastNitroTrailStep) {
      run.lastNitroTrailStep = trailStep;
      dom.nitroTrail.style.transform = `scaleX(${(trailStep / 200).toFixed(3)})`;
    }
    dom.nitroPanel.classList.toggle('is-boosting', run.nitroActive);

    dom.puShield.hidden = !run.shieldActive;
    dom.puMagnet.hidden = run.magnetTimer <= 0;
    if (run.magnetTimer > 0) {
      dom.puMagnetTime.textContent = `${run.magnetTimer.toFixed(1)}s`;
    }
    dom.puDouble.hidden = run.doubleTimer <= 0;
    if (run.doubleTimer > 0) {
      dom.puDoubleTime.textContent = `${run.doubleTimer.toFixed(1)}s`;
    }
  }

  // ==========================================================================
  // 9. ARCADE CANVAS RENDERER
  // ==========================================================================

  function drawRoundedRect(x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
    ctx.lineTo(x + w, y + h - rad);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    ctx.lineTo(x + rad, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
    ctx.lineTo(x, y + rad);
    ctx.quadraticCurveTo(x, y, x + rad, y);
    ctx.closePath();
  }

  function drawHighwayBackdrop(env) {
    const { x: rx, width: rw, laneWidth, kerbWidth } = roadGeometry;

    // 1. Roadside terrain base with subtle scrolling bands
    ctx.fillStyle = env.shoulderA;
    ctx.fillRect(0, 0, viewWidth, viewHeight);

    const bandH = 60;
    const offset = run.roadScroll % (bandH * 2);
    ctx.fillStyle = env.shoulderB;
    for (let y = -bandH * 2 + offset; y < viewHeight + bandH; y += bandH * 2) {
      ctx.fillRect(0, y, rx, bandH);
      ctx.fillRect(rx + rw, y, viewWidth - (rx + rw), bandH);
    }

    // Scenic outer terrain strips with biome-specific depth textures on wide viewports
    if (rx > 110) {
      const leftW = Math.max(0, rx - 92);
      const rightX = rx + rw + 92;
      const rightW = Math.max(0, viewWidth - rightX);
      ctx.fillStyle = env.oceanStrip;
      ctx.fillRect(0, 0, leftW, viewHeight);
      ctx.fillRect(rightX, 0, rightW, viewHeight);

      // Subtle biome-native scrolling texture bands on outer vistas
      const vistaStep = 90;
      const vistaOff = run.roadScroll % vistaStep;
      if (env.id === 'coast') {
        // Coastal shoreline foam & wave glints
        ctx.fillStyle = 'rgba(224, 242, 254, 0.16)';
        ctx.fillRect(leftW - 5, 0, 5, viewHeight);
        ctx.fillRect(rightX, 0, 5, viewHeight);
        for (let y = -vistaStep + vistaOff; y < viewHeight + vistaStep; y += vistaStep) {
          ctx.fillRect(Math.max(16, leftW - 74), y, 42, 4);
          ctx.fillRect(rightX + 26, y + 36, 42, 4);
        }
      } else if (env.id === 'metro') {
        // Illuminated city blocks & neon window strips
        for (let y = -vistaStep + vistaOff; y < viewHeight + vistaStep; y += vistaStep) {
          ctx.fillStyle = 'rgba(10, 15, 30, 0.55)';
          ctx.fillRect(16, y, Math.max(0, leftW - 34), 64);
          ctx.fillRect(rightX + 18, y + 24, Math.max(0, rightW - 34), 64);
          ctx.fillStyle = 'rgba(56, 232, 255, 0.24)';
          ctx.fillRect(26, y + 12, Math.max(0, leftW - 54), 4);
          ctx.fillStyle = 'rgba(255, 79, 168, 0.24)';
          ctx.fillRect(rightX + 28, y + 38, Math.max(0, rightW - 54), 4);
        }
      } else if (env.id === 'canyon') {
        // Layered rocky cliff ledges
        ctx.fillStyle = 'rgba(226, 232, 240, 0.08)';
        for (let y = -vistaStep + vistaOff; y < viewHeight + vistaStep; y += vistaStep) {
          ctx.fillRect(0, y, leftW - 14, 18);
          ctx.fillRect(rightX + 14, y + 40, rightW, 18);
        }
      } else {
        // Desert sandstone dune ripples
        ctx.fillStyle = 'rgba(255, 224, 130, 0.14)';
        for (let y = -vistaStep + vistaOff; y < viewHeight + vistaStep; y += vistaStep) {
          ctx.fillRect(12, y, Math.max(0, leftW - 28), 7);
          ctx.fillRect(rightX + 16, y + 42, Math.max(0, rightW - 28), 7);
        }
      }
    }

    // 2. Racing rumble-strip curbs
    const kerbSeg = 30;
    const kerbOff = run.roadScroll % (kerbSeg * 2);
    for (let y = -kerbSeg * 2 + kerbOff; y < viewHeight + kerbSeg; y += kerbSeg) {
      const idx = Math.floor((y - kerbOff) / kerbSeg);
      ctx.fillStyle = Math.abs(idx) % 2 === 0 ? env.kerbA : env.kerbB;
      ctx.fillRect(rx - kerbWidth, y, kerbWidth, kerbSeg + 1);
      ctx.fillRect(rx + rw, y, kerbWidth, kerbSeg + 1);
    }

    // 3. Asphalt highway surface with subtle lane shading
    ctx.fillStyle = env.roadMain;
    ctx.fillRect(rx, 0, rw, viewHeight);
    ctx.fillStyle = env.roadCenterTint;
    ctx.fillRect(rx + laneWidth, 0, laneWidth * 2, viewHeight);

    // Subtle tire wear tracks per lane
    ctx.fillStyle = 'rgba(0, 0, 0, 0.12)';
    for (let lane = 0; lane < LANE_COUNT; lane++) {
      const cx = rx + (lane + 0.5) * laneWidth;
      ctx.fillRect(cx - laneWidth * 0.22, 0, 8, viewHeight);
      ctx.fillRect(cx + laneWidth * 0.22 - 8, 0, 8, viewHeight);
    }

    // 4. Crisp solid outer shoulder lines
    ctx.fillStyle = env.edgeLine;
    ctx.fillRect(rx + 4, 0, 4, viewHeight);
    ctx.fillRect(rx + rw - 8, 0, 4, viewHeight);

    // 5. Scrolling dashed lane dividers
    const dashStep = 60;
    const dashLen = 32;
    const dashOff = run.roadScroll % dashStep;
    ctx.fillStyle = env.laneDash;
    for (let lane = 1; lane < LANE_COUNT; lane++) {
      const lx = rx + lane * laneWidth - 2.5;
      for (let y = -dashStep + dashOff; y < viewHeight + dashStep; y += dashStep) {
        ctx.fillRect(lx, y, 5, dashLen);
      }
    }

    // 6. Roadside environment props (palms, metro streetlights, pines, cacti)
    drawRoadsideProps(env);

    // 7. Subtle atmosphere tint
    ctx.fillStyle = env.ambientSky;
    ctx.fillRect(0, 0, viewWidth, viewHeight);
  }

  function drawRoadsideProps(env) {
    const { x: rx, width: rw, kerbWidth } = roadGeometry;
    for (let i = 0; i < run.props.length; i++) {
      const p = run.props[i];
      const px =
        p.side < 0 ? rx - kerbWidth - p.offset : rx + rw + kerbWidth + p.offset;
      if (px < -40 || px > viewWidth + 40) continue;

      ctx.save();
      ctx.translate(px, p.y);
      ctx.scale(p.scale, p.scale);

      if (env.propType === 'palm') {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.26)';
        ctx.beginPath();
        ctx.ellipse(8, 8, 22, 16, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#15803d';
        for (let f = 0; f < 6; f++) {
          ctx.save();
          ctx.rotate((f * Math.PI) / 3);
          ctx.beginPath();
          ctx.ellipse(14, 0, 16, 5.5, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        ctx.fillStyle = '#78350f';
        ctx.beginPath();
        ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
        ctx.fill();
      } else if (env.propType === 'lamp') {
        const dir = p.side < 0 ? 1 : -1;
        ctx.fillStyle = 'rgba(56, 232, 255, 0.14)';
        ctx.beginPath();
        ctx.arc(dir * 18, 0, 32, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#334155';
        ctx.fillRect(-3, -3, 6, 6);
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(dir * 18, 0);
        ctx.stroke();
        ctx.fillStyle = '#38e8ff';
        ctx.beginPath();
        ctx.arc(dir * 18, 0, 5, 0, Math.PI * 2);
        ctx.fill();
      } else if (env.propType === 'pine') {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
        ctx.beginPath();
        ctx.arc(6, 7, 19, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#14532d';
        ctx.beginPath();
        ctx.arc(0, 0, 18, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#166534';
        ctx.beginPath();
        ctx.arc(-2, -2, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#22c55e';
        ctx.beginPath();
        ctx.arc(-3, -3, 6, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Desert cactus & sandstone rock
        ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
        ctx.beginPath();
        ctx.ellipse(5, 6, 13, 10, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#2f855a';
        ctx.beginPath();
        ctx.arc(0, 0, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(-9, -3, 5, 0, Math.PI * 2);
        ctx.arc(9, 2, 5, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }
  }

  function drawCarSprite(x, y, w, h, options) {
    const {
      bodyColor,
      trimColor,
      cabinColor,
      tilt = 0,
      scaleX = 1,
      scaleY = 1,
      headlightAlpha = 0.16,
      isBraking = false,
      spoiler = 'street',
      blinkerDir = 0,
      blinkOn = false,
      isPlayer = false,
    } = options;

    ctx.save();
    ctx.translate(x + w * 0.5, y + h * 0.5);
    ctx.rotate(tilt);
    ctx.scale(scaleX, scaleY);

    const hw = w * 0.5;
    const hh = h * 0.5;

    // Headlight beam cones
    if (headlightAlpha > 0) {
      const grad = ctx.createLinearGradient(0, -hh, 0, -hh - h * 1.15);
      grad.addColorStop(0, `rgba(255, 248, 204, ${headlightAlpha})`);
      grad.addColorStop(1, 'rgba(255, 248, 204, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(-hw * 0.72, -hh + 2);
      ctx.lineTo(-hw * 1.35, -hh - h * 1.15);
      ctx.lineTo(hw * 1.35, -hh - h * 1.15);
      ctx.lineTo(hw * 0.72, -hh + 2);
      ctx.closePath();
      ctx.fill();
    }

    // Ground drop shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.38)';
    drawRoundedRect(-hw + 4, -hh + 6, w, h, 12);
    ctx.fill();

    // Rubber wheels
    const wheelW = Math.max(5, w * 0.14);
    const wheelH = h * 0.21;
    ctx.fillStyle = '#090d16';
    ctx.fillRect(-hw - wheelW * 0.5, -hh + h * 0.16, wheelW, wheelH);
    ctx.fillRect(hw - wheelW * 0.5, -hh + h * 0.16, wheelW, wheelH);
    ctx.fillRect(-hw - wheelW * 0.5, hh - h * 0.16 - wheelH, wheelW, wheelH);
    ctx.fillRect(hw - wheelW * 0.5, hh - h * 0.16 - wheelH, wheelW, wheelH);

    // Main sculpted chassis
    ctx.fillStyle = bodyColor;
    drawRoundedRect(-hw, -hh, w, h, 11);
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(7, 11, 20, 0.8)';
    ctx.stroke();

    // Racing stripe
    ctx.fillStyle = trimColor;
    ctx.fillRect(-w * 0.09, -hh + 3, w * 0.18, h - 6);

    // Glossy left highlight
    ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
    drawRoundedRect(-hw + 3, -hh + 4, w * 0.26, h - 8, 6);
    ctx.fill();

    // Windshield & cabin roof
    ctx.fillStyle = cabinColor || '#0f172a';
    drawRoundedRect(-hw + w * 0.16, -hh + h * 0.23, w * 0.68, h * 0.44, 7);
    ctx.fill();

    // Windshield glass specular reflection
    ctx.fillStyle = 'rgba(186, 230, 253, 0.34)';
    ctx.beginPath();
    ctx.moveTo(-hw + w * 0.2, -hh + h * 0.25);
    ctx.lineTo(hw - w * 0.2, -hh + h * 0.25);
    ctx.lineTo(hw - w * 0.26, -hh + h * 0.39);
    ctx.lineTo(-hw + w * 0.26, -hh + h * 0.39);
    ctx.closePath();
    ctx.fill();

    // Spoiler styling for player / performance cars
    if (spoiler === 'wing' || spoiler === 'hyper' || spoiler === 'gt') {
      ctx.fillStyle = spoiler === 'hyper' ? '#070b14' : trimColor;
      ctx.fillRect(-hw - 2, hh - 10, w + 4, 6);
    }

    // Headlights
    ctx.fillStyle = '#fff9d6';
    ctx.fillRect(-hw + 5, -hh + 2, w * 0.22, 4);
    ctx.fillRect(hw - 5 - w * 0.22, -hh + 2, w * 0.22, 4);

    // Taillights & brake flare
    ctx.fillStyle = isBraking ? '#ff1e3c' : '#d62839';
    ctx.fillRect(-hw + 5, hh - 5, w * 0.24, 4);
    ctx.fillRect(hw - 5 - w * 0.24, hh - 5, w * 0.24, 4);
    if (isBraking) {
      ctx.fillStyle = 'rgba(255, 40, 70, 0.45)';
      ctx.beginPath();
      ctx.arc(-hw + 10, hh + 2, 9, 0, Math.PI * 2);
      ctx.arc(hw - 10, hh + 2, 9, 0, Math.PI * 2);
      ctx.fill();
    }

    // Lane-switcher telegraph blinker
    if (blinkerDir !== 0 && blinkOn) {
      const bx = blinkerDir > 0 ? hw - 3 : -hw - 4;
      ctx.fillStyle = '#ffbe0b';
      ctx.beginPath();
      ctx.arc(bx + 3.5, -hh + 10, 6, 0, Math.PI * 2);
      ctx.arc(bx + 3.5, hh - 10, 6, 0, Math.PI * 2);
      ctx.fill();
    }

    // Active Shield dome or Magnet aura on player
    if (isPlayer && run.magnetTimer > 0) {
      const pulse = 0.5 + 0.5 * Math.sin(performance.now() * 0.01);
      ctx.strokeStyle = `rgba(255, 79, 168, ${0.35 + pulse * 0.35})`;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, hh + 14 + pulse * 6, 0, Math.PI * 2);
      ctx.stroke();
    }

    if (isPlayer && run.shieldActive) {
      const pulse = 0.5 + 0.5 * Math.sin(performance.now() * 0.008);
      ctx.fillStyle = 'rgba(56, 232, 255, 0.15)';
      ctx.strokeStyle = `rgba(56, 232, 255, ${0.65 + pulse * 0.3})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(0, 0, hw + 12, hh + 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();
  }

  function drawTruckSprite(obs) {
    const { x, y, w, h, palette } = obs;
    ctx.save();
    ctx.translate(x, y);

    // Shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
    drawRoundedRect(5, 7, w, h, 8);
    ctx.fill();

    // Tractor cab (front, facing up along the highway)
    ctx.fillStyle = palette.body;
    drawRoundedRect(4, 0, w - 8, h * 0.27, 8);
    ctx.fill();
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Cab headlights
    ctx.fillStyle = '#fff9d6';
    ctx.fillRect(7, 2, 8, 4);
    ctx.fillRect(w - 15, 2, 8, 4);

    // Cab windshield
    ctx.fillStyle = '#0f172a';
    drawRoundedRect(9, 7, w - 18, h * 0.1, 4);
    ctx.fill();

    // Cargo trailer (rear 71%)
    const tTop = h * 0.29;
    const tHeight = h * 0.71;
    ctx.fillStyle = '#f1f5f9';
    drawRoundedRect(1, tTop, w - 2, tHeight, 5);
    ctx.fill();
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.strokeStyle = 'rgba(71, 85, 105, 0.32)';
    for (let ry = tTop + 14; ry < h - 10; ry += 16) {
      ctx.beginPath();
      ctx.moveTo(6, ry);
      ctx.lineTo(w - 6, ry);
      ctx.stroke();
    }
    ctx.fillStyle = palette.body;
    ctx.fillRect(3, tTop + tHeight * 0.42, w - 6, 14);

    // Rear red marker lights
    ctx.fillStyle = '#ff3b4e';
    ctx.fillRect(5, h - 5, 10, 4);
    ctx.fillRect(w - 15, h - 5, 10, 4);

    ctx.restore();
  }

  function drawRoadBarrier(obs) {
    const { x, y, w, h } = obs;
    const pulse = Math.sin(performance.now() * 0.014) > 0;
    ctx.save();
    ctx.translate(x, y);

    // Shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.38)';
    drawRoundedRect(4, 6, w, h, 5);
    ctx.fill();

    // Chevron warning plank
    ctx.fillStyle = '#ffb82e';
    drawRoundedRect(0, 4, w, h - 8, 5);
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = '#111827';
    for (let sx = -h; sx < w + h; sx += 22) {
      ctx.beginPath();
      ctx.moveTo(sx, 0);
      ctx.lineTo(sx + 10, 0);
      ctx.lineTo(sx - 4, h);
      ctx.lineTo(sx - 14, h);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    ctx.strokeStyle = '#070b14';
    ctx.lineWidth = 2;
    drawRoundedRect(0, 4, w, h - 8, 5);
    ctx.stroke();

    // Flashing hazard beacons on both ends
    const beaconColor = pulse ? '#ff3b4e' : '#7f1d1d';
    ctx.fillStyle = beaconColor;
    ctx.beginPath();
    ctx.arc(8, h * 0.5, 5, 0, Math.PI * 2);
    ctx.arc(w - 8, h * 0.5, 5, 0, Math.PI * 2);
    ctx.fill();
    if (pulse) {
      ctx.fillStyle = 'rgba(255, 59, 78, 0.35)';
      ctx.beginPath();
      ctx.arc(8, h * 0.5, 11, 0, Math.PI * 2);
      ctx.arc(w - 8, h * 0.5, 11, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  function drawCoinsAndPowerups() {
    for (let i = 0; i < run.coins.length; i++) {
      const c = run.coins[i];
      const spin = Math.max(0.28, Math.abs(Math.cos(c.phase)));
      ctx.save();
      ctx.translate(c.x, c.y);

      if (c.kind === 'gem') {
        ctx.fillStyle = 'rgba(46, 229, 141, 0.25)';
        ctx.beginPath();
        ctx.arc(0, 0, c.radius + 6, 0, Math.PI * 2);
        ctx.fill();

        ctx.scale(spin, 1);
        ctx.fillStyle = '#2ee58d';
        ctx.strokeStyle = '#064e3b';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, -c.radius);
        ctx.lineTo(c.radius, 0);
        ctx.lineTo(0, c.radius);
        ctx.lineTo(-c.radius, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.scale(spin, 1);
        ctx.fillStyle = '#f59e0b';
        ctx.strokeStyle = '#451a03';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, c.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.arc(0, 0, c.radius * 0.66, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    for (let i = 0; i < run.powerups.length; i++) {
      const pu = run.powerups[i];
      const pulse = 1 + Math.sin(pu.phase) * 0.08;
      let ringColor = '#38e8ff';
      let label = 'S';
      if (pu.kind === 'magnet') {
        ringColor = '#ff4fa8';
        label = 'M';
      } else if (pu.kind === 'double') {
        ringColor = '#2ee58d';
        label = '2X';
      } else if (pu.kind === 'nitro') {
        ringColor = '#ffb82e';
        label = 'N';
      }

      ctx.save();
      ctx.translate(pu.x, pu.y);
      ctx.scale(pulse, pulse);

      ctx.fillStyle = 'rgba(7, 11, 20, 0.88)';
      ctx.strokeStyle = ringColor;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, pu.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = ringColor;
      ctx.font = "800 13px 'JetBrains Mono', monospace";
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, 0, 1);

      ctx.restore();
    }
  }

  function drawNitroSpeedLines() {
    if (!run.nitroActive) return;
    ctx.save();
    ctx.strokeStyle = 'rgba(56, 232, 255, 0.28)';
    ctx.lineWidth = 2;
    const t = performance.now() * 0.02;
    for (let i = 0; i < 12; i++) {
      const side = i % 2 === 0 ? 0 : 1;
      const lx =
        side === 0
          ? ((i * 53) % Math.max(40, roadGeometry.x))
          : roadGeometry.x + roadGeometry.width + ((i * 47) % Math.max(40, viewWidth - roadGeometry.x - roadGeometry.width));
      const ly = ((i * 130 + t * 38) % (viewHeight + 160)) - 80;
      ctx.beginPath();
      ctx.moveTo(lx, ly);
      ctx.lineTo(lx, ly + 72);
      ctx.stroke();
    }
    ctx.restore();
  }

  function renderFrame() {
    ctx.save();

    // Decaying trauma^2 camera shake
    if (run.trauma > 0.01) {
      const shake = run.trauma * run.trauma * 15;
      ctx.translate((Math.random() * 2 - 1) * shake, (Math.random() * 2 - 1) * shake);
    }

    drawHighwayBackdrop(run.currentEnv);

    const carSpec = getCarById(saveData.selectedCar);

    if (gameState === 'title') {
      // Draw ambient traffic cruising smoothly
      for (let i = 0; i < run.ambientCars.length; i++) {
        const c = run.ambientCars[i];
        drawCarSprite(c.x, c.y, c.w, c.h, {
          bodyColor: c.palette.body,
          trimColor: c.palette.trim,
          cabinColor: '#0f172a',
          headlightAlpha: run.currentEnv.headlightAlpha * 0.6,
        });
      }
      // Draw player's chosen car heroically
      drawCarSprite(run.player.x, run.player.y, run.player.w, run.player.h, {
        bodyColor: carSpec.bodyColor,
        trimColor: carSpec.trimColor,
        cabinColor: carSpec.cabinColor,
        tilt: run.player.tilt,
        spoiler: carSpec.spoiler,
        headlightAlpha: run.currentEnv.headlightAlpha,
      });
    } else {
      drawCoinsAndPowerups();

      const blinkOn = Math.floor(performance.now() / 120) % 2 === 0;
      for (let i = 0; i < run.obstacles.length; i++) {
        const obs = run.obstacles[i];
        if (obs.type === 'truck') {
          drawTruckSprite(obs);
        } else if (obs.type === 'barrier') {
          drawRoadBarrier(obs);
        } else {
          drawCarSprite(obs.x, obs.y, obs.w, obs.h, {
            bodyColor: obs.palette.body,
            trimColor: obs.palette.trim,
            cabinColor: '#0f172a',
            headlightAlpha: run.currentEnv.headlightAlpha * 0.7,
            spoiler: obs.type === 'coupe' ? 'gt' : 'street',
            blinkerDir:
              obs.laneChangeState === 'telegraph' || obs.laneChangeState === 'shifting'
                ? obs.shiftDir
                : 0,
            blinkOn,
          });
        }
      }

      // Draw player car (blink slightly during brief post-shield invulnerability)
      const invulnHide = run.invulnTimer > 0 && Math.floor(performance.now() / 70) % 2 === 0;
      if (!invulnHide) {
        drawCarSprite(run.player.x, run.player.y, run.player.w, run.player.h, {
          bodyColor: carSpec.bodyColor,
          trimColor: carSpec.trimColor,
          cabinColor: carSpec.cabinColor,
          tilt: run.player.tilt,
          scaleX: run.player.scaleX,
          scaleY: run.player.scaleY,
          spoiler: carSpec.spoiler,
          headlightAlpha: run.currentEnv.headlightAlpha + (run.nitroActive ? 0.1 : 0),
          isBraking: input.down,
          isPlayer: true,
        });
      }

      particles.draw(ctx);
      drawNitroSpeedLines();

      // Floating score / near-miss popups
      ctx.font = "800 15px 'JetBrains Mono', monospace";
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (let i = 0; i < run.popups.length; i++) {
        const pop = run.popups[i];
        ctx.globalAlpha = Math.max(0, pop.life / pop.maxLife);
        ctx.lineWidth = 4;
        ctx.strokeStyle = '#070b14';
        ctx.strokeText(pop.text, pop.x, pop.y);
        ctx.fillStyle = pop.color;
        ctx.fillText(pop.text, pop.x, pop.y);
      }
      ctx.globalAlpha = 1;
    }

    // Impact flash overlay
    if (run.hitFlash > 0) {
      ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(0.45, run.hitFlash * 4)})`;
      ctx.fillRect(0, 0, viewWidth, viewHeight);
    }

    ctx.restore();
  }

  // ==========================================================================
  // 10. MAIN REQUESTANIMATIONFRAME LOOP
  // ==========================================================================

  let lastFrameTime = performance.now();
  let needsStaticRender = true;

  function tick(now) {
    const rawDt = (now - lastFrameTime) / 1000;
    lastFrameTime = now;
    const dt = Math.min(Math.max(rawDt, 0), 0.05);

    const modalOpen = !dom.garageModal.hidden;
    if (gameState === 'title' && !modalOpen) {
      updateTitleAmbient(dt);
      renderFrame();
      needsStaticRender = false;
    } else if (gameState === 'playing') {
      updatePlaying(dt);
      renderFrame();
      needsStaticRender = false;
    } else if (needsStaticRender) {
      renderFrame();
      needsStaticRender = false;
    }

    window.requestAnimationFrame(tick);
  }

  // ==========================================================================
  // 11. INPUT LISTENERS (Keyboard, Touch, Pointer, Focus Hygiene)
  // ==========================================================================

  function syncKeyboardToInput() {
    input.left = keysHeld.has('ArrowLeft') || keysHeld.has('KeyA');
    input.right = keysHeld.has('ArrowRight') || keysHeld.has('KeyD');
    input.up = keysHeld.has('ArrowUp') || keysHeld.has('KeyW');
    input.down = keysHeld.has('ArrowDown') || keysHeld.has('KeyS');
    input.nitro =
      keysHeld.has('Space') || keysHeld.has('ShiftLeft') || keysHeld.has('ShiftRight');
  }

  window.addEventListener('keydown', (e) => {
    const code = e.code;

    // Prevent browser scrolling on game keys
    if (
      code === 'ArrowLeft' ||
      code === 'ArrowRight' ||
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'Space'
    ) {
      e.preventDefault();
    }

    // Close garage with Escape
    if (code === 'Escape' && !dom.garageModal.hidden) {
      closeGarage();
      return;
    }

    // Start handshake on Title Screen (Enter or Space)
    if (gameState === 'title' && dom.garageModal.hidden && (code === 'Enter' || code === 'Space')) {
      if (!e.repeat) startNewGame();
      return;
    }

    // Global Mute shortcut
    if (code === 'KeyM' && !e.repeat) {
      toggleMute();
      return;
    }

    // Pause / Resume shortcuts
    if ((code === 'KeyP' || code === 'Escape') && !e.repeat) {
      if (gameState === 'playing') {
        pauseGame();
      } else if (gameState === 'paused') {
        resumeGame();
      }
      return;
    }

    // Quick Restart shortcut
    if (code === 'KeyR' && !e.repeat && (gameState === 'playing' || gameState === 'paused' || gameState === 'gameover')) {
      startNewGame();
      return;
    }

    keysHeld.add(code);
    syncKeyboardToInput();
  });

  window.addEventListener('keyup', (e) => {
    keysHeld.delete(e.code);
    syncKeyboardToInput();
  });

  window.addEventListener('blur', clearInputs);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) clearInputs();
  });

  // Mobile-friendly pointer / touch buttons
  dom.touchButtons.forEach((btn) => {
    const ctrl = btn.dataset.control;
    const setPressed = (active) => {
      input[ctrl] = active;
      btn.classList.toggle('is-pressed', active);
    };

    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      try {
        btn.setPointerCapture(e.pointerId);
      } catch {}
      setPressed(true);
    });

    const release = (e) => {
      e.preventDefault();
      setPressed(false);
    };
    btn.addEventListener('pointerup', release);
    btn.addEventListener('pointercancel', release);
    btn.addEventListener('lostpointercapture', () => setPressed(false));
  });

  // UI Button Handlers
  function toggleMute() {
    saveData.muted = !saveData.muted;
    sound.setMuted(saveData.muted);
    persistSave(saveData);
    syncMuteIcon();
    if (!saveData.muted && gameState === 'playing') {
      sound.startEngine();
    }
  }

  dom.btnMute.addEventListener('click', (e) => {
    e.currentTarget.blur();
    toggleMute();
  });

  dom.btnPause.addEventListener('click', (e) => {
    e.currentTarget.blur();
    if (gameState === 'playing') pauseGame();
    else if (gameState === 'paused') resumeGame();
  });

  dom.btnQuickRestart.addEventListener('click', (e) => {
    e.currentTarget.blur();
    startNewGame();
  });

  dom.btnPlay.addEventListener('click', () => {
    sound.playUiClick();
    startNewGame();
  });

  dom.btnGarage.addEventListener('click', () => openGarage('title'));
  dom.btnOverGarage.addEventListener('click', () => openGarage('gameover'));
  dom.btnCloseGarage.addEventListener('click', closeGarage);

  dom.envButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const envId = btn.dataset.env;
      if (!ENVIRONMENTS[envId]) return;
      saveData.selectedEnv = envId;
      run.currentEnv = ENVIRONMENTS[envId];
      persistSave(saveData);
      syncTitleUi();
      sound.playUiClick();
    });
  });

  dom.btnResume.addEventListener('click', resumeGame);
  dom.btnPauseRestart.addEventListener('click', startNewGame);
  dom.btnPauseMenu.addEventListener('click', returnToTitle);
  dom.btnPlayAgain.addEventListener('click', startNewGame);
  dom.btnOverMenu.addEventListener('click', returnToTitle);

  function unlockAudioOnGesture() {
    sound.unlock();
    if (gameState === 'playing' && !saveData.muted) {
      sound.startEngine();
    }
  }

  window.addEventListener('pointerdown', unlockAudioOnGesture, { once: true });
  window.addEventListener('keydown', unlockAudioOnGesture, { once: true });

  window.addEventListener('resize', () => {
    resizeCanvas();
    needsStaticRender = true;
  });

  // ==========================================================================
  // 12. BOOTSTRAP
  // ==========================================================================

  resizeCanvas();
  seedAmbientTitleTraffic();
  syncMuteIcon();
  syncTitleUi();

  const params = new URLSearchParams(window.location.search);
  if (params.get('autostart') === '1') {
    startNewGame();
  } else {
    setGameState('title');
  }

  window.requestAnimationFrame(tick);
})(typeof globalThis !== 'undefined' ? globalThis : window);
