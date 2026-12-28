// 书架：挑一本 → 书飞下来落到桌上 → 换成真正的那本书（套在 iframe 里）→ 读完放回书架
// 桌子、灯、机位和每本书的开头完全一样，所以换的时候看不出来。有哪些书写在 shelf.json
import * as THREE from 'three';
import { makeTextures, makeMats, seedNow, clamp, mix, smooth, noise, rnd, setSeed, rbox, wobble, lathe, mesh, weld } from './craft.js';
import { buildDesk, closedBook, clothOf, gilded, PW, PD, TH } from './desk.js';
import { spineBody, spineFace } from './kit/cover.js';
import { deskLight } from './kit/desk-light.js';
import { EMBLEM, linesOf } from './kit/bookends.js';
import { makePost } from './post.js';
import { settle, readEnv, brew } from './kit/ready.js';
import { makeGuide, onScreen, aloud } from './kit/guide.js';
import * as S from './sound.js';
const $ = id => document.getElementById(id), V = (x, y, z) => new THREE.Vector3(x, y, z), root = document.documentElement.classList;
let list = await (await fetch('shelf.json')).json(); { /* 只在本机：?many=156 摆满假书，看书多了会怎样 */ const n = location.hostname === 'localhost' && +new URLSearchParams(location.search).get('many'); if (n) { const t = ['打火匣', '拇指姑娘', '坚定的锡兵', '野天鹅', '丑小鸭', '夜莺', '白雪皇后', '小意达的花儿', '牧羊女和扫烟囱的人', '红鞋'], c = ['#7c2a22', '#2f3f6b', '#2f5a48', '#6b3a5e', '#8a5a1f', '#2d5f6e', '#7a3d2a', '#454a7a'], e = Object.keys(EMBLEM); list = [...list, ...Array.from({ length: Math.max(0, n - list.length) }, (_, i) => ({ ...list[1], title: t[i % 10], cloth: c[i * 5 % 8], emblem: e[i % e.length], tip: '试摆的书' }))]; } }
const small = Math.min(screen.width, screen.height) < 820, soft = matchMedia('(prefers-reduced-motion:reduce)').matches;
$('plain').replaceChildren(...list.map(q => { const li = document.createElement('li'), a = document.createElement('a'); a.href = q.url; a.textContent = q.title; li.append(a); return li; }));
let R; try { R = new THREE.WebGLRenderer({ canvas: $('c'), antialias: false, powerPreference: 'high-performance' }); } catch { root.add('plain'); throw new Error('这台设备不支持 WebGL'); }
R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.toneMapping = THREE.NoToneMapping; R.outputColorSpace = THREE.LinearSRGBColorSpace;
await Promise.race([document.fonts.load('600 20px "Noto Serif SC"', list.map(q => q.title).join('') + '安徒生'), new Promise(r => setTimeout(r, 2500))]).catch(() => { });

