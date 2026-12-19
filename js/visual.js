/* Spectrum: turns whatever the mic hears (a record, a band, the horn) into light. Just for fun. */
window.W = window.W || {};
(function () {
  const V = W.visual = {};
  const T = W.theory;
  let stream = null, src = null, an = null, raf = null, running = false;
  let freqDb = null, timeBuf = null, cv = null, g = null, Wd = 0, Ht = 0, dpr = 1;
  let semi = new Float32Array(128), semiSm = new Float32Array(128), chroma = new Float32Array(12), chromaSm = new Float32Array(12);
  let peak = 1e-4, level = 0, levelSm = 0, lastLevel = 0, note = null, noteHold = 0, particles = [], rot = 0, lastTick = 0, uiHidden = false;
  const LO = 24, HI = 108; // C1..C8

  V.MODES = [
    { id: 'bloom', name: 'Bloom' },
    { id: 'halo', name: 'Halo' },
    { id: 'river', name: 'Note River' },
    { id: 'waterfall', name: 'Waterfall' }
  ];
  V.PALETTES = [
    { id: 'rainbow', name: 'Rainbow notes' },
    { id: 'mardi', name: 'Mardi Gras' },
    { id: 'brass', name: 'Brass & fire' },
    { id: 'ice', name: 'Mile High ice' }
  ];
  const opt = () => W.S.visual;

  // ---------- color ----------
  // Each pitch class gets a color. Rainbow walks the circle of fifths, so related notes look related.
  function pcColor(pc, light, alpha) {
    const p = opt().palette;
    const fifths = (pc * 7) % 12; // position on the circle of fifths
    let hue, sat = 85;
    if (p === 'mardi') hue = [275, 135, 45][fifths % 3] + (fifths - 6) * 2;
    else if (p === 'brass') { hue = 8 + fifths * 4.5; sat = 92; }
    else if (p === 'ice') { hue = 175 + fifths * 6.5; sat = 75; }
    else hue = fifths * 30;
    return `hsla(${hue},${sat}%,${light}%,${alpha == null ? 1 : alpha})`;
  }
  function bg() { return opt().palette === 'ice' ? [6, 12, 22] : opt().palette === 'mardi' ? [14, 8, 22] : [12, 8, 6]; }

  // ---------- audio analysis ----------
  function analyse() {
    an.getFloatFrequencyData(freqDb);
    an.getFloatTimeDomainData(timeBuf);
    const sr = W.audio.ctx().sampleRate, binHz = sr / an.fftSize;
    const sens = opt().sens || 1;
    // energy per semitone: strongest bin inside +-half a semitone
    let maxE = 0;
    for (let m = LO; m <= HI; m++) {
      const f = 440 * Math.pow(2, (m - 69) / 12);
      const b0 = Math.max(1, Math.floor(f * 0.9715 / binHz)), b1 = Math.min(freqDb.length - 1, Math.ceil(f * 1.0293 / binHz));
      let e = 0;
      for (let b = b0; b <= b1; b++) { const v = Math.pow(10, freqDb[b] / 20); if (v > e) e = v; }
      // gentle tilt so bass doesn't swamp everything and highs still sparkle
      e *= 0.6 + (m - LO) / (HI - LO) * 0.9;
      semi[m] = e;
      if (e > maxE) maxE = e;
    }
    // automatic gain: follow the loudest moments, fade slowly
    peak = Math.max(maxE, peak * 0.995, 2e-4);
    const gate = 0.06 / sens;
    chroma.fill(0);
    for (let m = LO; m <= HI; m++) {
      let v = semi[m] / peak;
      v = v < gate ? 0 : (v - gate) / (1 - gate);
      v = Math.min(1, v * sens);
      semiSm[m] = Math.max(v, semiSm[m] * 0.86);
      chroma[m % 12] += v * v;
    }
    let cMax = 0; for (let i = 0; i < 12; i++) if (chroma[i] > cMax) cMax = chroma[i];
    for (let i = 0; i < 12; i++) { const v = cMax ? Math.sqrt(chroma[i] / cMax) : 0; chromaSm[i] = Math.max(v * Math.min(1, cMax * 4), chromaSm[i] * 0.9); }
    // loudness
    let rms = 0; for (let i = 0; i < timeBuf.length; i += 4) rms += timeBuf[i] * timeBuf[i];
    rms = Math.sqrt(rms / (timeBuf.length / 4));
    level = Math.min(1, rms * 6 * sens);
    lastLevel = levelSm;
    levelSm = levelSm * 0.8 + level * 0.2;
    // the note being played (works best on one horn at a time)
    const r = W.tuner && W.tuner._detect ? W.tuner._detect(timeBuf.subarray(timeBuf.length - 8192), sr) : {};
    const now = performance.now();
    if (r.f && r.f > 25 && r.f < 2000 && r.conf > 0.8 && rms > 0.01) {
      const m = 69 + 12 * Math.log2(r.f / ((W.S.profile.a4) || 440));
      note = { midi: Math.round(m), t: now };
      noteHold = now;
    } else if (now - noteHold > 600) note = null;
  }

  // ---------- drawing ----------
  function fade(a) { const [r, gg, b] = bg(); g.fillStyle = `rgba(${r},${gg},${b},${a})`; g.fillRect(0, 0, Wd, Ht); }
  function spawn(x, y, pc, n, speed) {
    for (let i = 0; i < n && particles.length < 400; i++) {
      const a = Math.random() * Math.PI * 2, s = (0.4 + Math.random()) * speed;
      particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 1, pc, r: 1 + Math.random() * 2.5 });
    }
  }
  function drawParticles() {
    g.globalCompositeOperation = 'lighter';
    for (const p of particles) {
      p.x += p.vx; p.y += p.vy; p.vx *= 0.985; p.vy *= 0.985; p.life -= 0.012;
      g.fillStyle = pcColor(p.pc, 65, p.life * 0.8);
      g.beginPath(); g.arc(p.x, p.y, p.r, 0, 6.283); g.fill();
    }
    particles = particles.filter(p => p.life > 0);
    g.globalCompositeOperation = 'source-over';
  }
  function centerNote(cx, cy, size) {
    const label = note ? T.name(note.midi + ({ concert: 0, Bb: 2, Eb: 9, F: 7 }[W.S.profile.transpose] || 0)) : topPcName();
    if (!label || levelSm < 0.02) return;
    const pc = note ? ((note.midi % 12) + 12) % 12 : topPc();
    g.font = `900 ${size}px Rockwell, "Roboto Slab", Georgia, serif`;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.shadowColor = pcColor(pc, 60, 0.9); g.shadowBlur = size * 0.4;
    g.fillStyle = `rgba(255,248,235,${Math.min(1, 0.35 + levelSm * 2)})`;
    g.fillText(label, cx, cy);
    g.shadowBlur = 0;
  }
  function topPc() { let b = 0; for (let i = 1; i < 12; i++) if (chromaSm[i] > chromaSm[b]) b = i; return b; }
  function topPcName() { const b = topPc(); return chromaSm[b] > 0.25 ? T.name(b) : ''; }
  const onset = () => levelSm - lastLevel > 0.035;

  // Bloom: 12 petals on the circle of fifths, an orb that breathes with the volume
  function drawBloom() {
    fade(0.18);
    const cx = Wd / 2, cy = Ht / 2, R = Math.min(Wd, Ht) * 0.42;
    const breathe = 1 + Math.sin(performance.now() / 1400) * 0.02;
    g.globalCompositeOperation = 'lighter';
    for (let k = 0; k < 12; k++) {
      const pc = (k * 7) % 12; // fifths order
      const v = chromaSm[pc];
      const a = k / 12 * Math.PI * 2 - Math.PI / 2;
      const len = R * (0.2 + v * 0.8) * breathe;
      const w = 0.17 + v * 0.12;
      const x1 = cx + Math.cos(a) * len, y1 = cy + Math.sin(a) * len;
      const grad = g.createRadialGradient(cx, cy, R * 0.05, cx, cy, len);
      grad.addColorStop(0, pcColor(pc, 70, 0.0));
      grad.addColorStop(0.5, pcColor(pc, 50, 0.08 + v * 0.3));
      grad.addColorStop(1, pcColor(pc, 62, 0.06 + v * 0.55));
      g.fillStyle = grad;
      g.beginPath();
      g.moveTo(cx, cy);
      g.quadraticCurveTo(cx + Math.cos(a - w) * len * 0.75, cy + Math.sin(a - w) * len * 0.75, x1, y1);
      g.quadraticCurveTo(cx + Math.cos(a + w) * len * 0.75, cy + Math.sin(a + w) * len * 0.75, cx, cy);
      g.fill();
      if (v > 0.65 && onset()) spawn(x1, y1, pc, 6, 2.2);
      // note name at the rim
      g.globalCompositeOperation = 'source-over';
      g.font = `700 ${Math.max(11, R * 0.075)}px -apple-system, Segoe UI, Roboto, sans-serif`;
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillStyle = pcColor(pc, 80, 0.25 + v * 0.75);
      g.fillText(T.name(pc), cx + Math.cos(a) * (R + 16), cy + Math.sin(a) * (R + 16));
      g.globalCompositeOperation = 'lighter';
    }
    const orb = R * (0.07 + levelSm * 0.16);
    const pc = note ? ((note.midi % 12) + 12) % 12 : topPc();
    const og = g.createRadialGradient(cx, cy, 0, cx, cy, orb * 1.6);
    og.addColorStop(0, 'rgba(255,250,235,.55)'); og.addColorStop(0.35, pcColor(pc, 60, 0.35)); og.addColorStop(1, pcColor(pc, 50, 0));
    g.fillStyle = og; g.beginPath(); g.arc(cx, cy, orb * 1.6, 0, 6.283); g.fill();
    g.globalCompositeOperation = 'source-over';
    drawParticles();
    centerNote(cx, cy, R * 0.3);
  }

  // Halo: a ring of every semitone from C1 to C8, spiralling out by octave
  function drawHalo() {
    fade(0.22);
    const cx = Wd / 2, cy = Ht / 2, R = Math.min(Wd, Ht) * 0.16, span = Math.min(Wd, Ht) * 0.3;
    rot += 0.002;
    g.globalCompositeOperation = 'lighter';
    g.lineCap = 'round';
    for (let m = LO; m <= HI; m++) {
      const v = semiSm[m]; if (v < 0.02) continue;
      const pc = m % 12, oct = (m - LO) / 12;
      const a = rot + (pc / 12) * Math.PI * 2 - Math.PI / 2;
      const r0 = R + oct * span / 7;
      const r1 = r0 + v * span * 0.55;
      g.strokeStyle = pcColor(pc, 50 + v * 25, 0.25 + v * 0.75);
      g.lineWidth = 2 + v * 7;
      g.beginPath(); g.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); g.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); g.stroke();
      if (v > 0.8 && onset()) spawn(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1, pc, 4, 1.6);
    }
    // bass pulse
    let bass = 0; for (let m = LO; m < LO + 24; m++) bass = Math.max(bass, semiSm[m]);
    g.strokeStyle = pcColor(topPc(), 60, 0.25 + bass * 0.6);
    g.lineWidth = 2 + bass * 10;
    g.beginPath(); g.arc(cx, cy, R * (0.75 + bass * 0.25), 0, 6.283); g.stroke();
    g.globalCompositeOperation = 'source-over';
    drawParticles();
    centerNote(cx, cy, R * 0.85);
  }

  // Note River: notes flow right to left like a glowing piano roll, low notes at the bottom
  let riverX = 0;
  function drawRiver() {
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.drawImage(cv, -Math.round(2 * dpr), 0);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const [r, gg, b] = bg();
    g.fillStyle = `rgb(${r},${gg},${b})`; g.fillRect(Wd - 2, 0, 2, Ht);
    const lo = 28, hi = 96, rowH = Ht / (hi - lo + 1);
    g.globalCompositeOperation = 'lighter';
    for (let m = lo; m <= hi; m++) {
      const v = semiSm[m]; if (v < 0.08) continue;
      const y = Ht - (m - lo + 0.5) * rowH;
      g.fillStyle = pcColor(m % 12, 45 + v * 30, v);
      g.fillRect(Wd - 2, y - Math.max(1.2, rowH * 0.42), 2, Math.max(2.4, rowH * 0.84));
    }
    g.globalCompositeOperation = 'source-over';
    // live edge with octave labels
    const ov = document.getElementById('vz-labels');
    if (ov && !ov.dataset.done) {
      let s = ''; for (let m = 36; m <= hi; m += 12) s += `<span style="bottom:${((m - lo + 0.5) / (hi - lo + 1)) * 100}%">C${m / 12 - 1}</span>`;
      ov.innerHTML = s; ov.dataset.done = 1;
    }
  }

  // Waterfall: classic spectrogram, every frequency from deep pedal tones up, colored by note
  function drawWaterfall() {
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.drawImage(cv, 0, Math.round(2 * dpr));
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const [r, gg, b] = bg();
    g.fillStyle = `rgb(${r},${gg},${b})`; g.fillRect(0, 0, Wd, 2);
    const lo = LO, hi = HI, colW = Wd / (hi - lo + 1);
    g.globalCompositeOperation = 'lighter';
    for (let m = lo; m <= hi; m++) {
      const v = semiSm[m]; if (v < 0.04) continue;
      g.fillStyle = pcColor(m % 12, 30 + v * 45, Math.min(1, v * 1.2));
      g.fillRect((m - lo) * colW, 0, colW + 0.5, 2);
    }
    g.globalCompositeOperation = 'source-over';
    const ov = document.getElementById('vz-labels');
    if (ov && !ov.dataset.done) {
      let s = ''; for (let m = 24; m <= hi; m += 12) s += `<span class="x" style="left:${((m - lo) / (hi - lo + 1)) * 100}%">C${m / 12 - 1}</span>`;
      ov.innerHTML = s; ov.dataset.done = 1;
    }
  }

  function frame() {
    if (!running) return;
    raf = requestAnimationFrame(frame);
    analyse();
    g.setTransform(1, 0, 0, 1, 0, 0);
    if (opt().mode === 'river' || opt().mode === 'waterfall') {
      // these scroll the pixels themselves, so draw in device pixels
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (opt().mode === 'river') drawRiver(); else drawWaterfall();
    } else {
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (opt().mode === 'halo') drawHalo(); else drawBloom();
    }
    const now = performance.now();
    if (now - lastTick >= 1000) { const s = Math.floor((now - lastTick) / 1000); lastTick += s * 1000; W.S.visual.sec += s; if (W.S.visual.sec >= 600) W.award('lightshow'); if (Math.random() < 0.1) W.save(); }
  }

  function size() {
    if (!cv) return;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    Wd = cv.clientWidth; Ht = cv.clientHeight;
    cv.width = Math.round(Wd * dpr); cv.height = Math.round(Ht * dpr);
    g = cv.getContext('2d');
    const [r, gg, b] = bg();
    g.fillStyle = `rgb(${r},${gg},${b})`; g.fillRect(0, 0, cv.width, cv.height);
    const ov = document.getElementById('vz-labels'); if (ov) { ov.innerHTML = ''; delete ov.dataset.done; }
  }

  V.start = async function () {
    if (running) return true;
    W.audio.ensure();
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
    } catch (e) { W.toast('Microphone blocked. Allow it in your browser settings to see the light show.'); return false; }
    const ctx = W.audio.ctx();
    src = ctx.createMediaStreamSource(stream);
    an = ctx.createAnalyser();
    an.fftSize = 16384; // fine enough to tell low tuba notes apart
    an.smoothingTimeConstant = 0.55;
    an.minDecibels = -100; an.maxDecibels = -10;
    src.connect(an);
    freqDb = new Float32Array(an.frequencyBinCount);
    timeBuf = new Float32Array(an.fftSize);
    running = true; peak = 1e-4; particles = [];
    lastTick = performance.now();
    W.S.visual.sessions = (W.S.visual.sessions || 0) + 1;
    W.wake(true, 'visual');
    size();
    frame();
    return true;
  };
  V.stop = function () {
    running = false;
    cancelAnimationFrame(raf);
    if (stream) stream.getTracks().forEach(t => t.stop());
    stream = null;
    try { src && src.disconnect(); } catch (e) {}
    W.wake(false, 'visual');
    W.save();
  };
  V.leave = function () { V.stop(); setHidden(false); };

  function setHidden(on) {
    uiHidden = on;
    document.body.classList.toggle('vz-full', on);
    setTimeout(size, 60);
  }

  // ---------- view ----------
  V.view = function (root) {
    const o = opt(), h = W.esc;
    root.innerHTML = `<div class="vz">
      <header class="ph vz-ui"><h1>Spectrum</h1><p class="muted">Play, or put on a record nearby, and watch it light up.</p></header>
      <div class="vz-stage ${o.mode}">
        <canvas id="vz-cv" aria-label="Music visualizer"></canvas>
        <div id="vz-labels" class="vz-labels"></div>
        ${running ? '' : `<button class="vz-start" data-a="go"><span>▶</span><b>Start the light show</b><small>Uses the microphone. Nothing is recorded or saved.</small></button>`}
        <button class="vz-exit" data-a="full" aria-label="Show controls">✕</button>
      </div>
      <div class="vz-ui">
        <div class="seg">${V.MODES.map(m => `<button class="${o.mode === m.id ? 'on' : ''}" data-mode="${m.id}">${h(m.name)}</button>`).join('')}</div>
        <div class="chips">${V.PALETTES.map(p => `<button class="chip ${o.palette === p.id ? 'on' : ''}" data-pal="${p.id}">${h(p.name)}</button>`).join('')}</div>
        <label class="f"><span>Sensitivity</span><input type="range" id="vz-sens" min="0.5" max="2.5" step="0.1" value="${o.sens}"></label>
        <div class="row"><button class="btn big grow" data-a="full">Full screen</button>${running ? '<button class="btn big" data-a="stop">Stop</button>' : ''}</div>
        <p class="small muted">${modeHelp(o.mode)}</p>
        <p class="small muted">Tip: prop the phone up facing the speaker or the bell. Tap the picture to hide everything but the lights.</p>
      </div></div>`;
    cv = root.querySelector('#vz-cv');
    size();
    if (!running) idle();
    root.onclick = async e => {
      const b = e.target.closest('button');
      if (!b) { if (e.target.closest('.vz-stage') && running) setHidden(!uiHidden); return; }
      if (b.dataset.mode) { o.mode = b.dataset.mode; W.save(); V.view(root); return; }
      if (b.dataset.pal) { o.palette = b.dataset.pal; W.save(); V.view(root); return; }
      const a = b.dataset.a;
      if (a === 'go') { if (await V.start()) V.view(root); }
      else if (a === 'stop') { V.stop(); V.view(root); }
      else if (a === 'full') { if (!running) { if (!(await V.start())) return; V.view(root); } setHidden(!uiHidden); }
    };
    root.querySelector('#vz-sens').oninput = e => { o.sens = +e.target.value; W.save(); };
  };
  function modeHelp(m) {
    return {
      bloom: 'Bloom: twelve petals, one per note, arranged around the circle of fifths. The notes in the music open up, so chords make shapes.',
      halo: 'Halo: every note from low C to high C as rays. The lowest octave is the inner ring, so the bass glows in the middle.',
      river: 'Note River: like a piano roll. Notes flow right to left at their pitch, low at the bottom, so bass lines and melodies draw themselves.',
      waterfall: 'Waterfall: every note from left (low) to right (high) falls down the screen as it’s played.'
    }[m];
  }
  // a calm preview before the mic is on
  function idle() {
    if (!g) return;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const cx = Wd / 2, cy = Ht / 2, R = Math.min(Wd, Ht) * 0.38;
    g.globalCompositeOperation = 'lighter';
    for (let k = 0; k < 12; k++) {
      const pc = (k * 7) % 12, a = k / 12 * Math.PI * 2 - Math.PI / 2, len = R * (0.45 + 0.35 * Math.abs(Math.sin(k * 1.7)));
      g.strokeStyle = pcColor(pc, 55, 0.35); g.lineWidth = 6; g.lineCap = 'round';
      g.beginPath(); g.moveTo(cx + Math.cos(a) * R * 0.15, cy + Math.sin(a) * R * 0.15); g.lineTo(cx + Math.cos(a) * len, cy + Math.sin(a) * len); g.stroke();
    }
    g.globalCompositeOperation = 'source-over';
  }
  window.addEventListener('resize', () => { if (cv && document.body.contains(cv)) size(); });

  // test hook: feed fake spectra without a microphone
  V._feed = function (fn) { an = { fftSize: 16384, getFloatFrequencyData: fn.freq, getFloatTimeDomainData: fn.time }; freqDb = new Float32Array(8192); timeBuf = new Float32Array(16384); running = true; lastTick = performance.now(); size(); frame(); };
  V._chroma = () => Array.from(chromaSm);
})();
