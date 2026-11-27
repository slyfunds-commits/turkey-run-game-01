// audio.js: sound, synthesised only. One job: WebAudio beeps and warbles for the
// gobble, the footsteps, the alarm, the escape jingle and the caught sting. No audio
// files, no network — and every call is guarded, so a headless run with no audio
// device plays silently instead of throwing.
export class Audio {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensure() {
    if (this.ctx) return true;
    try {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return false;
      this.ctx = new Ctor();
    } catch (err) {
      return false;
    }
    return true;
  }

  tone(freq, dur, type, gain, when, slideTo) {
    if (this.muted || !this.ensure()) return;
    try {
      const t0 = this.ctx.currentTime + (when || 0);
      const osc = this.ctx.createOscillator();
      const amp = this.ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, t0);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
      amp.gain.setValueAtTime(0.0001, t0);
      amp.gain.exponentialRampToValueAtTime(gain || 0.12, t0 + 0.015);
      amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(amp);
      amp.connect(this.ctx.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.05);
    } catch (err) {
      // A silent game is better than a crashed one.
    }
  }

  gobble() {
    // Three quick descending gobbles: the turkey announcing itself.
    this.tone(520, 0.09, 'square', 0.07, 0, 380);
    this.tone(460, 0.09, 'square', 0.07, 0.11, 340);
    this.tone(400, 0.12, 'square', 0.07, 0.22, 290);
  }

  step() {
    // A soft footstep tick. Fixed pitch: the game never rolls Math.random().
    this.tone(180, 0.05, 'triangle', 0.03);
  }

  corn() {
    this.tone(880, 0.08, 'sine', 0.09, 0, 1320);
  }

  alarm() {
    // Two-tone sting when the farmer spots you.
    this.tone(660, 0.12, 'sawtooth', 0.09, 0, 880);
    this.tone(880, 0.16, 'sawtooth', 0.09, 0.13, 660);
  }

  cornered() {
    this.tone(440, 0.1, 'sawtooth', 0.1, 0, 554);
    this.tone(554, 0.1, 'sawtooth', 0.1, 0.11, 440);
    this.tone(440, 0.14, 'sawtooth', 0.1, 0.22, 330);
  }

  hit() {
    this.tone(220, 0.18, 'square', 0.1, 0, 110);
  }

  stageClear() {
    this.tone(523, 0.1, 'sine', 0.1);
    this.tone(659, 0.1, 'sine', 0.1, 0.1);
    this.tone(784, 0.16, 'sine', 0.1, 0.2);
  }

  escape() {
    const notes = [523, 659, 784, 1047];
    notes.forEach((n, i) => this.tone(n, 0.16, 'triangle', 0.11, i * 0.12));
  }

  caught() {
    const notes = [392, 330, 262, 196];
    notes.forEach((n, i) => this.tone(n, 0.2, 'sawtooth', 0.08, i * 0.16));
  }

  click() {
    this.tone(700, 0.05, 'sine', 0.06);
  }
}
