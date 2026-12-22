/**
 * <Meadow /> — realistic, cursor-reactive 3D grass + flowers (three.js).
 *
 * Her own component, brought over unchanged apart from the React import.
 *
 * Drop it inside any `position: relative` box; it fills the box.
 *  - Grass: ~80k instanced, folded, tapered blades in ONE draw call, grown in tufts.
 *  - Sunflowers + sage sprigs: instanced stems with leaves & heads that bend
 *    with the same wind / cursor maths as the grass.
 *  - Wind: layered noise gusts + ripples + per-blade flutter.
 *  - Cursor: everything parts away from the pointer and gets swept along
 *    with fast movement, then springs back.
 */

import { useEffect, useRef, type CSSProperties } from 'react';
import * as THREE from 'three';

export type MeadowPalette = {
  base: string; // grass roots
  mid: string;
  tip: string;
  dry: string; // occasional straw blades
  ground: string;
  stem: string;
  leaf: string;
  sprig: string;
  petal: string;
  petalBack: string;
  disc: string;
};

export const PALETTES = {
  /** Deep painterly meadow (404 reference) */
  meadow: {
    base: '#0b2310',
    mid: '#22502a',
    tip: '#5f8f3c',
    dry: '#9aa86a',
    ground: '#14301a',
    stem: '#2f5a2a',
    leaf: '#3d6e32',
    sprig: '#93ad86',
    petal: '#f7c21b',
    petalBack: '#e39a12',
    disc: '#4a2c12',
  },
  /** Bright fresh lawn (footer reference) */
  fresh: {
    base: '#16300a',
    mid: '#3f7a17',
    tip: '#8cc63a',
    dry: '#b9b26a',
    ground: '#1d3409',
    stem: '#3b6e1c',
    leaf: '#4f8a24',
    sprig: '#a6c48e',
    petal: '#f6c823',
    petalBack: '#e7a21a',
    disc: '#4a2c12',
  },
} satisfies Record<string, MeadowPalette>;

export type MeadowProps = {
  /** Must match the colour behind the canvas – far grass fogs into it. */
  background?: string;
  palette?: MeadowPalette;
  bladeCount?: number;
  flowerCount?: number;
  sprigCount?: number;
  /** World-space radius the cursor parts (≈ 0.4 – 1.0). */
  cursorRadius?: number;
  /** 0 – 1.5 */
  windStrength?: number;
  /** 0 = even lawn, 1 = big wild tufts */
  tuftiness?: number;
  /** Draw the ground plane. Turn off for a transparent foreground grass layer. */
  ground?: boolean;
  /** Limit grass to a depth band [far, near] in world z (default [-6, 2.9]). */
  grassDepth?: [number, number];
  /**
   * How hard to work for it. A full page gets everything; a card in a rail is
   * a hundred-odd pixels tall on screen and does not need multisampling, a
   * retina buffer or sixty frames a second to read as grass.
   */
  quality?: 'full' | 'light';
  className?: string;
  style?: CSSProperties;
};