/* ───────── 屋子：每本书开头的那张桌子，加一个挂在墙上的书架 ───────── */
let envRT = null, env = null; const scene = new THREE.Scene(), words = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, .05, 60), post = makePost(R, small), T = makeTextures(), seed = seedNow(), M = makeMats(T); /* seed：书里接着用同一份材质图时，后面的随机数才对得上 */
{ const e = new THREE.Scene(), q = (c, i, x, y, z, s) => { const m = new THREE.Mesh(new THREE.SphereGeometry(s, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i) })); m.position.set(x, y, z); e.add(m); }; e.background = new THREE.Color('#0b0f14'); q('#ff9a45', 7, 3, 3, -5, 1.2); q('#ffb060', 5, -4, 2, -3, .8); q('#6f97c4', 2.2, -3, 6, 6, 2.4); q('#ff8a3a', 4, 0, 4, 1, .6); const rt = new THREE.PMREMGenerator(R).fromScene(e, .04); scene.environment = rt.texture; scene.environmentIntensity = .22; envRT = rt; }
const desk = buildDesk(M, T, Array(40).fill(''), { cloth: '#444444', lines: [''], author: '', emblem() { }, folk: () => [], gift: null }), G = desk.G; desk.book.visible = desk.gift.visible = false; G.visible = true; scene.add(G);
const light = deskLight(G, desk, small), glow = light.glow;
let wallUp = null; function raiseWall(top) { if (wallUp) { wallUp.geometry.dispose(); wallUp.removeFromParent(); } const m = wallUp?.material || M.paper.clone(), h = top - 5.4; m.color.set('#a99a86'); const g = new THREE.BoxGeometry(14.5, h, .3), u = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < u.count; i++) u.setXY(i, (p.getX(i) + .25) / 11, (p.getY(i) + 5.4 + h / 2) / 5.6); wallUp = mesh(g, m, .25, 5.4 + h / 2, -3.25); wallUp.castShadow = false; G.add(wallUp); } /* 柜子多高，墙就多高 */
const WALL = -3.1, FLOOR = 2.3, ROW = 2.14, DEEP = 1.5, FRONT = WALL + DEEP, TK = .3; let shelfG = null, W = 0, per = 1, tiers = 1; const CX = -1.7;
const colours = ['#35504a', '#5c4a3c', '#3a4458', '#7d6438', '#4d3a48', '#5f5338', '#4a3a30'];
/* 旧书的书脊只有六种，大小不同地重复用 */
const SPINE = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(0, 0, -1), V(1, 0, 0), V(0, -1, 0))), OLD = {}, old = n => OLD[n] ??= [spineBody(.164, 1.4), spineFace(null, .164, 1.4, n)];
/* 旧书是摆设：矮一点、暗一点、没有字，一眼就能和能抽的书分开 */
function spines(g, x0, x1, y, seed) { setSeed(seed); let x = x0, i = 0; while (true) { const w = rnd(.15, .27), h = rnd(1.15, 1.58), d = 1.05, z = FRONT - .3 - rnd(0, .1); if (x + w > x1) break; const k = new THREE.Group(), m = M.linen.clone(); m.side = THREE.FrontSide; m.color.set(colours[(i++ + seed) % colours.length]); const n = (i + seed) % 6, [bg, fg] = old(n); k.add(mesh(rbox(w - .012, h, d, .012), m, 0, h / 2, -d / 2)); for (const [ge, mt] of [...bg.map(q => [q, m]), [fg.geometry, fg.material]]) { const o = mesh(ge, mt); o.quaternion.copy(SPINE); o.scale.set(1, w / .2, h / 1.5); o.position.set(-w / 2, h / 2, 0); k.add(o); } k.position.set(x + w / 2, y, z); x += w; g.add(k); } return x; }
/* 一摞躺着的旧书 */
function pile(g, x, y, seed) { setSeed(seed); let h = 0; for (let i = 0; i < 3; i++) { const t = rnd(.14, .22), w = rnd(.82, .98) - i * .06, m = M.linen.clone(); m.side = THREE.FrontSide; m.color.set(colours[(i * 2 + seed) % colours.length]); const o = mesh(rbox(w, t - .01, .8, .025), m, x, y + h + t / 2, FRONT - .75, 0, rnd(-.12, .12), 0); h += t; g.add(o); } return h; }
/* 竖着的书柜：一层层往上，最下面一层先放满 */
function buildShelf() {
  W = b.tall ? 2.7 : 3.4; per = Math.floor((W - .3) / TK); tiers = Math.max(1, Math.ceil(list.length / per)); const rows = Math.max(2, tiers); raiseWall(FLOOR + rows * ROW + 5); shelfG?.traverse(o => o.geometry?.dispose()); shelfG?.removeFromParent(); shelfG = new THREE.Group(); G.add(shelfG); const g = shelfG, H = rows * ROW, x0 = CX - W / 2, x1 = CX + W / 2, z = WALL + DEEP / 2, wood = M.dark.clone(); wood.color.set('#7a4c2e');
  g.add(mesh(rbox(W, H, .05, .01), M.dark, CX, FLOOR + H / 2, WALL + .03)); for (let r = 0; r <= rows; r++) { const e = r === rows ? .3 : r ? -.1 : .2; g.add(mesh(wobble(rbox(W + e, .11, DEEP + (r === rows ? .1 : r ? -.02 : .06), .025, true), .006, 2, r * 7), wood, CX, FLOOR + r * ROW - .055, z)); } for (const x of [x0, x1]) g.add(mesh(wobble(rbox(.11, H, DEEP, .025, true), .005, 2, x), wood, x, FLOOR + H / 2, z));
  for (const x of [x0 + .4, x1 - .4]) g.add(mesh(rbox(.07, .42, .07, .02), M.brass, x, FLOOR - .3, WALL + .06), mesh(rbox(.07, .07, DEEP * .7, .02), M.brass, x, FLOOR - .14, WALL + DEEP * .38));
  for (let r = 0; r < rows; r++) { const y = FLOOR + r * ROW, row = list.slice(r * per, r * per + per), n = row.length, a = x0 + .08, z1 = x1 - .08;
    if (!n) { const e = spines(g, a, a + (z1 - a) * .42, y, 7 + r); const h = pile(g, e + .62, y, 3 + r); trinket(g, e + .62, y + h, .8); spines(g, z1 - .52, z1, y, 21 + r); continue; }
    const left = Math.max(0, (z1 - a - n * TK) * .42), s0 = left > .3 ? spines(g, a, a + left, y, 5 + r * 3) : a; row.forEach((q, i) => { const o = q.o; o.tier = r; o.home = V(s0 + .03 + i * TK, y + PD / 2 + .055, FRONT - .12); if (o.state === 'home') stand(o, 0); });
    const s1 = s0 + n * TK + .04; if (z1 - s1 > .95) { const e = spines(g, s1, z1 - .5, y, 12 + r); trinket(g, (e + z1) / 2, y, 1); } else spines(g, s1, z1, y, 12 + r); }
  weld(g); aim(); reach = Math.max(0, tiers - (b.tall ? 2 : 1)); want = Math.min(want, reach); seen = -9; $('more').hidden = !reach;
}
/* 一盆小植物 */
function trinket(g, x, y, s0 = 1) { const pot = M.china.clone(); pot.color.set('#b7603c'); const k = new THREE.Group(); k.add(mesh(lathe([[0, 0], [.13, 0], [.17, .24], [.19, .24], [.19, .3], [.15, .3], [.14, .26], [0, .26]], 26), pot)); setSeed(4); for (let i = 0; i < 13; i++) { const a = i * 2.4, t = rnd(.2, .75), h = rnd(.26, .5), s = new THREE.SphereGeometry(1, 10, 8); s.scale(.05, h / 2, .018); s.translate(0, h / 2, 0); k.add(mesh(s, M.green, Math.cos(a) * .05, .26, Math.sin(a) * .05, Math.sin(a) * t, 0, -Math.cos(a) * t)); } k.position.set(x, y, FRONT - .42); k.scale.setScalar(s0); g.add(k); }

