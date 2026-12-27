// 精装书的样子：封面和书脊。两层：ink 是嵌色和暗纹，gold 是烫金。书架上、桌上、书里用的都是这一份
import * as THREE from 'three';
const FONT = '"Noto Serif SC","Songti SC","STSong",serif', TAU = Math.PI * 2;
const hash = s => { let h = 7; for (const c of s) h = (h * 31 + c.codePointAt(0)) >>> 0; return h; };
const tone = (hex, l, s = 1, turn = 0) => { const c = new THREE.Color(hex), h = {}; c.getHSL(h, THREE.SRGBColorSpace); return '#' + c.setHSL((h.h + turn + 1) % 1, Math.min(1, h.s * s), Math.max(0, Math.min(1, l < 0 ? h.l * -l : l)), THREE.SRGBColorSpace).getHexString(THREE.SRGBColorSpace); };
const paint = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };

/* ───────── 花边：沿着 x 从 0 画到 L，上下各占 30 ───────── */
const leaf = (g, x, y, a, l, w = .36) => { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(l * .45, -l * w, l, 0); g.quadraticCurveTo(l * .45, l * w, 0, 0); g.fill(); g.restore(); };
const dot = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }, star = (g, x, y, R, r, n) => { g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = i * Math.PI / n - Math.PI / 2, q = i % 2 ? r : R; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); g.fill(); };
const flower = (g, x, y, r, n = 5) => { for (let i = 0; i < n; i++) { const a = i * TAU / n - Math.PI / 2; g.beginPath(); g.ellipse(x + Math.cos(a) * r * .56, y + Math.sin(a) * r * .56, r * .46, r * .3, a, 0, TAU); g.fill(); } g.save(); g.globalCompositeOperation = 'destination-out'; dot(g, x, y, r * .25); g.restore(); dot(g, x, y, r * .15); };
const flake = (g, x, y, r) => { g.save(); g.translate(x, y); g.lineWidth = r * .13; for (let i = 0; i < 6; i++) { g.rotate(TAU / 6); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -r); for (const k of [.45, .72]) for (const s of [-1, 1]) { g.moveTo(0, -r * k); g.lineTo(s * r * .26, -r * (k + .2)); } g.stroke(); } g.restore(); };
export const TRIM = {
  藤蔓(g, L) { const n = Math.max(2, Math.round(L / 96)), p = L / n; g.lineWidth = 4; g.beginPath(); for (let x = 0; x <= L; x += 4) g.lineTo(x, 13 * Math.sin(x / p * TAU)); g.stroke(); for (let i = 0; i < n * 2; i++) { const x = (i + .5) * p / 2, s = i % 2 ? 1 : -1, y = -s * -13; leaf(g, x - 4, y, s * -2.3 + (s > 0 ? 0 : Math.PI) * 0, 24); leaf(g, x + 4, y, s * -.75, 24); i % 2 ? dot(g, x, -y * 1.35, 5) : flower(g, x, -y * 1.25, 12); } },
  雪花(g, L) { const n = Math.max(2, Math.round(L / 78)), p = L / n; for (let i = 0; i < n; i++) { flake(g, (i + .5) * p, 0, 25); if (i) { star(g, i * p, 0, 10, 3.4, 4); dot(g, i * p, -21, 3); dot(g, i * p, 21, 3); } } },
  星星(g, L) { const n = Math.max(2, Math.round(L / 74)), p = L / n; for (let i = 0; i < n; i++) { star(g, (i + .5) * p, 0, 25, 9, 8); if (i) { star(g, i * p, 0, 13, 4, 4); dot(g, i * p, -20, 3); dot(g, i * p, 20, 3); } } },
  花边(g, L) { const n = Math.max(3, Math.round(L / 58)), p = L / n; g.lineWidth = 3.4; for (let i = 0; i < n; i++) { const x = (i + .5) * p; for (const r of [p * .5, p * .36]) { g.beginPath(); g.ellipse(x, 27, r, r * 1.7, 0, Math.PI, TAU); g.stroke(); } flower(g, x, 9, 12, 6); dot(g, i * p, -12, 4); if (i) dot(g, i * p, 22, 3); } g.beginPath(); g.moveTo(0, 29); g.lineTo(L, 29); g.stroke(); },
  水波(g, L) { const n = Math.max(3, Math.round(L / 48)), p = L / n; g.lineWidth = 3.2; g.save(); g.beginPath(); g.rect(0, -31, L, 62); g.clip(); for (const [y, o] of [[-6, 0], [30, .5]]) for (let i = -1; i <= n; i++) for (const r of [p * .54, p * .37, p * .2]) { g.beginPath(); g.arc((i + .5 + o) * p, y, r, Math.PI, TAU); g.stroke(); } g.restore(); },
  麻花(g, L) { const n = Math.max(2, Math.round(L / 64)), p = L / n; for (const s of [1, -1]) { g.lineWidth = 9; g.beginPath(); for (let x = 0; x <= L; x += 3) g.lineTo(x, s * 17 * Math.sin(x / p * Math.PI)); g.stroke(); g.save(); g.globalCompositeOperation = 'destination-out'; g.lineWidth = 3; g.stroke(); g.restore(); } for (let i = 0; i < n; i++) star(g, (i + .5) * p, 0, 9, 3.6, 4); },
};
const TRIMS = Object.keys(TRIM);
const match = g => { g.fillRect(-6, -8, 12, 128); g.beginPath(); g.ellipse(0, -16, 13, 19, 0, 0, TAU); g.fill(); g.lineWidth = 7; g.beginPath(); g.moveTo(0, -132); g.bezierCurveTo(56, -66, 52, -8, 0, -4); g.bezierCurveTo(-52, -8, -44, -56, 0, -132); g.stroke(); g.beginPath(); g.moveTo(0, -84); g.bezierCurveTo(24, -50, 22, -26, 0, -24); g.bezierCurveTo(-22, -26, -18, -48, 0, -84); g.fill(); g.lineWidth = 4; for (let i = 0; i < 13; i++) { const a = -Math.PI * (i + .5) / 13, r = i % 2 ? 128 : 112; g.beginPath(); g.moveTo(Math.cos(a) * 88, -46 + Math.sin(a) * 100); g.lineTo(Math.cos(a) * r, -46 + Math.sin(a) * (r + 18)); g.stroke(); } };
export const FIRST = { cloth: '#7c2a22', lines: ['卖火柴的', '小女孩'], author: '安徒生', emblem: match, trim: '雪花', inlay: '#1f3350' };
/* 每本书自己的搭配：没写的从书名算出来，同一本书永远是同一个样子 */
const plan = look => { const q = look || FIRST, h = hash(q.lines.join('')), c = q.cloth || '#2f4668'; return { ...q, title: q.lines.join(''), c, trim: TRIM[q.trim] ? q.trim : TRIMS[h % TRIMS.length], frame: (h >>> 4) % 3, inlay: q.inlay || tone(c, .2, 1.05, [.5, .42, .58, .33][(h >>> 7) % 4]), dark: tone(c, -.62), light: tone(c, -1.5, .9) }; };
const wear = (g, w, h, seed, k = 900) => { let s = seed || 1; const r = () => (s = s * 16807 % 2147483647) / 2147483647; g.save(); g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < k; i++) { g.fillStyle = `rgba(0,0,0,${r() * .45})`; g.fillRect(r() * w, r() * h, 1 + r() * 4, 1 + r() * 3); } g.restore(); };
/* 字下面的一对卷草 */
const scroll = (g, x, y, w) => { g.lineWidth = 4; star(g, x, y, 12, 4.4, 4); for (const s of [-1, 1]) { g.beginPath(); g.moveTo(x + s * 20, y); g.bezierCurveTo(x + s * w * .4, y - 20, x + s * w * .62, y + 22, x + s * w, y); g.arc(x + s * (w - 1), y - 9, 9, Math.PI / 2, s > 0 ? -Math.PI * .8 : Math.PI * 1.8, s > 0); g.stroke(); leaf(g, x + s * w * .5, y, s > 0 ? -.75 : Math.PI + .75, 20); leaf(g, x + s * w * .56, y + 2, s > 0 ? .8 : Math.PI - .8, 18); } };

