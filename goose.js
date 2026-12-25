// 烤鹅：一只绗缝布偶，以及它的整段表演
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rnd, setSeed, mix, clamp, smooth, noise, rbox, wobble, ell, smin, sculpt, lathe, tube, mesh } from './craft.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0);
const at = (g, x, y, z, rx = 0, ry = 0, rz = 0) => g.applyMatrix4(new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(1, 1, 1)));
const merge = a => mergeGeometries(a.map(g => g.index ? g.toNonIndexed() : g));
/* 关键帧：[[时间, 值], ...]，两帧之间缓入缓出 */
const key = (t, k) => { if (t <= k[0][0]) return k[0][1]; for (let i = 1; i < k.length; i++) if (t < k[i][0]) return mix(k[i - 1][1], k[i][1], smooth(k[i - 1][0], k[i][0], t)); return k.at(-1)[1]; };

/* 表演时间表（秒，从走进屋子算起） */
export const CUE = { wake: 3.4, crouch1: 5.5, jump1: 5.95, land1: 6.6, crouch2: 8.0, jump2: 8.4, land2: 9.05, walk: 9.9, near: 16.2, reach: 13.4 };

export function buildGoose(M, T) {
  setSeed(515);
  const cloth = (c, bump, x = {}) => new THREE.MeshPhysicalMaterial({ color: c, map: T.rep('linenC', 3, 2), bumpMap: T.rep('linenB', 3, 2), bumpScale: bump, roughness: .62, clearcoat: .28, clearcoatRoughness: .5, sheen: .6, sheenRoughness: .5, sheenColor: new THREE.Color('#8a4a18'), ...x });
  const skin = cloth('#ffffff', 1.5, { vertexColors: true }), plain = cloth('#b87434', 2.4), orange = new THREE.MeshPhysicalMaterial({ color: '#d4741c', map: T.rep('feltC', 1), bumpMap: T.rep('feltB', 1), bumpScale: 1.4, roughness: .85, sheen: 1, sheenColor: new THREE.Color('#7a3c10') }), paper = new THREE.MeshStandardMaterial({ color: '#f4ead6', roughness: .9, side: THREE.DoubleSide });
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);

  /* 身子：绗缝的菱格，像烤出来的网纹 */
  const shape = (x, y, z) => { let d = smin(ell(x, y, z, 0, .2, -.03, .165, .155, .27), ell(x, y, z, 0, .215, .12, .165, .17, .18), .12); d = smin(d, ell(x, y, z, 0, .29, -.29, .06, .035, .1), .1); for (const s of [-1, 1]) d = smin(d, ell(x, y, z, s * .115, .13, -.05, .065, .085, .115), .05); return smin(d, ell(x, y, z, 0, .3, .23, .075, .075, .07), .08); };
  const quilt = (x, y, z) => { const a = Math.atan2(x, y - .18), l = s => 1 - smooth(0, .26, Math.abs(Math.sin(a * 3 + s * z * 13))); const side = Math.max(l(1), l(-1)) * smooth(2.7, 2.1, Math.abs(a)), f = s => 1 - smooth(0, .26, Math.abs(Math.sin((x * s + (y - .2)) * 21))); return mix(side, Math.max(f(1), f(-1)), smooth(.14, .2, z)); };
  const bg = sculpt((x, y, z) => shape(x, y, z) + quilt(x, y, z) * .0075, [0, .2, 0], .7, 150, 100), bp = bg.attributes.position, col = new Float32Array(bp.count * 3), c1 = new THREE.Color();
  for (let i = 0; i < bp.count; i++) { const x = bp.getX(i), y = bp.getY(i), z = bp.getZ(i), top = smooth(.1, .36, y); c1.set('#c98f4c').lerp(new THREE.Color('#8a4a16'), clamp(top * .72 + noise(x * 9, y * 9, z * 9) * .25 + quilt(x, y, z) * .38)); col.set([c1.r, c1.g, c1.b], i * 3); }
  bg.setAttribute('color', new THREE.BufferAttribute(col, 3)); body.add(mesh(bg, skin));
  /* 菱格交点上的线结，和背上的一道缝线 */
  const st = []; const onSkin = (dx, dy, dz) => { const d = V(dx, dy, dz).normalize(); let t = .7; for (let i = 0; i < 60; i++) t -= shape(d.x * t, .2 + d.y * t, d.z * t) * .7; return V(d.x * t, .2 + d.y * t, d.z * t); };
  for (let i = 0; i < 13; i++) { const p = onSkin(rnd(-.02, .02), 1, mix(-1.5, .9, i / 12)); st.push(at(new THREE.CapsuleGeometry(.0032, .03, 2, 5), p.x, p.y + .001, p.z, 0, rnd(-.3, .3), Math.PI / 2 + rnd(-.25, .25))); } body.add(mesh(merge(st), M.thread));

  /* 翅膀 */
  const wing = s => { const g = new THREE.Group(), w = sculpt((x, y, z) => { let d = ell(x, y, z, 0, -.055, -.075, .018, .078, .15); d = smin(d, ell(x, y, z, 0, -.03, .03, .026, .055, .06), .04); return d + (1 - smooth(0, .3, Math.abs(Math.sin((z + y * .7) * 42)))) * .004 * smooth(0, -.06, z); }, [0, -.05, -.05], .45, 56, 38); g.add(mesh(w, plain)); g.position.set(s * .158, .3, .07); body.add(g); return g; };
  const wL = wing(1), wR = wing(-1);

  /* 刀和叉，柄朝上插在背上 */
  const cut = new THREE.Group(), fork = [], ti = []; for (const x of [-.021, -.007, .007, .021]) ti.push(at(rbox(.006, .1, .006, .002), x, .02, 0)); ti.push(at(rbox(.05, .025, .008, .004), 0, .078, 0), at(rbox(.012, .06, .009, .004), 0, .115, 0));
  const handle = () => lathe([[0, 0], [.011, .002], [.014, .03], [.011, .07], [.016, .13], [.013, .155], [0, .16]], 14);
  const F = new THREE.Group(); F.add(mesh(merge(ti), M.pewter), mesh(at(handle(), 0, .14, 0), M.wood)); F.position.set(.045, .33, -.07); F.rotation.set(-.32, .5, -.3);
  const K = new THREE.Group(); K.add(mesh(wobble(rbox(.03, .16, .005, .002), .001, 9), M.pewter, 0, .05, 0), mesh(at(handle(), 0, .13, 0), M.wood)); K.position.set(-.05, .33, -.11); K.rotation.set(-.42, -.4, .34); cut.add(F, K); body.add(cut);

  /* 脖子：每一格重新弯一次 */
  const RN = 22, RS = 14, nb = new THREE.BufferGeometry(), np = new Float32Array((RN + 1) * (RS + 1) * 3), nuv = new Float32Array((RN + 1) * (RS + 1) * 2), nc = new Float32Array(np.length), ni = [];
  for (let i = 0; i <= RN; i++) for (let j = 0; j <= RS; j++) { const k = i * (RS + 1) + j; nuv.set([j / RS, i / RN * .8], k * 2); c1.set('#99561f').lerp(new THREE.Color('#c0803c'), clamp(.4 + Math.cos(j / RS * 6.283) * .35 + noise(i * .5, j) * .3)); nc.set([c1.r, c1.g, c1.b], k * 3); if (i < RN && j < RS) ni.push(k, k + 1, k + RS + 1, k + 1, k + RS + 2, k + RS + 1); }
  nb.setAttribute('position', new THREE.BufferAttribute(np, 3)); nb.setAttribute('uv', new THREE.BufferAttribute(nuv, 2)); nb.setAttribute('color', new THREE.BufferAttribute(nc, 3)); nb.setIndex(ni); const neck = mesh(nb, skin); neck.frustumCulled = false; body.add(neck);
  const bez = (a, b, c, d, t) => { const u = 1 - t; return V(0, 0, 0).addScaledVector(a, u * u * u).addScaledVector(b, 3 * u * u * t).addScaledVector(c, 3 * u * t * t).addScaledVector(d, t * t * t); };
  function bend(h, dir) { const a = V(0, .27, .2), b = V(h.x * .2, .27 + .16 * smooth(.2, .5, h.y), .34), c = h.clone().addScaledVector(dir, -.07).add(V(0, -.1 * smooth(.35, .5, h.y), 0)); let q = a.clone(); for (let i = 0; i <= RN; i++) { const t = i / RN, p = bez(a, b, c, h, t), tg = bez(a, b, c, h, Math.min(1, t + .02)).sub(bez(a, b, c, h, Math.max(0, t - .02))).normalize(), s = V(1, 0, 0).addScaledVector(tg, -tg.x).normalize(), n = V(0, 0, 0).crossVectors(tg, s), r = mix(.086, .047, smooth(0, .75, t)) * (1 + .035 * Math.sin(i * 1.9)); for (let j = 0; j <= RS; j++) { const an = j / RS * 6.283; q.copy(p).addScaledVector(s, Math.sin(an) * r).addScaledVector(n, -Math.cos(an) * r); np.set([q.x, q.y, q.z], (i * (RS + 1) + j) * 3); } } nb.attributes.position.needsUpdate = true; nb.computeVertexNormals(); }

  /* 头 */
  const head = new THREE.Group(); head.scale.setScalar(1.3); body.add(head);
  head.add(mesh(sculpt((x, y, z) => smin(ell(x, y, z, 0, .004, .005, .058, .058, .072), ell(x, y, z, 0, -.012, .06, .036, .03, .035), .04), [0, 0, .01], .3, 48, 36), plain));
  { const q = []; for (let i = 0; i < 9; i++) { const a = mix(-.55, 1.9, i / 8), y = .0045 + Math.cos(a) * .0585, z = .006 - Math.sin(a) * .072; q.push(at(new THREE.CapsuleGeometry(.0021, .014, 2, 5), 0, y, z, 0, 0, Math.PI / 2 + rnd(-.3, .3))); } head.add(mesh(merge(q), M.thread)); }
  const beak = (sy) => sculpt((x, y, z) => Math.max(ell(x, y, z, 0, 0, .035, .031 - Math.max(0, z - .03) * .06, .021, .078), -sy * y - .002), [0, sy * .006, .035], .3, 36, 26);
  const bU = new THREE.Group(), bD = new THREE.Group(); bU.add(mesh(beak(1), orange)); for (const s of [-1, 1]) bU.add(mesh(new THREE.SphereGeometry(.0028, 8, 6), M.black, s * .011, .0165, .045)); bD.add(mesh(beak(-1), orange)); bU.position.set(0, -.008, .072); bD.position.set(0, -.012, .07); head.add(bU, bD);
  const lids = []; for (const s of [-1, 1]) { head.add(mesh(new THREE.SphereGeometry(.0155, 20, 16), M.bead, s * .044, .021, .042)); const l = mesh(new THREE.SphereGeometry(.0182, 18, 12), plain, s * .044, .021, .042); head.add(l); lids.push(l); head.add(mesh(tube([[s * .035, .043, .05], [s * .049, .046, .04], [s * .058, .041, .025]], .0028, 5, 4), M.dark)); }
  const lash = []; for (const s of [-1, 1]) { const t = mesh(tube([[s * .048, .015, .053], [s * .0595, .012, .042], [s * .063, .015, .028]], .0022, 5, 4), M.dark); head.add(t); lash.push(t); }

  /* 腿、纸花边和蹼 */
  const sh = new THREE.Shape(); sh.moveTo(-.016, -.03); sh.quadraticCurveTo(-.03, .03, -.062, .075); sh.quadraticCurveTo(-.05, .1, -.036, .088); sh.quadraticCurveTo(-.022, .075, -.012, .098); sh.quadraticCurveTo(0, .116, .012, .098); sh.quadraticCurveTo(.022, .075, .036, .088); sh.quadraticCurveTo(.05, .1, .062, .075); sh.quadraticCurveTo(.03, .03, .016, -.03);
  const fg = new THREE.ExtrudeGeometry(sh, { depth: .008, bevelSize: .006, bevelThickness: .006, bevelSegments: 3, curveSegments: 8 }); fg.rotateX(Math.PI / 2); fg.translate(0, .02, 0); const lg = wobble(new THREE.CylinderGeometry(.0135, .016, 1, 10, 6), .002, 8);
  const legs = [1, -1].map(s => { const foot = new THREE.Group(), shin = mesh(lg, orange), fr = []; foot.add(mesh(fg, orange)); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; fr.push(at(rbox(.014, .056, .003, .001), Math.cos(a) * .031, 0, Math.sin(a) * .031, 0, -a + Math.PI / 2, Math.cos(a) * .3)); } const frill = mesh(merge(fr), paper); root.add(foot, shin); body.add(frill); return { s, foot, shin, frill }; });

  /* ───────── 表演 ───────── */
  const P0 = V(.37, 1.045, -4.5), P1 = V(.33, 1.03, -4.03), P2 = V(.31, .02, -3.12), P3 = V(.24, .02, -2.42), tmp = V(0, 0, 0), ql = new THREE.Quaternion();
  const state = { pos: P0.clone(), beak: V(0, 0, 0), walkN: 0, steam: 1 };
  function pose(t, o) { /* o: {reach, look, n} */
    const w = clamp((t - CUE.walk) / (CUE.near - CUE.walk)), ph = w * 12 * Math.PI, going = smooth(0, .04, w) * smooth(1, .97, w), jit = () => (Math.random() - .5) * .0025;
    /* 走位 */
    const j1 = clamp((t - CUE.jump1) / (CUE.land1 - CUE.jump1)), j2 = clamp((t - CUE.jump2) / (CUE.land2 - CUE.jump2)), p = state.pos;
    p.copy(P0).lerp(P1, j1); p.y += Math.sin(j1 * Math.PI) * .27; if (t > CUE.crouch2) { p.copy(P1).lerp(P2, j2); p.y = mix(P1.y, P2.y, j2 * j2) + Math.sin(j2 * Math.PI) * .2; } if (t > CUE.walk) p.copy(P2).lerp(P3, w); root.position.copy(p).add(tmp.set(jit(), 0, jit()));
    root.rotation.y = mix(-1.15, 0, smooth(0, .8, j1)) + key(t, [[6.9, 0], [7.2, .35], [7.6, -.1], [7.9, 0]]) + Math.sin(ph) * .1 * going;
    /* 蹲下、伸展、落地压扁 */
    const stand = key(t, [[CUE.wake + .9, 0], [CUE.crouch1 - .4, .75], [CUE.crouch1 + .1, .75], [CUE.jump1 - .06, .1], [CUE.jump1 + .12, 1.15], [CUE.land1, 1], [CUE.land1 + .12, .25], [CUE.land1 + .5, 1], [CUE.crouch2, 1], [CUE.jump2 - .06, .12], [CUE.jump2 + .12, 1.15], [CUE.land2, 1], [CUE.land2 + .13, .1], [CUE.land2 + .55, 1]]);
    const sq = key(t, [[CUE.crouch1, 0], [CUE.jump1 - .06, -.13], [CUE.jump1 + .15, .15], [CUE.land1, .06], [CUE.land1 + .1, -.17], [CUE.land1 + .34, .05], [CUE.land1 + .5, 0], [CUE.crouch2, 0], [CUE.jump2 - .06, -.14], [CUE.jump2 + .15, .16], [CUE.land2, .06], [CUE.land2 + .11, -.22], [CUE.land2 + .38, .06], [CUE.land2 + .6, 0]]);
    const breath = Math.sin(t * 2.4) * .008, shiver = key(t, [[CUE.wake - .5, 0], [CUE.wake - .2, 1], [CUE.wake + .3, 0], [CUE.land2 + .5, 0], [CUE.land2 + .6, 1], [CUE.walk - .15, 0]]), lh = .115 * stand;
    body.position.set(0, lh - .03 * (1 - stand) + Math.abs(Math.cos(ph)) * .016 * going, 0); body.scale.set(1 - sq * .55, 1 + sq + breath, 1 - sq * .4);
    body.rotation.set(key(t, [[CUE.crouch1, 0], [CUE.jump1, .16], [CUE.jump1 + .3, -.22], [CUE.land1 + .1, .12], [CUE.land1 + .5, 0], [7.0, .14], [7.9, .05], [CUE.jump2, .2], [CUE.jump2 + .3, -.24], [CUE.land2 + .1, .16], [CUE.land2 + .5, 0], [CUE.near - .2, -.04], [CUE.near + .6, .1]]), Math.sin(t * 40) * .05 * shiver, Math.cos(ph) * -.15 * going + Math.sin(t * 46) * .05 * shiver);
    /* 脖子和头：睡着 → 探头 → 左看右看 → 看见你 */
    const up = key(t, [[CUE.wake, 0], [CUE.wake + .7, 1]]), far = key(t, [[6.7, 0], [7.1, 1], [7.7, 1], [8.0, .15], [CUE.jump2 + .2, 0], [CUE.near - .8, 0], [CUE.near + .5, .75]]) + o.reach * .25 * smooth(CUE.near - 1, CUE.near, t), low = key(t, [[6.7, 0], [7.1, 1], [7.7, 1], [8.0, 0]]), bob = Math.sin(ph * 2 + .6) * going;
    const turn = key(t, [[CUE.wake + .6, 0], [CUE.wake + .8, .75], [CUE.wake + 1.15, .75], [CUE.wake + 1.35, -.55], [CUE.wake + 1.7, -.55], [CUE.wake + 1.95, 1.0], [CUE.jump1, 1.0], [CUE.jump1 + .5, 0]]) + o.look * .5 * smooth(CUE.land2, CUE.walk, t);
    const h = V(mix(.125, Math.sin(turn) * .07, up), mix(.335, .565 - low * .16 - far * .05 * (1 - low), up) - sq * -.05, mix(.13, .315 + far * .13 + bob * .028, up)), tilt = key(t, [[7.1, 0], [7.35, .3], [7.7, 0], [CUE.land2 + .6, 0], [CUE.near, 0], [CUE.near + .5, .24]]);
    const yaw = mix(2.4, turn, up), pit = mix(.35, .1 + low * .75 - smooth(CUE.land2 + .5, CUE.near, t) * .3, up), dir = V(Math.sin(yaw) * Math.cos(pit), -Math.sin(pit), Math.cos(yaw) * Math.cos(pit));
    bend(h, dir); head.position.copy(h).addScaledVector(dir, .012); head.rotation.set(0, 0, 0); head.rotateY(yaw); head.rotateX(pit); head.rotateZ(tilt - body.rotation.z * .8);
    const blink = t < CUE.wake + .35 || [4.6, 7.42, 9.6, 12.1, 14.3, 16.9].some(b => t > b && t < b + .15); lids.forEach(l => { l.visible = blink; }); lash.forEach(l => { l.visible = blink; });
    const open = key(t, [[CUE.wake + 1.98, 0], [CUE.wake + 2.06, 1], [CUE.wake + 2.3, 0], [CUE.jump2, 0], [CUE.jump2 + .12, 1], [CUE.land2, .5], [CUE.land2 + .2, 0], [CUE.near - .5, 0], [CUE.near - .38, .8], [CUE.near - .05, 0]]); bD.rotation.x = open * .42; bU.rotation.x = -open * .12;
    /* 翅膀 */
    const air = Math.max(Math.sin(j1 * Math.PI), Math.sin(j2 * Math.PI)), fl = air * (.95 + .55 * Math.sin(t * 38)) + shiver * .25 * (1 + Math.sin(t * 50)) + going * .12 * (1 + Math.sin(ph)); wL.rotation.set(0, 0, 0); wR.rotation.set(0, 0, 0); wL.rotateZ(fl * 1.35 + .1); wR.rotateZ(-fl * 1.35 - .1); wL.rotateY(.12 + fl * .3); wR.rotateY(-.12 - fl * .3); cut.rotation.set(Math.sin(t * 23) * .05 * (air + shiver), 0, Math.cos(ph) * .06 * going);
    /* 脚 */
    for (const { s, foot, shin, frill } of legs) { const f = Math.sin(ph + (s > 0 ? 0 : Math.PI)), lift = Math.max(0, Math.cos(ph + (s > 0 ? 0 : Math.PI))) * going, tuck = 1 - clamp(stand * 3); foot.visible = shin.visible = stand > .03; foot.position.set(s * .072, lift * .055 - air * .015, .01 + f * .055 * going - air * .07); foot.rotation.set(air * .9 - lift * .35, s * .16, 0); foot.scale.setScalar(1 - tuck * .5);
      const hip = tmp.set(s * .085, .085, -.02).applyEuler(body.rotation).add(body.position), an = V(foot.position.x, foot.position.y + .02, foot.position.z - .02), d = hip.clone().sub(an), L = Math.max(.02, d.length()); shin.position.copy(an).addScaledVector(d, .5); shin.scale.set(1, L, 1); shin.quaternion.copy(ql.setFromUnitVectors(UP, d.normalize())); frill.position.set(s * .083, .024, -.02); }
    state.steam = mix(1, .35, smooth(CUE.jump1, CUE.walk, t)); state.step = Math.floor(ph / Math.PI); root.updateMatrixWorld(true); state.beak.set(0, -.01, .145).applyMatrix4(head.matrixWorld); return state;
  }
  return { G: root, pose, state };
}

