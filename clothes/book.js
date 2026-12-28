// 一本书的通用部分：渲染、镜头、字幕、读字节奏、手势、按钮、暂停、省电。每本书只写自己的布景和每一幕
// 用法见 pea.js。一幕 = { keys, reset(), update(dt, step), pose(), light(), look(), hold, waiting(), moving(), down/move/up(e) }
import * as THREE from 'three';
import { makeTextures, makeMats, clamp, mix, smooth, noise } from './craft.js';
import { loadModel, puppetMats } from './puppet.js';
import { readCast, actor } from './cast.js';
import { readPart, standIn, build as buildPart } from './part.js';
import { makePost } from './post.js';
import * as S from './sound.js';
import * as Vo from './voice.js';
import { shelf as link, breath, calm, begun } from './shelf-link.js';
import { warm, useEnv } from './kit/ready.js';
import { makeGuide, onScreen, below, aloud, keepAloud, pointOut } from './kit/guide.js';

const $ = id => document.getElementById(id), V = (x, y, z) => new THREE.Vector3(x, y, z);
export const READ = '读完了，轻点继续';
export async function openBook({ title, PAGE, models: names, cast: people = [], parts: things = [], sub = {}, build, voice = null, font = null }) {
  const mark = n => performance.mark('书:' + n); mark('开始'); let got = 0; const all = names.length + people.length + things.length, count = q => { link?.load(++got / all); return q; };
  /* 先把文件都叫上，拆包在后台线程里做；搭布景、备光影要等书落稳了再动手 */ const LOAD = { models: loadModel, cast: n => readCast(sub[n] || n), parts: n => n in sub ? sub[n] ? readPart(sub[n]) : standIn(n) : readPart(n) }, files = Promise.all([[names, LOAD.models], [people, LOAD.cast], [things, LOAD.parts]].map(async ([l, f]) => Object.fromEntries(await Promise.all(l.map(async n => [n, count(await f(n))]))))); files.catch(() => { }); const said = voice ? Vo.open(voice) : Promise.resolve(false); let early = false; Vo.later(true);
  /* 一选好就先念书名，布景接着搭，不让人干等 */ link?.choice.then(async listen => { if (await said && listen) { S.wake(); Vo.enable(true); Vo.speak('title'); early = true; } }); said.then(ok => { if (ok && link) Vo.prime('title'); }); await calm(); mark('落桌');
  const small = Math.min(screen.width, screen.height) < 820; let R;
  try { R = new THREE.WebGLRenderer({ canvas: $('c'), antialias: false, powerPreference: 'high-performance' }); } catch { $('msg').textContent = '这台设备的浏览器不支持 WebGL，暂时看不了这本书。'; return; }
  R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.toneMapping = THREE.NoToneMapping; R.outputColorSpace = THREE.LinearSRGBColorSpace; await (link ? breath() : new Promise(r => setTimeout(r, 30)));
  const scene = new THREE.Scene(), words = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, .05, 60), post = makePost(R, small), hud = new THREE.Group(); hud.matrixAutoUpdate = false; words.add(hud);
  const T = makeTextures(link), M = makeMats(T), P = puppetMats(T); mark('材质'); let models, cast, parts; try { [models, cast, parts] = await files; } catch { return window.failed(); } mark('文件'); await breath();
  if (link?.env) { scene.environment = useEnv(link.env); scene.environmentIntensity = .22; } else { /* 给铜器一点可反射的东西 */ const e = new THREE.Scene(), q = (c, i, x, y, z, s) => { const m = new THREE.Mesh(new THREE.SphereGeometry(s, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i) })); m.position.set(x, y, z); e.add(m); }; e.background = new THREE.Color('#0b0f14'); q('#ff9a45', 7, 3, 3, -5, 1.2); q('#ffb060', 5, -4, 2, -3, .8); q('#6f97c4', 2.2, -3, 6, 6, 2.4); q('#ff8a3a', 4, 0, 4, 1, .6); scene.environment = new THREE.PMREMGenerator(R).fromScene(e, .04).texture; scene.environmentIntensity = .22; }

  /* ───────── 状态：所有幕共用的一份 ───────── */
  const ptr = { d: false, x: 0, y: 0, id: 0, held: 0 };
  const b = { sub, frames: {}, pic: new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false }), arrive: null, /* 把此刻的画面拍成一张画 */ photo(rt, side = 0) { const c = R.domElement, k = side ? Math.min(1, side / Math.max(c.width, c.height)) : 1, h = hud.visible, bk = b.black; rt.setSize(Math.round(c.width * k), Math.round(c.height * k)); hud.visible = false; b.black = 0; post.fx.to = rt; draw(); post.fx.to = null; hud.visible = h; b.black = bk; }, THREE, R, scene, cam, post, T, M, P, models, /* 从演员表请一个人进布景 */ actor: (n, scale) => actor(cast[n], P, scale), /* 从零件库拿一样东西，{ long, turn, wool } 可以不写 */ part: (n, o) => buildPart(parts[n], P, o), V, S, Vo, ptr, small, W: 1, H: 1, asp: 1, tall: false, soft: false, act: '', ph: 'load', pt: 0, Tm: 0, f12: 0, idle: 0, cv: 0, black: 0, warmWords: 1, paused: false,
    /* 竖屏时按“横向要看到多宽”来定镜头 */ hf: d => THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(d) / 2) / b.asp)),
    go(p) { b.ph = p; b.pt = 0; }, open(name) { b.act = name; reset(); },
    /* 靠轻点往下走的地方：听故事时读完自己走，自己读时等孩子 */
    tapOn(wait, next, gap = 2.6) { onTap = next; if (b.pt < wait) return; const n = { kind: 'next', ...textEnd() }; if (!Vo.voiced()) return b.hint(Vo.unread() || b.want() ? READ : '轻点，继续', n); if (!Vo.done(.4)) return; b.hint('轻点，继续', n); if (Vo.done(gap)) next(); },
    /* 镜头从 a 机位移到 b；柔和模式改为黑场切换 */
    shift(a, z, t0, t1) { if (b.soft) { const m = (t0 + t1) / 2; b.cv = b.pt > m ? z : a; b.black = clamp(1.25 - Math.abs(b.pt - m) / .9); } else b.cv = mix(a, z, smooth(t0, t1, b.pt)); },
    blend(Q, c) { const i = Math.min(Q.length - 2, Math.floor(c)), k = c - i, A = Q[i], B = Q[i + 1], da = A.l.clone().sub(A.p), db = B.l.clone().sub(B.p), p = A.p.clone().lerp(B.p, k), L = mix(da.length(), db.length(), k); return { p, l: p.clone().add(da.normalize().lerp(db.normalize(), k).normalize().multiplyScalar(L)), fov: mix(A.fov, B.fov, k) }; },
    /* s 是给读屏软件和键盘的话；cue 是画面上的光，有光的时候不显示字框 */ hint(s, cue = null) { const h = $('hint'); h.classList.toggle('lit-only', !!cue); guide.show(cue ? { ...cue, down: ptr.d, say: cue.kind === 'next' ? '' : s } : null); if (h.hidden === !s && h.textContent === (s || '')) return; h.hidden = !s; h.textContent = s || ''; h.style.pointerEvents = s && /^(按住|往上|推|左右|拖|来回)/.test(s) ? 'none' : ''; },
    want: () => Object.keys(want).find(k => want[k]) };
  const guide = b.guide = makeGuide(); b.at2 = p => onScreen(p, cam); const textEnd = () => below(text[Object.keys(want).find(k => want[k]) || Object.keys(show).find(k => show[k] > .3)], cam);
  let onTap = null, asking = false, skip = false, started = false, A = null;

  /* ───────── 字幕：挂在镜头前面，任何机位都清楚 ───────── */
  const text = {}, show = Object.fromEntries(Object.keys(PAGE).map(k => [k, 0])), want = { ...show }, at = {};
  Vo.setWords(Object.fromEntries(Object.entries(PAGE).map(([k, l]) => [k, l.join('').replace(/[^\u4e00-\u9fff]/g, '').length])));
  b.place = (key, o) => { at[key] = o; }; /* { up: 离画面中心多高（-0.5…0.5）, side: 往左右偏, wide: 最宽占多少 }，可以是函数 */
  const soft = () => { const c = document.createElement('canvas'); c.width = 128; c.height = 64; const g = c.getContext('2d'); g.scale(1, .5); const q = g.createRadialGradient(64, 64, 4, 64, 64, 64); for (let i = 0; i <= 8; i++) { const k = i / 8; q.addColorStop(k, `rgba(8,5,3,${(.97 * (1 - k * k * (3 - 2 * k))).toFixed(3)})`); } g.fillStyle = q; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); };
  function layout() {
    for (const key in PAGE) {
      text[key]?.forEach(o => { o.removeFromParent(); o.geometry.dispose(); o.material.map.dispose(); o.material.dispose(); });
      const o = { up: b.tall ? .36 : .34, side: 0, wide: b.tall ? .86 : .6, ...(typeof at[key] === 'function' ? at[key]() : at[key]) }, fs = b.tall ? clamp(b.W * .056, 19, 27) : clamp(b.W * .023, 21, 34), D = 2, unit = 1 / b.H, g = document.createElement('canvas').getContext('2d'), font = `600 ${fs * D}px "Noto Serif SC","Songti SC","STSong",serif`; g.font = font;
      const rows = []; for (const l of PAGE[key].flatMap(l => b.tall ? l.split('|') : [l.replaceAll('|', '')])) { let cur = ''; for (const ch of l) { if (g.measureText(cur + ch).width > b.W * o.wide * D && !'，。、！？”'.includes(ch)) { rows.push(cur); cur = ch; } else cur += ch; } rows.push(cur); }
      text[key] = rows.map((l, i) => { const c = document.createElement('canvas'), x = c.getContext('2d'), pad = fs * D; x.font = font; c.width = Math.ceil(x.measureText(l).width + pad * 2); c.height = Math.ceil(fs * D * 2.6); x.font = font; x.textBaseline = 'middle'; x.fillStyle = '#fff'; x.shadowColor = 'rgba(0,0,0,.95)'; x.shadowBlur = fs * D * .55; x.fillText(l, pad, c.height / 2); x.fillText(l, pad, c.height / 2); const t = new THREE.CanvasTexture(c); t.generateMipmaps = false; t.minFilter = THREE.LinearFilter;
        const m = new THREE.Mesh(new THREE.PlaneGeometry(c.width / D * unit, c.height / D * unit), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthTest: false, depthWrite: false, opacity: 0 })); m.position.set(o.side * b.asp, o.up - i * fs * 1.75 * unit, -1); hud.add(m); return m; });
      /* 亮的背景上，字后面垫一层很柔的暗影；暗的场景用不着 */ const w = Math.max(...text[key].map(m => m.geometry.parameters.width)), h = rows.length * fs * 1.75 * unit, sm = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.7 + .3, h * 2.6 + .2), new THREE.MeshBasicMaterial({ map: soft(), transparent: true, depthTest: false, depthWrite: false, opacity: 0 })); sm.position.set(o.side * b.asp, o.up - (rows.length - 1) * fs * .875 * unit, -1); sm.renderOrder = -1; sm.userData.shade = true; hud.add(sm); text[key].push(sm);
    }
  }
  b.say = k => { if (!k && !skip && Vo.unread()) return; /* 还没读完的字，不许自己消失 */ for (const n in want) want[n] = +(n === k); $('say').textContent = k ? PAGE[k].join('').replaceAll('|', '') : ''; if (skip) Vo.stop(); if (k) Vo.speak(k); };
  /* 有字没读完时，画面最多走到 hold 里登记的时刻 */
  const stop = () => (A.hold?.[b.ph] || []).find(x => x >= b.pt - .001);
  const waiting = () => { if (!Vo.unread()) return false; const h = stop(); return (h !== undefined && h - b.pt < .05) || !!A.waiting?.(); };

  /* ───────── 每一帧 ───────── */
  const look = { p: V(0, 0, 0), l: V(0, 0, 0) };
  function reset() { A = acts[b.act]; Vo.act(A.keys || []); skip = true; b.say(''); skip = false; b.hint(''); b.cv = b.black = b.idle = 0; onTap = null; post.fx.frost = post.fx.flood = post.fx.page = 0; A.reset(); }
  function update(dt) {
    if (post.fx.turn > 0) { post.fx.turn += dt / 1.9; if (post.fx.turn >= 1) post.fx.turn = 0; } Vo.tick(dt); b.Tm += dt; b.idle += dt; const h = Vo.busy() ? stop() : undefined; b.pt += h !== undefined && b.pt + dt > h ? h - b.pt : dt; if (ptr.d) { ptr.held += dt; b.idle = 0; }
    const f = Math.floor(b.Tm * 12), step = f !== b.f12; b.f12 = f; onTap = null; const was = b.act; A.update(dt, step); if (b.act !== was) return;
    if (waiting()) { asking = true; b.hint(Vo.silent() ? '这句没放出声音，读完了轻点继续' : READ, Vo.silent() ? null : { kind: 'next', ...textEnd() }); } else if (asking) { asking = false; b.hint(''); }
    const q = A.pose(), sw = b.soft ? 0 : 1; look.p.copy(q.p); look.l.copy(q.l); cam.position.copy(q.p).add(V(noise(b.Tm * .32, 2) * .03, noise(b.Tm * .27, 7) * .022, 0).multiplyScalar(sw)); cam.lookAt(q.l); if (Math.abs(cam.fov - q.fov) > .001) { cam.fov = q.fov; cam.updateProjectionMatrix(); } cam.updateMatrixWorld();
    A.light?.(dt, step);
    const s = 2 * Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2) * .5; hud.matrix.copy(cam.matrixWorld).multiply(new THREE.Matrix4().makeScale(s, s, .5)); hud.matrixWorldNeedsUpdate = true;
    const busy = k => Object.keys(show).some(o => o !== k && !want[o] && show[o] > .03), w = b.warmWords; for (const k in show) { show[k] += ((want[k] && !busy(k) ? 1 : 0) - show[k]) * Math.min(1, dt * (want[k] ? 1.1 : 2.6)); text[k]?.forEach((o, i) => { o.material.opacity = o.userData.shade ? show[k] * (b.shade || 0) : clamp(show[k] * (1 + i * .5) - i * .5); o.visible = o.material.opacity > .004; o.material.color.setRGB(mix(.62, 1.2, w), mix(.70, .92, w), mix(.78, .62, w)); }); }
  }
  function draw() { const o = A.look?.() || {}, dir = cam.getWorldDirection(V(0, 0, 0)), at = o.at ? Math.max(.12, V(0, 0, 0).subVectors(o.at, cam.position).dot(dir)) : 5; post.render(scene, cam, words, { focus: at, aperture: 2.4, warm: .4, expo: 1.35, iris: 2.2, ...o, time: Math.floor(b.Tm * 24) / 24, fade: 1 - b.black }); }

  /* 拍下某一幕的第一眼，拍完回到原来的地方 */
  function shoot(n) { const k = [b.act, A, b.ph, b.pt, b.idle, b.black]; b.act = n; A = acts[n]; b.arrive = 'look'; A.reset(); for (let i = 0; i < 14; i++) update(1 / 12); b.photo(b.frames[n] ??= new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false }), 1280); b.arrive = null; [b.act, A, b.ph, b.pt, b.idle, b.black] = k; A.back?.(); }
  let res = 1, was = 0; function resize() { b.W = innerWidth; b.H = innerHeight; b.asp = b.W / b.H; b.tall = b.asp < .9; const px = Math.min(devicePixelRatio || 1, 2), cap = (small ? .8e6 : 1.45e6) * res, k = Math.min(px, Math.sqrt(cap / (b.W * b.H))); R.setPixelRatio(1); R.setSize(Math.round(b.W * k), Math.round(b.H * k), false); post.size(b.W * k, b.H * k, small); cam.aspect = b.asp; cam.updateProjectionMatrix(); for (const a of Object.values(acts)) a.aim?.(); layout(); /* 屏幕横过来了：书里那张画要重拍，不然会被压扁 */ if (started && A.back && was && Math.abs(was - b.asp) > .03) shoot(Object.keys(acts).find(n => acts[n].frame)); was = b.asp; }

  /* ───────── 手势、键盘、按钮 ───────── */
  const cv = $('c'), next = () => { const f = onTap; if (f && b.pt > 1.2) { skip = true; b.hint(''); f(); skip = false; } };
  cv.addEventListener('pointerdown', e => { if (b.paused || !started) return; S.wake(); try { cv.setPointerCapture(e.pointerId); } catch { } Object.assign(ptr, { d: true, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, st: e.timeStamp, t: e.timeStamp, id: e.pointerId, held: 0, ask: asking }); b.idle = 0; { const c = guide.cue; if (c && ['tap', 'next'].includes(c.kind)) guide.pop(...(c.kind === 'next' ? [c.x, c.y, .5] : [e.clientX, e.clientY, 1])); } if (!asking) onTap ? next() : A.down?.(e); });
  cv.addEventListener('pointermove', e => { if (!ptr.d || e.pointerId !== ptr.id) return; const dx = e.clientX - ptr.x, dy = e.clientY - ptr.y; ptr.x = e.clientX; ptr.y = e.clientY; if (!asking) A.move?.(dx, dy, Math.hypot(dx, dy) / Math.max(1, e.timeStamp - ptr.t)); ptr.t = e.timeStamp; });
  const up = e => { if (e.pointerId !== ptr.id) return; const tap = Math.hypot(e.clientX - ptr.sx, e.clientY - ptr.sy) < 14 && e.timeStamp - ptr.st < 700 && e.type === 'pointerup'; ptr.d = false; if (ptr.ask && tap) Vo.finish(); else if (!ptr.ask) A.up?.(tap); ptr.held = 0; ptr.ask = false; b.idle = 0; }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  const key = () => { S.wake(); b.idle = 0; if (b.paused) return pause(false); if (asking) return Vo.finish(); if (onTap) return next(); A.key?.(); };
  const pressed = (id, v, label) => { $(id).setAttribute('aria-pressed', v); $(id).setAttribute('aria-label', label); $(id).title = label; };
  let kept = ''; function pause(v) { if (v === b.paused) return; b.paused = v; S.hold(v); pressed('stop', v, v ? '继续' : '暂停'); if (v) { ptr.d = false; kept = $('hint').hidden ? '' : $('hint').textContent; for (const k in show) show[k] = want[k]; update(.0001); draw(); b.hint('已暂停，轻点这里继续'); } else b.hint(kept); }
  const tell = v => { Vo.enable(v); $('tell').setAttribute('aria-pressed', v); $('tell').textContent = 'AI 朗读 ' + (v ? '开' : '关'); $('slow').hidden = !v || !Vo.hasSlow(); Vo.again(b.want()); };
  $('hint').onclick = key; $('stop').onclick = () => pause(!b.paused); $('snd').onclick = () => { const on = S.toggle(); pressed('snd', on, '声音 ' + (on ? '开' : '关')); }; $('tell').onclick = () => { S.wake(); const v = $('tell').getAttribute('aria-pressed') !== 'true'; keepAloud(v); tell(v); }; /* 正常 → 慢一点 → 快一点 → 正常 */ $('slow').onclick = () => { const l = ['', 'slow', ...(Vo.hasFast() ? ['fast'] : [])], v = Vo.setRate(l[(l.indexOf(Vo.state().rate) + 1) % l.length]); $('slow').setAttribute('aria-pressed', !!v); $('slow').textContent = { '': '语速 正常', slow: '语速 慢一点', fast: '语速 快一点' }[v]; Vo.again(b.want()); };
  addEventListener('keydown', e => { if (e.metaKey || e.ctrlKey || !started) return; if (/^(p|P|Escape)$/.test(e.key) && !e.repeat) return pause(!b.paused); if (e.key !== ' ' && e.key !== 'Enter') return; if (e.target.tagName === 'BUTTON') return; e.preventDefault(); if (!e.repeat || (A.repeat && !asking && !onTap && !b.paused)) key(); });
  document.addEventListener('visibilitychange', () => S.hide(document.hidden)); let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { resize(); if (b.paused) { update(.0001); draw(); } }, 120); });

  /* 省电：镜头不动 30 帧，移动时电脑 60 帧，没人碰就更慢 */
  let last = 0, slow = 0; const rate = () => A.moving?.() && !small && res > .5 ? 60 : b.idle > 25 && Vo.unread() ? 12 : 30;
  function loop(t) { requestAnimationFrame(loop); if (!started || document.hidden || b.paused || window.__pause) { last = t; return; } const fps = rate(), raw = (t - last) / 1000; if (raw < 1 / fps - .005) return; last = t; update(Math.min(.09, raw)); draw(); if (raw < .25) { slow = raw > 1.55 / fps ? slow + 1 : Math.max(0, slow - 1); if (slow > 24 && res > .34) { res *= .8; slow = 0; resize(); } } }

  /* ───────── 开始 ───────── */
  await breath(); await link?.gap(); const acts = await build(b), order = Object.keys(acts); b.peek = () => acts[order[(order.indexOf(b.act) + 1) % order.length]]; b.next = () => b.open(order[(order.indexOf(b.act) + 1) % order.length]);
  /* 后面几幕的文件现在就开始取，一幕接一幕；断网了就一直再试，不会卡死 */ const box = { models, cast, parts }, asked = {}, fetchOne = (kind, n) => asked[kind + n] ??= (async () => { for (let k = 0; ; k++) try { box[kind][n] ??= await LOAD[kind](n); return; } catch { await new Promise(r => setTimeout(r, Math.min(8000, 1500 * (k + 1)))); } })(); let line = Promise.resolve(); for (const n of order) if (acts[n].files) { const p = acts[n]; line = p.got = line.then(() => p.files()).then(async f => { await Promise.all(Object.entries(f).flatMap(([k, l]) => l.map(x => fetchOne(k, x)))); }); }
  await font; await Promise.race([document.fonts.load('600 20px "Noto Serif SC"', Object.values(PAGE).flat().join('')), new Promise(r => setTimeout(r, 2500))]).catch(() => { });
  mark('搭好'); await breath(); b.act = order[0]; A = acts[b.act]; b.warming = true; resize(); reset(); /* 从书架来的先备书桌和第一幕，马上能翻开；后面几幕边看边备 */ const flow = order.some(n => acts[n].files), soon = link || flow ? order.slice(0, 2) : order, later = order.filter(n => !soon.includes(n) && acts[n].under); for (const n of soon) { b.act = n; A = acts[n]; A.reset(); update(1 / 30); await warm(R, scene, cam, post, { hidden: true, size: 6, before: async () => link?.gap() }); draw(); await breath(); /* 顺手把每一幕的第一眼拍下来，书里那张画要用 */ if (A.frame) { b.warming = false; shoot(n); b.warming = true; } mark('预演 ' + n); await breath(); } b.warming = false; /* 先画一遍，免得第一次出现时卡一下 */
  window.__calm = () => !ptr.d && !A.moving?.(); let whole = () => Promise.resolve(); window.__film = { whole: () => whole(), b, acts, help: b.help ||= {}, Vo, resize, pause, get paused() { return b.paused; }, get asking() { return asking; }, get want() { return Object.keys(want).filter(k => want[k]); }, get g() { return { kind: b.act }; }, get s() { return { ph: b.ph, pt_: b.pt, res, info: R.info.render }; }, get x() { return A.probe?.() || {}; }, set kind(k) { b.open(k); }, set soft(v) { b.soft = v; }, set hold(v) { ptr.d = v; }, get black() { return b.black; }, tap: next, step(n) { for (let i = 0; i < Math.round(n * 30); i++) update(1 / 30); draw(); } };
  try { sessionStorage.removeItem('retry'); } catch { }
  const spoken = await said; requestAnimationFrame(loop);
  if (link) { b.soft = link.soft; document.title = title; mark('好了'); const listen = await link.ready(); S.wake(); Vo.keep(early); if (spoken) { $('tell').hidden = false; tell(listen); } } else {
  /* 单独打开：不再先问，书在桌上发光，点它就翻开。设备要求少动，就用柔和的 */ b.soft = matchMedia('(prefers-reduced-motion:reduce)').matches; document.title = title; if (spoken) { $('tell').hidden = false; tell(aloud()); } }
  guide.soft = b.soft; window.__ready = true;
  started = true; for (const k in show) show[k] = 0; /* 预演时留下的字先擦掉 */ layout(); Vo.later(false); $('wait').classList.add('off'); $('snd').hidden = $('stop').hidden = false; cv.classList.add('on'); b.open(acts[location.hash.slice(1)] ? location.hash.slice(1) : order[0]); Vo.keep(false); begun(); b.pointOut = () => { if (spoken) pointOut($('tell'), Vo.voiced() ? '想自己读，点这里' : '想听故事，点这里'); };
  if (later.length) { /* 文件到了就搭，搭好再备光影。只在画面不动、孩子在读字的时候做；要是已经在等了（rush），就赶紧做 */
    let all = false; const still = () => !b.paused && !document.hidden && b.ph === 'play' && window.__calm() && (asking || Vo.state().cur), pause = async () => { if (b.rush || all) return breath(); await new Promise(r => setTimeout(r, 90)); while (!still() && !b.rush && !all) await new Promise(r => setTimeout(r, 100)); };
    const job = (async () => { for (const n of later) if (acts[n].bring) { await acts[n].got; await acts[n].bring(pause); } for (const n of later) { if (all) break; await warm(R, scene, cam, null, { hidden: true, size: 2, under: acts[n].under, before: pause }); } })(); whole = async () => { all = true; await job; };
  } return b;
}