/* ───────── 能抽的书 ───────── */
const b = { tall: false, asp: 1, W: 1, H: 1 };
/* 架子上只放很轻的一本：形状大家共用，布料按颜色共用，书脊上的字快看到时才画。真封面等挑中了再做 */
const lookOf = q => q.first ? null : { cloth: q.cloth || '#2f4668', lines: linesOf(q.title), author: q.from || '安徒生', trim: q.trim, emblem: EMBLEM[q.emblem] || EMBLEM.皇冠 }, dye = new Map();
const cloth = c => { if (!dye.has(c)) dye.set(c, clothOf(M, T, c)); return dye.get(c); }, paper = gilded(), SHAPE = (() => { const g = new THREE.Group(), a = cloth('#7c2a22'); g.add(mesh(rbox(PW + .07, .035, PD + .1, .014, true), a, PW / 2 + .02, .018, 0), mesh(rbox(PW + .07, .035, PD + .1, .014, true), a, PW / 2 + .035, TH + .018, 0), ...spineBody(TH, PD).map(q => mesh(q, a)), mesh(rbox(PW, TH - .035, PD, .008), paper, PW / 2, .035 + (TH - .035) / 2, 0)); weld(g); return Object.fromEntries(g.children.map(o => [o.material === paper ? 'pages' : 'cloth', o.geometry])); })();
function light1(q) { const g = new THREE.Group(); g.add(mesh(SHAPE.cloth, cloth(lookOf(q)?.cloth || '#7c2a22')), mesh(SHAPE.pages, paper)); return g; }
const toss = o => { o.material.map?.dispose(); o.material.dispose(); o.geometry.dispose(); };
/* 只有眼前上下几层的书脊有字，走远了就收走 */
let seen = -9, todo = []; function tend(at, still) { const n = Math.round(at), key = n + (still ? 0 : .5); if (key !== seen) { seen = key; todo = []; for (const q of list) { const o = q.o, d = Math.abs(o.tier - n - (b.tall ? .5 : 0)); o.g.visible = o.state !== 'home' || d < 4; if (!still || o.state !== 'home') continue; if (d < 2.6 && !o.gold) todo.push([d, o]); else if (o.gold && d > 3.5) { o.gold.removeFromParent(); toss(o.gold); o.gold = null; } } todo.sort((x, y) => x[0] - y[0]); }
  /* 每帧最多写两本，免得滑动时顿一下 */ for (let i = 0; i < (Tm < .1 ? 99 : 2) && todo.length; i++) { const o = todo.shift()[1]; if (!o.gold) o.plain ? 0 : o.g.add(o.gold = spineFace(lookOf(o.q), TH, PD)); } }