/* 盘边的配菜；其中一颗李子会被它带下桌 */
export function dressPlatter(M, room) {
  setSeed(88); const G = new THREE.Group(), [px, py, pz] = [.37, 1.045, -4.5], lf = [];
  for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283 + rnd(-.1, .1), s = new THREE.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(.026, .03, 0, .085); s.quadraticCurveTo(-.026, .03, 0, 0); const g = new THREE.ExtrudeGeometry(s, { depth: .003, bevelSize: .002, bevelThickness: .002, bevelSegments: 1 }); g.rotateX(-Math.PI / 2 + rnd(.1, .4)); g.rotateY(-a + Math.PI / 2 + rnd(-.7, .7)); g.translate(Math.cos(a) * .37, .012, Math.sin(a) * .235); lf.push(g); } G.add(mesh(merge(lf), M.green));
  for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283 + .5, r = .036; G.add(mesh(new THREE.SphereGeometry(r, 22, 16), i % 2 ? M.plum : M.apple, Math.cos(a) * .395, r + .012, Math.sin(a) * .25)); }
  G.position.set(px, py - .02, pz); const roller = room.userData.roller = mesh(new THREE.SphereGeometry(.038, 24, 18), M.plum); room.add(G, roller);
  return { roll(t) { const k = clamp((t - CUE.jump1 - .1) / 1.1), f = Math.max(0, t - CUE.jump1 - 1.2); const x = px + .2 + k * .1, z = pz + .24 + k * .52; let y = py + .026 - smooth(0, .15, k) * .012 - 2.6 * f * f, b = 0; if (y < .055) { b = f - .62; y = .055 + Math.abs(Math.sin(b * 9)) * .1 * Math.exp(-b * 3.5); } roller.position.set(x + f * .1, y, z + Math.min(f, 1.5) * .28); roller.rotation.set((k * .52 + Math.min(f, 1.5) * .28) / .038, 0, 0); return k > 0 && k < 1; } };
}

