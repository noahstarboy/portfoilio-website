/* =====================================================================
   MAIN — FRAME ZERO orchestration
   Loader → 3D Stage → GSAP ScrollTrigger scenes → HUD → Lab → Form
   NOTE: styles are linked in index.html (not imported here) so the site
   also runs straight from the branch without a Vite build (GitHub Pages).
   ===================================================================== */
import * as THREE from 'three';
import Stage from './three/Stage.js';
import { Reel } from './three/reel.js';
import MotionLab from './ui/lab.js';
import Cursor from './ui/cursor.js';
import Audio from './ui/audio.js';
import fireConfetti from './ui/confetti.js';
import {
  $, $$, timecode, scramble, runLoader, startRotator, magnetize,
} from './ui/hud.js';
import { SITE, COLORS, LAB_ITEMS } from './config.js';

import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger);

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const isMobile = matchMedia('(max-width: 820px)').matches || matchMedia('(hover:none)').matches;

let state = {
  quality: isMobile ? 'low' : 'high',
};

/* ---------------------------------------------------------------- boot */
async function boot() {
  // mount works data first (fallback list is always rendered)
  const works = await loadWorks();
  renderFallback(works);

  const stage = new Stage($('#gl'), { quality: state.quality, reduced });
  stage.sceneIndex = 0;
  stage.start();

  const reel = new Reel(stage, works, {
    reduced,
    onOpen: (work, video) => openCinema(work, video),
  });
  stage.reel = reel;

  const lab = new MotionLab($('#labGrid'), LAB_ITEMS, { reduced });
  new Cursor({ reduced });
  const audio = new Audio();

  wireToggles(stage, audio);
  wireMagneticAndScramble();
  wireCounters();
  wireFilters(reel, works);

  setupScroll(stage, reel);
  setupHUD(stage);
  setupCinema();

  // lab frame loop (only when visible)
  const labTrigger = ScrollTrigger.create({
    trigger: '#scene-lab', start: 'top bottom', end: 'bottom top',
    onToggle: (self) => lab.setActive(self.isActive),
  });
  const labLoop = () => { requestAnimationFrame(labLoop); lab.frame(performance.now()); };
  labLoop();

  // raycast for reel hover + PLAY cursor
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  window.addEventListener('pointermove', (e) => {
    pointer.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
  }, { passive: true });

  const hoverLoop = () => {
    requestAnimationFrame(hoverLoop);
    if (stage.sceneIndex !== 3) { if (reel.lastHover) { reel.lastHover.userData.hover = 0; reel.lastHover = null; } return; }
    const hit = reel.hitTest(raycaster, pointer);
    if (hit) { reel.lastHover = hit; document.body.dataset.cursorOnVideo = '1'; }
    else { if (reel.lastHover) reel.lastHover.userData.hover = 0; reel.lastHover = null; document.body.dataset.cursorOnVideo = '0'; }
  };
  hoverLoop();

  // click a reel plane -> open cinema
  window.addEventListener('click', (e) => {
    if (stage.sceneIndex !== 3) return;
    pointer.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
    const hit = reel.hitTest(raycaster, pointer);
    if (hit) reel.open(hit);
  });
}

/* -------------------------------------------------------------- works */
async function loadWorks() {
  // Try the built location first, then the repo's public/ path (static Pages),
  // then fall back to an inline list so the site never shows an empty gallery.
  const candidates = ['./works.json', './public/works.json'];
  for (const url of candidates) {
    try {
      const res = await fetch(url, { cache: 'no-cache' });
      if (!res.ok) continue;
      const data = await res.json();
      if (data && Array.isArray(data.works) && data.works.length) return data.works;
    } catch { /* try next */ }
  }
  console.warn('[FRAME ZERO] works.json not found — using inline fallback');
  return [
    { id: 'w1', title: 'Neon Nights', category: 'REELS', year: '2025', src: './video1.mp4', poster: './your-image.png' },
    { id: 'w2', title: 'Kinetic Brand Reel', category: 'MOTION GRAPHICS', year: '2025', src: './video2.mp4', poster: './your-image.png' },
    { id: 'w3', title: 'Poster System 01', category: 'GRAPHICS', year: '2024', src: './video3.mp4', poster: './your-image.png' },
    { id: 'w4', title: 'Landing Page Tease', category: 'WEB', year: '2025', src: './video4.mp4', poster: './your-image.png' },
    { id: 'w5', title: 'RGB Split Pack', category: 'MOTION GRAPHICS', year: '2025', src: './video5.mp4', poster: './your-image.png' },
  ];
}

/** accessible fallback list of works (hidden visually, real for SEO/screen-reader) */
function renderFallback(works) {
  const ul = $('#worksFallback');
  ul.innerHTML = works.map(
    (w) => `<li>${w.title} — ${w.category}${w.year ? ' — ' + w.year : ''}</li>`
  ).join('');
}

