/* =====================================================================
   CURSOR — camera viewfinder with corner brackets
   Turns into "PLAY" over videos / draggable areas and "DRAG" over the reel.
   ===================================================================== */
export class Cursor {
  constructor({ reduced = false } = {}) {
    this.reduced = reduced;
    this.x = window.innerWidth / 2;
    this.y = window.innerHeight / 2;
    this.tx = this.x; this.ty = this.y;

    if (matchMedia('(hover:none)').matches) return; // touch devices: keep native

    const el = document.createElement('div');
    el.className = 'cursor';
    el.innerHTML = `
      <div class="cursor__box"></div>
      <span class="cursor__label">VIEW</span>`;
    document.body.appendChild(el);
    this.el = el;
    this.label = el.querySelector('.cursor__label');

    window.addEventListener('pointermove', (e) => { this.tx = e.clientX; this.ty = e.clientY; }, { passive: true });

    // delegated hover states
    document.addEventListener('pointerover', (e) => {
      const t = e.target.closest('[data-cursor], a, button, .clip, .lab-card, .cinema__video');
      this._setState(t);
    });
    document.addEventListener('pointerout', () => this._setState(null));

    this._loop();
  }

  _setState(target) {
    let mode = 'VIEW';
    if (!target) { mode = 'VIEW'; }
    else if (target.matches?.('.lab-card, .clip, [data-cursor="play"]')) mode = 'PLAY';
    else if (target.matches?.('.works__hint, #scene-works')) mode = 'DRAG';
    else if (target.matches?.('a, button')) mode = 'SELECT';
    this.el.classList.toggle('is-play', mode === 'PLAY');
    this.el.classList.toggle('is-drag', mode === 'DRAG');
    this.label.textContent = mode;
  }

  _loop() {
    requestAnimationFrame(() => this._loop());
    this.x += (this.tx - this.x) * 0.22;
    this.y += (this.ty - this.y) * 0.22;
    if (this.el) this.el.style.transform = `translate(${this.x}px, ${this.y}px)`;
  }
}
export default Cursor;
