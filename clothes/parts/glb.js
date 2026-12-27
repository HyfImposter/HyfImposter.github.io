// 读写 .glb。不依赖浏览器，也不依赖 three.js：入库工具和书共用这一份
const FMT = { 5120: ['getInt8', 1, 127], 5121: ['getUint8', 1, 255], 5122: ['getInt16', 2, 32767], 5123: ['getUint16', 2, 65535], 5125: ['getUint32', 4, 1], 5126: ['getFloat32', 4, 1] };
const SIZE = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };

/* 矩阵都按 glTF 的习惯，一列一列放 */
const mul = (a, b) => { const o = new Array(16).fill(0); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]; return o; };
const local = n => {
  if (n.matrix) return n.matrix; const [x, y, z, w] = n.rotation || [0, 0, 0, 1], s = n.scale || [1, 1, 1], t = n.translation || [0, 0, 0];
  return [(1 - 2 * (y * y + z * z)) * s[0], 2 * (x * y + z * w) * s[0], 2 * (x * z - y * w) * s[0], 0, 2 * (x * y - z * w) * s[1], (1 - 2 * (x * x + z * z)) * s[1], 2 * (y * z + x * w) * s[1], 0, 2 * (x * z + y * w) * s[2], 2 * (y * z - x * w) * s[2], (1 - 2 * (x * x + y * y)) * s[2], 0, t[0], t[1], t[2], 1];
};
/* 法线要用“余子式”变换，压扁过的模型才不会受光不对；镜像过的还要翻面 */
const cof = m => [m[5] * m[10] - m[6] * m[9], m[6] * m[8] - m[4] * m[10], m[4] * m[9] - m[5] * m[8], m[2] * m[9] - m[1] * m[10], m[0] * m[10] - m[2] * m[8], m[1] * m[8] - m[0] * m[9], m[1] * m[6] - m[2] * m[5], m[2] * m[4] - m[0] * m[6], m[0] * m[5] - m[1] * m[4]];