/* 挑中：换成有封面的那本；放回以后再换回来 */
/* 手指刚碰到、鼠标刚移上来就先做，点下去那一刻不用再做 */
let fancy = null; const strip = g => g.traverse(x => { if (x.isMesh) { for (const k of ['alphaMap', 'map', 'bumpMap', 'emissiveMap']) x.material[k]?.dispose(); x.material.dispose(); x.geometry.dispose(); } });
function ready1(o) { if (fancy?.o === o || o.plain) return; if (fancy) strip(fancy.g); fancy = { o, g: closedBook(M, T, lookOf(o.q)) }; }
function dress(o) { ready1(o); const g = fancy.g; fancy = null; o.plain = o.g; o.g.removeFromParent(); g.position.copy(o.g.position); g.quaternion.copy(o.g.quaternion); G.add(g); o.g = g; }
function undress(o) { if (!o.plain) return; o.g.removeFromParent(); strip(o.g); o.g = o.plain; o.plain = null; G.add(o.g); }
for (const q of list) { const g = light1(q); G.add(g); q.o = { g, q, state: 'home', hot: 0, tier: 0, over: false, home: null, gold: null };
  const t = q.o.b = document.createElement('button'); t.setAttribute('aria-label', '翻开《' + q.title + '》。' + (q.tip || '')); t.onclick = () => { if (!dragged) take(q.o); }; for (const [e, v] of [['pointerenter', 1], ['focus', 1], ['pointerleave', 0], ['blur', 0]]) t.addEventListener(e, () => { q.o.over = !!v; if (v && ph === 'shelf') ready1(q.o); if (e === 'focus' && ph === 'shelf' && t.matches(':focus-visible')) want = clamp(q.o.tier, 0, reach); }); $('pick').append(t); }
const Q = new THREE.Quaternion(), E = (x, y, z) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z));
/* 插在架子里，书脊朝外；k 是被看中时往外探出多少，像用手指勾着书顶 */
const FACE = E(Math.PI / 2 - .12, 0, 0);
function stand(o, k) { o.g.position.copy(o.home).add(V(0, .02 * k, .26 * k)); o.g.quaternion.copy(E(.05 * k, 0, 0)).multiply(SPINE); }
/* 高处的书：人和书一起降下来，画面里的动作和最下面一层完全一样 */
let lift0 = 0; const fall = t => lift0 * (1 - smooth(.4, .9, t));
/* 从架子到桌面的一整段路，t 0→1：直直抽出来 → 转过来露出封面 → 划一道弧落下 → 轻轻放平 */
function fly(o, t) {
  const h = o.home.clone(); h.y -= lift0; const c = [h, h.clone().add(V(0, .05, 1.52)), V(mix(h.x, -.7, .55), h.y + .05, .1), V(-.42, 1.75, .05), V(0, .32, .04), V(0, 0, 0)], k = [0, .27, .5, .77, .94, 1]; let i = 0; while (i < 4 && t > k[i + 1]) i++; const u = clamp((t - k[i]) / (k[i + 1] - k[i])), at = j => c[clamp(j, 0, 5)], tan = j => j <= 0 || j >= 5 ? V(0, 0, 0) : at(j + 1).clone().sub(at(j - 1)).divideScalar(k[j + 1] - k[j - 1]).multiplyScalar(j === 1 ? .35 : 1), d = k[i + 1] - k[i], u2 = u * u, u3 = u2 * u;
  o.g.position.set(0, fall(t), 0).addScaledVector(at(i), 2 * u3 - 3 * u2 + 1).addScaledVector(tan(i), (u3 - 2 * u2 + u) * d).addScaledVector(at(i + 1), 3 * u2 - 2 * u3).addScaledVector(tan(i + 1), (u3 - u2) * d);
  Q.copy(SPINE).slerp(FACE, smooth(.25, .53, t)).slerp(E(.7, -.12, .08), smooth(.5, .8, t)).slerp(E(0, 0, 0), smooth(.68, .98, t)); o.g.quaternion.copy(Q);
}

/* ───────── 镜头 ───────── */
let P = null; const hf = d => THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(d) / 2) / b.asp));
function aim() { const y = FLOOR + .95;
  /* desk、done 和书里的开头、结尾一模一样，改的话两边都要改 */
P = { shelf: b.tall ? { p: V(CX, y + .5, 3.5), l: V(CX, y + .38, FRONT), fov: hf(32) } : { p: V(CX + .12, y + .2, 2.9), l: V(CX + .12, y + .07, FRONT), fov: Math.max(34, hf(44)) }, desk: b.tall ? { p: V(.68, 4.2, 3.4), l: V(.68, .05, .12), fov: hf(23) } : { p: V(.5, 3.1, 4), l: V(.5, .2, -.1), fov: 34 }, done: b.tall ? { p: V(1.18, 3.5, 3.7), l: V(1.18, .1, .3), fov: hf(27.5) } : { p: V(1.25, 2.3, 3.9), l: V(1.05, .2, .1), fov: 32 } }; }
const between = (A, B, k) => { const da = A.l.clone().sub(A.p), db = B.l.clone().sub(B.p), p = A.p.clone().lerp(B.p, k), L = mix(da.length(), db.length(), k); return { p, l: p.clone().add(da.normalize().lerp(db.normalize(), k).normalize().multiplyScalar(L)), fov: mix(A.fov, B.fov, k) }; };

