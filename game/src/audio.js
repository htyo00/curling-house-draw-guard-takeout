// Synthesised rink sounds: stone rumble, granite clicks, brush swishes.
// No audio files, no network — everything is WebAudio oscillators and noise.
let ctx = null, master = null, rumbleGain = null, muted = false;

function ensure() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination);
    // Looping filtered noise = a stone running on pebbled ice.
    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
    const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 420;
    rumbleGain = ctx.createGain(); rumbleGain.gain.value = 0;
    src.connect(filter).connect(rumbleGain).connect(master);
    src.start();
  } catch { return false; }
  return true;
}
export function unlockAudio() { ensure(); }
export function toggleMute() { muted = !muted; if (master) master.gain.value = muted ? 0 : 0.5; return muted; }
export function isMuted() { return muted; }

// Rumble follows the fastest stone; call every frame with its speed.
export function setRumble(speed, sweeping) {
  if (!ctx || !rumbleGain) return;
  const target = Math.min(0.30, speed / 1400) * (sweeping ? 1.35 : 1);
  rumbleGain.gain.setTargetAtTime(target, ctx.currentTime, 0.08);
}
function blip(freq, dur, gain, type = 'sine') {
  if (!ensure()) return;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(gain, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
  o.connect(g).connect(master); o.start(); o.stop(ctx.currentTime + dur);
}
export function stoneClick(impact) { // granite on granite
  blip(1900 + Math.random() * 500, 0.09, Math.min(0.5, impact / 500), 'triangle');
  blip(720, 0.14, Math.min(0.3, impact / 800), 'sine');
}
export function releaseSound() { blip(320, 0.18, 0.12, 'sine'); }
export function scoreChime(good) {
  const notes = good ? [523, 659, 784] : [392, 330, 262];
  notes.forEach((f, i) => setTimeout(() => blip(f, 0.35, 0.16), i * 130));
}
