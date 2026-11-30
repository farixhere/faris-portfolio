/* The crowd: a few hundred dots that gather into a different shape for each
   [data-shape] stage on the page. Dots are simulated in the active stage's own
   coordinates, so they scroll with it and only fly when the stage changes. */

const TAU = Math.PI * 2;

/* Shapes are drawn in a 100 x 100 box, then sampled into dot positions.
   Red pixels become accent dots. */
const MAIN = '#000', ACCENT = '#f00';
const dot = (g, x, y, r, c = MAIN) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
const bar = (g, x, y, w, h, c = MAIN) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, Math.min(w, h) / 3); g.fill(); };
const ring = (g, x, y, r, w, c = MAIN, a = 0, b = TAU) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(x, y, r, a, b); g.stroke(); };
const line = (g, pts, w, c = MAIN) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); };

const SHAPES = {
  /* a stage, its lights and an audience */
  festora(g){
    ring(g, 50, 52, 40, 7, MAIN, Math.PI, TAU);
    bar(g, 10, 54, 80, 7);
    [[32, 33], [50, 27], [68, 33]].forEach(([x, y]) => dot(g, x, y, 5, ACCENT));
    for (let r = 0; r < 3; r++) for (let i = 0; i < 8 - r % 2; i++) dot(g, 13 + i * 10.5 + (r % 2) * 5, 70 + r * 11, 3.6);
  },
  /* one cat, two people looking after it */
  mewwo(g){
    g.fillStyle = MAIN; g.beginPath();
    g.moveTo(24, 44); g.lineTo(26, 12); g.lineTo(42, 27); g.quadraticCurveTo(50, 25, 58, 27); g.lineTo(74, 12); g.lineTo(76, 44);
    g.bezierCurveTo(84, 68, 68, 76, 50, 76); g.bezierCurveTo(32, 76, 16, 68, 24, 44); g.fill();
    g.globalCompositeOperation = 'destination-out'; [39, 61].forEach(x => { g.beginPath(); g.ellipse(x, 48, 6.5, 4.5, 0, 0, TAU); g.fill(); });
    line(g, [[44, 66], [50, 62], [56, 66]], 3.5); g.globalCompositeOperation = 'source-over';
    dot(g, 50, 58, 3.5, ACCENT);
    [[[24, 58], [5, 54]], [[25, 65], [7, 69]], [[76, 58], [95, 54]], [[75, 65], [93, 69]]].forEach(w => line(g, w, 2.8));
    dot(g, 14, 88, 8, ACCENT); dot(g, 86, 88, 8, ACCENT);
  },
  /* a sound and its returns */
  echo(g){
    dot(g, 50, 50, 8, ACCENT);
    [[20, 6], [33, 4.5], [46, 3]].forEach(([r, w], i) => ring(g, 50, 50, r, w, MAIN, .35 + i * .5, TAU - .25 + i * .5));
  },
  /* an open book with a light above it */
  lumen(g){
    line(g, [[8, 48], [30, 42], [50, 54], [70, 42], [92, 48], [92, 82], [70, 76], [50, 88], [30, 76], [8, 82], [8, 48]], 5);
    line(g, [[50, 54], [50, 88]], 4);
    dot(g, 50, 24, 8, ACCENT);
    [[50, 3, 50, 9], [30, 10, 35, 15], [70, 10, 65, 15], [24, 27, 31, 26], [76, 27, 69, 26]].forEach(([a, b, c, d]) => line(g, [[a, b], [c, d]], 3.5, ACCENT));
  },
  /* many voices, one checked answer */
  proofcheck(g){
    ring(g, 50, 50, 41, 6);
    line(g, [[30, 52], [44, 66], [72, 36]], 11, ACCENT);
  }
};

/* Any project added later gets its initial. */
const initial = letter => g => {
  g.fillStyle = MAIN; g.font = '700 92px Display, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(letter, 50, 54);
};

