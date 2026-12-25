// 除夕夜的街：大人只顾赶路，窗子里亮着她后来在火光里看见的东西
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rnd, setSeed, mix, clamp, smooth, noise, rbox, wobble, ell, smin, sculpt, lathe, tube, mesh, weld } from './craft.js';
import { dress } from './puppet.js';
import { makeFlame } from './stage.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), flat = g => g.index ? g.toNonIndexed() : g, merge = a => mergeGeometries(a.map(flat));
const at = (g, x, y, z, rx = 0, ry = 0, rz = 0, s = 1) => g.applyMatrix4(new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(s, s, s)));
export const END = 22, LANE = .6, DASH = 7.6;
const ZF = -1.7; /* 房子的正面 */
export const floor = (x, z) => noise(x * .6, z * .8, 3) * .07 + noise(x * 2.3, z * 2.3, 5) * .022 - .06 + smooth(-.9, ZF, z) * .16 - .05 * Math.exp(-(((z - 2.1) / .13) ** 2)) - .05 * Math.exp(-(((z - 3.1) / .13) ** 2));

export function buildTown(M, T, mats, models) {
  setSeed(1231);
  const G = new THREE.Group(), set = new THREE.Group(), flames = [], wins = [], lamps = []; G.add(set); G.visible = false;
  const glow = (c, i) => new THREE.MeshStandardMaterial({ map: T.rep('paper', .9, .9), emissiveMap: T.rep('paper', .9, .9), emissive: new THREE.Color(c), emissiveIntensity: i, roughness: 1 });
  const warmW = glow('#ff9a48', 1.15), farW = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff9d4c').multiplyScalar(1.1) }), paint = c => { const m = M.clay.clone(); m.color.set(c); m.map = T.rep('clayC', .5, .5); m.bumpMap = T.rep('clayB', .7, .7); return m; };
  const trim = M.dark, cream = paint('#cdbf9f'), snowM = M.snow.clone(); snowM.bumpMap = T.rep('snowB', 1);

  /* 窗：真的有深度，里面是一间小屋 */
  const windowAt = (x, y, w, h, deep, shut) => {
    const z = ZF, bars = []; for (const a of [-1, 1]) { bars.push(at(rbox(.09, h + .14, .12, .02), x + a * (w / 2 + .02), y + h / 2, z + .01)); bars.push(at(rbox(w + .2, .09, .13, .02), x, y + (a > 0 ? h + .03 : -.03), z + .01)); }
    bars.push(at(rbox(.045, h, .05, .012), x, y + h / 2, z - .08), at(rbox(w, .045, .05, .012), x, y + h * .62, z - .08)); set.add(mesh(merge(bars), cream));
    set.add(mesh(wobble(rbox(w + .34, .1, .24, .045, true), .02, 5, x), snowM, x, y - .03 + .02, z + .1));
    if (deep) { const D = 1.15, box = [at(new THREE.PlaneGeometry(w + 1.4, h + .9), x, y + h / 2, z - .3 - D), at(new THREE.PlaneGeometry(D, h + .9), x - w / 2 - .55, y + h / 2, z - .3 - D / 2, 0, Math.PI / 2), at(new THREE.PlaneGeometry(D, h + .9), x + w / 2 + .55, y + h / 2, z - .3 - D / 2, 0, -Math.PI / 2)]; const b = mesh(merge(box), warmW); b.castShadow = false; set.add(b); set.add(mesh(rbox(w + 1.1, .06, D, .01), M.wood, x, y - .42, z - .3 - D / 2)); wins.push(x); }
    else { const p = mesh(new THREE.PlaneGeometry(w, h), farW, x, y + h / 2, z - .24); p.castShadow = p.receiveShadow = false; set.add(p); }
    /* 窗帘 */
    for (const s of [-1, 1]) { const g = new THREE.PlaneGeometry(w * .3, h * .96, 18, 12), q = g.attributes.position; for (let i = 0; i < q.count; i++) { const u = q.getX(i), t = q.getY(i) / h + .5, k = 1 - .45 * Math.exp(-(((t - .38) / .2) ** 2)); q.setXYZ(i, (u + s * w * .15) * k - s * w * .15 + s * w * .37, q.getY(i), Math.sin(u * 60) * .02); } g.computeVertexNormals(); set.add(mesh(g, M.curtain, x, y + h / 2, z - .16)); }
    if (shut) for (const s of [-1, 1]) { const b = [at(wobble(rbox(w * .46, h + .1, .06, .02, true), .008, 4, x + s), 0, 0, 0)]; for (let i = 0; i < 7; i++) b.push(at(rbox(w * .36, .035, .05, .012), 0, -h * .4 + i * h * .133, .03, .5)); set.add(mesh(merge(b), shut, x + s * (w * .76 + .06), y + h / 2, z + .05, 0, s * -.12)); }
  };
  const teal = paint('#3f5f5c'), rust = paint('#7a3a2c'), navy = paint('#3a4a63');
  /* 阶梯山墙的老房子 */
  const house = (cx, w, H, color, wn, dx, shut) => {
    const s = new THREE.Shape(), n = 4, a = w / 2, st = a * .8 / n, up = .62; s.moveTo(-a, -.4); s.lineTo(a, -.4); s.lineTo(a, H); for (let i = 1; i <= n; i++) { s.lineTo(a - (i - 1) * st, H + (i - 1) * up + (i > 1 ? 0 : 0)); s.lineTo(a - i * st, H + (i - 1) * up); s.lineTo(a - i * st, H + i * up); } for (let i = n; i >= 1; i--) { s.lineTo(-a + i * st, H + i * up); s.lineTo(-a + i * st, H + (i - 1) * up); if (i > 1) s.lineTo(-a + (i - 1) * st, H + (i - 1) * up); } s.lineTo(-a, H); s.closePath();
    const hole = (x, y, ww, h) => { const p = new THREE.Path(); p.moveTo(x - ww / 2, y); p.lineTo(x - ww / 2, y + h); p.lineTo(x + ww / 2, y + h); p.lineTo(x + ww / 2, y); p.closePath(); s.holes.push(p); };
    for (const [x, y, ww, h] of wn) hole(x, y, ww, h); if (dx !== null) hole(dx, -.1, 1.1, 2.75);
    set.add(mesh(new THREE.ExtrudeGeometry(s, { depth: .26, bevelSize: .03, bevelThickness: .03, bevelSegments: 2 }), paint(color), cx, 0, ZF - .29));
    for (const [x, y, ww, h, deep] of wn) windowAt(cx + x, y, ww, h, deep, shut);
    /* 山墙每一级上的雪 */
    const caps = []; for (let i = 1; i <= n; i++) for (const q of [-1, 1]) caps.push(at(wobble(rbox(st + .1, .17, .5, .07, true), .03, 3, cx + i * q), q * (a - (i - .5) * st), H + (i - 1) * up + .08, -.14)); caps.push(at(wobble(rbox(2 * (a - n * st) + .12, .2, .5, .08, true), .03, 3, cx), 0, H + n * up + .09, -.14)); set.add(mesh(merge(caps), snowM, cx, 0, ZF));
    const r = new THREE.Shape(); r.moveTo(-a + .05, H - .2); r.lineTo(0, H + n * up - .5); r.lineTo(a - .05, H - .2); r.closePath(); set.add(mesh(new THREE.ExtrudeGeometry(r, { depth: 3.4, bevelEnabled: false }), snowM, cx, 0, ZF - 3.75));
    /* 石脚、腰线、冰凌、门 */
    set.add(mesh(wobble(rbox(w - .04, .1, .14, .03, true), .012, 3, cx), cream, cx, 3.62, ZF + .04), mesh(wobble(rbox(w - .1, .09, .2, .04, true), .025, 4, cx), snowM, cx, 3.7, ZF + .08)); const ic = []; for (let i = 0; i < w * 5; i++) { const l = rnd(.06, .3) * (.7 + .5 * noise(i, cx)); ic.push(at(new THREE.ConeGeometry(rnd(.012, .026), l, 6), rnd(-a + .1, a - .1), 3.57 - l / 2, ZF + .1, Math.PI)); } const ice = mesh(merge(ic), M.ice, cx); ice.castShadow = false; set.add(ice);
    if (dx !== null) { const x = cx + dx, pl = []; for (let i = 0; i < 5; i++) pl.push(at(wobble(rbox(.215, 2.7, .07, .02, true), .008, 3, i + cx), x - .43 + i * .215, 1.25, ZF - .1)); for (const y of [.4, 2.1]) pl.push(at(rbox(1.02, .13, .05, .02), x, y, ZF - .05)); set.add(mesh(merge(pl), shut || rust)); const fr = [at(rbox(.13, 2.95, .16, .03), x - .6, 1.25, ZF + .02), at(rbox(.13, 2.95, .16, .03), x + .6, 1.25, ZF + .02), at(rbox(1.5, .17, .2, .04), x, 2.76, ZF + .04)]; set.add(mesh(merge(fr), trim), mesh(new THREE.SphereGeometry(.05, 14, 10), M.brass, x + .36, 1.2, ZF - .02), mesh(wobble(rbox(1.5, .16, .6, .06, true), .02, 4, x), snowM, x, .06, ZF + .25)); const wr = []; for (let i = 0; i < 60; i++) { const q = i / 60 * 6.283; wr.push(at(new THREE.ConeGeometry(.022, .15, 4), x + Math.cos(q) * .23 + rnd(-.02, .02), 1.95 + Math.sin(q) * .23 + rnd(-.02, .02), ZF + rnd(-.02, .05), rnd(-.5, .5), 0, q + rnd(-.9, .9))); } set.add(mesh(merge(wr), M.green)); const bb = []; for (let i = 0; i < 7; i++) { const q = i / 7 * 6.283 + .3; bb.push(at(new THREE.SphereGeometry(.032, 10, 8), x + Math.cos(q) * .23, 1.95 + Math.sin(q) * .23, ZF + .06)); } set.add(mesh(merge(bb), M.red)); }
  };
  const up2 = (H, xs) => xs.map(x => [x, H - 1.55, .72, 1.15, 0]);
  house(-7.6, 6.2, 5.6, '#7d5a48', [[-1.4, 1, 1.3, 1.75, 1], [1.4, 1, 1.3, 1.75, 1], ...up2(5.6, [-1.6, 0, 1.6])], null, teal);
  house(-1.2, 6.2, 6.3, '#8a6f4e', [[1.75, 1, 1.3, 1.75, 1], ...up2(6.3, [-1.7, 0, 1.7])], -.6, navy);
  house(5.0, 5.8, 5.4, '#7b4a3c', [[-.6, .8, 2.0, 2.0, 1], ...up2(5.4, [-1.5, .1, 1.6])], 1.75, teal);
  house(11.1, 6.0, 6.5, '#5f6b66', [[-1.6, 1, 1.25, 1.75, 1], [1.7, 1, 1.25, 1.75, 1], ...up2(6.5, [-1.7, 0, 1.7])], 0, rust);
  house(17.6, 6.6, 5.7, '#8b6a45', [[-1.7, .8, 2.0, 2.0, 1], [1.65, .8, 2.0, 2.0, 1], ...up2(5.7, [-1.9, 0, 1.9])], null, navy);
  house(26.2, 6.6, 6.2, '#74473a', [[-1.2, 1, 1.3, 1.75, 1], ...up2(6.2, [-1.7, 0, 1.7])], 1, teal);
  house(32.6, 6.0, 5.5, '#6a6356', [[0, 1, 1.3, 1.75, 1], ...up2(5.5, [-1.5, 1.5])], null, rust);
  /* 两座房子中间的缺口：背风的墙角；其余的窄缝堵上 */
  for (const [a, w] of [[-4.4, .7], [2.0, .5], [8.0, .5], [14.2, .5], [29.55, .5]]) set.add(mesh(rbox(w, 7, .1, .02), M.char, a, 3, ZF - .4));
  set.add(mesh(new THREE.PlaneGeometry(2.4, 7), M.char, 21.9, 3, ZF - 2.6));

  /* 雪地：车辙和被踩乱的路 */
  const gd = new THREE.PlaneGeometry(52, 12, 420, 96); gd.rotateX(-Math.PI / 2); const q = gd.attributes.position, uv = gd.attributes.uv; for (let i = 0; i < q.count; i++) { const x = q.getX(i) + 13, z = q.getZ(i) + 4; q.setXYZ(i, x, floor(x, z) + noise(x * 5.5, z * 5.5, 9) * .016 * smooth(3.6, 1.6, z), z); uv.setXY(i, x * 1.6, z * 1.6); } gd.computeVertexNormals(); set.add(mesh(gd, snowM));

  /* 街灯 */
  for (const x of [-3.9, 8.1, 14.35, 23.9]) { lamps.push(x); const z = -.95; set.add(mesh(lathe([[.17, -.1], [.17, .08], [.1, .16], [.06, .3], [.045, 1.2], [.065, 1.25], [.045, 1.3], [.04, 2.9], [.09, 2.96], [.05, 3.02]], 14), M.black, x, 0, z)); const f = []; for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .785; f.push(tube([[Math.cos(a) * .13, 3.02, Math.sin(a) * .13], [Math.cos(a) * .2, 3.5, Math.sin(a) * .2]], .014, 3, 5)); } f.push(at(new THREE.CylinderGeometry(.03, .25, .18, 4), 0, 3.6, 0, 0, .785)); set.add(mesh(merge(f), M.black, x, 0, z), mesh(wobble(new THREE.SphereGeometry(.24, 16, 8, 0, 7, 0, 1.4), .02, 6), snowM, x, 3.55, z)); const fl = makeFlame(.24); fl.position.set(x, 3.14, z); G.add(fl); flames.push(fl); }

  /* 窗里的铁炉、烤鹅、圣诞树 */
  const shelf = ZF - .85, candle = (x, y, z) => { set.add(mesh(new THREE.CylinderGeometry(.022, .027, .26, 10), M.wax, x, y + .13, z)); const f = makeFlame(.1); f.position.set(x, y + .29, z); G.add(f); flames.push(f); };
  const st = dress(models.stove, mats); st.position.set(4.4, .3, shelf); st.scale.setScalar(.92); st.rotation.y = .12; G.add(st); const ember = mesh(new THREE.PlaneGeometry(.46, .56), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff6a1c').multiplyScalar(.8) }), 4.4, 1.03, shelf + .05); ember.castShadow = false; G.add(ember); for (const [x, s] of [[-.09, .2], [.03, .27], [.12, .19]]) { const f = makeFlame(s); f.position.set(4.4 + x, .84, shelf + .14); G.add(f); flames.push(f); }
  const gx = 15.9, ty = 1.05; set.add(mesh(rbox(1.9, .07, .8, .02), M.linen, gx, ty, shelf), mesh(new THREE.PlaneGeometry(1.9, .55), M.linen, gx, ty - .27, shelf + .4)); const roast = mesh(sculpt((x, y, z) => { let d = smin(ell(x, y, z, 0, .2, 0, .36, .22, .25), ell(x, y, z, -.22, .24, 0, .17, .17, .19), .1); for (const s of [-1, 1]) d = smin(d, smin(ell(x, y, z, .24, .17, s * .19, .15, .1, .085), ell(x, y, z, .42, .25, s * .15, .09, .035, .035), .06), .05); return d + noise(x * 16, y * 16, z * 16) * .005; }, [0, .2, 0], .8, 80, 50), M.bread, gx, ty + .05, shelf); set.add(roast, mesh(lathe([[0, 0], [.3, .005], [.52, .05], [.52, .06], [.3, .02], [0, .02]], 36), M.pewter, gx, ty + .04, shelf)); set.children.at(-1).scale.z = .64; for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283 + .3; set.add(mesh(new THREE.SphereGeometry(.055, 14, 10), i % 2 ? M.apple : M.plum, gx + Math.cos(a) * .43, ty + .12, shelf + Math.sin(a) * .25)); } candle(gx - .72, ty + .04, shelf + .05); candle(gx + .74, ty + .04, shelf + .02);
  const tx = 19.25, tg = []; for (let l = 0; l < 6; l++) { const r = .66 - l * .1, y = .75 + l * .32; for (let i = 0; i < 26 - l * 3; i++) { const a = i / (26 - l * 3) * 6.283 + l; tg.push(at(new THREE.ConeGeometry(.06, r * .95, 5), tx + Math.cos(a) * r * .5, y - .02 + rnd(-.02, .02), shelf + Math.sin(a) * r * .5 * .8, 0, -a, -1.95)); } tg.push(at(new THREE.ConeGeometry(r * .7, .5, 14), tx, y + .1, shelf)); } set.add(mesh(merge(tg), M.green)); for (let i = 0; i < 26; i++) { const k = rnd(), y = .72 + k * 1.75, r = .66 * (1 - k * .9) + .03, a = rnd(-.2, 3.34); if (i % 2) set.add(mesh(new THREE.SphereGeometry(.042, 12, 9), i % 4 > 1 ? M.red : M.brass, tx + Math.cos(a) * r, y, shelf + Math.sin(a) * r * .8)); else { const f = makeFlame(.07); f.position.set(tx + Math.cos(a) * r, y + .04, shelf + Math.sin(a) * r * .8); G.add(f); flames.push(f); } }
  for (const x of [-9, -6.2, .55, 9.5, 12.8, 25, 32.6]) candle(x + .1, .72, ZF - .6);
  weld(set);

  /* ───────── 她 ───────── */
  const girl = new THREE.Group(), body = new THREE.Group(), head = new THREE.Group(), slip = [], hair = { honey: [900, .024], knit: [700, .026] }; body.add(dress(models.girlStand, mats, { hair }), head); head.position.set(0, 1.3, -.02); head.add(dress(models.girlHead, mats, { hair }));
  const fl = []; for (let i = 0; i < 40; i++) { const a = rnd(0, 6.283), e = rnd(.7, 1.5); fl.push(at(new THREE.IcosahedronGeometry(rnd(.006, .015), 1), Math.sin(a) * Math.cos(e) * .278, .278 + Math.sin(e) * .27, Math.cos(a) * Math.cos(e) * .275 - .03)); } head.add(mesh(merge(fl), M.snow));
  const sticks = [], tips = []; const bundle = (n, x, y, z, r, tilt, L) => { for (let i = 0; i < n; i++) { const a = rnd(0, 6.283), k = Math.sqrt(rnd()) * r, e = new THREE.Euler(tilt + rnd(-.16, .16), 0, rnd(-.2, .2)), d = V(0, L / 2, 0).applyEuler(e), X = x + Math.cos(a) * k, Z = z + Math.sin(a) * k; sticks.push(at(rbox(.015, L, .015, .003), X, y, Z, e.x, 0, e.z)); tips.push(at(new THREE.SphereGeometry(.0165, 8, 6), X + d.x, y + d.y, Z + d.z)); } }; bundle(22, 0, .85, .25, .085, .12, .26); bundle(6, .225, 1.12, .535, .022, .35, .24); body.add(mesh(merge(sticks), M.match), mesh(merge(tips), M.red));
  const legs = [-1, 1].map(s => { const g = new THREE.Group(); g.position.set(s * .1, .535, 0); g.add(dress(models.girlLeg, mats)); const sl = mesh(merge([at(new THREE.SphereGeometry(1, 20, 12).scale(.075, .022, .15), 0, -.51, .06), at(new THREE.SphereGeometry(1, 20, 12, 0, 6.2832, 0, 1.6).scale(.078, .085, .1), 0, -.51, .115)]), M.shawl); g.add(sl); slip.push(sl); girl.add(g); return g; });
  const lost = slip.map((s, i) => { const o = mesh(s.geometry.clone().translate(0, .51, 0), M.shawl); o.scale.setScalar(1.12); o.visible = false; G.add(o); return o; }); girl.add(body); girl.scale.setScalar(1.12); G.add(girl);
  /* 脚印 */
  const NP = 66, prints = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 14).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#0d1c30', transparent: true, opacity: .42, depthWrite: false }), NP), pm = new THREE.Matrix4(), pq = new THREE.Quaternion(); for (let i = 0; i < NP; i++) { const x = -.2 + i * .345, z = LANE + (i % 2 ? .1 : -.1); prints.setMatrixAt(i, pm.compose(V(x, floor(x, z) + .012, z), pq, V(.095, 1, .043))); } prints.frustumCulled = false; G.add(prints);

  /* ───────── 大人 ───────── */
  const felt = c => { const m = M.black.clone(); m.color.set(c); return m; }, hatM = felt('#1d1b20'), scarfs = [M.shawl, M.green, M.curtain];
  const manP = dress(models.man, mats), womP = dress(models.woman, mats), bootP = dress(models.boot, mats), crowd = [];
  const adult = (w, z, dir, sp, x, k) => { const g = new THREE.Group(), b = new THREE.Group(), L = []; b.add((w ? womP : manP).clone()); if (w) b.add(mesh(new THREE.SphereGeometry(.23, 20, 16), M.skin, 0, 2.78, .05), mesh(sculpt((X, Y, Z) => Math.max(ell(X, Y, Z, 0, 0, -.03, .31, .33, .32), -ell(X, Y, Z, 0, -.03, .3, .2, .23, .3)), [0, 0, -.06], .6, 40, 30), scarfs[k % 3], 0, 2.82, 0)); else { b.add(mesh(new THREE.SphereGeometry(.22, 20, 16), M.skin, 0, 2.87, .02), mesh(new THREE.SphereGeometry(.235, 20, 16), M.dark, 0, 2.89, -.045), mesh(new THREE.TorusGeometry(.19, .1, 10, 24), scarfs[k % 3], 0, 2.66, .02, Math.PI / 2 - .15), mesh(lathe([[0, .02], [.38, 0], [.38, .025], [.225, .04], [.245, .52], [0, .54]], 26), hatM, 0, 2.95, 0, -.06)); for (const s of [-1, 1]) { const l = bootP.clone(); l.position.set(s * .16, .96, 0); g.add(l); L.push(l); } } g.add(b); g.scale.setScalar(rnd(.94, 1.04)); g.rotation.y = dir * Math.PI / 2; G.add(g); crowd.push({ g, b, L, z, dir, sp, x, k, w, span: z > 1 ? 13 : 8 }); };
  adult(0, -.62, -1, 1.15, 3.2, 0); adult(1, -.45, 1, 1.85, -4.5, 1); adult(0, -.75, 1, 1.3, -6, 2); adult(1, -.6, -1, 1.05, 7.4, 3); adult(0, 2.75, -1, 1.5, 9.5, 4);
  const wiper = crowd.at(-1);

  /* 两辆飞跑的马车 */
  const coach = new THREE.Group(), wheels = [], horses = [], lac = paint('#4a1d1a'), hp = dress(models.horse, mats);
  for (const o of [0, 9.6]) { const c = new THREE.Group(); c.position.x = o; coach.add(c); for (const z of [-.42, .42]) { const h = hp.clone(); h.position.set(0, 0, z); h.rotation.y = -Math.PI / 2; h.scale.setScalar(1.12); c.add(h); horses.push(h); }
    const b = new THREE.Group(); b.position.x = 3.7; c.add(b); b.add(mesh(wobble(rbox(2.0, 1.5, 1.35, .25, true), .015, 2), lac, .3, 1.95, 0), mesh(rbox(2.15, .1, 1.45, .04), M.black, .3, 2.75, 0), mesh(wobble(rbox(2.1, .16, 1.4, .07, true), .03, 3), snowM, .3, 2.86, 0), mesh(rbox(2.5, .12, .9, .04), M.black, .1, 1.12, 0), mesh(rbox(.7, .5, 1.1, .08, true), lac, -1.15, 1.5, 0), mesh(tube([[-1.3, 1.1, 0], [-2.6, 1.05, 0], [-4.2, 1.25, 0]], .035, 10, 6), M.dark)); for (const z of [-.69, .69]) { b.add(mesh(rbox(.75, .6, .03, .02), M.brass, .3, 2.2, z)); const gl = mesh(rbox(.63, .48, .05, .02), farW, .3, 2.2, z); gl.castShadow = false; b.add(gl); b.add(mesh(rbox(.14, .26, .14, .03), M.brass, -.85, 2.1, z * 1.12)); const f = makeFlame(.14); f.position.set(-.85, 2.05, z * 1.24); b.add(f); flames.push(f); }
    const dr = manP.clone(); dr.scale.setScalar(.8); dr.position.set(-1.1, 1.0, 0); dr.rotation.y = -Math.PI / 2; b.add(dr, mesh(new THREE.SphereGeometry(.19, 16, 12), M.skin, -1.1, 3.25, 0), mesh(lathe([[0, .02], [.32, 0], [.32, .025], [.2, .04], [.21, .42], [0, .44]], 22), hatM, -1.1, 3.32, 0));
    for (const [x, r] of [[-1.05, .52], [1.15, .72]]) for (const z of [-.78, .78]) { const p = [new THREE.TorusGeometry(r, .05, 8, 40)]; for (let i = 0; i < 10; i++) p.push(at(new THREE.CylinderGeometry(.02, .03, r, 6), Math.cos(i * .6283) * r / 2, Math.sin(i * .6283) * r / 2, 0, 0, 0, i * .6283 - Math.PI / 2)); p.push(at(new THREE.CylinderGeometry(.09, .09, .16, 14), 0, 0, 0, Math.PI / 2)); const w = mesh(merge(p), M.wood, x, r - .04, z); w.userData.live = true; w.userData.r = r; b.add(w); wheels.push(w); } }
  coach.visible = false; G.add(coach);

  const near = (list, x) => { let a = 1e9, b = 1e9, p = list[0]; for (const v of list) { const d = Math.abs(v - x); if (d < a) { b = a; a = d; p = v; } else if (d < b) b = d; } return [p, smooth(0, 1.4, b - a) * smooth(7, 2, a)]; };
  let ph = 0;
  return {
    G, girl, head, slip, lost, coach, wiper, crowd,
    window: x => near(wins, x), lampAt: x => near(lamps, x),
    reset() { ph = 0; coach.visible = false; prints.count = 0; lost.forEach(o => { o.visible = false; }); slip.forEach(o => { o.visible = true; }); crowd.forEach((c, i) => { c.X = c.x; }); },
    /* 平滑移动：人和镜头一起走；手脚仍然一格一格摆 */
    move(dt, gx, z, cx, t) {
      for (const f of flames) f.material.uniforms.t.value += dt; girl.position.set(gx, floor(gx, z) + .03, z);
      for (const c of crowd) { if (c !== wiper || !c.hold) { c.X += c.dir * c.sp * dt; if (c.X - cx > c.span) c.X -= c.span * 2; if (cx - c.X > c.span) c.X += c.span * 2; } c.g.position.set(c.X, floor(c.X, c.z) + .02, c.z); }
    },
    pose(dist, walking, wind) {
      const a = dist * 5.4, k = walking, s = Math.sin(a), j = () => (Math.random() - .5) * .006; legs[0].rotation.x = -s * .52 * k; legs[1].rotation.x = s * .52 * k; body.position.y = Math.abs(Math.cos(a)) * .028 * k; body.rotation.set(.05 + .05 * k + j(), s * .05 * k, s * .025 * k + j()); head.rotation.set(.1 - .16 * (1 - k) + j(), wind + j(), -.04 + s * .02 * k);
      prints.count = clamp(Math.floor((dist + .1) / .345), 0, NP);
      for (const c of crowd) { const p = c.X * 2.6 + c.k * 2, S = Math.sin(p); c.L.forEach((l, i) => { l.rotation.x = (i ? S : -S) * .5; }); c.b.position.y = Math.abs(Math.cos(p)) * .045; c.b.rotation.z = S * .022; c.b.rotation.x = .05; }
    },
    /* 马车冲过去：k 秒 */
    dash(k, x) { coach.visible = k > 0 && k < 4.2; coach.position.set(x + 11 - k * 9.5, -.03, 2.15); horses.forEach((h, i) => { const p = k * 15 + i * 1.7; h.position.y = Math.abs(Math.sin(p)) * .16; h.rotation.set(0, -Math.PI / 2, Math.sin(p) * .06); h.rotation.x = Math.sin(p) * .05; }); wheels.forEach(w => { w.rotation.z = k * 9.5 / w.userData.r; }); },
    /* 拖鞋飞出去，落在雪里 */
    fling(k, x) { lost.forEach((o, i) => { o.visible = k > 0; slip[i].visible = k <= 0; const q = clamp((k - i * .12) / .75), X = x + mix(.1, i ? 1.05 : -.75, q), Z = LANE + mix(0, i ? .75 : 1.05, q); o.position.set(X, floor(X, Z) + .03 + Math.sin(q * Math.PI) * .5, Z); o.rotation.set(q * 6.283 + (i ? .1 : 0), 1.57 + q * (i ? 2 : -1.4), i ? 0 : q * 6.6); }); },
  };
}

