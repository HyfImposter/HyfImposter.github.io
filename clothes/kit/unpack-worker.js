// 在后台线程里取人偶文件、解压、还原成顶点，画面不会因此停住
const undo = (A, src, n, w, k) => { const o = new A(n * k); for (let j = 0; j < w; j++) { let v = 0; for (let i = 0; i < n; i++) { v += src[j * n + i]; o[i * k + j] = v; } } return o; };
async function open(gz) {
  const z = Uint8Array.from(atob(gz), c => c.charCodeAt(0)), b = await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), len = new DataView(b).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, len))), base = 4 + len, out = {};
  for (const [tag, h] of Object.entries(head)) {
    const n = h.n, pb = new Uint8Array(b, base + h.pos, n * 6), pq = new Uint16Array(n * 3); for (let i = 0; i < n * 3; i++) pq[i] = pb[i] | pb[n * 3 + i] << 8; const q = undo(Uint16Array, pq, n, 3, 3), p = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) p[i] = h.lo[i % 3] + q[i] / 65535 * (h.hi[i % 3] - h.lo[i % 3]);
    const db = new Uint8Array(b, base + h.idx, h.count * 4), idx = new (n > 65535 ? Uint32Array : Uint16Array)(h.count); let v = 0; for (let i = 0; i < h.count; i++) { v += db[i] | db[h.count + i] << 8 | db[h.count * 2 + i] << 16 | db[h.count * 3 + i] << 24; idx[i] = v; }
    out[tag] = { p, nor: undo(Int8Array, new Int8Array(b, base + h.nor, n * 3), n, 3, 4), tone: undo(Uint8Array, new Uint8Array(b, base + h.col, n * 4), n, 4, 4), idx };
  } return out;
}
onmessage = async ({ data: { id, url } }) => {
  try {
    let d; for (let n = 0; ; n++) try { const r = await fetch(url); if (!r.ok) throw new Error(url); d = await r.json(); break; } catch (e) { if (n > 3) throw e; await new Promise(f => setTimeout(f, 250 * 2 ** n)); }
    const rest = {}, geo = {}, move = []; for (const [k, v] of Object.entries(d)) if (['gz', 'head', 'body', 'arm'].includes(k) && typeof v === 'string') { geo[k] = await open(v); for (const g of Object.values(geo[k])) for (const a of Object.values(g)) move.push(a.buffer); } else if (k !== 'thumb') rest[k] = v;
    postMessage({ id, rest, geo }, move);
  } catch (e) { postMessage({ id, error: String(e?.message || e) }); }
};