const bendChunk = /* glsl */ `
  uniform float uTime;
  uniform vec2  uWindDir;
  uniform float uWind;
  uniform sampler2D uField;   // simulated spring-damper bend field (rg = bend, ba = velocity)
  uniform vec2  uFieldMin;
  uniform vec2  uFieldSize;

  float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p){
    vec2 i = floor(p), f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1,0)), u.x),
               mix(hash(i + vec2(0,1)), hash(i + vec2(1,1)), u.x), u.y);
  }

  vec2 computeBend(vec2 base, float rnd, float stiffness, out float push){
    float la = rnd * 6.28318;
    vec2 bend = vec2(cos(la), sin(la)) * (0.12 + 0.28 * fract(rnd * 7.13));

    float gust    = noise(base * 0.07 - uWindDir * uTime * 0.22);
    float ripple  = noise(base * 0.45 - uWindDir * uTime * 0.9);
    float flutter = sin(uTime * (2.5 + rnd * 2.5) + rnd * 40.0) * 0.05;
    bend += uWindDir * uWind * (gust * 0.55 + ripple * 0.35) + vec2(flutter, flutter * 0.6);

    vec2 fuv = (base - uFieldMin) / uFieldSize;
    float inside = step(0.0, fuv.x) * step(fuv.x, 1.0) * step(0.0, fuv.y) * step(fuv.y, 1.0);
    vec4 fs = texture2D(uField, clamp(fuv, 0.0, 1.0)) * inside;
    float give = 0.75 + 0.5 * fract(rnd * 3.17);
    vec2 phys = (fs.rg + fs.ba * (fract(rnd * 5.31) - 0.5) * 0.06) * give;
    push = clamp(length(fs.rg) / 1.4, 0.0, 1.0);
    return bend * stiffness + phys * mix(1.0, stiffness, 0.6);
  }

  vec2 computeTip(vec2 base, float rnd, float h, vec2 B, float flex){
    vec2 lean = length(B) > 1e-4 ? normalize(B) : vec2(cos(rnd * 6.28318), sin(rnd * 6.28318));
    float droop = (0.2 + 0.55 * fract(rnd * 2.71)) * smoothstep(0.18, 0.75, h);
    float phase = dot(base, uWindDir) * 1.3 - uTime * 1.6 + rnd * 6.2831;
    float sway  = (sin(phase) * 0.6 + sin(phase * 2.3 + 1.7) * 0.25) * (0.12 + 0.3 * uWind);
    vec2 side   = vec2(-uWindDir.y, uWindDir.x) * sin(uTime * 2.1 + rnd * 17.0) * 0.08;
    return (lean * droop + uWindDir * sway + side) * flex;
  }

  vec3 bladePoint(vec2 B, vec2 D, float h, float t, out vec2 tanV){
    vec3 p = vec3(0.0);
    const int N = 6;
    float dt = t / float(N);
    for (int i = 0; i < N; i++) {
      float tm = (float(i) + 0.5) * dt;
      vec2 V = B * tm + D * tm * tm;
      float a = length(V);
      vec2 dir = a > 1e-4 ? V / a : vec2(0.0);
      a = min(a, 1.55);
      p.xz += dir * sin(a) * dt * h;
      p.y  += cos(a) * dt * h;
    }
    tanV = B * t + D * t * t;
    return p;
  }
`;

const grassVertex = /* glsl */ `
  ${bendChunk}
  attribute vec3  aOffset;
  attribute float aAngle;
  attribute float aHeight;
  attribute float aWidth;
  attribute float aRand;

  varying float vT;
  varying float vRand;
  varying vec3  vNormal;
  varying float vDepth;
  varying float vPush;

  void main() {
    float t = position.y;
    vT = t;
    vRand = aRand;

    float side = abs(position.x) < 1e-5 ? 0.0 : sign(position.x);
    vec3 local = vec3(position.x * aWidth, 0.0, position.z * aWidth * 0.35);
    float c = cos(aAngle), s = sin(aAngle);
    local = vec3(c * local.x + s * local.z, 0.0, -s * local.x + c * local.z);
    vec3 n = vec3(side * 0.6, 0.0, 1.0);
    n = vec3(c * n.x + s * n.z, 0.0, -s * n.x + c * n.z);

    float push;
    vec2 bend = computeBend(aOffset.xz, aRand, 1.0, push);
    vPush = push;
    float bl = length(bend);
    if (bl > 1.45) bend *= 1.45 / bl;
    float h = aHeight * (1.0 - push * 0.25);
    vec2 D = computeTip(aOffset.xz, aRand, h, bend, 1.0 - push * 0.5);

    vec2 tanV;
    vec3 p = aOffset + local + bladePoint(bend, D, h, t, tanV);
    float ang = min(length(tanV), 1.55);
    n = normalize(n + vec3(0.0, sin(ang) * 0.9 + 0.25, 0.0));
    vNormal = n;

    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    vDepth = -mv.z;
    gl_Position = projectionMatrix * mv;
  }
`;

