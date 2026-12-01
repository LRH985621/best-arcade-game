// Emberfall Harbor — audio.js
// WebAudio synthesized sound effects and a simple looping music bed.
// No audio files: every sound is built from oscillators and noise buffers.
// The context is created lazily on the first user gesture so headless
// screenshots never touch audio.

'use strict';

var AudioSys = {
  ctx: null,
  master: null,
  musicGain: null,
  sfxGain: null,
  musicTimer: 0,
  musicStep: 0,
  musicOn: true,

  ensure: function () {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return true;
    }
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = G.muted ? 0 : 0.5;
      this.master.connect(this.ctx.destination);
      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.9;
      this.sfxGain.connect(this.master);
      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0.16;
      this.musicGain.connect(this.master);
    } catch (e) {
      return false;
    }
    return true;
  },

  setMuted: function (m) {
    if (this.master && this.ctx) this.master.gain.value = m ? 0 : 0.5;
  },

  // Short oscillator blip with pitch slide and exponential decay.
  blip: function (freq0, freq1, dur, type, vol) {
    if (!this.ensure()) return;
    try {
      var t = this.ctx.currentTime;
      var o = this.ctx.createOscillator();
      var g = this.ctx.createGain();
      o.type = type || 'square';
      o.frequency.setValueAtTime(freq0, t);
      o.frequency.exponentialRampToValueAtTime(Math.max(1, freq1), t + dur);
      g.gain.setValueAtTime(vol || 0.3, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      o.connect(g);
      g.connect(this.sfxGain);
      o.start(t);
      o.stop(t + dur + 0.02);
    } catch (e) { /* audio is best-effort */ }
  },

  // Filtered noise burst (explosions, hits).
  noise: function (dur, vol, freq) {
    if (!this.ensure()) return;
    try {
      var t = this.ctx.currentTime;
      var len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
      var buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      var d = buf.getChannelData(0);
      for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
      var src = this.ctx.createBufferSource();
      src.buffer = buf;
      var f = this.ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = freq || 1200;
      var g = this.ctx.createGain();
      g.gain.setValueAtTime(vol || 0.4, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      src.connect(f);
      f.connect(g);
      g.connect(this.sfxGain);
      src.start(t);
    } catch (e) { /* audio is best-effort */ }
  },

  shoot: function () { this.blip(880, 320, 0.08, 'square', 0.12); },
  enemyShoot: function () { this.blip(220, 140, 0.12, 'sawtooth', 0.08); },
  hit: function () { this.noise(0.08, 0.25, 2400); this.blip(300, 90, 0.08, 'triangle', 0.2); },
  explode: function (big) {
    this.noise(big ? 0.5 : 0.25, big ? 0.6 : 0.35, big ? 900 : 1600);
    this.blip(big ? 160 : 220, 40, big ? 0.45 : 0.25, 'sawtooth', 0.3);
  },
  pickup: function () { this.blip(660, 1320, 0.12, 'sine', 0.22); },
  graze: function () { this.blip(1400, 1800, 0.05, 'sine', 0.1); },
  dash: function () { this.noise(0.15, 0.2, 3000); },
  hurt: function () { this.blip(180, 50, 0.3, 'sawtooth', 0.4); this.noise(0.25, 0.4, 700); },
  buy: function () { this.blip(523, 523, 0.1, 'sine', 0.25); this.blip(784, 784, 0.14, 'sine', 0.25); },
  denied: function () { this.blip(160, 110, 0.15, 'square', 0.2); },
  waveClear: function () {
    var self = this;
    [523, 659, 784, 1046].forEach(function (f, i) {
      setTimeout(function () { self.blip(f, f, 0.18, 'triangle', 0.25); }, i * 90);
    });
  },
  bossWarn: function () { this.blip(110, 55, 0.8, 'sawtooth', 0.35); },
  gameOver: function () {
    var self = this;
    [392, 311, 233, 175].forEach(function (f, i) {
      setTimeout(function () { self.blip(f, f * 0.94, 0.35, 'triangle', 0.3); }, i * 180);
    });
  },
  medal: function () { this.blip(1046, 1568, 0.2, 'sine', 0.25); },

  // Simple dark harbor music: a slow minor arpeggio, one note per step.
  updateMusic: function (dt) {
    if (!this.musicOn || G.muted) return;
    if (!this.ctx) return;
    this.musicTimer -= dt;
    if (this.musicTimer > 0) return;
    this.musicTimer = 0.24;
    var scale = [110, 130.8, 146.8, 164.8, 196, 220, 261.6, 329.6];
    var seq = [0, 2, 4, 7, 4, 2, 5, 3, 0, 2, 4, 6, 5, 4, 3, 1];
    var n = seq[this.musicStep % seq.length];
    this.musicStep++;
    try {
      var t = this.ctx.currentTime;
      var o = this.ctx.createOscillator();
      var g = this.ctx.createGain();
      o.type = 'triangle';
      o.frequency.value = scale[n] || 110;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.5, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
      o.connect(g);
      g.connect(this.musicGain);
      o.start(t);
      o.stop(t + 0.55);
    } catch (e) { /* audio is best-effort */ }
  },
};