/* Text shapes fill the stage's own aspect ratio. */
function drawWord(g, w, h, word){
  g.font = `700 100px Display, sans-serif`;
  const m = g.measureText(word);
  const gw = m.actualBoundingBoxLeft + m.actualBoundingBoxRight, gh = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
  const s = Math.min(w / gw, h / gh) * .96;
  g.translate((w - gw * s) / 2, (h - gh * s) / 2); g.scale(s, s);
  g.fillStyle = MAIN; g.fillText(word, m.actualBoundingBoxLeft, m.actualBoundingBoxAscent);
  /* the full stop is one accent dot */
  if (word.endsWith('.')){ g.fillStyle = ACCENT; g.fillText('.', g.measureText(word.slice(0, -1)).width, m.actualBoundingBoxAscent); }
}

/* Deterministic shuffle, so a shape looks the same every visit. */
function shuffle(a){
  let s = 7;
  for (let i = a.length - 1; i > 0; i--){ s = (s * 16807) % 2147483647; const j = s % (i + 1); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

function sample(stage, count){
  const w = Math.max(1, Math.round(stage.clientWidth)), h = Math.max(1, Math.round(stage.clientHeight));
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true });
  const name = stage.dataset.shape;
  if (name.startsWith('word:')) drawWord(g, w, h, name.slice(5));
  else {
    const s = Math.min(w, h) / 100;
    g.translate((w - 100 * s) / 2, (h - 100 * s) / 2); g.scale(s, s);
    (SHAPES[name] || initial(name.charAt(0).toUpperCase()))(g);
  }
  const px = g.getImageData(0, 0, w, h).data;
  let filled = 0;
  for (let i = 3; i < px.length; i += 4) if (px[i] > 128) filled++;
  const step = Math.max(2.5, Math.sqrt(filled / count));
  const pts = [];
  for (let y = step / 2, row = 0; y < h; y += step * .92, row++){
    for (let x = step / 2 + (row % 2) * step / 2; x < w; x += step){
      const i = ((y | 0) * w + (x | 0)) * 4;
      if (px[i + 3] > 128) pts.push({ x, y, accent: px[i] > 128 });
    }
  }
  return { w, h, pts: shuffle(pts), r: Math.min(5.2, step * .4) };
}