/* ───────── 封面，768×1024 ───────── */
function face(look) {
  const q = plan(look), W = 768, H = 1024, [ci, i] = paint(W, H), [cg, g] = paint(W, H), X0 = 118, X1 = 742, Y0 = 26, Y1 = 998, B = 74, cx = (X0 + X1) / 2; g.fillStyle = g.strokeStyle = '#fff'; g.textAlign = 'center';
  /* 左边一条书脊的皮，和正面分开；花边那一圈深一些，中间有暗纹 */
  i.fillStyle = q.dark; i.globalAlpha = .55; i.fillRect(0, 0, 92, H); i.globalAlpha = .62; i.beginPath(); i.rect(X0, Y0, X1 - X0, Y1 - Y0); i.rect(X0 + B, Y0 + B, X1 - X0 - 2 * B, Y1 - Y0 - 2 * B); i.fill('evenodd'); i.globalAlpha = .16; i.fillStyle = i.strokeStyle = q.light; for (let y = 0; y < 13; y++) for (let x = 0; x < 8; x++) { const px = X0 + B + 34 + x * 60 + (y % 2) * 30, py = Y0 + B + 34 + y * 66; if (px < X1 - B - 16 && py < Y1 - B - 16) { flower(i, px, py, 13, 4); } } i.globalAlpha = 1;
  g.fillRect(90, 0, 5, H); g.fillRect(101, 0, 2, H); g.lineWidth = 6; g.strokeRect(X0, Y0, X1 - X0, Y1 - Y0); g.lineWidth = 2.5; g.strokeRect(X0 + 9, Y0 + 9, X1 - X0 - 18, Y1 - Y0 - 18); g.lineWidth = 4; g.strokeRect(X0 + B, Y0 + B, X1 - X0 - 2 * B, Y1 - Y0 - 2 * B); g.lineWidth = 2; g.strokeRect(X0 + B + 9, Y0 + B + 9, X1 - X0 - 2 * B - 18, Y1 - Y0 - 2 * B - 18);
  const m = B / 2 + 4, w = X1 - X0 - 2 * B, h = Y1 - Y0 - 2 * B, draw = TRIM[q.trim]; for (const [x, y, a, L] of [[X0 + B, Y0 + m, 0, w], [X1 - m, Y0 + B, Math.PI / 2, h], [X1 - B, Y1 - m, Math.PI, w], [X0 + m, Y1 - B, -Math.PI / 2, h]]) { g.save(); g.translate(x, y); g.rotate(a); g.scale(1, .86); draw(g, L); g.restore(); }
  for (const x of [X0 + m, X1 - m]) for (const y of [Y0 + m, Y1 - m]) { flower(g, x, y, 27, 8); }
  for (const [x, y, sx, sy] of [[X0 + B, Y0 + B, 1, 1], [X1 - B, Y0 + B, -1, 1], [X1 - B, Y1 - B, -1, -1], [X0 + B, Y1 - B, 1, -1]]) { g.save(); g.translate(x, y); g.scale(sx, sy); g.lineWidth = 4; g.beginPath(); g.moveTo(16, 92); g.bezierCurveTo(20, 40, 40, 20, 92, 16); g.stroke(); leaf(g, 34, 34, Math.PI / 4, 38, .42); leaf(g, 24, 62, .55, 27); leaf(g, 62, 24, 1.02, 27); dot(g, 92, 25, 4.5); dot(g, 25, 92, 4.5); g.restore(); }
  /* 书名 */
  const two = q.lines.length > 1, fs = Math.min(two ? 84 : 92, 410 / Math.max(...q.lines.map(l => l.length))); g.font = `600 ${fs}px ${FONT}`; g.textBaseline = 'middle'; q.lines.forEach((l, k) => g.fillText(l, cx, two ? 206 + k * (fs + 14) : 244)); scroll(g, cx, two ? 206 + fs * 1.5 + 34 : 322, 128);
  /* 中间嵌色的窗：圆、拱门、八瓣 */
  const my = two ? 612 : 596, r = 172, shape = (k, G) => { G.beginPath(); if (q.frame === 0) G.arc(cx, my, r + k, 0, TAU); else if (q.frame === 1) { G.moveTo(cx - 150 - k, my + 172 + k); G.lineTo(cx - 150 - k, my - 30); G.bezierCurveTo(cx - 150 - k, my - 128, cx - 58, my - 150 - k * .6, cx, my - 196 - k * 1.2); G.bezierCurveTo(cx + 58, my - 150 - k * .6, cx + 150 + k, my - 128, cx + 150 + k, my - 30); G.lineTo(cx + 150 + k, my + 172 + k); G.closePath(); } else { for (let n = 0; n < 8; n++) { const a = n * TAU / 8 + TAU / 16; G.arc(cx + Math.cos(a) * r * .72, my + Math.sin(a) * r * .72, r * .36 + k, a - 1.18, a + 1.18); } G.closePath(); } };
  shape(0, i); const sky = i.createRadialGradient(cx, my, 20, cx, my, 210); sky.addColorStop(0, tone(q.inlay, -1.5)); sky.addColorStop(1, q.inlay); i.fillStyle = sky; i.fill(); g.lineWidth = 7; shape(0, g); g.stroke(); g.lineWidth = 2.5; shape(13, g); g.stroke(); shape(-11, g); g.stroke();
  for (let n = 0; n < 9; n++) { const a = n * 2.4 + 1, d = 124 + (n * 37 % 24); star(g, cx + Math.cos(a) * d * .94, my + Math.sin(a) * d * .98 - (q.frame === 1 ? 6 : 0), n % 3 ? 5 : 8, n % 3 ? 2 : 3, 4); }
  g.save(); g.translate(cx, my + 2); g.scale(...(q.frame === 1 ? [.82, .82] : [.96, .96])); q.emblem(g); g.restore();
  g.font = `600 34px ${FONT}`; const ay = 868; g.fillText(q.author, cx, ay); for (const s of [-1, 1]) { leaf(g, cx + s * 76, ay, s > 0 ? -.35 : Math.PI + .35, 28); leaf(g, cx + s * 76, ay, s > 0 ? .35 : Math.PI - .35, 28); dot(g, cx + s * 114, ay, 4); }
  wear(g, W, H, hash(q.title)); return [ci, cg];
}
const tex = (c, srgb) => { const t = new THREE.CanvasTexture(c); t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
const lay = (geo, mat, y) => { const o = new THREE.Mesh(geo, mat); o.rotation.x = -Math.PI / 2; o.position.y = y; o.receiveShadow = true; return o; };
/* 贴在封面板上的两层，书脊在 x=0，封面朝上 */
export function coverFace(look, PW, PD) {
  const [ci, cg] = face(look), [cm, m] = paint(768, 1024); m.fillStyle = '#000'; m.fillRect(0, 0, 768, 1024); m.drawImage(cg, 0, 0); const geo = () => { const a = new THREE.PlaneGeometry(PW + .05, PD + .08); a.translate(PW / 2 + .035, 0, 0); return a; };
  return [lay(geo(), new THREE.MeshStandardMaterial({ map: tex(ci, true), transparent: true, roughness: .8, polygonOffset: true, polygonOffsetFactor: -1 }), .0186), lay(geo(), new THREE.MeshStandardMaterial({ color: '#f0b85c', metalness: .55, roughness: .4, alphaMap: tex(cm), transparent: true, emissive: '#d08a34', emissiveIntensity: .58, polygonOffset: true, polygonOffsetFactor: -3 }), .0196)];
}

/* ───────── 书脊 ───────── */
export const BULGE = .034, BANDS = [.158, .75, .885]; /* 凸起的竹节在书脊上的高度，从上往下 0–1 */
const curve = u => BULGE * (1 - (2 * u - 1) ** 2);
/* 圆书脊加竹节，和布面同色；局部坐标：外侧朝 -x，书顶朝 -z，厚度沿 y */
export function spineBody(TH, PD, bands = BANDS) {
  const s = new THREE.Shape(), T = TH + .036, L = PD + .1, N = 12; s.moveTo(0, 0); for (let i = 0; i <= N; i++) s.lineTo(-.012 - curve(i / N), i / N * T); s.lineTo(0, T); s.closePath(); const body = new THREE.ExtrudeGeometry(s, { depth: L, bevelEnabled: false, curveSegments: 1 }); body.translate(0, 0, -L / 2); const out = [body];
  for (const f of bands) { const b = new THREE.Shape(); b.moveTo(0, 0); for (let i = 0; i <= N; i++) b.lineTo(-.03 - curve(i / N), i / N * T); b.lineTo(0, T); b.closePath(); const g = new THREE.ExtrudeGeometry(b, { depth: .018, bevelEnabled: true, bevelThickness: .008, bevelSize: .006, bevelSegments: 2, curveSegments: 1 }); g.translate(0, 0, (f - .5) * L - .009); out.push(g); } return out;
}
const gilt = (g, w, h) => { g.save(); g.globalCompositeOperation = 'source-in'; const q = g.createLinearGradient(0, 0, w, 0); for (const [k, c] of [[0, '#a8712c'], [.3, '#efc06c'], [.5, '#ffe2a0'], [.7, '#eab75f'], [1, '#9c6726']]) q.addColorStop(k, c); g.fillStyle = q; g.fillRect(0, 0, w, h); g.restore(); };
/* look 为 null 是第一本；blank 是摆设用的旧书，没有字 */
export function spineFace(look, TH, PD, blank = -1) {
  const W = 144, H = 1152, [c, i] = paint(W, H), [cg, g] = paint(W, H), old = blank >= 0, q = old ? { trim: TRIMS[blank % 6], inlay: ['#4a1f1a', '#1f3a34', '#22304a', '#4a3a18'][blank % 4], c: '#555' } : plan(look), y = f => f * H, mid = W / 2; g.fillStyle = g.strokeStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
  for (const f of BANDS) { g.fillRect(0, y(f) - 22, W, 4); g.fillRect(0, y(f) + 18, W, 4); g.fillRect(0, y(f) - 29, W, 1.6); g.fillRect(0, y(f) + 27, W, 1.6); } for (const f of [.018, .974]) { g.fillRect(0, y(f), W, 6); g.fillRect(0, y(f) + (f < .5 ? 11 : -6), W, 2); }
  /* 撞色的书名标 */
  const t0 = y(BANDS[0]) + 36, t1 = y(BANDS[1]) - 36; i.fillStyle = q.inlay; i.fillRect(9, t0, W - 18, t1 - t0); g.lineWidth = 3.5; g.strokeRect(11, t0 + 2, W - 22, t1 - t0 - 4); g.lineWidth = 1.6; g.strokeRect(18, t0 + 9, W - 36, t1 - t0 - 18);
  if (old) { g.save(); g.translate(mid, t0 + 22); g.rotate(Math.PI / 2); g.scale(1, 1.1); TRIM[q.trim](g, t1 - t0 - 44); g.restore(); } else { const l = [...q.title], room = t1 - t0 - 46, fs = Math.min(92, room / l.length / 1.08), step = Math.min(fs * 1.22, room / l.length), top = (t0 + t1) / 2 - (l.length - 1) * step / 2; g.font = `600 ${fs}px ${FONT}`; l.forEach((k, n) => g.fillText(k, mid, top + n * step)); if (room - l.length * step > 150) for (const s of [-1, 1]) { const yy = (t0 + t1) / 2 + s * (l.length * step / 2 + 34); star(g, mid, yy, 13, 5, 4); dot(g, mid - 26, yy, 3.4); dot(g, mid + 26, yy, 3.4); } }
  /* 顶上一格是这个故事的图案，下面是作者，最底下一朵花 */
  const e = (y(.03) + y(BANDS[0]) - 24) / 2 + 4; if (old) flower(g, mid, e, 34, 8); else { g.save(); g.translate(mid, e); g.scale(.4, .4); q.emblem(g); g.restore(); }
  if (old) star(g, mid, y((BANDS[1] + BANDS[2]) / 2), 30, 11, 8); else { g.font = `600 34px ${FONT}`; const a = [...q.author].slice(0, 3), m = y((BANDS[1] + BANDS[2]) / 2); a.forEach((k, n) => g.fillText(k, mid, m + (n - (a.length - 1) / 2) * 35)); }
  flower(g, mid, (y(BANDS[2]) + 26 + y(.968)) / 2, 22, 6); for (const s of [-1, 1]) leaf(g, mid + s * 24, (y(BANDS[2]) + 26 + y(.968)) / 2, s > 0 ? 0 : Math.PI, 26);
  wear(g, W, H, old ? blank + 3 : hash(q.title), old ? 1500 : 260); gilt(g, W, H); i.drawImage(cg, 0, 0);
  const geo = new THREE.PlaneGeometry(1, 1, 12, 1), p = geo.attributes.position, T = TH + .036, L = PD + .1; for (let n = 0; n < p.count; n++) { const u = p.getX(n) + .5; p.setXYZ(n, -.0135 - curve(u), u * T, -p.getY(n) * L * .995); } geo.computeVertexNormals(); const map = tex(c, true), o = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map, transparent: true, metalness: .25, roughness: .5, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: old ? .05 : .3, polygonOffset: true, polygonOffsetFactor: -2 })); o.receiveShadow = true; return o;
}
