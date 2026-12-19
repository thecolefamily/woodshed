/* Ear Gym: curriculum, spaced repetition, question makers and the lesson screen. */
window.W = window.W || {};
(function () {
  const T = W.theory, R = W.rhythm;
  const E = W.ear = {};
  const ALL12 = ['m2', 'M2', 'm3', 'M3', 'P4', 'TT', 'P5', 'm6', 'M6', 'm7', 'M7', 'P8'];

  // ---------------- Curriculum (never rename ids) ----------------
  E.SECTIONS = [
    { id: 's1', title: 'Foundations', sub: 'Intervals, triads, basic rhythm' },
    { id: 's2', title: 'The Changes', sub: 'Bass degrees, sevenths, progressions' },
    { id: 's3', title: 'The Street', sub: 'Bass lines, color chords, NOLA changes, funk rhythms' },
    { id: 's4', title: 'First Call', sub: 'Chromatic bass, compound intervals, inversions, advanced changes' }
  ];
  E.UNITS = [
    { id: 'u1', s: 's1', title: 'Perfect Pillars', type: 'int', modes: ['asc'], items: ['P4', 'P5', 'P8'] },
    { id: 'u2', s: 's1', title: 'Thirds & Sixths', type: 'int', modes: ['asc'], items: ['m3', 'M3', 'P4', 'P5', 'm6', 'M6', 'P8'], focus: ['m3', 'M3', 'm6', 'M6'] },
    { id: 'u3', s: 's1', title: 'Steps, Sevenths & the Tritone', type: 'int', modes: ['asc'], items: ALL12, focus: ['m2', 'M2', 'TT', 'm7', 'M7'] },
    { id: 'u4', s: 's1', title: 'Going Down', type: 'int', modes: ['desc'], items: ALL12 },
    { id: 'u5', s: 's1', title: 'Stacked Up', type: 'int', modes: ['harm'], items: ALL12 },
    { id: 'u6', s: 's1', title: 'Triads', type: 'chord', items: ['maj', 'min', 'dim', 'aug'] },
    { id: 'u7', s: 's1', title: 'Rhythm: Quarters & Eighths', type: 'rhy', level: 2 },
    { id: 'u8', s: 's2', title: 'Bass Degrees: Home Base', type: 'deg', items: ['1', '3', '4', '5'] },
    { id: 'u9', s: 's2', title: 'Seventh Chords', type: 'chord', items: ['maj7', 'dom7', 'min7', 'hdim', 'dim7'] },
    { id: 'u10', s: 's2', title: 'Basic Progressions', type: 'prog', items: ['I-IV-V-I', 'I-V-vi-IV', 'I-vi-IV-V', 'I-IV-I-V'] },
    { id: 'u11', s: 's2', title: 'Rhythm: Dots & Syncopation', type: 'rhy', level: 3 },
    { id: 'u12', s: 's2', title: 'Bass Degrees: The Whole Scale', type: 'deg', items: ['1', '2', '3', '4', '5', '6', '7'], focus: ['2', '6', '7'] },
    { id: 'u13', s: 's2', title: 'Jazz Progressions', type: 'prog', items: ['ii-V-I', 'I-vi-ii-V', 'iii-vi-ii-V', 'I-VI7-ii-V', 'blues'] },
    { id: 'u14', s: 's3', title: 'Bass Lines: Stepwise', type: 'line', level: 1 },
    { id: 'u15', s: 's3', title: 'Rhythm: Sixteenths', type: 'rhy', level: 4 },
    { id: 'u16', s: 's3', title: 'Color Chords', type: 'chord', items: ['six', 'min6', 'mmaj7', 'dom9', 'dom13', 'dom7b9', 'dom7s9', 'dom7sus'] },
    { id: 'u17', s: 's3', title: 'NOLA & Minor Changes', type: 'prog', items: ['saints', 'I-I7-IV-iv', 'I-IV7', 'I-bVII-IV-I', 'i-iv-V-i', 'minor-ii-V-i', 'i-bVI-bVII-i'] },
    { id: 'u18', s: 's3', title: 'Rhythm: Funky Sixteenths', type: 'rhy', level: 5 },
    { id: 'u19', s: 's3', title: 'Bass Lines: Leaps', type: 'line', level: 2 },
    { id: 'u20', s: 's3', title: 'Rhythm: Triplets & Swing', type: 'rhy', level: 6 },
    { id: 'u21', s: 's4', title: 'Chromatic Bass Degrees', type: 'deg', items: ['1', '♭2', '2', '♭3', '3', '4', '♯4', '5', '♭6', '6', '♭7', '7'], focus: ['♭2', '♭3', '♯4', '♭6', '♭7'] },
    { id: 'u22', s: 's4', title: 'Compound Intervals', type: 'int', modes: ['asc', 'harm'], items: ['P8', 'm9', 'M9', 'm10', 'M10', 'P11', 'P12', 'M13'] },
    { id: 'u23', s: 's4', title: 'Chord Inversions', type: 'chord', inv: true, items: ['maj', 'min', 'dim', 'aug', 'maj7', 'dom7', 'min7', 'hdim'] },
    { id: 'u24', s: 's4', title: 'Advanced Changes', type: 'prog', items: ['ii-V-I', 'tritone-sub', 'I-#iv-ii-V', 'rhythm-A', 'quick-blues', 'minor-ii-V-i'] }
  ];
  E.LESSONS_PER_UNIT = 4;
  E.Q_PER_LESSON = 8;
  const TYPE_LABEL = { int: 'Intervals', chord: 'Chords', prog: 'Progressions', deg: 'Bass degrees', line: 'Bass lines', rhy: 'Rhythm' };
  E.TYPE_LABEL = TYPE_LABEL;
  const unitById = {}; E.UNITS.forEach((u, i) => { u.i = i; unitById[u.id] = u; });
  E.unit = id => unitById[id];

  // ---------------- Progress helpers ----------------
  const lessonId = (u, n) => u.id + '.' + n;
  E.lessonDone = (u, n) => !!(W.S.ear.lessons[lessonId(u, n)] || {}).done || !!W.S.ear.tested[u.id];
  E.unitDoneCount = u => { let c = 0; for (let n = 0; n < E.LESSONS_PER_UNIT; n++) if (E.lessonDone(u, n)) c++; return c; };
  E.unitComplete = u => E.unitDoneCount(u) === E.LESSONS_PER_UNIT;
  E.unitUnlocked = u => W.S.profile.unlockAll || u.i === 0 || E.unitComplete(E.UNITS[u.i - 1]) || E.unitDoneCount(u) > 0 || !!W.S.ear.tested[u.id];
  E.nextLesson = function () {
    for (const u of E.UNITS) {
      if (!E.unitUnlocked(u)) continue;
      for (let n = 0; n < E.LESSONS_PER_UNIT; n++) if (!E.lessonDone(u, n)) return { u, n };
    }
    return null;
  };
  E.sectionComplete = sid => E.UNITS.filter(u => u.s === sid).every(E.unitComplete);

  // ---------------- Spaced repetition ----------------
  const GAPS = [0, 10 * 60e3, 864e5, 3 * 864e5, 7 * 864e5, 16 * 864e5, 35 * 864e5, 70 * 864e5];
  function item(id) { return W.S.ear.items[id] || (W.S.ear.items[id] = { box: 0, due: 0, seen: 0, right: 0, t: 0 }); }
  E.grade = function (id, ok) {
    const it = item(id);
    it.seen++; it.t = Date.now();
    if (ok) { it.right++; it.box = Math.min(GAPS.length - 1, it.box + 1); }
    else { it.box = Math.max(0, it.box - 2); }
    it.due = Date.now() + (ok ? GAPS[it.box] : 60e3);
  };
  E.dueItems = function () {
    const now = Date.now();
    return Object.entries(W.S.ear.items).filter(([id, it]) => it.seen > 0 && it.due <= now && unitForItem(id)).map(([id]) => id);
  };
  E.strength = id => (W.S.ear.items[id] || { box: 0 }).box;

  // which items a unit drills
  function unitItemIds(u) {
    if (u.type === 'int') { const out = []; u.modes.forEach(m => u.items.forEach(iv => out.push('int:' + m + ':' + iv))); return out; }
    if (u.type === 'chord') return u.items.map(c => 'chord:' + c + (u.inv ? ':inv' : ''));
    if (u.type === 'prog') return u.items.map(p => 'prog:' + p);
    if (u.type === 'deg') return u.items.map(d => 'deg:' + d + (u.items.length > 7 ? ':chr' : ''));
    if (u.type === 'line') return ['line:' + u.level];
    if (u.type === 'rhy') return R.pool(u.level, true).map(k => 'rhy:' + k);
    return [];
  }
  E.unitItemIds = unitItemIds;
  function focusIds(u) {
    if (!u.focus) return null;
    return unitItemIds(u).filter(id => u.focus.some(f => id.split(':')[u.type === 'int' ? 2 : 1] === f));
  }
  // For reviews: the most advanced unlocked unit that drills this item
  function unitForItem(id) {
    let best = null;
    for (const u of E.UNITS) if (unitItemIds(u).includes(id) && (E.unitUnlocked(u))) best = u;
    return best;
  }
  E.unitForItem = unitForItem;

  function pickItem(ids, focus, last) {
    const now = Date.now();
    const w = ids.map(id => {
      const it = W.S.ear.items[id];
      let x = 1 + (7 - (it ? it.box : 0)) * 0.6;
      if (focus && focus.includes(id)) x *= 2.2;
      if (it && it.due <= now) x *= 1.4;
      if (id === last) x *= 0.08;
      return x;
    });
    let r = Math.random() * w.reduce((a, b) => a + b, 0);
    for (let i = 0; i < ids.length; i++) { r -= w[i]; if (r <= 0) return ids[i]; }
    return ids[ids.length - 1];
  }

  // ---------------- Question makers ----------------
  // diff: 0..3 (lesson number). Returns {prompt, tag, item, options:[{id,label,sub,html}], answer, play(), preview(optId), extra:[{label, fn}]}
  E.makeQuestion = function (u, itemId, diff) {
    const p = itemId.split(':');
    const sound = () => W.S.profile.sound || 'piano';
    if (u.type === 'int') {
      const mode = p[1], iv = p[2];
      const wide = diff >= 2 || u.id === 'u22';
      const hi = mode === 'desc';
      let root = T.randInt(wide ? 40 : 48, wide ? 62 : 58);
      const s = T.INTERVALS[iv].s;
      if (root + s > 82) root -= 12;
      const notesFor = id => { const ss = T.INTERVALS[id].s; return hi ? [root + ss, root] : [root, root + ss]; };
      const playFor = id => {
        const [a, b] = notesFor(id);
        if (mode === 'harm') return W.audio.play([{ m: [a, b], t: 0, d: 1.4, k: sound() }]);
        return W.audio.play([{ m: a, t: 0, d: 0.7, k: sound() }, { m: b, t: 0.75, d: 0.9, k: sound() }]);
      };
      return {
        prompt: 'Which interval?', tag: mode === 'asc' ? 'Ascending' : mode === 'desc' ? 'Descending' : 'Harmonic (together)',
        item: itemId, answer: iv,
        options: u.items.map(id => ({ id, label: T.INTERVALS[id].short, sub: T.INTERVALS[id].name })),
        play: () => playFor(iv), preview: playFor,
        extra: mode === 'harm' ? [{ label: 'Split it', fn: () => { const [a, b] = notesFor(iv); W.audio.play([{ m: a, t: 0, d: 0.7, k: sound() }, { m: b, t: 0.75, d: 0.9, k: sound() }]); } }] : []
      };
    }
    if (u.type === 'chord') {
      const q = p[1];
      const root = T.randInt(48, 57);
      const inv = u.inv ? T.randInt(0, Math.min(3, T.CHORDS[q].iv.length - 1)) : 0;
      const notesFor = id => {
        const iv = T.CHORDS[id].iv;
        const notes = T.voice(root, iv, Math.min(inv, iv.length - 1));
        return iv.length > 4 ? [root - 12].concat(notes.slice(1)) : notes;
      };
      const playFor = id => W.audio.play([{ m: notesFor(id), t: 0, d: 1.6, k: sound() }]);
      return {
        prompt: 'Which chord quality?', tag: u.inv ? 'Any inversion' : 'Root position',
        item: itemId, answer: q,
        options: u.items.map(id => ({ id, label: T.CHORDS[id].short, sub: T.CHORDS[id].name })),
        play: () => playFor(q), preview: playFor,
        extra: [{ label: 'Arpeggio', fn: () => { const n = notesFor(q); W.audio.play(n.map((m, i) => ({ m, t: i * 0.32, d: 1.2 - i * 0.1, k: sound() }))); } }]
      };
    }
    if (u.type === 'prog') {
      const id = p[1];
      const key = T.randInt(48, 55);
      const playFor = pid => { const P = T.PROGS[pid]; return W.audio.play(T.progEvents(key, P.rn, P.fast ? 0.55 : 0.95, { kind: sound() === 'sine' ? 'piano' : sound() })); };
      let opts = u.items.slice();
      if (opts.length > 4) opts = [id].concat(T.shuffle(opts.filter(x => x !== id)).slice(0, 3));
      opts = T.shuffle(opts);
      return {
        prompt: 'Which progression?', tag: T.PROGS[id].rn.length + ' chords',
        item: itemId, answer: id,
        options: opts.map(o => ({ id: o, label: T.PROGS[o].name, wide: true })),
        play: () => playFor(id), preview: playFor, extra: []
      };
    }
    if (u.type === 'deg') {
      const d = p[1];
      const key = T.randInt(36, 43); // tonic in tuba range
      const minor = false;
      const bassFor = id => { let m = key + T.DEGREES[id]; if (diff >= 2 && Math.random() < 0.3 && m - 12 >= 28) m -= 12; return m; };
      const target = bassFor(d);
      const cad = () => T.cadence(key + 12, minor, 0.42);
      const playFor = (id, withKey) => {
        const m = id === d ? target : key + T.DEGREES[id];
        const ev = withKey !== false ? cad() : [];
        const off = withKey !== false ? 4 * 0.42 + 0.35 : 0;
        ev.push({ m, t: off, d: 1.3, k: 'bass', v: 0.85 });
        return W.audio.play(ev);
      };
      return {
        prompt: 'Which scale degree is the bass note?', tag: 'Hear the key, then the note',
        item: itemId, answer: d,
        options: u.items.map(id => ({ id, label: id, sub: degName(id) })),
        play: () => playFor(d), preview: id => playFor(id, true),
        extra: [{ label: 'Note only', fn: () => W.audio.play([{ m: target, t: 0, d: 1.3, k: 'bass', v: 0.85 }]) },
                { label: 'Hear 1', fn: () => W.audio.play([{ m: key, t: 0, d: 1.2, k: 'bass', v: 0.85 }]) }]
      };
    }
    if (u.type === 'line') {
      const level = u.level;
      const key = T.randInt(36, 43);
      const SCALE = [0, 2, 4, 5, 7, 9, 11];
      const semis = idx => Math.floor(idx / 7) * 12 + SCALE[((idx % 7) + 7) % 7];
      const lo = level === 1 ? 0 : -3, hiI = 7;
      const makeLine = () => {
        const line = [0]; // start on 1
        while (line.length < 4) {
          const steps = level === 1 ? [-2, -1, 1, 2, 1, -1] : [-4, -3, -2, 2, 3, 4, -1, 1];
          const nx = line[line.length - 1] + T.rand(steps);
          if (nx >= lo && nx <= hiI && nx !== line[line.length - 1]) line.push(nx);
        }
        return line;
      };
      const line = makeLine();
      const keyStr = l => l.join(',');
      const opts = [line];
      let guard = 0;
      while (opts.length < 4 && guard++ < 200) {
        const m = line.slice();
        const i = T.randInt(1, 3);
        m[i] += T.rand([-2, -1, 1, 2]);
        if (Math.random() < 0.3) { const j = T.randInt(1, 3); if (j !== i) m[j] += T.rand([-1, 1]); }
        if (m.some(x => x < lo || x > hiI)) continue;
        if (!opts.some(o => keyStr(o) === keyStr(m))) opts.push(m);
      }
      const label = l => l.map(idx => { const d = ((idx % 7) + 7) % 7 + 1; return idx < 0 ? d + '↓' : idx >= 7 ? d + '↑' : String(d); }).join('  ');
      const playLine = (l, withKey) => {
        const ev = withKey ? T.cadence(key + 12, false, 0.4) : [];
        const off = withKey ? 4 * 0.4 + 0.4 : 0;
        l.forEach((idx, i) => ev.push({ m: key + semis(idx), t: off + i * 0.62, d: 0.56, k: 'bass', v: 0.85 }));
        return W.audio.play(ev);
      };
      const shuffled = T.shuffle(opts);
      return {
        prompt: 'Which bass line did you hear?', tag: 'It starts on 1',
        item: itemId, answer: keyStr(line),
        options: shuffled.map(o => ({ id: keyStr(o), label: label(o), wide: true, html: contour(o, lo, hiI) })),
        play: () => playLine(line, true), preview: id => playLine(id.split(',').map(Number), false),
        extra: [{ label: 'Line only', fn: () => playLine(line, false) }]
      };
    }
    if (u.type === 'rhy') {
      const level = u.level;
      const want = p[1];
      let bar = R.bar(level);
      if (want && R.CELLS[want] && !bar.includes(want)) {
        // try to fit the drilled cell in
        for (let k = 0; k < 30 && !bar.includes(want); k++) { const b = R.bar(level); if (b.includes(want)) bar = b; }
      }
      const bpm = level >= 4 ? 72 : 88;
      const tap = diff >= 1 && Math.random() < 0.35;
      if (tap) {
        return { kind: 'tap', prompt: 'Tap this rhythm', tag: 'Count-in, then tap with the click', item: itemId, bar, bpm, level };
      }
      const opts = [bar];
      let guard = 0;
      while (opts.length < 3 && guard++ < 50) { const m = R.mutate(bar, level); if (!opts.some(o => R.key(o) === R.key(m))) opts.push(m); }
      const shuffled = T.shuffle(opts);
      return {
        kind: 'rhythm', prompt: 'Which rhythm did you hear?', tag: bpm + ' bpm · one bar of 4/4',
        item: itemId, answer: R.key(bar), bar,
        options: shuffled.map(o => ({ id: R.key(o), html: R.svg(o, { counts: true }), wide: true, bar: o })),
        play: () => { const r = R.play(bar, bpm); return r.end - W.audio.now(); },
        preview: id => { const o = shuffled.find(x => R.key(x) === id); R.play(o, bpm, { countIn: false }); }, extra: []
      };
    }
  };
  function degName(d) {
    return { '1': 'Tonic', '2': 'Supertonic', '3': 'Mediant', '4': 'Subdominant', '5': 'Dominant', '6': 'Submediant', '7': 'Leading tone',
      '♭2': 'Flat 2', '♭3': 'Flat 3', '♯4': 'Sharp 4', '♭6': 'Flat 6', '♭7': 'Flat 7' }[d] || '';
  }
  function contour(line, lo, hi) {
    const w = 120, h = 40, minI = lo, maxI = hi;
    const pts = line.map((v, i) => [10 + i * (w - 20) / 3, h - 6 - (v - minI) / (maxI - minI || 1) * (h - 12)]);
    return `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true"><polyline points="${pts.map(p => p.join(',')).join(' ')}" fill="none" stroke="currentColor" stroke-width="2" opacity=".55"/>${pts.map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="4" fill="currentColor"/>`).join('')}</svg>`;
  }

  // ---------------- Lesson runner ----------------
  let L = null; // current session
  E.session = () => L;

  // mode: 'lesson' | 'test' | 'review' | 'drill'
  E.start = function (mode, unitId, n, drillCfg) {
    W.audio.ensure();
    const u = unitId ? unitById[unitId] : null;
    L = { mode, u, n: n || 0, queue: [], idx: 0, firstTry: 0, answered: 0, wrongIds: {}, started: Date.now(), xp: 0, combo: 0, maxCombo: 0, drill: drillCfg || null, done: false, history: [] };
    if (mode === 'review') {
      let due = E.dueItems();
      if (due.length < 10) { // top up with weakest seen items
        const seen = Object.entries(W.S.ear.items).filter(([id, it]) => it.seen > 0 && unitForItem(id) && !due.includes(id)).sort((a, b) => a[1].box - b[1].box || a[1].due - b[1].due).map(x => x[0]);
        due = due.concat(seen.slice(0, 10 - due.length));
      }
      if (!due.length) { L = null; W.toast('Nothing to review yet. Finish a lesson first.'); return; }
      due = T.shuffle(due).slice(0, 12);
      L.total = due.length;
      L.plan = due.map(id => ({ u: unitForItem(id), id }));
    } else if (mode === 'drill') {
      L.total = Infinity;
    } else {
      L.total = mode === 'test' ? 12 : E.Q_PER_LESSON;
    }
    next();
    W.go('#/ear/play');
  };

  function next() {
    if (L.mode === 'review') {
      if (L.idx < L.plan.length) { const p = L.plan[L.idx]; L.q = E.makeQuestion(p.u, p.id, 2); L.qu = p.u; }
      else if (L.queue.length) { const p = L.queue.shift(); L.q = E.makeQuestion(p.u, p.id, 2); L.qu = p.u; L.retry = true; }
      else return finish();
    } else if (L.mode === 'drill') {
      const u = Object.assign({}, unitById[L.drill.unit], L.drill.items ? { items: L.drill.items, focus: null } : {});
      const ids = unitItemIds(u);
      L.q = E.makeQuestion(u, pickItem(ids, null, L.q && L.q.item), 2); L.qu = u;
    } else {
      const u = L.u;
      if (L.idx < L.total) {
        const ids = unitItemIds(u);
        const id = pickItem(ids, focusIds(u), L.q && L.q.item);
        L.q = E.makeQuestion(u, id, L.mode === 'test' ? 3 : L.n); L.qu = u; L.retry = false;
      } else if (L.queue.length && L.mode === 'lesson') {
        const p = L.queue.shift(); L.q = E.makeQuestion(u, p.id, L.n); L.qu = u; L.retry = true;
      } else return finish();
    }
    L.answer = null;
    L.tapResult = null;
  }

  E.choose = function (optId) {
    if (!L || L.answer != null) return;
    const q = L.q;
    const ok = optId === q.answer;
    record(ok, optId);
  };
  function record(ok, optId) {
    const q = L.q;
    L.answer = optId == null ? '' : optId;
    L.ok = ok;
    if (!L.retry) {
      L.answered++;
      if (ok) L.firstTry++;
      E.grade(q.item, ok);
      W.S.ear.answered++;
      if (ok) W.S.ear.correct++;
      // rhythm: also credit the drilled cells actually in the bar
      if (q.bar && q.item.startsWith('rhy:')) {
        const lv = L.qu.level;
        new Set(q.bar.filter(k => R.CELLS[k].lv === lv)).forEach(k => { if ('rhy:' + k !== q.item) E.grade('rhy:' + k, ok); });
      }
      if (!ok && L.mode !== 'test' && L.mode !== 'drill') L.queue.push({ u: L.qu, id: q.item });
    }
    if (ok) { L.combo++; L.maxCombo = Math.max(L.maxCombo, L.combo); } else L.combo = 0;
    if (L.mode === 'drill' && ok) { W.addXP(1); L.xp++; }
    L.history.push(ok);
    W.save();
    W.sfx(ok);
    if (W.checkAchievements) W.checkAchievements();
    E.render();
  }
  E.cont = function () {
    if (!L) return;
    if (!L.retry || L.mode === 'drill') L.idx++;
    if (L.mode === 'test' && (L.idx - L.firstTry) > 2) return finish(); // failed test early
    next();
    E.render();
    setTimeout(() => autoPlay(), 250);
  };
  function finish() {
    L.done = true;
    const acc = L.answered ? L.firstTry / L.answered : 0;
    const mins = (Date.now() - L.started) / 60000;
    let xp = 0;
    if (L.mode === 'lesson') {
      xp = 10 + Math.round(acc * 10) + (acc === 1 ? 5 : 0);
      const id = lessonId(L.u, L.n);
      const rec = W.S.ear.lessons[id] || { done: false, best: 0, plays: 0 };
      rec.done = true; rec.best = Math.max(rec.best || 0, Math.round(acc * 100)); rec.plays = (rec.plays || 0) + 1; rec.t = Date.now();
      W.S.ear.lessons[id] = rec;
      W.S.ear.lessonsDone++;
      if (acc === 1) W.S.ear.perfects++;
      W.dayAdd('lessons', 1);
    } else if (L.mode === 'test') {
      L.passed = L.firstTry >= 10 && L.answered >= 12;
      if (L.passed) { W.S.ear.tested[L.u.id] = Date.now(); xp = 25; W.dayAdd('lessons', 1); W.S.counters.testOuts = (W.S.counters.testOuts || 0) + 1; }
      else xp = 3;
    } else if (L.mode === 'review') {
      xp = 8 + Math.round(acc * 8);
      W.dayAdd('lessons', 1);
      W.S.counters.reviews = (W.S.counters.reviews || 0) + 1;
    }
    L.acc = acc; L.mins = mins;
    if (xp) { W.addXP(xp); L.xp += xp; }
    W.markPractice();
    W.saveNow();
    if (W.checkAchievements) W.checkAchievements();
    E.render();
  }
  E.quit = function () {
    if (L && L.mode === 'drill' && L.answered) { W.markPractice(); W.saveNow(); }
    W.audio.stopAll();
    L = null;
    W.go('#/ear');
  };

  // ---------------- Tap-the-rhythm ----------------
  let tapState = null;
  E.startTap = function () {
    const q = L.q;
    W.audio.ensure();
    const r = R.play(q.bar, q.bpm, { silent: true });
    tapState = { r, taps: [], q };
    L.tapping = true;
    E.render();
    setTimeout(() => { if (tapState && tapState.q === q) gradeTap(); }, (r.end - W.audio.now() + 0.35) * 1000);
  };
  E.tap = function (ev) {
    if (!tapState) return;
    const t = W.audio.now() - ((W.audio.ctx().outputLatency || 0) + (W.audio.ctx().baseLatency || 0)) * 0.5;
    tapState.taps.push(t);
    const pad = document.querySelector('.tap-pad'); if (pad) { pad.classList.remove('hit'); void pad.offsetWidth; pad.classList.add('hit'); }
    W.audio.drum('block', W.audio.now(), 0.5);
  };
  function gradeTap() {
    const { r, taps, q } = tapState;
    tapState = null; L.tapping = false;
    const want = R.onsets(q.bar).map(o => r.start + o * r.beat);
    const tol = Math.max(0.09, r.beat * 0.16);
    const used = new Set();
    let hits = 0; const errs = [];
    for (const w of want) {
      let best = -1, bd = 1e9;
      taps.forEach((t, i) => { if (!used.has(i) && Math.abs(t - w) < bd) { bd = Math.abs(t - w); best = i; } });
      if (best >= 0 && bd <= tol) { used.add(best); hits++; errs.push((taps[best] - w) * 1000); }
    }
    const extra = taps.filter((t, i) => !used.has(i) && t > r.start - tol && t < r.end + tol).length;
    const ok = hits === want.length && extra === 0;
    const avg = errs.length ? errs.reduce((a, b) => a + b, 0) / errs.length : 0;
    L.tapResult = { hits, need: want.length, extra, avg: Math.round(avg) };
    W.S.ear.taps++;
    if (ok) W.S.ear.tapPerfect++;
    record(ok, ok ? 'ok' : 'miss');
  }
  E._tapState = () => tapState;
  E.hearTap = function () { const q = L.q; R.play(q.bar, q.bpm, { countIn: true }); };

  function autoPlay() {
    if (!L || L.done || !L.q || L.answer != null) return;
    if (L.q.kind === 'tap') return;
    try { L.q.play(); } catch (e) { console.error(e); }
  }
  E.autoPlay = autoPlay;

  // ---------------- Rendering ----------------
  const h = s => W.esc(s);
  E.render = function () {
    const root = document.getElementById('view');
    if (!root || !L) return;
    if (L.done) return renderDone(root);
    const q = L.q;
    const prog = L.total === Infinity ? 0 : Math.min(1, L.idx / L.total);
    const answered = L.answer != null;
    let body = '';
    if (q.kind === 'tap') {
      body = `<div class="notation card">${R.svg(q.bar, { counts: true })}</div>
        ${answered ? '' : L.tapping ? `<button class="tap-pad" data-tap aria-label="Tap">TAP</button><p class="muted center">Tap each note on the beat…</p>`
          : `<button class="btn go big" data-a="tapgo">Start (1 bar count-in)</button><button class="btn ghost" data-a="tapdemo">Hear it first</button>`}`;
    } else {
      body = `<div class="playrow"><button class="playbig" data-a="replay" aria-label="Play again">${W.icon('play')}</button>
        <div class="extras">${(q.extra || []).map((x, i) => `<button class="chip" data-a="extra" data-i="${i}">${h(x.label)}</button>`).join('')}</div></div>
        <div class="opts ${q.options.some(o => o.wide) ? 'wide' : ''} n${q.options.length}">${q.options.map(o => {
          let cls = 'opt';
          if (answered) { if (o.id === q.answer) cls += ' right'; else if (o.id === L.answer) cls += ' wrong'; }
          return `<button class="${cls}" data-opt="${h(o.id)}">${o.html ? `<span class="ohtml">${o.html}</span>` : ''}${o.label ? `<b>${h(o.label)}</b>` : ''}${o.sub ? `<small>${h(o.sub)}</small>` : ''}</button>`;
        }).join('')}</div>`;
    }
    let sheet = '';
    if (answered) {
      let msg;
      if (L.ok) msg = `<h3>${W.cheer(L.combo)}</h3>`;
      else if (q.kind === 'tap') msg = `<h3>Not quite</h3><p>${L.tapResult.hits} of ${L.tapResult.need} notes in time${L.tapResult.extra ? `, ${L.tapResult.extra} extra tap${L.tapResult.extra > 1 ? 's' : ''}` : ''}.</p>`;
      else { const o = q.options.find(x => x.id === q.answer); msg = `<h3>It was ${h(o.label ? o.label + (o.sub ? ' · ' + o.sub : '') : 'the highlighted one')}</h3>`; }
      if (q.kind === 'tap' && L.ok && L.tapResult) msg += `<p>All ${L.tapResult.need} notes in time${Math.abs(L.tapResult.avg) > 15 ? ` · you’re ${Math.abs(L.tapResult.avg)}ms ${L.tapResult.avg > 0 ? 'behind' : 'ahead'} on average` : ' · dead center'}.</p>`;
      const tip = q.kind === 'tap' ? `<button class="chip" data-a="tapdemo">Hear it</button>` : `<p class="small">Tap any answer to hear it and compare.</p>`;
      sheet = `<div class="sheet ${L.ok ? 'good' : 'bad'}">${msg}${tip}<button class="btn go big" data-a="cont">Continue</button></div>`;
    }
    root.innerHTML = `<div class="lesson">
      <div class="lbar"><button class="iconbtn" data-a="quit" aria-label="Quit">${W.icon('x')}</button>
        ${L.mode === 'drill' ? `<div class="drillscore">${L.firstTry} / ${L.answered}</div>` : `<div class="pbar"><i style="width:${prog * 100}%"></i></div>`}
        <div class="combo ${L.combo >= 3 ? 'hot' : ''}">${L.combo >= 2 ? '🔥 ' + L.combo : ''}</div></div>
      <div class="qhead"><div class="tag">${h(L.mode === 'test' ? 'Test out · ' : L.mode === 'review' ? 'Review · ' : '')}${h(q.tag || '')}${L.retry ? ' · Second chance' : ''}</div><h2>${h(q.prompt)}</h2></div>
      ${body}${sheet}</div>`;
    root.onclick = onClick;
    if (!answered && !L.tapping && L.shown !== q) { L.shown = q; window.scrollTo(0, 0); }
    const pad = root.querySelector('[data-tap]');
    if (pad) pad.addEventListener('pointerdown', e => { e.preventDefault(); E.tap(e); });
  };
  function onClick(e) {
    const b = e.target.closest('button'); if (!b || b.hasAttribute('data-tap')) return;
    const a = b.dataset.a;
    if (b.dataset.opt != null) {
      if (L.answer == null) E.choose(b.dataset.opt);
      else if (L.q.preview) { W.audio.stopAll(); L.q.preview(b.dataset.opt); }
      return;
    }
    if (a === 'replay') { W.audio.stopAll(); L.q.play(); }
    else if (a === 'extra') { W.audio.stopAll(); L.q.extra[+b.dataset.i].fn(); }
    else if (a === 'cont') E.cont();
    else if (a === 'quit') { if (L.done || L.answered === 0 || confirm('Quit this lesson? Answers so far still count toward review.')) E.quit(); }
    else if (a === 'tapgo') E.startTap();
    else if (a === 'tapdemo') E.hearTap();
    else if (a === 'again') { const m = L.mode, u = L.u, n = L.n; E.start(m, u && u.id, n); setTimeout(autoPlay, 300); }
    else if (a === 'nextlesson') { const nx = E.nextLesson(); if (nx) { E.start('lesson', nx.u.id, nx.n); setTimeout(autoPlay, 300); } else E.quit(); }
    else if (a === 'done') E.quit();
  }
  function renderDone(root) {
    const pct = Math.round((L.acc || 0) * 100);
    let title = 'Lesson complete!', sub = '';
    if (L.mode === 'test') { title = L.passed ? 'You tested out!' : 'Not this time'; sub = L.passed ? `${h(L.u.title)} is done. On to the next one.` : 'You need 10 of 12. The lessons will get you there.'; }
    if (L.mode === 'review') title = 'Review done';
    if (L.mode === 'drill') title = 'Drill over';
    const nx = E.nextLesson();
    root.innerHTML = `<div class="lesson done">
      <div class="trophy">${L.mode === 'test' && !L.passed ? '🎺' : pct === 100 ? '⚜️' : '🎉'}</div>
      <h2>${title}</h2>${sub ? `<p class="center">${sub}</p>` : ''}
      <div class="stats3"><div><b>${pct}%</b><small>Accuracy</small></div><div><b>+${L.xp}</b><small>XP</small></div><div><b>${Math.max(1, Math.round(L.mins || 0))}m</b><small>Time</small></div></div>
      ${L.maxCombo >= 3 ? `<p class="center muted">Best run: ${L.maxCombo} in a row</p>` : ''}
      <div class="stack">${L.mode === 'lesson' && nx ? `<button class="btn go big" data-a="nextlesson">Next lesson</button>` : ''}
      ${L.mode === 'test' && !L.passed ? `<button class="btn go big" data-a="again">Try again</button>` : ''}
      <button class="btn big" data-a="done">Back to Ear Gym</button></div></div>`;
    root.onclick = onClick;
  }

  // ---------------- Ear Gym home (the path) ----------------
  E.view = function (root) {
    const due = E.dueItems().length;
    const nx = E.nextLesson();
    let html = `<header class="ph"><h1>Ear Gym</h1><p class="muted">${W.S.ear.correct.toLocaleString()} correct answers so far</p></header>
      <div class="row2">
        <button class="tile" data-a="review" ${Object.keys(W.S.ear.items).length ? '' : 'disabled'}><span class="ti">${W.icon('repeat')}</span><b>Daily review</b><small>${due ? due + ' due now' : Object.keys(W.S.ear.items).length ? 'Keep it fresh' : 'Unlocks after a lesson'}</small></button>
        <button class="tile" data-a="drill"><span class="ti">${W.icon('target')}</span><b>Custom drill</b><small>Pick exactly what to work on</small></button>
      </div>`;
    if (nx) html += `<button class="continue" data-a="lesson" data-u="${nx.u.id}" data-n="${nx.n}"><span><small>Up next</small><b>${h(nx.u.title)}</b><em>Lesson ${nx.n + 1} of ${E.LESSONS_PER_UNIT} · ${TYPE_LABEL[nx.u.type]}</em></span>${W.icon('play')}</button>`;
    for (const s of E.SECTIONS) {
      html += `<section class="sect"><h2>${h(s.title)}</h2><p class="muted small">${h(s.sub)}</p><div class="path">`;
      E.UNITS.filter(u => u.s === s.id).forEach(u => {
        const done = E.unitDoneCount(u), open = E.unitUnlocked(u), comp = E.unitComplete(u);
        html += `<div class="unit ${comp ? 'comp' : ''} ${open ? '' : 'locked'}">
          <div class="uhead"><span class="ubadge t-${u.type}">${W.icon(u.type)}</span><div><b>${h(u.title)}</b><small>${TYPE_LABEL[u.type]}${u.type === 'rhy' ? ' · ' + R.LEVEL_NAMES[u.level] : ''}${W.S.ear.tested[u.id] ? ' · Tested out' : ''}</small></div>${comp ? '<span class="crown" title="Complete">★</span>' : ''}</div>
          <div class="lessons">${[0, 1, 2, 3].map(n => {
            const d = E.lessonDone(u, n);
            const rec = W.S.ear.lessons[lessonId(u, n)];
            return `<button class="lnode ${d ? 'd' : ''}" ${open ? '' : 'disabled'} data-a="lesson" data-u="${u.id}" data-n="${n}" aria-label="Lesson ${n + 1}${d ? ', done' : ''}">${d ? '✓' : n + 1}${rec && rec.best === 100 ? '<i>⚜</i>' : ''}</button>`;
          }).join('')}
          ${!comp ? `<button class="chip testout" data-a="test" data-u="${u.id}">${open ? 'Test out' : '🔒 Test out'}</button>` : ''}</div></div>`;
      });
      html += `</div></section>`;
    }
    html += `<p class="small muted center pad">Already know this stuff? Turn on “Unlock all units” in Settings, or test out of any unit.</p>`;
    root.innerHTML = html;
    root.onclick = e => {
      const b = e.target.closest('button'); if (!b) return;
      const a = b.dataset.a;
      if (a === 'lesson') { E.start('lesson', b.dataset.u, +b.dataset.n); setTimeout(autoPlay, 300); }
      else if (a === 'test') { if (confirm('Test out of “' + unitById[b.dataset.u].title + '”? 12 questions, get 10 right and the whole unit is marked done.')) { E.start('test', b.dataset.u, 3); setTimeout(autoPlay, 300); } }
      else if (a === 'review') { E.start('review'); if (L) setTimeout(autoPlay, 300); }
      else if (a === 'drill') W.go('#/ear/drill');
    };
  };

  // ---------------- Custom drill picker ----------------
  let drillSel = { unit: 'u3', items: null };
  E.drillView = function (root) {
    const groups = {};
    E.UNITS.forEach(u => { if (u.type === 'line' || u.type === 'rhy') return; });
    const choices = [
      { label: 'Intervals: ascending', unit: 'u3' }, { label: 'Intervals: descending', unit: 'u4' }, { label: 'Intervals: harmonic', unit: 'u5' },
      { label: 'Compound intervals', unit: 'u22' }, { label: 'Triads', unit: 'u6' }, { label: 'Seventh chords', unit: 'u9' }, { label: 'Color chords', unit: 'u16' },
      { label: 'Chord inversions', unit: 'u23' }, { label: 'Basic progressions', unit: 'u10' }, { label: 'Jazz progressions', unit: 'u13' },
      { label: 'NOLA & minor changes', unit: 'u17' }, { label: 'Advanced changes', unit: 'u24' }, { label: 'Bass degrees (diatonic)', unit: 'u12' },
      { label: 'Bass degrees (chromatic)', unit: 'u21' }, { label: 'Bass lines: stepwise', unit: 'u14' }, { label: 'Bass lines: leaps', unit: 'u19' },
      { label: 'Rhythm: eighths', unit: 'u7' }, { label: 'Rhythm: syncopation', unit: 'u11' }, { label: 'Rhythm: sixteenths', unit: 'u15' },
      { label: 'Rhythm: funky sixteenths', unit: 'u18' }, { label: 'Rhythm: triplets', unit: 'u20' }
    ];
    const u = unitById[drillSel.unit];
    const items = u.items || null;
    const sel = drillSel.items || items;
    const nameOf = id => u.type === 'int' ? T.INTERVALS[id].short : u.type === 'chord' ? T.CHORDS[id].short : u.type === 'prog' ? T.PROGS[id].name : id;
    root.innerHTML = `<header class="ph"><button class="iconbtn" data-a="back" aria-label="Back">${W.icon('back')}</button><h1>Custom drill</h1></header>
      <label class="f"><span>What to drill</span><select id="dunit">${choices.map(c => `<option value="${c.unit}" ${c.unit === drillSel.unit ? 'selected' : ''}>${h(c.label)}</option>`).join('')}</select></label>
      ${items ? `<p class="small muted">Tap to include or leave out. Fewer choices = more focused.</p><div class="chips">${items.map(id => `<button class="chip ${sel.includes(id) ? 'on' : ''}" data-item="${h(id)}">${h(nameOf(id))}</button>`).join('')}</div>` : '<p class="small muted">Questions are generated fresh each time.</p>'}
      <button class="btn go big" data-a="go" ${sel && sel.length < 2 ? 'disabled' : ''}>Start drilling</button>
      <p class="small muted center">Endless: quit whenever you like. Each right answer is 1 XP and feeds your review schedule.</p>`;
    root.onclick = e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.a === 'back') return W.go('#/ear');
      if (b.dataset.item) {
        const cur = (drillSel.items || items).slice();
        const i = cur.indexOf(b.dataset.item);
        if (i >= 0) cur.splice(i, 1); else cur.push(b.dataset.item);
        drillSel.items = items.filter(x => cur.includes(x));
        return E.drillView(root);
      }
      if (b.dataset.a === 'go') { E.start('drill', null, 0, { unit: drillSel.unit, items: drillSel.items }); setTimeout(autoPlay, 300); }
    };
    root.querySelector('#dunit').onchange = ev => { drillSel = { unit: ev.target.value, items: null }; E.drillView(root); };
  };
})();
