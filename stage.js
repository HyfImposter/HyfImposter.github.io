// 布景：雪夜墙角、布偶小女孩、墙后的烛光小屋
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rnd, setSeed, mix, clamp, smooth, noise, rbox, wobble, ell, smin, sculpt, lathe, tube, mesh, fuzz } from './craft.js';
import { dress } from './puppet.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const at = (g, x, y, z, rx = 0, ry = 0, rz = 0, s = 1) => g.applyMatrix4(new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(s, s, s)));
const merge = a => mergeGeometries(a.map(g => g.index ? g.toNonIndexed() : g));

/* ───────── 墙 → 纱 ─────────
   火光到达的地方，砖墙先变成一根根线，线再越来越细，直到消失 */
export const wall = { uC: { value: new THREE.Vector2(.35, 1.45) }, uR: { value: -1 }, uT: { value: 0 }, uGlow: { value: 0 } };
const HOLE = `uniform vec2 uC;uniform float uR,uT,uGlow;
float wh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float wn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(wh(i),wh(i+vec2(1,0)),f.x),mix(wh(i+vec2(0,1)),wh(i+1.),f.x),f.y);}
float openAt(vec3 p){vec2 q=p.xy-uC;float d=length(q*vec2(1.,.94));float n=wn(p.xy*1.6)*.6+wn(p.xy*5.)*.22;return clamp((uR-d+(n-.42)*.9)/1.15,0.,1.);}
bool gone(vec3 p,float o){vec2 w=p.xy*21.+vec2(sin(p.y*3.+uT)*.25,sin(p.x*3.4+uT*.8)*.25)*smoothstep(.1,.6,o);vec2 t=abs(fract(w)-.5)*2.;return o>.965||min(t.x,t.y)>mix(1.25,.02,pow(o,.62));}
`;
function gauze(m) {
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, wall);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;').replace('#include <project_vertex>', '#include <project_vertex>\n vec4 wpp=vec4(transformed,1.);\n#ifdef USE_INSTANCING\n wpp=instanceMatrix*wpp;\n#endif\n vWP=(modelMatrix*wpp).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;\n' + HOLE)
      .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n float op=openAt(vWP); if(gone(vWP,op)) discard;')
      .replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.40,.31,.22),smoothstep(.02,.3,op));')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance+=uGlow*(vec3(1.,.42,.12)*smoothstep(.0,.2,op)*(1.-smoothstep(.2,.95,op))*.5+vec3(1.,.55,.24)*smoothstep(.1,.6,op)*.10);');
  };
  return m;
}
function holeShadow() { /* 屋里的光真的会从洞里漏出来 */
  const m = new THREE.MeshDistanceMaterial();
  m.onBeforeCompile = s => { Object.assign(s.uniforms, wall); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + HOLE).replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n float op=openAt(vWorldPosition); if(gone(vWorldPosition,op)) discard;'); };
  return m;
}

