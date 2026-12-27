// 手工材料：毛毡、毛线、亚麻、木头、砖，以及"捏"形状的工具
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

let seed = 42;
export const setSeed = s => { seed = s; };
export const rnd = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + (b - a) * seed / 2147483647; };
export const mix = (a, b, t) => a + (b - a) * t;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

const h3 = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
export function noise(x, y, z = 0) {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z);
  let u = x - X, v = y - Y, w = z - Z;
  u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w);
  const l = (k) => mix(mix(h3(X, Y, Z + k), h3(X + 1, Y, Z + k), u), mix(h3(X, Y + 1, Z + k), h3(X + 1, Y + 1, Z + k), u), v);
  return mix(l(0), l(1), w) * 2 - 1;
}

/* ───────── 纹理 ───────── */
function canvasTex(size, draw, { srgb = false, rep = [1, 1] } = {}) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  draw(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); t.anisotropy = 4;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const grey = v => `rgb(${v | 0},${v | 0},${v | 0})`;
/* 纤维：短而弯的细线，边缘循环 */
const fibres = (n, len, lo, hi, base, w = 1) => (g, S) => {
  g.fillStyle = grey(base); g.fillRect(0, 0, S, S); g.lineWidth = w; g.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const x = rnd(0, S), y = rnd(0, S), a = rnd(0, 6.283), l = rnd(len * .4, len), b = a + rnd(-1.2, 1.2);
    g.strokeStyle = grey(rnd(lo, hi)); g.globalAlpha = .55;
    for (const ox of x < len ? [0, S] : x > S - len ? [0, -S] : [0]) for (const oy of y < len ? [0, S] : y > S - len ? [0, -S] : [0]) {
      g.beginPath(); g.moveTo(x + ox, y + oy);
      g.quadraticCurveTo(x + ox + Math.cos(a) * l, y + oy + Math.sin(a) * l, x + ox + Math.cos(b) * l * 1.6, y + oy + Math.sin(b) * l * 1.6); g.stroke();
    }
  }
  g.globalAlpha = 1;
};
const pixels = f => (g, S) => {
  const im = g.createImageData(S, S), d = im.data;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const v = f(x / S, y / S), i = (y * S + x) * 4; if (v.length) { d[i] = v[0]; d[i + 1] = v[1]; d[i + 2] = v[2]; } else d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255; }
  g.putImageData(im, 0, 0);
};
const knit = lo => (g, S) => {
  g.fillStyle = grey(lo); g.fillRect(0, 0, S, S); const n = 8, c = S / n;
  for (let y = -1; y <= n; y++) for (let x = 0; x < n; x++) for (const s of [-1, 1]) {
    g.save(); g.translate((x + .5 + s * .23) * c, (y + .5) * c); g.rotate(s * -.5);
    const q = g.createRadialGradient(0, 0, 1, 0, 0, c * .62); q.addColorStop(0, '#fff'); q.addColorStop(.6, grey(mix(lo, 255, .62))); q.addColorStop(1, grey(lo));
    g.fillStyle = q; g.beginPath(); g.ellipse(0, 0, c * .24, c * .64, 0, 0, 7); g.fill();
    g.strokeStyle = grey(lo + 40); g.globalAlpha = .45; g.lineWidth = 1; for (let k = -2; k < 3; k++) { g.beginPath(); g.moveTo(-c * .2, k * c * .2 + c * .08); g.lineTo(c * .2, k * c * .2 - c * .08); g.stroke(); }
    g.restore();
  }
};
const per = (x, y, f) => noise(Math.cos(x * 6.283) * f + 9, Math.sin(x * 6.283) * f + y * 0 + 3, Math.sin(y * 6.283) * f) ;