/* ───────── 状态：shelf 挑书 → out 飞下来 → desk 等书准备好 → in 在书里 → home 飞回去 ───────── */
let want = 0, now_ = 0, reach = 0, dragged = false; /* 眼睛停在第几层：想去的、现在的、最高到哪 */
let ph = 'shelf', pt = 0, now = null, frame = null, m = 0, m0 = 0, from = 'desk', Tm = 0, f12 = 0, landed = false, asleep = false; const go = p => { ph = p; pt = 0; }, more = () => soft ? 0 : Math.min(1.8, lift0 * .09), LONG = () => (soft ? 1.6 : 3.3) + more(), HOME = () => (soft ? 1.6 : 3.0) + more();
function take(o) {
  if (ph !== 'shelf' || !o) return; now = o; o.state = 'out'; want = Math.round(now_); lift0 = now_ * ROW; dress(o); m0 = m; landed = false; S.wake(); S.room(); S.leaf(-3); $('tip').textContent = o.q.tip || ''; root.add('away'); go('out'); history.pushState({ book: o.q.title }, ''); halt?.abort(); halt = null; load();
}
/* 架子上闲着的时候，先把眼前的书悄悄下载好（最多两本；手机上只有确定连着 Wi-Fi 才做，省得花流量） */
const fetched = new Set(); let halt = null; /* 一抽书就停下别的下载，把路让给这本 */ async function warm(q, part) { const key = q.url + part; if (!q.files || fetched.has(key)) return; fetched.add(key); try { const base = new URL(q.url, location.href), l = (q.list ??= await (await fetch(new URL('files.json', base))).json())[part].slice(); await Promise.all([0, 1, 2].map(async () => { while (l.length) { while (ph !== 'shelf') await new Promise(r => setTimeout(r, 400)); await fetch(new URL(l.shift(), base), { priority: 'low', signal: (halt ??= new AbortController()).signal }).then(x => x.arrayBuffer()).catch(() => { }); } })); } catch { fetched.delete(key); } }
const net = navigator.connection; if ((!small || net?.type === 'wifi') && !net?.saveData && net?.type !== 'cellular' && !/2g|3g/.test(net?.effectiveType || '')) setTimeout(async () => { for (const part of ['first', 'rest']) for (const q of list.slice(0, 2)) await warm(q, part); /* 先把每本的开头都备上 */ }, 1500);

