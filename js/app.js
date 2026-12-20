(() => {
const C = CONFIG, $ = s => document.querySelector(s), sleep = ms => new Promise(r => setTimeout(r, ms));
const RM = matchMedia('(prefers-reduced-motion:reduce)').matches, rand = (a, b) => a + Math.random() * (b - a);
let vw, vh, PW, PH, pages = [], seq = [], cam = { x: 0, y: 0, s: 1 }, tgt = { x: 0, y: 0, s: 1 }, run = 0, started = false;
const pen = $('#pen'), world = $('#world');

function makePaper() {
  const root = document.documentElement.style;
  if (C.paperTexture) { root.setProperty('--paper', `url(${C.paperTexture})`); return; }
  const W = 700, H = 960, c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d'); x.fillStyle = '#f2e9d3'; x.fillRect(0, 0, W, H);
  const d = x.getImageData(0, 0, W, H), p = d.data;
  for (let i = 0; i < p.length; i += 4) { const n = (Math.random() - .5) * 16; p[i] += n; p[i + 1] += n; p[i + 2] += n * 1.1; }
  x.putImageData(d, 0, 0);
  for (let i = 0; i < 2400; i++) {
    x.strokeStyle = `rgba(${Math.random() < .5 ? '120,95,60' : '255,252,240'},${rand(.03, .1)})`; x.lineWidth = rand(.3, 1);
    const a = rand(0, W), b = rand(0, H), l = rand(4, 22), t = rand(0, 6.28);
    x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo(a + Math.cos(t) * l / 2 + rand(-3, 3), b + Math.sin(t) * l / 2 + rand(-3, 3), a + Math.cos(t) * l, b + Math.sin(t) * l); x.stroke();
  }
  const g = x.createRadialGradient(W / 2, H / 2, H * .35, W / 2, H / 2, H * .78);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(120,85,40,.22)'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  root.setProperty('--paper', `url(${c.toDataURL('image/jpeg', .85)})`);
}

function size() {
  vw = innerWidth; vh = innerHeight; PW = Math.min(vw * .94, vh * .86 * .72); PH = PW / .72;
  document.documentElement.style.setProperty('--fs', PW * .044 + 'px');
}

function build() {
  const host = $('#pages'); host.innerHTML = ''; pages = []; seq = [];
  const mk = () => {
    const pg = document.createElement('div'); pg.className = 'page';
    Object.assign(pg.style, { width: PW + 'px', height: PH + 'px', left: (vw - PW) / 2 + 'px', top: (vh - PH) / 2 + 'px' });
    pg.innerHTML = '<div class="inner"></div><div class="shade"></div>'; host.appendChild(pg); return pg;
  };
  const m = mk(); m.classList.add('measure'); const mi = m.firstChild;
  LETTER.forEach(o => {
    const p = document.createElement('p'); p.className = o.c || '';
    o.t.split(/\s+/).forEach((w, j, a) => { const s = document.createElement('span'); s.className = 'w'; s.textContent = w; p.append(s); if (j < a.length - 1) p.append(' '); });
    mi.append(p);
  });
  const H = mi.clientHeight, info = [...mi.querySelectorAll('.w')].map(w => ({ w, y: w.offsetTop, h: w.offsetHeight, p: w.parentNode }));
  let top = info[0].y; const groups = [[]];
  info.forEach(o => { if (o.y + o.h - top > H + 1) { groups.push([]); top = o.y; } groups[groups.length - 1].push(o); });
  host.removeChild(m);
  groups.forEach((g, gi) => {
    const pg = mk(); pg.style.zIndex = 100 - gi; pages.push(pg); const inn = pg.firstChild; let lp = null, np;
    g.forEach((o, k) => {
      if (o.p !== lp) { np = document.createElement('p'); np.className = o.p.className; inn.append(np); lp = o.p; }
      const s = o.w.cloneNode(true); np.append(s, ' ');
      seq.push({ el: s, pg: gi, c: o.p.className, pEnd: o.w === o.p.lastElementChild, pgEnd: k === g.length - 1 });
    });
  });
}

function focus(w, pg, extra = 1) {
  const inn = pg.firstChild;
  const cx = (vw - PW) / 2 + inn.offsetLeft + w.offsetLeft + w.offsetWidth / 2, cy = (vh - PH) / 2 + inn.offsetTop + w.offsetTop + w.offsetHeight / 2;
  tgt = { x: cx, y: cy, s: RM ? 1 : Math.min(C.cameraZoom * extra, Math.max(1.25, .7 * vw / w.offsetWidth)) };
}
const wide = () => { tgt = { x: vw / 2, y: vh / 2, s: 1 }; };
let last = performance.now();
function tick(t) {
  const dt = Math.min(.05, (t - last) / 1000); last = t; const k = RM ? 1 : 1 - Math.exp(-dt * C.cameraSmoothing);
  cam.x += (tgt.x - cam.x) * k; cam.y += (tgt.y - cam.y) * k; cam.s += (tgt.s - cam.s) * k;
  world.style.transform = `translate3d(${vw / 2 - cam.x * cam.s}px,${vh / 2 - cam.y * cam.s}px,0) scale(${cam.s})`;
  requestAnimationFrame(tick);
}

function penAt(o, p) {
  const inn = pages[o.pg].firstChild, w = o.el;
  const x = (vw - PW) / 2 + inn.offsetLeft + w.offsetLeft + p * w.offsetWidth, y = (vh - PH) / 2 + inn.offsetTop + w.offsetTop + w.offsetHeight * .74 + Math.sin(p * 14) * 1.2;
  pen.style.transform = `translate(${x - 1}px,${y - 99}px)`;
}

function writeWord(o, id, mult) {
  const w = o.el, n = [...w.textContent].length;
  const dur = Math.max(180, n * C.msPerChar * mult / C.writingSpeed * rand(.8, 1.25)) * (RM ? .4 : 1);
  w.classList.add('wet'); const t0 = performance.now();
  return new Promise(res => {
    (function f(t) {
      if (id !== run) return res();
      const p = Math.min(1, (t - t0) / dur);
      w.style.clipPath = `inset(-40% ${(1 - p) * 100}% -40% -10%)`;
      penAt(o, p); A.penOn(.45 + .55 * Math.abs(Math.sin(p * 9 + n)));
      p < 1 ? requestAnimationFrame(f) : res();
    })(performance.now());
  });
}

async function turn(i) {
  const pg = pages[i], nx = pages[i + 1], d = RM ? 500 : C.pageTurnMs, V = 'perspective(1600px) ';
  A.paper('page', d / 1000);
  pg.querySelector('.inner').animate([{ opacity: 1 }, { opacity: 1, offset: .46 }, { opacity: 0, offset: .5 }, { opacity: 0 }], { duration: d, fill: 'forwards' });
  pg.querySelector('.shade').animate([{ opacity: 0 }, { opacity: .6 }, { opacity: .9 }], { duration: d, fill: 'forwards' });
  nx.querySelector('.shade').animate([{ opacity: .7 }, { opacity: 0 }], { duration: d, fill: 'forwards' });
  const a = pg.animate([
    { transform: V + 'rotateY(0)', offset: 0 },
    { transform: V + 'rotateY(-28deg) rotateZ(-.8deg) skewY(1.2deg)', offset: .35 },
    { transform: V + 'rotateY(-100deg) rotateZ(-2deg) skewY(2deg)', offset: 1 }
  ], { duration: d, easing: 'cubic-bezier(.5,.05,.4,1)', fill: 'forwards' });
  await a.finished; pg.style.display = 'none';
}

async function write(id) {
  for (let i = 0; i < seq.length; i++) {
    const o = seq[i], sig = o.c.includes('sig'), first = i === 0 || seq[i - 1].pEnd;
    if (first && o.c.includes('sg') && !(i && seq[i - 1].c.includes('sg'))) { A.penOff(); wide(); await sleep(1500); if (id !== run) return; }
    pen.style.opacity = 1; focus(o.el, pages[o.pg], sig ? 1.25 : 1);
    await writeWord(o, id, sig ? 2.6 : 1); if (id !== run) return;
    o.el.style.clipPath = 'none'; A.penOff();
    const t = o.el.textContent, lastW = i === seq.length - 1;
    let gap = rand(50, 130); if (/[,;:]$/.test(t)) gap += 260; if (/[।.!?—]$|❤️$/.test(t)) gap += 520;
    if (lastW) { pen.style.opacity = 0; wide(); await sleep(3000); break; }
    if (o.pgEnd) { pen.style.opacity = 0; wide(); await sleep(2000); if (id !== run) return; await turn(o.pg); if (id !== run) return; await sleep(500); }
    else if (o.pEnd) { wide(); await sleep(1500); }
    else await sleep(gap);
    if (id !== run) return;
  }
  if (id === run) ending();
}

async function ending() {
  const fin = $('#final'), ps = fin.querySelectorAll('p'), L = ['Some feelings are too precious to be left unsaid.', 'Happy Birthday & Happy Anniversary, My Love.', 'Forever yours. ❤️'];
  ps.forEach((p, i) => { p.textContent = L[i]; p.classList.remove('in'); }); $('#replay').classList.remove('in');
  fin.classList.add('show'); const id = run;
  for (let i = 0; i < 3; i++) { await sleep(i ? 3200 : 1200); if (id !== run) return; ps[i].classList.add('in'); }
  await sleep(2500); if (id === run) $('#replay').classList.add('in');
}

async function openLetter() {
  if (started) return; started = true; const id = ++run;
  $('#openBtn').classList.add('hide'); await A.init(); A.startMusic();
  const sc = $('#envScene'); sc.classList.add('zoom'); await sleep(800);
  A.paper('open'); $('#env').classList.add('open'); await sleep(1100);
  A.paper('slide'); $('#envLetter').classList.add('out'); await sleep(1900);
  A.paper('unfold'); sc.classList.add('gone'); $('#letterScene').classList.add('show');
  pages[0].animate([{ transform: 'perspective(1200px) rotateX(-70deg) translateY(30px)', opacity: .3 }, { transform: 'perspective(1200px) rotateX(0) translateY(0)', opacity: 1 }], { duration: 1400, easing: 'ease-out' });
  wide(); await sleep(1600); A.paper('settle'); await sleep(900);
  if (id === run) write(id);
}

function replay() {
  run++; A.penOff(); pen.style.opacity = 0; $('#final').classList.remove('show'); $('#replay').classList.remove('in');
  build(); cam = { x: vw / 2, y: vh / 2, s: 1 }; wide(); const id = run;
  setTimeout(() => { if (id === run) { A.paper('settle'); write(id); } }, 1200);
}

async function init() {
  const st = document.createElement('style');
  st.textContent = `@font-face{font-family:"${C.handwritingFont}";src:url("${C.handwritingFontFile}");font-display:block}:root{--hand:"${C.handwritingFont}"}`;
  document.head.append(st); makePaper(); size();
  let ok = true;
  try { await document.fonts.load(`20px "${C.handwritingFont}"`, 'আমি ক্ষ'); await document.fonts.ready; ok = document.fonts.check(`20px "${C.handwritingFont}"`, 'আ'); } catch (e) { ok = false; }
  if (!ok) $('#note').textContent = 'Bengali font not found at ' + C.handwritingFontFile + ' — check the path in js/config.js';
  build(); cam = { x: vw / 2, y: vh / 2, s: 1 }; wide(); requestAnimationFrame(tick);
  $('#envScene').classList.add('in');
  $('#openBtn').onclick = openLetter; $('#replay').onclick = replay;
  $('#sndBtn').onclick = () => $('#panel').classList.toggle('open');
  document.querySelectorAll('#panel input').forEach(r => { r.value = C.volume[r.dataset.k]; r.oninput = () => A.vol(r.dataset.k, +r.value); });
  addEventListener('resize', () => { if (!started) { size(); build(); cam = { x: vw / 2, y: vh / 2, s: 1 }; wide(); } });
}
init();
})();
