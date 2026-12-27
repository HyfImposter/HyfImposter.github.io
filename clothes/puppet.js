// 读取雕塑好的人偶，并给它们毛毡、毛线、棉布的质感
import * as THREE from 'three';
import { mesh, rnd } from './craft.js';
import { fetchMesh } from './kit/unpack.js';

export async function loadModel(name) {
  const w = await fetchMesh(new URL(`models/${name}.json`, import.meta.url)); if (w) return w.geo.gz;
  const get = async (n = 0) => { try { const r = await fetch(new URL(`models/${name}.json`, import.meta.url)); if (!r.ok) throw new Error('model ' + name); return await r.json(); } catch (e) { if (n > 3) throw e; await new Promise(f => setTimeout(f, 250 * 2 ** n + Math.random() * 200)); return get(n + 1); } }; /* 网络抖一下就再试 */
  return unpack((await get()).gz);
}
/* 还没下载到的模型：先当它在，搭的时候留个空位，到了再填进去 */
const WAIT = new WeakMap();
export const pending = () => { const q = {}; WAIT.set(q, []); return q; };
export const isPending = q => WAIT.has(q);
/* 等它到了再做 f；已经到了就马上做 */
export const whenModel = (q, f) => { const l = WAIT.get(q); l ? l.push(f) : f(); };
/* 到了：交还要补做的事，由调用的地方趁空一件件做 */
export const arrive = (q, geo) => { const l = WAIT.get(q); WAIT.delete(q); Object.assign(q, geo); return l; };
export async function unpack(gz) {
  const z = Uint8Array.from(atob(gz), c => c.charCodeAt(0)), b = await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const len = new DataView(b).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, len))), base = 4 + len, out = {};
  const undo = (A, src, n, w, k) => { const o = new A(n * k); for (let j = 0; j < w; j++) { let v = 0; for (let i = 0; i < n; i++) { v += src[j * n + i]; o[i * k + j] = v; } } return o; };
  for (const [tag, h] of Object.entries(head)) {
    const n = h.n, pb = new Uint8Array(b, base + h.pos, n * 6), pq = new Uint16Array(n * 3); for (let i = 0; i < n * 3; i++) pq[i] = pb[i] | pb[n * 3 + i] << 8;
    const q = undo(Uint16Array, pq, n, 3, 3), p = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) p[i] = h.lo[i % 3] + q[i] / 65535 * (h.hi[i % 3] - h.lo[i % 3]);
    const db = new Uint8Array(b, base + h.idx, h.count * 4), idx = new (n > 65535 ? Uint32Array : Uint16Array)(h.count); let v = 0; for (let i = 0; i < h.count; i++) { v += db[i] | db[h.count + i] << 8 | db[h.count * 2 + i] << 16 | db[h.count * 3 + i] << 24; idx[i] = v; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(undo(Int8Array, new Int8Array(b, base + h.nor, n * 3), n, 3, 4), 4, true)); g.setAttribute('tone', new THREE.BufferAttribute(undo(Uint8Array, new Uint8Array(b, base + h.col, n * 4), n, 4, 4), 4, true)); g.setIndex(new THREE.BufferAttribute(idx, 1)); out[tag] = g;
  }
  return out;
}

/* 织和脱线：离脸越近，越早织好，也越晚散开 */
export const WEAVE = `varying vec3 vR;uniform float uK,uT,uGold;float gh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float gn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(gh(i),gh(i+vec2(1,0)),f.x),mix(gh(i+vec2(0,1)),gh(i+1.),f.x),f.y);}
float weave(){float gd=min(length((vR-vec3(0.,2.45,.1))*vec3(1.,.82,1.))/2.35,length(vR-vec3(0.,2.66,.1))*.42);return clamp((uK*1.42-gd-(gn(vec2(vR.x+vR.z,vR.y)*3.2)-.5)*.3)/.24,0.,1.);}`;
const CUT = `float gs=weave();vec2 gw=vec2((vR.x-vR.z*.8)*17.,vR.y*17.)+vec2(sin(vR.y*5.+uT)*.5,sin(vR.x*6.+uT*.8)*.5)*(1.-gs);vec2 gt=abs(fract(gw)-.5)*2.;if(gs<.02||min(gt.x,gt.y)>mix(.03,1.3,pow(gs,1.3)))discard;`;