const grassFragment = /* glsl */ `
  uniform vec3  uBase;
  uniform vec3  uMid;
  uniform vec3  uTip;
  uniform vec3  uDry;
  uniform vec3  uFog;
  uniform float uFogNear;
  uniform float uFogFar;
  uniform vec3  uLight;

  varying float vT;
  varying float vRand;
  varying vec3  vNormal;
  varying float vDepth;
  varying float vPush;

  void main() {
    float r1 = fract(vRand * 13.71);
    float r2 = fract(vRand * 91.37);
    float r3 = fract(vRand * 53.13);

    vec3 tip = mix(uTip, uTip * vec3(1.12, 1.06, 0.72), r1);
    vec3 col = mix(uBase, uMid, smoothstep(0.0, 0.45, vT));
    col = mix(col, tip, smoothstep(0.35, 1.0, vT));
    col *= 0.8 + 0.36 * r2;
    if (r3 > 0.955) col = mix(col, uDry, 0.65 * smoothstep(0.2, 1.0, vT));

    vec3 n = normalize(vNormal);
    if (!gl_FrontFacing) n = -n;
    float diff  = max(dot(n, uLight), 0.0) * 0.55 + 0.6;
    float trans = pow(max(dot(-n, uLight), 0.0), 2.0) * 0.4 * vT;
    float spec  = pow(max(dot(n, normalize(uLight + vec3(0,0,1))), 0.0), 24.0) * 0.1 * vT;

    col = col * diff + tip * 0.35 * trans + spec;
    col *= mix(0.25, 1.0, pow(vT, 0.65));
    col *= 1.0 - vPush * 0.12 * (1.0 - vT);

    float fog = smoothstep(uFogNear, uFogFar, vDepth);
    gl_FragColor = vec4(mix(col, uFog, fog), 1.0);
  }
`;

const plantVertex = /* glsl */ `
  ${bendChunk}
  uniform float uStiffness;
  attribute vec3  aOffset;
  attribute float aHeight;
  attribute float aScale;
  attribute float aYaw;
  attribute float aRand;
  attribute float aT;
  attribute vec3  aColor;

  varying vec3  vColor;
  varying float vDepth;

  void main(){
    float push;
    vec2 bend = computeBend(aOffset.xz, aRand, uStiffness, push);
    float bl = length(bend);
    if (bl > 1.3) bend *= 1.3 / bl;
    float h = aHeight * (1.0 - push * 0.15);
    vec2 D = computeTip(aOffset.xz, aRand, h, bend, 0.55);

    vec2 tanV;
    vec3 stemP = bladePoint(bend, D, h, aT, tanV);
    float a = min(length(tanV), 1.55);
    vec2 dir = length(tanV) > 1e-4 ? normalize(tanV) : vec2(0.0, 1.0);

    vec3 l = position * aScale;
    float c = cos(aYaw), s = sin(aYaw);
    l = vec3(c * l.x + s * l.z, l.y, -s * l.x + c * l.z);

    float ang   = a;
    float along = dot(l.xz, dir);
    vec2  perp  = l.xz - dir * along;
    float nUp    = l.y * cos(ang) - along * sin(ang);
    float nAlong = l.y * sin(ang) + along * cos(ang);
    vec3 lr = vec3(perp.x + dir.x * nAlong, nUp, perp.y + dir.y * nAlong);

    vec3 p = aOffset + stemP + lr;

    float shade = 0.85 + 0.3 * fract(aRand * 17.3);
    vColor = aColor * shade * mix(0.45, 1.0, smoothstep(0.0, 0.6, aT));

    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    vDepth = -mv.z;
    gl_Position = projectionMatrix * mv;
  }
`;

const plantFragment = /* glsl */ `
  uniform vec3  uFog;
  uniform float uFogNear;
  uniform float uFogFar;
  varying vec3  vColor;
  varying float vDepth;
  void main(){
    float fog = smoothstep(uFogNear, uFogFar, vDepth);
    gl_FragColor = vec4(mix(vColor, uFog, fog), 1.0);
  }
`;

const simVertex = /* glsl */ `
  varying vec2 vUv;
  void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

const simFragment = /* glsl */ `
  uniform sampler2D uPrev;
  uniform vec2  uTexel;
  uniform vec2  uFieldMin;
  uniform vec2  uFieldSize;
  uniform vec2  uA;
  uniform vec2  uB;
  uniform vec2  uVel;
  uniform float uActive;
  uniform float uRadius;
  uniform float uDt;
  uniform float uK;
  uniform float uC;
  varying vec2 vUv;

  void main(){
    vec4 st = texture2D(uPrev, vUv);
    vec2 d = st.rg, v = st.ba;

    vec2 n = texture2D(uPrev, vUv + vec2(0.0, uTexel.y)).rg;
    vec2 s = texture2D(uPrev, vUv - vec2(0.0, uTexel.y)).rg;
    vec2 e = texture2D(uPrev, vUv + vec2(uTexel.x, 0.0)).rg;
    vec2 w = texture2D(uPrev, vUv - vec2(uTexel.x, 0.0)).rg;
    vec2 lap = (n + s + e + w) * 0.25 - d;

    vec2 force = -uK * d - uC * v + lap * 60.0;

    vec2 P = uFieldMin + vUv * uFieldSize;
    vec2 sc = vec2(1.0, 0.45);
    vec2 pa = (P - uA) * sc, ba = (uB - uA) * sc;
    float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0.0, 1.0);
    vec2 off = pa - ba * h;
    float dist = length(off);
    float infl = (1.0 - smoothstep(0.0, uRadius, dist)) * uActive;
    if (infl > 0.0) {
      vec2 away = dist > 1e-4 ? normalize(off) : vec2(0.0, -1.0);
      float core = 1.0 - smoothstep(0.0, uRadius * 0.55, dist);
      vec2 target = away * (1.0 + 0.45 * core) + uVel * 0.22;
      float L = length(target);
      if (L > 1.45) target *= 1.45 / L;
      force += (target - d) * 140.0 * infl;
      v *= 1.0 - 0.15 * infl;
    }

    v += force * uDt;
    d += v * uDt;
    float Ld = length(d);
    if (Ld > 1.5) d *= 1.5 / Ld;
    gl_FragColor = vec4(d, v);
  }
