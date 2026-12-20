/* CodeAudio player for Qwen-SVG documents (inline it in an SVG with `codeaudio.py encode --into x.svg --player`).
 * Decodes every <audio profile="mdct-r*-h512-q9[-bandx]"> in the document exactly like codeaudio.py's reference
 * decoder (Qwen-SVG report Eq. 1-3; the "-bandx" background layer is this toolkit's own) and plays it on the first
 * click or key press (browsers block autoplay). Also exposes window.CodeAudio.decode(el) -> {rate, data}. */
(function () {
  var N = 512;
  function attr(el, k, d) { var v = el.getAttribute(k); if (v === null) v = el.getAttribute(k.toLowerCase()); return v === null ? d : v; }
  function sec(s) { return parseFloat(String(s).replace(/s$/, "")); }
  function mulberry32(a) {
    return function () {
      a = (a + 0x6D2B79F5) >>> 0; var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t = (t ^ (t + Math.imul(t ^ (t >>> 7), t | 61))) >>> 0;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  var basis = null;
  function getBasis() {
    if (basis) return basis;
    basis = new Float64Array(N * 2 * N);
    for (var k = 0; k < N; k++) for (var r = 0; r < 2 * N; r++)
      basis[k * 2 * N + r] = Math.sin(Math.PI / (2 * N) * (r + 0.5)) * Math.cos(Math.PI / N * (r + 0.5 + N / 2) * (k + 0.5));
    return basis;
  }
  function decode(el) {
    var rate = parseInt(attr(el, "rate", "16000"), 10), samples = parseInt(attr(el, "samples", "0"), 10);
    var prof = attr(el, "profile", ""), peak = attr(el, "peak", null), seed = parseInt(attr(el, "seed", "1"), 10);
    if (!/^mdct-r\d+-h512-q9/.test(prof)) throw new Error("unsupported CodeAudio profile " + prof);
    var frames = {}, maxM = 0;
    Array.prototype.forEach.call(el.getElementsByTagName("g"), function (g) {
      var base = parseFloat(attr(g, "gainDb", "0"));
      Array.prototype.forEach.call(g.getElementsByTagName("cosine"), function (c) {
        var m = Math.round(sec(attr(c, "at", "0")) * rate / N), gain = base + parseFloat(attr(c, "gainOffsetDb", "0"));
        var G = Math.pow(10, gain / 20), a = new Float64Array(N);
        attr(c, "bins", "").trim().split(/\s+/).forEach(function (run) {
          if (!run) return; var p = run.split(":"), k0 = parseInt(p[0], 10);
          p[1].split(",").forEach(function (v, i) { var q = parseInt(v, 10); a[k0 + i] = Math.sign(q) * G * Math.pow(Math.abs(q) / 9, 2); });
        });
        frames[m] = a; if (m > maxM) maxM = m;
      });
    });
    var bands = /-bandx$/.test(prof) ? Array.prototype.map.call(el.getElementsByTagName("band"), function (b) {
      var kn = attr(b, "knots", "").trim().split(/\s+/).filter(Boolean).map(function (s) { var p = s.split(":"); return [sec(p[0]), parseFloat(p[1])]; });
      if (kn.length) maxM = Math.max(maxM, Math.round(kn[kn.length - 1][0] * rate / N));
      return { lo: parseInt(attr(b, "lo"), 10), hi: parseInt(attr(b, "hi"), 10), kn: kn };
    }) : [];
    var M = maxM + 1;
    function interp(kn, t) {   // like numpy.interp: clamp at the ends
      if (t <= kn[0][0]) return kn[0][1];
      for (var i = 1; i < kn.length; i++) if (t <= kn[i][0]) { var f = (t - kn[i - 1][0]) / (kn[i][0] - kn[i - 1][0]); return kn[i - 1][1] + f * (kn[i][1] - kn[i - 1][1]); }
      return kn[kn.length - 1][1];
    }
    if (bands.length) {
      for (var m = 0; m < M; m++) {
        var a = frames[m] || (frames[m] = new Float64Array(N)), rnd = mulberry32((seed + m * 7919) >>> 0), noise = new Float64Array(N);
        for (var k = 0; k < N; k++) noise[k] = (rnd() * 2 - 1) * Math.sqrt(3);
        var t = m * N / rate;
        bands.forEach(function (b) {
          if (!b.kn.length) return; var lev = Math.pow(10, interp(b.kn, t) / 20);
          for (var k = b.lo; k < b.hi; k++) if (a[k] === 0) a[k] = noise[k] * lev;
        });
      }
    }
    var P = getBasis(), len = Math.max((M + 2) * N, samples + 2 * N), y = new Float64Array(len);
    Object.keys(frames).forEach(function (key) {
      var m = +key, a = frames[m], off = m * N;
      for (var k = 0; k < N; k++) { var w = a[k]; if (!w) continue; var row = k * 2 * N; for (var r = 0; r < 2 * N; r++) y[off + r] += w * P[row + r]; }
    });
    var n = samples || (len - N), out = new Float32Array(n), mx = 0;
    for (var i = 0; i < n; i++) { out[i] = y[N + i]; mx = Math.max(mx, Math.abs(out[i])); }
    if (peak !== null && mx > parseFloat(peak)) { var s = parseFloat(peak) / mx; for (var j = 0; j < n; j++) out[j] *= s; }
    return { rate: rate, data: out };
  }
  var api = { decode: decode, played: false };
  function play() {
    if (api.played) return; api.played = true;
    var Ctx = window.AudioContext || window.webkitAudioContext; if (!Ctx) return;
    var ctx = new Ctx();
    Array.prototype.forEach.call(document.getElementsByTagName("audio"), function (el) {
      if (!/^mdct-/.test(el.getAttribute("profile") || "")) return;
      var d = decode(el), buf = ctx.createBuffer(1, d.data.length, d.rate);
      buf.copyToChannel(d.data, 0);
      var src = ctx.createBufferSource(); src.buffer = buf; src.connect(ctx.destination); src.start();
    });
    // restart the picture's animations so sound and motion begin together
    var svg = document.documentElement;
    if (svg.setCurrentTime) svg.setCurrentTime(0);
    if (document.getAnimations) document.getAnimations().forEach(function (an) { an.currentTime = 0; an.play(); });
  }
  if (typeof window !== "undefined") {
    window.CodeAudio = api;
    window.addEventListener("click", play); window.addEventListener("keydown", play);
  }
})();
