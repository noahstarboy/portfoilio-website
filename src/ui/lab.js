/* =====================================================================
   MOTION LAB — six code-driven motion-graphics loops (canvas 2D)
   Each runs live in the browser as a finished-looking placeholder.
   To use a real render later, set `video` on the item in config.js and
   the Lab will mount an <video> instead of a canvas.
   ===================================================================== */

const DPR = () => Math.min(window.devicePixelRatio || 1, 2);

function sizeCanvas(canvas) {
  const r = canvas.getBoundingClientRect();
  const d = DPR();
  canvas.width = Math.max(2, Math.floor(r.width * d));
  canvas.height = Math.max(2, Math.floor(r.height * d));
  const ctx = canvas.getContext('2d');
  ctx.setTransform(d, 0, 0, d, 0, 0);
  return { ctx, w: r.width, h: r.height };
}

/* 1 — Kinetic typography reel */
function kineticType(canvas) {
  const words = ['MOTION', 'DESIGN', 'IN', 'FRAME', 'ZERO'];
  let i = 0, t0 = performance.now();
  return (t) => {
    const { ctx, w, h } = sizeCanvas(canvas);
    ctx.fillStyle = '#050505'; ctx.fillRect(0, 0, w, h);
    const local = ((t - t0) % 1600) / 1600;
    const wd = words[i];
    // slide in, hold, slide out
    const x = w * (0.5 + (local < 0.3 ? (0.3 - local) * 3 : local > 0.7 ? (local - 0.7) * 3 : 0));
    ctx.save();
    ctx.font = `900 ${Math.min(w, h) * 0.22}px Anton, sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = local < 0.5 ? '#f1c40f' : '#e9e9e9';
    ctx.fillText(wd, x, h * 0.5);
    ctx.strokeStyle = '#f44336'; ctx.lineWidth = 2;
    ctx.strokeText(wd, x, h * 0.5 + (local > 0.5 ? 6 : -6));
    ctx.restore();
    if (local > 0.98) { i = (i + 1) % words.length; t0 = t; }
  };
}

/* 2 — Logo reveal with particles */
function logoReveal(canvas) {
  const parts = Array.from({ length: 90 }, () => ({ x: 0, y: 0, tx: 0, ty: 0, a: 0, s: 0 }));
  return (t) => {
    const { ctx, w, h } = sizeCanvas(canvas);
    ctx.fillStyle = '#050505'; ctx.fillRect(0, 0, w, h);
    const cx = w / 2, cy = h / 2;
    const ang = t * 0.001;
    parts.forEach((p, idx) => {
      const ring = 40 + (idx % 6) * 14;
      p.tx = cx + Math.cos(ang + idx) * ring;
      p.ty = cy + Math.sin(ang + idx) * ring;
      p.x += (p.tx - p.x) * 0.08;
      p.y += (p.ty - p.y) * 0.08;
      p.s += ((idx % 3) + 1 - p.s) * 0.06;
      ctx.fillStyle = idx % 3 === 0 ? '#f44336' : '#f1c40f';
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.s, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.save();
    ctx.globalAlpha = 0.6 + 0.4 * Math.sin(t * 0.003);
    ctx.font = `900 ${Math.min(w, h) * 0.16}px Anton, sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#e9e9e9';
    ctx.fillText('AS', cx, cy);
    ctx.restore();
  };
}

/* 3 — Shape morph transitions */
function shapeMorph(canvas) {
  return (t) => {
    const { ctx, w, h } = sizeCanvas(canvas);
    ctx.fillStyle = '#050505'; ctx.fillRect(0, 0, w, h);
    const phase = (Math.sin(t * 0.0012) + 1) / 2; // 0..1 blend
    const cx = w / 2, cy = h / 2, R = Math.min(w, h) * 0.28, N = 5;
    ctx.beginPath();
    for (let i = 0; i <= 60; i++) {
      const a = (i / 60) * Math.PI * 2;
      // pentagon <-> circle blend
      const pent = Math.cos(Math.PI / N) / Math.cos(((a % (Math.PI * 2 / N)) - Math.PI / N));
      const rad = R * (pent * (1 - phase) + 1 * phase);
      const x = cx + Math.cos(a) * rad, y = cy + Math.sin(a) * rad;
      i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    }
    ctx.closePath();
    ctx.strokeStyle = '#f1c40f'; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = 'rgba(244,67,54,.12)'; ctx.fill();
  };
}

