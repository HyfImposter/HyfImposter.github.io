// 进书和出书：台灯下的旧书翻开，纸房子立起来，最里面那张画就是第一幕；读完以后画面缩回书里，书合上，天亮了
import * as THREE from 'three';
import { clamp, mix, smooth, noise, mesh } from '../craft.js';
import { buildDesk, ZB } from '../desk.js';
import { doll } from './paper.js';
import * as S from '../sound.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z);
/* 烫金封面中间的图案，中心在 (0,0)，大约 ±120 */
export const EMBLEM = {
  皇冠(g) { g.beginPath(); g.moveTo(-110, 70); g.lineTo(110, 70); g.lineTo(128, -50); g.lineTo(62, 8); g.lineTo(0, -92); g.lineTo(-62, 8); g.lineTo(-128, -50); g.closePath(); g.fill(); g.fillRect(-110, 84, 220, 16); for (const [x, y] of [[-128, -64], [0, -108], [128, -64]]) { g.beginPath(); g.arc(x, y, 13, 0, 7); g.fill(); } },
  豌豆(g) { g.lineWidth = 9; g.beginPath(); g.moveTo(-130, -40); g.quadraticCurveTo(0, 120, 130, -40); g.quadraticCurveTo(0, 30, -130, -40); g.stroke(); for (const [x, y, r] of [[-58, 8, 21], [0, 26, 25], [58, 8, 21]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } g.beginPath(); g.moveTo(128, -40); g.quadraticCurveTo(168, -70, 150, -110); g.stroke(); },
  衣架(g) { g.lineWidth = 11; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(0, -30); g.lineTo(150, 62); g.lineTo(-150, 62); g.closePath(); g.stroke(); g.beginPath(); g.moveTo(0, -30); g.lineTo(0, -58); g.arc(22, -82, 32, Math.PI * .82, Math.PI * 2.2); g.stroke(); },
  星星(g) { g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, r = i % 2 ? 50 : 118; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fill(); },
  花(g) { for (let i = 0; i < 6; i++) { g.save(); g.rotate(i * Math.PI / 3); g.beginPath(); g.ellipse(0, -62, 27, 46, 0, 0, 7); g.fill(); g.restore(); } g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(0, 0, 30, 0, 7); g.fill(); g.globalCompositeOperation = 'source-over'; g.beginPath(); g.arc(0, 0, 20, 0, 7); g.fill(); },
  心(g) { g.beginPath(); g.moveTo(0, 100); g.bezierCurveTo(-170, -10, -100, -130, 0, -48); g.bezierCurveTo(100, -130, 170, -10, 0, 100); g.fill(); },
  鸟(g) { g.beginPath(); g.moveTo(-140, 10); g.quadraticCurveTo(-60, -96, 0, 0); g.quadraticCurveTo(60, -96, 140, 10); g.quadraticCurveTo(70, -40, 14, 52); g.lineTo(-14, 52); g.quadraticCurveTo(-70, -40, -140, 10); g.fill(); },
  船(g) { g.beginPath(); g.moveTo(-120, 46); g.lineTo(120, 46); g.quadraticCurveTo(80, 104, 0, 104); g.quadraticCurveTo(-80, 104, -120, 46); g.fill(); g.fillRect(-4, -112, 8, 150); g.beginPath(); g.moveTo(14, -104); g.quadraticCurveTo(104, -40, 96, 30); g.lineTo(14, 30); g.fill(); g.beginPath(); g.moveTo(-14, -70); g.lineTo(-14, 30); g.lineTo(-84, 30); g.fill(); },
  城堡(g) { g.fillRect(-100, -10, 200, 110); for (const x of [-122, 0, 82]) { const w = x ? 44 : 60, q = x || -30; g.fillRect(q, -60, w, 160); g.beginPath(); g.moveTo(q - 8, -60); g.lineTo(q + w / 2, -128); g.lineTo(q + w + 8, -60); g.fill(); } g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(0, 62, 20, Math.PI, 0); g.lineTo(20, 100); g.lineTo(-20, 100); g.fill(); g.globalCompositeOperation = 'source-over'; },
  鞋(g) { g.beginPath(); g.moveTo(-120, 60); g.quadraticCurveTo(-134, -40, -96, -64); g.quadraticCurveTo(-60, 10, 20, 14); g.quadraticCurveTo(124, 18, 130, 60); g.closePath(); g.fill(); g.fillRect(-122, 60, 34, 44); },
};
export function bookends(b, book, folk) {
  const words = book.acts.flatMap(a => a.beats).filter(q => q.lines).flatMap(q => q.lines.map(t => t.replaceAll('|', ''))), t = book.title, cutAt = t.length > 5 ? Math.ceil(t.length / 2) : t.length, lines = t.length > 5 ? [t.slice(0, cutAt), t.slice(cutAt)] : [t];
  const look = { cloth: book.cover?.color || '#2f4668', lines, author: (book.from || '').split(/[，,（(]/)[0], emblem: EMBLEM[book.cover?.emblem] || EMBLEM.皇冠, folk: folk || (() => [doll(b.T, .34, { dress: '#a03a4a', hair: '#7a4a30' }), doll(b.T, .36, { boy: true, dress: '#3f6a78' })]), gift: book.gift ? b.part(book.gift, { long: .5 }) : null };
  while (words.length < 40) words.push(...(words.length ? words.slice(0, 40) : [t])); const desk = buildDesk(b.M, b.T, words, look), G = desk.G; G.visible = false;
  /* 灯：台灯、柔光、窗外 */
  const lamp = new THREE.PointLight('#ffc48c', 0, 11, 2), lo = new THREE.PointLight('#ffb064', 0, 7, 2), hi = new THREE.PointLight('#ffb064', 0, 7, 2), face = new THREE.PointLight('#ffb98a', 0, 6, 2), moon = new THREE.DirectionalLight('#7fa6dc', 0), hemi = new THREE.HemisphereLight('#5f86ad', '#2a2018', .3); lamp.castShadow = true; lamp.shadow.mapSize.set(b.small ? 512 : 1024, b.small ? 512 : 1024); lamp.shadow.radius = 4; lamp.shadow.bias = -.002; lamp.shadow.normalBias = .02; moon.castShadow = true; moon.shadow.mapSize.set(1024, 1024); Object.assign(moon.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: .5, far: 16 }); moon.shadow.bias = -.0006; moon.shadow.normalBias = .02; lamp.shadow.autoUpdate = moon.shadow.autoUpdate = false;
  lamp.position.copy(desk.lamp).add(V(.1, .35, .25)); face.position.set(1.6, 2.2, 1.6); hi.position.set(0, .75, .15); lo.position.set(-.5, 2.3, 3); moon.position.set(3.35, 5.1, -7.6); moon.target.position.set(.95, 0, .35); G.add(lamp, lo, hi, face, moon, moon.target, hemi);
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(9, 7), new THREE.ShaderMaterial({ uniforms: { m: { value: 0 } }, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform float m;varying vec2 v;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}void main(){vec3 n=mix(vec3(.03,.06,.12),vec3(.012,.024,.06),v.y);vec2 g=floor(v*vec2(90.,70.));n+=vec3(.7,.8,1.)*step(.988,h(g))*smoothstep(.5,.0,length(fract(v*vec2(90.,70.))-.5))*h(g+3.);vec3 d=mix(vec3(1.,.72,.45),vec3(.45,.62,.8),smoothstep(.25,.75,v.y));gl_FragColor=vec4(mix(n,d*.9,m),1.);}' })); sky.position.set(1.95, 2, -5.4); G.add(sky);
  let P = [], O = 0, U = 0, K = 0, vel = 0, dC = 0, dF = 0, n = 0, forced = 0, tw = 0, out = 0, sh = -1, m = 0;
  function aim() { desk.fit(b.asp); const f = 70, D = desk.S.h / 2 / Math.tan(THREE.MathUtils.degToRad(f / 2)), y = desk.S.y, z = desk.S.z; P = [b.tall ? { p: V(.68, 4.2, 3.4), l: V(.68, .05, .12), fov: b.hf(23) } : { p: V(.5, 3.1, 4), l: V(.5, .2, -.1), fov: 34 }, b.tall ? { p: V(0, 2.1, 5.2), l: V(0, .5, 0), fov: b.hf(34) } : { p: V(0, 1.75, 4.7), l: V(.05, .62, -.1), fov: 34 }, { p: V(0, y, z + D), l: V(0, y, z), fov: f }, b.tall ? { p: V(1.18, 3.5, 3.7), l: V(1.18, .1, .3), fov: b.hf(27.5) } : { p: V(1.25, 2.3, 3.9), l: V(1.05, .2, .1), fov: 32 }]; }
  const beat = (at, i, f) => { if (b.pt >= at && n === i) { n++; f(); } }, fx = b.post.fx;
  const shared = {
    aim, pose: () => dF > 0 ? b.blend([P[1], P[3]], dF) : b.blend(P, dC), get verb() { return {}; },
    light(dt, step) { const f = 1 + .02 * noise(b.f12 * .5, 3), near = smooth(1.2, 1.9, dC), up = smooth(.1, .9, U); lamp.intensity = mix(12, 1.2, m) * f; desk.shade.emissiveIntensity = mix(.95, .06, m); lo.intensity = mix(mix(4.5, 11, up), 2.4, m) * f; hi.intensity = 1.5 * up * f; face.intensity = mix(.5, .9, m); moon.color.set(m ? '#ffd2a0' : '#7fa6dc'); moon.intensity = m ? 5.8 : 1.1; hemi.color.set(m ? '#b9cbe2' : '#5f86ad'); hemi.groundColor.set(m ? '#8d7a68' : '#2a2018'); hemi.intensity = m ? 1.9 : .32; sky.material.uniforms.m.value = m; desk.pic.k.value = mix(mix(.55, .8, up), 1, near); desk.pic.live.value = near; if (b.f12 !== sh) { sh = b.f12; lamp.shadow.needsUpdate = moon.shadow.needsUpdate = true; } },
    look() { const near = smooth(1.1, 1.9, dC), at = b.ph === 'rest' ? V(.8, .2, .3) : V(0, .5, mix(.25, ZB, near)).lerp(V(1.2, .2, .4), dF); return { at, aperture: mix(4.2, 0, near), warm: m ? .35 : .4, expo: 1.35, iris: mix(1.9, 2.3, near) }; },
    moving: () => b.ph === 'leaf' || b.ph === 'back' || (b.ph === 'gate' && vel > .01), waiting: () => false, keys: [], probe: () => ({ i: b.ph, K }),
  };
  const show = () => { for (const s of b.scene.children) if (s.userData.set) s.visible = false; G.visible = true; b.warmWords = 1; b.shade = 0; };
  /* ── 翻开书，走进去 ── */
  const first = book.acts[0].name, turnOver = () => { b.go('leaf'); b.hint(''); n = 0; };
  const open = { ...shared, get verb() { return {}; }, back() { show(); fx.page = 0; S.room(); },
    reset() { show(); O = U = K = vel = dC = dF = n = forced = tw = m = 0; for (const k in b.help) delete b.help[k]; desk.gift.visible = false; desk.set(0, 0, 0); desk.pic.t.value = b.frames[first]?.texture || null; b.go('rest'); S.room(); },
    up(tap) { if (b.ph === 'rest' && tap && b.pt > 1) turnOver(); }, key() { b.ph === 'rest' ? turnOver() : forced = 1.2; }, act() { if (b.ph === 'rest') { if (b.pt > 1) turnOver(); } else forced = .5; },
    update(dt, step) {
      const { pt } = b; forced -= dt; fx.page = b.ph === 'gate' ? fx.page : 0;
      if (b.ph === 'rest') { dC = 0; b.black = 1 - smooth(.3, 2.6, pt); if (pt > 1.4) b.Vo.speak('title'); if (pt > 2.6 && b.Vo.done(.3)) { b.hint('轻点，翻开书'); if (pt > 11) turnOver(); } }
      else if (b.ph === 'leaf') { O = clamp(pt / 4.4); U = clamp((pt - 3.7) / 2.9); if (b.soft) { dC = pt > 1.1 ? 1 : 0; b.black = clamp(1.25 - Math.abs(pt - 1.1) / .8); } else { dC = smooth(.5, 5.6, pt); b.black = 0; } if (step) desk.set(O, U, 0); beat(.05, 0, () => S.leaf(-4)); for (let i = 0; i < 5; i++) beat(1.05 + i * .42, i + 1, () => S.leaf(i)); beat(3.8, 6, () => S.unfold()); if (pt > 7) { b.go('gate'); b.idle = 0; n = 7; fx.page = 0; desk.set(1, 1, 0); } }
      else if (b.ph === 'gate') {
        const hold = b.ptr.d || forced > 0;
        if (b.soft) { b.hint(tw ? '' : '轻点，走进书里'); if (!tw && pt > .8 && (hold || pt > 10)) { tw = .001; S.enter(); } if (tw) { tw += dt; b.black = smooth(0, .9, tw); if (tw > 1.1) return b.next(); } return; }
        if (n === 7) b.hint('按住，走进书里'); const go = hold || K > .55 || b.idle > 7; vel += ((go ? .3 : 0) - vel) * Math.min(1, dt * 2.4); if (K < 1) { K = Math.min(1, K + vel * dt); if (K > .004 && n === 7) { n = 8; b.hint(''); S.enter(); } } dC = 1 + smooth(0, 1, K); if (step || K > .5) desk.set(1, 1, smooth(.12, .8, K)); if (K >= 1) { fx.pic = b.frames[first].texture; fx.page = Math.min(1, fx.page + dt / .8); if (fx.page >= 1) { b.arrive = 'in'; return b.next(); } }
      }
    } };
  /* ── 画面缩回书里，书合上 ── */
  const close = { ...shared, get verb() { return {}; },
    reset() { if (!b.soft && b.arrive) { b.photo(b.pic); fx.pic = desk.pic.t.value = b.pic.texture; } show(); n = forced = vel = 0; m = 1; dF = 0; desk.gift.visible = true; b.black = 0; if (b.soft || !b.arrive) { fx.page = 0; dC = dF = 1; O = U = 0; desk.set(0, 0, 0); b.black = 1; } else { fx.page = 1; dC = 2; O = U = 1; desk.set(1, 1, 1); } out = b.soft || !b.arrive; b.arrive = null; b.go('back'); S.room(); },
    up(tap) { if (b.ph === 'after' && tap && b.pt > 1.2) b.next(); }, key() { if (b.ph === 'after') b.next(); }, act() { },
    update(dt, step) {
      const { pt } = b;
      if (b.ph === 'back') { if (out) { b.black = 1 - smooth(.6, 2.8, pt); if (pt > 5) { b.go('after'); b.idle = 0; } } else { fx.page = 1 - smooth(.2, 1.5, pt); dC = pt < 5.8 ? 2 - smooth(.7, 5.8, pt) : 1; dF = smooth(7.2, 12.8, pt); U = 1 - smooth(5.2, 7.4, pt); O = 1 - smooth(7, 10.6, pt); if (step || pt < 5) desk.set(O, U, 1 - smooth(1.6, 4.4, pt)); beat(5.4, 0, () => S.unfold()); for (let i = 0; i < 4; i++) beat(7.3 + i * .5, i + 1, () => S.leaf(3 - i)); beat(10.3, 5, () => S.shut()); if (pt > 13.4) { b.go('after'); b.idle = 0; desk.set(0, 0, 0); } } }
      else { dC = dF = 1; fx.page = 0; if (pt > 1.5) b.hint('再翻开一次'); }
    } };
  return { G, open, close };
}
