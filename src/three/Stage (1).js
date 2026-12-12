/* =====================================================================
   THREE SCENE — FRAME ZERO
   A single WebGL stage shared by all scenes. Each scene owns a "chapter"
   whose visibility we blend as the playhead (scroll) advances.
   ===================================================================== */
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import shaders from '../shaders/shaders.js';
import { COLORS, SITE } from '../config.js';

export class Stage {
  constructor(canvas, { quality = 'high', reduced = false } = {}) {
    this.canvas = canvas;
    this.quality = quality;
    this.reduced = reduced;
    this.mouse = new THREE.Vector2(0, 0);
    this.mouseTarget = new THREE.Vector2(0, 0);
    this.clock = new THREE.Clock();
    this.chapters = {};      // name -> THREE.Group
    this._raf = null;
    this._videoTextures = [];
    this._postEnabled = quality === 'high' && !reduced;

    this._initRenderer();
    this._initScene();
    this._initPost();
    this._buildChapters();
    this._buildLights();

    window.addEventListener('resize', () => this.resize(), { passive: true });
    window.addEventListener('pointermove', (e) => this._onPointer(e), { passive: true });
  }

  /* ---------------------------------------------------------------- setup */
  _initRenderer() {
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: this._postEnabled,
      alpha: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, this._postEnabled ? 2 : 1.25));
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
  }

  _initScene() {
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(COLORS.bg, 0.045);

    this.camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 200);
    this.camera.position.set(0, 0, 9);

    // a "rig" the mouse can nudge for parallax
    this.rig = new THREE.Group();
    this.scene.add(this.rig);
  }

  _initPost() {
    if (!this._postEnabled) return;
    this.composer = new EffectComposer(this.renderer);
    this.composer.setSize(window.innerWidth, window.innerHeight);
    this.composer.addPass(new RenderPass(this.scene, this.camera));

    this.bloom = new UnrealBloomPass(
      new THREE.Vector2(window.innerWidth, window.innerHeight),
      0.55,   // strength
      0.7,    // radius
      0.72    // threshold
    );
    this.composer.addPass(this.bloom);

    this.postUniforms = {
      tDiffuse:   { value: null },
      uTime:      { value: 0 },
      uConfetti:  { value: 0 },
      uMouse:     { value: new THREE.Vector2(0.5, 0.5) },
    };
    this.postPass = new ShaderPass({
      uniforms: this.postUniforms,
      vertexShader: shaders.quadVert,
      fragmentShader: shaders.postFrag,
    });
    this.postPass.renderToScreen = true;
    this.composer.addPass(this.postPass);
  }

  _buildLights() {
    this.scene.add(new THREE.AmbientLight(0xffffff, 0.35));
    const key = new THREE.DirectionalLight(COLORS.neon, 2.2);
    key.position.set(5, 6, 6);
    this.scene.add(key);
    const rim = new THREE.PointLight(COLORS.rec, 4, 40, 2);
    rim.position.set(-6, -3, 4);
    this.scene.add(rim);
  }

  _newChapter(name, z) {
    const g = new THREE.Group();
    g.position.z = z;
    g.visible = true;
    g.userData.opacity = 1;
    this.rig.add(g);
    this.chapters[name] = g;
    return g;
  }

  /* ---------------------------------------------------------- construction */
  _buildChapters() {
    this._buildHero();
    this._buildWaveform();   // about
    this._buildTimeline();   // services
    this._buildReel();       // works (built later once works.json loads)
    this._buildParticles();  // ambient
  }

  /* HERO — film reel + clapperboard + floating monitor with your photo */
  _buildHero() {
    const hero = this._newChapter('hero', 0);

    // --- film reel: a torus + spokes ---
    // NOTE: named `filmReel` (not `reel`) so it never collides with the
    // Works "Reel" class instance that main.js may assign to `stage.reel`.
    this.filmReel = new THREE.Group();
    const reelMat = new THREE.MeshStandardMaterial({ color: 0x1a1a1a, metalness: 0.85, roughness: 0.28 });
    const torus = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.16, 24, 90), reelMat);
    this.filmReel.add(torus);
    for (let i = 0; i < 6; i++) {
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.3, 0.08), reelMat);
      spoke.rotation.z = (i / 6) * Math.PI;
      spoke.position.set(Math.cos(spoke.rotation.z) * 0.75, Math.sin(spoke.rotation.z) * 0.75, 0);
      this.filmReel.add(spoke);
    }
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.3, 24), new THREE.MeshStandardMaterial({ color: COLORS.neon, emissive: COLORS.neon, emissiveIntensity: 0.4 }));
    hub.rotation.x = Math.PI / 2;
    this.filmReel.add(hub);
    this.filmReel.position.set(-3.6, 1.4, -1);
    hero.add(this.filmReel);

    // --- clapperboard stick ---
    const clap = new THREE.Group();
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(1.9, 1.2, 0.12),
      new THREE.MeshStandardMaterial({ color: 0x141414, metalness: 0.6, roughness: 0.4 })
    );
    clap.add(board);
    const stick = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.22, 0.14), new THREE.MeshStandardMaterial({ color: COLORS.rec, emissive: COLORS.rec, emissiveIntensity: 0.25 }));
    stick.position.y = 0.72;
    clap.add(stick);
    clap.position.set(3.5, -1.6, -1.4);
    clap.rotation.z = -0.12;
    hero.add(clap);
    this.clap = clap;

    // --- floating monitor with duotone photo ---
    const mon = new THREE.Group();
    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(3.0, 1.8, 0.14),
      new THREE.MeshStandardMaterial({ color: 0x0e0e0e, metalness: 0.7, roughness: 0.3 })
    );
    mon.add(frame);

    // placeholder texture (neon gradient) until the real photo loads
    const c = document.createElement('canvas'); c.width = 512; c.height = 308;
    const ctx = c.getContext('2d');
    const grd = ctx.createLinearGradient(0, 0, 512, 308);
    grd.addColorStop(0, '#f1c40f'); grd.addColorStop(1, '#f44336');
    ctx.fillStyle = grd; ctx.fillRect(0, 0, 512, 308);
    ctx.fillStyle = '#0a0a0a'; ctx.font = 'bold 40px monospace';
    ctx.fillText('AYUSHMAN', 40, 150); ctx.fillText('SINGH', 40, 200);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;

    this.monitorUniforms = {
      uTex:   { value: tex },
      uTime:  { value: 0 },
      uDark:  { value: new THREE.Color(0x0a0a0a) },
      uLight: { value: new THREE.Color(COLORS.neon) },
    };
    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(2.78, 1.58),
      new THREE.ShaderMaterial({
        uniforms: this.monitorUniforms,
        vertexShader: shaders.quadVert,
        fragmentShader: shaders.duotonePosterFrag,
      })
    );
    screen.position.z = 0.08;
    mon.add(screen);
    mon.position.set(0, 0.1, 0.6);
    hero.add(mon);
    this.monitor = mon;

    // load the real photo into the monitor if present
    new THREE.TextureLoader().load(
      SITE.photo,
      (t) => { t.colorSpace = THREE.SRGBColorSpace; this.monitorUniforms.uTex.value = t; },
      undefined,
      () => { /* keep placeholder if photo missing */ }
    );
  }

  /* ABOUT — 3D waveform ribbon behind the text */
  _buildWaveform() {
    const about = this._newChapter('about', -6);
    const seg = 220;
    const geo = new THREE.PlaneGeometry(26, 2.2, seg, 1);
    const mat = new THREE.ShaderMaterial({
      transparent: true,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: { value: 0 },
        uColorA: { value: new THREE.Color(COLORS.neon) },
        uColorB: { value: new THREE.Color(COLORS.rec) },
      },
      vertexShader: /* glsl */`
        uniform float uTime;
        varying float vX;
        void main(){
          vX = uv.x;
          vec3 p = position;
          float w = sin(p.x * 1.4 + uTime * 1.6) * (0.35 + 0.25 * sin(p.x * 0.5));
          float e = sin(p.x * 6.0 + uTime * 3.0) * 0.12;
          p.y += (w + e) * 0.9;
          p.z += sin(p.x * 2.0 + uTime) * 0.4;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }`,
      fragmentShader: /* glsl */`
        precision highp float;
        uniform vec3 uColorA; uniform vec3 uColorB; uniform float uTime;
        varying float vX;
        void main(){
          vec3 col = mix(uColorA, uColorB, vX);
          float grid = smoothstep(0.85, 1.0, abs(sin(vX * 60.0)));
          col += grid * 0.3;
          gl_FragColor = vec4(col, 0.55);
        }`,
    });
    const ribbon = new THREE.Mesh(geo, mat);
    ribbon.position.set(0, -0.3, 0);
    ribbon.rotation.x = 0.35;
    about.add(ribbon);
    this.wave = mat;
  }

  /* SERVICES — a perspective 3D timeline of tracks/clips */
  _buildTimeline() {
    const tl = this._newChapter('services', -12);
    const rows = [
      { label: 'V1', color: COLORS.neon },
      { label: 'V2', color: COLORS.neon },
      { label: 'V3', color: COLORS.neon },
      { label: 'A1', color: COLORS.rec },
    ];
    this.tlClips = [];
    rows.forEach((r, ri) => {
      const y = 3.0 - ri * 1.4;
      const clipMat = new THREE.MeshStandardMaterial({
        color: r.color, emissive: r.color, emissiveIntensity: 0.35,
        metalness: 0.4, roughness: 0.4, transparent: true, opacity: 0.9,
      });
      const n = 3 + ri;
      for (let i = 0; i < n; i++) {
        const w = 1.4 + Math.random() * 1.8;
        const clip = new THREE.Mesh(new THREE.BoxGeometry(w, 0.6, 0.18), clipMat.clone());
        clip.position.set(-7 + i * 2.4 + Math.random() * 0.4, y, 0);
        clip.userData.enterX = clip.position.x + 6;
        clip.position.x += 6; // start off to the right, slide in
        tl.add(clip);
        this.tlClips.push(clip);
      }
      // track line
      const line = new THREE.Mesh(
        new THREE.BoxGeometry(22, 0.04, 0.04),
        new THREE.MeshBasicMaterial({ color: 0x333333 })
      );
      line.position.set(0, y - 0.5, -0.1);
      tl.add(line);
    });
  }

  /* WORKS — empty group; reel.js fills it */
  _buildReel() {
    this.reelGroup = this._newChapter('works', -18);
  }

  /* Ambient floating particles across the whole stage */
  _buildParticles() {
    const count = this._postEnabled ? 900 : 350;
    const pos = new Float32Array(count * 3);
    const scl = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      pos[i * 3 + 0] = (Math.random() - 0.5) * 60;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 40;
      pos[i * 3 + 2] = -Math.random() * 40;
      scl[i] = Math.random() * 0.6 + 0.15;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aScale', new THREE.BufferAttribute(scl, 1));
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: {
        uColor: { value: new THREE.Color(COLORS.neon) },
        uTime: { value: 0 },
      },
      vertexShader: shaders.particleVert,
      fragmentShader: shaders.particleFrag,
    });
    this.particles = new THREE.Points(geo, mat);
    this.rig.add(this.particles);
    this.particleMat = mat;
  }

  /* ------------------------------------------------------------- playback */
  /** scroll: 0..1 across the whole film; mouse: normalized -1..1 */
  setProgress(scroll, sceneIndex, sceneCount) {
    this.scroll = scroll;
    this.sceneIndex = sceneIndex;

    // move the rig forward through chapters as we scroll
    this.rig.position.z = scroll * 24;

    // chapter cross-fade: keep near chapters visible
    const order = ['hero', 'about', 'services', 'works'];
    order.forEach((name, i) => {
      const g = this.chapters[name];
      if (!g) return;
      const d = Math.abs(sceneIndex - i);
      // Only the current chapter is drawn. Neighbouring chapters sit close to
      // the camera as the rig moves forward and blow up behind the text.
      const op = d < 0.75 ? 1 : 0;
      g.visible = op > 0;
      g.userData.opacity = op;
    });
  }

  /** register a video texture so liquid shader can animate it.
   *  Expects an object shaped like { uniforms: { uTime: { value } } } */
  registerVideoTexture(obj) { this._videoTextures.push(obj); }

  _onPointer(e) {
    this.mouseTarget.set(
      (e.clientX / window.innerWidth) * 2 - 1,
      -((e.clientY / window.innerHeight) * 2 - 1)
    );
  }

  /** the "cut" wipe value 0..1 driven by the loader */
  setConfetti(v) { if (this.postUniforms) this.postUniforms.uConfetti.value = v; }

  setQuality(q) {
    this.quality = q;
    this._postEnabled = q === 'high' && !this.reduced;
    if (this.composer) this.composer.enabled = this._postEnabled;
    if (this.bloom) this.bloom.enabled = this._postEnabled;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, this._postEnabled ? 2 : 1.25));
  }

  resize() {
    const w = window.innerWidth, h = window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
    if (this.composer) this.composer.setSize(w, h);
  }

  start() {
    const loop = () => {
      this._raf = requestAnimationFrame(loop);
      // getDelta() must run first; it also advances elapsedTime.
      const dt = this.clock.getDelta();
      const t = this.clock.elapsedTime;

      // ease mouse for parallax
      this.mouse.lerp(this.mouseTarget, 0.06);

      // camera parallax + gentle drift
      const amp = this.reduced ? 0.2 : 1;
      this.camera.position.x = this.mouse.x * 0.9 * amp;
      this.camera.position.y = this.mouse.y * 0.5 * amp;
      this.camera.lookAt(0, 0, this.rig.position.z - 9);
      this.camera.rotation.z = this.mouse.x * 0.02 * amp;

      // hero motion
      if (this.filmReel) this.filmReel.rotation.z += dt * 0.6;
      if (this.clap) { this.clap.rotation.y = Math.sin(t * 0.5) * 0.25 + this.mouse.x * 0.2; this.clap.rotation.x = -0.1 + this.mouse.y * 0.1; }
      if (this.monitor) { this.monitor.rotation.y = this.mouse.x * 0.25; this.monitor.rotation.x = -this.mouse.y * 0.15; }
      if (this.monitorUniforms) this.monitorUniforms.uTime.value = t;

      // waveform
      if (this.wave) this.wave.uniforms.uTime.value = t;

      // timeline clips slide in based on scroll within services scene
      if (this.tlClips) {
        const local = THREE.MathUtils.clamp((this.scroll - 0.33) / 0.22, 0, 1);
        this.tlClips.forEach((c, i) => {
          c.position.x = THREE.MathUtils.lerp(c.position.x, c.userData.enterX - local * 6, 0.08);
          c.rotation.y = -0.35 + local * 0.35;
          // hovering a clip (raycast handled in reel.js) lifts it via userData.lift
          if (c.userData.lift) c.position.z = THREE.MathUtils.lerp(c.position.z, 0.6, 0.15);
          else c.position.z = THREE.MathUtils.lerp(c.position.z, 0, 0.15);
        });
      }

      // particles
      if (this.particleMat) {
        this.particleMat.uniforms.uTime.value = t;
        this.particles.rotation.y = t * 0.02;
      }

      // post uniforms
      if (this.postUniforms) {
        this.postUniforms.uTime.value = t;
        this.postUniforms.uMouse.value.set(
          (this.mouse.x + 1) / 2,
          (this.mouse.y + 1) / 2
        );
      }

      // video texturing updates (if any registered)
      this._videoTextures.forEach((v) => { v.uniforms.uTime.value = t; });

      if (this.composer && this._postEnabled) this.composer.render();
      else this.renderer.render(this.scene, this.camera);
    };
    loop();
  }

  dispose() {
    if (this._raf) cancelAnimationFrame(this._raf);
    this.renderer.dispose();
  }
}

export default Stage;
