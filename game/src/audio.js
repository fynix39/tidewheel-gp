// Synthesised WebAudio: engine hum, drift screech, boost whoosh, harbour bell,
// splash when the kart becomes a boat. No audio files, no network.
let ctx = null, engine = null, engineGain = null;
export function initAudio() {
  if (ctx) { ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    engine = ctx.createOscillator(); engine.type = "sawtooth";
    const filt = ctx.createBiquadFilter(); filt.type = "lowpass"; filt.frequency.value = 700;
    engineGain = ctx.createGain(); engineGain.gain.value = 0;
    engine.connect(filt).connect(engineGain).connect(ctx.destination);
    engine.start();
  } catch (e) { ctx = null; }
}
export function engineSound(speed01, sailing) {
  if (!ctx || !engine) return;
  engine.frequency.value = sailing ? 55 + speed01 * 40 : 70 + speed01 * 190;
  engineGain.gain.value = 0.015 + speed01 * 0.035;
}
function tone(freq, dur, type, vol, slideTo) {
  if (!ctx) return;
  const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime;
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + dur);
}
function noise(dur, vol, freq) {
  if (!ctx) return;
  const n = Math.floor(ctx.sampleRate * dur), buf = ctx.createBuffer(1, n, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const src = ctx.createBufferSource(); src.buffer = buf;
  const f = ctx.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = freq;
  const g = ctx.createGain(); g.gain.value = vol;
  src.connect(f).connect(g).connect(ctx.destination); src.start();
}
export const sfx = {
  bell: () => { tone(1318, 0.7, "sine", 0.12); tone(1975, 0.5, "sine", 0.05); },
  boost: () => noise(0.5, 0.16, 1200),
  splash: () => noise(0.45, 0.2, 600),
  pickup: () => { tone(880, 0.12, "square", 0.05); tone(1320, 0.18, "square", 0.05); },
  bump: () => tone(120, 0.15, "square", 0.1, 60),
  spin: () => tone(600, 0.5, "sawtooth", 0.06, 150),
  count: (go) => tone(go ? 1046 : 523, go ? 0.5 : 0.2, "square", 0.08),
  fanfare: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.45, "triangle", 0.1), i * 140)),
};
