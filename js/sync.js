/* Optional login + cloud sync with Google's free Firebase plan.
   Off until firebase-config.txt holds your Firebase web config (README, Part 2).
   Sync only ever MERGES: nothing on this phone or in the cloud is overwritten by an emptier copy. */
window.W = window.W || {};
(function () {
  const SDK = 'https://www.gstatic.com/firebasejs/10.12.2/';
  const sync = W.sync = { state: 'off', user: null, msg: '', queue: function () {} };
  let db = null, auth = null, pushTimer = null, pulling = false;

  function loadScript(src) {
    return new Promise((res, rej) => {
      const s = document.createElement('script');
      s.src = src; s.onload = res; s.onerror = () => rej(new Error('load ' + src));
      document.head.appendChild(s);
    });
  }
  function parseConfig(txt) {
    const c = {};
    for (const k of ['apiKey', 'authDomain', 'projectId', 'storageBucket', 'messagingSenderId', 'appId']) {
      const m = txt.match(new RegExp('["\']?' + k + '["\']?\\s*[:=]\\s*["\']([^"\']+)["\']'));
      if (m) c[k] = m[1];
    }
    return c.apiKey && c.projectId ? c : null;
  }
  function changed() { if (W.onSyncChange) W.onSyncChange(); }

  sync.init = async function () {
    let txt = '';
    try { const r = await fetch('firebase-config.txt', { cache: 'no-cache' }); if (r.ok) txt = await r.text(); } catch (e) {}
    const cfg = parseConfig(txt || '');
    if (!cfg) { sync.state = 'off'; changed(); return; }
    sync.state = 'wait'; changed();
    try {
      await loadScript(SDK + 'firebase-app-compat.js');
      await loadScript(SDK + 'firebase-auth-compat.js');
      await loadScript(SDK + 'firebase-firestore-compat.js');
      firebase.initializeApp(cfg);
      auth = firebase.auth();
      db = firebase.firestore();
    } catch (e) { sync.state = 'broken'; changed(); return; }
    auth.onAuthStateChanged(async u => {
      sync.user = u;
      sync.state = u ? 'in' : 'out';
      changed();
      if (u) await sync.pull();
    });
  };

  function doc() { return db.collection('woodshed').doc(sync.user.uid); }

  sync.pull = async function () {
    if (!sync.user || pulling) return;
    pulling = true;
    try {
      const snap = await doc().get();
      if (snap.exists && snap.data().save) {
        const remote = JSON.parse(snap.data().save);
        W.makeBackup('Before syncing');
        W.replaceSave(W.mergeSaves(W.S, remote));
      }
      await sync.push();
      sync.msg = 'Synced ' + new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
      if (W.refresh) W.refresh();
    } catch (e) { sync.msg = 'Couldn’t sync just now. Progress is safe on this phone.'; }
    pulling = false;
    changed();
  };
  sync.push = async function () {
    if (!sync.user) return;
    await doc().set({ save: JSON.stringify(W.S), updated: Date.now(), version: W.APP_VERSION });
  };
  sync.queue = function () {
    if (!sync.user) return;
    clearTimeout(pushTimer);
    pushTimer = setTimeout(async () => {
      try { await sync.push(); sync.msg = 'Synced ' + new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }); }
      catch (e) { sync.msg = 'Waiting for a connection to sync.'; }
      changed();
    }, 4000);
  };
  function nice(e) {
    const c = (e && e.code) || '';
    if (c.includes('wrong-password') || c.includes('invalid-credential')) return 'That email and password don’t match.';
    if (c.includes('user-not-found')) return 'No account with that email yet. Tap Create account.';
    if (c.includes('email-already')) return 'That email already has an account. Tap Log in.';
    if (c.includes('weak-password')) return 'Use at least 6 characters.';
    if (c.includes('network')) return 'No connection right now.';
    return (e && e.message) || 'Something went wrong.';
  }
  sync.login = (em, pw) => auth.signInWithEmailAndPassword(em, pw).catch(e => { throw new Error(nice(e)); });
  sync.signup = (em, pw) => auth.createUserWithEmailAndPassword(em, pw).catch(e => { throw new Error(nice(e)); });
  sync.google = () => auth.signInWithPopup(new firebase.auth.GoogleAuthProvider()).catch(e => { throw new Error(nice(e)); });
  sync.forgot = em => auth.sendPasswordResetEmail(em).catch(e => { throw new Error(nice(e)); });
  sync.logout = () => auth.signOut();
})();
