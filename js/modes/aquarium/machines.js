// โมเดล 3 มิติของตัวช่วยเก็บเหรียญและเครื่องให้อาหาร สร้างจากรูปทรงล้วน ไม่มีไฟล์โมเดล
// หัวหันไปทาง +x (ปูหันหน้าเข้าหาผู้เล่น) เท้าอยู่ที่ y = 0 ยาวราว 1 หน่วย
import * as T from '../../../vendor/three.module.min.js';
import { COMMON } from './shaders.js';
import { SHOW_KINDS } from './shows.js';

const V = `uniform float uWob; varying vec3 vP,vN,vL; varying vec2 vUv;
void main(){ vec3 p=position; float k=max(0.,.42-p.y); p.x+=sin(uWob+p.y*9.+p.z*4.)*k*.22*step(.0001,uWob); p.z+=cos(uWob*.8+p.y*8.+p.x*4.)*k*.18*step(.0001,uWob);
 vL=position; vUv=uv; vec4 w=modelMatrix*vec4(p,1.); vP=w.xyz; vN=mat3(modelMatrix)*normal; gl_Position=projectionMatrix*viewMatrix*w; }`;
const F = COMMON + `uniform vec3 uA,uB; uniform float uPat,uShine,uGlow; varying vec3 vP,vN,vL; varying vec2 vUv;
void main(){
  vec3 n=normalize(vN), v=normalize(vec3(0.,uH*.5,uH*1.6)-vP), a=uA;
  if(uPat>2.5){ vec2 q=vUv*vec2(26.,11.); q.x+=floor(q.y)*.5; vec2 c=fract(q)-.5; float r=length(c); a=mix(uB,uA*(.75+.5*h21(floor(q))),smoothstep(.52,.36,r)); n=normalize(n+vec3(c.x,-c.y,0.)*.9*step(r,.5)); }
  else if(uPat>1.5) a=mix(uA,uB,smoothstep(.35,.65,.5+.5*sin(vUv.x*95.+n3(vL*14.)*3.))*(.55+.45*n3(vL*30.)));
  else if(uPat>.5){ float f=fbm3(vL*11.); a=mix(uA,uB,smoothstep(.42,.62,f)); n=normalize(n+(vec3(n3(vL*38.),n3(vL*38.+9.),n3(vL*38.+5.))-.5)*.35); }
  a=pow(a,vec3(2.2));
  float w=clamp(dot(n,normalize(vec3(.18,1.,.5)))*.6+.4,0.,1.);
  float s=pow(max(dot(n,normalize(v+normalize(vec3(.15,1.,.35)))),0.),mix(12.,90.,uShine)), rim=pow(1.-abs(dot(n,v)),3.);
  vec3 c=a*(vec3(.26,.34,.36)+vec3(1.,.97,.9)*w*1.05*lamp(vP)+caustic(vP)*(.2+.8*max(n.y,0.))*.7)+vec3(.85,.97,1.)*(s*uShine*1.1+rim*.10*uShine);
  c+=a*uGlow*(1.6+.5*sin(uT*3.));
  gl_FragColor=vec4(tone(underwater(c,vP)),1.);
}`;

