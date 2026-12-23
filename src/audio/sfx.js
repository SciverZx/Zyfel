import { createThrottle } from '../logic/sfxLogic.js';
import {
  SFX_MASTER_VOLUME,
  SFX_MAX_VOICES,
  SFX_THROTTLE_MS,
} from '../config.js';

const STORAGE_KEY = 'zyfel_sfx';

const SFX_NAMES = [
  'swing',
  'hit_dirt',
  'hit_stone',
  'hit_ore',
  'hit_wood',
  'break_dirt',
  'break_stone',
  'break_ore',
  'break_wood',
  'place',
  'till',
  'plant',
  'harvest',
  'hurt',
  'death',
  'hit_enemy',
  'enemy_die',
  'slime_hop',
  'slime_land',
  'bat_flap',
  'bat_screech',
  'pickup',
  'coin',
  'coin_spend',
  'jump',
  'land',
  'step_dirt',
  'step_stone',
  'step_wood',
  'wall_slide',
  'ui_tick',
  'ui_open',
  'ui_close',
  'craft_ok',
  'craft_fail',
  'win',
];

const LOW_PRIORITY = new Set(['swing', 'step_dirt', 'step_stone', 'step_wood', 'wall_slide', 'bat_flap']);

function loadSettings(defaultVolume) {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        muted: Boolean(parsed?.muted),
        volume: typeof parsed?.volume === 'number' && parsed.volume >= 0 && parsed.volume <= 1
          ? parsed.volume
          : defaultVolume,
      };
    }
  } catch {
  }
  return { muted: false, volume: defaultVolume };
}

function saveSettings(muted, volume) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ muted, volume }));
  } catch {
  }
}

function createWhiteNoiseBuffer(ctx, durationSec = 0.5) {
  const sampleRate = ctx.sampleRate || 44100;
  const length = Math.max(1, Math.floor(sampleRate * durationSec));
  const buffer = ctx.createBuffer(1, length, sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) {
    data[i] = Math.random() * 2 - 1;
  }
  return buffer;
}