/* 返回 { prims: [{ pos, nor, uv, col, idx, mat }], mats: [{ color, map, rough, bump, cut, double }], images: [{ mime, bytes }] } */
export function parse(buf) {
  const d = new DataView(buf); if (buf.byteLength < 20 || d.getUint32(0, true) !== 0x46546c67) throw new Error('这不是 .glb 文件');
  let J, B = -1, room = 0; for (let at = 12; at + 8 <= buf.byteLength;) { const n = d.getUint32(at, true), t = d.getUint32(at + 4, true); if (at + 8 + n > buf.byteLength) throw new Error('文件不完整，可能没下载完'); if (t === 0x4e4f534a) J = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, at + 8, n))); else if (t === 0x004e4942 && B < 0) { B = at + 8; room = n; } at += 8 + n; }
  if (!J || B < 0) throw new Error('文件不完整，可能没下载完');
  if ((J.extensionsRequired || []).some(e => /draco|meshopt|basisu/i.test(e))) throw new Error('这个文件压缩过，下载时请选不压缩的 GLB');
  const bytes = i => { const v = J.bufferViews[i], s = v.byteOffset || 0; if (s + v.byteLength > room) throw new Error('文件不完整，可能没下载完'); return new Uint8Array(buf, B + s, v.byteLength); };
  const read = i => {
    const a = J.accessors[i], n = SIZE[a.type], [get, w, full] = FMT[a.componentType], o = new (a.type === 'SCALAR' ? Uint32Array : Float32Array)(a.count * n); if (a.bufferView === undefined) return o; if (a.sparse) throw new Error('这种写法的模型还读不了，请换一种导出方式');
    const v = J.bufferViews[a.bufferView], step = v.byteStride || n * w, s = (v.byteOffset || 0) + (a.byteOffset || 0), k = a.normalized ? full : 1; if (s + step * (a.count - 1) + n * w > room) throw new Error('文件不完整，可能没下载完');
    for (let e = 0; e < a.count; e++) for (let c = 0; c < n; c++) o[e * n + c] = d[get](B + s + e * step + c * w, true) / k; return o;
  };
  const pic = t => { if (!t) return -1; const x = J.textures[t.index]; return x.source ?? x.extensions?.EXT_texture_webp?.source ?? -1; };
  const mats = (J.materials || []).map(m => { const p = m.pbrMetallicRoughness || {}, old = m.extensions?.KHR_materials_pbrSpecularGlossiness; return { color: p.baseColorFactor || old?.diffuseFactor || [1, 1, 1, 1], map: pic(p.baseColorTexture || old?.diffuseTexture), rough: pic(p.metallicRoughnessTexture), bump: pic(m.normalTexture), set: (p.baseColorTexture || old?.diffuseTexture)?.texCoord || 0, cut: !!m.alphaMode && m.alphaMode !== 'OPAQUE', double: !!m.doubleSided }; }); mats.push({ color: [1, 1, 1, 1], map: -1, rough: -1, bump: -1, set: 0, cut: false, double: false });
  const images = (J.images || []).map(i => i.bufferView === undefined ? null : { mime: i.mimeType, bytes: bytes(i.bufferView) }), prims = [];
  const walk = (n, M, deep) => {
    if (deep > 64) throw new Error('模型的层级不对'); const N = J.nodes[n], W = mul(M, local(N));
    if (N.mesh !== undefined) for (const p of J.meshes[N.mesh].primitives) {
      if ((p.mode ?? 4) !== 4 || p.attributes.POSITION === undefined) continue; const A = p.attributes, pos = read(A.POSITION), nv = pos.length / 3, mat = p.material ?? mats.length - 1, idx = A && p.indices !== undefined ? read(p.indices) : Uint32Array.from({ length: nv }, (_, i) => i), nor = A.NORMAL !== undefined ? read(A.NORMAL) : null, T = A['TEXCOORD_' + mats[mat].set], C = cof(W), flip = W[0] * C[0] + W[1] * C[1] + W[2] * C[2] < 0;
      for (const i of idx) if (i >= nv) throw new Error('模型的数据是坏的');
      for (let i = 0; i < nv; i++) { const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2]; for (let r = 0; r < 3; r++) pos[i * 3 + r] = W[r] * x + W[4 + r] * y + W[8 + r] * z + W[12 + r]; if (nor) { const a = nor[i * 3], b = nor[i * 3 + 1], c = nor[i * 3 + 2], q = [0, 1, 2].map(r => C[r] * a + C[3 + r] * b + C[6 + r] * c), l = (Math.hypot(...q) || 1) * (flip ? -1 : 1); for (let r = 0; r < 3; r++) nor[i * 3 + r] = q[r] / l; } }
      if (flip) for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]];
      let col = null; if (A.COLOR_0 !== undefined) { const c = read(A.COLOR_0), w = SIZE[J.accessors[A.COLOR_0].type]; col = new Float32Array(nv * 3); for (let i = 0; i < nv; i++) for (let k = 0; k < 3; k++) col[i * 3 + k] = c[i * w + k]; }
      prims.push({ pos, nor, uv: T !== undefined ? read(T) : null, col, idx, mat });
    }
    for (const c of N.children || []) walk(c, W, deep + 1);
  };
  const id = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1], roots = J.scenes?.[J.scene || 0]?.nodes; if (!roots) throw new Error('文件里没有模型'); for (const n of roots) walk(n, id, 0);
  if (!prims.some(p => p.idx.length)) throw new Error('文件里没有模型'); return { prims: prims.filter(p => p.idx.length), mats, images };
}