/* 书从抽出来那一刻就开始准备；“听故事 / 自己读”由书架来问，落桌就能选，不用等 */
let choose = null, land = null, chosen = null, isReady = false, part = 0, late = 0, pickedAt = -1e4;
function load() {
  isReady = false; chosen = null; part = 0; const calm = new Promise(r => { land = r; }), choice = new Promise(r => { choose = r; }), ac = S.context(), out = ac ? ac.createGain() : null; out?.connect(ac.destination);
  window.__shelf = { T, seed, env: env ??= readEnv(R, envRT), choice, soft, calm, audio: ac, out, load(k) { part = k; }, ready() { isReady = true; return choice; }, /* 刚点下去的那一下先让按钮收好，重活等等再做 */ async gap() { while (performance.now() - pickedAt < 420) await new Promise(r => setTimeout(r, 30)); }, begun() { clearTimeout(late); root.remove('tell', 'glow'); S.duck(0, .8); frame.classList.remove('wait'); frame.contentWindow.focus(); go('in'); }, back(done) { if (ph !== 'in' && ph !== 'desk') return; leaving = done; history.back(); }, trouble() { clearTimeout(late); root.remove('tell', 'glow'); frame.classList.remove('wait'); } };
  frame = document.createElement('iframe'); frame.title = now.q.title; frame.allow = 'autoplay'; frame.className = 'wait'; frame.src = new URL(now.q.url, location.href); document.body.append(frame);
}
/* 选好了。书还没好的话，先应一声，免得以为没点上 */
function pick(listen) { if (ph !== 'desk' || chosen !== null) return; chosen = listen; pickedAt = performance.now(); S.wake(); S.leaf(1); root.remove('glow'); choose(listen); const t0 = performance.now(), tell = () => { if (ph !== 'desk') return; $('tip').textContent = part < 1 && performance.now() - t0 > 4500 ? `正在取这本书，${Math.round(part * 100)}%` : '马上就好……'; root.add('tell'); late = setTimeout(tell, 300); }; root.remove('tell'); late = setTimeout(tell, listen ? 3800 : 1200); /* 听故事的先听到书名，不急着说等 */ }
/* 书在桌上发光，点它（点哪里都行）就翻开。听还是自己读，照上次的来，书里上面的按钮随时能改 */ const guide = makeGuide(); guide.soft = soft; $('open').onclick = e => { if (ph !== 'desk' || chosen !== null) return; const q = e.clientX || e.clientY ? { x: e.clientX, y: e.clientY } : bookAt(); guide.pop(q.x, q.y, 1.25); desk.shine.pop(); pick(aloud()); }; const bookAt = () => onScreen(V(.75, .28, .13), cam);
$('undo').onclick = () => { if (ph === 'desk') history.back(); };
/* 把书撤走：声音、画面都停干净 */
function takeAway(ms) { desk.shine.off(); const f = frame, o = window.__shelf?.out; frame = null; land = choose = null; clearTimeout(late); root.remove('tell', 'glow'); if (!f) return; if (o) { o.gain.setTargetAtTime(0, S.context().currentTime, .12); } f.classList.add('off'); setTimeout(() => { try { f.contentWindow.__quit?.(); } catch { } o?.disconnect(); f.remove(); }, ms); }
function putBack(done) {
  if (ph !== 'in' && ph !== 'desk') return; from = done ? 'done' : 'desk'; m = m0 = done ? 1 : 0; wakeUp(); S.wake(); S.duck(1, .6); go('home'); pt = -.55; S.leaf(-2); takeAway(750); window.focus();
}
let leaving = false; addEventListener('popstate', () => { if (ph === 'out') { /* 还没落下就反悔 */ takeAway(0); from = 'desk'; m0 = m; turn = 1 - clamp(pt / LONG()); go('home'); pt = turn * HOME(); return; } putBack(leaving); leaving = false; }); let turn = 0;
/* 人在书里的时候，书架不画，也把占的显存放掉 */
function sleep() { asleep = true; post.size(8, 8, small); R.setSize(8, 8, false); } function wakeUp() { if (asleep) { asleep = false; resize(); } }