/* 材质图是算出来的，要一两百毫秒。书架已经算过一份，书里直接拿来用（share = { T, seed }） */
export const seedNow = () => seed;
export function makeTextures(share = null) {
  setSeed(9);
  const T = {}; T.rep = (name, x, y = x) => { const t = T[name].clone(); t.repeat.set(x, y); t.needsUpdate = true; return t; };
  if (share) { for (const [k, o] of Object.entries(share.T)) { if (!o?.isTexture) continue; const t = T[k] = new THREE.CanvasTexture(o.image); t.wrapS = o.wrapS; t.wrapT = o.wrapT; t.repeat.set(o.repeat.x, o.repeat.y); t.anisotropy = o.anisotropy; t.colorSpace = o.colorSpace; } setSeed(share.seed); return T; }
  T.feltB = canvasTex(512, fibres(11000, 13, 30, 235, 120));
  T.feltC = canvasTex(512, fibres(8000, 15, 185, 255, 226), { srgb: true });
  T.knitB = canvasTex(256, knit(20)); T.knitC = canvasTex(256, knit(150), { srgb: true });
  const weave = (u, v) => { const n = 32, a = Math.sin(u * n * 6.283), b = Math.sin(v * n * 6.283), k = (Math.floor(u * n * 2) + Math.floor(v * n * 2)) % 2; return k ? Math.abs(a) : Math.abs(b) * .8; };
  T.linenB = canvasTex(512, pixels((u, v) => 60 + 170 * weave(u, v) + rnd(-14, 14)));
  T.linenC = canvasTex(512, pixels((u, v) => 222 + 26 * weave(u, v) + rnd(-7, 7)), { srgb: true });
  const grain = (u, v) => { const w = per(u, v, 1.1) * .06, y = v + w; return .5 + .28 * Math.sin((y * 9 + per(u, v, 2.3) * .6) * 6.283) + .25 * noise(u * 9, y * 90) + .16 * noise(u * 26, y * 210); };
  T.woodC = canvasTex(512, pixels((u, v) => 158 + 82 * clamp(grain(u, v))), { srgb: true });
  T.woodB = canvasTex(512, pixels((u, v) => 40 + 190 * clamp(grain(u, v))));
  T.clayB = canvasTex(256, pixels((u, v) => 130 + 60 * noise(u * 11, v * 11) + 60 * noise(u * 37, v * 37) + rnd(-26, 26)));
  T.clayC = canvasTex(256, pixels((u, v) => 212 + 26 * noise(u * 9, v * 9) + rnd(-16, 16)), { srgb: true });
  T.snowB = canvasTex(256, pixels((u, v) => 128 + 40 * noise(u * 22, v * 22) + rnd(-70, 70)));
  /* 木刻印花壁纸 */
  T.paper = canvasTex(512, (g, S) => {
    fibres(3000, 10, 205, 235, 222)(g, S); g.globalCompositeOperation = 'multiply'; g.fillStyle = '#c8804a'; g.fillRect(0, 0, S, S); g.globalCompositeOperation = 'source-over';
    const n = 4, c = S / n;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const X = (x + (y % 2 ? .5 : 0) + .25) * c, Y = (y + .5) * c;
      for (const ox of [0, -S]) { g.save(); g.translate(X + ox + rnd(-1.5, 1.5), Y + rnd(-1.5, 1.5)); g.rotate(rnd(-.05, .05)); g.globalAlpha = rnd(.72, .92);
        g.fillStyle = '#7b2d1d'; for (let k = 0; k < 6; k++) { g.rotate(Math.PI / 3); g.beginPath(); g.ellipse(0, -c * .15, c * .05, c * .12, 0, 0, 7); g.fill(); }
        g.fillStyle = '#f0c983'; g.beginPath(); g.arc(0, 0, c * .06, 0, 7); g.fill(); g.restore(); }
    }
    g.globalAlpha = 1;
  }, { srgb: true });
  /* 拼布地毯 */
  T.rug = canvasTex(512, (g, S) => {
    const cols = ['#8e3222', '#d29a4a', '#35504a', '#e2cfa6', '#6b2a24', '#4a5f6e'];
    for (let i = 0; i < 9; i++) { g.fillStyle = cols[i % 6]; const m = i * S / 19; g.fillRect(m, m, S - 2 * m, S - 2 * m); }
    g.globalCompositeOperation = 'multiply'; const k = document.createElement('canvas'); k.width = k.height = 128; knit(150)(k.getContext('2d'), 128); g.fillStyle = g.createPattern(k, 'repeat'); g.fillRect(0, 0, S, S); g.globalCompositeOperation = 'source-over';
  }, { srgb: true });
  return T;
}