/* 4 — Glitch / RGB split transition */
function glitchPack(canvas) {
  return (t) => {
    const { ctx, w, h } = sizeCanvas(canvas);
    ctx.fillStyle = '#050505'; ctx.fillRect(0, 0, w, h);
    const glitch = Math.random() < 0.18;
    const off = glitch ? (Math.random() - 0.5) * 24 : 2;
    ctx.font = `900 ${Math.min(w, h) * 0.2}px Anton, sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#f44336'; ctx.fillText('GLITCH', w / 2 + off, h / 2);
    ctx.fillStyle = '#0ff';    ctx.fillText('GLITCH', w / 2 - off, h / 2);
    ctx.fillStyle = '#f1c40f'; ctx.fillText('GLITCH', w / 2, h / 2);
    for (let y = 0; y < h; y += 4) {
      if (glitch && Math.random() < 0.06) {
        ctx.fillStyle = 'rgba(241,196,15,.25)';
        ctx.fillRect(0, y, w, 2);
      }
    }
  };
}

/* 5 — 3D camera fly-through of text */
function flyThrough(canvas) {
  const words = ['EDIT', 'GRADE', 'MOTION', 'DELIVER'];
  return (t) => {
    const { ctx, w, h } = sizeCanvas(canvas);
    ctx.fillStyle = '#050505'; ctx.fillRect(0, 0, w, h);
    ctx.save();
    ctx.translate(w / 2, h / 2);
    for (let k = 0; k < words.length; k++) {
      const z = ((t * 0.0006 + k * 0.25) % 1);
      const scale = (z * z) * 6 + 0.2;
      const alpha = Math.min(1, z * 1.6) * (1 - z);
      if (alpha <= 0.01) continue;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = `900 ${Math.min(w, h) * 0.2 * scale}px Anton, sans-serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = k % 2 ? '#f44336' : '#f1c40f';
      ctx.fillText(words[k], 0, 0);
      ctx.restore();
    }
    ctx.restore();
  };
}

/* 6 — Audio-reactive visualizer (synthetic spectrum) */
function audioViz(canvas) {
  return (t) => {
    const { ctx, w, h } = sizeCanvas(canvas);
    ctx.fillStyle = '#050505'; ctx.fillRect(0, 0, w, h);
    const bars = 48;
    for (let i = 0; i < bars; i++) {
      const amp = (Math.sin(t * 0.003 + i * 0.5) * 0.5 + 0.5) * Math.pow(Math.sin((i / bars) * Math.PI), 0.6);
      const bh = amp * h * 0.8 + 4;
      const x = (i / bars) * w + 2;
      const bw = w / bars - 4;
      const grd = ctx.createLinearGradient(0, h, 0, h - bh);
      grd.addColorStop(0, '#f1c40f'); grd.addColorStop(1, '#f44336');
      ctx.fillStyle = grd;
      ctx.fillRect(x, h - bh, bw, bh);
    }
  };
}

const LOOPS = { typography: kineticType, logo: logoReveal, morph: shapeMorph, glitch: glitchPack, flythrough: flyThrough, audio: audioViz };

/* ------------------------------------------------------------------ */
export class MotionLab {
  constructor(root, items, { reduced = false } = {}) {
    this.root = root;
    this.items = items;
    this.reduced = reduced;
    this.running = [];
    this.visible = false;
    this._render();
  }

  _render() {
    this.root.innerHTML = '';
    this.items.forEach((it) => {
      const card = document.createElement('article');
      card.className = 'lab-card';
      card.setAttribute('role', 'listitem');
      card.dataset.cursor = 'play';

      if (it.video) {
        const v = document.createElement('video');
        v.src = it.video; v.muted = true; v.loop = true; v.playsInline = true; v.preload = 'none';
        card.appendChild(v);
        card.dataset.video = it.video;
        this.running.push({ el: v, video: true });
      } else {
        const c = document.createElement('canvas');
        card.appendChild(c);
        const meta = document.createElement('div');
        meta.className = 'lab-card__meta';
        meta.innerHTML = `<b>${it.title}</b><span>LIVE · ${it.fps}fps</span>`;
        card.appendChild(meta);
        this.running.push({ el: c, fn: LOOPS[it.type], start: performance.now() });
      }
      this.root.appendChild(card);
    });
  }

  /** only animate loops when the section is on screen (perf) */
  setActive(on) {
    this.visible = on && !this.reduced;
    if (on && !this.reduced) {
      this.running.forEach((r) => { if (r.video) r.el.play?.().catch(() => {}); });
    } else {
      this.running.forEach((r) => { if (r.video) r.el.pause?.(); });
    }
  }

  frame(t) {
    if (!this.visible) return;
    this.running.forEach((r) => {
      if (r.fn) r.fn(r.el)(t - r.start);
    });
  }

  dispose() {
    this.running = [];
    this.root.innerHTML = '';
  }
}
export default MotionLab;
