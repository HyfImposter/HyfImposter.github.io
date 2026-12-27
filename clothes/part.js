// 零件库：读取 parts/库 里的东西。布景里这样用：
//   export const parts = ['织布机'];  然后 const loom = b.part('织布机'); G.add(loom);
import * as THREE from 'three';
import { fuzz } from './puppet.js';
import { parse } from './parts/glb.js';
/* 还没做出来的东西：先用一个写着名字的纸箱代替，好先看戏 */
export const standIn = name => ({ name, box: [.8, 1.1, .5], set: { long: 1, turn: 0, wool: false, box: [.8, 1.1, .5] } });
export function badge(text, w = .5) { const c = document.createElement('canvas'), g = c.getContext('2d'), fs = 64; g.font = `600 ${fs}px sans-serif`; c.width = Math.ceil(g.measureText(text).width + 50); c.height = 104; g.font = `600 ${fs}px sans-serif`; g.fillStyle = '#f4ead2'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#3a2a1e'; g.textBaseline = 'middle'; g.fillText(text, 25, 56); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * c.height / c.width), new THREE.MeshStandardMaterial({ map: t, roughness: 1, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: .12 })); return m; }
export async function readPart(name) {
  const get = async (ext, n = 0) => { try { const r = await fetch(new URL(`parts/库/${encodeURIComponent(name + ext)}`, import.meta.url)); if (!r.ok) throw new Error('零件库里没有 ' + name); return ext === '.json' ? await r.json() : await r.arrayBuffer(); } catch (e) { if (n > 3) throw e; await new Promise(f => setTimeout(f, 250 * 2 ** n)); return get(ext, n + 1); } };
  const [set, buf] = await Promise.all([get('.json'), get('.glb')]), d = parse(buf); d.pics = await Promise.all(d.images.map(i => createImageBitmap(new Blob([i.bytes], { type: i.mime }), { colorSpaceConversion: 'none' }))); return { ...d, name, set };
}
/* 羊毛的浮毛，颜色跟着身子；眼睛、鼻子这些深色的地方不长 */
function hairs(d, p, g, count, long, mats) {
  const m = d.mats[p.mat], n = p.pos.length / 3, f = m.color.map(v => v ** (1 / 2.2)), ok = [], tone = []; let px = null; if (m.map >= 0 && p.uv) { const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(d.pics[m.map], 0, 0, 512, 512); px = x.getImageData(0, 0, 512, 512).data; }
  for (let i = 0; i < n; i++) { let c = p.col ? [0, 1, 2].map(k => p.col[i * 3 + k] ** (1 / 2.2)) : [1, 1, 1]; if (px) { const at = v => Math.min(511, (v - Math.floor(v)) * 512 | 0), q = (at(p.uv[i * 2 + 1]) * 512 + at(p.uv[i * 2])) * 4; c = c.map((v, k) => v * px[q + k] / 255); } c = c.map((v, k) => v * f[k]); const top = Math.max(...c); if (top > .42 && top - Math.min(...c) < .24) { ok.push(i); tone.push(c[0] * 235, c[1] * 235, c[2] * 235, 255); } }
  if (ok.length < 50) return null; const N = g.attributes.normal, h = new THREE.BufferGeometry(), P = new Float32Array(ok.length * 3), Q = new Float32Array(ok.length * 3); ok.forEach((v, i) => { for (let k = 0; k < 3; k++) { P[i * 3 + k] = p.pos[v * 3 + k]; Q[i * 3 + k] = N.array[v * 3 + k]; } }); h.setAttribute('position', new THREE.BufferAttribute(P, 3)); h.setAttribute('normal', new THREE.BufferAttribute(Q, 3)); h.setAttribute('tone', new THREE.BufferAttribute(Uint8Array.from(tone), 4, true)); return fuzz(h, count, long, null, mats);
}
/* 搭出来。脚底在 0，正面朝着我们。long 是最长一边有多长，turn 是转多少度，wool 是不是毛绒的；不写就用零件库里存的 */
export function build(d, mats, { long = d.set.long, turn = d.set.turn, wool = d.set.wool } = {}) {
  if (d.box) { const G = new THREE.Group(), [w, h, z] = d.box, m = new THREE.Mesh(new THREE.BoxGeometry(w, h, z), new THREE.MeshStandardMaterial({ color: '#b08a5a', roughness: 1 })), l = badge(d.name, .6); m.position.y = h / 2; m.castShadow = m.receiveShadow = true; l.position.set(0, h * .62, z / 2 + .01); G.add(m, l); G.userData.size = d.box; return G; }
  const G = new THREE.Group(), In = new THREE.Group(), made = d.made ??= {}; let A = made[wool ? 1 : 0];
  if (!A) {
    const tex = d.tex ??= {}, pic = (i, srgb) => { if (i < 0) return null; return tex[i + '/' + srgb] ??= (() => { const t = new THREE.Texture(d.pics[i]); t.flipY = false; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; })(); }, all = d.prims.reduce((s, p) => s + p.pos.length, 0); d.geo ??= d.prims.map(p => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p.pos, 3)); if (p.uv) g.setAttribute('uv', new THREE.BufferAttribute(p.uv, 2)); if (p.col) g.setAttribute('color', new THREE.BufferAttribute(p.col, 3)); g.setIndex(new THREE.BufferAttribute(p.idx, 1)); if (p.nor) g.setAttribute('normal', new THREE.BufferAttribute(p.nor, 3)); else g.computeVertexNormals(); return g; });
    A = made[wool ? 1 : 0] = d.prims.flatMap((p, i) => { const m = d.mats[p.mat], M = new THREE.MeshPhysicalMaterial({ map: pic(m.map, true), roughnessMap: pic(m.rough, false), normalMap: pic(m.bump, false), roughness: 1, metalness: 0, sheen: wool ? 1 : .15, sheenRoughness: .5, sheenColor: new THREE.Color('#5a4a3c'), vertexColors: !!p.col, side: m.double ? THREE.DoubleSide : THREE.FrontSide, alphaTest: m.cut ? .5 : 0 }); M.color.setRGB(m.color[0], m.color[1], m.color[2]); M.normalScale.setScalar(wool ? .55 : .9); const o = new THREE.Mesh(d.geo[i], M); o.castShadow = o.receiveShadow = true; const h = wool && hairs(d, p, d.geo[i], Math.round(15000 * p.pos.length / all), .019, mats.wool2); return h ? [o, h] : [o]; });
  }
  /* 毛的粗细和长短按真实尺寸算，东西放大了毛不会跟着变粗 */
  for (const o of A) { const c = o.clone(); if (c.isInstancedMesh) { const m = c.instanceMatrix.array, k = 1 / Math.max(.8, long); for (let i = 0; i < m.length; i++) if (i % 16 < 12) m[i] *= k; } In.add(c); } In.rotation.y = turn * Math.PI / 180; G.add(In); G.scale.setScalar(long); G.userData.size = d.set.box.map(v => v * long); return G;
}