/* ───────── 材质 ───────── */
export function makeMats(T) {
  const cloth = (c, m, rep, bump, sheen, extra = {}) => new THREE.MeshPhysicalMaterial({ color: c, map: T.rep(m + 'C', ...rep), bumpMap: T.rep(m + 'B', ...rep), bumpScale: bump, roughness: .95, sheen: 1, sheenRoughness: .55, sheenColor: new THREE.Color(sheen), ...extra });
  const std = (c, m, rep, bump, r, extra = {}) => new THREE.MeshStandardMaterial({ color: c, map: T.rep(m + 'C', ...rep), bumpMap: T.rep(m + 'B', ...rep), bumpScale: bump, roughness: r, ...extra });
  return {
    card: std('#8d7350', 'linen', [1, 1], 1, .95), skin: cloth('#edbb9b', 'felt', [2, 1], .9, '#7a4a38'), foot: cloth('#cf8f80', 'felt', [1, 1], 1.4, '#6b3535'),
    dress: cloth('#52616a', 'linen', [3, 2], 2.2, '#30424a'), shawl: cloth('#7d3a30', 'knit', [6, 4], 5, '#6a3a2a'),
    yarn: cloth('#dd9d58', 'felt', [.5, 5], 2.4, '#6b4a1c'), sleeve: cloth('#5e6f78', 'linen', [1, 2], 2, '#30424a'),
    linen: cloth('#f3ecdd', 'linen', [5, 3], 1.4, '#4a4034', { side: THREE.DoubleSide }), curtain: cloth('#8c2f22', 'felt', [2, 4], 1.6, '#7a3020', { side: THREE.DoubleSide }),
    green: cloth('#3d6a48', 'felt', [1, 1], 1.5, '#3a5a34'), red: cloth('#b03a26', 'felt', [1, 1], 1.4, '#6a2418'), cream: cloth('#e9d6ad', 'knit', [4, 5], 4, '#5a4a30', { side: THREE.DoubleSide }),
    rug: new THREE.MeshStandardMaterial({ map: T.rug, bumpMap: T.rep('knitB', 5, 4), bumpScale: 5, roughness: 1 }),
    paper: new THREE.MeshStandardMaterial({ map: T.rep('paper', 3.2, 1.6), bumpMap: T.rep('feltB', 5, 3), bumpScale: .8, roughness: .95 }),
    wood: std('#8a5a34', 'wood', [1, 1], 1.6, .62), dark: std('#4c2e1d', 'wood', [1, 1], 1.8, .6), plank: std('#a8733f', 'wood', [1, .3], 1.4, .55), old: std('#4d5053', 'wood', [1, .5], 2.6, .9),
    match: std('#dcb777', 'wood', [1, .4], .8, .8), clay: std('#ffffff', 'clay', [1, .5], 2.2, .95), mortar: std('#5b5650', 'clay', [16, 6], 3, 1),
    bread: std('#b0672c', 'clay', [2, 1], 3, .7), apple: new THREE.MeshPhysicalMaterial({ color: '#a92a1c', roughness: .42, clearcoat: .5, clearcoatRoughness: .35, bumpMap: T.rep('clayB', 1), bumpScale: .5 }), plum: new THREE.MeshPhysicalMaterial({ color: '#41233f', roughness: .5, sheen: 1, sheenColor: new THREE.Color('#56507a') }),
    brass: new THREE.MeshStandardMaterial({ color: '#c08a3e', metalness: .85, roughness: .38, bumpMap: T.rep('clayB', 2), bumpScale: .6 }), pewter: new THREE.MeshStandardMaterial({ color: '#9a978f', metalness: .8, roughness: .42, bumpMap: T.rep('clayB', 3), bumpScale: .6 }),
    china: new THREE.MeshPhysicalMaterial({ color: '#efe6d3', roughness: .3, clearcoat: .7, clearcoatRoughness: .2 }), wax: new THREE.MeshStandardMaterial({ color: '#f3e3bf', roughness: .5, emissive: '#c56a20', emissiveIntensity: .25 }),
    bead: new THREE.MeshPhysicalMaterial({ color: '#0c0908', roughness: .24, clearcoat: .6, clearcoatRoughness: .2 }), snow: new THREE.MeshStandardMaterial({ color: '#eaf0f6', roughness: .92, bumpMap: T.rep('snowB', 26, 18), bumpScale: 2.6 }),
    ice: new THREE.MeshPhysicalMaterial({ color: '#cfe2ee', roughness: .12, transparent: true, opacity: .55, clearcoat: 1 }), char: new THREE.MeshStandardMaterial({ color: '#120d0b', roughness: 1 }), thread: new THREE.MeshStandardMaterial({ color: '#e8d9b8', roughness: 1 }), black: new THREE.MeshStandardMaterial({ color: '#241a15', roughness: 1 }),
  };
}