/* 材质：花纹从三个方向投上去，所以没有接缝，也不会拉伸 */
export function puppetMats(T, uni = null) {
  const make = (tex, scale, bump, contrast, o = {}, phys = true) => {
    const m = new (phys ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial)({ color: '#fff', roughness: .95, ...(phys ? { sheen: 1, sheenRoughness: .5, sheenColor: new THREE.Color('#4a3428') } : {}), ...o }), u = { uTex: { value: T[tex] }, uS: { value: scale }, uB: { value: bump }, uC: { value: contrast } };
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, u, uni || {});
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 tone;varying vec4 vTone;varying vec3 vP,vN;' + (uni ? 'attribute vec3 rest;varying vec3 vR;' : '')).replace('#include <begin_vertex>', '#include <begin_vertex>\n vTone=tone;vP=position;vN=normal;' + (uni ? 'vR=rest;' : ''));
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec4 vTone;varying vec3 vP,vN;uniform sampler2D uTex;uniform float uS,uB,uC;${uni ? WEAVE : ''}
float tri(vec3 p,vec3 n){vec3 w=pow(abs(n),vec3(5.));w/=w.x+w.y+w.z;return texture2D(uTex,p.zy).r*w.x+texture2D(uTex,p.xz).r*w.y+texture2D(uTex,p.xy).r*w.z;}
vec3 dent(vec3 pos,vec3 N,float h){vec3 sx=dFdx(pos),sy=dFdy(pos);vec3 r1=cross(sy,N),r2=cross(N,sx);float d=dot(sx,r1);if(uB<=0.||abs(d)<1e-14)return N;vec3 g=sign(d)*(dFdx(h)*r1+dFdy(h)*r2);return normalize(abs(d)*N-g);}`)
        .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n' + (uni ? CUT : ''))
        .replace('#include <color_fragment>', '#include <color_fragment>\n float hB=tri(vP*uS,normalize(vN+1e-5));vec3 tc=pow(clamp(vTone.rgb,0.,1.),vec3(2.2));diffuseColor.rgb*=tc*mix(1.-uC,1.+uC*.6,hB)*pow(vec3(max(vTone.a,.04)),vec3(.8,1.02,1.12));')
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n normal=dent(-vViewPosition,normal,hB*uB);')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + (uni ? 'totalEmissiveRadiance+=vec3(1.,.52,.16)*(smoothstep(.0,.12,gs)*(1.-smoothstep(.2,.8,gs)))*.95+diffuseColor.rgb*vec3(1.,.62,.3)*uGold;' : ''));
    };
    m.customProgramCacheKey = () => 'puppet' + (uni ? 1 : 0); return m;
  };
  return {
    skin: make('feltB', 5.5, .0011, .07, { sheenColor: new THREE.Color('#7a4030') }), linenC: make('linenB', 3.4, .0024, .13), knit: make('knitB', 7.5, .013, .45, { sheenColor: new THREE.Color('#5a4630') }), wool: make('feltB', 6, .0036, .2, { sheenColor: new THREE.Color('#6a5a48') }), honey: make('feltB', 6, .0036, .2, { sheenColor: new THREE.Color('#8a6430') }), wool2: make('feltB', 9, .003, .25),
    wood: make('woodB', 1.7, .006, .34, { roughness: .72, sheen: 0 }), /* 外来模型换皮用 */
    iron: make('clayB', 5, .004, .25, { metalness: .4, roughness: .55 }, false),
    brass: make('clayB', 3, .001, .1, { metalness: .8, roughness: .36 }, false), bead: make('clayB', 1, 0, 0, { roughness: .9, color: '#b9b4ab' }, false), smile: make('feltB', 6, 0, .05, {}, false), dark: make('feltB', 6, .001, .1, {}, false), white: make('clayB', 1, 0, 0, { roughness: .3, emissive: '#ffffff', emissiveIntensity: .06 }, false),
  };
}
/* 羊毛的浮毛：逆光时轮廓会发亮 */
export function fuzz(geo, n, len, uni, mats) {
  const p = geo.attributes.position, N = geo.attributes.normal, t = geo.attributes.tone, g = new THREE.ConeGeometry(.0011, 1, 3, 1, true).toNonIndexed(); g.translate(0, .5, 0); const vc = g.attributes.position.count, tone = new Float32Array(n * 4), rest = new Float32Array(n * 3);
  const o = new THREE.InstancedMesh(g, mats, n), M = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), d = new THREE.Vector3(), s = new THREE.Vector3();
  for (let i = 0; i < n; i++) { const k = Math.floor(rnd(0, p.count - 1)); v.fromBufferAttribute(p, k); d.set(N.getX(k), N.getY(k), N.getZ(k)).add(s.set(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1))).normalize(); d.set(d.x, d.y, d.z).addScaledVector(s, .9).normalize(); q.setFromUnitVectors(up, d); const l = rnd(.35, 1) * len; M.compose(v, q, s.set(1, l, 1)); o.setMatrixAt(i, M); for (let j = 0; j < 3; j++) tone[i * 4 + j] = Math.min(1, t.getComponent(k, j) * 1.12 + .05); tone[i * 4 + 3] = .85; rest.set([v.x, v.y, v.z], i * 3); }
  g.setAttribute('tone', new THREE.InstancedBufferAttribute(tone, 4)); if (uni) g.setAttribute('rest', new THREE.InstancedBufferAttribute(rest, 3)); o.receiveShadow = true; return o;
}
/* 组装：把一个模型的各种材料放进一个组；off 是它在整个人身上的位置（针脚用） */
export function dress(model, mats, { uni = null, off = [0, 0, 0], hair = {} } = {}) {
  const G = new THREE.Group(); if (isPending(model)) { whenModel(model, () => { G.add(...dress(model, mats, { uni, off, hair }).children); }); return G; }
  for (const [tag, g] of Object.entries(model)) { if (uni && !g.attributes.rest) { const p = g.attributes.position, r = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) r.set([p.getX(i) + off[0], p.getY(i) + off[1], p.getZ(i) + off[2]], i * 3); g.setAttribute('rest', new THREE.BufferAttribute(r, 3)); } G.add(mesh(g, mats[tag])); if (hair[tag]) { const f = fuzz(g, hair[tag][0], hair[tag][1], null, mats[tag]); if (uni) { const r = new Float32Array(f.count * 3), m = f.instanceMatrix.array; for (let i = 0; i < f.count; i++) r.set([m[i * 16 + 12] + off[0], m[i * 16 + 13] + off[1], m[i * 16 + 14] + off[2]], i * 3); f.geometry.setAttribute('rest', new THREE.InstancedBufferAttribute(r, 3)); } G.add(f); } }
  return G;
}