/* ───────── 大铁炉 ───────── */
export function buildStove(M, mats, models) {
  setSeed(1845); const G = new THREE.Group(), it = dress(models.stove, mats), flames = [], logs = []; G.add(it); for (const [x, z, r] of [[-.02, .16, .1], [.06, .04, -.5], [-.05, .06, .45]]) logs.push(at(wobble(new THREE.CylinderGeometry(.045, .05, .36, 10, 4), .012, 14, x * 9), x, .57 + (z < .1 ? .04 : 0), z, 0, r, Math.PI / 2)); G.add(mesh(merge(logs), M.char));
  const coal = new THREE.MeshBasicMaterial({ color: '#ff5a18' }), back = new THREE.MeshBasicMaterial({ color: '#ff7a2a' }), cg = []; for (let i = 0; i < 34; i++) cg.push(at(new THREE.IcosahedronGeometry(rnd(.018, .04), 0), rnd(-.2, .2), .535, rnd(-.02, .28), rnd(0, 3), rnd(0, 3))); G.add(mesh(merge(cg), coal), mesh(new THREE.PlaneGeometry(.5, .62), back, 0, .8, -.02)); G.children.slice(-2).forEach(o => { o.castShadow = false; });
  for (const [x, z, s] of [[-.12, .12, .24], [.02, .16, .33], [.13, .1, .25], [-.03, .06, .29]]) { const f = makeFlame(s); f.position.set(x, .6, z); G.add(f); flames.push([f, s]); }
  G.position.set(.72, -.06, 1.2); G.rotation.y = -.74; G.visible = false;
  return { G, mouth: (o, y = .8, z = .2) => o.set(0, y, z).applyMatrix4(G.matrixWorld), burn(dt, k, n) { for (const [f, s] of flames) { f.material.uniforms.t.value += dt; f.material.uniforms.on.value = k; f.scale.setScalar(s * (1 + n * .1)); } coal.color.set('#ff5a18').multiplyScalar((1.6 + n * .5) * k); back.color.set('#ff7226').multiplyScalar((.7 + n * .2) * k); } };
}
