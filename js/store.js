/* The Woodshed — saved progress.
   RULES FOR EVERY FUTURE UPDATE (so progress is never wiped):
   1. Never rename or remove the storage keys below, or any field inside the save.
   2. New features add new fields to blank(); fill() copies only MISSING fields into old saves.
   3. Never rename achievement ids, lesson ids or item ids. Add new ones instead.
   4. A copy of the save is kept before every app-version change and once a day (Settings > Backups). */
window.W = window.W || {};
(function () {
  const KEY = 'woodshed.save.v1';
  const BACKUPS = 'woodshed.backups.v1';
  const APP_VERSION = '1.1.0';
  W.APP_VERSION = APP_VERSION;

  function dayKey(d) {
    d = d || new Date();
    const p = n => String(n).padStart(2, '0');
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
  }
  W.dayKey = dayKey;

  function blank() {
    return {
      schema: 1,
      appVersion: APP_VERSION,
      created: Date.now(),
      updated: Date.now(),
      onboarded: false,
      profile: {
        name: 'Frank', instrument: 'BBb', a4: 440, dailyGoal: 20,
        unlockAll: false, sound: 'piano', volume: 0.8, transpose: 'concert', updated: 0
      },
      xp: 0,
      streak: { count: 0, best: 0, last: '', freezes: 1, frozen: {} },
      days: {},            // 'YYYY-MM-DD' -> { xp, sec (auto-tracked seconds), lessons, logMin }
      achievements: {},    // id -> time earned
      ear: {
        items: {},         // item id -> { box, due, seen, right, t }
        lessons: {},       // lesson id -> { done, best, plays, t }
        tested: {},        // unit id -> time tested out
        answered: 0, correct: 0, lessonsDone: 0, perfects: 0, taps: 0, tapPerfect: 0
      },
      tuner: { sec: 0, droneSec: 0, notes: {}, bestHold: 0, sessions: 0 },
      groove: { sec: 0, used: {}, last: { id: 'second', bpm: 96, swing: null, vol: 0.8, click: false }, gapBars: 0 },
      log: { entries: [], deleted: {}, timer: null },
      visual: { sec: 0, sessions: 0, mode: 'bloom', palette: 'rainbow', sens: 1.2 }, // added in 1.1.0
      counters: {}
    };
  }
  W.blankSave = blank;

  // Copy missing fields only. Never deletes, never overwrites.
  function fill(target, model) {
    for (const k in model) {
      if (!(k in target) || target[k] === undefined) {
        target[k] = JSON.parse(JSON.stringify(model[k]));
      } else if (model[k] && typeof model[k] === 'object' && !Array.isArray(model[k]) &&
                 target[k] && typeof target[k] === 'object' && !Array.isArray(target[k]) &&
                 Object.keys(model[k]).length) {
        fill(target[k], model[k]);
      }
    }
    return target;
  }

  function readBackups() {
    try { return JSON.parse(localStorage.getItem(BACKUPS) || '[]'); } catch (e) { return []; }
  }
  function writeBackups(list) {
    while (list.length > 12) list.shift();
    try { localStorage.setItem(BACKUPS, JSON.stringify(list)); }
    catch (e) { // storage full: drop oldest and retry
      while (list.length > 2) { list.shift(); try { localStorage.setItem(BACKUPS, JSON.stringify(list)); return; } catch (e2) {} }
    }
  }
  function backup(reason) {
    const raw = localStorage.getItem(KEY);
    if (!raw) return;
    const list = readBackups();
    list.push({ t: Date.now(), reason: reason, version: (S && S.appVersion) || '', data: raw });
    writeBackups(list);
  }
  W.makeBackup = backup;
  W.listBackups = readBackups;

  let S = null;
  function load() {
    let raw = null, data = null;
    try { raw = localStorage.getItem(KEY); } catch (e) {}
    if (raw) {
      try { data = JSON.parse(raw); } catch (e) { data = null; }
      if (!data) { // damaged: fall back to newest backup that parses
        const list = readBackups();
        for (let i = list.length - 1; i >= 0 && !data; i--) { try { data = JSON.parse(list[i].data); } catch (e) {} }
        // keep the damaged text too, just in case
        try { localStorage.setItem(KEY + '.damaged.' + Date.now(), raw); } catch (e) {}
      }
    }
    S = data || blank();
    if (data && data.appVersion !== APP_VERSION) {
      backup('Before update to ' + APP_VERSION);
    }
    fill(S, blank());
    S.appVersion = APP_VERSION;
    // daily backup
    const list = readBackups();
    const today = dayKey();
    if (raw && !list.some(b => b.reason === 'Daily' && dayKey(new Date(b.t)) === today)) backup('Daily');
    W.S = S;
    persist();
    return S;
  }

  let timer = null;
  function persist() {
    S.updated = Date.now();
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { console.warn('save failed', e); }
    if (W.sync && W.sync.queue) W.sync.queue();
  }
  W.save = function () { clearTimeout(timer); timer = setTimeout(persist, 250); };
  W.saveNow = function () { clearTimeout(timer); persist(); };
  W.loadSave = load;

  W.restoreBackup = function (i) {
    const list = readBackups();
    const b = list[i];
    if (!b) return false;
    const data = JSON.parse(b.data);
    backup('Before restoring a backup');
    S = fill(data, blank());
    S.appVersion = APP_VERSION;
    W.S = S;
    persist();
    return true;
  };

  W.exportSave = function () { return JSON.stringify(S, null, 1); };
  W.importSave = function (text) {
    const data = JSON.parse(text);
    if (!data || typeof data !== 'object' || !('xp' in data)) throw new Error('That file isn’t a Woodshed save.');
    backup('Before importing a file');
    S = fill(merge(S, data), blank());
    W.S = S;
    persist();
  };

  // ---------- Merge two saves (used by sync and import). Never loses progress. ----------
  function mergeObj(a, b) { // generic: numbers -> max, objects -> recurse, else prefer a unless missing
    if (a === undefined) return b;
    if (b === undefined) return a;
    if (typeof a === 'number' && typeof b === 'number') return Math.max(a, b);
    if (typeof a === 'boolean' || typeof b === 'boolean') return !!(a || b);
    if (a === null) return b;
    if (b === null) return a;
    if (Array.isArray(a) || Array.isArray(b)) return a;
    if (a && b && typeof a === 'object' && typeof b === 'object') {
      const out = {};
      for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) out[k] = mergeObj(a[k], b[k]);
      return out;
    }
    if (typeof a === 'string' && typeof b === 'string') return a >= b ? a : b;
    return a;
  }
  function merge(local, remote) {
    if (!remote) return local;
    const out = mergeObj(JSON.parse(JSON.stringify(local)), remote);
    // newest settings win
    out.profile = (remote.profile && (remote.profile.updated || 0) > (local.profile.updated || 0)) ? Object.assign({}, local.profile, remote.profile) : Object.assign({}, remote.profile || {}, local.profile);
    out.groove.last = (remote.updated || 0) > (local.updated || 0) && remote.groove ? remote.groove.last : local.groove.last;
    // spaced-repetition items: keep the one practiced most recently
    out.ear.items = {};
    const ia = local.ear.items || {}, ib = (remote.ear && remote.ear.items) || {};
    for (const k of new Set([...Object.keys(ia), ...Object.keys(ib)])) {
      const x = ia[k], y = ib[k];
      out.ear.items[k] = !x ? y : !y ? x : ((y.t || 0) > (x.t || 0) ? y : x);
    }
    // tuner note tendencies: keep the record with more samples
    out.tuner.notes = {};
    const na = local.tuner.notes || {}, nb = (remote.tuner && remote.tuner.notes) || {};
    for (const k of new Set([...Object.keys(na), ...Object.keys(nb)])) {
      const x = na[k], y = nb[k];
      out.tuner.notes[k] = !x ? y : !y ? x : ((y.n || 0) > (x.n || 0) ? y : x);
    }
    // achievements: earliest time
    out.achievements = Object.assign({}, remote.achievements || {}, local.achievements);
    for (const k in remote.achievements || {}) out.achievements[k] = Math.min(out.achievements[k], remote.achievements[k]);
    // practice log: union by id, minus deleted
    const del = Object.assign({}, (remote.log && remote.log.deleted) || {}, local.log.deleted || {});
    const byId = {};
    for (const e of [...((remote.log && remote.log.entries) || []), ...(local.log.entries || [])]) byId[e.id] = e;
    out.log.entries = Object.values(byId).filter(e => !del[e.id]).sort((p, q) => p.start - q.start);
    out.log.deleted = del;
    out.log.timer = local.log.timer || (remote.log && remote.log.timer) || null;
    // streak: whichever was extended most recently
    const sa = local.streak, sb = remote.streak || {};
    out.streak = (sb.last || '') > (sa.last || '') ? Object.assign({}, sb) : Object.assign({}, sa);
    out.streak.best = Math.max(sa.best || 0, sb.best || 0);
    out.streak.frozen = Object.assign({}, sb.frozen || {}, sa.frozen || {});
    out.onboarded = !!(local.onboarded || remote.onboarded);
    return out;
  }
  W.mergeSaves = merge;
  W.replaceSave = function (data) { S = fill(data, blank()); S.appVersion = APP_VERSION; W.S = S; persist(); };
})();
