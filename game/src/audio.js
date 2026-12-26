export function createAudio() {
  let ctx = null;
  let master = null;
  let muted = false;

  function ensureContext() {
    if (ctx) return ctx;
    const AudioCtx = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!AudioCtx) return null;
    try {
      ctx = new AudioCtx();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.35;
      master.connect(ctx.destination);
    } catch {
      ctx = null;
      master = null;
    }
    return ctx;
  }

  function resume() {
    const c = ensureContext();
    if (!c) return;
    if (c.state === 'suspended') {
      c.resume().catch(() => {});
    }
  }

  function toggleMute() {
    muted = !muted;
    if (ctx && master) {
      const now = ctx.currentTime;
      master.gain.cancelScheduledValues(now);
      master.gain.setTargetAtTime(muted ? 0 : 0.35, now, 0.02);
    }
    return muted;
  }

  function tone(freq, delay, dur, type = 'sine', vol = 0.25, slideTo = null) {
    if (!ctx || !master || muted || ctx.state !== 'running') return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + dur);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + Math.min(0.015, dur * 0.25));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    osc.connect(gain);
    gain.connect(master);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  const sounds = {
    pickup() {
      tone(659.25, 0.0, 0.12, 'triangle', 0.26);
      tone(880.0, 0.06, 0.14, 'triangle', 0.24);
      tone(1318.5, 0.12, 0.22, 'sine', 0.2);
    },
    quest() {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((n, i) => {
        tone(n, i * 0.08, 0.22 + (i === 3 ? 0.18 : 0), 'triangle', 0.24);
      });
    },
    talk() {
      const base = 340 + Math.random() * 60;
      tone(base, 0.0, 0.07, 'sine', 0.18, base * 1.12);
      tone(base * 1.25, 0.055, 0.08, 'triangle', 0.14);
    },
    win() {
      const melody = [523.25, 659.25, 783.99, 1046.5, 987.77, 1046.5];
      const times = [0.0, 0.1, 0.2, 0.32, 0.46, 0.58];
      melody.forEach((n, i) => {
        tone(n, times[i], i === 5 ? 0.65 : 0.2, 'triangle', 0.25);
      });
      tone(523.25, 0.58, 0.65, 'sine', 0.16);
      tone(783.99, 0.58, 0.65, 'sine', 0.14);
    },
    bump() {
      tone(135, 0.0, 0.11, 'sine', 0.28, 52);
      tone(90, 0.0, 0.09, 'triangle', 0.14, 42);
    },
    start() {
      tone(392.0, 0.0, 0.18, 'triangle', 0.22);
      tone(523.25, 0.09, 0.22, 'triangle', 0.22);
      tone(783.99, 0.18, 0.35, 'sine', 0.2);
    },
  };

  function play(name) {
    if (!ctx || muted || ctx.state !== 'running') return;
    const fn = sounds[name];
    if (fn) fn();
  }

  return {
    resume,
    toggleMute,
    get muted() {
      return muted;
    },
    play,
  };
}
