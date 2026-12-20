const A = (() => {
  let ctx, ch = {}, mus, rev, noise, penG, penBp, bufs = {}, timer, nextT = 0, bar = 0, ready = false;
  const C = CONFIG, R = (a, b) => a + Math.random() * (b - a), N = m => 440 * 2 ** ((m - 69) / 12);
  const BAR = 4 * 60 / 62;
  const PROG = [[48,[60,64,67]],[47,[62,67,71]],[45,[60,64,69]],[40,[59,64,67]],[41,[60,65,69]],[40,[60,64,67]],[38,[62,65,69]],[43,[62,67,71]]];
  const PENTA = [72,74,76,79,81,84]; let mi = 2;

  async function load(u) {
    if (!u) return null;
    try { const r = await fetch(u); if (!r.ok) throw 0; return await ctx.decodeAudioData(await r.arrayBuffer()); }
    catch (e) { console.warn('Audio file unavailable, using synthesized sound:', u); return null; }
  }
  function loop(b, out) { const s = ctx.createBufferSource(); s.buffer = b; s.loop = true; s.connect(out); s.start(); return s; }

  async function init() {
    if (ctx) { ctx.resume(); return; }
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
    const m = ctx.createGain(); m.connect(ctx.destination);
    for (const k of ['music', 'pen', 'paper', 'ambient']) { const g = ctx.createGain(); g.gain.value = C.volume[k]; g.connect(m); ch[k] = g; }
    noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const L = ctx.sampleRate * 2.8, ib = ctx.createBuffer(2, L, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const e = ib.getChannelData(c); for (let i = 0; i < L; i++) e[i] = (Math.random() * 2 - 1) * (1 - i / L) ** 3; }
    mus = ctx.createGain(); mus.gain.value = 0; mus.connect(ch.music);
    rev = ctx.createConvolver(); rev.buffer = ib; const rg = ctx.createGain(); rg.gain.value = .55; rev.connect(rg); rg.connect(mus);
    // pen
    const pb = await load(C.penSound);
    penG = ctx.createGain(); penG.gain.value = 0; penG.connect(ch.pen);
    penBp = ctx.createBiquadFilter(); penBp.type = 'bandpass'; penBp.frequency.value = 3000; penBp.Q.value = 1.1;
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 900;
    penBp.connect(hp); hp.connect(penG);
    pb ? loop(pb, penG) : loop(noise, penBp);
    // room tone
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 240;
    const ag = ctx.createGain(); ag.gain.value = 0; ag.gain.setTargetAtTime(.35, ctx.currentTime, 2.5);
    loop(noise, lp); lp.connect(ag); ag.connect(ch.ambient);
    bufs.page = await load(C.pageTurnSound); bufs.music = await load(C.music);
    ready = true;
  }

  function burst(t, dur, f0, f1, v, q = 1.5) {
    const s = ctx.createBufferSource(); s.buffer = noise; s.loop = true;
    const b = ctx.createBiquadFilter(); b.type = 'bandpass'; b.Q.value = q;
    b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const g = ctx.createGain(); g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(v, t + dur * .3); g.gain.exponentialRampToValueAtTime(.001, t + dur);
    s.connect(b); b.connect(g); g.connect(ch.paper); s.start(t, R(0, 1.5)); s.stop(t + dur + .05);
  }
  function paper(kind, d = 2.2) {
    if (!ready) return; const t = ctx.currentTime;
    if (kind === 'open') { for (let i = 0; i < 7; i++) burst(t + i * R(.05, .14), R(.04, .1), R(2500, 5500), R(1500, 3000), R(.25, .6), 3); burst(t, .9, 1200, 3000, .25); }
    else if (kind === 'slide') burst(t, 1.5, 900, 2600, .35, 1);
    else if (kind === 'unfold') { for (let i = 0; i < 10; i++) burst(t + i * R(.06, .14), R(.05, .12), R(2000, 5000), R(1200, 2500), R(.12, .3), 3); burst(t, 1.2, 700, 2400, .22, 1); }
    else if (kind === 'page') {
      if (bufs.page) { const s = ctx.createBufferSource(); s.buffer = bufs.page; s.connect(ch.paper); s.start(); }
      else { burst(t, d * .8, 500, 4200, .7, .8); burst(t + d * .45, d * .35, 3200, 800, .3, 1); }
    } else if (kind === 'settle') {
      const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(52, t + .2);
      g.gain.setValueAtTime(.5, t); g.gain.exponentialRampToValueAtTime(.001, t + .25); o.connect(g); g.connect(ch.paper); o.start(t); o.stop(t + .3);
      burst(t, .12, 300, 200, .3);
    }
  }
  const penOn = l => { if (!ready) return; const t = ctx.currentTime; penG.gain.setTargetAtTime(l * .55, t, .025); penBp.frequency.setTargetAtTime(R(2200, 4800), t, .04); };
  const penOff = () => { if (ready) penG.gain.setTargetAtTime(0, ctx.currentTime, .05); };

  function piano(m, t, v, dur) {
    const o = ctx.createOscillator(), o2 = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter(), g2 = ctx.createGain();
    o.type = 'triangle'; o2.type = 'sine'; o.frequency.value = N(m); o2.frequency.value = N(m) * 2.002; g2.gain.value = .3;
    f.type = 'lowpass'; f.frequency.setValueAtTime(3400, t); f.frequency.exponentialRampToValueAtTime(450, t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.0008, t + dur);
    o.connect(f); o2.connect(g2); g2.connect(f); f.connect(g); g.connect(mus); g.connect(rev);
    o.start(t); o2.start(t); o.stop(t + dur + .1); o2.stop(t + dur + .1);
  }
  function pad(notes, t) {
    const lp = ctx.createBiquadFilter(), g = ctx.createGain(); lp.type = 'lowpass'; lp.frequency.value = 800;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.035, t + 1.6); g.gain.linearRampToValueAtTime(0, t + BAR + 1.2);
    lp.connect(g); g.connect(mus); g.connect(rev);
    notes.forEach(n => [-6, 6].forEach(dt => { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = N(n); o.detune.value = dt; o.connect(lp); o.start(t); o.stop(t + BAR + 1.4); }));
  }
  function playBar(t) {
    const [r, tri] = PROG[bar % 8], st = BAR / 8;
    piano(r, t, .24, 3.8); piano(r + 12, t + .02, .08, 3);
    const ar = [tri[0], tri[1], tri[2], tri[0] + 12, tri[2], tri[1], tri[2], tri[1]];
    ar.forEach((n, k) => piano(n, t + k * st + R(0, .012), k % 2 ? .07 : .1, 2.2));
    [0, 2, 4, 6].forEach(k => { if (Math.random() < .6) { mi = Math.max(0, Math.min(PENTA.length - 1, mi + Math.round(R(-2, 2)))); piano(PENTA[mi], t + k * st, .13, 3); } });
    pad([r + 12, ...tri], t); bar++;
  }
  function sched() { while (nextT < ctx.currentTime + 1.5) { playBar(nextT); nextT += BAR; } }
  function startMusic() {
    if (!ready || timer || bufs.musicSrc) return;
    mus.gain.cancelScheduledValues(ctx.currentTime); mus.gain.setTargetAtTime(1, ctx.currentTime, 2.2);
    if (bufs.music) { bufs.musicSrc = loop(bufs.music, mus); return; }
    nextT = ctx.currentTime + .2; sched(); timer = setInterval(sched, 500);
  }
  function fadeMusic(to) { if (ready) mus.gain.setTargetAtTime(to, ctx.currentTime, 1.2); }
  function vol(k, v) { if (ch[k]) ch[k].gain.setTargetAtTime(v, ctx.currentTime, .05); C.volume[k] = v; }
  return { init, startMusic, fadeMusic, penOn, penOff, paper, vol };
})();
