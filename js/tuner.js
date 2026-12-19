/* Tuner (microphone pitch detection + intonation graph + note tendencies) and drone. */
window.W = window.W || {};
(function () {
  const T = W.theory;
  const TU = W.tuner = {};
  let stream = null, analyser = null, src = null, raf = null, buf = null, running = false;
  let hist = []; // {t, c, midi}
  let stable = { midi: null, since: 0 }, hold = { midi: null, since: 0, best: 0 }, hold3 = { since: 0 };
  let lastSample = 0, lastSignal = 0, lastTick = 0, cur = null;
  const GRAPH_SEC = 12;
  const OFFSET = { concert: 0, Bb: 2, Eb: 9, F: 7 };
  let drone = { pc: 10, oct: 1, kind: 'organ', fifth: false, octave: false, vol: 0.6 };

  // ---------- pitch detection (YIN on a 4x-downsampled buffer) ----------
  function detect(data, rate) {
    const D = 4, n = Math.floor(data.length / D), sr = rate / D;
    const x = new Float32Array(n);
    let rms = 0;
    for (let i = 0; i < n; i++) { let s = 0; for (let j = 0; j < D; j++) s += data[i * D + j]; x[i] = s / D; rms += x[i] * x[i]; }
    rms = Math.sqrt(rms / n);
    if (rms < 0.006) return { rms };
    const maxLag = Math.min(Math.floor(sr / 26), Math.floor(n / 2)), minLag = Math.floor(sr / 1100);
    const W2 = n - maxLag;
    const d = new Float32Array(maxLag + 1);
    for (let tau = minLag; tau <= maxLag; tau++) {
      let s = 0;
      for (let i = 0; i < W2; i++) { const v = x[i] - x[i + tau]; s += v * v; }
      d[tau] = s;
    }
    // cumulative mean normalized difference
    let run = 0; const cm = new Float32Array(maxLag + 1); cm[0] = 1;
    for (let tau = 1; tau <= maxLag; tau++) { if (tau < minLag) { cm[tau] = 1; continue; } run += d[tau]; cm[tau] = run ? d[tau] * (tau - minLag + 1) / run : 1; }
    let tau = -1;
    for (let t = minLag + 1; t < maxLag; t++) {
      if (cm[t] < 0.13) { while (t + 1 < maxLag && cm[t + 1] < cm[t]) t++; tau = t; break; }
    }
    if (tau < 0) { // fall back to global min if clear enough
      let mn = 1, mi = -1; for (let t = minLag + 1; t < maxLag; t++) if (cm[t] < mn) { mn = cm[t]; mi = t; }
      if (mn < 0.25) tau = mi; else return { rms };
    }
    const a = cm[tau - 1], b = cm[tau], c = cm[tau + 1];
    const shift = (a + c - 2 * b) ? (a - c) / (2 * (a + c - 2 * b)) : 0;
    let f = sr / (tau + shift);
    // refine higher notes at the full sample rate (the 4x downsampled lag is too coarse up there)
    if (f > 120) {
      const t0 = rate / f, lo = Math.max(2, Math.floor(t0 - D * 1.5)), hi = Math.ceil(t0 + D * 1.5);
      const Wn = Math.min(data.length - hi - 1, 4096);
      const dd = [];
      for (let T = lo - 1; T <= hi + 1; T++) { let s = 0; for (let i = 0; i < Wn; i++) { const v = data[i] - data[i + T]; s += v * v; } dd.push(s); }
      let mi = 1; for (let i = 1; i < dd.length - 1; i++) if (dd[i] < dd[mi]) mi = i;
      const p = dd[mi - 1], q = dd[mi], r2 = dd[mi + 1];
      const sh = (p + r2 - 2 * q) ? (p - r2) / (2 * (p + r2 - 2 * q)) : 0;
      const T = lo - 1 + mi + sh;
      if (Math.abs(T - t0) < D * 1.5) f = rate / T;
    }
    return { f, rms, conf: 1 - b };
  }
  TU._detect = detect; // for tests

  function toNote(f) {
    const a4 = W.S.profile.a4 || 440;
    const m = 69 + 12 * Math.log2(f / a4);
    const midi = Math.round(m);
    return { midi, cents: (m - midi) * 100 };
  }

  TU.start = async function () {
    if (running) return;
    W.audio.ensure();
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
    } catch (e) {
      W.toast('Microphone blocked. Allow it in your browser settings to use the tuner.');
      return false;
    }
    const ctx = W.audio.ctx();
    src = ctx.createMediaStreamSource(stream);
    analyser = ctx.createAnalyser();
    analyser.fftSize = 8192;
    src.connect(analyser);
    buf = new Float32Array(analyser.fftSize);
    running = true;
    W.S.tuner.sessions++;
    W.wake(true, 'tuner');
    lastTick = performance.now();
    loop();
    return true;
  };
  TU.stop = function () {
    running = false;
    cancelAnimationFrame(raf);
    if (stream) stream.getTracks().forEach(t => t.stop());
    stream = null;
    try { src && src.disconnect(); } catch (e) {}
    W.wake(false, 'tuner');
    W.save();
  };
  TU.running = () => running;

  let frame = 0;
  function loop() {
    if (!running) return;
    raf = requestAnimationFrame(loop);
    if (frame++ % 2) return; // ~30 fps is plenty
    analyser.getFloatTimeDomainData(buf);
    const r = detect(buf, W.audio.ctx().sampleRate);
    const now = performance.now();
    if (r.f && r.f > 25 && r.f < 1100) {
      const nt = toNote(r.f);
      lastSignal = now;
      if (stable.midi !== nt.midi) { stable = { midi: nt.midi, since: now }; }
      // light smoothing
      if (cur && cur.midi === nt.midi) nt.cents = cur.cents * 0.6 + nt.cents * 0.4;
      cur = { midi: nt.midi, cents: nt.cents, f: r.f };
      hist.push({ t: now, c: nt.cents, midi: nt.midi });
      const steady = now - stable.since > 300;
      // tendencies
      if (steady && now - lastSample > 120) {
        lastSample = now;
        const rec = W.S.tuner.notes[nt.midi] || (W.S.tuner.notes[nt.midi] = { n: 0, sum: 0, sq: 0 });
        rec.n++; rec.sum += nt.cents; rec.sq += nt.cents * nt.cents;
      }
      // long-tone hold
      if (Math.abs(nt.cents) <= 5 && steady) {
        if (hold.midi !== nt.midi || !hold.since) hold = { midi: nt.midi, since: now, best: hold.best };
      } else hold.since = 0;
      if (Math.abs(nt.cents) <= 3 && steady) { if (!hold3.since) hold3.since = now; if (now - hold3.since > 5000 && !W.S.achievements.bullseye) W.award('bullseye'); }
      else hold3.since = 0;
    } else {
      if (now - lastSignal > 250) { cur = null; hold.since = 0; hold3.since = 0; }
    }
    while (hist.length && now - hist[0].t > GRAPH_SEC * 1000) hist.shift();
    // time tracking: count seconds with sound in the last 2 seconds
    if (now - lastTick >= 1000) {
      const secs = Math.floor((now - lastTick) / 1000);
      lastTick += secs * 1000;
      if (now - lastSignal < 2000) W.track('tuner', secs);
    }
    const holdSec = hold.since ? (now - hold.since) / 1000 : 0;
    if (holdSec > (W.S.tuner.bestHold || 0)) W.S.tuner.bestHold = Math.round(holdSec * 10) / 10;
    draw(holdSec);
  }

  function noteLabel(midi) {
    const m = midi + (OFFSET[W.S.profile.transpose] || 0);
    return { n: T.name(m), o: Math.floor(m / 12) - 1 };
  }

  function draw(holdSec) {
    const el = document.getElementById('tn-note');
    if (!el) return;
    const needle = document.getElementById('tn-needle');
    const cents = document.getElementById('tn-cents');
    const freq = document.getElementById('tn-freq');
    const holdEl = document.getElementById('tn-hold');
    if (cur) {
      const L = noteLabel(cur.midi);
      el.innerHTML = `${L.n}<sub>${L.o}</sub>`;
      const c = cur.cents;
      const cls = Math.abs(c) <= 5 ? 'in' : Math.abs(c) <= 15 ? 'near' : 'out';
      el.className = 'tn-note ' + cls;
      needle.style.transform = `rotate(${Math.max(-50, Math.min(50, c)) * 1.4}deg)`;
      needle.className = 'needle ' + cls;
      cents.textContent = (c > 0 ? '+' : '') + Math.round(c) + '¢ ' + (Math.abs(c) <= 5 ? 'in tune' : c > 0 ? 'sharp' : 'flat');
      freq.textContent = cur.f.toFixed(1) + ' Hz';
    } else {
      el.innerHTML = '–'; el.className = 'tn-note';
      needle.style.transform = 'rotate(0deg)'; needle.className = 'needle';
      cents.textContent = running ? 'Play a note…' : 'Tap Start';
      freq.textContent = '';
    }
    holdEl.textContent = holdSec >= 1 ? `Holding in tune: ${holdSec.toFixed(1)}s` : `Best in-tune hold: ${(W.S.tuner.bestHold || 0).toFixed(1)}s`;
    graph();
  }

  function graph() {
    const cv = document.getElementById('tn-graph');
    if (!cv) return;
    const dpr = window.devicePixelRatio || 1;
    const w = cv.clientWidth, hh = cv.clientHeight;
    if (cv.width !== w * dpr) { cv.width = w * dpr; cv.height = hh * dpr; }
    const g = cv.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, w, hh);
    const y = c => hh / 2 - (Math.max(-50, Math.min(50, c)) / 50) * (hh / 2 - 6);
    g.fillStyle = 'rgba(63,155,95,.18)';
    g.fillRect(0, y(5), w, y(-5) - y(5));
    g.strokeStyle = 'rgba(243,230,204,.18)'; g.lineWidth = 1;
    [-25, 0, 25].forEach(c => { g.beginPath(); g.moveTo(0, y(c)); g.lineTo(w, y(c)); g.stroke(); });
    g.fillStyle = 'rgba(243,230,204,.5)'; g.font = '10px system-ui';
    g.fillText('+25¢', 4, y(25) - 3); g.fillText('−25¢', 4, y(-25) + 11);
    const now = performance.now();
    let prev = null;
    for (const p of hist) {
      const x = w - ((now - p.t) / (GRAPH_SEC * 1000)) * w;
      const yy = y(p.c);
      const a = Math.abs(p.c);
      g.strokeStyle = a <= 5 ? '#5cc98a' : a <= 15 ? '#e0b44c' : '#e0645c';
      g.lineWidth = 2.5;
      if (prev && p.t - prev.t < 150 && prev.midi === p.midi) { g.beginPath(); g.moveTo(prev.x, prev.y); g.lineTo(x, yy); g.stroke(); }
      else if (prev && prev.midi !== p.midi) {
        g.fillStyle = 'rgba(243,230,204,.7)';
        const L = noteLabel(p.midi); g.fillText(L.n + L.o, x + 2, 12);
      }
      prev = { x, y: yy, t: p.t, midi: p.midi };
    }
  }

  // ---------- view ----------
  TU.view = function (root) {
    const notes = Object.entries(W.S.tuner.notes).filter(([, r]) => r.n >= 15).map(([m, r]) => ({ m: +m, avg: r.sum / r.n, n: r.n })).sort((a, b) => a.m - b.m);
    const pcs = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'];
    root.innerHTML = `<header class="ph"><h1>Tuner</h1><p class="muted">A = ${W.S.profile.a4} Hz · ${W.S.profile.transpose === 'concert' ? 'Concert pitch' : 'Showing ' + W.S.profile.transpose.replace('b', '♭') + ' names'}</p></header>
      <div class="card tuner">
        <div class="gauge"><div class="arc"></div><div class="ticks">${[-50, -25, 0, 25, 50].map(c => `<i style="transform:rotate(${c * 1.4}deg)"></i>`).join('')}</div><div id="tn-needle" class="needle"></div></div>
        <div id="tn-note" class="tn-note">–</div>
        <div id="tn-cents" class="tn-cents">Tap Start</div>
        <div id="tn-freq" class="small muted"></div>
        <canvas id="tn-graph" class="graph" aria-label="Intonation graph, last 12 seconds"></canvas>
        <div id="tn-hold" class="small center"></div>
        <button class="btn go big" data-a="mic">${running ? 'Stop' : 'Start tuner'}</button>
        <div class="row a4"><button class="chip" data-a="a4-">−</button><span>A4 = <b id="a4v">${W.S.profile.a4}</b></span><button class="chip" data-a="a4+">+</button></div>
      </div>
      <div class="card">
        <h2>Drone</h2>
        <div class="pcs">${pcs.map((p, i) => `<button class="chip ${drone.pc === i ? 'on' : ''}" data-pc="${i}">${p}</button>`).join('')}</div>
        <div class="row wrap">
          <label class="f inline"><span>Octave</span><select id="dr-oct">${[0, 1, 2, 3, 4].map(o => `<option value="${o}" ${drone.oct === o ? 'selected' : ''}>${o}${o === 1 ? ' (tuba low)' : o === 2 ? ' (tuba mid)' : ''}</option>`).join('')}</select></label>
          <label class="f inline"><span>Sound</span><select id="dr-kind">${[['organ', 'Organ'], ['brass', 'Brass'], ['cello', 'Strings'], ['sine', 'Pure']].map(([k, l]) => `<option value="${k}" ${drone.kind === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
        </div>
        <div class="row wrap"><button class="chip ${drone.fifth ? 'on' : ''}" data-a="fifth">+ Fifth</button><button class="chip ${drone.octave ? 'on' : ''}" data-a="octave">+ Octave</button>
          <label class="f inline grow"><span>Volume</span><input type="range" id="dr-vol" min="0.05" max="1" step="0.05" value="${drone.vol}"></label></div>
        <button class="btn big ${W.audio.droneIsOn() ? 'on' : 'go'}" data-a="drone">${W.audio.droneIsOn() ? 'Stop drone' : 'Start drone'}</button>
        <p class="small muted">Tip: tuner and drone together work best with headphones, so the mic hears you and not the drone.</p>
      </div>
      <div class="card">
        <h2>Your tendencies</h2>
        <p class="small muted">Average pitch on each note you’ve held, across every tuner session. Great for spotting partials that run sharp or flat.</p>
        ${notes.length ? `<div class="tend">${notes.map(x => {
          const L = noteLabel(x.m); const a = Math.abs(x.avg);
          return `<div class="trow"><span class="tn">${L.n}${L.o}</span><span class="tbar"><i class="${a <= 5 ? 'in' : a <= 12 ? 'near' : 'out'}" style="${x.avg >= 0 ? 'left:50%' : 'right:50%'};width:${Math.min(50, a)}%"></i></span><span class="tv">${x.avg > 0 ? '+' : ''}${x.avg.toFixed(0)}¢</span></div>`;
        }).join('')}</div><button class="link" data-a="resetT">Reset tendencies</button>` : '<p class="muted">Hold a few notes with the tuner on and they’ll show up here.</p>'}
      </div>`;
    root.onclick = async e => {
      const b = e.target.closest('button'); if (!b) return;
      const a = b.dataset.a;
      if (a === 'mic') { if (running) TU.stop(); else await TU.start(); TU.view(root); draw(0); }
      else if (a === 'a4-' || a === 'a4+') { W.S.profile.a4 = Math.max(430, Math.min(450, W.S.profile.a4 + (a === 'a4+' ? 1 : -1))); W.S.profile.updated = Date.now(); W.save(); document.getElementById('a4v').textContent = W.S.profile.a4; if (W.audio.droneIsOn()) startDrone(); }
      else if (b.dataset.pc) { drone.pc = +b.dataset.pc; if (W.audio.droneIsOn()) startDrone(); TU.view(root); }
      else if (a === 'fifth' || a === 'octave') { drone[a] = !drone[a]; if (W.audio.droneIsOn()) startDrone(); TU.view(root); }
      else if (a === 'drone') { if (W.audio.droneIsOn()) stopDrone(); else startDrone(); TU.view(root); }
      else if (a === 'resetT') { if (confirm('Clear your saved note tendencies? Everything else stays.')) { W.S.tuner.notes = {}; W.save(); TU.view(root); } }
    };
    root.querySelector('#dr-oct').onchange = e => { drone.oct = +e.target.value; if (W.audio.droneIsOn()) startDrone(); };
    root.querySelector('#dr-kind').onchange = e => { drone.kind = e.target.value; if (W.audio.droneIsOn()) startDrone(); };
    root.querySelector('#dr-vol').oninput = e => { drone.vol = +e.target.value; W.audio.droneVol(drone.vol); };
    draw(0);
  };
  let droneTimer = null;
  function startDrone() {
    W.audio.droneOn(12 * (drone.oct + 1) + drone.pc, drone);
    clearInterval(droneTimer);
    droneTimer = setInterval(() => { if (W.audio.droneIsOn()) W.track('drone', 1); }, 1000);
    W.wake(true, 'drone');
  }
  function stopDrone() { W.audio.droneOff(); clearInterval(droneTimer); W.wake(false, 'drone'); }
  TU.stopDrone = stopDrone;
  TU.droneLabel = () => ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'][drone.pc];
  // the mic stops when you leave the Tuner tab; the drone keeps going (e.g. under the metronome)
  TU.leave = function () { if (running) TU.stop(); };
})();
