// Sound, all synthesised with the Web Audio API (no audio files): a low sea wash that follows the
// shore, bicycle freewheel clicks, a bell when a beacon catches, and the chime at the end.
// Browsers only start audio after a gesture, so the engine arms itself on the first key press.

export function createAudio() {
  let ctx = null;
  let master = null;
  let seaGain = null;

  function arm() {
    if (ctx) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    ctx = new AudioCtx();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
    startSea();
  }

  /** A loop of filtered noise, breathing slowly, for the sea. */
  function startSea() {
    const seconds = 2;
    const buffer = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < data.length; i += 1) {
      const white = Math.random() * 2 - 1;
      last = last * 0.97 + white * 0.03;
      data[i] = last;
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    seaGain = ctx.createGain();
    seaGain.gain.value = 0.5;
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = 0.08;
    lfoGain.gain.value = 0.25;
    lfo.connect(lfoGain).connect(seaGain.gain);
    source.connect(filter).connect(seaGain).connect(master);
    source.start();
    lfo.start();
  }

  /** A short tone with an envelope. */
  function tone(frequency, { at = 0, length = 0.3, type = 'sine', gain = 0.2, slide = 0 } = {}) {
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    const t = ctx.currentTime + at;
    osc.frequency.setValueAtTime(frequency, t);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(40, frequency + slide), t + length);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, t + length);
    osc.connect(g).connect(master);
    osc.start(t);
    osc.stop(t + length + 0.05);
  }

  return {
    arm,
    /** How near the sea is (0 far, 1 at the shore): the wash rises and falls with it. */
    setShore(distance) {
      if (!seaGain || !ctx) return;
      const target = 0.25 + Math.max(0, 1 - distance / 900) * 0.5;
      seaGain.gain.setTargetAtTime(target, ctx.currentTime, 0.5);
    },
    pedal() {
      tone(1400 + Math.random() * 400, { length: 0.03, type: 'square', gain: 0.03 });
    },
    /** A soft footfall on the path. */
    step() {
      tone(90 + Math.random() * 30, { length: 0.05, type: 'triangle', gain: 0.02 });
    },
    /** A bright little glint for a beach find. */
    sparkle() {
      tone(1568, { length: 0.5, gain: 0.07 });
      tone(2093, { at: 0.06, length: 0.4, gain: 0.045 });
    },
    /** An oar dip: a soft watery knock. */
    row() {
      tone(180 + Math.random() * 60, { length: 0.14, type: 'triangle', gain: 0.035 });
      tone(90 + Math.random() * 20, { at: 0.02, length: 0.2, gain: 0.02 });
    },
    mount() {
      tone(520, { length: 0.08, type: 'triangle', gain: 0.08 });
    },
    bell() {
      tone(880, { length: 1.1, gain: 0.16 });
      tone(1320, { at: 0.02, length: 0.9, gain: 0.07 });
      tone(1760, { at: 0.04, length: 0.7, gain: 0.04 });
    },
    talk() {
      tone(440, { length: 0.06, type: 'triangle', gain: 0.06 });
      tone(560, { at: 0.07, length: 0.06, type: 'triangle', gain: 0.05 });
    },
    chime() {
      [523, 659, 784, 1046].forEach((f, k) => tone(f, { at: k * 0.12, length: 0.6, gain: 0.1 }));
    },
    lowBell() {
      tone(196, { length: 1.8, gain: 0.14 });
      tone(294, { at: 0.03, length: 1.2, gain: 0.06 });
    },
  };
}
