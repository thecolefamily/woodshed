/* Music theory data for the Ear Gym. */
window.W = window.W || {};
(function () {
  const T = W.theory = {};
  T.NOTE_SHARP = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
  T.NOTE_FLAT = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'];
  T.name = (midi, flats) => (flats === false ? T.NOTE_SHARP : T.NOTE_FLAT)[((midi % 12) + 12) % 12];
  T.nameOct = (midi, flats) => T.name(midi, flats) + (Math.floor(midi / 12) - 1);

  T.INTERVALS = {
    m2: { s: 1, name: 'Minor 2nd', short: 'm2' }, M2: { s: 2, name: 'Major 2nd', short: 'M2' },
    m3: { s: 3, name: 'Minor 3rd', short: 'm3' }, M3: { s: 4, name: 'Major 3rd', short: 'M3' },
    P4: { s: 5, name: 'Perfect 4th', short: 'P4' }, TT: { s: 6, name: 'Tritone', short: 'TT' },
    P5: { s: 7, name: 'Perfect 5th', short: 'P5' }, m6: { s: 8, name: 'Minor 6th', short: 'm6' },
    M6: { s: 9, name: 'Major 6th', short: 'M6' }, m7: { s: 10, name: 'Minor 7th', short: 'm7' },
    M7: { s: 11, name: 'Major 7th', short: 'M7' }, P8: { s: 12, name: 'Octave', short: 'P8' },
    m9: { s: 13, name: 'Minor 9th', short: 'm9' }, M9: { s: 14, name: 'Major 9th', short: 'M9' },
    m10: { s: 15, name: 'Minor 10th', short: 'm10' }, M10: { s: 16, name: 'Major 10th', short: 'M10' },
    P11: { s: 17, name: 'Perfect 11th', short: 'P11' }, P12: { s: 19, name: 'Perfect 12th', short: 'P12' },
    M13: { s: 21, name: 'Major 13th', short: 'M13' }
  };

  T.CHORDS = {
    maj: { iv: [0, 4, 7], name: 'Major', short: 'Maj' },
    min: { iv: [0, 3, 7], name: 'Minor', short: 'min' },
    dim: { iv: [0, 3, 6], name: 'Diminished', short: 'dim' },
    aug: { iv: [0, 4, 8], name: 'Augmented', short: 'aug' },
    sus4: { iv: [0, 5, 7], name: 'Sus 4', short: 'sus4' },
    maj7: { iv: [0, 4, 7, 11], name: 'Major 7', short: 'Maj7' },
    dom7: { iv: [0, 4, 7, 10], name: 'Dominant 7', short: '7' },
    min7: { iv: [0, 3, 7, 10], name: 'Minor 7', short: 'm7' },
    hdim: { iv: [0, 3, 6, 10], name: 'Half-diminished', short: 'm7♭5' },
    dim7: { iv: [0, 3, 6, 9], name: 'Diminished 7', short: '°7' },
    mmaj7: { iv: [0, 3, 7, 11], name: 'Minor-major 7', short: 'm(Maj7)' },
    six: { iv: [0, 4, 7, 9], name: 'Major 6', short: '6' },
    min6: { iv: [0, 3, 7, 9], name: 'Minor 6', short: 'm6' },
    dom9: { iv: [0, 4, 7, 10, 14], name: 'Dominant 9', short: '9' },
    dom13: { iv: [0, 4, 10, 14, 21], name: 'Dominant 13', short: '13' },
    dom7b9: { iv: [0, 4, 7, 10, 13], name: '7 flat 9', short: '7♭9' },
    dom7s9: { iv: [0, 4, 7, 10, 15], name: '7 sharp 9', short: '7♯9' },
    sixnine: { iv: [0, 4, 9, 14], name: '6/9', short: '6/9' },
    dom7sus: { iv: [0, 5, 7, 10], name: '7 sus 4', short: '7sus4' }
  };

  // Roman numeral -> chord built on scale degree (semitones from tonic) and quality.
  const RN = {
    'I': [0, 'maj'], 'ii': [2, 'min'], 'iii': [4, 'min'], 'IV': [5, 'maj'], 'V': [7, 'maj'], 'vi': [9, 'min'], 'vii°': [11, 'dim'],
    'Imaj7': [0, 'maj7'], 'ii7': [2, 'min7'], 'iii7': [4, 'min7'], 'IVmaj7': [5, 'maj7'], 'V7': [7, 'dom7'], 'vi7': [9, 'min7'],
    'I7': [0, 'dom7'], 'IV7': [5, 'dom7'], 'iv': [5, 'min'], 'iv6': [5, 'min6'], '♭VII': [10, 'maj'], '♭VI': [8, 'maj'], '♭III': [3, 'maj'],
    'i': [0, 'min'], 'i7': [0, 'min7'], 'iiø7': [2, 'hdim'], 'ii°': [2, 'dim'], 'VI7': [9, 'dom7'], 'II7': [2, 'dom7'], 'III7': [4, 'dom7'],
    '♯iv°7': [6, 'dim7'], 'vi°7': [9, 'dim7'], '♭II7': [1, 'dom7'], 'V7♭9': [7, 'dom7b9'], 'im6': [0, 'min6'], 'I6': [0, 'six']
  };
  T.RN = RN;

  T.PROGS = {
    'I-IV-V-I': { rn: ['I', 'IV', 'V', 'I'], name: 'I – IV – V – I' },
    'I-V-vi-IV': { rn: ['I', 'V', 'vi', 'IV'], name: 'I – V – vi – IV' },
    'I-vi-IV-V': { rn: ['I', 'vi', 'IV', 'V'], name: 'I – vi – IV – V' },
    'I-IV-I-V': { rn: ['I', 'IV', 'I', 'V'], name: 'I – IV – I – V' },
    'ii-V-I': { rn: ['ii7', 'V7', 'Imaj7', 'Imaj7'], name: 'ii7 – V7 – Imaj7' },
    'I-vi-ii-V': { rn: ['Imaj7', 'vi7', 'ii7', 'V7'], name: 'I – vi – ii – V' },
    'iii-vi-ii-V': { rn: ['iii7', 'vi7', 'ii7', 'V7'], name: 'iii – vi – ii – V' },
    'I-VI7-ii-V': { rn: ['Imaj7', 'VI7', 'ii7', 'V7'], name: 'I – VI7 – ii – V' },
    'blues': { rn: ['I7', 'I7', 'I7', 'I7', 'IV7', 'IV7', 'I7', 'I7', 'V7', 'IV7', 'I7', 'V7'], name: '12-bar blues', fast: true },
    'quick-blues': { rn: ['I7', 'IV7', 'I7', 'I7', 'IV7', 'IV7', 'I7', 'I7', 'V7', 'IV7', 'I7', 'V7'], name: 'Quick-change blues', fast: true },
    'minor-ii-V-i': { rn: ['iiø7', 'V7♭9', 'im6', 'im6'], name: 'iiø7 – V7♭9 – i', minor: true },
    'i-iv-V-i': { rn: ['i', 'iv', 'V7', 'i'], name: 'i – iv – V7 – i', minor: true },
    'i-bVI-bVII-i': { rn: ['i', '♭VI', '♭VII', 'i'], name: 'i – ♭VI – ♭VII – i', minor: true },
    'I-bVII-IV-I': { rn: ['I', '♭VII', 'IV', 'I'], name: 'I – ♭VII – IV – I' },
    'saints': { rn: ['I', 'I', 'I', 'V7', 'I', 'I7', 'IV', 'iv6', 'I', 'V7', 'I', 'I'], name: '“Saints” changes (I–I7–IV–iv)', fast: true },
    'I-I7-IV-iv': { rn: ['I', 'I7', 'IV', 'iv6'], name: 'I – I7 – IV – iv' },
    'rhythm-A': { rn: ['I6', 'vi7', 'ii7', 'V7', 'iii7', 'VI7', 'ii7', 'V7'], name: '“Rhythm” changes, A section', fast: true },
    'I-IV7': { rn: ['I7', 'I7', 'IV7', 'IV7'], name: 'Two-chord vamp: I7 – IV7' },
    'tritone-sub': { rn: ['ii7', '♭II7', 'Imaj7', 'Imaj7'], name: 'ii – ♭II7 – I (tritone sub)' },
    'I-#iv-ii-V': { rn: ['Imaj7', '♯iv°7', 'ii7', 'V7'], name: 'I – ♯iv°7 – ii – V' }
  };

  // Scale degrees for bass-note exercises (semitones above tonic).
  T.DEGREES = {
    '1': 0, '2': 2, '3': 4, '4': 5, '5': 7, '6': 9, '7': 11,
    '♭2': 1, '♭3': 3, '♯4': 6, '♭6': 8, '♭7': 10
  };

  T.rand = a => a[Math.floor(Math.random() * a.length)];
  T.randInt = (lo, hi) => lo + Math.floor(Math.random() * (hi - lo + 1));
  T.shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  // Voice a chord: root midi + intervals, optional inversion; keeps it in a comfortable range.
  T.voice = function (root, iv, inversion) {
    let notes = iv.map(i => root + i);
    for (let k = 0; k < (inversion || 0) && k < notes.length - 1; k++) { notes.push(notes.shift() + 12); }
    while (Math.max(...notes) > 79) notes = notes.map(n => n - 12);
    return notes;
  };

  // Voice-led progression with bass. key: tonic midi pitch (around 48-55)
  T.progEvents = function (key, rnList, beat, opts) {
    opts = opts || {};
    const ev = [];
    let prev = null;
    rnList.forEach((rn, i) => {
      const [deg, q] = RN[rn];
      const iv = T.CHORDS[q].iv;
      const rootPc = (key + deg) % 12;
      // upper structure: choose voicing (root position or inversions) closest to previous, around 60-72
      const pcs = iv.map(x => (rootPc + x) % 12);
      const upper = pcs.length > 4 ? pcs.slice(1) : pcs; // bass covers the root on 9ths/13ths
      let best = null, bestD = 1e9;
      for (let base = 56; base <= 66; base++) {
        // build ascending voicing starting at the lowest pc >= base
        const notes = [];
        let cur = base;
        const order = rotations(upper);
        for (const ord of order) {
          notes.length = 0; cur = base;
          for (const p of ord) { let n = cur; while ((n % 12 + 12) % 12 !== p) n++; notes.push(n); cur = n + 1; }
          if (notes[notes.length - 1] - notes[0] > 14) continue;
          const d = prev ? notes.reduce((s, n, j) => s + Math.abs(n - (prev[j] || prev[prev.length - 1])), 0) : Math.abs(notes[0] - 60);
          if (d < bestD) { bestD = d; best = notes.slice(); }
        }
      }
      prev = best;
      let bass = 36 + ((rootPc - 36 % 12 + 12) % 12); // C2..B2
      if (bass > 45) bass -= 12;
      const t = i * beat;
      ev.push({ m: bass, t, d: beat * 0.95, k: 'bass', v: 0.75 });
      ev.push({ m: best, t, d: beat * 0.92, k: opts.kind || 'piano', v: 0.42 });
    });
    return ev;
  };
  function rotations(a) { const out = []; for (let i = 0; i < a.length; i++) out.push(a.slice(i).concat(a.slice(0, i))); return out; }

  // Establish a key: I–IV–V–I cadence (major) or i–iv–V–i (minor)
  T.cadence = function (key, minor, beat) {
    return T.progEvents(key, minor ? ['i', 'iv', 'V7', 'i'] : ['I', 'IV', 'V7', 'I'], beat || 0.5);
  };
})();