const col = (h) => new T.Vector3(((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255);
const curve = (...p) => new T.CatmullRomCurve3(p.map((a) => new T.Vector3(...a)));
/** ท่อเรียวตามเส้นโค้ง */
function limb(c, r0, r1, seg = 14, rad = 8) {
  const g = new T.TubeGeometry(c, seg, 1, rad), p = g.attributes.position, o = new T.Vector3(), q = new T.Vector3();
  for (let i = 0; i <= seg; i++) { c.getPointAt(i / seg, o); const r = r0 + (r1 - r0) * (i / seg); for (let j = 0; j <= rad; j++) { const k = i * (rad + 1) + j; q.fromBufferAttribute(p, k).sub(o).multiplyScalar(r).add(o); p.setXYZ(k, q.x, q.y, q.z); } }
  return g;
}
const box = (w, h, d, r) => { const s = new T.Shape(), x = w / 2 - r, y = h / 2 - r; s.absarc(x, y, r, 0, Math.PI / 2); s.absarc(-x, y, r, Math.PI / 2, Math.PI); s.absarc(-x, -y, r, Math.PI, Math.PI * 1.5); s.absarc(x, -y, r, Math.PI * 1.5, Math.PI * 2); const b = Math.min(r * 0.6, d * 0.2); return new T.ExtrudeGeometry(s, { depth: d - b * 2, bevelSize: b, bevelThickness: b, bevelSegments: 4, curveSegments: 8 }).translate(0, 0, -d / 2 + b); };

function shell() {
  const N = 110, M = 18, pos = [], uv = [], idx = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N, a = t * Math.PI * 5.2 - 0.5, R = 0.028 * Math.exp(t * 2.32), r = R * 0.62 + 0.012;
    for (let j = 0; j <= M; j++) { const b = (j / M) * 6.2832, q = R + Math.cos(b) * r; pos.push(-Math.cos(a) * q, Math.sin(a) * q, Math.sin(b) * r * 1.25); uv.push(t, j / M); }
  }
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const k = i * (M + 1) + j; idx.push(k, k + 1, k + M + 1, k + 1, k + M + 2, k + M + 1); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

export function makeMachine(kind, U) {
  const root = new T.Group(), wob = { value: 0 }, own = [];
  const m = (a, { b = a, pat = 0, shine = 0.4, glow = 0 } = {}) => { const x = new T.ShaderMaterial({ vertexShader: V, fragmentShader: F, side: T.DoubleSide, uniforms: { ...U, uWob: wob, uA: { value: col(a) }, uB: { value: col(b) }, uPat: { value: pat }, uShine: { value: shine }, uGlow: { value: glow } } }); own.push(x); return x; };
  const add = (g, mat, x = 0, y = 0, z = 0, to = root) => { const o = new T.Mesh(g, mat); o.position.set(x, y, z); o.frustumCulled = false; to.add(o); return o; };
  const ball = (r, mat, x, y, z, sx = 1, sy = 1, sz = 1, to = root) => { const o = add(new T.SphereGeometry(r, 28, 20), mat, x, y, z, to); o.scale.set(sx, sy, sz); return o; };
  const part = (x, y, z) => { const g = new T.Group(); g.position.set(x, y, z); root.add(g); return g; };
  const eye = (x, y, z, r, fx, fz, to = root) => { ball(r, m(0xffffff, { shine: 0.9 }), x, y, z, 1, 1, 1, to); ball(r * 0.62, m(0x14181c, { shine: 1 }), x + fx * r * 0.52, y, z + fz * r * 0.52, 1, 1, 1, to); };
  let animate = () => {};

  if (SHOW_KINDS[kind]) animate = SHOW_KINDS[kind]({ m, add, ball, part, box, limb, curve });
  else if (kind === 'snail') {
    const skin = m(0xc9a56f, { b: 0x94713f, pat: 1, shine: 0.55 });
    ball(1, skin, -0.03, 0.07, 0, 0.52, 0.085, 0.17);
    add(limb(curve([0.2, 0.08, 0], [0.38, 0.12, 0], [0.47, 0.24, 0]), 0.13, 0.105), skin); ball(0.112, skin, 0.475, 0.255, 0);
    const head = part(0.49, 0.32, 0);
    for (const s of [-1, 1]) { add(limb(curve([0, 0, s * 0.05], [0.04, 0.1, s * 0.09], [0.07, 0.19, s * 0.11]), 0.026, 0.017), skin, 0, 0, 0, head); eye(0.075, 0.215, s * 0.115, 0.045, 1, s * 0.4, head); add(limb(curve([0.06, -0.06, s * 0.05], [0.12, -0.07, s * 0.07]), 0.018, 0.01), skin, 0, 0, 0, head); }
    const sh = add(shell(), m(0xe9b26a, { b: 0x7a3517, pat: 2, shine: 0.75 }), -0.08, 0.40, 0); sh.scale.setScalar(1.05);
    animate = (p) => { sh.rotation.z = Math.sin(p) * 0.05; head.rotation.z = Math.sin(p * 0.7) * 0.1; };
  } else if (kind === 'crab') {
    const red = m(0xe2502b, { b: 0xa92a17, pat: 1, shine: 0.6 }), pale = m(0xf0a06a, { b: 0xe2502b, pat: 1, shine: 0.5 }), legs = [];
    ball(1, red, 0, 0.29, 0, 0.36, 0.17, 0.25); ball(1, pale, 0, 0.245, 0.02, 0.33, 0.13, 0.235);
    for (const s of [-1, 1]) {
      add(limb(curve([s * 0.09, 0.36, 0.2], [s * 0.11, 0.5, 0.25]), 0.022, 0.018), red); eye(s * 0.112, 0.535, 0.258, 0.05, 0, 1);
      for (let i = 0; i < 4; i++) { const g = part(s * 0.27, 0.25, 0.1 - i * 0.1), z = -i * 0.035; add(limb(curve([0, 0, 0], [s * 0.17, 0.12, z], [s * 0.27, 0.04, z * 2], [s * 0.33, -0.25, z * 2.5]), 0.038, 0.012), red, 0, 0, 0, g); legs.push([g, s, i]); }
      const arm = part(s * 0.25, 0.27, 0.16); add(limb(curve([0, 0, 0], [s * 0.15, 0.02, 0.1], [s * 0.19, 0.09, 0.19]), 0.045, 0.05), red, 0, 0, 0, arm);
      const c = new T.Group(); c.position.set(s * 0.19, 0.12, 0.21); arm.add(c); ball(0.095, red, 0, 0.03, 0, 0.95, 1.1, 0.7, c);
      add(limb(curve([s * 0.05, 0.08, 0], [s * 0.095, 0.19, 0.01], [s * 0.02, 0.29, 0.02]), 0.052, 0.008), red, 0, 0, 0, c); const pin = add(limb(curve([-s * 0.05, 0.08, 0], [-s * 0.075, 0.17, 0.01], [-s * 0.01, 0.255, 0.02]), 0.036, 0.008), pale, 0, 0, 0, c); legs.push([pin, s, 9]);
    }
    add(limb(curve([-0.07, 0.245, 0.247], [0, 0.222, 0.26], [0.07, 0.245, 0.247]), 0.011, 0.011), m(0x5a160c));
    animate = (p, go) => { for (const [g, s, i] of legs) { if (i === 9) g.rotation.z = s * (0.12 + 0.12 * Math.sin(p * 0.5)); else { g.rotation.z = s * Math.max(0, Math.sin(p + i * 1.7)) * 0.35 * go; g.rotation.y = Math.cos(p + i * 1.7) * 0.25 * go; } } };
  } else if (kind === 'robot') {
    const yel = m(0xffc21f, { shine: 0.85 }), dark = m(0x2a3338, { shine: 0.35 }), steel = m(0xaebcc4, { shine: 1 }), glow = m(0x4fe3ff, { shine: 1, glow: 1 }), wheels = [];
    add(box(0.62, 0.34, 0.36, 0.11), yel, -0.04, 0.4, 0); add(box(0.4, 0.05, 0.375, 0.02), dark, -0.06, 0.32, 0);
    for (const s of [-1, 1]) { add(box(0.78, 0.25, 0.13, 0.12), dark, -0.04, 0.135, s * 0.23); for (const x of [-0.29, -0.04, 0.21]) { const w = add(new T.CylinderGeometry(0.075, 0.075, 0.15, 6).rotateX(Math.PI / 2), steel, x, 0.135, s * 0.235); wheels.push(w); } }
    const head = part(0.02, 0.62, 0); add(box(0.36, 0.23, 0.3, 0.09), yel, 0, 0.05, 0, head); add(new T.CylinderGeometry(0.075, 0.09, 0.1, 20), dark, 0, -0.09, 0, head);
    for (const s of [-1, 1]) { ball(0.088, dark, 0.18, 0.06, s * 0.082, 0.7, 1, 1, head); ball(0.062, glow, 0.212, 0.06, s * 0.084, 0.7, 1, 1, head); }
    add(limb(curve([-0.08, 0.15, 0], [-0.1, 0.32, 0]), 0.012, 0.01), steel, 0, 0, 0, head); ball(0.035, m(0xff4a3a, { glow: 1.2 }), -0.1, 0.33, 0, 1, 1, 1, head);
    const arm = part(0.24, 0.33, 0); add(limb(curve([0, 0, 0], [0.13, 0.05, 0], [0.24, -0.06, 0]), 0.035, 0.03), steel, 0, 0, 0, arm);
    add(new T.TorusGeometry(0.095, 0.036, 12, 24, Math.PI).rotateX(-Math.PI / 2).rotateY(-Math.PI / 2), m(0xe23b2e, { shine: 0.8 }), 0.33, -0.09, 0, arm); for (const s of [-1, 1]) add(new T.CylinderGeometry(0.037, 0.037, 0.07, 14).rotateZ(Math.PI / 2), steel, 0.36, -0.09, s * 0.095, arm);
    animate = (p, go) => { for (const w of wheels) w.rotation.z = -p * 1.5; head.rotation.y = Math.sin(p * 0.35) * 0.35 * (1 - go * 0.6); arm.rotation.z = Math.sin(p * 0.6) * 0.1; };
  } else if (kind === 'octopus') {
    const sk = m(0xb45ad0, { b: 0x7d36a8, pat: 1, shine: 0.65 }), pale = m(0xf0b8dc, { shine: 0.5 });
    const top = part(0, 0.62, 0); ball(1, sk, -0.05, 0.09, 0, 0.27, 0.3, 0.25, top).rotation.z = 0.25; ball(1, sk, 0.05, -0.1, 0, 0.2, 0.17, 0.21, top);
    for (const s of [-1, 1]) eye(0.155, -0.02, s * 0.125, 0.07, 0.8, s * 0.6, top);
    for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283 + 0.2, c = Math.cos(a), z = Math.sin(a), k = 0.9 + 0.2 * (i % 2); add(limb(curve([c * 0.1, 0.5, z * 0.1], [c * 0.26 * k, 0.34, z * 0.26 * k], [c * 0.3 * k, 0.12, z * 0.3 * k], [c * 0.44 * k, 0.02 + 0.03 * (i % 3), z * 0.42 * k], [c * 0.5 * k, 0.12, z * 0.46 * k]), 0.078, 0.014, 26, 10), i % 2 ? sk : m(0xc06ad8, { b: 0x8d40b6, pat: 1, shine: 0.65 })); }
    ball(0.03, pale, 0.255, -0.115, 0, 0.5, 0.8, 1, top);
    animate = (p) => { wob.value = p + 1; const k = Math.sin(p) * 0.05; top.scale.set(1 + k, 1 - k, 1 + k); };
  } else { // feeder1..3: แขวนลงมาจากผิวน้ำ จุด 0,0 คือผิวน้ำ
    const n = +kind.slice(-1), body = m([0, 0xff7a1a, 0x2b7de0, 0x2a3338][n], { shine: 0.8 }), trim = m([0, 0xffd9a8, 0xd9e6ee, 0xffc21f][n], { shine: 1 }), food = m(0xc98a4a, { b: 0x4a2a12, pat: 3, shine: 0.35 });
    const R = [0, 0.15, 0.18, 0.21][n], h = [0, 0.3, 0.36, 0.42][n], cyl = (a, b, H, y, mat, s = 32) => add(new T.CylinderGeometry(a, b, H, s), mat, 0, y, 0);
    cyl(R * 1.18, R * 1.18, 0.1, -0.03, body); cyl(R * 1.22, R * 1.22, 0.025, -0.085, trim); cyl(R, R, h, -0.09 - h / 2, food);
    for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.785; add(new T.CylinderGeometry(0.014, 0.014, h, 8), trim, Math.cos(a) * R * 1.06, -0.09 - h / 2, Math.sin(a) * R * 1.06); }
    cyl(R * 1.15, R * 1.15, 0.05, -0.1 - h, body); const cone = cyl(R * 1.05, 0.055, 0.12, -0.18 - h, body); cyl(0.06, 0.06, 0.05, -0.255 - h, trim, 20);
    if (n > 1) { const pad = add(box(0.2, 0.13, 0.05, 0.03), m(0x14181c, { shine: 0.9 }), 0, -0.09 - h * 0.45, R + 0.02); for (let i = 0; i < n + 1; i++) add(box(0.028, 0.03 + 0.018 * i, 0.02, 0.008), m(n > 2 ? 0x7dff9a : 0x4fe3ff, { glow: 1 }), -0.05 + i * 0.036, pad.position.y - 0.03 + 0.009 * i, R + 0.05); }
    if (n > 2) ball(0.03, m(0x7dff9a, { glow: 1.3 }), 0, -0.03, R * 1.18);
    animate = (p, go) => { cone.rotation.y = p; cone.scale.setScalar(1 + go * 0.12); };
  }
  return { root, animate, dispose() { root.traverse((o) => o.geometry?.dispose()); own.forEach((x) => x.dispose()); } };
}
