// Synthesised sound only: every effect is an oscillator or filtered noise
// burst made with WebAudio. No audio file is loaded, nothing leaves the page.
// Audio starts on the first key press, so browsers allow it.
export function makeAudio() {
  return { ctx: null, muted: false, enabled: false };
}

export function ensureAudio(audio) {
  if (audio.ctx || audio.muted) return;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    audio.ctx = new AC();
    audio.enabled = true;
  } catch {
    audio.ctx = null;
  }
}

function tone(audio, freq, dur, type, gain, slideTo) {
  if (!audio.ctx || !audio.enabled) return;
  const t = audio.ctx.currentTime;
  const osc = audio.ctx.createOscillator();
  const g = audio.ctx.createGain();
  osc.type = type || 'square';
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
  g.gain.setValueAtTime(gain || 0.12, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  osc.connect(g).connect(audio.ctx.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

function noise(audio, dur, gain, freq) {
  if (!audio.ctx || !audio.enabled) return;
  const t = audio.ctx.currentTime;
  const len = Math.floor(audio.ctx.sampleRate * dur);
  const buffer = audio.ctx.createBuffer(1, len, audio.ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = audio.ctx.createBufferSource();
  src.buffer = buffer;
  const filter = audio.ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = freq || 1200;
  const g = audio.ctx.createGain();
  g.gain.setValueAtTime(gain || 0.2, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  src.connect(filter).connect(g).connect(audio.ctx.destination);
  src.start(t);
}

/** Play the named effect: 'jab' | 'heavy' | 'upper' | 'sweep' | 'special' | 'block' | 'ko' | 'jump' | 'select'. */
export function playSound(audio, name) {
  if (!audio.ctx || !audio.enabled || audio.muted) return;
  if (audio.ctx.state === 'suspended') audio.ctx.resume();
  switch (name) {
    case 'jab': tone(audio, 220, 0.07, 'square', 0.14, 90); noise(audio, 0.06, 0.12, 2000); break;
    case 'heavy': tone(audio, 140, 0.12, 'square', 0.2, 55); noise(audio, 0.1, 0.2, 900); break;
    case 'upper': tone(audio, 180, 0.18, 'sawtooth', 0.16, 520); break;
    case 'sweep': noise(audio, 0.16, 0.18, 700); tone(audio, 110, 0.1, 'triangle', 0.14, 60); break;
    case 'special': tone(audio, 90, 0.35, 'sawtooth', 0.22, 40); noise(audio, 0.3, 0.22, 600); break;
    case 'block': tone(audio, 880, 0.05, 'square', 0.1, 660); noise(audio, 0.05, 0.1, 4000); break;
    case 'ko': tone(audio, 70, 0.6, 'sawtooth', 0.26, 30); noise(audio, 0.5, 0.3, 400); break;
    case 'jump': tone(audio, 300, 0.09, 'sine', 0.08, 520); break;
    case 'select': tone(audio, 660, 0.08, 'sine', 0.1, 880); break;
    default: break;
  }
}
