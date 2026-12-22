// Shared scene geometry and seeded sampling.
(function () {
  'use strict';

  var TAU = Math.PI * 2;
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var clamp01 = function (v) { return clamp(v, 0, 1); };
  var lerp = function (a, b, t) { return a + (b - a) * t; };
  var smooth = function (t) { t = clamp01(t); return t * t * (3 - 2 * t); };

  // Envelope geometry uses a 1000 by 1000 scene centered at the origin.
  var ENV = { L: -280, R: 280, T: -188, B: 172, W: 560, H: 360, CX: 0, CY: -8, HEART_Y: -8 };

  // Sample the heart at u in [0, 1). The y axis points down.
  function heartPoint(u) {
    var a = u * TAU;
    var s = Math.sin(a);
    return [
      16 * s * s * s / 17,
      -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 17
    ];
  }

  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function shuffle(n, rng) {
    var arr = new Array(n);
    for (var i = 0; i < n; i++) arr[i] = i;
    for (var j = n - 1; j > 0; j--) {
      var k = Math.floor(rng() * (j + 1));
      var tmp = arr[j]; arr[j] = arr[k]; arr[k] = tmp;
    }
    return arr;
  }

  // Halftone dots shared by the canvas and the envelope particles.
  function makeHalftone(seed) {
    var rnd = mulberry32(seed || 1102);
    var dots = [];
    var stepX = 9.5, stepY = 9.2, row = 0;
    for (var gy = ENV.T + 11; gy < ENV.B - 7; gy += stepY, row++) {
      var offset = (row % 2) ? stepX * 0.5 : 0;
      for (var gx = ENV.L + 9 + offset; gx < ENV.R - 7; gx += stepX) {
        var nx = gx / 280;
        var ny = (gy - ENV.T) / ENV.H;
        var centerBias = 1 - Math.abs(nx) * 0.62 + ny * 0.28;
        var p = 0.12 + 0.42 * centerBias * centerBias;
        if (rnd() > p) continue;
        if (Math.hypot(gx, gy - ENV.HEART_Y) < 36) continue;
        var warm = rnd() < 0.12 + ny * 0.25;
        dots.push({
          x: gx + (rnd() - 0.5) * 3.6,
          y: gy + (rnd() - 0.5) * 3.0,
          r: 0.72 + rnd() * 0.62,
          col: warm ? 'rose' : 'cream',
          a: 0.28 + rnd() * 0.55,
          ph: rnd() * TAU,
          sp: 0.7 + rnd() * 1.9
        });
      }
    }
    return dots;
  }

  function heartPath(ctx, cx, cy, s) {
    ctx.beginPath();
    ctx.moveTo(cx, cy + s * 0.94);
    ctx.bezierCurveTo(cx - s * 1.08, cy + s * 0.34, cx - s * 1.06, cy - s * 0.58, cx - s * 0.5, cy - s * 0.63);
    ctx.bezierCurveTo(cx - s * 0.18, cy - s * 0.66, cx, cy - s * 0.42, cx, cy - s * 0.2);
    ctx.bezierCurveTo(cx, cy - s * 0.42, cx + s * 0.18, cy - s * 0.66, cx + s * 0.5, cy - s * 0.63);
    ctx.bezierCurveTo(cx + s * 1.06, cy - s * 0.58, cx + s * 1.08, cy + s * 0.34, cx, cy + s * 0.94);
    ctx.closePath();
  }

  window.LOVE_GEO = {
    TAU: TAU, clamp: clamp, clamp01: clamp01, lerp: lerp, smooth: smooth,
    ENV: ENV, heartPoint: heartPoint, mulberry32: mulberry32, shuffle: shuffle,
    makeHalftone: makeHalftone, heartPath: heartPath
  };
})();