`;

const groundVertex = /* glsl */ `
  varying float vDepth;
  varying vec2 vP;
  void main(){
    vP = position.xy;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vDepth = -mv.z;
    gl_Position = projectionMatrix * mv;
  }
`;

const groundFragment = /* glsl */ `
  uniform vec3 uColor;
  uniform vec3 uFog;
  uniform float uFogNear;
  uniform float uFogFar;
  varying float vDepth;
  varying vec2 vP;
  float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  void main(){
    vec3 col = uColor * (hash(floor(vP * 40.0)) * 0.25 + 0.75);
    float fog = smoothstep(uFogNear, uFogFar, vDepth);
    gl_FragColor = vec4(mix(col, uFog, fog), 1.0);
  }
`;

const hex = (h: string): [number, number, number] => {
  const v = h.replace('#', '');
  const s = v.length === 3 ? v.split('').map((c) => c + c).join('') : v;
  const n = parseInt(s, 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};
const vec3 = (h: string) => new THREE.Vector3(...hex(h));

function createBladeGeometry(segments = 7) {
  const geo = new THREE.InstancedBufferGeometry();
  const pos: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const w = i === segments ? 0 : Math.pow(1 - t, 1.35) * (0.78 + 0.22 * Math.min(t * 6, 1));
    pos.push(-0.5 * w, t, 0, 0, t, 1, 0.5 * w, t, 0);
  }
  for (let i = 0; i < segments; i++) {
    const a = i * 3;
    const b = (i + 1) * 3;
    idx.push(a, a + 1, b, a + 1, b + 1, b, a + 1, a + 2, b + 1, a + 2, b + 2, b + 1);
  }
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  return geo;
}

class PlantBuilder {
  pos: number[] = [];
  t: number[] = [];
  col: number[] = [];
  tri(a: number[], b: number[], c: number[], attachT: number, color: string, tint = 1) {
    const [r, g, bl] = hex(color);
    for (const v of [a, b, c]) {
      this.pos.push(v[0], v[1], v[2] ?? 0);
      this.t.push(attachT);
      this.col.push(r * tint, g * tint, bl * tint);
    }
  }
  leaf(attachT: number, side: 1 | -1, len: number, color: string, rise = 0.45) {
    const L = len * side * (1 - rise * 0.35);
    const tip = [L, len * rise, 0.01];
    const up = [L * 0.3, len * (rise * 0.62 + 0.08), 0.005];
    const dn = [L * 0.55, len * rise * 0.3, 0.005];
    this.tri([0, 0, 0], up, tip, attachT, color);
    this.tri([0, 0, 0], tip, dn, attachT, color, 0.8);
  }
  sunflowerHead(p: MeadowPalette) {
    const petals = 18;
    const ring = (count: number, r0: number, r1: number, half: number, z: number, color: string, rot: number, tint: number) => {
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2 + rot;
        const ca = Math.cos(a), sa = Math.sin(a);
        const px = -sa, py = ca;
        const inner = [ca * r0, sa * r0];
        const mid = r0 + (r1 - r0) * 0.32;
        const l = [ca * mid + px * half, sa * mid + py * half, z];
        const r = [ca * mid - px * half, sa * mid - py * half, z];
        const tip = [ca * r1, sa * r1, z];
        this.tri([inner[0], inner[1], z], r, l, 1, color, tint);
        this.tri(l, r, tip, 1, color, tint * 1.08);
      }
    };
    ring(petals, 0.03, 0.112, 0.015, 0.0, p.petalBack, Math.PI / petals, 0.9);
    ring(petals, 0.03, 0.1, 0.014, 0.006, p.petal, 0, 1);
    const seg = 20;
    for (let i = 0; i < seg; i++) {
      const a0 = (i / seg) * Math.PI * 2;
      const a1 = ((i + 1) / seg) * Math.PI * 2;
      this.tri([0, 0, 0.013], [Math.cos(a0) * 0.042, Math.sin(a0) * 0.042, 0.012], [Math.cos(a1) * 0.042, Math.sin(a1) * 0.042, 0.012], 1, p.disc, 1.25);
      this.tri([0, 0, 0.014], [Math.cos(a0) * 0.03, Math.sin(a0) * 0.03, 0.014], [Math.cos(a1) * 0.03, Math.sin(a1) * 0.03, 0.014], 1, p.disc, 0.8);
    }
  }
  build() {
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('aT', new THREE.Float32BufferAttribute(this.t, 1));
    g.setAttribute('aColor', new THREE.Float32BufferAttribute(this.col, 3));
    return g;
  }
}

function addStem(b: PlantBuilder, width: number, color: string, segs = 7) {
  for (let i = 0; i < segs; i++) {
    const t0 = i / segs, t1 = (i + 1) / segs;
    const w0 = width * (1 - t0 * 0.4), w1 = width * (1 - t1 * 0.4);
    const [r, g, bl] = hex(color);
    const verts: [number, number][] = [
      [-w0, t0], [w0, t0], [-w1, t1],
      [w0, t0], [w1, t1], [-w1, t1],
    ];
    for (const [x, t] of verts) {
      b.pos.push(x, 0, 0);
      b.t.push(t);
      b.col.push(r, g, bl);
    }
  }
}

function createSunflowerGeometry(p: MeadowPalette) {
  const b = new PlantBuilder();
  addStem(b, 0.011, p.stem);
  b.leaf(0.32, 1, 0.13, p.leaf);
  b.leaf(0.5, -1, 0.12, p.leaf);
  b.leaf(0.68, 1, 0.09, p.leaf);
  b.sunflowerHead(p);
  return b.build();
}

function createSprigGeometry(p: MeadowPalette) {
  const b = new PlantBuilder();
  addStem(b, 0.006, p.sprig);
  for (let i = 0; i < 9; i++) {
    const t = 0.35 + i * 0.075;
    const len = 0.06 * (1 - i * 0.07);
    b.leaf(t, 1, len, p.sprig, 0.95);
    b.leaf(Math.min(t + 0.03, 1), -1, len, p.sprig, 0.95);
  }
  return b.build();
}

type Field = { zNear: number; zFar: number };

const visibleHalfWidth = (camera: THREE.PerspectiveCamera, z: number) =>
  (camera.position.z - z) * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect * 1.08 + 0.4;

function gauss() {
  return (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;
}

function scatterGrass(geo: THREE.InstancedBufferGeometry, count: number, camera: THREE.PerspectiveCamera, field: Field, tuftiness: number) {
  const offsets = new Float32Array(count * 3);
  const angles = new Float32Array(count);
  const heights = new Float32Array(count);
  const widths = new Float32Array(count);
  const rands = new Float32Array(count);

  const tufts: { x: number; z: number; h: number; r: number }[] = [];
  const tuftCount = Math.round(25 + camera.aspect * 14);
  for (let i = 0; i < tuftCount; i++) {
    const z = THREE.MathUtils.lerp(field.zNear, field.zFar, Math.pow(Math.random(), 0.9));
    const half = visibleHalfWidth(camera, z);
    tufts.push({ x: (Math.random() * 2 - 1) * half, z, h: 0.5 + Math.random() * 0.9, r: 0.2 + Math.random() * 0.3 });
  }

  for (let i = 0; i < count; i++) {
    let x: number, z: number, h: number;
    let w = 0.018 + Math.random() * 0.018;
    if (Math.random() < 0.25 + tuftiness * 0.3) {
      const tf = tufts[(Math.random() * tufts.length) | 0];
      x = tf.x + gauss() * tf.r;
      z = tf.z + gauss() * tf.r * 0.7;
      const fall = 1 - Math.min(1, Math.hypot(x - tf.x, z - tf.z) / (tf.r * 1.6));
      h = (0.2 + Math.random() * 0.2) * (1 + tuftiness * tf.h * fall * 1.3);
    } else {
      const u = Math.pow(Math.random(), 0.8);
      z = THREE.MathUtils.lerp(field.zNear, field.zFar, u);
      x = (Math.random() * 2 - 1) * visibleHalfWidth(camera, z);
      h = 0.16 + Math.random() * 0.2 * (1 - tuftiness * 0.3);
      if (Math.random() < 0.18 * tuftiness) {
        h *= 0.55;
        w = 0.04 + Math.random() * 0.03;
      }
    }
    offsets.set([x, 0, z], i * 3);
    angles[i] = Math.random() * Math.PI * 2;
    heights[i] = h;
    widths[i] = w;
    rands[i] = Math.random();
  }

  geo.setAttribute('aOffset', new THREE.InstancedBufferAttribute(offsets, 3));
  geo.setAttribute('aAngle', new THREE.InstancedBufferAttribute(angles, 1));
  geo.setAttribute('aHeight', new THREE.InstancedBufferAttribute(heights, 1));
  geo.setAttribute('aWidth', new THREE.InstancedBufferAttribute(widths, 1));
  geo.setAttribute('aRand', new THREE.InstancedBufferAttribute(rands, 1));
  geo.instanceCount = count;
}

function scatterPlants(
  geo: THREE.InstancedBufferGeometry,
  count: number,
  camera: THREE.PerspectiveCamera,
  zRange: [number, number],
  height: [number, number],
  scale: [number, number],
  yaw: number,
) {
  const offsets = new Float32Array(count * 3);
  const heights = new Float32Array(count);
  const scales = new Float32Array(count);
  const yaws = new Float32Array(count);
  const rands = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const z = THREE.MathUtils.lerp(zRange[0], zRange[1], Math.random());
    const half = visibleHalfWidth(camera, z) * 0.95;
    const x = ((i + 0.2 + Math.random() * 0.6) / count) * 2 * half - half;
    offsets.set([x, 0, z], i * 3);
    heights[i] = THREE.MathUtils.lerp(height[0], height[1], Math.random());
    scales[i] = THREE.MathUtils.lerp(scale[0], scale[1], Math.random());
    yaws[i] = (Math.random() * 2 - 1) * yaw;
    rands[i] = Math.random();
  }
  geo.setAttribute('aOffset', new THREE.InstancedBufferAttribute(offsets, 3));
  geo.setAttribute('aHeight', new THREE.InstancedBufferAttribute(heights, 1));
  geo.setAttribute('aScale', new THREE.InstancedBufferAttribute(scales, 1));
  geo.setAttribute('aYaw', new THREE.InstancedBufferAttribute(yaws, 1));
  geo.setAttribute('aRand', new THREE.InstancedBufferAttribute(rands, 1));
  geo.instanceCount = count;
}

export default function Meadow({
  background = '#ffffff',
  palette = PALETTES.fresh,
  bladeCount = 80000,
  flowerCount = 0,
  sprigCount = 0,
  cursorRadius = 0.7,
  windStrength = 0.75,
  tuftiness = 0.3,
  ground: showGround = true,
  grassDepth,
  quality = 'full',
  className,
  style,
}: MeadowProps) {
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const light = quality === 'light';
    const renderer = new THREE.WebGLRenderer({
      antialias: !light,
      alpha: true,
      // Only a full-page meadow is worth waking a laptop's discrete card for.
      powerPreference: light ? 'default' : 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, light ? 1.25 : 2));
    renderer.setClearColor(0x000000, 0);
    Object.assign(renderer.domElement.style, { width: '100%', height: '100%', display: 'block' });
    wrap.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(30, 1, 0.05, 40);
    camera.position.set(0, 0.78, 4.4);
    camera.lookAt(0, 0.42, 0);

    const field: Field = { zNear: 2.9, zFar: -6 };
    const fogNear = 4.5;
    const fogFar = 10.5;
    const fog = vec3(background);

    const SIM_W = 512;
    const SIM_H = 128;
    const FIELD_Z: [number, number] = [-1.2, 3.3];
    const rtOpts = {
      type: THREE.HalfFloatType,
      format: THREE.RGBAFormat,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      wrapS: THREE.ClampToEdgeWrapping,
      wrapT: THREE.ClampToEdgeWrapping,
      depthBuffer: false,
      stencilBuffer: false,
    } as const;
    let rtA = new THREE.WebGLRenderTarget(SIM_W, SIM_H, rtOpts);
    let rtB = new THREE.WebGLRenderTarget(SIM_W, SIM_H, rtOpts);
    for (const rt of [rtA, rtB]) {
      renderer.setRenderTarget(rt);
      renderer.clear();
    }
    renderer.setRenderTarget(null);
    const fieldMin = new THREE.Vector2(-8, FIELD_Z[0]);
    const fieldSize = new THREE.Vector2(16, FIELD_Z[1] - FIELD_Z[0]);
    const simMat = new THREE.ShaderMaterial({
      vertexShader: simVertex,
      fragmentShader: simFragment,
      uniforms: {
        uPrev: { value: rtA.texture },
        uTexel: { value: new THREE.Vector2(1 / SIM_W, 1 / SIM_H) },
        uFieldMin: { value: fieldMin },
        uFieldSize: { value: fieldSize },
        uA: { value: new THREE.Vector2(0, 100) },
        uB: { value: new THREE.Vector2(0, 100) },
        uVel: { value: new THREE.Vector2() },
        uActive: { value: 0 },
        uRadius: { value: cursorRadius },
        uDt: { value: 1 / 120 },
        uK: { value: 34 },
        uC: { value: 3.6 },
      },
      depthTest: false,
      depthWrite: false,
    });
    const simScene = new THREE.Scene();
    simScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), simMat));
    const simCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    const shared = {
      uTime: { value: 0 },
      uField: { value: rtA.texture },
      uFieldMin: { value: fieldMin },
      uFieldSize: { value: fieldSize },
      uWindDir: { value: new THREE.Vector2(1, 0.35).normalize() },
      uWind: { value: windStrength * (reduced ? 0.3 : 1) },
      uFog: { value: fog },
      uFogNear: { value: fogNear },
      uFogFar: { value: fogFar },
    };

    const groundMat = new THREE.ShaderMaterial({
      vertexShader: groundVertex,
      fragmentShader: groundFragment,
      uniforms: { uColor: { value: vec3(palette.ground) }, uFog: shared.uFog, uFogNear: shared.uFogNear, uFogFar: shared.uFogFar },
    });
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(80, 30), groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.z = -8;
    if (showGround) scene.add(ground);

    const grassGeo = createBladeGeometry(5);
    const grassMat = new THREE.ShaderMaterial({
      vertexShader: grassVertex,
      fragmentShader: grassFragment,
      side: THREE.DoubleSide,
      uniforms: {
        ...shared,
        uBase: { value: vec3(palette.base) },
        uMid: { value: vec3(palette.mid) },
        uTip: { value: vec3(palette.tip) },
        uDry: { value: vec3(palette.dry) },
        uLight: { value: new THREE.Vector3(0.35, 0.85, 0.4).normalize() },
      },
    });
    const grass = new THREE.Mesh(grassGeo, grassMat);
    grass.frustumCulled = false;
    scene.add(grass);

    const plantMat = (stiffness: number) =>
      new THREE.ShaderMaterial({
        vertexShader: plantVertex,
        fragmentShader: plantFragment,
        side: THREE.DoubleSide,
        uniforms: { ...shared, uStiffness: { value: stiffness } },
      });
    const flowerGeo = createSunflowerGeometry(palette);
    const flowerMat = plantMat(0.55);
    const flowers = new THREE.Mesh(flowerGeo, flowerMat);
    flowers.frustumCulled = false;
    const sprigGeo = createSprigGeometry(palette);
    const sprigMat = plantMat(0.8);
    const sprigs = new THREE.Mesh(sprigGeo, sprigMat);
    sprigs.frustumCulled = false;
    if (flowerCount > 0) scene.add(flowers);
    if (sprigCount > 0) scene.add(sprigs);

    let lastAspect = 0;
    const resize = () => {
      const { width, height } = wrap.getBoundingClientRect();
      if (!width || !height) return;
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      if (Math.abs(camera.aspect - lastAspect) > 0.15) {
        lastAspect = camera.aspect;
        const xr = visibleHalfWidth(camera, FIELD_Z[0]);
        fieldMin.set(-xr, FIELD_Z[0]);
        fieldSize.set(xr * 2, FIELD_Z[1] - FIELD_Z[0]);
        const small = width < 768;
        const gField = grassDepth ? { zNear: grassDepth[1], zFar: grassDepth[0] } : field;
        scatterGrass(grassGeo, Math.round(bladeCount * (small ? 0.45 : 1)), camera, gField, tuftiness);
        const fc = Math.max(1, Math.round(flowerCount * (small ? 0.5 : 1)));
        const sc = Math.max(1, Math.round(sprigCount * (small ? 0.5 : 1)));
        scatterPlants(flowerGeo, fc, camera, [1.3, 2.5], [0.3, 0.46], [1.25, 1.7], 0.35);
        scatterPlants(sprigGeo, sc, camera, [0.0, 2.6], [0.35, 0.7], [1.0, 1.4], Math.PI);
      }
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(wrap);

    const CURSOR_Z = 1.9;
    const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -CURSOR_Z);
    const raycaster = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    const hit = new THREE.Vector3();
    const target = new THREE.Vector3();
    const smooth = new THREE.Vector3(0, 0, 100);
    const prev = new THREE.Vector3(0, 0, 100);
    const vel = new THREE.Vector2();
    let active = false;
    let strength = 0;
    let simAcc = 0;
    const STEP = 1 / 120;

    const onMove = (e: PointerEvent) => {
      const r = wrap.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY > r.bottom || e.clientY < r.top - 40) {
        active = false;
        return;
      }
      ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      raycaster.setFromCamera(ndc, camera);
      const p = raycaster.ray.intersectPlane(plane, hit);
      if (p && p.y < 1.0) {
        p.y = 0;
        if (!active || strength < 0.05) { smooth.copy(p); prev.copy(p); }
        target.copy(p);
        active = true;
      } else active = false;
    };
    const onLeave = () => { active = false; };
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerdown', onMove, { passive: true });
    document.addEventListener('pointerleave', onLeave);

    let visible = true;
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { rootMargin: '100px' });
    io.observe(wrap);

    let last = performance.now();
    let raf = 0;
    let drawn = -Infinity;
    const minFrame = light ? 1000 / 30 : 0;
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (!visible || now - drawn < minFrame) return;
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      drawn = now;
      shared.uTime.value += dt * (reduced ? 0.4 : 1);

      strength = THREE.MathUtils.damp(strength, active ? 1 : 0, active ? 18 : 10, dt);
      prev.copy(smooth);
      if (active) smooth.lerp(target, 1 - Math.exp(-30 * dt));
      const vx = (smooth.x - prev.x) / Math.max(dt, 1e-3);
      const vz = (smooth.z - prev.z) / Math.max(dt, 1e-3);
      vel.x = THREE.MathUtils.damp(vel.x, THREE.MathUtils.clamp(vx, -6, 6), 10, dt);
      vel.y = THREE.MathUtils.damp(vel.y, THREE.MathUtils.clamp(vz, -6, 6), 10, dt);

      simAcc = Math.min(simAcc + dt, STEP * 6);
      // Nothing is touching the grass and it has stopped swaying back: the
      // field is already where it will stay, so leave it alone this frame.
      const settled = strength < 0.002 && Math.abs(vel.x) < 0.01 && Math.abs(vel.y) < 0.01;
      const steps = settled ? 0 : Math.floor(simAcc / STEP);
      const u = simMat.uniforms;
      u.uVel.value.copy(vel);
      u.uActive.value = strength;
      for (let i = 0; i < steps; i++) {
        const a = i / steps, b = (i + 1) / steps;
        u.uA.value.set(prev.x + (smooth.x - prev.x) * a, prev.z + (smooth.z - prev.z) * a);
        u.uB.value.set(prev.x + (smooth.x - prev.x) * b, prev.z + (smooth.z - prev.z) * b);
        u.uPrev.value = rtA.texture;
        renderer.setRenderTarget(rtB);
        renderer.render(simScene, simCam);
        [rtA, rtB] = [rtB, rtA];
      }
      simAcc -= steps * STEP;
      renderer.setRenderTarget(null);
      shared.uField.value = rtA.texture;

      renderer.render(scene, camera);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onMove);
      document.removeEventListener('pointerleave', onLeave);
      [grassGeo, flowerGeo, sprigGeo, ground.geometry].forEach((g) => g.dispose());
      [grassMat, flowerMat, sprigMat, groundMat, simMat].forEach((m) => m.dispose());
      rtA.dispose();
      rtB.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [background, palette, bladeCount, flowerCount, sprigCount, cursorRadius, windStrength, tuftiness, showGround, quality, grassDepth?.[0], grassDepth?.[1]]);

  return <div ref={wrapRef} aria-hidden className={className} style={{ position: 'absolute', inset: 0, ...style }} />;
}
