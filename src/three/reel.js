/* =====================================================================
   REEL — the Works "Screening Room"
   A curved 3D film strip of video planes. Drag/scroll/swipe to scrub.
   Hover plays muted + liquid distortion. Click flies into the cinema.
   ===================================================================== */
import * as THREE from 'three';
import shaders from '../shaders/shaders.js';
import { COLORS } from '../config.js';

export class Reel {
  constructor(stage, works, { onOpen, reduced = false } = {}) {
    this.stage = stage;
    this.works = works;
    this.onOpen = onOpen;
    this.reduced = reduced;
    this.offset = 0;          // scrub position (float index)
    this.target = 0;
    this.dragging = false;
    this.planes = [];
    this.filter = 'ALL';

    this.group = stage.reelGroup;   // keep the chapter's Z set by Stage (_newChapter)

    this._build();
    this._bindInput();
  }

  _radius() { return 9; }
  _perItem() { return 0.5; }   // radians between planes

  _build() {
    const R = this._radius();
    this.works.forEach((w, i) => {
      const ang = (i - (this.works.length - 1) / 2) * this._perItem();

      const video = document.createElement('video');
      video.src = w.src;
      video.muted = true;
      video.loop = true;
      video.playsInline = true;
      // 'auto' so a first frame is available for the texture (otherwise the
      // plane renders black until the video is hovered/played).
      video.preload = 'auto';
      video.setAttribute('muted', '');
      video.dataset.id = w.id;
      // seek slightly in so the paused video shows a real frame, not black
      video.addEventListener('loadeddata', () => {
        try { video.currentTime = 0.1; } catch (e) { /* ignore */ }
      });

      const tex = new THREE.VideoTexture(video);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.minFilter = THREE.LinearFilter;

      const uniforms = {
        uTex:   { value: tex },
        uTime:  { value: 0 },
        uHover: { value: 0 },
        uMouse: { value: new THREE.Vector2(0.5, 0.5) },
      };
      const mat = new THREE.ShaderMaterial({
        uniforms,
        vertexShader: shaders.quadVert,
        fragmentShader: shaders.liquidFrag,
        side: THREE.DoubleSide,
      });

      const plane = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 3.0, 1, 1), mat);
      plane.userData = { work: w, video, uniforms, hover: 0, index: i, ang };
      plane.position.set(Math.sin(ang) * R, 0, Math.cos(ang) * R - R);
      plane.rotation.y = ang;
      this.group.add(plane);
      this.planes.push(plane);

      // Stage's render loop reads `v.uniforms.uTime.value`, so register an
      // object that has a `.uniforms` property (not the bare uniforms map).
      this.stage.registerVideoTexture({ uniforms });

      video.pause();
    });

    // a soft curved backdrop for the room
    const back = new THREE.Mesh(
      new THREE.CylinderGeometry(R + 3, R + 3, 12, 48, 1, true, Math.PI * 0.25, Math.PI * 1.5),
      new THREE.MeshStandardMaterial({ color: 0x070707, side: THREE.BackSide, roughness: 1 })
    );
    back.rotation.y = Math.PI;
    this.group.add(back);
  }

  /* ------------------------------------------------------------ input */
  _bindInput() {
    const el = this.stage.canvas;

    let startX = 0, startOffset = 0;
    const down = (x) => { this.dragging = true; startX = x; startOffset = this.offset; document.body.classList.add('is-dragging'); };
    const move = (x) => { if (!this.dragging) return; this.target = startOffset + (x - startX) * -0.006; this._clamp(); };
    const up = () => { this.dragging = false; document.body.classList.remove('is-dragging'); };

    window.addEventListener('pointerdown', (e) => down(e.clientX));
    window.addEventListener('pointermove', (e) => move(e.clientX), { passive: true });
    window.addEventListener('pointerup', up);

    // wheel scrub only while the works scene is active
    window.addEventListener('wheel', (e) => {
      if (this.stage.sceneIndex !== 3) return;
      this.target += e.deltaY * 0.0015;
      this._clamp();
    }, { passive: true });

    // touch swipe
    let tx = 0;
    window.addEventListener('touchstart', (e) => { tx = e.touches[0].clientX; }, { passive: true });
    window.addEventListener('touchmove', (e) => {
      if (this.stage.sceneIndex !== 3) return;
      this.target += (tx - e.touches[0].clientX) * 0.006;
      tx = e.touches[0].clientX;
      this._clamp();
    }, { passive: true });
  }

  _clamp() {
    this.target = THREE.MathUtils.clamp(this.target, 0, Math.max(0, this.works.length - 1));
  }

  setFilter(cat) {
    this.filter = cat;
    this.planes.forEach((p) => {
      const match = cat === 'ALL' || p.userData.work.category === cat;
      p.userData.dimmed = !match;
    });
  }

  /* called each frame from main loop */
  update(dt, t) {
    // scrub easing
    this.offset = THREE.MathUtils.lerp(this.offset, this.target, 0.08);
    const R = this._radius();
    const active = this.stage.sceneIndex === 3;

    this.planes.forEach((p, i) => {
      const w = p.userData.work;
      const visible = this.filter === 'ALL' || w.category === this.filter;

      // position on the curved strip, centered on scrub offset
      const ang = (i - this.offset - (this.works.length - 1) / 2) * this._perItem();
      const x = Math.sin(ang) * R;
      const z = Math.cos(ang) * R - R;
      p.position.set(x, 0, z);
      p.rotation.y = ang;

      // scale/opacity by distance from playhead
      const dist = Math.abs(ang);
      const near = THREE.MathUtils.clamp(1 - dist * 1.1, 0, 1);
      p.scale.setScalar(0.75 + near * 0.45);
      p.material.opacity = visible ? THREE.MathUtils.clamp(0.25 + near, 0, 1) : 0.06;
      p.material.transparent = true;

      // hover / play management
      p.userData.uniforms.uTime.value = t;
      const targetHover = p.userData.hover;
      p.userData.uniforms.uHover.value = THREE.MathUtils.lerp(p.userData.uniforms.uHover.value, targetHover, 0.1);

      // only the nearest, visible plane plays
      const shouldPlay = active && visible && near > 0.7 && p.userData.hover > 0.5;
      const v = p.userData.video;
      if (shouldPlay && v.paused) v.play().catch(() => {});
      else if (!shouldPlay && !v.paused) v.pause();
    });
  }

  /** raycast hit-test; sets hover + returns hovered plane */
  hitTest(raycaster, pointer) {
    raycaster.setFromCamera(pointer, this.stage.camera);
    const hits = raycaster.intersectObjects(this.planes, false);
    this.planes.forEach((p) => { p.userData.hover = 0; p.userData.uniforms.uMouse.value.set(0.5, 0.5); });
    if (hits.length) {
      const p = hits[0].object;
      p.userData.hover = 1;
      // local uv for the ripple center
      const uv = hits[0].uv;
      if (uv) p.userData.uniforms.uMouse.value.set(uv.x, uv.y);
      return p;
    }
    return null;
  }

  open(p) {
    if (!p) return;
    const w = p.userData.work;
    this.onOpen(w, p.userData.video);
  }
}
