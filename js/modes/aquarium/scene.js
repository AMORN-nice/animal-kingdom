// ตู้ปลา 3 มิติ: สร้างฉาก น้ำ แสง และวาดปลาที่เด็กวาด ไม่รู้กติกาเกม รับตำแหน่งจากผู้เรียกอย่างเดียว
import * as T from '../../../vendor/three.module.min.js';
import { puff } from '../../core/sticker.js';
import * as S from './shaders.js';
import { makeMachine } from './machines.js';
import { layout, bladeGeometry, rockGeometry, branchGeometry, noise, rng } from './plants.js';

const FOV = 36, MAXB = 240, MAXC = 48, MAXP = 80, MAXS = 220;

function grainTexture() {
  const n = 512, c = document.createElement('canvas'); c.width = c.height = n;
  const x = c.getContext('2d'), im = x.createImageData(n, n), r = rng(3), pal = [[214, 192, 156], [196, 170, 132], [228, 212, 184], [172, 142, 104], [205, 186, 158], [148, 122, 94], [236, 226, 206]];
  for (let i = 0; i < n * n; i++) im.data[i * 4 + 3] = 255;
  // เม็ดทรายซ้อนกันจริง ๆ แต่ละเม็ดมีด้านสว่างและเงา
  x.fillStyle = 'rgb(120,98,72)'; x.fillRect(0, 0, n, n);
  for (let i = 0; i < 26000; i++) {
    const p = pal[(r() * pal.length) | 0], k = 0.78 + r() * 0.3, s = 1.1 + r() * r() * 2.6, X = r() * n, Y = r() * n;
    for (const ox of X < 5 ? [0, n] : X > n - 5 ? [0, -n] : [0]) for (const oy of Y < 5 ? [0, n] : Y > n - 5 ? [0, -n] : [0]) {
      x.fillStyle = 'rgba(50,36,24,.35)'; x.fillRect(X + ox - s * 0.4, Y + oy + s * 0.25, s * 1.1, s * 0.6);
      x.fillStyle = `rgb(${p[0] * k},${p[1] * k},${p[2] * k})`; x.beginPath(); x.ellipse(X + ox, Y + oy, s, s * 0.75, r() * 3, 0, 7); x.fill();
    }
  }
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; return t;
}

function artGeometry(canvas, amount, bottom) {
  const { nx, ny, z, solid } = puff(canvas, amount), W = nx + 1, H = ny + 1, asp = canvas.height / canvas.width, pos = [], nor = [], uv = [], idx = [];
  const Z = (i, j) => (i < 0 || j < 0 || i > nx || j > ny ? 0 : z[j * W + i]);
  for (const s of [1, -1]) for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    pos.push(i / nx - 0.5, (bottom ? 1 - j / ny : 0.5 - j / ny) * asp, s * (Z(i, j) + 0.004));
    const n = new T.Vector3(-(Z(i + 1, j) - Z(i - 1, j)) * nx * 0.5, ((Z(i, j + 1) - Z(i, j - 1)) * ny * 0.5) / asp, 1).normalize(); nor.push(n.x, n.y, n.z * s);
    uv.push(i / nx, 1 - j / ny);
  }
  const near = (i, j) => { for (let v = -1; v <= 2; v++) for (let u = -1; u <= 2; u++) { const a = i + u, b = j + v; if (a >= 0 && b >= 0 && a < W && b < H && solid[b * W + a]) return true; } return false; };
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) if (near(i, j)) {
    const a = j * W + i, o = W * H; idx.push(a, a + W, a + 1, a + 1, a + W, a + W + 1, o + a, o + a + 1, o + a + W, o + a + 1, o + a + W + 1, o + a + W);
  }
  const g = new T.BufferGeometry(); g.setIndex(idx); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  return { g, asp };
}