/* -------------------------------------------------------------- scroll */
function setupScroll(stage, reel) {
  const lenis = new Lenis({ smoothWheel: !reduced, lerp: reduced ? 1 : 0.09 });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((time) => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);
  window.__lenis = lenis;

  // scene index + progress for the 3D stage
  const scenes = $$('.scene');
  ScrollTrigger.create({
    trigger: '#film', start: 'top top', end: 'bottom bottom',
    onUpdate: (self) => {
      stage.setProgress(self.progress, stage.sceneIndex ?? 0, scenes.length);
      $('#tlFill').style.width = (self.progress * 100) + '%';
      $('#tlHead').style.left = (self.progress * 100) + '%';
      $('#tlPercent').textContent = String(Math.round(self.progress * 100)).padStart(3, '0') + '%';
    },
  });

  // per-scene: current scene name + pinned stage index
  scenes.forEach((sec, i) => {
    ScrollTrigger.create({
      trigger: sec, start: 'top center', end: 'bottom center',
      onEnter: () => setScene(i, sec), onEnterBack: () => setScene(i, sec),
    });
  });

  // word-by-word reveals
  $$('[data-words]').forEach((el) => {
    const words = el.textContent.trim().split(/\s+/);
    el.innerHTML = words.map((w) => `<span class="word">${w}</span>`).join(' ');
    gsap.to(el.querySelectorAll('.word'), {
      opacity: 1, y: 0, duration: 0.5, stagger: 0.03, ease: 'power2.out',
      scrollTrigger: { trigger: el, start: 'top 80%', end: 'top 35%', scrub: true },
    });
  });

  // title / hero entrance
  gsap.from('.hero__word', {
    yPercent: 60, opacity: 0, duration: 1.1, stagger: 0.12, ease: 'power4.out',
    scrollTrigger: { trigger: '#scene-hero', start: 'top 90%' },
  });

  // playhead sweep across the services timeline
  gsap.to('.playhead', {
    left: '100%', ease: 'none',
    scrollTrigger: { trigger: '#scene-services', start: 'top bottom', end: 'bottom top', scrub: true },
  });
  gsap.from('.clip', {
    xPercent: 60, opacity: 0, duration: 0.8, stagger: 0.08, ease: 'power3.out',
    scrollTrigger: { trigger: '#scene-services', start: 'top 70%' },
  });

  // works heading
  gsap.from('#scene-works .reveal-title, #scene-lab .reveal-title', {
    yPercent: 40, opacity: 0, duration: 0.9, ease: 'power3.out',
    scrollTrigger: { trigger: '#scene-works', start: 'top 75%' },
  });

  // hook the reel into the render loop
  gsap.ticker.add(() => {
    const t = performance.now() / 1000;
    reel.update(0.016, t);
  });
}

function setScene(i, sec) {
  window.__stageScene = i;
  const stage = window.__stage; // set below
  if (stage) stage.sceneIndex = i;
  const name = sec.dataset.scene || '';
  $('#tlScene').textContent = name;
  // nav active state
  $$('.hud__nav a').forEach((a) => a.setAttribute('aria-current', a.getAttribute('href') === '#' + sec.id ? 'true' : 'false'));
}

/* ---------------------------------------------------------------- HUD */
function setupHUD(stage) {
  window.__stage = stage;

  // live timecode (top-right REC) ticks with real time
  const t0 = performance.now();
  const tc = () => {
    const s = (performance.now() - t0) / 1000;
    $('#hudTc').textContent = timecode(s, 24);
    requestAnimationFrame(tc);
  };
  tc();
}

/* ---------------------------------------------------------- toggles */
function wireToggles(stage, audio) {
  const q = $('#qualityToggle');
  const qLabel = $('[data-quality-label]', q);
  qLabel.textContent = state.quality.toUpperCase();
  q.addEventListener('click', () => {
    state.quality = state.quality === 'high' ? 'low' : 'high';
    stage.setQuality(state.quality);
    qLabel.textContent = state.quality.toUpperCase();
    q.setAttribute('aria-pressed', state.quality === 'low' ? 'true' : 'false');
    audio.click(660);
  });

  const s = $('#soundToggle');
  const sLabel = $('[data-sound-label]', s);
  s.addEventListener('click', () => {
    audio.setEnabled(!audio.enabled);
    sLabel.textContent = audio.enabled ? 'ON' : 'OFF';
    s.setAttribute('aria-pressed', audio.enabled ? 'true' : 'false');
    audio.click(990);
  });

  // click sound on interactive elements (only when audio enabled)
  document.addEventListener('pointerdown', (e) => {
    if (audio.enabled && e.target.closest('a, button, .clip')) audio.click(880);
  }, { passive: true });
}

