// 圣诞树：从雪里长出来的试管刷松树、蜡烛，以及升上天的烛光
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rnd, setSeed, mix, clamp, smooth, noise, rbox, wobble, tube, lathe } from './craft.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0);
export const AT = V(.95, 0, 2.05), TOP = 5.1, LOW_Y = .98;
const radius = y => 1.66 * Math.pow(clamp(1 - (y - LOW_Y) / (TOP - LOW_Y)), .86) + .05;

const uni = { uG: { value: 0 }, uF: { value: 0 }, uLive: { value: 1 } };
const GROW = `attribute float iH;uniform float uG,uF;float gs(){float k=clamp((uG-iH)/.11,0.,1.)-1.;float s=(uG<=iH)?0.:1.+2.5*k*k*k+1.5*k*k;return s*(1.-smoothstep(0.,1.,(uF*1.25-(1.-iH))/.25));}\n`;
/* 一件件"啪"地冒出来：定格动画里换上去的零件 */
function growing(m, glow) {
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, uni);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + GROW + (glow ? 'attribute float iGlow;varying float vGl;' : '')).replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed*=gs();' + (glow ? 'vGl=iGlow;' : ''));
    if (glow) s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vGl;uniform float uLive;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance+=diffuseColor.rgb*vec3(2.7,.95,.26)*vGl*uLive;');
  };
  m.customProgramCacheKey = () => 'grow' + (glow ? 1 : 0); return m;
}
const shadowOf = K => { const m = new K(K === THREE.MeshDepthMaterial ? { depthPacking: THREE.RGBADepthPacking } : {}); m.side = THREE.DoubleSide; return growing(m, false); };