/* ───────── 形状 ───────── */
/* 圆角方块：所有木板、砖块都用它，没有一条硬边 */
export function rbox(w, h, d, r = .03, fine = false) {
  const n = fine ? 5 : 3, g = new THREE.BoxGeometry(w, h, d, n, n, n), p = g.attributes.position, N = g.attributes.normal, H = [w / 2, h / 2, d / 2];
  r = Math.min(r, ...H);
  const remap = (v, h) => { const i = Math.round((v / (2 * h) + .5) * n), k = fine ? [-h, -h + r * .42, -h + r, h - r, h - r * .42, h] : [-h, -h + r, h - r, h]; return k[i]; };
  const v = new THREE.Vector3(), c = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.set(remap(p.getX(i), H[0]), remap(p.getY(i), H[1]), remap(p.getZ(i), H[2]));
    c.set(clamp(v.x, r - H[0], H[0] - r), clamp(v.y, r - H[1], H[1] - r), clamp(v.z, r - H[2], H[2] - r));
    v.sub(c); if (v.lengthSq() < 1e-9) v.set(N.getX(i), N.getY(i), N.getZ(i)); v.normalize(); N.setXYZ(i, v.x, v.y, v.z); p.setXYZ(i, c.x + v.x * r, c.y + v.y * r, c.z + v.z * r);
  }
  return g;
}
export function wobble(g, amp, f, off = 0) {
  const p = g.attributes.position, n = g.attributes.normal;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = noise(x * f + off, y * f + off * 2, z * f) * amp; p.setXYZ(i, x + n.getX(i) * k, y + n.getY(i) * k, z + n.getZ(i) * k); }
  return g;
}
/* 像捏毛毡一样：把几团形状揉成一体，再从外往里找表面 */
export const ell = (x, y, z, cx, cy, cz, a, b, c) => { const X = (x - cx) / a, Y = (y - cy) / b, Z = (z - cz) / c, k = Math.sqrt(X * X + Y * Y + Z * Z); return (k - 1) * Math.min(a, b, c); };
export const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; };
export function sculpt(f, [cx, cy, cz], R, ws = 56, hs = 40) {
  const g = new THREE.SphereGeometry(1, ws, hs), p = g.attributes.position, N = g.attributes.normal, e = .004, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    const dx = p.getX(i), dy = p.getY(i), dz = p.getZ(i); let t = R;
    for (let k = 0; k < 60; k++) { const d = f(cx + dx * t, cy + dy * t, cz + dz * t); t -= d * .7; if (Math.abs(d) < .0008 || t < 0) break; }
    t = Math.max(t, .001); const x = cx + dx * t, y = cy + dy * t, z = cz + dz * t; p.setXYZ(i, x, y, z);
    v.set(f(x + e, y, z) - f(x - e, y, z), f(x, y + e, z) - f(x, y - e, z), f(x, y, z + e) - f(x, y, z - e)).normalize(); N.setXYZ(i, v.x, v.y, v.z);
  }
  return g;
}
export const lathe = (pts, seg = 28) => new THREE.LatheGeometry(pts.map(q => new THREE.Vector2(...q)), seg);
export const tube = (pts, r, seg = 14, rad = 6) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(q => q.isVector3 ? q : new THREE.Vector3(...q))), seg, r, rad);
export function mesh(g, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = o.receiveShadow = true; return o; }
/* 把不会动的零件按材质焊成一整块：少几百次绘制，影子也便宜得多 */
export function weld(root, keep = [], extra = []) {
  root.updateMatrixWorld(true); const inv = root.matrixWorld.clone().invert(), bins = new Map(), gone = [], skip = new Set(keep);
  const walk = o => { if (skip.has(o)) return; if (o.isMesh && !o.isInstancedMesh && !o.material.isShaderMaterial && !o.userData.live) { const k = o.material.uuid + o.castShadow + o.receiveShadow; if (!bins.has(k)) bins.set(k, { m: o.material, c: o.castShadow, r: o.receiveShadow, g: [] }); const g = o.geometry.clone().applyMatrix4(inv.clone().multiply(o.matrixWorld)); for (const a in g.attributes) if (!['position', 'normal', 'uv', ...extra].includes(a)) g.deleteAttribute(a); if (!g.index) g.setIndex([...Array(g.attributes.position.count).keys()]); bins.get(k).g.push(g); gone.push(o); } o.children.forEach(walk); };
  root.children.forEach(walk); gone.forEach(o => { if (!o.children.length) o.removeFromParent(); else o.geometry = new THREE.BufferGeometry(); });
  for (const b of bins.values()) { const o = new THREE.Mesh(mergeGeometries(b.g), b.m); o.castShadow = b.c; o.receiveShadow = b.r; root.add(o); }
}
/* 布料表面的绒毛：轮廓逆光时最像手工偶 */
export function fuzz(geo, n, len, color) {
  const p = geo.attributes.position, N = geo.attributes.normal, g = new THREE.ConeGeometry(.0028, 1, 3, 1, true); g.translate(0, .5, 0);
  const m = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ color, roughness: 1 }), n), M = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), d = new THREE.Vector3(), s = new THREE.Vector3();
  for (let i = 0; i < n; i++) { const k = Math.floor(rnd(0, p.count - 1)), j = Math.min(p.count - 1, k + 1), t = rnd(); v.fromBufferAttribute(p, k).lerp(d.fromBufferAttribute(p, j), v.distanceTo(d) < .2 ? t : 0); d.fromBufferAttribute(N, k).add(s.set(rnd(-.8, .8), rnd(-.8, .8), rnd(-.8, .8))).normalize(); q.setFromUnitVectors(up, d); const l = rnd(.4, 1) * len; M.compose(v, q, s.set(1, l, 1)); m.setMatrixAt(i, M); }
  m.receiveShadow = true; return m;
}