function wireMagneticAndScramble() {
  $$('[data-magnetic]').forEach(magnetize);
  $$('[data-scramble]').forEach(scramble);
}

function wireCounters() {
  $$('[data-count]').forEach((el) => {
    const end = Number(el.dataset.count) || 0;
    const obj = { v: 0 };
    gsap.to(obj, {
      v: end, duration: 1.8, ease: 'power2.out',
      onUpdate: () => { el.textContent = Math.round(obj.v).toLocaleString() + '+'; },
      scrollTrigger: { trigger: el, start: 'top 88%' },
    });
  });
}

function wireFilters(reel, works) {
  $$('.chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      $$('.chip').forEach((c) => { c.classList.remove('is-active'); c.setAttribute('aria-selected', 'false'); });
      chip.classList.add('is-active');
      chip.setAttribute('aria-selected', 'true');
      reel.setFilter(chip.dataset.filter);
      // jump the strip to the first matching item
      const idx = works.findIndex((w) => chip.dataset.filter === 'ALL' || w.category === chip.dataset.filter);
      if (idx >= 0) reel.target = idx;
    });
  });
}

/* -------------------------------------------------------------- cinema */
function setupCinema() {
  const cinema = $('#cinema');
  const video = $('#cinemaVideo');
  const seek = $('#cSeek');
  const cTime = $('#cTime');
  const title = $('#cinemaTitle');

  const fmt = (s) => {
    if (!isFinite(s)) s = 0;
    return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  };

  $('#cPlay').addEventListener('click', () => video.paused ? video.play() : video.pause());
  $('#cMute').addEventListener('click', () => { video.muted = !video.muted; });
  seek.addEventListener('input', () => { video.currentTime = (seek.value / 1000) * video.duration; });
  video.addEventListener('timeupdate', () => {
    if (video.duration) seek.value = (video.currentTime / video.duration) * 1000;
    cTime.textContent = `${fmt(video.currentTime)} / ${fmt(video.duration)}`;
  });
  const close = () => {
    video.pause(); video.currentTime = 0;
    cinema.hidden = true;
    window.__lenis?.start();
  };
  $('#cinemaClose').addEventListener('click', close);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !cinema.hidden) close(); });
  window.__closeCinema = close;
  window.__cinemaEls = { cinema, video, title };
}

function openCinema(work, sourceVideoOrEl) {
  const { cinema, video, title } = window.__cinemaEls;
  window.__lenis?.stop();
  title.textContent = `${work.title} — ${work.category} · ${work.year}`;
  video.src = work.src;
  video.muted = false;
  video.currentTime = 0;
  cinema.hidden = false;
  video.play().catch(() => {});
}

/* --------------------------------------------------------------- form */
function setupForm() {
  const form = $('#contactForm');
  if (!form) return;
  const btn = $('.export-btn', form);
  const fill = $('.export-btn__fill', form);
  const label = $('[data-export-label]', form);
  const status = $('#formStatus');

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!form.reportValidity()) return;

    btn.disabled = true;
    fill.style.width = '0%';
    status.textContent = 'RENDERING…';
    status.className = 'form-status mono';

    // fake render progress while the request flies
    let p = 0;
    const prog = setInterval(() => {
      p = Math.min(96, p + Math.random() * 18);
      fill.style.width = p + '%';
      label.textContent = `RENDERING ${Math.round(p)}%`;
    }, 120);

    const data = new FormData(form);
    data.append('_subject', `New enquiry from ${SITE.name} portfolio`);

    let ok = true;
    try {
      const res = await fetch(SITE.formspree, {
        method: 'POST', body: data, headers: { Accept: 'application/json' },
      });
      ok = res.ok;
    } catch { ok = false; }

    clearInterval(prog);
    fill.style.width = '100%';

    if (ok) {
      label.textContent = 'EXPORT COMPLETE';
      btn.classList.add('done');
      status.textContent = 'EXPORT COMPLETE — I\'ll get back to you soon.';
      status.className = 'form-status mono ok';
      fireConfetti($('#confetti'), { reduced });
      form.reset();
      setTimeout(() => {
        btn.disabled = false; btn.classList.remove('done');
        fill.style.width = '0%'; label.textContent = 'EXPORT \u25B8';
      }, 3200);
    } else {
      label.textContent = 'EXPORT \u25B8';
      status.textContent = 'Export failed — email me directly at ' + SITE.socials.email;
      status.className = 'form-status mono err';
      btn.disabled = false;
      fill.style.width = '0%';
    }
  });
}

/* ---------------------------------------------------------------- go */
runLoader({
  reduced,
  onProgress: (p) => { /* could drive a shader wipe */ },
  onDone: () => {
    startRotator($('#heroRotator'), SITE.roles, 2200);
    setupForm();
    ScrollTrigger.refresh();
  },
});

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot);
} else {
  boot();
}

export { boot };