/* 读者自己的手：布袖子，毛毡手指 */
export function buildHand(M) {
  const G = new THREE.Group(), palm = sculpt((x, y, z) => smin(ell(x, y, z, 0, 0, 0, .036, .017, .043), ell(x, y, z, 0, 0, -.05, .023, .019, .035), .03), [0, 0, -.01], .25, 34, 24), f = []; G.add(mesh(palm, M.skin));
  for (let i = 0; i < 4; i++) { const x = (i - 1.5) * .0175, l = [.052, .064, .06, .046][i]; f.push(tube([[x, 0, .024], [x * 1.12, .004, .024 + l * .5], [x * 1.2, -.004, .03 + l]], .0092, 12, 9), at(new THREE.SphereGeometry(.0093, 12, 9), x * 1.2, -.004, .03 + l)); } f.push(tube([[.026, -.002, -.018], [.05, .002, .006], [.057, 0, .032]], .0102, 12, 9), at(new THREE.SphereGeometry(.0103, 12, 9), .057, 0, .032)); G.add(mesh(merge(f), M.skin));
  G.add(mesh(wobble(tube([[0, 0, -.07], [-.012, -.012, -.17], [-.05, -.06, -.36], [-.1, -.14, -.62]], .043, 26, 16), .006, 16), M.sleeve)); G.add(mesh(new THREE.TorusGeometry(.0415, .009, 9, 28), M.shawl, 0, 0, -.074)); const long = mesh(wobble(tube([[-.09, -.127, -.57], [-.213, -.205, -.9], [-.344, -.3, -1.2], [-.527, -.45, -1.56]], .0425, 30, 16), .006, 16), M.sleeve); long.visible = false; long.userData.live = true; G.add(long); G.userData.long = long; /* 离镜头远的时候，袖子要接到画面外 */ G.visible = false; G.traverse(o => { o.castShadow = false; }); return G;
}
