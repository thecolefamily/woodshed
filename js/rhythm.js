/* Rhythm cells, one-bar generator and SVG notation renderer. */
window.W = window.W || {};
(function () {
  const R = W.rhythm = {};
  // s = start (beats within cell), v = note value (1 whole, 2 half, 4 quarter, 8, 16), dot, rest, tup (triplet)
  const C = R.CELLS = {
    'w': { b: 4, lv: 1, n: [{ s: 0, v: 1 }] },
    'h': { b: 2, lv: 1, n: [{ s: 0, v: 2 }] },
    'hr': { b: 2, lv: 1, n: [{ s: 0, v: 2, rest: 1 }] },
    'q': { b: 1, lv: 1, n: [{ s: 0, v: 4 }] },
    'qr': { b: 1, lv: 1, n: [{ s: 0, v: 4, rest: 1 }] },
    'ee': { b: 1, lv: 2, n: [{ s: 0, v: 8 }, { s: 0.5, v: 8 }] },
    'er-e': { b: 1, lv: 2, n: [{ s: 0, v: 8, rest: 1 }, { s: 0.5, v: 8 }] },
    'e-er': { b: 1, lv: 2, n: [{ s: 0, v: 8 }, { s: 0.5, v: 8, rest: 1 }] },
    'h.': { b: 3, lv: 2, n: [{ s: 0, v: 2, dot: 1 }] },
    'q.e': { b: 2, lv: 3, n: [{ s: 0, v: 4, dot: 1 }, { s: 1.5, v: 8 }] },
    'eqe': { b: 2, lv: 3, n: [{ s: 0, v: 8 }, { s: 0.5, v: 4 }, { s: 1.5, v: 8 }] },
    'er-q.': { b: 2, lv: 3, n: [{ s: 0, v: 8, rest: 1 }, { s: 0.5, v: 4, dot: 1 }] },
    'ssss': { b: 1, lv: 4, n: [{ s: 0, v: 16 }, { s: 0.25, v: 16 }, { s: 0.5, v: 16 }, { s: 0.75, v: 16 }] },
    'ess': { b: 1, lv: 4, n: [{ s: 0, v: 8 }, { s: 0.5, v: 16 }, { s: 0.75, v: 16 }] },
    'sse': { b: 1, lv: 4, n: [{ s: 0, v: 16 }, { s: 0.25, v: 16 }, { s: 0.5, v: 8 }] },
    'e.s': { b: 1, lv: 4, n: [{ s: 0, v: 8, dot: 1 }, { s: 0.75, v: 16 }] },
    'ses': { b: 1, lv: 5, n: [{ s: 0, v: 16 }, { s: 0.25, v: 8 }, { s: 0.75, v: 16 }] },
    'sr-sss': { b: 1, lv: 5, n: [{ s: 0, v: 16, rest: 1 }, { s: 0.25, v: 16 }, { s: 0.5, v: 16 }, { s: 0.75, v: 16 }] },
    's-e.': { b: 1, lv: 5, n: [{ s: 0, v: 16 }, { s: 0.25, v: 8, dot: 1 }] },
    'trip': { b: 1, lv: 6, n: [{ s: 0, v: 8, tup: 1 }, { s: 1 / 3, v: 8, tup: 1 }, { s: 2 / 3, v: 8, tup: 1 }] },
    'trip-qe': { b: 1, lv: 6, n: [{ s: 0, v: 4, tup: 1 }, { s: 2 / 3, v: 8, tup: 1 }] },
    'trip-r': { b: 1, lv: 6, n: [{ s: 0, v: 8, tup: 1, rest: 1 }, { s: 1 / 3, v: 8, tup: 1 }, { s: 2 / 3, v: 8, tup: 1 }] }
  };
  R.LEVEL_NAMES = { 1: 'Quarters & halves', 2: 'Eighths', 3: 'Dotted & syncopated', 4: 'Sixteenths', 5: 'Syncopated sixteenths', 6: 'Triplets' };

  R.pool = function (level, focusOnly) {
    return Object.keys(C).filter(k => focusOnly ? C[k].lv === level : C[k].lv <= level);
  };

  // Build a 4/4 bar (array of cell ids). Includes at least one cell of `level` when possible.
  R.bar = function (level) {
    const pool = R.pool(level);
    const focus = R.pool(level, true);
    for (let tries = 0; tries < 50; tries++) {
      const bar = []; let beats = 0;
      while (beats < 4) {
        const fits = pool.filter(k => C[k].b <= 4 - beats && C[k].b < 4);
        const weighted = fits.concat(fits.filter(k => C[k].lv === level), fits.filter(k => C[k].lv === level));
        const k = weighted[Math.floor(Math.random() * weighted.length)];
        // half-note cells only on beats 1 or 3; avoid whole bar of rests
        if ((C[k].b === 2 || C[k].b === 3) && beats % 2 === 1 && k !== 'q.e' && k !== 'eqe' && k !== 'er-q.') continue;
        bar.push(k); beats += C[k].b;
      }
      if (beats !== 4) continue;
      if (onsets(bar).length < 2) continue;
      if (focus.length && level > 1 && !bar.some(k => C[k].lv === level)) continue;
      return bar;
    }
    return ['q', 'q', 'q', 'q'];
  };

  function onsets(bar) {
    const out = []; let off = 0;
    for (const k of bar) { for (const n of C[k].n) if (!n.rest) out.push(off + n.s); off += C[k].b; }
    return out;
  }
  R.onsets = onsets;
  R.key = bar => onsets(bar).map(x => x.toFixed(3)).join(',');

  // Change one cell to make a different-sounding bar
  R.mutate = function (bar, level) {
    const pool = R.pool(level);
    for (let tries = 0; tries < 60; tries++) {
      const b = bar.slice();
      const i = Math.floor(Math.random() * b.length);
      const same = pool.filter(k => C[k].b === C[b[i]].b && k !== b[i]);
      if (!same.length) continue;
      b[i] = same[Math.floor(Math.random() * same.length)];
      if (R.key(b) !== R.key(bar) && onsets(b).length >= 1) return b;
    }
    return R.bar(level);
  };

  // ---------------- SVG renderer ----------------
  R.svg = function (bar, opts) {
    opts = opts || {};
    const Wd = opts.width || 330, H = 92, lineY = 62, x0 = 46, x1 = Wd - 14;
    const per = (x1 - x0) / 4;
    const ink = opts.ink || 'currentColor';
    let s = `<svg viewBox="0 0 ${Wd} ${H}" width="100%" role="img" aria-label="${opts.label || 'Rhythm'}" xmlns="http://www.w3.org/2000/svg" style="color:${ink}">`;
    s += `<line x1="6" y1="${lineY}" x2="${Wd - 6}" y2="${lineY}" stroke="currentColor" stroke-width="1.4"/>`;
    s += `<line x1="${Wd - 6}" y1="${lineY - 14}" x2="${Wd - 6}" y2="${lineY + 14}" stroke="currentColor" stroke-width="2"/>`;
    s += `<text x="20" y="${lineY - 3}" font-size="19" font-weight="800" text-anchor="middle" fill="currentColor" font-family="Georgia,serif">4</text>`;
    s += `<text x="20" y="${lineY + 17}" font-size="19" font-weight="800" text-anchor="middle" fill="currentColor" font-family="Georgia,serif">4</text>`;
    if (opts.highlight != null) {
      s += `<rect x="${x0 - 8 + opts.highlight * per}" y="8" width="${per}" height="${H - 12}" rx="6" fill="currentColor" opacity="0.10"/>`;
    }
    let off = 0;
    const stemTop = lineY - 38;
    for (const k of bar) {
      const cell = C[k];
      const cx = x0 + off * per;
      const width = cell.b * per;
      const xs = cell.n.map(n => cx + (n.s / cell.b) * width * (cell.b === 4 ? 0 : 1) + 4);
      if (cell.b === 4) xs[0] = x0 + 1.6 * per;
      // which notes are beamed: consecutive non-rest notes with v>=8 in 1-beat cells
      const beamable = cell.b === 1 && cell.n.filter(n => !n.rest && n.v >= 8).length >= 2;
      const beamNotes = [];
      cell.n.forEach((n, i) => {
        const x = xs[i];
        if (n.rest) { s += rest(n.v, x, lineY); if (n.dot) s += `<circle cx="${x + 12}" cy="${lineY - 6}" r="2" fill="currentColor"/>`; return; }
        const hollow = n.v <= 2;
        s += `<ellipse cx="${x}" cy="${lineY}" rx="6.4" ry="4.6" transform="rotate(-22 ${x} ${lineY})" fill="${hollow ? 'none' : 'currentColor'}" stroke="currentColor" stroke-width="${hollow ? 1.8 : 0}"/>`;
        if (n.dot) s += `<circle cx="${x + 11}" cy="${lineY - 3}" r="2.1" fill="currentColor"/>`;
        if (n.v >= 2) s += `<line x1="${x + 5.6}" y1="${lineY - 2}" x2="${x + 5.6}" y2="${stemTop}" stroke="currentColor" stroke-width="1.6"/>`;
        if (n.v >= 8) {
          if (beamable) beamNotes.push({ x: x + 5.6, v: n.v });
          else s += flag(n.v, x + 5.6, stemTop);
        }
      });
      if (beamNotes.length >= 2) {
        const a = beamNotes[0].x, b = beamNotes[beamNotes.length - 1].x;
        s += `<rect x="${a - 0.8}" y="${stemTop}" width="${b - a + 1.6}" height="4.6" fill="currentColor"/>`;
        // secondary beams for sixteenths
        for (let i = 0; i < beamNotes.length; i++) {
          if (beamNotes[i].v < 16) continue;
          const nxt = beamNotes[i + 1], prv = beamNotes[i - 1];
          if (nxt && nxt.v >= 16) s += `<rect x="${beamNotes[i].x - 0.8}" y="${stemTop + 7.5}" width="${nxt.x - beamNotes[i].x + 1.6}" height="4.6" fill="currentColor"/>`;
          else if (!(prv && prv.v >= 16)) {
            const dir = nxt ? 1 : -1;
            const x2 = beamNotes[i].x + dir * 9;
            s += `<rect x="${Math.min(beamNotes[i].x, x2) - 0.8}" y="${stemTop + 7.5}" width="${Math.abs(x2 - beamNotes[i].x) + 1.6}" height="4.6" fill="currentColor"/>`;
          }
        }
      }
      if (cell.n.some(n => n.tup)) {
        const a = xs[0] - 4, b = xs[xs.length - 1] + 10;
        const y = stemTop - 9;
        s += `<path d="M${a} ${y + 5} V${y} H${(a + b) / 2 - 7} M${(a + b) / 2 + 7} ${y} H${b} V${y + 5}" stroke="currentColor" fill="none" stroke-width="1.2"/>`;
        s += `<text x="${(a + b) / 2}" y="${y + 4}" font-size="12" font-style="italic" font-weight="700" text-anchor="middle" fill="currentColor" font-family="Georgia,serif">3</text>`;
      }
      off += cell.b;
    }
    // beat ticks for counting help
    if (opts.counts) {
      const lbl = ['1', '2', '3', '4'];
      for (let i = 0; i < 4; i++) s += `<text x="${x0 + i * per + 4}" y="${H - 2}" font-size="10" text-anchor="middle" fill="currentColor" opacity=".55">${lbl[i]}</text>`;
    }
    return s + '</svg>';
  };
  function flag(v, x, y) {
    let s = `<path d="M${x} ${y} c 2 7, 11 9, 7 19 c 1 -7, -3 -10, -7 -12 z" fill="currentColor"/>`;
    if (v >= 16) s += `<path d="M${x} ${y + 8} c 2 7, 11 9, 7 19 c 1 -7, -3 -10, -7 -12 z" fill="currentColor"/>`;
    return s;
  }
  function rest(v, x, y) {
    if (v === 1) return `<rect x="${x - 7}" y="${y}" width="14" height="6" fill="currentColor"/>`;
    if (v === 2) return `<rect x="${x - 7}" y="${y - 6}" width="14" height="6" fill="currentColor"/>`;
    if (v === 4) return `<path d="M${x - 3} ${y - 18} l6 7 l-5 6 l6 7 c-5 -2 -8 1 -4 6 c-7 -3 -6 -10 1 -8 l-6 -7 l5 -6 z" fill="currentColor"/>`;
    let s = `<circle cx="${x - 3}" cy="${y - 10}" r="2.8" fill="currentColor"/><path d="M${x - 3} ${y - 8} q4 2 7 -3 l-5 15" stroke="currentColor" stroke-width="1.6" fill="none"/>`;
    if (v >= 16) s += `<circle cx="${x - 5}" cy="${y - 2}" r="2.8" fill="currentColor"/><path d="M${x - 5} ${y} q4 2 7 -3" stroke="currentColor" stroke-width="1.6" fill="none"/>`;
    return s;
  }

  // ---------------- Playback ----------------
  // Plays a 1-bar count-in then the rhythm. Returns {start (ctx time of bar), beat}
  R.play = function (bar, bpm, opts) {
    opts = opts || {};
    const A = W.audio; A.ensure();
    const beat = 60 / bpm;
    const t0 = A.now() + 0.1;
    const countIn = opts.countIn === false ? 0 : 4;
    for (let i = 0; i < countIn; i++) A.drum(i === 0 ? 'clickhi' : 'click', t0 + i * beat, 0.8);
    const start = t0 + countIn * beat;
    if (opts.click !== false) for (let i = 0; i < 4; i++) A.drum(i === 0 ? 'clickhi' : 'click', start + i * beat, 0.35);
    if (!opts.silent) for (const o of onsets(bar)) A.drum('block', start + o * beat, 0.9);
    return { start, beat, end: start + 4 * beat };
  };
})();