export function createTank(canvas) {
  let gl; try { gl = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); } catch { throw new Error('เครื่องนี้ไม่รองรับ WebGL 2'); }
  gl.outputColorSpace = T.LinearSRGBColorSpace; gl.autoClear = true;
  const scene = new T.Scene(), world = new T.Group(), cam = new T.PerspectiveCamera(FOV, 1, 0.1, 200), rcam = new T.PerspectiveCamera(FOV, 1, 0.1, 200);
  scene.add(world);
  let dpr = Math.min(2, globalThis.devicePixelRatio || 1), css = { w: 1, h: 1 }, tierIx = 0, size = 4.4, slow = 0, seen = 0, frameNo = 0;
  const dims = { W: 1, H: 1, D: 1, level: 1 };

  const cRT = new T.WebGLRenderTarget(256, 256, { wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, depthBuffer: false });
  const rRT = new T.WebGLRenderTarget(512, 512, { samples: 4 });
  const U = { uT: { value: 0 }, uW: { value: 1 }, uH: { value: 1 }, uD: { value: 1 }, uLevel: { value: 1 }, uCaus: { value: cRT.texture } };
  const grain = grainTexture(), blobs = Array.from({ length: 24 }, () => new T.Vector4()), uBlobs = { value: 0 };
  const mat = (v, f, u = {}, o = {}) => new T.ShaderMaterial({ vertexShader: v, fragmentShader: f, uniforms: { ...U, ...u }, ...o });
  const M = {
    wall: mat(S.FLAT_V, S.WALL_F, { uSide: { value: 0 }, uGreen: { value: 0 }, uGrain: { value: grain } }, { side: T.DoubleSide }),
    glass: mat(S.FLAT_V, S.WALL_F, { uSide: { value: 1 }, uGreen: { value: 0 }, uGrain: { value: grain } }, { side: T.DoubleSide }),
    sand: mat(S.SAND_V, S.SAND_F, { uGrain: { value: grain }, uBlob: { value: blobs }, uBlobs }, { side: T.DoubleSide }),
    cut: mat(S.FLAT_V, S.CUT_F, { uGrain: { value: grain } }),
    plant: mat(S.PLANT_V, S.PLANT_F, {}, { side: T.DoubleSide }),
    surf: mat(S.FLAT_V, S.SURF_F, { uRefl: { value: rRT.texture }, uRM: { value: new T.Matrix4() } }, { side: T.DoubleSide }),
    air: mat(S.FLAT_V, S.AIR_F, {}, { transparent: true, depthTest: false }),
    bub: mat(S.DOT_V, S.BUB_F, { uPx: { value: 1 } }, { transparent: true, depthWrite: false }),
    spark: mat(S.DOT_V, S.SPARK_F, { uPx: { value: 1 } }, { transparent: true, depthWrite: false }),
    dust: mat(S.DOT_V, S.DUST_F, { uPx: { value: 1 } }, { transparent: true, depthWrite: false }),
    coin: mat(S.COIN_V, S.COIN_F), pel: mat(S.COIN_V, S.PEL_F),
  };

  // แผ่นลายแสงใต้น้ำ
  const cScene = new T.Scene(), cCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  cScene.add(new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ vertexShader: 'varying vec2 vUv; void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: S.CAUSTIC_F, uniforms: { uT: U.uT } })));

  const floorY = (x, z) => {
    const { H, W, D } = dims, k = -z / D, u = x / W;
    return H * (0.06 + 0.10 * Math.pow(Math.max(k, 0), 1.15) + 0.035 * k * Math.pow(Math.abs(u) * 2, 2) + 0.016 * (noise(x / H * 3 + 20, 0, z / H * 3 + 20) - 0.5) + 0.006 * (noise(x / H * 11 + 40, 3, z / H * 11 + 40) - 0.5));
  };

  // ฟองอากาศและฝุ่นในน้ำ
  const dots = (n) => { const g = new T.BufferGeometry(); for (const [k, s] of [['position', 3], ['aS', 1], ['aK', 1]]) g.setAttribute(k, new T.BufferAttribute(new Float32Array(n * s), s)); return g; };
  const bub = dots(MAXB), bubs = Array.from({ length: MAXB }, () => ({ s: 0, x: 0, y: 0, z: 0, p: 0, d: 0 })), dust = dots(150);
  const bubM = new T.Points(bub, M.bub), dustM = new T.Points(dust, M.dust); bubM.frustumCulled = dustM.frustumCulled = false; bubM.renderOrder = 6; dustM.renderOrder = 5; scene.add(bubM, dustM);
  let nextB = 0, airT = 0;
  const spawn = (x, y, z, s) => { const b = bubs[nextB]; nextB = (nextB + 1) % MAXB; Object.assign(b, { x, y, z, s, p: Math.random() * 6.28, d: 0 }); };

  // ประกายดาวและลาวา
  const spk = dots(MAXS), spks = Array.from({ length: MAXS }, () => ({ k: 0 })), spkM = new T.Points(spk, M.spark); spkM.frustumCulled = false; spkM.renderOrder = 7; scene.add(spkM); let nextS = 0;
  const spark = (p, r, ember) => { const o = spks[nextS]; nextS = (nextS + 1) % MAXS; const a = Math.random() * 6.28, q = r * Math.sqrt(Math.random()), H = dims.H; Object.assign(o, { x: p.x + Math.cos(a) * q, y: p.y + Math.sin(a) * q * (ember ? 0.2 : 0.7), z: p.z + (ember ? Math.sin(a) * q : r * 0.35), k: 1, ember: !!ember, s: H * (ember ? 0.008 + Math.random() * 0.009 : 0.03 + Math.random() * 0.03), vx: (Math.random() - 0.5) * H * (ember ? 0.16 : 0.02), vy: ember ? H * (0.2 + Math.random() * 0.18) : -H * 0.025 }); };
  function moveSparks(dt) {
    const p = spk.attributes.position, s = spk.attributes.aS, q = spk.attributes.aK;
    spks.forEach((o, i) => { if (o.k > 0) { o.k -= dt / (o.ember ? 1.7 : 1.3); o.x += o.vx * dt; o.y += o.vy * dt; if (o.ember) o.vy -= dims.H * 0.2 * dt; p.setXYZ(i, o.x, o.y, o.z); q.setX(i, Math.max(0.001, Math.min(0.999, o.k)) + (o.ember ? 1 : 0)); } s.setX(i, o.k > 0 ? o.s : 0); });
    p.needsUpdate = s.needsUpdate = q.needsUpdate = true;
  }

  const coinG = new T.LatheGeometry([[0, -0.09], [0.86, -0.09], [0.9, -0.13], [0.97, -0.12], [1, -0.07], [1, 0.07], [0.97, 0.12], [0.9, 0.13], [0.86, 0.09], [0, 0.09]].map((a) => new T.Vector2(...a)), 40).rotateX(Math.PI / 2);
  const coins = new T.InstancedMesh(coinG, M.coin, MAXC), pels = new T.InstancedMesh(new T.SphereGeometry(1, 10, 8), M.pel, MAXP);
  coins.count = pels.count = 0; coins.frustumCulled = pels.frustumCulled = false; scene.add(coins, pels);
  const tmp = new T.Object3D(), v3 = new T.Vector3();

  const fish = new Map(), decor = new Map();
  function art(image, amount, bottom) {
    const { g, asp } = artGeometry(image, amount, bottom), t = new T.CanvasTexture(image); t.anisotropy = 4; t.premultiplyAlpha = true;
    const m = mat(S.ART_V, S.ART_F, { uMap: { value: t }, uPh: { value: 0 }, uTurn: { value: 0 }, uLen: { value: 1 }, uFade: { value: 1 }, uRain: { value: 0 }, uAsp: { value: asp }, uGo: { value: 0 }, uStyle: { value: 0 }, uSeedA: { value: Math.random() * 6 } }, { side: T.DoubleSide, alphaToCoverage: true });
    const mesh = new T.Mesh(g, m); mesh.frustumCulled = false; scene.add(mesh); return { mesh, asp, u: m.uniforms };
  }
  const drop = (map, id) => { const o = map.get(id); if (!o) return; scene.remove(o.mesh); o.mesh.geometry.dispose(); o.u.uMap.value.dispose(); o.mesh.material.dispose(); map.delete(id); };

  // ตัวช่วยเก็บเหรียญและเครื่องให้อาหาร
  const machines = new Map();
  let rocks = [];
  /** ความสูงพื้นรวมก้อนหิน ให้ตัวที่เดินปีนข้ามหินได้ */
  const groundY = (x, z) => rocks.reduce((y, r) => { const d = ((x - r.x) / r.s) ** 2 + ((z - r.z) / (r.s * 0.85)) ** 2; return d < 1 ? Math.max(y, r.y + r.s * r.sy * Math.sqrt(1 - d) * 0.92) : y; }, floorY(x, z));
  function photo(kind) { // รูปในร้านค้า ถ่ายจากโมเดลจริง
    const n = 240, rt = new T.WebGLRenderTarget(n, n, { samples: 4 }), sc = new T.Scene(), m = makeMachine(kind, U), hang = kind.startsWith('feeder');
    const g = new T.Group(); g.add(m.root); m.root.rotation.y = kind === 'crab' ? 0.25 : -0.55; m.animate(1, 0); sc.add(g);
    const k = dims.H * 0.3; g.scale.setScalar(k); g.position.set(0, dims.H * 0.55, 0);
    const show = { clam: [0.6, 0.3], chest: [0.68, 0.42], castle: [0.68, 0.5], volcano: [0.6, 0.27], sub: [0.6, 0.42] }[kind]; if (show) { m.animate(3, 0); m.root.rotation.y = { sub: -0.4, clam: 0.3, chest: -0.35 }[kind] ?? 0.15; }
    const s = k * (show ? show[0] : hang ? 0.44 : kind === 'crab' ? 0.72 : 0.62), cy = g.position.y + k * (show ? show[1] : hang ? -0.36 : kind === 'octopus' ? 0.5 : kind === 'robot' ? 0.5 : 0.36), c = new T.OrthographicCamera(-s, s, s, -s, 0.1, 50);
    c.position.set(0, cy + k * 0.8, dims.H * 2); c.lookAt(0, cy, 0); gl.setRenderTarget(rt); gl.setClearColor(0, 0); gl.clear(); gl.render(sc, c);
    const px = new Uint8Array(n * n * 4); gl.readRenderTargetPixels(rt, 0, 0, n, n, px); gl.setRenderTarget(null); gl.setClearColor(0, 1); m.dispose(); rt.dispose();
    const o = document.createElement('canvas'); o.width = o.height = n; const x = o.getContext('2d'), im = x.createImageData(n, n);
    for (let y = 0; y < n; y++) im.data.set(px.subarray((n - 1 - y) * n * 4, (n - y) * n * 4), y * n * 4);
    for (let i = 0; i < im.data.length; i += 4) { const a = im.data[i + 3] / 255; if (a > 0 && a < 1) for (let j = 0; j < 3; j++) im.data[i + j] = Math.min(255, im.data[i + j] / a); }
    x.putImageData(im, 0, 0); return o.toDataURL('image/png');
  }

  let ready = false;
  const rockCache = new Map();
  function rebuild() {
    for (const m of [...world.children]) { world.remove(m); if (!m.userData.keep) m.geometry.dispose(); if (m.userData.own) m.material.dispose(); }
    const asp = Math.min(3.2, Math.max(0.35, css.w / css.h)), H = size / Math.sqrt(asp), W = H * (css.w / css.h), D = H * 0.9, level = H * 0.945;
    Object.assign(dims, { W, H, D, level }); U.uW.value = W; U.uH.value = H; U.uD.value = D; U.uLevel.value = level;
    const dist = H / 2 / Math.tan((FOV * Math.PI) / 360);
    for (const [c, y] of [[cam, H / 2], [rcam, 2 * level - H / 2]]) { c.aspect = css.w / css.h; c.near = dist * 0.5; c.far = dist * 4; c.position.set(0, y, dist); c.rotation.set(0, 0, 0); c.updateProjectionMatrix(); c.updateMatrixWorld(); }
    M.surf.uniforms.uRM.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(rcam.projectionMatrix).multiply(rcam.matrixWorldInverse);
    const add = (g, m, f, own) => { const o = new T.Mesh(g, m); f?.(o); o.userData.own = own; o.frustumCulled = false; world.add(o); return o; };
    add(new T.PlaneGeometry(W, H), M.wall, (o) => o.position.set(0, H / 2, -D));
    for (const s of [-1, 1]) add(new T.PlaneGeometry(D, H), M.glass, (o) => { o.position.set((s * W) / 2, H / 2, -D / 2); o.rotation.y = Math.PI / 2; });
    M.glass.uniforms.uGreen.value = [0.25, 0.6, 0.8, 1][tierIx];
    const L = layout(tierIx, dims, floorY); rocks = L.rocks;

    const sg = new T.PlaneGeometry(W, D, Math.min(150, Math.round(70 * W / H)), 70).rotateX(-Math.PI / 2).translate(0, 0, -D / 2), sp = sg.attributes.position, ao = new Float32Array(sp.count);
    for (let i = 0; i < sp.count; i++) {
      const x = sp.getX(i), z = sp.getZ(i); let y = floorY(x, z), a = 1;
      for (const r of L.rocks) { const d = Math.hypot(x - r.x, (z - r.z) * 1.1) / r.s; a *= 1 - 0.72 * Math.exp(-Math.pow(Math.max(d - 0.55, 0) * 2.1, 2)); y += 0.014 * H * Math.exp(-Math.pow((d - 1) * 3, 2)); }
      for (const w of L.woods) for (const p of w.pts) if (p.y < 0.3 * H) { const d = Math.hypot(x - p.x, z - p.z) / (w.r0 * 3); a *= 1 - 0.4 * Math.exp(-d * d); }
      sp.setY(i, y); ao[i] = a;
    }
    sg.setAttribute('aAo', new T.BufferAttribute(ao, 1)); sg.computeVertexNormals(); add(sg, M.sand);
    const cg = new T.PlaneGeometry(W, 1, 120, 1), cp = cg.attributes.position; for (let i = 0; i < cp.count; i++) cp.setXYZ(i, cp.getX(i), cp.getY(i) > 0 ? floorY(cp.getX(i), 0) + 0.004 * H : 0, 0.001); add(cg, M.cut);

    const stone = (wood, seed, y, moss) => mat(S.ROCK_V, S.ROCK_F, { uWood: { value: wood }, uSeed: { value: seed }, uFloor: { value: y }, uMoss: { value: moss } });
    for (const r of L.rocks) {
      if (!rockCache.has(r.seed)) rockCache.set(r.seed, rockGeometry(r.seed + 1));
      add(rockCache.get(r.seed), stone(0, r.seed * 3.1, floorY(r.x, r.z), tierIx ? 0.75 : 0.35), (o) => { o.position.set(r.x, r.y, r.z); o.rotation.set(0, r.ry, r.rz); o.scale.set(r.s, r.s * r.sy, r.s * 0.85); o.userData.keep = true; }, true);
    }
    for (const w of L.woods) add(branchGeometry(w.pts, w.r0, w.r1, w.seed), stone(1, w.seed, floorY(w.pts[0].x, w.pts[0].z), 0.55), null, true);
    const pr = rng(77), pg = new T.IcosahedronGeometry(1, 2), pm = new T.InstancedMesh(pg, M.pebble ??= new T.ShaderMaterial({ vertexShader: S.COIN_V, fragmentShader: S.COMMON + 'varying vec3 vP,vN,vL,vLN; varying mat3 vM; void main(){ vec3 n=normalize(vN); float k=h11(floor(length(vM[0])*9000.)); vec3 a=mix(vec3(.12,.12,.12),vec3(.42,.36,.28),k)*(.7+.6*n3(vL*4.+k*20.)); float l=max(dot(n,normalize(vec3(.2,1.,.3))),0.); vec3 c=a*(vec3(.2,.28,.3)*(.5+.5*n.y)+l*lamp(vP)*1.1+caustic(vP)*max(n.y,0.)*.9)*(.45+.55*smoothstep(-.6,.3,vL.y)); gl_FragColor=vec4(tone(underwater(c,vP)),1.);}', uniforms: U }), 170);
    for (let i = 0; i < 170; i++) {
      const near = i < 110, r = L.rocks[(pr() * L.rocks.length) | 0], a = pr() * 6.28, x = near ? r.x + Math.cos(a) * r.s * (0.9 + pr() * 0.6) : (pr() - 0.5) * W * 0.97, z = near ? r.z + Math.sin(a) * r.s * (0.8 + pr() * 0.6) : -pr() * D, s = H * (0.004 + pr() * pr() * 0.013);
      const zz = Math.min(-0.02 * D, Math.max(-0.98 * D, z)); tmp.position.set(Math.max(-W * 0.48, Math.min(W * 0.48, x)), floorY(x, zz) + s * 0.25, zz); tmp.rotation.set(pr() * 0.5, pr() * 6, pr() * 0.5); tmp.scale.set(s * (1 + pr() * 0.6), s * 0.65, s); tmp.updateMatrix(); pm.setMatrixAt(i, tmp.matrix);
    }
    pm.frustumCulled = false; world.add(pm);
    add(bladeGeometry(L.blades, 2, 8), M.plant); add(bladeGeometry(L.turf, 1, 4), M.plant);
    add(new T.PlaneGeometry(W, D), M.surf, (o) => { o.rotation.x = Math.PI / 2; o.position.set(0, level, -D / 2); o.userData.surf = true; });
    for (const [i, k] of [0.22, 0.5, 0.8].entries()) add(new T.PlaneGeometry(W, level), mat(S.FLAT_V, S.RAY_F, { uK: { value: i } }, { transparent: true, depthWrite: false, blending: T.AdditiveBlending }), (o) => { o.position.set(0, level / 2, -D * k); o.renderOrder = 3; o.userData.front = true; }, true);
    add(new T.PlaneGeometry(W, H * 0.09), M.air, (o) => { o.position.set(0, H * 0.955, 0.002); o.renderOrder = 9; o.userData.front = true; });
    const dp = dust.attributes; for (let i = 0; i < 150; i++) { dp.position.setXYZ(i, (Math.random() - 0.5) * W, Math.random() * level, -Math.random() * D); dp.aS.setX(i, H * (0.002 + Math.random() ** 3 * 0.006)); dp.aK.setX(i, 0.3 + Math.random() * 0.7); } dp.aS.needsUpdate = dp.aK.needsUpdate = true;
    ready = true;
  }
  function applySize() {
    gl.setPixelRatio(dpr); gl.setSize(css.w, css.h, false);
    const a = css.w / css.h; rRT.setSize(Math.round(a > 1 ? 640 : 640 * a), Math.round(a > 1 ? 640 / a : 640));
    M.bub.uniforms.uPx.value = M.spark.uniforms.uPx.value = M.dust.uniforms.uPx.value = (css.h * dpr) / (2 * Math.tan((FOV * Math.PI) / 360));
  }
  function resize() { const w = Math.max(1, canvas.clientWidth), h = Math.max(1, canvas.clientHeight); if (w === css.w && h === css.h && ready) return; css = { w, h }; applySize(); rebuild(); }

  function moveBubbles(t, dt) {
    const { W, H, D, level } = dims; airT += dt;
    while (airT > 0.075) { airT -= 0.075; const x = W * 0.365, z = -D * 0.8; spawn(x + (Math.random() - 0.5) * 0.02 * H, floorY(x, z) + 0.02 * H, z + (Math.random() - 0.5) * 0.02 * H, H * (0.004 + Math.random() ** 2 * 0.011)); }
    const p = bub.attributes.position, s = bub.attributes.aS;
    bubs.forEach((b, i) => {
      if (b.s > 0) { b.d += dt; b.y += dt * H * (0.13 + b.s / H * 9) * Math.min(1, 0.3 + b.d * 2); b.x += Math.cos(b.d * 6 + b.p) * dt * H * 0.02; b.z += Math.sin(b.d * 5 + b.p) * dt * H * 0.012; if (b.y > level - b.s * 0.6) b.s = 0; }
      p.setXYZ(i, b.x, b.y, b.z); s.setX(i, b.s);
    }); p.needsUpdate = s.needsUpdate = true;
    const q = dust.attributes.position; for (let i = 0; i < q.count; i++) { let y = q.getY(i) - dt * H * 0.004, x = q.getX(i) + Math.sin(t * 0.3 + i) * dt * H * 0.008; if (y < 0.05 * H) y = level * 0.98; q.setX(i, x); q.setY(i, y); } q.needsUpdate = true;
  }
  function sync() {
    let n = 0;
    const blob = (x, z, r, k) => { if (n < 24) blobs[n++].set(x, z, r, k); };
    for (const o of fish.values()) {
      const m = o.mesh; m.position.copy(o.pos); m.rotation.set(o.roll, o.yaw, o.pitch, 'YZX'); m.scale.setScalar(o.scale);
      o.u.uPh.value = o.phase; o.u.uTurn.value = o.turn; o.u.uGo.value = o.go; o.u.uStyle.value = o.style; o.u.uFade.value = o.fade; o.u.uRain.value = o.rain ? 1 : 0; m.visible = o.fade > 0.01;
      const h = (o.pos.y - floorY(o.pos.x, o.pos.z)) / dims.H; blob(o.pos.x + 0.02 * dims.H, o.pos.z, o.scale * 0.42 * (1 + h * 0.8), Math.max(0, 0.6 - h * 0.75) * o.fade);
    }
    for (const o of decor.values()) { const k = o.size / o.asp; o.mesh.position.set(o.pos.x, o.pos.y - 0.045 * o.size, o.pos.z); o.u.uLen.value = k; o.u.uStyle.value = o.sway ? 5 : 4; blob(o.pos.x, o.pos.z, k * 0.78, 0.8); }
    for (const o of machines.values()) {
      const r = o.m.root; r.position.copy(o.pos); r.rotation.set(0, o.yaw, o.pitch, 'YZX'); r.scale.setScalar(o.size); o.m.animate(o.phase, o.go);
      if (!o.hang) blob(o.pos.x, o.pos.z, o.size * 0.55, Math.max(0, 0.75 - ((o.pos.y - floorY(o.pos.x, o.pos.z)) / dims.H) * 2));
    }
    uBlobs.value = n;
  }
  function frame(t, dt) {
    if (!ready) resize();
    U.uT.value = t; moveBubbles(t, Math.min(dt, 0.1)); moveSparks(Math.min(dt, 0.1)); sync();
    gl.setRenderTarget(cRT); gl.render(cScene, cCam);
    if (frameNo++ % 2 === 0) { // เงาสะท้อนใต้ผิวน้ำ
      const hid = world.children.filter((o) => o.userData.surf || o.userData.front); hid.forEach((o) => (o.visible = false)); bubM.visible = dustM.visible = false;
      gl.setRenderTarget(rRT); gl.render(scene, rcam); hid.forEach((o) => (o.visible = true)); bubM.visible = dustM.visible = true;
    }
    gl.setRenderTarget(null); gl.render(scene, cam);
    // เครื่องช้า: ลดความละเอียดลงทีละขั้น
    seen++; slow = slow * 0.95 + dt * 0.05; if (seen > 90 && slow > 1 / 34 && dpr > 1) { dpr = Math.max(1, dpr - 0.35); seen = 0; applySize(); }
  }
  return {
    dims, floorY, resize, frame, renderer: gl,
    build(tier, s) { tierIx = tier; size = s; css = { w: Math.max(1, canvas.clientWidth), h: Math.max(1, canvas.clientHeight) }; applySize(); rebuild(); },
    addFish(id, image) {
      drop(fish, id); const a = art(image, 1, false), len = 1 / Math.max(1, a.asp * 1.1); a.u.uLen.value = len;
      const o = { ...a, pos: new T.Vector3(), yaw: 0, pitch: 0, roll: 0, scale: 1, phase: Math.random() * 6, turn: 0, go: 0, style: 0, fade: 1, len, h: (len * a.asp) / 2 }; fish.set(id, o); return o;
    },
    removeFish: (id) => drop(fish, id),
    addDecor(id, image) { drop(decor, id); const o = { ...art(image, 0.55, true), pos: new T.Vector3(), size: 1, sway: false }; decor.set(id, o); return o; },
    removeDecor: (id) => drop(decor, id),
    groundY, photo, spark,
    bubble: (p, r = 0, big = 1) => spawn(p.x + (Math.random() - 0.5) * r, p.y + (Math.random() - 0.5) * r, p.z, big * dims.H * (0.004 + Math.random() ** 2 * 0.012)),
    addMachine(id, kind) { const m = makeMachine(kind, U); scene.add(m.root); const o = { m, pos: new T.Vector3(), yaw: 0, pitch: 0, size: 1, phase: 0, go: 0, hang: kind.startsWith('feeder') }; machines.set(id, o); return o; },
    removeMachine(id) { const o = machines.get(id); if (o) { scene.remove(o.m.root); o.m.dispose(); machines.delete(id); } },
    setCoins(a) { coins.count = Math.min(a.length, MAXC); for (let i = 0; i < coins.count; i++) { const c = a[i]; tmp.position.copy(c.pos); tmp.rotation.set(c.tilt ?? 0, c.rot ?? 0, 0, 'YXZ'); tmp.scale.setScalar(dims.H * (0.04 + 0.0012 * Math.min(c.value ?? 1, 16))); tmp.updateMatrix(); coins.setMatrixAt(i, tmp.matrix); } coins.instanceMatrix.needsUpdate = true; },
    setPellets(a) { pels.count = Math.min(a.length, MAXP); for (let i = 0; i < pels.count; i++) { tmp.position.copy(a[i].pos); tmp.rotation.set(i, i * 2, 0); tmp.scale.setScalar(dims.H * 0.0085); tmp.updateMatrix(); pels.setMatrixAt(i, tmp.matrix); } pels.instanceMatrix.needsUpdate = true; },
    burst(p, n = 20) { for (let i = 0; i < n; i++) spawn(p.x + (Math.random() - 0.5) * 0.12 * dims.H, p.y + (Math.random() - 0.5) * 0.08 * dims.H, p.z + (Math.random() - 0.5) * 0.06 * dims.H, dims.H * (0.004 + Math.random() ** 2 * 0.014)); },
    project(p) { v3.copy(p).project(cam); const d = cam.position.z - p.z; return { x: (v3.x * 0.5 + 0.5) * css.w, y: (0.5 - v3.y * 0.5) * css.h, s: css.h / (2 * d * Math.tan((FOV * Math.PI) / 360)) }; },
    unproject(x, y, z = 0) { const d = cam.position.z - z, k = (2 * d * Math.tan((FOV * Math.PI) / 360)) / css.h; return new T.Vector3((x - css.w / 2) * k, cam.position.y - (y - css.h / 2) * k, z); },
  };
}