function instances(geo, mat, list, { glow = false, shadow = true } = {}) {
  const g = geo.clone(), n = list.length, h = new Float32Array(n), m = new THREE.InstancedMesh(g, mat, n), c = new THREE.Color(); let tint = false;
  list.forEach((o, i) => { m.setMatrixAt(i, o.m); h[i] = o.h; if (o.c) { tint = true; m.setColorAt(i, c.set(o.c)); } });
  g.setAttribute('iH', new THREE.InstancedBufferAttribute(h, 1)); if (glow) { const a = new THREE.InstancedBufferAttribute(new Float32Array(n), 1); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iGlow', a); }
  m.castShadow = shadow; m.receiveShadow = true; m.frustumCulled = false; if (shadow) { m.customDepthMaterial = shadowOf(THREE.MeshDepthMaterial); m.customDistanceMaterial = shadowOf(THREE.MeshDistanceMaterial); } return m;
}
const painted = (g, col) => { const c = new THREE.Color(col), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
const flat = g => g.index ? g.toNonIndexed() : g;

/* 一根试管刷树枝，沿 +z 长 1 */
function branchGeo(n) {
  const pos = [], nor = [], col = [], uv = [], c = new THREE.Color(), a = new THREE.Color('#123524'), b = new THREE.Color('#3f7a4c'), w = new THREE.Color('#c3d6d0');
  for (let i = 0; i < n; i++) {
    const t = Math.pow(i / n, .9), z = .06 + t * .94, an = i * 2.399 + rnd(-.3, .3), len = mix(.17, .055, t) * rnd(.75, 1.2), d = V(Math.cos(an), Math.sin(an) * .8 + .12, .62).normalize(), p = V(0, Math.sin(t * 3.1) * -.03, z), s = V(-Math.sin(an), Math.cos(an), 0).multiplyScalar(rnd(.0055, .0085)), e = p.clone().addScaledVector(d, len);
    const frost = Math.sin(an) > .55 && rnd() < .3; for (const [q, k] of [[p.clone().add(s), 0], [p.clone().sub(s), 0], [e, 1]]) { pos.push(q.x, q.y, q.z); const N = d.clone().multiplyScalar(.55).add(V(0, .75, 0)).normalize(); nor.push(N.x, N.y, N.z); c.copy(a).lerp(b, k * rnd(.6, 1)); if (frost && k) c.lerp(w, .75); col.push(c.r, c.g, c.b); uv.push(k, t); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const tw = new THREE.CylinderGeometry(.006, .016, 1, 5, 1, true); tw.rotateX(Math.PI / 2); tw.translate(0, 0, .5); return mergeGeometries([g, painted(flat(tw), '#4a2f1c')]);
}

/* 烛火兼星星：同一批小火苗，升空时变圆、变小 */
const FLV = `attribute vec3 iPos,iSky;attribute float iOn,iR;uniform float t,uRise,uDim;varying vec2 v;varying float on,k,tw;void main(){v=uv;on=iOn*uDim;float d=iR*2.6;k=clamp((uRise-d)/5.2,0.,1.);k=k*k*(3.-2.*k);vec3 c=iPos+vec3(sin(t*.7+iR*40.)*.35,3.4,.5);vec3 p=mix(mix(iPos,c,k),mix(c,iSky,k),k);p.x+=sin(uRise*1.3+iR*30.)*.10*k*(1.-k)*4.;tw=.78+.22*sin(t*(1.2+iR*2.)+iR*60.);float s=mix(.086,.10+.34*pow(fract(iR*7.31),5.),smoothstep(.55,1.,k));vec4 m=viewMatrix*vec4(p,1.);vec3 up=normalize((viewMatrix*vec4(0,1,0,0)).xyz);vec3 rt=normalize(cross(up,-normalize(m.xyz)));vec2 q=position.xy;q.y-=.72*smoothstep(.4,1.,k);m.xyz+=(rt*q.x+mix(up,normalize(cross(-normalize(m.xyz),rt)),k)*q.y)*s*(.25+.75*on);gl_Position=projectionMatrix*m;}`;
const FLF = `uniform float t;varying vec2 v;varying float on,k,tw;void main(){vec2 p=vec2(v.x*2.-1.,v.y*2.-.28);float y=clamp(p.y/1.45,0.,1.);float x=p.x+sin(t*7.+y*3.+v.x)*.10*y*y;float w=.36*sqrt(clamp((p.y+.12)*3.2,0.,1.))*pow(1.-y,.72)+.001;float d=abs(x)/w;float a=smoothstep(1.,.35,d)*step(-.12,p.y)*smoothstep(1.,.86,y);vec3 c=mix(vec3(1.,.34,.06),vec3(1.,.90,.66),smoothstep(.95,.1,d))*mix(2.,5.2,smoothstep(.9,.1,d));vec2 s=vec2(v.x*2.-1.,(v.y*2.-1.)*2.);float r=length(s);float sa=smoothstep(.34,.06,r)+.22*smoothstep(1.,.0,r);vec3 sc=mix(vec3(1.,.80,.50),vec3(1.,.96,.88),smoothstep(.35,.0,r))*3.4*tw;float m=smoothstep(.45,.95,k);a=mix(a,sa,m)*on;if(a<.012)discard;gl_FragColor=vec4(mix(c,sc,m)*a,a*.8);}`;

export function buildTree(M, T, small) {
  setSeed(1225);
  const G = new THREE.Group(), N = small ? 330 : 430, list = [], cand = [], orn = { apple: [], nut: [], heart: [], star: [], card: [] }, q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ');
  for (let i = 0; i < N; i++) {
    const f = Math.pow((i + .5) / N, 1.22), y = mix(LOW_Y, TOP - .12, f), an = i * 2.39996 + rnd(-.16, .16), L = radius(y) * rnd(.86, 1.06), droop = mix(.2, -.75, Math.pow(f, 1.6)) + rnd(-.07, .07), h = .1 + .86 * (y / TOP) + rnd(-.015, .015);
    e.set(droop, an, rnd(-.4, .4)); q.setFromEuler(e); const wid = mix(1.0, .62, f), m = new THREE.Matrix4().compose(V(AT.x, y, AT.z), q, V(wid, wid, L)); list.push({ m, h, p: V(0, 0, .72).applyMatrix4(m), c: new THREE.Color().setHSL(.36 + rnd(-.03, .03), .1, rnd(.72, 1)) });
    const front = Math.cos(an); const spot = k => V(0, .012, k).applyMatrix4(m);
    if (front > -.3) { if (i % 9 !== 4) cand.push({ p: spot(rnd(.84, .95)), h: h + .03 }); if (L > .8 && front > .1 && i % 2) cand.push({ p: spot(rnd(.5, .66)), h: h + .03 }); }
    if (front > -.45 && i % 3 === 0) { const kind = ['apple', 'nut', 'heart', 'star', 'card'][(i / 3) % 5 | 0], p = spot(.98); p.y -= .105; const s = rnd(.85, 1.15); orn[kind].push({ h: h + .02, p, m: new THREE.Matrix4().compose(p, new THREE.Quaternion().setFromEuler(new THREE.Euler(rnd(-.12, .12), an + rnd(-.5, .5), rnd(-.16, .16))), V(s, s, s)), c: kind === 'card' ? ['#c9492f', '#e7cf9c', '#a5402c', '#d99a3c'][i % 4] : undefined }); }
  }
  const pine = growing(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .86, side: THREE.DoubleSide }), true), boughs = instances(branchGeo(small ? 120 : 165), pine, list, { glow: true }); G.add(boughs);
  /* 树干 */
  const trunk = new THREE.Mesh(wobble(new THREE.CylinderGeometry(.02, .12, TOP, 12, 20).translate(0, TOP / 2 - .05, 0), .02, 3), M.dark); trunk.position.copy(AT); trunk.castShadow = true; G.add(trunk);
  /* 挂饰 */
  const hook = tube([[0, .035, 0], [.004, .07, 0], [0, .115, 0]], .0035, 5, 4), hung = g => mergeGeometries([flat(g), flat(hook.clone())]);
  const cut = (draw, d = .022) => { const s = new THREE.Shape(); draw(s); const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelSize: .007, bevelThickness: .007, bevelSegments: 2, curveSegments: 8 }); g.translate(0, 0, -d / 2); return g; };
  const heart = cut(s => { s.moveTo(0, -.062); s.bezierCurveTo(-.1, .0, -.055, .075, 0, .03); s.bezierCurveTo(.055, .075, .1, .0, 0, -.062); }), star = r => cut(s => { for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, k = i % 2 ? r * .45 : r; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * k, Math.sin(a) * k); } s.closePath(); });
  const cl = m => { const c = m.clone(); return growing(c, false); };
  for (const [k, g, m] of [['apple', wobble(new THREE.SphereGeometry(.05, 16, 12), .004, 20), M.apple], ['nut', wobble(new THREE.SphereGeometry(.04, 14, 10).scale(1, 1.2, 1), .008, 44), M.brass], ['heart', heart, M.red], ['star', star(.066), M.cream], ['card', rbox(.085, .11, .008, .004), new THREE.MeshStandardMaterial({ color: '#ffffff', map: T.feltC, roughness: .8 })]]) G.add(instances(hung(g), cl(m), orn[k], { shadow: false }));
  /* 珠串 */
  const beads = []; for (let i = 0; i < 330; i++) { const f = i / 330, y = mix(1.2, 5.2, f), a = f * 40 + 1; if (Math.cos(a) < -.35) continue; const sag = Math.sin(a * 4) * .05, r = radius(y) * .9 + .03; beads.push({ h: .1 + .86 * y / TOP + .03, m: new THREE.Matrix4().setPosition(AT.x + Math.sin(a) * r, y - .05 + sag, AT.z + Math.cos(a) * r), c: i % 3 ? '#d8c39a' : '#b5311f' }); }
  G.add(instances(new THREE.SphereGeometry(.0175, 8, 6), growing(new THREE.MeshStandardMaterial({ color: '#fff', roughness: .5 }), false), beads, { shadow: false }));
  /* 树顶的星 */
  const topM = new THREE.MeshPhysicalMaterial({ color: '#e0a63f', roughness: .5, sheen: 1, sheenColor: new THREE.Color('#8a5a18'), bumpMap: T.feltB, bumpScale: 1.4, emissive: '#ff9a30', emissiveIntensity: 0 }), topper = new THREE.Mesh(star(.24), topM); topper.position.set(AT.x, TOP + .14, AT.z); G.add(topper);
  /* 蜡烛 */
  const cg = mergeGeometries([painted(flat(new THREE.CylinderGeometry(.0135, .0155, .13, 9, 1).translate(0, .078, 0)), '#f4e6c6'), painted(flat(lathe([[0, 0], [.026, .002], [.036, .014], [.032, .016], [.012, .008]], 12)), '#b9853c'), painted(flat(new THREE.CylinderGeometry(.002, .002, .022, 4).translate(0, .152, 0)), '#1a1310')]);
  cand.forEach(c => { c.m = new THREE.Matrix4().setPosition(c.p); c.on = 0; c.lit = false; }); const wax = instances(cg, growing(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .55 }), true), cand, { glow: true, shadow: false }); G.add(wax);
  const n = cand.length, fg = new THREE.InstancedBufferGeometry(), pl = new THREE.PlaneGeometry(1, 2).translate(0, .72, 0); fg.index = pl.index; fg.setAttribute('position', pl.attributes.position); fg.setAttribute('uv', pl.attributes.uv); fg.instanceCount = n;
  const fp = new Float32Array(n * 3), sky = new Float32Array(n * 3), fr = new Float32Array(n), fo = new Float32Array(n); cand.forEach((c, i) => { fp.set([c.p.x, c.p.y + .158, c.p.z], i * 3); fr[i] = rnd(); });
  const at = (a, s) => new THREE.InstancedBufferAttribute(a, s); fg.setAttribute('iPos', at(fp, 3)); fg.setAttribute('iSky', at(sky, 3)); fg.setAttribute('iR', at(fr, 1)); fg.setAttribute('iOn', at(fo, 1).setUsage(THREE.DynamicDrawUsage));
  const fm = new THREE.ShaderMaterial({ transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { t: { value: 0 }, uRise: { value: 0 }, uDim: { value: 1 } }, vertexShader: FLV, fragmentShader: FLF }), flames = new THREE.Mesh(fg, fm); flames.frustumCulled = false; flames.renderOrder = 3;
  /* 点着一支蜡烛，会照亮它旁边的松枝 */
  cand.forEach((c, i) => { c.i = i; c.near = []; list.forEach((b, j) => { const d = b.p.distanceTo(c.p); if (d < .6) c.near.push([j, .34 * (1 - d / .6)]); }); c.mates = []; }); cand.forEach(c => { c.mates = cand.filter(o => o !== c && o.p.distanceTo(c.p) < .5); });

  /* 流星 */
  const cgeo = new THREE.BufferGeometry(); cgeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(12), 3)); cgeo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 0, 1, 1, 0, 1, 1], 2)); cgeo.setIndex([0, 2, 1, 1, 2, 3]);
  const comet = new THREE.Mesh(cgeo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { a: { value: 0 } }, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}', fragmentShader: 'uniform float a;varying vec2 v;void main(){float y=abs(v.y*2.-1.);float w=mix(.05,.34,v.x*v.x);float b=smoothstep(w,0.,y)*pow(clamp(v.x,0.,1.),1.6)*smoothstep(1.,.95,v.x);float h=smoothstep(.55,0.,length(vec2((.95-v.x)*14.,y)));gl_FragColor=vec4((vec3(1.,.82,.52)*b*2.2+vec3(1.,.95,.85)*h*5.)*a,1.);}' })); comet.frustumCulled = false; comet.visible = false;

  const glowB = boughs.geometry.attributes.iGlow, glowW = wax.geometry.attributes.iGlow, onA = fg.attributes.iOn; let count = 0, chosen = 0;
  const from = V(0, 0, 0), to = V(0, 0, 0);
  const api = {
    G, flames, comet, uni, cand, total: n, radius, get frac() { return count / n; },
    reset() { count = 0; cand.forEach(c => { c.lit = false; c.on = 0; }); fo.fill(0); glowB.array.fill(0); glowW.array.fill(0); onA.needsUpdate = glowB.needsUpdate = glowW.needsUpdate = true; uni.uG.value = 0; uni.uF.value = 0; uni.uLive.value = 1; fm.uniforms.uRise.value = 0; fm.uniforms.uDim.value = 1; topM.emissiveIntensity = 0; comet.visible = false; trunk.scale.set(1, .001, 1); topper.scale.setScalar(.001); },
    light(c) { if (c.lit) return false; c.lit = true; count++; return true; },
    /* 每一格（1/12 秒）更新一次 */
    step(t) { let ch = false; for (const c of cand) if (c.lit && c.on < 1) { const d = Math.min(1, c.on + .34) - c.on; c.on += d; fo[c.i] = c.on; glowW.array[c.i] = c.on * .5; for (const [j, a] of c.near) glowB.array[j] = Math.min(.8, glowB.array[j] + a * d); ch = true; } if (ch) onA.needsUpdate = glowB.needsUpdate = glowW.needsUpdate = true;
      const g = uni.uG.value, k = 1 - uni.uF.value; trunk.scale.set(1, Math.max(.001, clamp(g / .95) * k), 1); const s = clamp((g - .97) / .1); topper.scale.setScalar(Math.max(.001, (s + Math.sin(s * Math.PI) * .35) * (uni.uF.value > .12 ? 0 : 1))); topper.rotation.set(0, Math.sin(t * .8) * .08, Math.sin(t * 1.3) * .03); },
    /* 奶奶那一幕的夜空：星星已经都在天上 */
    stars() { fo.fill(1); onA.needsUpdate = true; fm.uniforms.uRise.value = 20; },
    topper: v => { topM.emissiveIntensity = v; }, time(t) { fm.uniforms.t.value = t; }, rise(v) { fm.uniforms.uRise.value = v; }, dim(v) { fm.uniforms.uDim.value = v; },
    /* 把每一支烛光安排到天上的一个位置 */
    chart(q, asp) { setSeed(77); const d = q.l.clone().sub(q.p).normalize(), r = V(0, 0, 0).crossVectors(d, UP).normalize(), u = V(0, 0, 0).crossVectors(r, d), th = Math.tan(THREE.MathUtils.degToRad(q.fov) / 2), D = 20, put = (x, y, o) => o.copy(q.p).addScaledVector(d, D).addScaledVector(r, x * th * asp * D).addScaledVector(u, y * th * D), done = [], p = V(0, 0, 0); let best = 9; for (let i = 0; i < n; i++) { let bx = 0, by = 0, bd = -1; for (let k = 0; k < 2; k++) { const x = rnd(-1.12, 1.12), y = rnd(-1.0, 1.08); let m = 9; for (const o of done) m = Math.min(m, Math.hypot((o[0] - x) * asp, o[1] - y)); if (m > bd) { bd = m; bx = x; by = y; } } done.push([bx, by]); put(bx, by, p); sky.set([p.x, p.y, p.z], i * 3); const far = Math.hypot(bx - .56, by - .5); if (far < best) { best = far; chosen = i; } } fg.attributes.iSky.needsUpdate = true; put(done[chosen][0], done[chosen][1], from); put(-.62, -.72, to); },
    fall(t, cam) { const e = clamp(t / 1.7), a = e * e * (1.6 - .6 * e), h = from.clone().lerp(to, a), b = from.clone().lerp(to, Math.max(0, a - .34 * smooth(0, .4, e))), s = V(0, 0, 0).crossVectors(h.clone().sub(b).add(V(1e-4, 0, 0)), h.clone().sub(cam.position)).normalize().multiplyScalar(.13), P = cgeo.attributes.position; [b.clone().sub(s), b.clone().add(s), h.clone().sub(s), h.clone().add(s)].forEach((v, i) => P.setXYZ(i, v.x, v.y, v.z)); P.needsUpdate = true; comet.material.uniforms.a.value = smooth(0, .12, e) * smooth(2.6, 1.5, t); comet.visible = t > 0 && t < 2.6; if (t > 0 && fo[chosen] > 0) { fo[chosen] = 0; onA.needsUpdate = true; } },
    /* 手指指着的地方，落在树冠表面上 */
    aim(ray, out) { let bd = 9; const p = V(0, 0, 0); for (let t = 1; t < 9; t += .06) { p.copy(ray.origin).addScaledVector(ray.direction, t); const y = clamp(p.y, .7, TOP + .1), d = Math.hypot(p.x - AT.x, p.z - AT.z) - radius(Math.max(LOW_Y, y)) - .2 + Math.abs(p.y - y); if (d < bd) { bd = d; out.copy(p); } if (d < 0) break; } out.y = clamp(out.y, .7, TOP + .2); out.z = Math.max(out.z, AT.z + .15); return out; },
  };
  api.reset(); G.visible = false; flames.visible = false; return api;
}

