/* Practice timer and log. */
window.W = window.W || {};
(function () {
  const LG = W.log = {};
  LG.CATS = ['Long tones', 'Lip slurs', 'Scales & arpeggios', 'Technique & etudes', 'Repertoire', 'Band music', 'Transcribing', 'Improvising', 'Sight-reading', 'Ear training', 'Gig / rehearsal', 'Other'];
  let cat = 'Long tones', iv = null, adding = false, finishing = null;
  const h = s => W.esc(s);

  function elapsed() {
    const t = W.S.log.timer; if (!t) return 0;
    const end = t.pausedAt || Date.now();
    return Math.max(0, end - t.start - (t.pausedTotal || 0));
  }
  LG.elapsed = elapsed;
  LG.running = () => !!(W.S.log.timer && !W.S.log.timer.pausedAt);
  function fmt(ms) {
    const s = Math.floor(ms / 1000), hh = Math.floor(s / 3600), mm = Math.floor(s / 60) % 60, ss = s % 60;
    return (hh ? hh + ':' + String(mm).padStart(2, '0') : mm) + ':' + String(ss).padStart(2, '0');
  }
  LG.fmt = fmt;

  LG.startTimer = function (c) {
    W.audio.ensure();
    W.S.log.timer = { start: Date.now(), cat: c || cat, pausedAt: 0, pausedTotal: 0 };
    W.wake(true, 'timer');
    W.saveNow();
  };
  LG.pause = function () {
    const t = W.S.log.timer; if (!t) return;
    if (t.pausedAt) { t.pausedTotal += Date.now() - t.pausedAt; t.pausedAt = 0; W.wake(true, 'timer'); }
    else { t.pausedAt = Date.now(); W.wake(false, 'timer'); }
    W.saveNow();
  };
  LG.stop = function () {
    const t = W.S.log.timer; if (!t) return;
    const ms = elapsed();
    finishing = { start: t.start, mins: Math.max(1, Math.round(ms / 60000)), cat: t.cat, short: ms < 30000 };
    W.S.log.timer = null;
    W.wake(false, 'timer');
    W.saveNow();
  };
  LG.addEntry = function (e) {
    const entry = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), start: e.start, date: W.dayKey(new Date(e.start)), mins: Math.max(1, Math.min(600, Math.round(e.mins))), cat: e.cat, note: (e.note || '').slice(0, 500) };
    W.S.log.entries.push(entry);
    W.S.log.entries.sort((a, b) => a.start - b.start);
    W.dayAdd('logMin', entry.mins, entry.date);
    W.addXP(entry.mins);
    const hr = new Date(entry.start).getHours();
    if (hr < 8) W.award('reveille');
    if (hr >= 22) W.award('aftergig');
    if (entry.mins >= 60) W.award('marathon');
    if (entry.date === W.dayKey()) W.markPractice();
    W.saveNow();
    W.checkAchievements();
    return entry;
  };
  LG.totalMinutes = () => W.S.log.entries.reduce((a, e) => a + e.mins, 0);

  // minutes for a day: logged practice + auto-tracked Ear Gym / tuner / groove time
  LG.dayMinutes = function (key) {
    const d = W.S.days[key] || {};
    return Math.round((d.logMin || 0) + (d.sec || 0) / 60);
  };

  LG.view = function (root) {
    clearInterval(iv);
    const t = W.S.log.timer;
    const days = [];
    for (let i = 6; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i); days.push({ k: W.dayKey(d), lbl: d.toLocaleDateString([], { weekday: 'narrow' }) }); }
    const mins = days.map(d => LG.dayMinutes(d.k));
    const max = Math.max(W.S.profile.dailyGoal, ...mins);
    const weekTotal = mins.reduce((a, b) => a + b, 0);
    const since = Date.now() - 7 * 864e5;
    const byCat = {};
    W.S.log.entries.filter(e => e.start >= since).forEach(e => { byCat[e.cat] = (byCat[e.cat] || 0) + e.mins; });
    const catRows = Object.entries(byCat).sort((a, b) => b[1] - a[1]);
    const recent = W.S.log.entries.slice(-40).reverse();
    let groups = {}; recent.forEach(e => { (groups[e.date] = groups[e.date] || []).push(e); });
    const nice = k => { const [y, m, d] = k.split('-').map(Number); const dt = new Date(y, m - 1, d); const today = W.dayKey(); return k === today ? 'Today' : dt.toLocaleDateString([], { weekday: 'long', month: 'short', day: 'numeric' }); };

    let timerHtml;
    if (finishing) {
      timerHtml = `<div class="card timer">
        <h2>${finishing.short ? 'That was quick' : 'Nice session'}: ${finishing.mins} min</h2>
        <label class="f"><span>What did you work on?</span><select id="fin-cat">${LG.CATS.map(c => `<option ${c === finishing.cat ? 'selected' : ''}>${h(c)}</option>`).join('')}</select></label>
        <label class="f"><span>Minutes</span><input id="fin-min" type="number" min="1" max="600" value="${finishing.mins}" class="num"></label>
        <label class="f"><span>Notes (optional)</span><textarea id="fin-note" rows="2" placeholder="e.g. Arban p. 13 at 80, low F still flat"></textarea></label>
        <div class="row"><button class="btn go big grow" data-a="save">Save to log</button><button class="btn big" data-a="discard">Discard</button></div></div>`;
    } else if (t) {
      timerHtml = `<div class="card timer running"><div class="small muted">${h(t.cat)}</div><div class="clock" id="lg-clock">${fmt(elapsed())}</div>
        <div class="row"><button class="btn big grow" data-a="pause">${t.pausedAt ? 'Resume' : 'Pause'}</button><button class="btn go big grow" data-a="stop">Finish</button></div>
        <p class="small muted center">The timer keeps going if you switch tabs or lock the phone.</p></div>`;
    } else {
      timerHtml = `<div class="card timer"><h2>Practice timer</h2><div class="chips">${LG.CATS.map(c => `<button class="chip ${c === cat ? 'on' : ''}" data-cat="${h(c)}">${h(c)}</button>`).join('')}</div>
        <button class="btn go big" data-a="start">Start practicing</button></div>`;
    }
    root.innerHTML = `<header class="ph"><h1>Practice log</h1><p class="muted">${Math.round(LG.totalMinutes() / 60 * 10) / 10} hours logged in all</p></header>
      ${timerHtml}
      <div class="card"><h2>This week · ${weekTotal} min</h2>
        <div class="week">${days.map((d, i) => `<div class="wcol"><div class="wbar"><i style="height:${(mins[i] / max) * 100}%" class="${mins[i] >= W.S.profile.dailyGoal ? 'met' : ''}"></i><span class="goal" style="bottom:${(W.S.profile.dailyGoal / max) * 100}%"></span></div><small>${d.lbl}</small><small class="muted">${mins[i] || ''}</small></div>`).join('')}</div>
        <p class="small muted">Includes Ear Gym, tuner and groove time. Dotted line = your ${W.S.profile.dailyGoal}-minute daily goal.</p>
        ${catRows.length ? `<div class="cats">${catRows.map(([c, m]) => `<div class="crow"><span>${h(c)}</span><span class="cbar"><i style="width:${(m / catRows[0][1]) * 100}%"></i></span><b>${m}m</b></div>`).join('')}</div>` : ''}
      </div>
      <div class="card"><div class="row between"><h2>Sessions</h2><button class="chip" data-a="add">${adding ? 'Cancel' : '+ Add past session'}</button></div>
        ${adding ? `<div class="stack addform"><label class="f"><span>Date</span><input type="date" id="ad-date" value="${W.dayKey()}" max="${W.dayKey()}"></label>
          <label class="f"><span>Minutes</span><input type="number" id="ad-min" min="1" max="600" value="30" class="num"></label>
          <label class="f"><span>Category</span><select id="ad-cat">${LG.CATS.map(c => `<option>${h(c)}</option>`).join('')}</select></label>
          <label class="f"><span>Notes</span><input id="ad-note" placeholder="Optional"></label>
          <button class="btn go" data-a="addsave">Add session</button></div>` : ''}
        ${recent.length ? Object.entries(groups).map(([k, es]) => `<h3 class="dayh">${h(nice(k))}</h3>${es.map(e => `<div class="entry"><div><b>${h(e.cat)}</b> · ${e.mins} min${e.note ? `<p class="small">${h(e.note)}</p>` : ''}</div><button class="iconbtn sm" data-del="${e.id}" aria-label="Delete">${W.icon('x')}</button></div>`).join('')}`).join('')
          : '<p class="muted">No sessions yet. Start the timer, or add one you already did.</p>'}
      </div>`;
    if (t && !t.pausedAt) iv = setInterval(() => { const c = document.getElementById('lg-clock'); if (c) c.textContent = fmt(elapsed()); else clearInterval(iv); }, 1000);
    root.onclick = e => {
      const b = e.target.closest('button'); if (!b) return;
      const a = b.dataset.a;
      if (b.dataset.cat) { cat = b.dataset.cat; return LG.view(root); }
      if (a === 'start') LG.startTimer(cat);
      else if (a === 'pause') LG.pause();
      else if (a === 'stop') LG.stop();
      else if (a === 'save') {
        LG.addEntry({ start: finishing.start, mins: +document.getElementById('fin-min').value || finishing.mins, cat: document.getElementById('fin-cat').value, note: document.getElementById('fin-note').value });
        W.toast('Saved · +' + (+document.getElementById('fin-min').value || finishing.mins) + ' XP');
        finishing = null;
      } else if (a === 'discard') { if (confirm('Discard this session?')) finishing = null; else return; }
      else if (a === 'add') adding = !adding;
      else if (a === 'addsave') {
        const dv = document.getElementById('ad-date').value;
        const [y, m, d] = dv.split('-').map(Number);
        const dt = new Date(y, m - 1, d, 12, 0);
        if (dv === W.dayKey()) dt.setTime(Date.now());
        LG.addEntry({ start: dt.getTime(), mins: +document.getElementById('ad-min').value || 30, cat: document.getElementById('ad-cat').value, note: document.getElementById('ad-note').value });
        adding = false;
      } else if (b.dataset.del) {
        if (!confirm('Delete this session from the log?')) return;
        const id = b.dataset.del;
        const e2 = W.S.log.entries.find(x => x.id === id);
        if (e2 && W.S.days[e2.date]) W.S.days[e2.date].logMin = Math.max(0, (W.S.days[e2.date].logMin || 0) - e2.mins);
        W.S.log.entries = W.S.log.entries.filter(x => x.id !== id);
        W.S.log.deleted[id] = Date.now();
        W.saveNow();
      } else return;
      LG.view(root);
    };
  };
})();
