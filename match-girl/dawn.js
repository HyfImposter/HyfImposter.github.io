// 新年清晨：她一动不动。人们的影子，和一根没有人注意到的金线
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rnd, setSeed, clamp, smooth, mix, tube, mesh } from './craft.js';
import { dress, whenModel } from './puppet.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z), flat = g => g.index ? g.toNonIndexed() : g;

export function buildDawn(M, girl, mats, models) {
  setSeed(1846);
  /* 睡着一样的脸 */
  const head = new THREE.Group(), awake = [...girl.head.children]; head.add(dress(models.girlHeadSleep, mats, { hair: { honey: [900, .024] } })); head.visible = false; girl.head.add(head);
  /* 一夜的雪，落在朝上的地方 */
  const pick = (g, n, up, o, low = -9) => { const p = g.attributes.position, N = g.attributes.normal, list = []; for (let k = 0; k < 60000 && list.length < n; k++) { const i = Math.floor(rnd(0, p.count - 1)); if (N.getY(i) > up && p.getY(i) > low) list.push(V(p.getX(i) + o[0], p.getY(i) + o[1] + .003, p.getZ(i) + o[2])); } return list; };
  const blank = n => Array.from({ length: n }, () => V(0, 0, 0)), spots = blank(620), bodySpots = blank(850); /* 先留好位置，模型到了再算雪落在哪 */
  const frost = (list, s) => { const m = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), M.snow, list.length), t = new THREE.Matrix4(), q = new THREE.Quaternion(); list.forEach((p, i) => { const r = rnd(.35, 1) ** 2 * s + .004; m.setMatrixAt(i, t.compose(p, q, V(r * 1.25, r * .75, r * 1.25))); }); m.castShadow = false; m.receiveShadow = true; m.visible = false; return m; };
  const fh = frost(spots, .0115), fb = frost(bodySpots, .0105); head.add(fh); girl.body.add(fb);
  const settleOn = (m, l, found) => { found.forEach((p, i) => { if (l[i]) l[i].copy(p); }); const t = new THREE.Matrix4(); l.forEach((p, i) => { m.getMatrixAt(i, t); t.setPosition(p); if (i >= found.length) t.makeScale(0, 0, 0); m.setMatrixAt(i, t); }); m.instanceMatrix.needsUpdate = true; m.boundingSphere = null; flakes.forEach(f => { if (f.m === m) m.getMatrixAt(f.i, f.t); }); };
  /* 读者可以替她拂掉这些雪：谁离手指近，谁就落下来 */
  const flakes = [[fh, spots], [fb, bodySpots]].flatMap(([m, l]) => l.map((p, i) => { const t = new THREE.Matrix4(); m.getMatrixAt(i, t); return { m, p, i, t, on: true }; })), gone = new THREE.Matrix4().makeScale(0, 0, 0), sp = V(0, 0, 0);
  whenModel(models.girlHeadSleep, () => settleOn(fh, spots, pick(models.girlHeadSleep.honey, 620, .8, [0, 0, 0], .42))); whenModel(models.girlBody, () => settleOn(fb, bodySpots, [...pick(models.girlBody.linenC, 520, .86, [0, 0, 0], .12), ...pick(models.girlBody.knit, 330, .6, [0, 0, 0])]));
  /* 缠在手指上的金线，顺着膝盖垂到雪里 */
  const gold = new THREE.MeshStandardMaterial({ color: '#f0b04a', emissive: '#ff9a30', emissiveIntensity: .2, roughness: .45 }), P = [[-.055, .655, .632], [-.095, .667, .655], [-.14, .652, .66], [-.135, .622, .664], [-.095, .612, .672], [-.07, .635, .682], [-.1, .662, .69], [-.142, .65, .697], [-.165, .61, .702], [-.18, .55, .702], [-.2, .47, .69], [-.215, .36, .71], [-.24, .25, .76], [-.27, .13, .84], [-.34, .04, .95], [-.45, .03, 1.0], [-.52, .035, 1.08]];
  const thread = mesh(tube(P, .0042, 110, 6), gold); thread.castShadow = false; thread.visible = false; girl.body.add(thread);
  const glint = new THREE.Vector3(), curve = new THREE.CatmullRomCurve3(P.map(p => V(...p)));

  /* 人们：站在画面外，只有影子照进来 */
  const ghost = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }), crowd = new THREE.Group(), L = (p, s = 18) => new THREE.LatheGeometry(p.map(q => new THREE.Vector2(...q)), s);
  const person = (parts, x, z, s) => { const m = new THREE.Mesh(mergeGeometries(parts.map(flat)), ghost); m.castShadow = true; m.frustumCulled = false; m.scale.setScalar(s); m.userData.home = V(x, 0, z); crowd.add(m); return m; };
  const ball = (r, y, x = 0) => new THREE.SphereGeometry(r, 16, 12).translate(x, y, 0);
  person([L([[0, 0], [.2, 0], [.26, .9], [.36, 1.5], [.4, 2.1], [.3, 2.35], [0, 2.42]]), ball(.24, 2.62), L([[0, 2.78], [.42, 2.78], [.42, 2.82], [.25, 2.84], [.27, 3.3], [0, 3.3]])], 2.35, 2.5, 1);
  person([L([[0, 0], [.72, 0], [.6, .5], [.34, 1.35], [.38, 1.9], [.27, 2.15], [0, 2.2]]), ball(.23, 2.4), ball(.29, 2.45, .05)], 3.25, 2.35, 1.02);
  person([L([[0, 0], [.42, 0], [.36, .4], [.22, .85], [.22, 1.2], [0, 1.32]]), ball(.2, 1.5), L([[0, 1.62], [.26, 1.6], [.2, 1.74], [0, 1.78]])], 2.86, 1.9, .95);
  person([L([[0, 0], [.22, 0], [.3, 1.2], [.42, 1.9], [.3, 2.15], [0, 2.2]]), ball(.25, 2.42), L([[0, 2.55], [.34, 2.53], [.26, 2.68], [0, 2.72]])], 4.15, 2.6, 1.05);
  crowd.visible = false;

  const burnt = girl.arms.map(a => a.userData.sticks);
  return {
    crowd, thread, gold,
    on(v) { awake.forEach(o => { o.visible = !v; }); head.visible = fh.visible = fb.visible = thread.visible = v; for (const [st, tp] of burnt) { st.material = v ? M.dark : M.match; tp.material = v ? M.char : M.red; } if (!v) crowd.visible = false; },
    /* 在屏幕 (x, y) 处拂一下，半径 r（都以屏幕高度为单位）；返回落下来的雪的位置 */
    top: () => head.localToWorld(V(0, .5, .12)), brush(cam, x, y, asp, r) { const out = []; for (const f of flakes) if (f.on) { sp.copy(f.p).applyMatrix4(f.m.matrixWorld); const w = sp.clone(); sp.project(cam); if (Math.hypot((sp.x * .5 + .5 - x) * asp, .5 - sp.y * .5 - y) < r) { f.on = false; f.m.setMatrixAt(f.i, gone); f.m.instanceMatrix.needsUpdate = true; out.push(w); } } return out; },
    /* 剩下的自己落下来 */
    drop(k) { const l = flakes.filter(f => f.on), out = []; for (const f of l) if (Math.random() < k || l.length < 40) { f.on = false; f.m.setMatrixAt(f.i, gone); f.m.instanceMatrix.needsUpdate = true; out.push(f.p.clone().applyMatrix4(f.m.matrixWorld)); } return out; },
    get brushed() { return flakes.filter(f => !f.on).length / flakes.length; },
    snowBack() { for (const f of flakes) { f.on = true; f.m.setMatrixAt(f.i, f.t); } fh.instanceMatrix.needsUpdate = fb.instanceMatrix.needsUpdate = true; },
    /* 影子慢慢移进来，停一会儿，再离开；k 0→1 走近，out 0→1 走远 */
    people(k, out, t) { crowd.visible = k > .001 && out < .999; crowd.children.forEach((m, i) => { const a = smooth(i * .1, .62 + i * .1, k), b = smooth(i * .08, .66 + i * .08, out), w = (a > .02 && a < .98) || (b > .02 && b < .98) ? 1 : 0; m.position.set(m.userData.home.x + (1 - a) * 4.4 + b * 5, Math.abs(Math.sin(t * 4 + i)) * .035 * w, m.userData.home.z + (1 - a) * .7); m.rotation.z = Math.sin(t * 4 + i) * .025 * w + (i === 2 ? 0 : .03 * a * (1 - b)); }); },
    /* 阳光沿着金线滑过去 */
    spark(u, out) { curve.getPoint(clamp(u), glint); return out.copy(glint).applyMatrix4(girl.body.matrixWorld); },
  };
}