/* 画在纸板上的夜空 */
export function buildSky() {
  const m = new THREE.Mesh(new THREE.SphereGeometry(45, 32, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { k: { value: 0 }, gold: { value: 0 }, to: { value: V(-.02, .72, -.69).normalize() }, morn: { value: 0 } }, vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `uniform float k,gold,morn;uniform vec3 to;varying vec3 d;float h(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}float n(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+1.),f.x),f.y),f.z);}
void main(){vec3 p=normalize(d);float y=clamp(p.y,0.,1.);vec3 c=mix(vec3(.022,.052,.092),vec3(.0035,.008,.021),smoothstep(.1,.95,y));float b=n(p*vec3(5.,9.,5.))*.6+n(p*vec3(14.,30.,14.))*.4;c*=.72+.6*b;float band=smoothstep(.34,.0,abs(dot(p,normalize(vec3(.75,-.25,.45)))+(n(p*4.)-.5)*.25));c+=vec3(.012,.016,.03)*band*b*k*1.8;float gl=max(dot(p,to),0.);c+=vec3(1.,.60,.25)*gold*(pow(gl,120.)*1.5+pow(gl,20.)*.5+pow(gl,3.)*.13)*(.75+.5*b);vec3 mo=mix(vec3(.86,.55,.38),vec3(.42,.52,.66),smoothstep(.02,.42,y));mo=mix(mo,vec3(.16,.27,.46),smoothstep(.35,1.,y));mo*=.82+.36*b;c=mix(c,mo*.62,morn);gl_FragColor=vec4(c,1.);}` })); m.frustumCulled = false; m.renderOrder = -5; return m;
}