export function buildStreet(M) {
  setSeed(101);
  const G = new THREE.Group(), add = (...a) => G.add(...a);
  /* 砖 */
  const bw = .62, bh = .27, rows = 14, cols = 18, x0 = -3.1, br = new THREE.InstancedMesh(wobble(rbox(bw - .035, bh - .035, .3, .035, true), .012, 6), gauze(M.clay.clone()), rows * cols), m = new THREE.Matrix4(), c = new THREE.Color(), pal = ['#8c4a37', '#7b3f31', '#9a5a42', '#6d3a30', '#a36a50', '#835043'];
  for (let r = 0, i = 0; r < rows; r++) for (let k = 0; k < cols; k++, i++) { m.compose(V(x0 + (k + (r % 2 ? .5 : 0)) * bw + rnd(-.01, .01), .12 + r * bh + rnd(-.008, .008), -.13 + rnd(-.03, .03)), new THREE.Quaternion().setFromEuler(new THREE.Euler(rnd(-.03, .03), rnd(-.035, .035), rnd(-.022, .022))), V(1, 1, 1)); br.setMatrixAt(i, m); br.setColorAt(i, c.set(pal[Math.floor(rnd(0, 6))]).multiplyScalar(rnd(.75, 1.15))); }
  br.castShadow = br.receiveShadow = true; br.customDistanceMaterial = holeShadow(); add(br);
  const mo = mesh(new THREE.PlaneGeometry(11.6, 4), gauze(M.mortar.clone()), 2.6, 1.9, -.06); mo.customDistanceMaterial = holeShadow(); add(mo);
  /* 屋檐、积雪、冰凌 */
  add(mesh(wobble(rbox(12, .22, .5, .05, true), .02, 2), M.old, 2.8, 3.86, .08));
  const roll = new THREE.PlaneGeometry(12, 5, 150, 50), p = roll.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i) + 2.5; const lip = smooth(.35, 0, y); p.setXYZ(i, x, 3.98 + y * .72 + noise(x * 1.1, y * 1.3) * .1 - lip * .3 + .16, .56 - y * .72 - lip * .06 + noise(x * 2.3, y, 4) * .06); }
  roll.computeVertexNormals(); add(mesh(roll, M.snow, 2.8, 0, 0));
  const ic = []; for (let i = 0; i < 46; i++) { const l = rnd(.08, .42) * (noise(i * .6, 3) * .5 + .8); ic.push(at(new THREE.ConeGeometry(rnd(.015, .032), l, 7), mix(-2.9, 7.5, i / 45) + rnd(-.09, .09), 3.76 - l / 2, .32 + rnd(-.03, .03), Math.PI)); } const ice = mesh(merge(ic), M.ice); ice.castShadow = false; add(ice);
  /* 左边的木板房 */
  const pl = []; for (let i = 0; i < 13; i++) pl.push(at(wobble(rbox(.16, 6, .42, .035, true), .02, 1.6, i), -3.28 + rnd(-.03, .03), 2.9, .2 + i * .43, rnd(-.006, .006), rnd(-.05, .05))); add(mesh(merge(pl), M.old));
  /* 雪地 */
  const gd = new THREE.PlaneGeometry(16, 11, 170, 120); gd.rotateX(-Math.PI / 2); const q = gd.attributes.position;
  for (let i = 0; i < q.count; i++) { const x = q.getX(i) + 2, z = q.getZ(i) + 5.3; q.setXYZ(i, x, noise(x * .7, z * .7) * .1 + noise(x * 2.4, z * 2.4) * .03 + smooth(.9, 0, z) * (.2 + noise(x * 1.6, 2) * .1) + smooth(1.1, 0, x + 3.1) * .3 - .1 - smooth(.9, .2, Math.hypot(x + 1.35, z - 1)) * .08, z); }
  gd.computeVertexNormals(); add(mesh(gd, M.snow));
  /* 木桶 */
  const bar = []; for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283, s = tube([[Math.cos(a) * .36, 0, Math.sin(a) * .36], [Math.cos(a) * .44, .45, Math.sin(a) * .44], [Math.cos(a) * .36, .92, Math.sin(a) * .36]], .092, 10, 5); bar.push(s); }
  const b = new THREE.Group(); b.add(mesh(merge(bar), M.old)); for (const y of [.2, .72]) b.add(mesh(new THREE.TorusGeometry(.49, .022, 6, 40), M.pewter, 0, y, 0, Math.PI / 2)); b.add(mesh(wobble(new THREE.SphereGeometry(.45, 30, 16, 0, 7, 0, 1.6), .06, 3), M.snow, 0, .86, 0)); b.children.at(-1).scale.y = .5; b.position.set(2.75, -.03, .75); add(b);
  return G;
}

/* ───────── 布偶 ───────── */
export function buildGirl(M, mats, models) {
  setSeed(77);
  const G = new THREE.Group(), body = new THREE.Group(), head = new THREE.Group(), fz = { hair: { honey: [900, .024], knit: [900, .026], linenC: [350, .013] } }; G.add(body); body.add(head, dress(models.girlBody, mats, fz));
  head.position.set(0, 1.02, 0); head.add(dress(models.girlHead, mats, fz));
  /* 落在头发上的雪 */
  const fl = []; for (let i = 0; i < 46; i++) { const a = rnd(0, 6.283), e = rnd(.7, 1.5); fl.push(at(new THREE.IcosahedronGeometry(rnd(.006, .015), 1), Math.sin(a) * Math.cos(e) * .278, .278 + Math.sin(e) * .27, Math.cos(a) * Math.cos(e) * .275 - .03)); } head.add(mesh(merge(fl), M.snow));
  /* 手臂是定格动画的"替换件"：抱膝 → 半举 → 伸手；左手一直攥着那把火柴 */
  const arms = [0, 1, 2].map(k => {
    const g = dress(models['girlArms' + k], mats), e = k / 4, h = [-mix(.095, .2, e), mix(.625, .985, e), mix(.6, .74, e)], st = [], tp = [];
    for (let i = 0; i < 11; i++) { const a = (i - 5) * .06, b = rnd(-.12, .12); st.push(at(rbox(.015, .26, .015, .003), h[0] + .012 + Math.sin(a) * .07, h[1] + .055 + Math.cos(a) * .05, h[2] + .012 + b * .12, b, 0, -a)); tp.push(at(new THREE.SphereGeometry(.0165, 8, 6), h[0] + .012 + Math.sin(a) * .2, h[1] + .055 + Math.cos(a) * .185, h[2] + .012 + b * .28)); }
    g.userData.sticks = [mesh(merge(st), M.match), mesh(merge(tp), M.red)]; g.add(...g.userData.sticks); g.visible = !k; body.add(g); return g;
  });
  G.position.set(-1.45, -.02, .95); G.rotation.y = 1.62; G.scale.setScalar(1.12);
  return { G, body, head, arms, pose: t => arms.forEach((a, i) => { a.visible = i === Math.round(clamp(t) * 2); }) };
}

