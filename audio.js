let ctx = null;

function getCtx() {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, type='sine', dur=0.15, vol=0.25, delay=0, attack=0.01, release=null) {
  try {
    const c = getCtx();
    const osc = c.createOscillator();
    const gain = c.createGain();
    const filter = c.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = freq * 3;
    osc.connect(filter); filter.connect(gain); gain.connect(c.destination);
    osc.type = type;
    osc.frequency.setValueAtTime(freq, c.currentTime + delay);
    gain.gain.setValueAtTime(0, c.currentTime + delay);
    gain.gain.linearRampToValueAtTime(vol, c.currentTime + delay + attack);
    gain.gain.exponentialRampToValueAtTime(0.001, c.currentTime + delay + (release || dur));
    osc.start(c.currentTime + delay);
    osc.stop(c.currentTime + delay + (release || dur) + 0.05);
  } catch(e) {}
}

export function soundCheck() {
  tone(523.25, 'sine', 0.1, 0.3, 0, 0.005);
  tone(1046.5, 'sine', 0.08, 0.15, 0.06, 0.005);
}

export function soundUncheck() {
  tone(440, 'sawtooth', 0.08, 0.15, 0, 0.005);
  tone(220, 'sawtooth', 0.06, 0.1, 0.04, 0.005);
}

export function soundDayComplete() {
  const notes = [523,659,784,1047,1319];
  notes.forEach((f,i) => tone(f, 'sine', 0.25, 0.3, i*0.09, 0.01));
}

export function soundLevelUp() {
  const notes = [262,330,392,523,659,784,1047];
  notes.forEach((f,i) => tone(f, 'sine', 0.3, 0.35, i*0.07, 0.01, 0.25));
  setTimeout(() => {
    tone(1047, 'sine', 0.4, 0.4, 0, 0.02, 0.4);
    tone(1319, 'sine', 0.3, 0.3, 0.1, 0.01, 0.35);
  }, 550);
}

export function soundGodMode() {
  const chord1 = [523,659,784];
  const chord2 = [659,784,1047];
  const chord3 = [784,1047,1319,1568];
  chord1.forEach(f => tone(f, 'sine', 0.5, 0.25, 0, 0.02));
  chord2.forEach(f => tone(f, 'sine', 0.5, 0.3, 0.4, 0.02));
  chord3.forEach(f => tone(f, 'sine', 0.8, 0.35, 0.8, 0.02, 0.7));
}

export function soundNewWeek() {
  [262,294,330,349,392].forEach((f,i) => tone(f, 'triangle', 0.2, 0.3, i*0.06, 0.01));
}

// Voice synthesis - picks the most natural available voice
let voices = [];
let voiceReady = false;

function loadVoices() {
  voices = window.speechSynthesis?.getVoices() || [];
  voiceReady = voices.length > 0;
}

if (typeof window !== 'undefined' && window.speechSynthesis) {
  loadVoices();
  window.speechSynthesis.onvoiceschanged = loadVoices;
}

function pickBestVoice() {
  const priority = [
    v => v.name.includes('Google UK English Male'),
    v => v.name.includes('Google US English'),
    v => v.name.includes('Daniel') && v.lang.startsWith('en'),
    v => v.name.includes('Alex'),
    v => v.name.includes('Fred'),
    v => v.name.includes('Tom'),
    v => v.name.toLowerCase().includes('male') && v.lang.startsWith('en'),
    v => v.lang.startsWith('en-GB'),
    v => v.lang.startsWith('en-US'),
    v => v.lang.startsWith('en'),
  ];
  if (!voices.length) loadVoices();
  for (const test of priority) {
    const found = voices.find(test);
    if (found) return found;
  }
  return voices[0] || null;
}

export function speakDuke(text) {
  try {
    if (!window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    const voice = pickBestVoice();
    if (voice) u.voice = voice;
    u.rate  = 0.92;
    u.pitch = 0.78;
    u.volume = 1.0;
    window.speechSynthesis.speak(u);
  } catch(e) {}
}
