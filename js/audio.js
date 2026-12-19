/* Sound engine: synthesized piano/brass/organ tones and drum kit. No audio files needed. */
window.W = window.W || {};
(function () {
  const A = W.audio = {};
  let ctx = null, master = null, comp = null, noiseBuf = null;

  A.ctx = () => ctx;
  A.ensure = function () {
    if (!ctx) {
      const C = window.AudioContext || window.webkitAudioContext;
      ctx = new C({ latencyHint: 'interactive' });
      comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -14; comp.ratio.value = 4; comp.attack.value = 0.004; comp.release.value = 0.2;
      master = ctx.createGain();
      master.gain.value = (W.S && W.S.profile.volume) || 0.8;
      master.connect(comp); comp.connect(ctx.destination);
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 1.5, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      // iPhone: play even when the ring/silent switch is on silent
      try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
      if (!navigator.audioSession) unlockIOS();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  };
  function unlockIOS() {
    try {
      const a = document.createElement('audio');
      a.setAttribute('playsinline', '');
      a.loop = true;
      // tiny silent wav
      a.src = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';
      a.play().catch(() => {});
    } catch (e) {}
  }
  A.setVolume = v => { if (master) master.gain.value = v; };
  A.now = () => (ctx ? ctx.currentTime : 0);
  A.out = () => master;

  A.freq = function (midi) {
    const a4 = (W.S && W.S.profile.a4) || 440;
    return a4 * Math.pow(2, (midi - 69) / 12);
  };

  // ---------------- Tones ----------------
  // kind: 'piano' | 'brass' | 'organ' | 'sine' | 'bass'
  A.tone = function (midi, t, dur, kind, vel) {
    A.ensure();
    kind = kind || (W.S && W.S.profile.sound) || 'piano';
    vel = vel == null ? 0.6 : vel;
    const f = A.freq(midi);
    const out = ctx.createGain();
    out.connect(master);
    const nodes = [];
    const end = t + dur;
    if (kind === 'piano') {
      // bright attack, decaying partials
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass';
      lp.frequency.setValueAtTime(Math.min(9000, f * 9), t);
      lp.frequency.exponentialRampToValueAtTime(Math.max(300, f * 2.5), t + Math.min(1.6, dur + 0.4));
      lp.connect(out);
      [[1, 'triangle', 0.7, 0], [2, 'sine', 0.25, 3], [3, 'sine', 0.1, -4], [1, 'sawtooth', 0.08, 6]].forEach(([m, type, g, det]) => {
        const o = ctx.createOscillator(); o.type = type; o.frequency.value = f * m; o.detune.value = det;
        const gg = ctx.createGain(); gg.gain.value = g; o.connect(gg); gg.connect(lp); nodes.push(o);
      });
      const pk = vel * 0.5 * loudFix(f);
      out.gain.setValueAtTime(0, t);
      out.gain.linearRampToValueAtTime(pk, t + 0.006);
      out.gain.exponentialRampToValueAtTime(pk * 0.35, t + 0.5);
      out.gain.setTargetAtTime(pk * 0.2, t + 0.5, 1.2);
      out.gain.setTargetAtTime(0.0001, end, 0.12);
    } else if (kind === 'brass' || kind === 'bass') {
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = kind === 'bass' ? 2 : 4;
      const base = kind === 'bass' ? f * 3 : f * 2;
      lp.frequency.setValueAtTime(base, t);
      lp.frequency.linearRampToValueAtTime(base * (kind === 'bass' ? 2.2 : 3.5), t + 0.06);
      lp.frequency.setTargetAtTime(base * (kind === 'bass' ? 1.6 : 2.4), t + 0.08, 0.15);
      lp.connect(out);
      const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f;
      const o2 = ctx.createOscillator(); o2.type = 'square'; o2.frequency.value = f; o2.detune.value = -5;
      const g2 = ctx.createGain(); g2.gain.value = 0.3;
      const vib = ctx.createOscillator(); vib.frequency.value = 5; const vg = ctx.createGain(); vg.gain.value = kind === 'bass' ? 0 : 3;
      vib.connect(vg); vg.connect(o.detune);
      o.connect(lp); o2.connect(g2); g2.connect(lp);
      nodes.push(o, o2, vib);
      const pk = vel * 0.45 * loudFix(f);
      out.gain.setValueAtTime(0, t);
      out.gain.linearRampToValueAtTime(pk, t + (kind === 'bass' ? 0.015 : 0.04));
      out.gain.setTargetAtTime(pk * 0.75, t + 0.06, 0.1);
      out.gain.setTargetAtTime(0.0001, end, kind === 'bass' ? 0.05 : 0.07);
    } else if (kind === 'organ') {
      [[1, 0.5], [2, 0.3], [4, 0.12], [0.5, 0.25]].forEach(([m, g]) => {
        const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f * m;
        const gg = ctx.createGain(); gg.gain.value = g; o.connect(gg); gg.connect(out); nodes.push(o);
      });
      const pk = vel * 0.4;
      out.gain.setValueAtTime(0, t);
      out.gain.linearRampToValueAtTime(pk, t + 0.03);
      out.gain.setTargetAtTime(0.0001, end, 0.05);
    } else { // sine
      const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f; o.connect(out); nodes.push(o);
      const pk = vel * 0.6;
      out.gain.setValueAtTime(0, t);
      out.gain.linearRampToValueAtTime(pk, t + 0.02);
      out.gain.setTargetAtTime(0.0001, end, 0.05);
    }
    nodes.forEach(o => { o.start(t); o.stop(end + 0.8); });
    setTimeout(() => { try { out.disconnect(); } catch (e) {} }, (end - ctx.currentTime + 1.2) * 1000);
  };
  function loudFix(f) { // low notes sound quieter on phone speakers; boost a little
    return f < 110 ? 1.5 : f < 220 ? 1.2 : 1;
  }

  // Play a list of events: { m: midi or [midis], t: beat offset in seconds, d: duration, k: kind, v: vel }
  A.play = function (events, delay) {
    A.ensure();
    const t0 = ctx.currentTime + (delay == null ? 0.08 : delay);
    let last = 0;
    for (const e of events) {
      const ms = Array.isArray(e.m) ? e.m : [e.m];
      ms.forEach(m => A.tone(m, t0 + e.t, e.d, e.k, e.v));
      last = Math.max(last, e.t + e.d);
    }
    return last + 0.08;
  };
  A.stopAll = function () {
    if (!ctx) return;
    // quick fade by replacing master
    const old = master;
    master = ctx.createGain();
    master.gain.value = (W.S && W.S.profile.volume) || 0.8;
    master.connect(comp);
    old.gain.setTargetAtTime(0, ctx.currentTime, 0.02);
    setTimeout(() => { try { old.disconnect(); } catch (e) {} }, 300);
  };

  // ---------------- Drums ----------------
  function noise(t, dur, filterType, freq, q, gain, decay, dest) {
    const s = ctx.createBufferSource(); s.buffer = noiseBuf;
    const f = ctx.createBiquadFilter(); f.type = filterType; f.frequency.value = freq; f.Q.value = q || 1;
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
    s.connect(f); f.connect(g); g.connect(dest || master);
    s.start(t, Math.random() * 0.5); s.stop(t + decay + 0.05);
  }
  function osc(t, type, f0, f1, dur, gain, dest) {
    const o = ctx.createOscillator(); o.type = type;
    o.frequency.setValueAtTime(f0, t);
    if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur * 0.8);
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(dest || master);
    o.start(t); o.stop(t + dur + 0.05);
  }
  A.drum = function (name, t, vel, dest) {
    A.ensure();
    const v = vel == null ? 1 : vel;
    switch (name) {
      case 'kick': osc(t, 'sine', 140, 45, 0.35, 0.9 * v, dest); osc(t, 'triangle', 300, 60, 0.04, 0.3 * v, dest); break;
      case 'bass': // marching bass drum: deeper and longer
        osc(t, 'sine', 95, 38, 0.6, 1.0 * v, dest); noise(t, 0.06, 'lowpass', 600, 1, 0.3 * v, 0.06, dest); break;
      case 'snare': noise(t, 0.2, 'highpass', 1500, 0.7, 0.5 * v, 0.18, dest); osc(t, 'triangle', 220, 160, 0.09, 0.35 * v, dest); break;
      case 'ghost': noise(t, 0.08, 'highpass', 2000, 0.7, 0.13 * v, 0.07, dest); break;
      case 'hat': noise(t, 0.05, 'highpass', 7500, 0.8, 0.22 * v, 0.045, dest); break;
      case 'ohat': noise(t, 0.3, 'highpass', 7000, 0.8, 0.2 * v, 0.28, dest); break;
      case 'ride':
        noise(t, 0.5, 'bandpass', 6500, 1.2, 0.16 * v, 0.45, dest);
        osc(t, 'square', 1250, 0, 0.25, 0.025 * v, dest); osc(t, 'square', 1873, 0, 0.2, 0.018 * v, dest); break;
      case 'cym': noise(t, 0.7, 'highpass', 4500, 0.5, 0.24 * v, 0.6, dest); break; // cymbal on the bass drum
      case 'rim': osc(t, 'square', 1700, 900, 0.03, 0.22 * v, dest); noise(t, 0.02, 'bandpass', 3000, 3, 0.2 * v, 0.02, dest); break;
      case 'tamb': noise(t, 0.12, 'bandpass', 9000, 2, 0.22 * v, 0.1, dest); break;
      case 'cowbell': osc(t, 'square', 560, 0, 0.18, 0.08 * v, dest); osc(t, 'square', 845, 0, 0.18, 0.06 * v, dest); break;
      case 'clap': for (let i = 0; i < 3; i++) noise(t + i * 0.01, 0.1, 'bandpass', 1400, 1.5, 0.3 * v, 0.09, dest); break;
      case 'click': osc(t, 'square', 1800, 0, 0.03, 0.2 * v, dest); break;
      case 'clickhi': osc(t, 'square', 2600, 0, 0.035, 0.26 * v, dest); break;
      case 'block': osc(t, 'sine', 1100, 900, 0.06, 0.6 * v, dest); osc(t, 'square', 2200, 0, 0.015, 0.08 * v, dest); break;
    }
  };

  // ---------------- Drone ----------------
  let drone = null;
  A.droneOn = function (midi, opts) {
    A.ensure();
    A.droneOff(true);
    opts = opts || {};
    const g = ctx.createGain(); g.gain.value = 0; g.connect(master);
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = opts.kind === 'brass' ? 900 : 2500; lp.connect(g);
    const parts = [0];
    if (opts.fifth) parts.push(7);
    if (opts.octave) parts.push(12);
    const oscs = [];
    parts.forEach(iv => {
      const f = A.freq(midi + iv);
      const spec = opts.kind === 'sine' ? [['sine', 1, 0.6]] :
        opts.kind === 'brass' ? [['sawtooth', 1, 0.35], ['square', 1, 0.12]] :
        opts.kind === 'cello' ? [['sawtooth', 1, 0.3], ['triangle', 2, 0.15]] :
        [['sine', 1, 0.45], ['sine', 2, 0.25], ['sine', 3, 0.1], ['sine', 4, 0.06]]; // organ
      spec.forEach(([type, m, gain]) => {
        const o = ctx.createOscillator(); o.type = type; o.frequency.value = f * m; o.detune.value = (Math.random() - 0.5) * 3;
        const gg = ctx.createGain(); gg.gain.value = gain / parts.length * (iv ? 0.8 : 1);
        o.connect(gg); gg.connect(lp); o.start(); oscs.push(o);
      });
    });
    const target = (opts.vol == null ? 0.6 : opts.vol) * (A.freq(midi) < 110 ? 1.4 : 1);
    g.gain.setTargetAtTime(target, ctx.currentTime, 0.15);
    drone = { g, oscs, midi };
  };
  A.droneVol = function (v) { if (drone) drone.g.gain.setTargetAtTime(v * (A.freq(drone.midi) < 110 ? 1.4 : 1), ctx.currentTime, 0.05); };
  A.droneOff = function (fast) {
    if (!drone) return;
    const d = drone; drone = null;
    d.g.gain.setTargetAtTime(0, ctx.currentTime, fast ? 0.02 : 0.2);
    setTimeout(() => { d.oscs.forEach(o => { try { o.stop(); } catch (e) {} }); try { d.g.disconnect(); } catch (e) {} }, fast ? 150 : 1200);
  };
  A.droneIsOn = () => !!drone;
})();