/* ───────── 火焰 ───────── */
const flameGeo = new THREE.PlaneGeometry(1, 2); flameGeo.translate(0, .72, 0);
export function makeFlame(size) {
  const m = new THREE.ShaderMaterial({ transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, premultipliedAlpha: true, uniforms: { t: { value: rnd(0, 99) }, on: { value: 1 }, lean: { value: 0 } },
    vertexShader: `uniform float on;varying vec2 v;uniform float t;void main(){v=uv;vec3 s=vec3(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz),1.);vec4 c=viewMatrix*modelMatrix[3];vec3 up=normalize((viewMatrix*vec4(0,1,0,0)).xyz);vec3 rt=normalize(cross(up,-normalize(c.xyz)));c.xyz+=(rt*position.x*s.x+up*position.y*s.y)*(.25+.75*on);gl_Position=projectionMatrix*c;}`,
    fragmentShader: `uniform float t,on,lean;varying vec2 v;float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
void main(){vec2 p=vec2(v.x*2.-1.,v.y*2.-.28);float y=clamp(p.y/1.45,0.,1.);p.x+=((n(vec2(t*1.6,y*2.2-t*2.2))-.5)*.5+lean)*y*y*1.3;float w=.36*sqrt(clamp((p.y+.12)*3.2,0.,1.))*pow(1.-y,.72)+.001;float d=abs(p.x)/w;float a=smoothstep(1.,.35,d)*step(-.12,p.y)*smoothstep(1.,.86,y);if(a*on<.02)discard;
vec3 c=mix(vec3(1.,.30,.05),vec3(1.,.72,.30),smoothstep(1.,.2,d));c=mix(c,vec3(1.,.93,.72),smoothstep(.7,.0,d)*smoothstep(.95,.25,y));c=mix(vec3(.16,.28,.9)*.4,c,smoothstep(-.1,.28,p.y));gl_FragColor=vec4(c*a*on*mix(3.,9.,smoothstep(.9,.1,d)),a*on*.8);}` });
  const o = new THREE.Mesh(flameGeo, m); o.scale.setScalar(size); o.frustumCulled = false; return o;
}