export function createSfx(game, config = {}) {
  const defaultVolume = config.masterVolume ?? SFX_MASTER_VOLUME;
  const maxVoices = config.maxVoices ?? SFX_MAX_VOICES;
  const throttle = createThrottle(config.throttleMs ?? SFX_THROTTLE_MS);

  const settings = loadSettings(defaultVolume);
  let muted = settings.muted;
  let volume = settings.volume;
  let activeVoices = 0;
  const warnedNames = new Set();

  const ctx = game?.sound?.context ?? null;
  let masterGain = null;
  let noiseBuffer = null;

  if (ctx) {
    try {
      masterGain = ctx.createGain();
      masterGain.gain.value = muted ? 0 : volume;
      masterGain.connect(ctx.destination);
      noiseBuffer = createWhiteNoiseBuffer(ctx, 0.5);
    } catch {
      masterGain = null;
      noiseBuffer = null;
    }
  }

  function trackVoice(durationSec, cleanup) {
    activeVoices += 1;
    const ms = Math.max(20, Math.ceil((durationSec + 0.05) * 1000));
    setTimeout(() => {
      activeVoices = Math.max(0, activeVoices - 1);
      if (cleanup) cleanup();
    }, ms);
  }

  function scheduleDisconnect(nodes, durationSec) {
    trackVoice(durationSec, () => {
      for (const n of nodes) {
        try {
          if (typeof n.disconnect === 'function') n.disconnect();
        } catch {
        }
      }
    });
  }

  function playTone({ type = 'sine', freqStart, freqEnd, duration, gainVal, startDelay = 0, pitch = 1 }) {
    const t0 = ctx.currentTime + startDelay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, freqStart * pitch), t0);
    if (freqEnd !== undefined && freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd * pitch), t0 + duration);
    }
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(gainVal, t0 + Math.min(0.01, duration * 0.2));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    osc.connect(g);
    g.connect(masterGain);
    osc.start(t0);
    osc.stop(t0 + duration + 0.01);
    scheduleDisconnect([osc, g], startDelay + duration);
  }

  function playNoise({ filterType = 'bandpass', freqStart, freqEnd, q = 1, duration, gainVal, startDelay = 0, pitch = 1 }) {
    if (!noiseBuffer) return;
    const t0 = ctx.currentTime + startDelay;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.Q.value = q;
    filter.frequency.setValueAtTime(Math.max(40, freqStart * pitch), t0);
    if (freqEnd !== undefined && freqEnd !== freqStart) {
      filter.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd * pitch), t0 + duration);
    }
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(gainVal, t0 + Math.min(0.008, duration * 0.2));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    src.connect(filter);
    filter.connect(g);
    g.connect(masterGain);
    src.start(t0);
    src.stop(t0 + duration + 0.01);
    scheduleDisconnect([src, filter, g], startDelay + duration);
  }

  const synths = {
    swing: (v, p) => {
      playNoise({ filterType: 'bandpass', freqStart: 600, freqEnd: 2500, q: 2.2, duration: 0.12, gainVal: 0.16 * v, pitch: p });
    },
    hit_dirt: (v, p) => {
      playNoise({ filterType: 'lowpass', freqStart: 400, duration: 0.09, gainVal: 0.28 * v, pitch: p });
      playTone({ type: 'sine', freqStart: 120, freqEnd: 65, duration: 0.09, gainVal: 0.26 * v, pitch: p });
    },
    hit_stone: (v, p) => {
      playNoise({ filterType: 'highpass', freqStart: 1200, duration: 0.07, gainVal: 0.2 * v, pitch: p });
      playTone({ type: 'triangle', freqStart: 900, freqEnd: 420, duration: 0.06, gainVal: 0.22 * v, pitch: p });
    },
    hit_ore: (v, p) => {
      playNoise({ filterType: 'highpass', freqStart: 1400, duration: 0.07, gainVal: 0.18 * v, pitch: p });
      playTone({ type: 'triangle', freqStart: 900, freqEnd: 460, duration: 0.06, gainVal: 0.2 * v, pitch: p });
      playTone({ type: 'sine', freqStart: 1800, freqEnd: 1650, duration: 0.11, gainVal: 0.14 * v, pitch: p });
    },
    hit_wood: (v, p) => {
      playTone({ type: 'triangle', freqStart: 220, freqEnd: 140, duration: 0.1, gainVal: 0.28 * v, pitch: p });
      playNoise({ filterType: 'bandpass', freqStart: 800, q: 2, duration: 0.08, gainVal: 0.16 * v, pitch: p });
    },
    break_dirt: (v, p) => {
      for (let i = 0; i < 3; i += 1) {
        playNoise({ filterType: 'lowpass', freqStart: 500 - i * 80, duration: 0.1, gainVal: (0.28 - i * 0.05) * v, startDelay: i * 0.055, pitch: p });
      }
      playTone({ type: 'sine', freqStart: 140, freqEnd: 55, duration: 0.18, gainVal: 0.24 * v, pitch: p });
    },
    break_stone: (v, p) => {
      for (let i = 0; i < 3; i += 1) {
        playNoise({ filterType: 'highpass', freqStart: 1100 + i * 250, duration: 0.08, gainVal: (0.22 - i * 0.04) * v, startDelay: i * 0.05, pitch: p });
      }
      playTone({ type: 'triangle', freqStart: 820, freqEnd: 240, duration: 0.16, gainVal: 0.22 * v, pitch: p });
    },
    break_ore: (v, p) => {
      synths.break_stone(v * 0.9, p);
      playTone({ type: 'sine', freqStart: 1900, freqEnd: 1400, duration: 0.2, gainVal: 0.16 * v, pitch: p });
      playTone({ type: 'sine', freqStart: 2400, freqEnd: 2000, duration: 0.15, gainVal: 0.1 * v, startDelay: 0.05, pitch: p });
    },
    break_wood: (v, p) => {
      playTone({ type: 'triangle', freqStart: 240, freqEnd: 100, duration: 0.2, gainVal: 0.28 * v, pitch: p });
      for (let i = 0; i < 3; i += 1) {
        playNoise({ filterType: 'bandpass', freqStart: 900 - i * 120, q: 1.8, duration: 0.09, gainVal: (0.2 - i * 0.04) * v, startDelay: i * 0.06, pitch: p });
      }
    },
    place: (v, p) => {
      playTone({ type: 'sine', freqStart: 300, freqEnd: 200, duration: 0.06, gainVal: 0.25 * v, pitch: p });
      playNoise({ filterType: 'bandpass', freqStart: 1400, q: 2, duration: 0.03, gainVal: 0.14 * v, pitch: p });
    },
    till: (v, p) => {
      playNoise({ filterType: 'lowpass', freqStart: 500, duration: 0.12, gainVal: 0.26 * v, pitch: p });
      playTone({ type: 'sine', freqStart: 100, freqEnd: 60, duration: 0.12, gainVal: 0.28 * v, pitch: p });
    },
    plant: (v, p) => {
      playNoise({ filterType: 'bandpass', freqStart: 950, q: 2.0, duration: 0.1, gainVal: 0.14 * v, pitch: p });
      playTone({ type: 'sine', freqStart: 350, freqEnd: 500, duration: 0.1, gainVal: 0.2 * v, pitch: p });
    },
    harvest: (v, p) => {
      playNoise({ filterType: 'bandpass', freqStart: 1200, q: 1.8, duration: 0.1, gainVal: 0.16 * v, pitch: p });
      playTone({ type: 'sine', freqStart: 500, freqEnd: 800, duration: 0.08, gainVal: 0.22 * v, pitch: p });
    },
    hurt: (v, p) => {
      playNoise({ filterType: 'bandpass', freqStart: 700, q: 1.6, duration: 0.12, gainVal: 0.26 * v, pitch: p });
      playTone({ type: 'sine', freqStart: 320, freqEnd: 150, duration: 0.15, gainVal: 0.28 * v, pitch: p });
    },
    death: (v, p) => {
      playNoise({ filterType: 'lowpass', freqStart: 420, freqEnd: 120, duration: 0.5, gainVal: 0.24 * v, pitch: p });
      playTone({ type: 'triangle', freqStart: 400, freqEnd: 180, duration: 0.28, gainVal: 0.26 * v, pitch: p });
      playTone({ type: 'sawtooth', freqStart: 220, freqEnd: 90, duration: 0.45, gainVal: 0.18 * v, startDelay: 0.12, pitch: p });
    },
    hit_enemy: (v, p) => {
      playTone({ type: 'triangle', freqStart: 520, freqEnd: 220, duration: 0.025, gainVal: 0.16 * v, pitch: p });
      playNoise({ filterType: 'bandpass', freqStart: 1050, q: 2.2, duration: 0.08, gainVal: 0.22 * v, pitch: p });
      playTone({ type: 'sine', freqStart: 260, freqEnd: 160, duration: 0.08, gainVal: 0.28 * v, pitch: p });
    },
    enemy_die: (v, p) => {
      playNoise({ filterType: 'lowpass', freqStart: 300, freqEnd: 950, duration: 0.07, gainVal: 0.2 * v, pitch: p });
      playNoise({ filterType: 'lowpass', freqStart: 950, freqEnd: 220, duration: 0.13, gainVal: 0.22 * v, startDelay: 0.06, pitch: p });
      playTone({ type: 'sine', freqStart: 400, freqEnd: 120, duration: 0.2, gainVal: 0.24 * v, pitch: p });
    },
    slime_hop: (v, p) => {
      playTone({ type: 'sine', freqStart: 180, freqEnd: 320, duration: 0.09, gainVal: 0.22 * v, pitch: p });
      playNoise({ filterType: 'bandpass', freqStart: 850, q: 2.4, duration: 0.07, gainVal: 0.12 * v, pitch: p });
    },
    slime_land: (v, p) => {
      playNoise({ filterType: 'lowpass', freqStart: 360, freqEnd: 140, duration: 0.1, gainVal: 0.24 * v, pitch: p });
      playTone({ type: 'sine', freqStart: 140, freqEnd: 65, duration: 0.09, gainVal: 0.24 * v, pitch: p });
    },
    bat_flap: (v, p) => {
      playNoise({ filterType: 'bandpass', freqStart: 1200, q: 2.0, duration: 0.05, gainVal: 0.07 * v, pitch: p });
      playTone({ type: 'sine', freqStart: 700, freqEnd: 500, duration: 0.05, gainVal: 0.05 * v, pitch: p });
    },
    bat_screech: (v, p) => {
      playTone({ type: 'sine', freqStart: 1800, freqEnd: 3200, duration: 0.14, gainVal: 0.14 * v, pitch: p });
      playTone({ type: 'sine', freqStart: 1950, freqEnd: 3050, duration: 0.12, gainVal: 0.06 * v, startDelay: 0.02, pitch: p });
      playNoise({ filterType: 'highpass', freqStart: 2600, duration: 0.1, gainVal: 0.06 * v, pitch: p });
    },
    pickup: (v, p) => {
      playTone({ type: 'sine', freqStart: 600, freqEnd: 900, duration: 0.08, gainVal: 0.22 * v, pitch: p });
    },
    coin: (v, p) => {
      playTone({ type: 'sine', freqStart: 1320, freqEnd: 1320, duration: 0.05, gainVal: 0.18 * v, startDelay: 0, pitch: p });
      playTone({ type: 'sine', freqStart: 1760, freqEnd: 1760, duration: 0.05, gainVal: 0.2 * v, startDelay: 0.045, pitch: p });
      playNoise({ filterType: 'highpass', freqStart: 3200, duration: 0.025, gainVal: 0.08 * v, startDelay: 0, pitch: p });
    },
    coin_spend: (v, p) => {
      playTone({ type: 'triangle', freqStart: 1100, freqEnd: 1040, duration: 0.06, gainVal: 0.16 * v, startDelay: 0, pitch: p });
      playTone({ type: 'triangle', freqStart: 800, freqEnd: 740, duration: 0.06, gainVal: 0.18 * v, startDelay: 0.05, pitch: p });
    },
    jump: (v, p) => {
      playTone({ type: 'sine', freqStart: 250, freqEnd: 450, duration: 0.12, gainVal: 0.18 * v, pitch: p });
    },
    land: (v, p) => {
      playNoise({ filterType: 'lowpass', freqStart: 320, duration: 0.09, gainVal: 0.26 * v, pitch: p });
      playTone({ type: 'sine', freqStart: 110, freqEnd: 50, duration: 0.1, gainVal: 0.28 * v, pitch: p });
    },
    step_dirt: (v, p) => {
      playNoise({ filterType: 'lowpass', freqStart: 450, duration: 0.04, gainVal: 0.1 * v, pitch: p });
    },
    step_stone: (v, p) => {
      playNoise({ filterType: 'highpass', freqStart: 1400, duration: 0.04, gainVal: 0.08 * v, pitch: p });
    },
    step_wood: (v, p) => {
      playNoise({ filterType: 'bandpass', freqStart: 750, q: 2, duration: 0.04, gainVal: 0.09 * v, pitch: p });
    },
    wall_slide: (v, p) => {
      playNoise({ filterType: 'bandpass', freqStart: 950, freqEnd: 620, q: 1.6, duration: 0.11, gainVal: 0.055 * v, pitch: p });
    },
    ui_tick: (v, p) => {
      playTone({ type: 'triangle', freqStart: 1100, freqEnd: 900, duration: 0.03, gainVal: 0.12 * v, pitch: p });
    },
    ui_open: (v, p) => {
      playTone({ type: 'sine', freqStart: 420, freqEnd: 560, duration: 0.06, gainVal: 0.15 * v, pitch: p });
      playTone({ type: 'sine', freqStart: 560, freqEnd: 740, duration: 0.07, gainVal: 0.15 * v, startDelay: 0.045, pitch: p });
    },
    ui_close: (v, p) => {
      playTone({ type: 'sine', freqStart: 620, freqEnd: 460, duration: 0.06, gainVal: 0.14 * v, pitch: p });
      playTone({ type: 'sine', freqStart: 460, freqEnd: 320, duration: 0.07, gainVal: 0.14 * v, startDelay: 0.045, pitch: p });
    },
    craft_ok: (v, p) => {
      playTone({ type: 'triangle', freqStart: 523, freqEnd: 523, duration: 0.07, gainVal: 0.18 * v, startDelay: 0, pitch: p });
      playTone({ type: 'triangle', freqStart: 659, freqEnd: 659, duration: 0.07, gainVal: 0.18 * v, startDelay: 0.06, pitch: p });
      playTone({ type: 'triangle', freqStart: 784, freqEnd: 784, duration: 0.12, gainVal: 0.2 * v, startDelay: 0.12, pitch: p });
    },
    craft_fail: (v, p) => {
      playTone({ type: 'sawtooth', freqStart: 165, freqEnd: 130, duration: 0.15, gainVal: 0.15 * v, pitch: p });
    },
    win: (v, p) => {
      playTone({ type: 'triangle', freqStart: 523, freqEnd: 523, duration: 0.1, gainVal: 0.2 * v, startDelay: 0, pitch: p });
      playTone({ type: 'triangle', freqStart: 659, freqEnd: 659, duration: 0.1, gainVal: 0.2 * v, startDelay: 0.08, pitch: p });
      playTone({ type: 'triangle', freqStart: 784, freqEnd: 784, duration: 0.12, gainVal: 0.22 * v, startDelay: 0.16, pitch: p });
      playTone({ type: 'triangle', freqStart: 1047, freqEnd: 1047, duration: 0.28, gainVal: 0.24 * v, startDelay: 0.26, pitch: p });
    },
  };

  function resumeContext() {
    if (ctx && ctx.state === 'suspended' && typeof ctx.resume === 'function') {
      ctx.resume().catch(() => {});
    }
  }

  function play(name, opts = {}) {
    if (!synths[name]) {
      if (!warnedNames.has(name)) {
        warnedNames.add(name);
        console.warn(`[SFX] Nama suara tidak dikenal: ${name}`);
      }
      return;
    }
    if (muted) return;

    const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (!throttle.allow(name, nowMs)) return;

    const v = Math.max(0, Math.min(2, opts.volume ?? 1));
    const p = Math.max(0.4, Math.min(2.5, opts.pitch ?? 1));
    if (v <= 0) return;

    if (game?.cache?.audio?.exists?.(name) && game?.sound?.play) {
      game.sound.play(name, { volume: v * volume, rate: p });
      return;
    }

    if (!ctx || !masterGain) return;
    resumeContext();

    if (activeVoices >= maxVoices && LOW_PRIORITY.has(name)) {
      return;
    }

    try {
      synths[name](v, p);
    } catch {
    }
  }

  function setMuted(next) {
    muted = Boolean(next);
    if (masterGain && ctx) {
      masterGain.gain.setValueAtTime(muted ? 0 : volume, ctx.currentTime);
    }
    saveSettings(muted, volume);
  }

  function isMuted() {
    return muted;
  }

  function setVolume(next) {
    volume = Math.max(0, Math.min(1, next));
    if (masterGain && ctx) {
      masterGain.gain.setValueAtTime(muted ? 0 : volume, ctx.currentTime);
    }
    saveSettings(muted, volume);
  }

  function getVolume() {
    return volume;
  }

  function destroy() {
    if (masterGain) {
      try {
        masterGain.disconnect();
      } catch {
      }
      masterGain = null;
    }
    noiseBuffer = null;
  }

  return {
    play,
    setMuted,
    isMuted,
    setVolume,
    getVolume,
    destroy,
    names: [...SFX_NAMES],
  };
}