/* 写成一个小的标准 .glb：坐标存成 16 位，贴图是 webp。别的三维软件也能打开 */
export function pack({ prims, mats, images }) {
  const views = [], acc = [], chunks = []; let off = 0;
  const add = (a, target, stride) => { const u = new Uint8Array(a.buffer, a.byteOffset, a.byteLength), pad = (4 - u.length % 4) % 4; views.push({ buffer: 0, byteOffset: off, byteLength: u.length, ...(stride && { byteStride: stride }), ...(target && { target }) }); chunks.push(u, new Uint8Array(pad)); off += u.length + pad; return views.length - 1; };
  const put = (o) => acc.push(o) - 1, lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const p of prims) for (let i = 0; i < p.pos.length; i++) { const j = i % 3; lo[j] = Math.min(lo[j], p.pos[i]); hi[j] = Math.max(hi[j], p.pos[i]); }
  const mid = lo.map((v, j) => (v + hi[j]) / 2), half = lo.map((v, j) => Math.max((hi[j] - v) / 2, 1e-6)), K = Math.max(...half);
  const out = prims.map(p => {
    const n = p.pos.length / 3, P = new Int16Array(n * 4), at = {}, l = [32767, 32767, 32767], h = [-32767, -32767, -32767]; for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) { const v = Math.round((p.pos[i * 3 + c] - mid[c]) / K * 32767); P[i * 4 + c] = v; l[c] = Math.min(l[c], v); h[c] = Math.max(h[c], v); }
    at.POSITION = put({ bufferView: add(P, 34962, 8), componentType: 5122, normalized: true, count: n, type: 'VEC3', min: l, max: h });
    if (p.nor) { const N = new Int8Array(n * 4); for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) N[i * 4 + c] = Math.round(Math.max(-1, Math.min(1, p.nor[i * 3 + c])) * 127); at.NORMAL = put({ bufferView: add(N, 34962, 4), componentType: 5120, normalized: true, count: n, type: 'VEC3' }); }
    if (p.uv) { const small = p.uv.every(v => v >= 0 && v <= 1), U = small ? Uint16Array.from(p.uv, v => Math.round(v * 65535)) : p.uv; at.TEXCOORD_0 = put({ bufferView: add(U, 34962), componentType: small ? 5123 : 5126, ...(small && { normalized: true }), count: n, type: 'VEC2' }); }
    if (p.col) { const C = new Uint8Array(n * 4).fill(255); for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) C[i * 4 + c] = Math.round(Math.max(0, Math.min(1, p.col[i * 3 + c])) * 255); at.COLOR_0 = put({ bufferView: add(C, 34962), componentType: 5121, normalized: true, count: n, type: 'VEC4' }); }
    const I = n > 65535 ? p.idx : Uint16Array.from(p.idx); return { attributes: at, indices: put({ bufferView: add(I, 34963), componentType: n > 65535 ? 5125 : 5123, count: I.length, type: 'SCALAR' }), material: p.mat };
  });
  const img = images.map(i => ({ mimeType: 'image/webp', bufferView: add(i) })), tex = i => ({ index: i });
  const J = { asset: { version: '2.0', generator: 'storybook parts' }, extensionsUsed: ['KHR_mesh_quantization', ...(img.length ? ['EXT_texture_webp'] : [])], extensionsRequired: ['KHR_mesh_quantization', ...(img.length ? ['EXT_texture_webp'] : [])], scene: 0, scenes: [{ nodes: [0] }], nodes: [{ mesh: 0, translation: mid, scale: [K, K, K] }], meshes: [{ primitives: out }],
    materials: mats.map(m => ({ pbrMetallicRoughness: { baseColorFactor: m.color, metallicFactor: 0, roughnessFactor: 1, ...(m.map >= 0 && { baseColorTexture: tex(m.map) }), ...(m.rough >= 0 && { metallicRoughnessTexture: tex(m.rough) }) }, ...(m.bump >= 0 && { normalTexture: tex(m.bump) }), ...(m.cut && { alphaMode: 'MASK' }), ...(m.double && { doubleSided: true }) })), ...(img.length && { images: img, textures: img.map((_, i) => ({ extensions: { EXT_texture_webp: { source: i } } })) }), accessors: acc, bufferViews: views, buffers: [{ byteLength: off }] };
  const j = new TextEncoder().encode(JSON.stringify(J)), jl = Math.ceil(j.length / 4) * 4, all = new Uint8Array(28 + jl + off), v = new DataView(all.buffer); all.fill(32, 20, 20 + jl); [0x46546c67, 2, all.length, jl, 0x4e4f534a].forEach((n, i) => v.setUint32(i * 4, n, true)); all.set(j, 20); v.setUint32(20 + jl, off, true); v.setUint32(24 + jl, 0x004e4942, true); let p = 28 + jl; for (const c of chunks) { all.set(c, p); p += c.length; } return all;
}
