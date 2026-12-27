// 奶奶：火光一针一线织出来的布偶，以及最后的拥抱
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rnd, setSeed, clamp, noise, tube, mesh, rbox } from './craft.js';
import { dress, puppetMats } from './puppet.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const flat = g => g.index ? g.toNonIndexed() : g, merge = a => mergeGeometries(a.map(flat));
export const HOME = V(.72, -.04, 1.3);
export const ground = (x, z) => noise(x * .7, z * .7) * .1 + noise(x * 2.4, z * 2.4) * .03 - .1;

const FL = .42; /* 雕塑里地面的高度 */
const uni = { uK: { value: 0 }, uT: { value: 0 }, uGold: { value: 0 } };

export function buildGranny(M, T, models) {
  setSeed(1807);
  const root = new THREE.Group(), stand = new THREE.Group(), hug = new THREE.Group(), mats = puppetMats(T, uni), HP = [0, 2.36, .05], hair = { wool: [900, .022], knit: [1100, .03] }; root.add(stand, hug); root.position.copy(HOME); stand.position.y = hug.position.y = -FL;
  stand.add(dress(models.grannyBody, mats, { uni, hair })); const head = new THREE.Group(); head.position.set(...HP); head.add(dress(models.grannyHead, mats, { uni, off: HP, hair })); stand.add(head);
  const arms = [-1, 1].map(s => { const p = [s * .34, 2.22, .02], a = new THREE.Group(); a.position.set(...p); a.add(dress(models[s < 0 ? 'grannyArmR' : 'grannyArmL'], mats, { uni, off: p })); stand.add(a); return a; });
  hug.add(dress(models.hug, mats, { uni, hair: { ...hair, honey: [900, .024] } })); hug.visible = false;
  const gold = new THREE.MeshStandardMaterial({ color: '#f0b04a', emissive: '#ff9a30', emissiveIntensity: .8, roughness: .8 });
  /* 飞起来时才看得见的脚 */
  const feet = dress(models.grannyFeet, mats, { uni }); feet.visible = false; hug.add(feet);

  /* 空中游走的金线：织的时候飞向她，散的时候飞走 */
  const NT = 15, tm = new THREE.Matrix4(), tq = new THREE.Quaternion(), te = new THREE.Euler(), ts = V(1, 1, 1), threads = new THREE.InstancedMesh(tube([[0, 0, 0], [.07, .05, .2], [.03, .1, .42], [-.05, .05, .64], [0, -.03, .86]], .0032, 34, 5), gold, NT), td = Array.from({ length: NT }, () => ({ t: rnd(), a: rnd(0, 6.283), y: rnd(.2, 2.4), s: rnd(.5, 1.2) })); threads.frustumCulled = false; threads.castShadow = false;

  /* 雪里插着的那把火柴，和烧完掉下的 */
  const NM = 21, bx = -1.0, bz = 1.9, sticks = new THREE.InstancedMesh(rbox(.026, .42, .026, .005).translate(0, .21, 0), M.match, NM), tips = new THREE.InstancedMesh(new THREE.SphereGeometry(.026, 10, 8).translate(0, .43, 0), M.red, NM), used = new THREE.InstancedMesh(rbox(.024, .024, .3, .005), M.char, NM);
  for (let i = 0; i < NM; i++) { const a = rnd(0, 6.283), r = Math.sqrt(rnd()) * .11, x = rnd(-.6, 1.1), z = rnd(2.3, 3.5); tm.compose(V(bx + Math.cos(a) * r, ground(bx, bz) - .06, bz + Math.sin(a) * r), tq.setFromEuler(te.set(Math.sin(a) * r * 2.4, 0, -Math.cos(a) * r * 2.4)), ts); sticks.setMatrixAt(i, tm); tips.setMatrixAt(i, tm); tm.compose(V(x, ground(x, z) + .02, z), tq.setFromEuler(te.set(rnd(-.1, .1), rnd(0, 6.28), 0)), ts); used.setMatrixAt(i, tm); }
  const props = new THREE.Group(); for (const o of [sticks, tips, used]) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; } props.add(sticks, tips, used, threads);

  return {
    root, stand, hug, props, uni, head, feet, threads, total: NM,
    left(n) { sticks.count = tips.count = n; used.count = NM - n; },
    /* 一格一格地演：t 时间，k 织好的程度，call 被呼唤时俯身，dk 正在织（正）还是在散（负） */
    step(t, k, call, dk, from) {
      const j = () => (Math.random() - .5) * .004, b = Math.sin(t * 1.7), busy = Math.abs(dk) > .02; uni.uT.value = t * 1.3; uni.uK.value = k; stand.traverse(o => { if (o.isMesh) o.castShadow = k > .6; });
      stand.rotation.set(.02 + call * .1, 0, b * .008); head.rotation.set(.12 + call * .16 + b * .012 + j(), -.08 + j(), -.05 - call * .1 + j()); arms.forEach((a, i) => { const s = i ? 1 : -1; a.rotation.set(-.05 - call * .16 + b * .02 + j(), s * -.1 * call, s * (.06 - .1 * call) + j()); });
      td.forEach((d, i) => {
        d.t += .035 * d.s * (busy ? 1 : .25); if (d.t > 1) { d.t = 0; d.a = rnd(0, 6.283); d.y = rnd(.2, 2.4); }
        const T1 = dk >= 0 ? d.t : 1 - d.t, r = .5 + .1 * Math.sin(d.a * 3), g = V(HOME.x + Math.sin(d.a) * r, d.y, HOME.z + Math.cos(d.a) * r), o = dk >= 0 ? from.clone() : V(g.x + Math.sin(d.a) * 1.2, g.y + 1.1, g.z + Math.cos(d.a) * .8), arc = Math.sin(T1 * Math.PI);
        o.lerp(g, T1).add(V(Math.sin(T1 * 7 + d.a), Math.sin(T1 * 5 + d.a * 2), Math.cos(T1 * 6 + d.a)).multiplyScalar(.2 * arc)); ts.setScalar(arc * d.s * clamp(k * 3) * clamp(1.25 - k * (busy ? .4 : 1.1)) + .0001); threads.setMatrixAt(i, tm.compose(o, tq.setFromEuler(te.set(Math.sin(T1 * 4 + d.a), d.a + T1 * 5, 0)), ts));
      }); threads.instanceMatrix.needsUpdate = true; ts.setScalar(1);
    },
  };
}
