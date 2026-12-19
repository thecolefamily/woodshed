/* Groove metronome: drum patterns, swing, gap trainer, random drop-outs, tempo ramp. */
window.W = window.W || {};
(function () {
  const G = W.groove = {};
  // Hits: X accent, x normal, g ghost, . rest. Each string = one bar (or bars joined with |).
  G.PATTERNS = [
    { id: 'click', name: 'Click', desc: 'Quarter notes, accent on 1', beats: 4, div: 1, t: { clickhi: 'X...', click: '.xxx' } },
    { id: 'two4', name: 'Click on 2 & 4', desc: 'Jazz-style backbeat click', beats: 4, div: 1, t: { click: '.X.X' } },
    { id: 'eighths', name: 'Click: eighths', desc: 'Every eighth note', beats: 4, div: 2, sw: true, t: { clickhi: 'X.......', click: '..x.x.x.', rim: '.x.x.x.x' } },
    { id: 'onebar', name: 'Click: beat 1 only', desc: 'One click per bar. You keep the rest', beats: 4, div: 1, t: { clickhi: 'X...' } },
    { id: 'second', name: 'Second Line', desc: 'New Orleans street beat: bass drum with cymbal, snare on top', beats: 4, div: 4, bars: 2, sw: true, swing: 0.56,
      t: { bass: 'X.....x.x.......|X.....x.....X...', cym: '....x.......x...|....x.......x...', snare: 'X.g.g.X.g.gXg.X.|X.g.gXg.X.g.XxXx', ghost: '.g.g...g.g...g..|.g.g...g.g......' } },
    { id: 'brassfunk', name: 'Brass Band Funk', desc: 'Modern brass-band hip-hop groove', beats: 4, div: 4, sw: true, swing: 0.55,
      t: { kick: 'X......X..X.....', snare: '....X.......X...', hat: 'x.x.x.x.x.x.x.x.', tamb: '..x...x...x...x.', ghost: '.......g.g.....g' } },
    { id: 'funk', name: 'Funk 16ths', desc: 'Busy hats, ghosted snare', beats: 4, div: 4, sw: true,
      t: { kick: 'X..X..X...X.....', snare: '....X......g..Xg', ghost: '.......g.g......', hat: 'XxXxXxXxXxXxXxXx' } },
    { id: 'bounce', name: 'Bounce', desc: 'New Orleans bounce groove', beats: 4, div: 4, sw: true, swing: 0.54,
      t: { kick: 'X..x..X...X..x..', snare: '....X.......X...', clap: '....X.......X...', hat: 'x.x.x.x.x.x.x.x.' } },
    { id: 'swing', name: 'Jazz Swing', desc: 'Ride “ding ding-a ding”, hi-hat on 2 & 4', beats: 4, div: 2, sw: true, swing: 0.64,
      t: { ride: 'x.xxx.xx', hat: '..X...X.', kick: 'g.g.g.g.' } },
    { id: 'shuffle', name: 'Shuffle', desc: 'Triplet-feel shuffle', beats: 4, div: 2, sw: true, swing: 0.67,
      t: { hat: 'XxXxXxXx', kick: 'X...X...', snare: '..X...X.' } },
    { id: 'march', name: 'Street March', desc: 'Parade beat: bass drum and cymbal, snare cadence', beats: 4, div: 4, bars: 2,
      t: { bass: 'X.......X.......|X.......X.......', cym: '....X.......X...|....X.......X...', snare: 'X.x.X.xxX.x.X.x.|X.x.X.xxXxxxX...' } },
    { id: 'bossa', name: 'Bossa Nova', desc: 'Cross-stick clave over a soft kick', beats: 4, div: 4, bars: 2,
      t: { rim: 'x..x..x...x..x..|..x..x...x..x...', kick: 'X..xX..xX..xX..x|X..xX..xX..xX..x', hat: 'g.g.g.g.g.g.g.g.|g.g.g.g.g.g.g.g.' } },
    { id: 'waltz', name: 'Jazz Waltz', desc: '3/4 with swing', beats: 3, div: 2, sw: true, swing: 0.64,
      t: { ride: 'x.xxx.', hat: '..x.x.', kick: 'g.....' } }
  ];
  const byId = {}; G.PATTERNS.forEach(p => { byId[p.id] = p; });
  const VEL = { X: 1, x: 0.7, g: 0.28 };

  const st = G.state = {
    playing: false, bpm: 96, id: 'second', swing: null, vol: 0.8, click: false,
    gap: { on: false, play: 2, mute: 2 }, drop: 0, ramp: { on: false, inc: 2, every: 4, to: 140 }, hide: false,
    step: 0, bar: 0, nextT: 0, timer: null, beatMuted: false, mutedBars: 0, out: null, tick: 0
  };
  const vis = [];
  let raf = null, lastTap = [];

  function pat() { return byId[st.id] || byId.click; }
  function swingVal() { const p = pat(); return (st.swing != null && st.swing >= 0.5) ? st.swing : (p.swing || 0.5); }

  function schedule() {
    const A = W.audio, ctx = A.ctx();
    const p = pat();
    const beatDur = 60 / st.bpm;
    const stepDur = beatDur / p.div;
    const stepsPerBar = p.beats * p.div;
    const bars = p.bars || 1;
    while (st.nextT < ctx.currentTime + 0.12) {
      const s = st.step % stepsPerBar;
      const barInPat = st.bar % bars;
      if (s === 0) { // new bar: gap trainer + tempo ramp
        const cyc = st.gap.play + st.gap.mute;
        st.barMuted = st.gap.on && (st.bar % cyc) >= st.gap.play;
        if (st.barMuted) st.mutedBars++;
        if (st.gap.on && st.mutedBars >= 16 && st.gap.mute >= st.gap.play) W.award('ghost');
        if (st.ramp.on && st.bar > 0 && st.bar % st.ramp.every === 0 && st.bpm < st.ramp.to) {
          st.bpm = Math.min(st.ramp.to, st.bpm + st.ramp.inc); G.onBpm && G.onBpm();
        }
      }
      if (s % p.div === 0) st.beatMuted = st.drop > 0 && Math.random() < st.drop && !(s === 0 && st.drop < 0.5);
      const muted = st.barMuted || st.beatMuted;
      // swing: delay off-beat 8ths (div 2) or off-beat 16ths (div 4)
      let t = st.nextT;
      const sw = p.sw ? swingVal() : 0.5;
      if (p.div === 2 && s % 2 === 1) t += (sw - 0.5) * beatDur;
      if (p.div === 4 && s % 2 === 1) t += (sw - 0.5) * beatDur / 2;
      if (!muted) {
        for (const inst in p.t) {
          const bar = p.t[inst].split('|')[barInPat] || p.t[inst].split('|')[0];
          const ch = bar[s];
          if (ch && ch !== '.') A.drum(inst, t, VEL[ch] * st.vol, st.out);
        }
        if (st.click && s % p.div === 0) A.drum(s === 0 ? 'clickhi' : 'click', t, 0.55 * st.vol, st.out);
      }
      if (s % p.div === 0) vis.push({ t, beat: s / p.div, bar: st.bar, muted });
      st.nextT += stepDur;
      st.step++;
      if (st.step % stepsPerBar === 0) st.bar++;
    }
  }

  G.start = function () {
    const A = W.audio; A.ensure();
    st.out = A.ctx().createGain(); st.out.gain.value = 1; st.out.connect(A.out());
    st.playing = true; st.step = 0; st.bar = 0; st.mutedBars = 0; st.barMuted = false;
    st.nextT = A.now() + 0.08;
    st.tick = performance.now();
    W.S.groove.used[st.id] = (W.S.groove.used[st.id] || 0) + 1;
    if (Object.keys(W.S.groove.used).length >= G.PATTERNS.length) W.award('tourist');
    st.timer = setInterval(() => {
      schedule();
      const now = performance.now();
      if (now - st.tick >= 1000) { const s = Math.floor((now - st.tick) / 1000); st.tick += s * 1000; W.track('groove', s); }
    }, 25);
    schedule();
    W.wake(true, 'groove');
    raf = requestAnimationFrame(drawLoop);
    remember();
  };
  G.stop = function () {
    st.playing = false;
    clearInterval(st.timer);
    cancelAnimationFrame(raf);
    if (st.out) { const o = st.out; o.gain.setTargetAtTime(0, W.audio.now(), 0.02); setTimeout(() => { try { o.disconnect(); } catch (e) {} }, 300); st.out = null; }
    vis.length = 0;
    W.wake(false, 'groove');
    W.save();
    paintBeats(-1, 0, false);
  };
  G.restart = function () { if (st.playing) { G.stop(); G.start(); } };
  function remember() {
    W.S.groove.last = { id: st.id, bpm: st.bpm, swing: st.swing, vol: st.vol, click: st.click };
    W.save();
  }
  G.tap = function () {
    const now = performance.now();
    lastTap = lastTap.filter(t => now - t < 2500);
    lastTap.push(now);
    if (lastTap.length >= 3) {
      const iv = []; for (let i = 1; i < lastTap.length; i++) iv.push(lastTap[i] - lastTap[i - 1]);
      const avg = iv.slice(-4).reduce((a, b) => a + b, 0) / Math.min(4, iv.length);
      st.bpm = Math.max(30, Math.min(300, Math.round(60000 / avg)));
      return true;
    }
    return false;
  };

  function drawLoop() {
    if (!st.playing) return;
    raf = requestAnimationFrame(drawLoop);
    const now = W.audio.now();
    let cur = null;
    while (vis.length && vis[0].t <= now) cur = vis.shift();
    if (cur) paintBeats(cur.beat, cur.bar, cur.muted);
  }
  function paintBeats(beat, bar, muted) {
    const dots = document.querySelectorAll('.beats i');
    dots.forEach((d, i) => { d.className = (i === beat && !(st.hide && muted)) ? (i === 0 ? 'on one' : 'on') : ''; });
    const bl = document.getElementById('gv-bar');
    if (bl) bl.textContent = beat < 0 ? 'Ready' : (muted ? (st.hide ? '…' : 'Silent · bar ' + (bar + 1)) : 'Bar ' + (bar + 1));
    const box = document.querySelector('.beatbox');
    if (box) box.classList.toggle('mute', !!muted);
  }

  // ---------- view ----------
  G.view = function (root) {
    if (!st.loaded) { const l = W.S.groove.last || {}; Object.assign(st, { id: l.id || 'second', bpm: l.bpm || 96, swing: (l.swing == null || l.swing < 0.5) ? null : l.swing, vol: l.vol || 0.8, click: !!l.click }); st.loaded = true; }
    const p = pat();
    const h = W.esc;
    root.innerHTML = `<header class="ph"><h1>Groove</h1><p class="muted">${h(p.name)} · ${p.beats}/4</p></header>
      <div class="card beatbox">
        <div class="beats">${Array.from({ length: p.beats }, () => '<i></i>').join('')}</div>
        <div id="gv-bar" class="small muted center">Ready</div>
        <div class="bpm"><button class="round" data-a="b-">−</button><div><b id="gv-bpm">${st.bpm}</b><small>BPM</small></div><button class="round" data-a="b+">+</button></div>
        <input type="range" id="gv-slider" min="30" max="300" value="${st.bpm}" aria-label="Tempo">
        <div class="row"><button class="btn big ${st.playing ? 'on' : 'go'} grow" data-a="play">${st.playing ? 'Stop' : 'Play'}</button><button class="btn big" data-a="tap">Tap</button></div>
      </div>
      <h2 class="sub">Groove</h2>
      <div class="pgrid">${G.PATTERNS.map(x => `<button class="pcard ${x.id === st.id ? 'on' : ''}" data-p="${x.id}"><b>${h(x.name)}</b><small>${h(x.desc)}</small></button>`).join('')}</div>
      <div class="card">
        ${p.sw ? `<label class="f"><span>Swing <b id="gv-sw">${Math.round(swingVal() * 100)}%</b> <small class="muted">(50 straight · 67 triplet)</small></span><input type="range" id="gv-swing" min="50" max="75" value="${Math.round(swingVal() * 100)}"></label>` : ''}
        <label class="f"><span>Volume</span><input type="range" id="gv-vol" min="0.1" max="1" step="0.05" value="${st.vol}"></label>
        <div class="row wrap"><button class="chip ${st.click ? 'on' : ''}" data-a="click">Add click</button><button class="chip ${st.hide ? 'on' : ''}" data-a="hide">Hide lights when silent</button></div>
      </div>
      <h2 class="sub">Time trainers</h2>
      <div class="card">
        <div class="trainer"><button class="chip ${st.gap.on ? 'on' : ''}" data-a="gap">Gap trainer</button>
          <span>Play <select id="gv-gp">${[1, 2, 4, 8].map(n => `<option ${st.gap.play === n ? 'selected' : ''}>${n}</option>`).join('')}</select> bars, silent <select id="gv-gm">${[1, 2, 4, 8].map(n => `<option ${st.gap.mute === n ? 'selected' : ''}>${n}</option>`).join('')}</select></span></div>
        <div class="trainer"><span class="lbl">Random drop-outs</span><input type="range" id="gv-drop" min="0" max="75" step="5" value="${Math.round(st.drop * 100)}"><b id="gv-dropv">${Math.round(st.drop * 100)}%</b></div>
        <div class="trainer"><button class="chip ${st.ramp.on ? 'on' : ''}" data-a="ramp">Tempo ramp</button>
          <span>+<select id="gv-ri">${[1, 2, 4, 5, 10].map(n => `<option ${st.ramp.inc === n ? 'selected' : ''}>${n}</option>`).join('')}</select> every <select id="gv-re">${[2, 4, 8, 16].map(n => `<option ${st.ramp.every === n ? 'selected' : ''}>${n}</option>`).join('')}</select> bars to <input id="gv-rt" type="number" min="40" max="300" value="${st.ramp.to}" class="num"></span></div>
        <p class="small muted">Silent bars and drop-outs test whether the time is inside you. Keep playing and see if you land with the groove when it comes back.</p>
      </div>`;
    const setBpm = v => { st.bpm = Math.max(30, Math.min(300, Math.round(v))); document.getElementById('gv-bpm').textContent = st.bpm; document.getElementById('gv-slider').value = st.bpm; remember(); };
    G.onBpm = () => { const b = document.getElementById('gv-bpm'); if (b) { b.textContent = st.bpm; document.getElementById('gv-slider').value = st.bpm; } };
    root.onclick = e => {
      const b = e.target.closest('button'); if (!b) return;
      const a = b.dataset.a;
      if (b.dataset.p) { st.id = b.dataset.p; st.swing = null; remember(); const was = st.playing; if (was) G.stop(); G.view(root); if (was) G.start(); return; }
      if (a === 'play') { if (st.playing) G.stop(); else G.start(); G.view(root); }
      else if (a === 'b-' || a === 'b+') setBpm(st.bpm + (a === 'b+' ? 1 : -1));
      else if (a === 'tap') { if (G.tap()) setBpm(st.bpm); }
      else if (a === 'click') { st.click = !st.click; remember(); b.classList.toggle('on', st.click); }
      else if (a === 'hide') { st.hide = !st.hide; b.classList.toggle('on', st.hide); }
      else if (a === 'gap') { st.gap.on = !st.gap.on; st.mutedBars = 0; b.classList.toggle('on', st.gap.on); }
      else if (a === 'ramp') { st.ramp.on = !st.ramp.on; b.classList.toggle('on', st.ramp.on); }
    };
    let hold = null;
    root.querySelectorAll('[data-a="b-"],[data-a="b+"]').forEach(btn => {
      btn.addEventListener('pointerdown', () => { const d = btn.dataset.a === 'b+' ? 1 : -1; hold = setTimeout(function rep() { setBpm(st.bpm + d * 2); hold = setTimeout(rep, 70); }, 450); });
      ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => btn.addEventListener(ev, () => clearTimeout(hold)));
    });
    root.querySelector('#gv-slider').oninput = e => setBpm(+e.target.value);
    const sw = root.querySelector('#gv-swing');
    if (sw) sw.oninput = e => { st.swing = +e.target.value / 100; document.getElementById('gv-sw').textContent = e.target.value + '%'; remember(); };
    root.querySelector('#gv-vol').oninput = e => { st.vol = +e.target.value; remember(); };
    root.querySelector('#gv-gp').onchange = e => { st.gap.play = +e.target.value; };
    root.querySelector('#gv-gm').onchange = e => { st.gap.mute = +e.target.value; };
    root.querySelector('#gv-drop').oninput = e => { st.drop = +e.target.value / 100; document.getElementById('gv-dropv').textContent = e.target.value + '%'; };
    root.querySelector('#gv-ri').onchange = e => { st.ramp.inc = +e.target.value; };
    root.querySelector('#gv-re').onchange = e => { st.ramp.every = +e.target.value; };
    root.querySelector('#gv-rt').onchange = e => { st.ramp.to = Math.max(40, Math.min(300, +e.target.value || 140)); };
  };
})();