export function createCrowd(canvas){
  const g = canvas.getContext('2d');
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const COUNT = matchMedia('(max-width: 800px)').matches ? 620 : 1300;
  const dots = Array.from({ length: COUNT }, () => ({ x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0, a: false, on: false, k: .012 + Math.random() * .02, p: Math.random() * TAU }));
  const cache = new Map();
  let stages = [], active = null, shape = null, raf = 0, vw = 0, vh = 0, color = ['#fff', '#fc0'], seeded = false;
  const pointer = { x: -1e4, y: -1e4, force: 0 };

  function size(){
    const d = Math.min(1.5, devicePixelRatio || 1);   /* fewer pixels per frame, same look */
    vw = innerWidth; vh = innerHeight;
    canvas.width = vw * d; canvas.height = vh * d; g.setTransform(d, 0, 0, d, 0, 0);
  }

  /* the stage showing the most of itself wins */
  function pick(){
    let best = null, score = 0;
    for (const s of stages){
      const r = s.getBoundingClientRect();
      const vis = Math.max(0, Math.min(r.bottom, vh) - Math.max(r.top, 0)) / Math.max(1, r.height);
      const v = vis + (s === active ? .12 : 0);
      if (vis > .15 && v > score){ best = s; score = v; }
    }
    return best;
  }

  function gather(stage){
    const from = active?.getBoundingClientRect(), to = stage.getBoundingClientRect();
    active = stage;
    shape = cache.get(stage) || cache.set(stage, sample(stage, COUNT)).get(stage);
    dots.forEach((d, i) => {
      if (!seeded){ d.x = Math.random() * to.width; d.y = Math.random() * vh - to.top; }
      else if (from){ d.x += from.left - to.left; d.y += from.top - to.top; }
      const t = shape.pts[i % Math.max(1, shape.pts.length)];
      d.on = i < shape.pts.length;
      /* spare dots wander the edge of the stage */
      if (d.on){ d.tx = t.x; d.ty = t.y; d.a = t.accent; }
      else { d.tx = Math.random() * shape.w; d.ty = Math.random() * shape.h; d.a = false; }
      if (still.matches){ d.x = d.tx; d.y = d.ty; d.vx = d.vy = 0; }
    });
    seeded = true;
  }

  function frame(time){
    raf = 0;
    const next = pick();
    if (next && next !== active) gather(next);
    g.clearRect(0, 0, vw, vh);
    if (!active || !next) return;                       /* nothing on screen: sleep */
    const r = active.getBoundingClientRect(), calm = still.matches;
    const mx = pointer.x - r.left, my = pointer.y - r.top, reach = pointer.force > .05 ? 70 + pointer.force * 90 : 70;
    for (const d of dots){
      if (!calm){
        const wob = d.on ? .7 : 6;
        d.vx += (d.tx + Math.sin(time / 900 + d.p) * wob - d.x) * d.k;
        d.vy += (d.ty + Math.cos(time / 1100 + d.p) * wob - d.y) * d.k;
        const dx = d.x - mx, dy = d.y - my, q = dx * dx + dy * dy;
        if (q < reach * reach){
          const dist = Math.sqrt(q) || 1, push = (1 - dist / reach) * (2.6 + pointer.force * 9);
          d.vx += dx / dist * push; d.vy += dy / dist * push;
        }
        d.vx *= .82; d.vy *= .82; d.x += d.vx; d.y += d.vy;
      }
    }
    for (const accent of [false, true]){
      for (const on of [true, false]){
        g.fillStyle = color[accent ? 1 : 0]; g.globalAlpha = on ? 1 : .18;
        g.beginPath();
        const rad = on ? shape.r : 1.6;
        for (const d of dots){
          if (d.a !== accent || d.on !== on) continue;
          const x = d.x + r.left, y = d.y + r.top;
          if (y < -10 || y > vh + 10) continue;
          g.moveTo(x + rad, y); g.arc(x, y, rad, 0, TAU);
        }
        g.fill();
      }
    }
    g.globalAlpha = 1;
    pointer.force *= .9;
    if (!calm && !document.hidden) raf = requestAnimationFrame(frame);
  }

  const wake = () => { raf ||= requestAnimationFrame(frame); };
  const point = e => { pointer.x = e.clientX; pointer.y = e.clientY; wake(); };
  const away = () => { pointer.x = pointer.y = -1e4; };

  size();
  addEventListener('scroll', wake, { passive: true });
  addEventListener('pointermove', point, { passive: true });
  addEventListener('pointerdown', e => { point(e); pointer.force = 1; }, { passive: true });
  addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') setTimeout(away, 250); }, { passive: true });
  addEventListener('pointercancel', away, { passive: true });
  document.documentElement.addEventListener('pointerleave', away);
  document.addEventListener('visibilitychange', wake);
  still.addEventListener('change', () => { if (active) gather(active); wake(); });
  let timer = 0;
  const reshape = () => { clearTimeout(timer); timer = setTimeout(() => { size(); cache.clear(); if (active?.isConnected) gather(active); wake(); }, 120); };
  addEventListener('resize', reshape);
  const watch = 'ResizeObserver' in window ? new ResizeObserver(() => { cache.clear(); wake(); }) : null;
  watch?.observe(document.body);

  return {
    /* call after the stages on the page change */
    setStages(list){
      const key = active?.dataset.shape;
      stages = list; cache.clear();
      if (active && !active.isConnected){
        const same = stages.find(s => s.dataset.shape === key);
        if (same){ active = same; gather(same); } else active = null;
      }
      wake();
    },
    setColors(main, accent){ color = [main, accent]; wake(); }
  };
}
