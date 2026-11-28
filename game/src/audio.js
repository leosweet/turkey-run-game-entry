// Tiny WebAudio synth for Turkey Run: every sound is generated in code, no
// audio files, no network. The context is created lazily on the first user
// gesture so browsers never autoplay-block it.
export function createSoundBank() {
  const bank = { muted: false, ctx: null, master: null };

  bank.ensure = function ensure() {
    if (bank.ctx) {
      if (bank.ctx.state === 'suspended') bank.ctx.resume();
      return;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      bank.ctx = new AC();
      bank.master = bank.ctx.createGain();
      bank.master.gain.value = 0.35;
      bank.master.connect(bank.ctx.destination);
    } catch { bank.ctx = null; }
  };

  function tone(freq, dur, type, vol, slideTo) {
    if (bank.muted || !bank.ctx) return;
    const t0 = bank.ctx.currentTime;
    const osc = bank.ctx.createOscillator();
    const gain = bank.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain).connect(bank.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function noise(dur, vol, filterFreq, slideTo) {
    if (bank.muted || !bank.ctx) return;
    const t0 = bank.ctx.currentTime;
    const len = Math.max(1, Math.floor(bank.ctx.sampleRate * dur));
    const buffer = bank.ctx.createBuffer(1, len, bank.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = bank.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = bank.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(filterFreq, t0);
    if (slideTo) filter.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    const gain = bank.ctx.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(filter).connect(gain).connect(bank.master);
    src.start(t0);
  }

  bank.gobble = function gobble() {
    // The turkey's signature: three quick descending gobbles.
    [0, 0.09, 0.18].forEach((d, i) => {
      setTimeout(() => tone(420 - i * 60, 0.09, 'square', 0.16, 180), d * 1000);
    });
  };
  bank.pickup = function pickup() { tone(660, 0.1, 'sine', 0.2, 990); };
  bank.golden = function golden() {
    // Golden corn: a bright rising arpeggio plus a gulp.
    [880, 1108, 1319].forEach((f, i) => setTimeout(() => tone(f, 0.12, 'triangle', 0.2), i * 70));
    setTimeout(() => tone(300, 0.12, 'sine', 0.2, 140), 230);
  };
  bank.step = function step() {
    // Alternate feet: two slightly different scuffs so steps don't drone.
    bank._stepAlt = !bank._stepAlt;
    noise(0.05, 0.06, bank._stepAlt ? 420 : 560);
  };
  bank.telegraph = function telegraph() {
    // Two sharp ticks as the farmer winds up a knife throw.
    tone(1200, 0.05, 'square', 0.12);
    setTimeout(() => tone(1200, 0.05, 'square', 0.12), 180);
  };
  bank.lost = function lost() {
    // The farmer lost the trail: a grumbling descending mutter.
    tone(300, 0.16, 'sawtooth', 0.12, 200);
    setTimeout(() => tone(220, 0.2, 'sawtooth', 0.12, 150), 170);
  };
  bank.nearMiss = function nearMiss() {
    // A knife whistling past: a quick rising whoosh.
    noise(0.16, 0.14, 500, 2600);
  };
  bank.dash = function dash() { noise(0.18, 0.18, 900, 2400); };
  bank.alarm = function alarm() {
    tone(520, 0.14, 'sawtooth', 0.16, 520);
    setTimeout(() => tone(392, 0.16, 'sawtooth', 0.16, 392), 150);
  };
  bank.whoosh = function whoosh() { noise(0.22, 0.2, 1400, 300); };
  bank.sizzle = function sizzle() { noise(0.3, 0.1, 3200, 1800); };
  bank.hurt = function hurt() {
    tone(220, 0.25, 'sawtooth', 0.22, 90);
    noise(0.15, 0.2, 700, 200);
  };
  bank.stageClear = function stageClear() {
    [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.22, 'triangle', 0.2), i * 110));
  };
  bank.fanfare = function fanfare() {
    [523, 659, 784, 1047, 1319].forEach((f, i) => setTimeout(() => tone(f, 0.35, 'triangle', 0.22), i * 130));
  };
  bank.powerup = function powerup() {
    // Pickup jingle: two bright rising notes.
    tone(784, 0.1, 'triangle', 0.2, 988);
    setTimeout(() => tone(1047, 0.14, 'triangle', 0.2), 90);
  };
  bank.shieldBreak = function shieldBreak() {
    // Pumpkin shield shattering: a crack plus a low thud.
    noise(0.12, 0.22, 1800, 500);
    tone(180, 0.18, 'sine', 0.2, 90);
  };
  bank.bell = function bell() {
    // The dinner bell: three tolls, dinner is served — run!
    [660, 660, 660].forEach((f, i) => setTimeout(() => tone(f, 0.3, 'square', 0.14, 620), i * 320));
  };
  bank.toggleMute = function toggleMute() {
    bank.muted = !bank.muted;
    return bank.muted;
  };
  return bank;
}
