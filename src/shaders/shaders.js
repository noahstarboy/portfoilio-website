/* =====================================================================
   SHADERS — custom GLSL for FRAME ZERO
   ===================================================================== */

/* Fullscreen quad vertex shader used for the post / wipe passes */
export const quadVert = /* glsl */`
  varying vec2 vUv;
  void main(){
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

/* Film grain + subtle chromatic aberration + vignette post pass */
export const postFrag = /* glsl */`
  precision highp float;
  varying vec2 vUv;
  uniform sampler2D tDiffuse;
  uniform float uTime;
  uniform float uConfetti;   // 0..1 render progress
  uniform vec2  uMouse;

  float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

  void main(){
    vec2 uv = vUv;

    // chromatic aberration: sample R and B with a tiny radial offset
    vec2 dir = uv - 0.5;
    float ca = 0.0018 + uConfetti * 0.02;
    float r = texture2D(tDiffuse, uv + dir * ca).r;
    float g = texture2D(tDiffuse, uv).g;
    float b = texture2D(tDiffuse, uv - dir * ca).b;
    vec3 col = vec3(r, g, b);

    // film grain
    float n = hash(uv * 800.0 + uTime * 60.0);
    col += (n - 0.5) * 0.045;

    // vignette
    float v = smoothstep(0.95, 0.35, length(dir));
    col *= mix(1.0, v, 0.45);

    // mouse glow
    float glow = smoothstep(0.4, 0.0, distance(uv, uMouse));
    col += glow * 0.05;

    gl_FragColor = vec4(col, 1.0);
  }
`;

/* Scene "cut" transition: a diagonal wipe driven by uProgress 0..1 */
export const wipeFrag = /* glsl */`
  precision highp float;
  varying vec2 vUv;
  uniform sampler2D tDiffuse;
  uniform float uProgress;
  uniform float uEdge;

  void main(){
    vec2 uv = vUv;
    float diag = uv.x * 0.6 + (1.0 - uv.y) * 0.4;
    float m = smoothstep(diag - uEdge, diag + uEdge, uProgress);

    // glitch offset band near the wipe edge
    float band = smoothstep(uEdge, 0.0, abs(diag - uProgress));
    uv.x += band * 0.02 * sin(uv.y * 60.0 + uProgress * 30.0);

    vec3 col = texture2D(tDiffuse, uv).rgb;
    col = mix(col, vec3(0.06, 0.06, 0.06), 1.0 - m);
    col += vec3(0.95, 0.77, 0.06) * band * 0.5; // neon leading edge
    gl_FragColor = vec4(col, 1.0);
  }
`;

/* Duotone monitor: maps luminance to neon/red duotone + glitch lines */
export const duotonePosterFrag = /* glsl */`
  precision highp float;
  varying vec2 vUv;
  uniform sampler2D uTex;
  uniform float uTime;
  uniform vec3 uDark;
  uniform vec3 uLight;

  float hash(float x){ return fract(sin(x * 91.7) * 43758.5453); }

  void main(){
    vec2 uv = vUv;
    // glitch: horizontal slice jitter
    float slice = floor(uv.y * 24.0);
    float j = (hash(slice + floor(uTime * 6.0)) - 0.5) * 0.06 * step(0.75, hash(slice + uTime));
    uv.x += j;

    float lum = dot(texture2D(uTex, uv).rgb, vec3(0.299, 0.587, 0.114));
    vec3 col = mix(uDark, uLight, lum);
    float scan = 0.06 * sin(uv.y * 400.0);
    col += scan;
    gl_FragColor = vec4(col, 1.0);
  }
`;

/* Liquid distortion for video planes on hover */
export const liquidFrag = /* glsl */`
  precision highp float;
  varying vec2 vUv;
  uniform sampler2D uTex;
  uniform float uTime;
  uniform float uHover;   // 0..1
  uniform vec2  uMouse;   // 0..1 inside plane

  void main(){
    vec2 uv = vUv;
    vec2 c = uv - uMouse;
    float d = length(c);
    float ripple = sin(d * 26.0 - uTime * 3.0) * 0.5 + 0.5;
    uv += normalize(c + 1e-4) * ripple * 0.025 * uHover;
    uv.x += sin(uv.y * 14.0 + uTime * 1.6) * 0.006 * uHover;

    vec3 col = texture2D(uTex, uv).rgb;
    // chromatic split grows with hover
    float s = 0.004 * uHover;
    col.r = texture2D(uTex, uv + vec2(s, 0.0)).r;
    col.b = texture2D(uTex, uv - vec2(s, 0.0)).b;
    gl_FragColor = vec4(col, 1.0);
  }
`;

/* Vertex shader common to all scene meshes (adds uTime ripple) */
export const meshVert = /* glsl */`
  varying vec2 vUv;
  varying vec3 vNormalW;
  uniform float uTime;
  uniform float uAmp;
  void main(){
    vUv = uv;
    vec3 p = position;
    p += normal * sin(p.x * 3.0 + uTime) * 0.02 * uAmp;
    vec4 wp = modelMatrix * vec4(p, 1.0);
    vNormalW = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

/* Minimal sprite shader: additive glowing dot (for reels / particles) */
export const particleVert = /* glsl */`
  attribute float aScale;
  varying float vScale;
  uniform float uTime;
  void main(){
    vScale = aScale;
    vec3 p = position;
    p.y += sin(uTime + position.x * 2.0) * 0.15;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_PointSize = aScale * 40.0 * (1.0 / -mv.z);
    gl_Position = projectionMatrix * mv;
  }
`;

export const particleFrag = /* glsl */`
  precision highp float;
  uniform vec3 uColor;
  uniform float uTime;
  void main(){
    vec2 uv = gl_PointCoord - 0.5;
    float d = length(uv);
    float a = smoothstep(0.5, 0.0, d);
    float flick = 0.75 + 0.25 * sin(uTime * 6.0 + gl_PointCoord.x * 20.0);
    gl_FragColor = vec4(uColor, a * flick);
  }
`;

export default { quadVert, postFrag, wipeFrag, duotonePosterFrag, liquidFrag, meshVert, particleVert, particleFrag };