/* ───────── 墙后的屋子 ───────── */
export function buildRoom(M) {
  setSeed(303);
  const G = new THREE.Group(), add = (...a) => G.add(...a), flames = [];
  const X0 = -3.5, X1 = 4, ZB = -7, H = 3.75;
  /* 地板、墙、梁 */
  const fl = new THREE.InstancedMesh(wobble(rbox(.46, .08, 6.7, .02, true), .008, 2), M.plank, 17), m = new THREE.Matrix4(), c = new THREE.Color();
  for (let i = 0; i < 17; i++) { m.makeRotationFromEuler(new THREE.Euler(0, 0, rnd(-.01, .01))); m.setPosition(X0 + .2 + i * .47, -.05 + rnd(-.006, .006), -3.65); fl.setMatrixAt(i, m); fl.setColorAt(i, c.setHSL(.075, rnd(.3, .5), rnd(.5, .78))); } fl.receiveShadow = true; add(fl); add(mesh(new THREE.PlaneGeometry(8, 7), M.char, .25, -.085, -3.7, -Math.PI / 2));
  const wl = (w, x, z, ry) => add(mesh(new THREE.PlaneGeometry(w, H), M.paper, x, H / 2, z, 0, ry)); wl(7.6, .25, ZB, 0); wl(7, X0, -3.6, Math.PI / 2); wl(7, X1, -3.6, -Math.PI / 2);
  const ce = mesh(rbox(8, .1, 7, .02), M.dark, .25, H + .05, -3.7); add(ce);
  const bm = []; for (let i = 0; i < 4; i++) bm.push(at(wobble(rbox(7.7, .22, .2, .04, true), .025, 2, i), .25, H - .1, -1.2 - i * 1.7)); for (const x of [X0 + .06, X1 - .06]) bm.push(at(rbox(.16, H, .2, .04, true), x, H / 2, ZB + .1)); add(mesh(merge(bm), M.dark));
  const wn = []; for (let i = 0; i < 19; i++) wn.push(at(wobble(rbox(.38, .95, .06, .02, true), .008, 3, i), X0 + .22 + i * .4, .47, ZB + .04)); add(mesh(merge(wn), M.wood)); add(mesh(rbox(7.6, .09, .14, .03, true), M.dark, .25, .98, ZB + .08));
  /* 窗：外面仍是那个雪夜 */
  const W = new THREE.Group(); W.position.set(-1.45, 2.12, ZB + .06); const sky = mesh(new THREE.PlaneGeometry(1.2, 1.35), new THREE.MeshBasicMaterial({ color: '#16334d' })); sky.castShadow = false; W.add(sky); const fr = []; for (const x of [-.62, 0, .62]) fr.push(at(rbox(x ? .1 : .05, 1.5, .1, .02), x, 0, .05)); for (const y of [-.7, 0, .7]) fr.push(at(rbox(1.34, y ? .1 : .05, .1, .02), 0, y, .05)); W.add(mesh(merge(fr), M.cream.clone())); W.children.at(-1).material.map = null; W.children.at(-1).material.bumpScale = .6; W.add(mesh(rbox(1.5, .07, .24, .03), M.dark, 0, -.78, .1)); const dr = new THREE.PlaneGeometry(1.2, .22, 40, 6), dp = dr.attributes.position; for (let i = 0; i < dp.count; i++) { const y = dp.getY(i); if (y > 0) dp.setY(i, y * (.6 + noise(dp.getX(i) * 3, 1) * .8)); } W.add(mesh(dr, new THREE.MeshBasicMaterial({ color: '#7f9db8' }), 0, -.56, .02));
  for (const s of [-1, 1]) { const g = new THREE.PlaneGeometry(.62, 2.0, 40, 24), q = g.attributes.position; for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = q.getY(i), k = smooth(.9, -.35, y), pinch = 1 - .5 * Math.exp(-((y + .3) ** 2) * 9); q.setXYZ(i, s * .28 + (x - s * .28) * pinch + s * (1 - pinch) * .12, y, .17 + Math.sin(x * 38 + y * 1.5) * .045 * (.4 + k * .6)); } g.computeVertexNormals(); W.add(mesh(g, M.curtain, s * .72, .05, 0)); } W.add(mesh(new THREE.CylinderGeometry(.028, .028, 2.2, 10), M.brass, 0, 1.08, .17, 0, 0, Math.PI / 2)); add(W);
  /* 桌子和雪白的桌布 */
  const TX = .35, TZ = -4.55, TH = 1.02, tw = 2.9, td = 1.35, drop = .55, cg = new THREE.PlaneGeometry(tw + drop * 2, td + drop * 2, 150, 100), cp = cg.attributes.position;
  for (let i = 0; i < cp.count; i++) { const x = cp.getX(i), y = cp.getY(i), ox = Math.max(0, Math.abs(x) - tw / 2), oy = Math.max(0, Math.abs(y) - td / 2), o = Math.hypot(ox, oy), sx = Math.sign(x), sy = Math.sign(y), k = smooth(0, .4, o); const f = (Math.sin(x * 11 + y * 9) * .035 + Math.sin(x * 23 - y * 17) * .014) * k; const dn = Math.min(o, .78) - Math.min(o, .06) * .35; cp.setXYZ(i, clamp(x, -tw / 2, tw / 2) + sx * (ox > 0 ? .05 * smooth(0, .08, o) + f + ox * .12 : 0), TH - dn + noise(x * 2, y * 2) * .008, clamp(-y, -td / 2, td / 2) - sy * (oy > 0 ? .05 * smooth(0, .08, o) + f + oy * .12 : 0)); }
  cg.computeVertexNormals(); add(mesh(cg, M.linen, TX, 0, TZ)); add(mesh(rbox(tw - .08, .06, td - .08, .02), M.wood, TX, TH - .06, TZ)); for (const x of [-1, 1]) for (const z of [-1, 1]) add(mesh(lathe([[.05, 0], [.075, .05], [.045, .12], [.07, .4], [.05, .7], [.08, .96]], 14), M.dark, TX + x * 1.25, 0, TZ + z * .5));
  /* 桌上的东西（盘子空着，等下一幕） */
  const put = (o, x, z, y = 0) => { o.position.set(TX + x, TH + y, TZ + z); add(o); return o; };
  const plate = (r, mt) => mesh(lathe([[0, .012], [r * .6, .012], [r * .7, .02], [r, .05], [r, .058], [r * .68, .032], [0, .026]], 40), mt); const pt = put(plate(.5, M.pewter), .02, .05); pt.scale.z = .66;
  for (const [x, z] of [[-1.05, .36], [-1.05, -.36], [1.08, .36], [1.08, -.36]]) { put(plate(.2, M.china), x, z); put(plate(.13, M.china), x, z, .03); const s = x > 0 ? 1 : -1; for (const [k, l] of [[.27, .3], [-.27, .28]]) put(mesh(rbox(l, .012, .025, .006), M.pewter), x, z + k * .85); put(mesh(lathe([[.03, 0], [.055, .005], [.015, .03], [.013, .1], [.05, .14], [.058, .23], [.052, .23], [.043, .145], [0, .125]], 20), M.pewter), x - s * .28, z * .55); }
  const ap = (x, z, r, mt) => { const o = put(mesh(sculpt((X, Y, Z) => { const q = Math.hypot(X, Z); return Math.hypot(X, Y * 1.08, Z) - r + .35 * r * Math.exp(-(q * q) / (r * r * .09)) * (Y > 0 ? 1 : .5); }, [0, 0, 0], r * 2, 26, 20), mt), x, z, r * .93); o.rotation.set(rnd(-.2, .2), rnd(0, 6), rnd(-.2, .2)); o.add(mesh(tube([[0, r * .6, 0], [.006, r * 1.05, 0], [.022, r * 1.3, 0]], .007, 5, 5), M.dark)); };
  [[-.42, .36, .085], [-.56, .27, .078], [-.3, .45, .072], [.52, .4, .08]].forEach(a => ap(...a, M.apple)); [[.4, .45, .042], [.63, .47, .045], [.55, .28, .04], [-.44, .5, .04]].forEach(a => ap(...a, M.plum));
  const bd = put(mesh(sculpt((x, y, z) => ell(x, y, z, 0, 0, 0, .27, .13, .13) + Math.max(0, .012 - Math.abs(((x * 9 + z * 3 + 9.5) % 1) - .5) * .05) * (y > .03 ? 1.6 : 0) + noise(x * 14, y * 14, z * 14) * .008, [0, 0, 0], .5, 60, 30), M.bread), .68, -.2, .1); bd.rotation.y = .4;
  /* 蜡烛 */
  const candle = (x, y, z, h, stick = true, far = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); let b = 0; if (stick) { g.add(mesh(lathe([[0, 0], [.1, 0], [.11, .02], [.05, .045], [.022, .08], [.034, .13], [.02, .18], [.026, .25], [.05, .275], [.05, .29], [.03, .29], [0, .27]], 24), M.brass)); b = .27; } else g.add(mesh(lathe([[0, 0], [.055, 0], [.075, .03], [.068, .034], [.03, .015]], 20), M.brass)); const wx = wobble(new THREE.CylinderGeometry(.026, .031, h, 14, 8), .006, 22, x * 7); g.add(mesh(wx, M.wax, 0, b + h / 2, 0)); for (let i = 0; i < 3; i++) { const a = rnd(0, 6.28); g.add(mesh(new THREE.CapsuleGeometry(.008, rnd(.03, .09), 3, 6), M.wax, Math.cos(a) * .028, b + h - rnd(.03, .07), Math.sin(a) * .028)); } g.add(mesh(new THREE.CylinderGeometry(.003, .004, .035, 5), M.char, 0, b + h + .015, 0)); const f = makeFlame(.1); f.position.set(0, b + h + .038, 0); g.add(f); flames.push({ f, far }); add(g); return g; };
  candle(TX - .72, TH, TZ - .12, .34, true, .5); candle(TX + .98, TH, TZ - .02, .27, true, .45); candle(TX + .3, TH, TZ - .45, .4, true, .55);
  /* 吊灯 */
  const cx = TX - .05, cy = 2.72, cz = TZ - .15; add(mesh(wobble(new THREE.TorusGeometry(.52, .035, 10, 44), .01, 5), M.dark, cx, cy, cz, Math.PI / 2)); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + .3; candle(cx + Math.cos(a) * .52, cy + .035, cz + Math.sin(a) * .52, .15, false, .3 + i * .035); } for (let i = 0; i < 3; i++) { const a = i / 3 * 6.283; add(mesh(tube([[cx + Math.cos(a) * .52, cy, cz + Math.sin(a) * .52], [cx + Math.cos(a) * .2, cy + .42, cz + Math.sin(a) * .2], [cx, cy + .75, cz]], .008, 8, 5), M.black)); } add(mesh(new THREE.CylinderGeometry(.01, .01, .5, 6), M.black, cx, cy + .95, cz));
  /* 椅子，其中一把搭着奶奶的旧披肩 */
  const chair = (x, z, ry) => { const g = new THREE.Group(), w = []; for (const a of [-1, 1]) { w.push(at(wobble(rbox(.055, 1.5, .055, .02), .006, 5, a), a * .24, .75, -.24, -.05)); w.push(at(rbox(.055, .62, .055, .02), a * .24, .31, .22)); } for (const y of [.85, 1.08, 1.31]) w.push(at(wobble(rbox(.5, .1, .03, .012, true), .008, 4, y), 0, y, -.255 - (y - .75) * .05)); w.push(at(rbox(.56, .06, .54, .025), 0, .62, 0)); g.add(mesh(merge(w), M.wood)); g.position.set(x, 0, z); g.rotation.y = ry; add(g); return g; };
  chair(TX - 1.02, TZ + 1.12, 2.75); const ch = chair(TX + 1.42, TZ + 1.0, 3.6); chair(TX - .5, TZ - 1.05, .1); chair(TX + .75, TZ - 1.05, -.12);
  const sw = new THREE.PlaneGeometry(.62, 1.15, 26, 44), sp = sw.attributes.position; for (let i = 0; i < sp.count; i++) { const x = sp.getX(i), t = sp.getY(i) / 1.15 + .5, a = (t - .5) * 5; sp.setXYZ(i, x * (1 + Math.abs(t - .5) * .12) + Math.sin(t * 9) * .012, 1.4 - Math.max(0, Math.abs(t - .5) - .05) * 1.15 + (Math.abs(t - .5) < .05 ? .012 : 0), -.29 + Math.tanh(a) * .055 + Math.sin(x * 22 + t * 4) * .012 * Math.sign(a)); } sw.computeVertexNormals(); ch.add(mesh(sw, M.cream));
  /* 地毯、餐具柜、落地钟 */
  const rg = mesh(wobble(rbox(4.1, .03, 2.7, .014, true), .006, 3), M.rug, TX, .0, TZ + .55); add(rg);
  const sb = new THREE.Group(); sb.add(mesh(wobble(rbox(.62, 1.05, 1.9, .03, true), .01, 2), M.wood, 0, .53, 0)); for (const z of [-.45, .45]) { sb.add(mesh(rbox(.04, .74, .74, .02), M.dark, .31, .5, z)); sb.add(mesh(new THREE.SphereGeometry(.03, 12, 10), M.brass, .35, .52, z - Math.sign(z) * .28)); } for (const y of [1.55, 2.1]) sb.add(mesh(rbox(.32, .05, 1.9, .02), M.wood, -.13, y, 0)); for (const z of [-.93, .93]) sb.add(mesh(rbox(.32, 1.3, .05, .02), M.wood, -.13, 1.7, z)); for (const y of [1.06, 1.58, 2.13]) for (let i = 0; i < 4; i++) { const p = plate(rnd(.17, .22), i % 3 ? M.china : M.pewter); p.position.set(-.17, y + .2, -.65 + i * .43); p.rotation.z = -1.33; sb.add(p); } sb.position.set(X0 + .36, 0, -5.1); add(sb); candle(X0 + .55, 1.06, -4.55, .3, true, .15);
  const ck = new THREE.Group(); ck.add(mesh(wobble(rbox(.62, 2.1, .4, .04, true), .01, 2), M.dark, 0, 1.05, 0), mesh(wobble(rbox(.78, .74, .46, .06, true), .01, 2), M.dark, 0, 2.35, 0), mesh(new THREE.CylinderGeometry(.28, .28, .03, 40), M.china, 0, 2.35, .235, Math.PI / 2), mesh(new THREE.TorusGeometry(.285, .022, 8, 44), M.brass, 0, 2.35, .25), mesh(rbox(.34, 1.1, .03, .02), M.black, 0, 1.15, .2)); const tk = []; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; tk.push(at(rbox(.012, i % 3 ? .03 : .055, .006, .002), Math.sin(a) * .23, 2.35 + Math.cos(a) * .23, .254, 0, 0, -a)); } tk.push(at(rbox(.02, .15, .008, .003), -.008, 2.42, .258, 0, 0, .03), at(rbox(.014, .21, .008, .003), -.052, 2.44, .262, 0, 0, .52)); ck.add(mesh(merge(tk), M.black)); const pend = new THREE.Group(); pend.position.set(0, 1.62, .23); pend.add(mesh(rbox(.012, .62, .012, .004), M.brass, 0, -.31, 0), mesh(new THREE.SphereGeometry(.085, 24, 16), M.brass, 0, -.65, 0)); pend.children[1].scale.z = .35; ck.add(pend); ck.position.set(2.65, 0, ZB + .32); ck.rotation.y = -.12; add(ck);
  /* 毛毡彩旗和剪纸画 */
  const gr = [V(X0 + .3, 3.3, ZB + .25), V(-.6, 2.98, ZB + .3), V(1.2, 3.16, ZB + .3), V(X1 - .3, 3.35, ZB + .25)], cv = new THREE.CatmullRomCurve3(gr); add(mesh(new THREE.TubeGeometry(cv, 60, .012, 5), M.thread)); for (let i = 0; i < 17; i++) { const q = cv.getPoint((i + .5) / 17), s = new THREE.Shape(); s.moveTo(-.13, 0); s.lineTo(.13, 0); s.lineTo(0, -.27); const g = new THREE.ExtrudeGeometry(s, { depth: .015, bevelSize: .006, bevelThickness: .006, bevelSegments: 2 }); add(mesh(g, [M.red, M.cream, M.green][i % 3], q.x, q.y, q.z, rnd(-.12, .12), rnd(-.2, .2), rnd(-.09, .09))); }
  for (const [x, y, w, h] of [[.55, 2.3, .62, .76], [1.45, 2.05, .46, .54]]) { const g = new THREE.Group(); g.add(mesh(rbox(w, h, .06, .025, true), M.brass), mesh(new THREE.PlaneGeometry(w - .12, h - .12), M.card, 0, 0, .034)); const s = new THREE.Shape(); s.absellipse(0, h * .12, w * .14, h * .15, 0, Math.PI * 2); g.add(mesh(new THREE.ShapeGeometry(s, 20), M.black, 0, 0, .038)); const s2 = new THREE.Shape(); s2.moveTo(-w * .24, -h * .3); s2.quadraticCurveTo(-w * .2, -h * .04, 0, -h * .03); s2.quadraticCurveTo(w * .2, -h * .04, w * .24, -h * .3); g.add(mesh(new THREE.ShapeGeometry(s2, 12), M.black, 0, 0, .038)); g.position.set(x, y, ZB + .05); g.rotation.z = rnd(-.03, .03); add(g); }
  return { G, flames, pend, table: V(TX, TH, TZ) };
}

/* ───────── 手里的火柴 ───────── */
export function buildMatch(M) {
  const G = new THREE.Group(), stick = mesh(at(rbox(.05, 1, .05, .01, true), 0, -.5, 0), M.match), head = mesh(wobble(at(new THREE.SphereGeometry(.05, 18, 14).scale(1, 1.4, 1), 0, .01, 0), .008, 20), M.red), burnt = mesh(wobble(at(rbox(.046, .16, .046, .012, true), .0, -.05, 0), .012, 16), M.char), flame = makeFlame(.34);
  burnt.visible = false; flame.position.y = -.03; for (const o of [stick, head, burnt]) o.castShadow = false; G.add(stick, head, burnt, flame); return { G, stick, head, burnt, flame };
}
