/* The Woodshed — app shell: XP, levels, streaks, achievements, routing, home and settings. */
window.W = window.W || {};
(function () {
  const h = W.esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // ---------------- Icons ----------------
  const P = {
    play: '<path d="M8 5v14l11-7z" fill="currentColor" stroke="none"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    back: '<path d="M15 5l-7 7 7 7"/>',
    home: '<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>',
    ear: '<path d="M7 10a5 5 0 1 1 10 0c0 3-3 4-3 7a3 3 0 0 1-6 0"/><path d="M10 10a2 2 0 1 1 4 0"/>',
    tuner: '<path d="M4 16a8 8 0 1 1 16 0"/><path d="M12 16l4-6"/><circle cx="12" cy="16" r="1.4" fill="currentColor"/>',
    groove: '<ellipse cx="12" cy="9" rx="8" ry="3"/><path d="M4 9v6c0 1.7 3.6 3 8 3s8-1.3 8-3V9"/><path d="M15 3l-3 5M9 3l3 5"/>',
    log: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M10 2h4"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/>',
    repeat: '<path d="M4 12a8 8 0 0 1 14-5l2 2M20 12a8 8 0 0 1-14 5l-2-2"/><path d="M20 4v5h-5M4 20v-5h5"/>',
    target: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r="1" fill="currentColor"/>',
    trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8 20h8"/>',
    int: '<path d="M6 18V8M18 14V4"/><circle cx="6" cy="18" r="2" fill="currentColor"/><circle cx="18" cy="14" r="2" fill="currentColor"/>',
    chord: '<circle cx="12" cy="6" r="2" fill="currentColor"/><circle cx="12" cy="12" r="2" fill="currentColor"/><circle cx="12" cy="18" r="2" fill="currentColor"/>',
    prog: '<path d="M3 17l5-5 4 3 7-8"/><path d="M15 7h4v4"/>',
    deg: '<path d="M4 18h16M7 18v-4M12 18V9M17 18V5"/>',
    line: '<path d="M3 16c3 0 3-8 6-8s3 6 6 6 3-8 6-8"/>',
    rhy: '<path d="M7 18V6l10-2v12"/><circle cx="5" cy="18" r="2" fill="currentColor"/><circle cx="15" cy="16" r="2" fill="currentColor"/>',
    flame: '<path d="M12 3c1 4 6 6 6 11a6 6 0 0 1-12 0c0-3 2-4 2-7 2 1 3 3 3 5 1-2 1-5 1-9z"/>'
  };
  W.icon = n => `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n] || ''}</svg>`;

  // ---------------- Levels ----------------
  const TITLES = [[1, 'Practice Room Rookie'], [3, 'Long Tone Apprentice'], [5, 'Section Sub'], [8, 'Second Chair'], [11, 'Street Parade Regular'],
    [14, 'Section Leader'], [18, 'Bandstand Veteran'], [22, 'Frenchmen Street Regular'], [27, 'Brass Band Heavy'], [33, 'First Call'], [40, 'Grand Marshal of the Second Line']];
  const cum = n => 60 * (n - 1) + 15 * (n - 1) * (n - 2);
  W.level = function (xp) {
    let n = 1; while (cum(n + 1) <= xp) n++;
    const lo = cum(n), hi = cum(n + 1);
    let title = TITLES[0][1]; for (const [lv, t] of TITLES) if (n >= lv) title = t;
    return { n, title, into: xp - lo, need: hi - lo, pct: (xp - lo) / (hi - lo) };
  };
  W.addXP = function (n) {
    const before = W.level(W.S.xp).n;
    W.S.xp += n;
    W.dayAdd('xp', n);
    const after = W.level(W.S.xp);
    if (after.n > before) setTimeout(() => W.celebrate('Level ' + after.n + '!', after.title, '🎺'), 400);
    W.save();
  };

  // ---------------- Days, streak ----------------
  W.dayAdd = function (field, n, key) {
    key = key || W.dayKey();
    const d = W.S.days[key] || (W.S.days[key] = {});
    d[field] = (d[field] || 0) + n;
  };
  function addDays(key, n) { const [y, m, d] = key.split('-').map(Number); const dt = new Date(y, m - 1, d + n); return W.dayKey(dt); }
  function daysBetween(a, b) { const [y1, m1, d1] = a.split('-').map(Number), [y2, m2, d2] = b.split('-').map(Number); return Math.round((new Date(y2, m2 - 1, d2) - new Date(y1, m1 - 1, d1)) / 864e5); }
  W.markPractice = function () {
    const st = W.S.streak, today = W.dayKey();
    if (st.last === today) return;
    if (!st.last) st.count = 1;
    else {
      const gap = daysBetween(st.last, today) - 1; // missed days
      if (gap <= 0) st.count++;
      else if (gap <= st.freezes) { for (let i = 1; i <= gap; i++) st.frozen[addDays(st.last, i)] = 1; st.freezes -= gap; st.count++; W.toast('Streak freeze used. Your streak is safe.'); }
      else st.count = 1;
    }
    st.last = today;
    if (st.count % 7 === 0 && st.freezes < 2) { st.freezes++; setTimeout(() => W.toast('Earned a streak freeze ❄️'), 1200); }
    st.best = Math.max(st.best, st.count);
    W.save();
    W.checkAchievements();
  };
  W.streakNow = function () {
    const st = W.S.streak; if (!st.last) return { n: 0, today: false };
    const today = W.dayKey();
    if (st.last === today) return { n: st.count, today: true };
    const gap = daysBetween(st.last, today) - 1;
    if (gap <= st.freezes) return { n: st.count, today: false, risk: true };
    return { n: 0, today: false };
  };

  // Time tracking. kind: 'ear' | 'tuner' | 'drone' | 'groove'
  const XP_EVERY = { tuner: 60, groove: 90, drone: 120 };
  W.track = function (kind, secs) {
    if (kind === 'tuner') W.S.tuner.sec += secs;
    else if (kind === 'drone') W.S.tuner.droneSec += secs;
    else if (kind === 'groove') W.S.groove.sec += secs;
    else W.S.counters.earSec = (W.S.counters.earSec || 0) + secs;
    // don't double count while the practice timer is running
    if (!(W.log && W.log.running())) {
      W.dayAdd('sec', secs);
      const d = W.S.days[W.dayKey()];
      if (d.sec >= 600) W.markPractice();
    }
    if (XP_EVERY[kind]) {
      const k = 'xpfrac_' + kind;
      W.S.counters[k] = (W.S.counters[k] || 0) + secs;
      while (W.S.counters[k] >= XP_EVERY[kind]) { W.S.counters[k] -= XP_EVERY[kind]; W.addXP(1); }
    }
    if (Math.random() < 0.05) W.checkAchievements();
    W.save();
  };

  // ---------------- Achievements (never rename ids) ----------------
  const totalHours = () => (W.log ? W.log.totalMinutes() : 0) / 60;
  W.ACH = [
    { id: 'first', icon: '🎶', name: 'Count Off', desc: 'Finish your first Ear Gym lesson', test: s => s.ear.lessonsDone >= 1 },
    { id: 'l10', icon: '🔥', name: 'Getting Warm', desc: 'Finish 10 lessons', test: s => s.ear.lessonsDone >= 10 },
    { id: 'l50', icon: '🪵', name: 'Shedding', desc: 'Finish 50 lessons', test: s => s.ear.lessonsDone >= 50 },
    { id: 'l150', icon: '🏚️', name: 'Woodshed Resident', desc: 'Finish 150 lessons', test: s => s.ear.lessonsDone >= 150 },
    { id: 'perfect', icon: '✨', name: 'Clean Take', desc: 'A perfect lesson', test: s => s.ear.perfects >= 1 },
    { id: 'perfect10', icon: '💎', name: 'No Clams', desc: '10 perfect lessons', test: s => s.ear.perfects >= 10 },
    { id: 'a1000', icon: '👂', name: 'Thousand Ears', desc: 'Answer 1,000 ear questions', test: s => s.ear.answered >= 1000 },
    { id: 'testout', icon: '⏭️', name: 'Skip the Line', desc: 'Test out of a unit', test: s => Object.keys(s.ear.tested).length >= 1 },
    { id: 'sec1', icon: '🧱', name: 'Foundations Laid', desc: 'Complete the Foundations section', test: () => W.ear.sectionComplete('s1') },
    { id: 'sec2', icon: '🎹', name: 'Got the Changes', desc: 'Complete The Changes section', test: () => W.ear.sectionComplete('s2') },
    { id: 'sec3', icon: '☂️', name: 'Second Line Certified', desc: 'Complete The Street section', test: () => W.ear.sectionComplete('s3') },
    { id: 'sec4', icon: '📯', name: 'First Call Ears', desc: 'Complete the First Call section', test: () => W.ear.sectionComplete('s4') },
    { id: 'perfectears', icon: '🦻', name: 'Perfect Ears', desc: 'Get every ascending interval to the top review level', test: s => ['m2', 'M2', 'm3', 'M3', 'P4', 'TT', 'P5', 'm6', 'M6', 'm7', 'M7', 'P8'].every(i => ((s.ear.items['int:asc:' + i] || {}).box || 0) >= 5) },
    { id: 'locked', icon: '🥁', name: 'Locked In', desc: 'Nail 10 tap-the-rhythm questions', test: s => s.ear.tapPerfect >= 10 },
    { id: 's3', icon: '📅', name: 'Three-Peat', desc: '3-day streak', test: s => s.streak.best >= 3 },
    { id: 's7', icon: '🗓️', name: 'Week of Shedding', desc: '7-day streak', test: s => s.streak.best >= 7 },
    { id: 's30', icon: '💪', name: 'Iron Chops', desc: '30-day streak', test: s => s.streak.best >= 30 },
    { id: 's100', icon: '🏆', name: 'Embouchure of Steel', desc: '100-day streak', test: s => s.streak.best >= 100 },
    { id: 'tuner60', icon: '🎯', name: 'Dialed In', desc: '60 minutes with the tuner', test: s => s.tuner.sec >= 3600 },
    { id: 'bullseye', icon: '🎯', name: 'Bullseye', desc: 'Hold a note within 3 cents for 5 seconds', test: () => false },
    { id: 'hold15', icon: '🫁', name: 'Long Tone Lungs', desc: 'Hold one note in tune (±5¢) for 15 seconds', test: s => s.tuner.bestHold >= 15 },
    { id: 'drone30', icon: '🌊', name: 'Drone Zone', desc: '30 minutes with the drone', test: s => s.tuner.droneSec >= 1800 },
    { id: 'groove60', icon: '🕺', name: 'In the Pocket', desc: '60 minutes with the groove metronome', test: s => s.groove.sec >= 3600 },
    { id: 'tourist', icon: '🗺️', name: 'Groove Tourist', desc: 'Play every groove at least once', test: () => false },
    { id: 'ghost', icon: '👻', name: 'Ghost Time', desc: '16 silent bars in the gap trainer (with at least as much silence as sound)', test: () => false },
    { id: 'h10', icon: '⏱️', name: '10 Hours Down', desc: 'Log 10 hours of practice', test: () => totalHours() >= 10 },
    { id: 'h100', icon: '💯', name: 'Hundred Hour Club', desc: 'Log 100 hours of practice', test: () => totalHours() >= 100 },
    { id: 'marathon', icon: '🏃', name: 'Marathon Shed', desc: 'Log a single 60-minute session', test: () => false },
    { id: 'reveille', icon: '🌅', name: 'Reveille', desc: 'Log practice that started before 8am', test: () => false },
    { id: 'aftergig', icon: '🌙', name: 'After the Gig', desc: 'Log practice that started after 10pm', test: () => false },
    { id: 'goal7', icon: '🎖️', name: 'Goal Keeper', desc: 'Hit your daily goal 7 times', test: s => Object.keys(s.days).filter(k => W.log && W.log.dayMinutes(k) >= s.profile.dailyGoal).length >= 7 },
    { id: 'lightshow', icon: '🌈', name: 'Light Show', desc: 'Spend 10 minutes watching the Spectrum', test: s => (s.visual.sec || 0) >= 600 },
    { id: 'lv10', icon: '⭐', name: 'Second Chair Bound', desc: 'Reach level 10', test: s => W.level(s.xp).n >= 10 },
    { id: 'lv25', icon: '🌟', name: 'Heavy Hitter', desc: 'Reach level 25', test: s => W.level(s.xp).n >= 25 },
    { id: 'lv40', icon: '⚜️', name: 'Grand Marshal', desc: 'Reach level 40', test: s => W.level(s.xp).n >= 40 }
  ];
  const achById = {}; W.ACH.forEach(a => { achById[a.id] = a; });
  W.award = function (id) {
    if (W.S.achievements[id] || !achById[id]) return;
    W.S.achievements[id] = Date.now();
    W.addXP(15);
    const a = achById[id];
    W.celebrate(a.name, a.desc, a.icon, 'Achievement unlocked · +15 XP');
    W.save();
  };
  W.checkAchievements = function () {
    if (!W.S) return;
    for (const a of W.ACH) { if (!W.S.achievements[a.id]) { try { if (a.test(W.S)) W.award(a.id); } catch (e) {} } }
  };

  // ---------------- UI bits ----------------
  W.toast = function (msg) {
    const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(() => t.classList.add('show'), 10);
    setTimeout(() => { t.classList.remove('show'); setTimeout(() => t.remove(), 300); }, 2800);
  };
  const celebrateQ = [];
  W.celebrate = function (title, sub, icon, kicker) {
    celebrateQ.push({ title, sub, icon, kicker });
    if (celebrateQ.length === 1) showCelebrate();
  };
  function showCelebrate() {
    const c = celebrateQ[0]; if (!c) return;
    const m = document.createElement('div'); m.className = 'modal celebrate';
    m.innerHTML = `<div class="mbox"><div class="big-ic">${c.icon || '🎉'}</div>${c.kicker ? `<small>${h(c.kicker)}</small>` : ''}<h2>${h(c.title)}</h2><p>${h(c.sub || '')}</p><button class="btn go big">Nice</button></div>`;
    document.body.appendChild(m);
    m.querySelector('button').onclick = () => { m.remove(); celebrateQ.shift(); showCelebrate(); };
    try { const A = W.audio; if (A.ctx()) { const t = A.now() + 0.05; [72, 76, 79, 84].forEach((n, i) => A.tone(n, t + i * 0.09, 0.35, 'brass', 0.35)); } } catch (e) {}
  }
  W.sfx = function (ok) {
    try {
      const A = W.audio, t = A.now() + 0.02;
      if (ok) { A.tone(84, t, 0.12, 'sine', 0.25); A.tone(88, t + 0.08, 0.18, 'sine', 0.25); }
      else { A.tone(52, t, 0.25, 'sine', 0.25); }
    } catch (e) {}
    if (navigator.vibrate && !ok) navigator.vibrate(60);
  };
  W.cheer = function (combo) {
    const list = combo >= 8 ? ['Unstoppable!', 'On fire!', 'Absolute monster!'] : combo >= 4 ? ['In the pocket!', 'Locked in!', 'Hot hand!'] : ['Nice!', 'Yes!', 'Got it!', 'That’s it!', 'Clean!'];
    return list[Math.floor(Math.random() * list.length)];
  };
  const wakeReasons = new Set(); let wakeLock = null;
  W.wake = async function (on, why) {
    if (on) wakeReasons.add(why); else wakeReasons.delete(why);
    try {
      if (wakeReasons.size && !wakeLock && navigator.wakeLock) { wakeLock = await navigator.wakeLock.request('screen'); wakeLock.addEventListener('release', () => { wakeLock = null; }); }
      if (!wakeReasons.size && wakeLock) { wakeLock.release(); wakeLock = null; }
    } catch (e) {}
    updatePill();
  };
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && wakeReasons.size) { wakeLock = null; W.wake(true, [...wakeReasons][0]); } });

  // ---------------- Router ----------------
  let route = '', leaveFn = null;
  W.go = function (hash) { if (location.hash === hash) render(); else location.hash = hash; };
  W.refresh = () => render();
  function render() {
    const r = (location.hash || '#/home').slice(2);
    const view = document.getElementById('view');
    if (leaveFn && r !== route) { try { leaveFn(); } catch (e) {} leaveFn = null; }
    route = r;
    const full = r === 'ear/play';
    document.body.classList.toggle('fullscreen', full);
    document.querySelectorAll('.tabbar a').forEach(a => a.classList.toggle('on', r.split('/')[0] === a.dataset.t));
    if (full) { if (W.ear.session()) W.ear.render(); else return W.go('#/ear'); }
    else if (r === 'ear') W.ear.view(view);
    else if (r === 'ear/drill') W.ear.drillView(view);
    else if (r === 'tuner') { W.tuner.view(view); leaveFn = W.tuner.leave; }
    else if (r === 'groove') W.groove.view(view);
    else if (r === 'log') W.log.view(view);
    else if (r === 'spectrum') { W.visual.view(view); leaveFn = W.visual.leave; }
    else if (r === 'settings') settingsView(view);
    else if (r === 'awards') awardsView(view);
    else homeView(view);
    if (!full) window.scrollTo(0, 0);
    updatePill();
  }
  window.addEventListener('hashchange', render);
  setInterval(() => { if (route === 'ear/play' && document.visibilityState === 'visible' && W.ear.session() && !W.ear.session().done) W.track('ear', 1); }, 1000);

  // floating "now playing" pill
  function updatePill() {
    let p = document.getElementById('pill');
    const bits = [];
    if (W.groove && W.groove.state.playing && route !== 'groove') bits.push(`<button data-p="groove">🥁 ${h((W.groove.PATTERNS.find(x => x.id === W.groove.state.id) || {}).name)} · ${W.groove.state.bpm} <b>■</b></button>`);
    if (W.audio && W.audio.droneIsOn() && route !== 'tuner') bits.push(`<button data-p="drone">Drone ${h(W.tuner.droneLabel())} <b>■</b></button>`);
    if (W.S && W.S.log.timer && route !== 'log') bits.push(`<button data-p="timer">⏱ <span id="pill-clock">${W.log.fmt(W.log.elapsed())}</span>${W.S.log.timer.pausedAt ? ' (paused)' : ''}</button>`);
    const show = bits.length && route !== 'ear/play';
    document.body.classList.toggle('haspill', !!show);
    if (!show) { if (p) p.remove(); return; }
    if (!p) { p = document.createElement('div'); p.id = 'pill'; document.body.appendChild(p); }
    p.innerHTML = bits.join('');
    p.onclick = e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.p === 'groove') { W.groove.stop(); updatePill(); }
      else if (b.dataset.p === 'drone') { W.tuner.stopDrone(); updatePill(); }
      else W.go('#/log');
    };
  }
  setInterval(() => { const c = document.getElementById('pill-clock'); if (c && W.S.log.timer) c.textContent = W.log.fmt(W.log.elapsed()); }, 1000);

  // ---------------- Home ----------------
  function homeView(root) {
    const S = W.S, lv = W.level(S.xp), sk = W.streakNow();
    const todayMin = W.log.dayMinutes(W.dayKey()), goal = S.profile.dailyGoal;
    const pct = Math.min(1, todayMin / goal);
    const nx = W.ear.nextLesson(), due = W.ear.dueItems().length;
    const hr = new Date().getHours();
    const greet = hr < 5 ? 'Late night' : hr < 12 ? 'Morning' : hr < 17 ? 'Afternoon' : 'Evening';
    const recent = Object.entries(S.achievements).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([id]) => achById[id]).filter(Boolean);
    const R = 34, Cc = 2 * Math.PI * R;
    const lastG = W.groove.PATTERNS.find(p => p.id === (S.groove.last || {}).id) || W.groove.PATTERNS[0];
    root.innerHTML = `<header class="home-h"><div class="logo"><span class="lg1">The</span><span class="lg2">Woodshed</span></div><button class="iconbtn" data-go="#/settings" aria-label="Settings">${W.icon('gear')}</button></header>
      <div class="hero card">
        <div class="hero-top"><div><small class="muted">${greet}, ${h(S.profile.name || 'Frank')}</small><h2>${h(lv.title)}</h2><div class="lvl">Level ${lv.n} · ${S.xp.toLocaleString()} XP</div></div>
          <div class="ring" aria-label="${todayMin} of ${goal} minutes today"><svg viewBox="0 0 80 80"><circle cx="40" cy="40" r="${R}" class="rbg"/><circle cx="40" cy="40" r="${R}" class="rfg" stroke-dasharray="${Cc}" stroke-dashoffset="${Cc * (1 - pct)}"/></svg><div><b>${todayMin}</b><small>/${goal} min</small></div></div></div>
        <div class="xpbar"><i style="width:${lv.pct * 100}%"></i></div><small class="muted">${lv.need - lv.into} XP to level ${lv.n + 1}</small>
        <div class="streak ${sk.today ? 'lit' : sk.risk ? 'risk' : ''}">${W.icon('flame')}<b>${sk.n}</b> day streak${sk.today ? '' : sk.n ? ' · practice today to keep it' : ''}${S.streak.freezes ? ` · ❄️ ${S.streak.freezes}` : ''}</div>
      </div>
      ${nx ? `<button class="continue" data-a="next"><span><small>Ear Gym · up next</small><b>${h(nx.u.title)}</b><em>Lesson ${nx.n + 1} of 4 · ${W.ear.TYPE_LABEL[nx.u.type]}</em></span>${W.icon('play')}</button>` : `<div class="card center"><b>Every Ear Gym unit is complete.</b><p class="muted small">Keep it sharp with daily review and custom drills.</p></div>`}
      <div class="row2">
        <button class="tile" data-a="review"><span class="ti">${W.icon('repeat')}</span><b>Daily review</b><small>${due ? due + ' due' : 'All caught up'}</small></button>
        <button class="tile" data-a="timer"><span class="ti">${W.icon('log')}</span><b>${S.log.timer ? 'Timer running' : 'Practice timer'}</b><small>${S.log.timer ? W.log.fmt(W.log.elapsed()) : 'Log a session'}</small></button>
        <button class="tile" data-go="#/tuner"><span class="ti">${W.icon('tuner')}</span><b>Tuner & drone</b><small>A = ${S.profile.a4}</small></button>
        <button class="tile" data-go="#/groove"><span class="ti">${W.icon('groove')}</span><b>Groove</b><small>${h(lastG.name)} · ${(S.groove.last || {}).bpm || 96}</small></button>
      </div>
      <button class="card spec-card" data-go="#/spectrum"><span class="spec-bars">${Array.from({ length: 24 }, (_, i) => `<i style="height:${20 + 70 * Math.abs(Math.sin(i * 0.9) * Math.cos(i * 0.31))}%;background:hsl(${(i * 7 % 12) * 30},80%,60%)"></i>`).join('')}</span><span><b>Spectrum</b><small>Turn music into light</small></span></button>
      <button class="card awards-card" data-go="#/awards"><div class="row between"><h2>Achievements</h2><span class="muted">${Object.keys(S.achievements).length} / ${W.ACH.length} ›</span></div>
        <div class="badges">${recent.length ? recent.map(a => `<span class="badge" title="${h(a.name)}">${a.icon}<small>${h(a.name)}</small></span>`).join('') : '<span class="muted small">Your first one is a lesson away.</span>'}</div></button>
      <div class="card soon"><h2>Coming to the Woodshed</h2><p class="small muted">Play-it-back mic exercises · YouTube looper for transcribing · bass-clef sight-reading · gig tools</p></div>
      <p class="small muted center pad">v${W.APP_VERSION}</p>`;
    root.onclick = e => {
      const b = e.target.closest('[data-go],[data-a]'); if (!b) return;
      if (b.dataset.go) return W.go(b.dataset.go);
      const a = b.dataset.a;
      if (a === 'next') { W.ear.start('lesson', nx.u.id, nx.n); setTimeout(W.ear.autoPlay, 300); }
      else if (a === 'review') { W.ear.start('review'); if (W.ear.session()) setTimeout(W.ear.autoPlay, 300); }
      else if (a === 'timer') { if (!S.log.timer) W.log.startTimer(); W.go('#/log'); }
    };
  }

  function awardsView(root) {
    const S = W.S;
    root.innerHTML = `<header class="ph"><button class="iconbtn" data-go="#/home" aria-label="Back">${W.icon('back')}</button><h1>Achievements</h1><p class="muted">${Object.keys(S.achievements).length} of ${W.ACH.length} unlocked</p></header>
      <div class="achs">${W.ACH.map(a => { const t = S.achievements[a.id]; return `<div class="ach ${t ? 'got' : ''}"><span class="aic">${t ? a.icon : '🔒'}</span><div><b>${h(a.name)}</b><small>${h(a.desc)}</small>${t ? `<em>${new Date(t).toLocaleDateString()}</em>` : ''}</div></div>`; }).join('')}</div>
      <div class="card"><h2>Lifetime</h2><div class="kv">
        <span>Ear questions</span><b>${S.ear.answered.toLocaleString()} (${S.ear.answered ? Math.round(S.ear.correct / S.ear.answered * 100) : 0}% right)</b>
        <span>Lessons</span><b>${S.ear.lessonsDone}</b><span>Best streak</span><b>${S.streak.best} days</b>
        <span>Practice logged</span><b>${(W.log.totalMinutes() / 60).toFixed(1)} h</b>
        <span>Tuner</span><b>${Math.round(S.tuner.sec / 60)} min</b><span>Drone</span><b>${Math.round(S.tuner.droneSec / 60)} min</b><span>Groove</span><b>${Math.round(S.groove.sec / 60)} min</b>
        <span>Best in-tune hold</span><b>${(S.tuner.bestHold || 0).toFixed(1)} s</b></div></div>`;
    root.onclick = e => { const b = e.target.closest('[data-go]'); if (b) W.go(b.dataset.go); };
  }

  // ---------------- Settings ----------------
  function accountHtml() {
    const s = W.sync;
    if (s.state === 'off') return `<p class="small">Login isn’t turned on yet. Progress is saved on this phone, with automatic backups. Follow “Part 2” in README.md to turn on login, and everything so far moves into the account.</p>`;
    if (s.state === 'broken') return `<p class="small">The login service didn’t load. Keep practicing: progress is saved on this phone and will sync next time.</p>`;
    if (s.state === 'wait') return `<p class="small">Checking login…</p>`;
    if (s.user) return `<p>Logged in as <b>${h(s.user.email || 'you')}</b></p><p class="small muted">${h(s.msg)}</p><div class="row"><button class="btn" data-a="syncnow">Sync now</button><button class="btn" data-a="logout">Log out</button></div>`;
    return `<p class="small">Log in to save progress across devices. Anything done on this phone comes along.</p>
      <form id="login" class="stack"><label class="f"><span>Email</span><input type="email" id="em" required autocomplete="email"></label>
      <label class="f"><span>Password</span><input type="password" id="pw" required minlength="6" autocomplete="current-password"></label>
      <p class="err" id="lerr" role="alert"></p>
      <div class="row"><button class="btn go" type="submit">Log in</button><button class="btn" type="button" data-a="signup">Create account</button></div></form>
      <div class="row"><button class="btn" data-a="google">Log in with Google</button><button class="link" data-a="forgot">Forgot password</button></div>`;
  }
  W.onSyncChange = () => { const e = document.getElementById('account'); if (e) e.innerHTML = accountHtml(); };
  function settingsView(root) {
    const p = W.S.profile;
    const backups = W.listBackups().slice().reverse();
    const sel = (id, opts, val) => `<select id="${id}">${opts.map(([v, l]) => `<option value="${v}" ${String(v) === String(val) ? 'selected' : ''}>${h(l)}</option>`).join('')}</select>`;
    root.innerHTML = `<header class="ph"><button class="iconbtn" data-go="#/home" aria-label="Back">${W.icon('back')}</button><h1>Settings</h1></header>
      <div class="card stack">
        <label class="f"><span>Name</span><input id="s-name" value="${h(p.name)}" maxlength="30"></label>
        <label class="f"><span>Main horn</span>${sel('s-inst', [['BBb', 'B♭ tuba (BB♭)'], ['CC', 'C tuba (CC)'], ['Eb', 'E♭ tuba'], ['F', 'F tuba'], ['sousa', 'Sousaphone (BB♭)'], ['euph', 'Euphonium']], p.instrument)}</label>
        <label class="f"><span>Daily goal</span>${sel('s-goal', [[10, '10 minutes'], [20, '20 minutes'], [30, '30 minutes'], [45, '45 minutes'], [60, '1 hour'], [90, '90 minutes']], p.dailyGoal)}</label>
        <label class="f"><span>Ear Gym sound</span>${sel('s-sound', [['piano', 'Piano'], ['brass', 'Brass'], ['organ', 'Organ'], ['sine', 'Pure tone']], p.sound)}</label>
        <label class="f"><span>Volume</span><input type="range" id="s-vol" min="0.2" max="1" step="0.05" value="${p.volume}"></label>
        <label class="f"><span>Tuner note names</span>${sel('s-tr', [['concert', 'Concert pitch (how tubas read)'], ['Bb', 'B♭ transposed'], ['Eb', 'E♭ transposed'], ['F', 'F transposed']], p.transpose)}</label>
        <label class="f"><span>Tuning reference (A4)</span><input type="number" id="s-a4" min="430" max="450" value="${p.a4}" class="num"></label>
        <label class="toggle"><input type="checkbox" id="s-unlock" ${p.unlockAll ? 'checked' : ''}><span>Unlock all Ear Gym units<small>For players who want to jump straight to the hard stuff.</small></span></label>
      </div>
      <div class="card"><h2>Account</h2><div id="account">${accountHtml()}</div></div>
      <div class="card"><h2>Backups</h2><p class="small muted">A copy is saved automatically once a day and before every app update. Restoring makes a copy of the current progress first, so nothing is lost.</p>
        ${backups.length ? backups.slice(0, 8).map((b, i) => `<div class="entry"><div><b>${new Date(b.t).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}</b><p class="small muted">${h(b.reason)}</p></div><button class="chip" data-restore="${backups.length - 1 - i}">Restore</button></div>`).join('') : '<p class="muted small">The first backup is made tomorrow.</p>'}
        <div class="row"><button class="btn" data-a="export">Download a copy</button><button class="btn" data-a="import">Load a copy</button><input type="file" id="s-file" accept=".json,application/json" hidden></div></div>
      <div class="card"><h2>About</h2><p class="small">The Woodshed v${W.APP_VERSION}. Built for Frank. Every sound is synthesized in the browser, so it works offline once installed.</p>
        <p class="small muted">iPhone: tap Share › Add to Home Screen. Android: tap ⋮ › Install app.</p></div>`;
    const upd = (k, v) => { p[k] = v; p.updated = Date.now(); W.save(); };
    root.querySelector('#s-name').onchange = e => upd('name', e.target.value.trim() || 'Frank');
    root.querySelector('#s-inst').onchange = e => upd('instrument', e.target.value);
    root.querySelector('#s-goal').onchange = e => upd('dailyGoal', +e.target.value);
    root.querySelector('#s-sound').onchange = e => { upd('sound', e.target.value); W.audio.ensure(); W.audio.play([{ m: [48, 52, 55, 60], t: 0, d: 1, k: e.target.value }]); };
    root.querySelector('#s-vol').onchange = e => { upd('volume', +e.target.value); W.audio.setVolume(+e.target.value); };
    root.querySelector('#s-tr').onchange = e => upd('transpose', e.target.value);
    root.querySelector('#s-a4').onchange = e => upd('a4', Math.max(430, Math.min(450, +e.target.value || 440)));
    root.querySelector('#s-unlock').onchange = e => upd('unlockAll', e.target.checked);
    root.querySelector('#s-file').onchange = async e => {
      const f = e.target.files[0]; if (!f) return;
      try { W.importSave(await f.text()); W.toast('Loaded. Combined with what was already here.'); settingsView(root); } catch (err) { alert(err.message); }
    };
    root.onclick = async e => {
      const b = e.target.closest('button,[data-go]'); if (!b) return;
      if (b.dataset.go) return W.go(b.dataset.go);
      if (b.dataset.restore != null) { if (confirm('Restore this backup? Current progress is backed up first.')) { W.restoreBackup(+b.dataset.restore); W.toast('Backup restored'); settingsView(root); } return; }
      const a = b.dataset.a, err = document.getElementById('lerr');
      const creds = () => [document.getElementById('em').value.trim(), document.getElementById('pw').value];
      try {
        if (a === 'export') {
          const blob = new Blob([W.exportSave()], { type: 'application/json' });
          const url = URL.createObjectURL(blob); const l = document.createElement('a');
          l.href = url; l.download = 'woodshed-progress-' + W.dayKey() + '.json'; l.click(); setTimeout(() => URL.revokeObjectURL(url), 2000);
        } else if (a === 'import') root.querySelector('#s-file').click();
        else if (a === 'signup') { const [em, pw] = creds(); await W.sync.signup(em, pw); }
        else if (a === 'google') await W.sync.google();
        else if (a === 'forgot') { const [em] = creds(); if (!em) throw new Error('Type your email first.'); await W.sync.forgot(em); W.toast('Reset email sent'); }
        else if (a === 'logout') await W.sync.logout();
        else if (a === 'syncnow') await W.sync.pull();
      } catch (x) { if (err) err.textContent = x.message; else alert(x.message); }
    };
    const form = root.querySelector('#login');
    if (form) form.onsubmit = async e => { e.preventDefault(); const em = form.querySelector('#em').value.trim(), pw = form.querySelector('#pw').value; try { await W.sync.login(em, pw); } catch (x) { document.getElementById('lerr').textContent = x.message; } };
  }

  // ---------------- Welcome ----------------
  function onboard() {
    const m = document.createElement('div'); m.className = 'modal';
    m.innerHTML = `<div class="mbox welcome"><div class="logo big"><span class="lg1">The</span><span class="lg2">Woodshed</span></div>
      <p>Ear training, tuner, groove and a practice log, all in one place.</p>
      <label class="f"><span>Your name</span><input id="w-name" value="Frank" maxlength="30"></label>
      <label class="f"><span>Main horn</span><select id="w-inst"><option value="BBb">B♭ tuba (BB♭)</option><option value="CC">C tuba (CC)</option><option value="sousa">Sousaphone</option><option value="Eb">E♭ tuba</option><option value="F">F tuba</option><option value="euph">Euphonium</option></select></label>
      <fieldset class="f"><legend>Where should the Ear Gym start?</legend>
        <label class="radio"><input type="radio" name="w-lv" value="top" checked><span><b>From the top</b><small>Lessons unlock in order. Test out of anything that’s too easy.</small></span></label>
        <label class="radio"><input type="radio" name="w-lv" value="all"><span><b>Unlock everything</b><small>Jump straight to ii–V–Is, bass lines and funk rhythms.</small></span></label></fieldset>
      <label class="f"><span>Daily goal</span><select id="w-goal"><option value="10">10 minutes</option><option value="20" selected>20 minutes</option><option value="30">30 minutes</option><option value="45">45 minutes</option><option value="60">1 hour</option></select></label>
      <button class="btn go big" id="w-go">Let’s shed</button></div>`;
    document.body.appendChild(m);
    m.querySelector('#w-go').onclick = () => {
      const p = W.S.profile;
      p.name = m.querySelector('#w-name').value.trim() || 'Frank';
      p.instrument = m.querySelector('#w-inst').value;
      p.unlockAll = m.querySelector('input[name="w-lv"]:checked').value === 'all';
      p.dailyGoal = +m.querySelector('#w-goal').value;
      p.updated = Date.now();
      W.S.onboarded = true;
      W.saveNow();
      W.audio.ensure();
      m.remove();
      render();
    };
  }

  // ---------------- Boot ----------------
  W.boot = function () {
    W.loadSave();
    render();
    if (!W.S.onboarded) onboard();
    W.checkAchievements();
    W.sync.init();
    if ('serviceWorker' in navigator && location.protocol === 'https:') {
      navigator.serviceWorker.register('sw.js').then(reg => {
        reg.addEventListener('updatefound', () => {
          const nw = reg.installing;
          nw && nw.addEventListener('statechange', () => {
            if (nw.state === 'installed' && navigator.serviceWorker.controller) {
              const t = document.createElement('button'); t.className = 'toast show update'; t.textContent = 'Update ready · tap to refresh';
              t.onclick = () => { W.saveNow(); location.reload(); }; document.body.appendChild(t);
            }
          });
        });
      }).catch(() => {});
    }
    // a running practice timer survives reloads: keep the screen awake again
    if (W.S.log.timer && !W.S.log.timer.pausedAt) W.wake(true, 'timer');
    window.addEventListener('pagehide', () => W.saveNow());
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') W.saveNow(); });
  };
})();
