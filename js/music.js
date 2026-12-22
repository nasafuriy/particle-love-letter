/* ============================================================
   RomanticMusic plays a soft melody with the Web Audio API.
   Set SITE_CONFIG.music.src to play a recorded track instead.
   ============================================================ */
(function () {
  'use strict';

  var mtof = function (m) { return 440 * Math.pow(2, (m - 69) / 12); };
  var TAU = Math.PI * 2;

  // Chord progression in F-sharp minor, D, A and E.
  var PROG = [
    { pad: [54, 57, 61],       tones: [66, 69, 73, 78, 81] }, // F#m
    { pad: [50, 57, 62],       tones: [66, 69, 74, 78, 81] }, // D
    { pad: [45, 52, 57, 61],   tones: [64, 69, 73, 76, 81] }, // A
    { pad: [52, 59, 64],       tones: [64, 68, 71, 76, 80] }  // E
  ];
  var PATTERN = [
    [1, 3, 2, 4, 3, 2, 4, 3],
    [0, 2, 1, 3, 2, 4, 3, 1],
    [1, 2, 3, 4, 2, 3, 4, 2],
    [0, 2, 1, 3, 2, 4, 3, 2]
  ];
  var STEPS = 8;
  var STEP = 0.43; // Eighth notes at about 70 bpm.

  function RomanticMusic(opts) {
    opts = opts || {};
    this.volume = typeof opts.volume === 'number' ? opts.volume : 0.24;
    this.src = opts.src || '';
    this.playing = false;
    this.ctx = null;
    this.audio = null;
    this.timer = null;
    this.nextChordTime = 0;
    this.chordIdx = 0;
    this._onVis = this._onVis.bind(this);
  }

  RomanticMusic.prototype.toggle = function () {
    if (this.playing) { this.stop(); return Promise.resolve(false); }
    return this.start();
  };

  RomanticMusic.prototype.start = function () {
    var self = this;
    if (this.playing) return Promise.resolve(true);

    if (this.src) {
      if (!this.audio) {
        this.audio = new Audio(this.src);
        this.audio.loop = true;
        this.audio.preload = 'auto';
      }
      this.audio.volume = Math.min(1, this.volume * 2.2);
      var p = this.audio.play();
      this.playing = true;
      return Promise.resolve(p).then(function () { return true; }).catch(function () { self.playing = false; return false; });
    }

    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return Promise.resolve(false);
    if (!this.ctx) this._buildSynth(new AC());
    var ctx = this.ctx;
    var now = ctx.currentTime;

    // Reset the scheduler.
    this.nextChordTime = now + 0.09;
    this.chordIdx = 0;
    if (this.timer) clearInterval(this.timer);
    this.timer = setInterval(function () { self._tick(); }, 120);
    document.addEventListener('visibilitychange', this._onVis);

    var resume = ctx.state === 'suspended' ? ctx.resume() : Promise.resolve();
    this.playing = true;
    this.master.gain.cancelScheduledValues(now);
    this.master.gain.setValueAtTime(0.0001, now);
    this.master.gain.exponentialRampToValueAtTime(this.volume, now + 1.4);
    return resume.then(function () { return true; }).catch(function () { return true; });
  };

  RomanticMusic.prototype.stop = function () {
    if (!this.playing) return;
    this.playing = false;
    if (this.timer) { clearInterval(this.timer); this.timer = null; }
    document.removeEventListener('visibilitychange', this._onVis);
    if (this.audio) { this.audio.pause(); return; }
    if (this.ctx && this.master) {
      var now = this.ctx.currentTime;
      var g = this.master.gain;
      g.cancelScheduledValues(now);
      g.setValueAtTime(Math.max(0.0001, g.value), now);
      g.exponentialRampToValueAtTime(0.0001, now + 0.45);
    }
  };

  RomanticMusic.prototype._onVis = function () {
    if (!this.ctx || this.audio) return;
    if (document.hidden) { this.ctx.suspend().catch(function () {}); }
    else if (this.playing) {
      var self = this;
      this.ctx.resume().then(function () {
        self.nextChordTime = self.ctx.currentTime + 0.15;
      }).catch(function () {});
    }
  };

  /* Synthesizer */

  RomanticMusic.prototype._buildSynth = function (ctx) {
    this.ctx = ctx;

    var master = ctx.createGain();
    master.gain.value = 0.0001;

    // Soft limiter and compressor.
    var comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16;
    comp.knee.value = 24;
    comp.ratio.value = 3;
    comp.attack.value = 0.02;
    comp.release.value = 0.25;
    master.connect(comp);
    comp.connect(ctx.destination);
    this.master = master;

    // Reverb bus.
    var conv = ctx.createConvolver();
    conv.buffer = this._makeImpulse(ctx, 2.8, 3.0);
    var wet = ctx.createGain(); wet.gain.value = 0.55;
    conv.connect(wet); wet.connect(master);
    this.reverbSend = ctx.createGain();
    this.reverbSend.gain.value = 1;
    this.reverbSend.connect(conv);

    // Dry bus.
    var dry = ctx.createGain(); dry.gain.value = 0.9;
    dry.connect(master);
    this.dryBus = dry;
  };

  RomanticMusic.prototype._makeImpulse = function (ctx, seconds, decay) {
    var rate = ctx.sampleRate;
    var len = Math.floor(rate * seconds);
    var buf = ctx.createBuffer(2, len, rate);
    for (var ch = 0; ch < 2; ch++) {
      var d = buf.getChannelData(ch);
      for (var i = 0; i < len; i++) {
        var t = i / len;
        // Fade out the noise and thin it near the end.
        d[i] = (Math.random() * 2 - 1) * Math.pow(1 - t, decay) * (1 - 0.25 * t);
      }
    }
    return buf;
  };

  RomanticMusic.prototype._tick = function () {
    var ctx = this.ctx;
    if (!ctx || !this.playing) return;
    var horizon = ctx.currentTime + 0.35;
    while (this.nextChordTime < horizon) {
      var t0 = Math.max(this.nextChordTime, ctx.currentTime + 0.06);
      this._scheduleChord(this.chordIdx, t0);
      this.chordIdx = (this.chordIdx + 1) % PROG.length;
      this.nextChordTime = t0 + STEPS * STEP;
    }
  };

  RomanticMusic.prototype._scheduleChord = function (ci, t0) {
    var ch = PROG[ci];
    var i;
    for (i = 0; i < ch.pad.length; i++) {
      this._pad(mtof(ch.pad[i]), t0, 4.1, i === 0 ? 0.085 : 0.055);
    }
    var pat = PATTERN[ci % PATTERN.length];
    for (var s = 0; s < STEPS; s++) {
      var tone = ch.tones[pat[s] % ch.tones.length];
      var vel = 0.58 + (s === 0 ? 0.32 : 0) + (s % 2 === 0 ? 0.06 : 0);
      this._pluck(mtof(tone), t0 + s * STEP + Math.random() * 0.014, vel);
      if (s === 2 || s === 5) this._pluck(mtof(tone + 12), t0 + s * STEP + STEP * 0.5, 0.2);
    }
  };

  // Warm pad made from filtered triangle waves.
  RomanticMusic.prototype._pad = function (freq, t0, dur, vol) {
    var ctx = this.ctx;
    var g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + 1.15);
    g.gain.setValueAtTime(vol, t0 + dur - 1.7);
    g.gain.linearRampToValueAtTime(0.0001, t0 + dur);

    var filt = ctx.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.setValueAtTime(520, t0);
    filt.frequency.linearRampToValueAtTime(920, t0 + 1.6);
    filt.Q.value = 0.4;

    var detunes = [-6, 6];
    for (var i = 0; i < detunes.length; i++) {
      var o = ctx.createOscillator();
      o.type = 'triangle';
      o.frequency.value = freq;
      o.detune.value = detunes[i];
      o.connect(filt);
      o.start(t0);
      o.stop(t0 + dur + 0.05);
    }
    filt.connect(g);
    g.connect(this.dryBus);
    var send = ctx.createGain(); send.gain.value = 0.45;
    g.connect(send); send.connect(this.reverbSend);
  };

  // Plucked music box tone.
  RomanticMusic.prototype._pluck = function (freq, t0, vel) {
    var ctx = this.ctx;
    var out = ctx.createGain();
    out.gain.setValueAtTime(0.0001, t0);
    var peak = 0.085 * vel;
    out.gain.exponentialRampToValueAtTime(peak, t0 + 0.012);
    out.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.7);

    var parts = [
      { mul: 1, gain: 1.0, type: 'sine' },
      { mul: 2.0, gain: 0.22, type: 'sine' },
      { mul: 3.01, gain: 0.07, type: 'sine' }
    ];
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i];
      var o = ctx.createOscillator();
      o.type = p.type;
      o.frequency.value = freq * p.mul;
      var pg = ctx.createGain(); pg.gain.value = p.gain;
      o.connect(pg); pg.connect(out);
      o.start(t0);
      o.stop(t0 + 1.8);
    }
    out.connect(this.dryBus);
    var send = ctx.createGain(); send.gain.value = 0.55;
    out.connect(send); send.connect(this.reverbSend);
  };

  window.RomanticMusic = RomanticMusic;
})();
