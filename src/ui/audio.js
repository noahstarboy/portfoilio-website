/* =====================================================================
   AUDIO — optional ambient score + UI clicks. OFF by default.
   Uses the WebAudio API so there are no asset files to host.
   ===================================================================== */
export class Audio {
  constructor() { this.enabled = false; this.ctx = null; this.master = null; this.osc = null; this._bound = null; }

  _ensure() {
    if (this.ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.0001;
    this.master.connect(this.ctx.destination);
  }

  /** start a soft detuned drone as the "ambient score" */
  start() {
    this._ensure();
    this.ctx.resume();
    if (this.osc) return;
    const g = this.ctx.createGain();
    g.gain.value = 0.5;
    g.connect(this.master);

    const freqs = [55, 82.5, 110];
    this.osc = freqs.map((f, i) => {
      const o = this.ctx.createOscillator();
      o.type = i === 2 ? 'triangle' : 'sine';
      o.frequency.value = f;
      const og = this.ctx.createGain();
      og.gain.value = i === 2 ? 0.06 : 0.14;
      // slow LFO for movement
      const lfo = this.ctx.createOscillator();
      lfo.frequency.value = 0.05 + i * 0.03;
      const lg = this.ctx.createGain();
      lg.gain.value = 0.03;
      lfo.connect(lg).connect(og.gain);
      lfo.start();
      o.connect(og).connect(g);
      o.start();
      return o;
    });
    this.master.gain.setTargetAtTime(0.12, this.ctx.currentTime, 0.6);
  }

  stop() {
    if (!this.master) return;
    this.master.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.4);
  }

  /** short UI click */
  click(pitch = 880) {
    if (!this.enabled) return;
    this._ensure(); this.ctx.resume();
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = 'square';
    o.frequency.value = pitch;
    g.gain.setValueAtTime(0.08, this.ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + 0.09);
    o.connect(g).connect(this.ctx.destination);
    o.start(); o.stop(this.ctx.currentTime + 0.1);
  }

  setEnabled(on) {
    this.enabled = on;
    if (on) this.start(); else this.stop();
  }
}
export default Audio;