function update(dt) {
  Tm += dt; pt += dt; const f = Math.floor(Tm * 12), step = f !== f12; f12 = f; let k = 0; $('dark').style.opacity = 0;
  if (ph === 'out') { const t = clamp(pt / LONG()); if (soft) { k = t > .5 ? 1 : 0; $('dark').style.opacity = clamp(1.3 - Math.abs(t - .5) * 3.4); t > .5 ? fly(now, 1) : stand(now, 1); } else { k = smooth(.34, .98, t); fly(now, t); } m = m0 * (1 - k); if (!landed && t > .965) { landed = true; S.thud(.45); } if (t >= 1 && pt > LONG() + .12) { m = 0; go('desk'); land?.(); } if (t > .9 && !root.contains('tell')) root.add('tell'); }
  else if (ph === 'desk') { k = 1; fly(now, 1); if (chosen === null) { desk.shine.on = true; if (pt > .35 && !root.contains('glow')) { root.add('glow'); $('open').setAttribute('aria-label', '翻开《' + now.q.title + '》'); $('open').focus({ preventScroll: true }); S.chime(.55); } if (pt > .7) guide.show({ kind: 'tap', size: 1.3, ...bookAt(), say: '点一下，翻开书' }); } else guide.show(null); }
  else if (ph === 'in') { k = 1; if (pt > 1.6 && !asleep) sleep(); }
  else if (ph === 'home') { const t = clamp(pt / HOME()); if (soft) { k = t > .5 ? 0 : 1; $('dark').style.opacity = clamp(1.3 - Math.abs(t - .5) * 3.4); t > .5 ? stand(now, 0) : fly(now, 1); } else { k = 1 - smooth(.04, .7, t); fly(now, 1 - t); } if (t >= 1) { S.thud(.2); now.state = 'home'; now.hot = 0; const o = now; now = null; undress(o); go('shelf'); seen = -9; root.remove('away'); place(); o.b.focus({ preventScroll: true }); o.over = false; } }
  for (const { o } of list) if (o.state === 'home') { o.hot += ((o.over && ph === 'shelf' ? 1 : 0) - o.hot) * Math.min(1, dt * 7); stand(o, o.hot); }
  if (ph === 'shelf') { now_ += (want - now_) * Math.min(1, dt * (hand ? 30 : 6)); if (Math.abs(want - now_) < .0005) now_ = want; lift0 = now_ * ROW; if (Math.abs(now_ - placed) > .0004) place(); } 
  const up = ph === 'shelf' ? lift0 : ph === 'out' ? (soft ? (k ? 0 : lift0) : fall(clamp(pt / LONG()))) : ph === 'home' ? (soft ? (k ? 0 : lift0) : fall(1 - clamp(pt / HOME()))) : 0; high = up; tend(ph === 'shelf' ? now_ : up / ROW, ph === 'shelf');
  if (ph !== 'desk') { guide.show(null); if (ph !== 'in') desk.shine.on = false; } desk.shine.step(dt, b.H); light.live = !small && (ph === 'out' || ph === 'home'); light(f12, 0, 0, m); glow.position.set(CX + .7, FLOOR + 1.9 + up, 1.3); glow.color.set(m > .5 ? '#ffe6c4' : '#ffc890'); glow.intensity = mix(15, 17, m) * (1 - k); /* 天亮了，架子前面也亮堂些 */
  const q = between(P.shelf, P[ph === 'home' ? from : 'desk'], k), sw = soft ? 0 : 1; q.p.y += up; q.l.y += up; cam.position.copy(q.p).add(V(noise(Tm * .32, 2) * .03, noise(Tm * .27, 7) * .022, 0).multiplyScalar(sw)); cam.lookAt(q.l); cam.fov = q.fov; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); view = k; return step;
}
let view = 0, high = 0;
function draw() { const dir = cam.getWorldDirection(V(0, 0, 0)), a = ph === 'home' && from === 'done' ? V(1.2, .2, .4) : V(.8, .2, .3), at = V(CX, FLOOR + .9, ph === 'shelf' ? FRONT : mix(FRONT + 1.2, .3, view)).lerp(a, view); at.y += high; post.render(scene, cam, words, { focus: Math.max(.3, at.sub(cam.position).dot(dir)), aperture: mix(1.5, 4.2, view), warm: mix(.4, .35, m), expo: 1.35, iris: 1.9, time: Math.floor(Tm * 24) / 24, fade: 1 }); }
/* 把看不见的按钮盖在每本书上：手指、鼠标、键盘都能选 */
let placed = -9; function place() { if (ph !== 'shelf') return; const c = cam.clone(); c.position.copy(P.shelf.p); c.fov = P.shelf.fov; c.aspect = b.asp; c.updateProjectionMatrix(); c.position.y += lift0; c.lookAt(P.shelf.l.clone().add(V(0, lift0, 0))); c.updateMatrixWorld(); placed = now_; $('floor').textContent = `第 ${Math.round(now_) + 1} 层，共 ${tiers} 层`; $('up').disabled = want >= reach; $('down').disabled = want <= 0; /* 书脊很窄，手指点得到的范围往两边放宽，挨着的两本各占一半 */ const box = list.map(({ o }) => { const xs = [], ys = [], h = o.home; for (const x of [0, .276]) for (const y of [-.92, .92]) { const v = V(h.x + x, h.y + y, h.z).project(c); xs.push((v.x + 1) / 2 * b.W); ys.push((1 - v.y) / 2 * b.H); } return { l: Math.min(...xs), r: Math.max(...xs), t: Math.min(...ys), b: Math.max(...ys) }; }); box.forEach((q, i) => { const mid = (q.l + q.r) / 2, need = Math.max(q.r - q.l, 56) / 2, L = box[i - 1], N = box[i + 1], near = o => o && Math.abs(o.t - q.t) < 40, l = near(L) ? (L.r + q.l) / 2 : mid - need, e = near(N) ? (q.r + N.l) / 2 : mid + need; Object.assign(list[i].o.b.style, { left: l + 'px', top: q.t + 'px', width: e - l + 'px', height: q.b - q.t + 'px' }); }); }

