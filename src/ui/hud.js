/* =====================================================================
   HUD — ScrollTrigger-independent glue: timecodes, mini timeline,
   loader, rotator, scramble text, counters, quality/sound toggles.
   ===================================================================== */
export const $  = (s, c = document) => c.querySelector(s);
export const $$ = (s, c = document) => [...c.querySelectorAll(s)];

/** frames-based timecode: 00:00:00:00 */
export function timecode(seconds, fps = 24) {
  const s = Math.max(0, seconds);
  const h = String(Math.floor(s / 3600)).padStart(2, '0');
  const m = String(Math.floor((s % 3600) / 60)).padStart(2, '0');
  const sec = String(Math.floor(s % 60)).padStart(2, '0');
  const f = String(Math.floor((s * fps) % fps)).padStart(2, '0');
  return `${h}:${m}:${sec}:${f}`;
}

/** text scramble on hover for nav / links */
export function scramble(el) {
  const chars = '▚▞ABCDEFGHIJKLMNOPQRSTUVWXYZ!<>-_\\/[]{}=+*^?#';
  const final = el.dataset.scramble || el.textContent;
  let raf = null, frame = 0;
  const run = () => {
    const reveal = Math.floor(frame / 3);
    el.textContent = final
      .split('')
      .map((ch, i) => (i < reveal ? ch : chars[(Math.random() * chars.length) | 0]))
      .join('');
    frame++;
    if (reveal < final.length) raf = requestAnimationFrame(run);
    else { el.textContent = final; raf = null; }
  };
  el.addEventListener('pointerenter', () => { if (!raf) { frame = 0; run(); } });
  el.addEventListener('pointerleave', () => { if (raf) { cancelAnimationFrame(raf); raf = null; el.textContent = final; } });
}

/** loader -> resolve when 100% then fire the shader cut */
export function runLoader({ onProgress, onDone, reduced = false } = {}) {
  return new Promise((resolve) => {
    const fill = $('#loaderFill');
    const pct = $('#loaderPct');
    const tc = $('#loaderTc');
    const loader = $('#loader');

    let p = 0;
    const dur = reduced ? 400 : 2200;
    const t0 = performance.now();

    const step = (now) => {
      const t = Math.min(1, (now - t0) / dur);
      // ease-out
      p = Math.round((1 - Math.pow(1 - t, 3)) * 100);
      fill.style.transform = `scaleX(${p / 100})`;
      pct.textContent = String(p);
      tc.textContent = timecode(p / 100 * 4, 24);
      onProgress?.(p);
      if (t < 1) requestAnimationFrame(step);
      else {
        // "cut" transition into the hero
        loader.style.transition = 'opacity .5s ease';
        loader.style.opacity = '0';
        setTimeout(() => { loader.style.display = 'none'; onDone?.(); resolve(); }, reduced ? 100 : 520);
      }
    };
    requestAnimationFrame(step);
  });
}

/** cycling hero subtitle */
export function startRotator(el, words, period = 2200) {
  let i = 0;
  const set = () => {
    el.style.opacity = '0';
    setTimeout(() => { el.textContent = words[i]; el.style.opacity = '1'; i = (i + 1) % words.length; }, 200);
  };
  el.style.transition = 'opacity .2s ease';
  set();
  return setInterval(set, period);
}

/** magnetic buttons */
export function magnetize(el) {
  const strength = 0.35;
  el.addEventListener('pointermove', (e) => {
    const r = el.getBoundingClientRect();
    const x = (e.clientX - (r.left + r.width / 2)) * strength;
    const y = (e.clientY - (r.top + r.height / 2)) * strength;
    el.style.transform = `translate(${x}px, ${y}px)`;
  });
  el.addEventListener('pointerleave', () => { el.style.transform = 'translate(0,0)'; });
}