/* 上下找书：手指拖、滚轮、方向键、右边两个箭头。松手停在整层 */
let hand = null; const lay = $('pick'), tierPx = () => b.H * ROW / (2 * Math.tan(THREE.MathUtils.degToRad(P.shelf.fov / 2)) * (P.shelf.p.z - FRONT)), climb = d => { want = clamp(Math.round(want) + d, 0, reach); };
for (const { o } of list) o.b.addEventListener('pointerdown', () => { if (ph === 'shelf') ready1(o); });
lay.addEventListener('pointerdown', e => { dragged = false; if (ph === 'shelf' && reach && e.isPrimary) hand = { id: e.pointerId, y: e.clientY, at: now_, v: 0, ly: e.clientY, lt: e.timeStamp }; });
addEventListener('pointermove', e => { if (!hand || e.pointerId !== hand.id) return; const d = e.clientY - hand.y; if (!dragged && Math.abs(d) < 10) return; dragged = true; hand.v = (e.clientY - hand.ly) / Math.max(1, e.timeStamp - hand.lt); hand.ly = e.clientY; hand.lt = e.timeStamp; want = clamp(hand.at + d / tierPx(), -.15, reach + .15); });
const drop = e => { if (!hand || e.pointerId !== hand.id) return; if (dragged) want = clamp(Math.round(want + hand.v * 260 / tierPx()), 0, reach); hand = null; setTimeout(() => { dragged = false; }, 0); }; addEventListener('pointerup', drop); addEventListener('pointercancel', drop);
let wheel = 0, rest = 0; addEventListener('wheel', e => { if (ph !== 'shelf' || !reach) return; wheel -= e.deltaMode ? e.deltaY * 30 : e.deltaY; clearTimeout(rest); rest = setTimeout(() => { wheel = 0; }, 200); if (Math.abs(wheel) > 60) { climb(Math.sign(wheel)); wheel = 0; } }, { passive: true });
addEventListener('keydown', e => { if (ph !== 'shelf') return; const d = { ArrowUp: 1, PageUp: 1, ArrowDown: -1, PageDown: -1 }[e.key]; if (d) { e.preventDefault(); climb(d); } }); $('up').onclick = () => climb(1); $('down').onclick = () => climb(-1);

let res = 1;
function resize() { const was = b.tall; b.W = innerWidth; b.H = innerHeight; b.asp = b.W / b.H; b.tall = b.asp < .9; if (asleep) return; const px = Math.min(devicePixelRatio || 1, 2), cap = (small ? .8e6 : 1.45e6) * res, k = Math.min(px, Math.sqrt(cap / (b.W * b.H))); R.setPixelRatio(1); R.setSize(Math.round(b.W * k), Math.round(b.H * k), false); post.size(b.W * k, b.H * k, small); cam.aspect = b.asp; if (!shelfG || was !== b.tall) buildShelf(); else aim(); place(); }
let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(resize, 120); }); document.addEventListener('visibilitychange', () => { if (ph !== 'in') S.hide(document.hidden); });
let last = 0, slow = 0; function loop(t) { requestAnimationFrame(loop); if (document.hidden || asleep || window.__pause) { last = t; return; } const busy = ph === 'out' || ph === 'home', fps = busy && !small ? 60 : 30, raw = (t - last) / 1000; if (raw < 1 / fps - .005) return; last = t; update(Math.min(.06, raw)); draw(); if (raw < .25 && ph === 'shelf') { slow = raw > 1.55 / fps ? slow + 1 : Math.max(0, slow - 1); if (slow > 24 && res > .34) { res *= .8; slow = 0; resize(); } } }
resize(); update(.001);
/* 封面的光影也一起先编好；这本样书一直藏着，编好的才留得住 */ const sample = closedBook(M, T, lookOf(list[0])); G.add(sample); sample.position.set(CX - .6, FLOOR + .9, WALL - 1.2); /* 先藏在墙后面画一次 */
await settle(R, scene, cam, post); draw(); draw(); sample.visible = false; $('hint').textContent = '挑一本书'; $('c').classList.add('on'); place(); requestAnimationFrame(loop);
/* 闲下来：声音先备好，再把书里要用的光影在后台编着。书在飞、在翻开的时候让路 */
setTimeout(() => { S.prepare(); env ??= readEnv(R, envRT); }, 200); let touched = 0; for (const e of ['pointermove', 'pointerdown', 'wheel', 'keydown']) addEventListener(e, () => { touched = performance.now(); }, { passive: true }); setTimeout(() => brew('shaders.json', () => ph === 'shelf' ? performance.now() - touched > 500 && Math.abs(want - now_) < .01 : ph === 'in' && pt > 12 && !!frame?.contentWindow.__calm?.() /* 已经在看书了，就趁画面不动的时候接着备后面几幕 */).then(n => { brewed = n; }), 500); let brewed = 0;
window.__me = { b, list, take, pick, get frame() { return frame; }, get ready() { return isReady; }, get chosen() { return chosen; }, get brewed() { return brewed; }, R, scene, lookOf, climb, get at() { return { want, now_, reach, tiers, per }; }, step(n) { for (let i = 0; i < Math.round(n * 30); i++) update(1 / 30); draw(); }, get s() { return { ph, pt, m, asleep, res }; }, set morning(v) { m = v; } };
