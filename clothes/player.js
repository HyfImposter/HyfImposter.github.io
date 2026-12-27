// 播放器：读一份故事文件，从上往下一行一行地演。写法见 stories/怎么写.md
import * as THREE from 'three';
import { clamp, mix, smooth } from './craft.js';
import { openBook } from './book.js';
import { VERBS } from './kit/verbs.js';
import { bookends, EMBLEM } from './kit/bookends.js';
import { TRIM } from './kit/cover.js';
import { CUES, readCue, ONCE, wanted as needs, checkAct, makeStage } from './kit/direct.js';
import * as S from './sound.js';
import { callCast } from './cast.js';
import { breath } from './shelf-link.js';

/* 布景库：用到哪个才下载哪个 */
const SETS = { 纸剧场: () => import('./kit/theatre.js'), 城门: () => import('./kit/gate.js'), 卧室: () => import('./kit/bedroom.js'), 博物馆: () => import('./kit/museum.js'), 景: () => import('./kit/scene.js') };
/* “景 森林”每个背景是一个布景；别的布景只看第一个词 */ const stageOf = v => { const [n, x] = (v || '').split(/\s+/); return n === '景' ? '景 ' + (x || '') : n; };
const WORDS = ['说', '镜头', '做', '帮', '变', '等', '声', '先', '布景', '字', ...CUES];
const hash = s => { let h = 5381; for (const c of s) h = (h * 33 ^ c.codePointAt(0)) >>> 0; return 'v' + h.toString(36); };

/* ───────── 读懂故事文件 ───────── */
export function parse(text) {
  const book = { title: '', acts: [] }, bad = []; let act = null;
  text.split(/\r?\n/).forEach((raw, n) => {
    const line = raw.trim(); if (!line || line.startsWith('#')) return; const no = `第 ${n + 1} 行`, head = line.match(/^【(.+)】$/); if (head) { act = { name: head[1], set: '', beats: [], first: [], line: n + 1 }; book.acts.push(act); return; }
    const m = line.match(/^(?:如果\s*(没有|没)?\s*([^\s：]+)\s+)?([^：]+)：\s*(.+)$/); if (!m) return bad.push(`${no}看不懂：${line}`); const [, not, flag, kk, v] = m, [k, who, mood] = /^说\s/.test(kk) ? kk.split(/\s+/) : [kk]; /* 说 皇帝 害怕：是谁在说、什么心情，配音用 */
    if (!act) { if (k === '书名') book.title = v; else if (k === '原著') book.from = v; else if (k === '封面') { const [c, e, t] = v.split(/\s+/), hex = /^#[0-9a-fA-F]{6}$/.test(c); book.cover = hex ? { color: c, emblem: e, trim: t } : { emblem: c, trim: e }; if (book.cover.trim && !TRIM[book.cover.trim]) bad.push(`${no}：没有“${book.cover.trim}”这种花边，能用的有 ${Object.keys(TRIM).join('、')}`); if (book.cover.emblem && !EMBLEM[book.cover.emblem]) bad.push(`${no}：封面没有“${book.cover.emblem}”这个图案，能用的有 ${Object.keys(EMBLEM).join('、')}`); } else if (k === '带回') book.gift = v; else if (k === '配音') book.voices = v; else if (k === '简介') book.tip = v; /* 书架上抽出来时显示的一句话 */ else bad.push(`${no}：这一行要写在某一幕【】里面`); return; } if (!WORDS.includes(k)) return bad.push(`${no}：没有“${k}”这个词，能用的有 ${WORDS.join('、')}`);
    if (k === '布景') { act.set = v; return; } const beat = { k, no, flag, not: !!not };
    if (CUES.includes(k)) { const r = readCue(k, v); beat.cue = r.q; beat.sec = r.q.sec; beat.also = r.q.also; bad.push(...r.bad.map(x => `${no}：${x}`)); act.beats.push(beat); return; }
    if (k === '说' || k === '字') { beat.lines = v.split('/').map(s => s.trim()); if (k === '字') { act.words = Object.fromEntries(v.split('，').map(s => { const [a, x] = s.trim().split(/\s+/); return [{ 高: 'up', 偏: 'side', 宽: 'wide' }[a], +x]; })); return; } beat.key = hash(v); beat.who = who; beat.mood = mood; }
    else { const parts = v.split('，').map(s => s.trim()); beat.args = parts[0].split(/\s+/); for (const p of parts.slice(1)) { let q; if ((q = p.match(/^([\d.]+)秒$/))) beat.sec = +q[1]; else if ((q = p.match(/^(\d+)(?:次|格)$/))) beat.n = +q[1]; else if ((q = p.match(/^提示\s*(.+)$/))) beat.hint = q[1]; else if ((q = p.match(/^记住\s*(.+)$/))) beat.keep = q[1]; else if ((q = p.match(/^每次\s*([\d\s]+)$/))) beat.each = q[1].trim().split(/\s+/).map(Number); else if ((q = p.match(/^会歪\s*([\d\s]+)$/))) beat.slip = q[1].trim().split(/\s+/).map(Number); else if (p === '同时') beat.also = true; else if (beat.hint && p === parts.at(-1)) beat.hint += '，' + p; else if (beat.hint && !/^[\d]/.test(p)) beat.hint += '，' + p; else bad.push(`${no}：“${p}”看不懂`); }
      if ((k === '做' || k === '帮') && !VERBS[beat.args[0]]) bad.push(`${no}：没有“${beat.args[0]}”这个动作，能用的有 ${Object.keys(VERBS).join('、')}`); if (k === '等') beat.sec = parseFloat(v); }
    (k === '先' ? act.first : act.beats).push(beat);
  });
  for (const a of book.acts) if (!SETS[a.set?.split(/\s+/)[0]]) bad.push(`【${a.name}】：没有“${a.set || '空'}”这个布景，能用的有 ${Object.keys(SETS).join('、')}`); if (!book.acts.length) bad.push('还没有写任何一幕');
  return { book, bad };
}

/* ───────── 演 ───────── */
export async function openStory(url, { draft = false, sure = false } = {}) { /* sure：打包时已经核对过文件都在，不用再一个个问 */
  const fail = list => { document.getElementById('msg').textContent = '故事文件有几处要改：' + list.length > 6 ? list.slice(0, 5).concat('还有 ' + (list.length - 6) + ' 处', list.at(-1)).join('；') : list.join('；'); }; let text; try { const r = await fetch(url + '.txt'); if (!r.ok) throw 0; text = await r.text(); } catch { return fail(['没有找到这本书']); }
  const { book, bad } = parse(text); if (bad.length) return fail(bad); /* 这本书自己的字 */ const need = needs(book);
  /* 边看边下：先取书桌和第一幕，后面几幕排队取，读字的时候搭好 */ const flow = !draft && !location.hash && book.acts.length > 2, start = flow ? book.acts.slice(0, 1) : book.acts, now = needs({ acts: start }); if (sure) callCast(Object.keys(now.people)); const font = (async () => { try { const id = url.split('/').at(-1), cs = [...new Set(text)].filter(c => c.codePointAt(0) > 0x2000), f = new FontFace('Noto Serif SC', `url(vendor/serif/${id}.woff2) format("woff2")`, { weight: '600', unicodeRange: cs.map(c => 'U+' + c.codePointAt(0).toString(16)).join(',') }); document.fonts.add(await f.load()); } catch { } })(); const kits = {}; const noScene = []; const grab = async a => { const n = stageOf(a.set); if (kits[n]) return; const k = await SETS[n.split(' ')[0]](); if (!k.load) { kits[n] = k; return; } try { const d = await k.load(n.slice(2)); kits[n] = { models: [], build: b => k.build(b, d) }; } catch { noScene.push(`【${a.name}】：背景里没有“${n.slice(2)}”，先在创意工坊里做一个`); if (draft) kits[n] = await SETS.博物馆(); } }; await Promise.all(Object.values(Object.fromEntries(start.map(a => [stageOf(a.set), a]))).map(grab)); if (noScene.length && !draft) return fail(noScene);
  /* 故事里请的人、摆的东西，先看有没有这个文件 */ const gone = [], sub = {}; const there = async url => { try { return (await fetch(url, { method: 'HEAD' })).status !== 404; } catch { return true; } }, file = (n, prop) => prop ? `parts/库/${encodeURIComponent(n)}.json` : `cast/${encodeURIComponent(n)}.json`; const have = async (n, lines, url, say) => { if (await there(url)) return; gone.push(`${lines[0]}：${say(n)}`); if (!draft) return; /* 替身：人用现成的顶，东西先找名字里带的（空织布机 → 织布机），没有就用纸箱 */ if (url.startsWith('cast/')) sub[n] = ''; else { sub[n] = null; for (let i = 1; i < n.length - 1; i++) if (await there(file(n.slice(i), true))) { sub[n] = n.slice(i); break; } } }; if (!sure) await Promise.all([...Object.entries(need.people).map(([n, l]) => have(n, l, `cast/${encodeURIComponent(n)}.json`, n => `演员表里没有“${n}”，先在布偶工坊里捏一个，存成这个名字`)), ...Object.entries(need.props).map(([n, l]) => have(n, l, `parts/库/${encodeURIComponent(n)}.json`, n => `零件库里没有“${n}”，先把它的 .glb 放进零件库`))]); { const spare = ['老国王', '王子', '老王后', '公主'], free = [...spare.filter(n => !need.people[n]), ...spare]; let i = 0; for (const n of Object.keys(need.people)) if (sub[n] === '') sub[n] = free[i++ % free.length]; } if (gone.length && !draft) return fail([...gone, '想先用替身看看，在网址最后加 &draft=1']);
  const PAGE = {}; for (const a of book.acts) for (const t of a.beats) if (t.lines) PAGE[t.key] = t.lines;
  return openBook({ font, sub, title: book.title, PAGE, models: [...new Set(Object.values(kits).flatMap(k => k.models || []))], cast: [...new Set([...Object.values(kits).flatMap(k => k.cast || []), ...Object.keys(now.people)])], parts: [...new Set([...Object.values(kits).flatMap(k => k.parts || []), ...Object.keys(now.props), ...(book.gift ? [book.gift] : [])])], voice: url + '-voice/voice.json', build: async b => {
    const sets = {}, raise = a => { const n = stageOf(a.set); if (sets[n]) return; sets[n] = kits[n].build(b); sets[n].G.visible = false; sets[n].G.userData.set = true; b.scene.add(sets[n].G); }; for (const a of start) { raise(a); await breath(); } b.help = {}; b.first = start;
    /* 事先核对：布景里有没有这个镜头、这样东西 */ const check = l => { const miss = []; for (const a of l) { const s = sets[stageOf(a.set)]; for (const t of [...a.first, ...a.beats]) { const o = t.k === '先' ? t.args?.[0] : null; /* 变、做、帮 由调度核对，因为也能用在台上的人身上 */ if (o && !find(s, o)) miss.push(`${t.no}：这个布景没有“${o}”，有 ${Object.entries(s.things).map(([k, v]) => k + '（' + Object.keys(v).filter(x => /[\u4e00-\u9fff]/.test(x)).join('、') + '）').join('、')}`); } miss.push(...checkAct(a, s)); } if (miss.length) { fail(miss); throw new Error(miss.join('\n')); } }; check(start);
    const stage = makeStage(b, book); await breath(); b.stage = stage; b.last = book.acts.at(-1); const ends = bookends(b, book); b.scene.add(ends.G); b.desk = ends.G; stage.root.userData.set = true; return Object.fromEntries([['翻开书', ends.open], ...book.acts.map(a => { const p = play(b, a, sets, stage); if (start.includes(a)) return [a.name, p]; p.ready = false;
      /* 这一幕要的文件 */ p.files = async () => { while (!kits[stageOf(a.set)]) { await grab(a); if (!kits[stageOf(a.set)]) await new Promise(r => setTimeout(r, 2500)); } const k = kits[stageOf(a.set)], n = needs({ acts: [a] }); return { models: k.models || [], cast: [...(k.cast || []), ...Object.keys(n.people)], parts: [...(k.parts || []), ...Object.keys(n.props)] }; };
      /* 文件到了，趁空搭起来 */ p.bring = async pause => { await pause(); raise(a); await pause(); check([a]); for (const _ of stage.gather([a])) await pause(); p.arm(); p.ready = true; }; return [a.name, p]; }), ['合上书', ends.close]]);
  } });
}
const find = (s, path) => { const [o, c] = path.split('.'); return s.things[o] && (!c || typeof s.things[o][c] === 'function') ? [s.things[o], c] : null; };

function play(b, act, sets, stage) {
  let set = sets[stageOf(act.set)]; const name = stageOf(act.set), mood = act.set.split(/\s+/).slice(1), { Vo } = b, beats = act.beats; let i = -1, t = 0, cur = null, verb = null, cam = null, tweens = [], fade = 0, out = 0, shot = null, vals = {}, quiet = 0, wait = null, hold = 0, later = null; const used = new Set([...act.first, ...act.beats].flatMap(q => ({ 变: [q.args?.[0]], 先: [q.args?.[0]], 做: [q.args?.[1]], 帮: [q.args?.[1]] }[q.k] || [])).map(s => s.split('.')[0])), made = {}, shots = n => made[n] || set.shots[n]; /* 手指有多久没动：按着不动也算没动 */
  const wanted = q => !q.flag || !!b.help[q.flag] !== q.not, at = path => { const f = find(set, path); if (f) return f; const [o, c] = path.split('.'), t = stage.thing(o); return t?.[c] ? [t, c] : [{ [c]() { } }, c]; /* 人已经走了就当没这回事 */ }, put = (path, v) => { vals[path] = v; const [o, c] = at(path); o[c](v); }, /* 点头这类做完会复原，再做一次要从头来 */ val = p => { const v = vals[p] ?? 0; return v >= 1 && !find(set, p) && ONCE.includes(p.split('.')[1]) ? 0 : v; };
  const aimAt = (n, sec) => { if (b.soft && cam && sec > .05) { cam = { from: null, to: n, t: 0, sec: 1.6, cut: true, old: shot }; } else { cam = { from: shot ? { ...pose() } : null, to: n, t: 0, sec: sec ?? 4 }; if (cam.from && cam.sec > .05) cam.up = stage.over(cam.from.p, shots(n)().p); } };
  const mixPose = (a, c, k) => { const da = a.l.clone().sub(a.p), dc = c.l.clone().sub(c.p), L = mix(da.length(), dc.length(), k), p = a.p.clone().lerp(c.p, k); return { p, l: p.clone().add(da.normalize().lerp(dc.normalize(), k).normalize().multiplyScalar(L)), fov: mix(a.fov, c.fov, k), ap: mix(a.ap ?? 1.8, c.ap ?? 1.8, k), at: (a.at || a.l).clone().lerp(c.at || c.l, k), expo: mix(a.expo ?? 1.3, c.expo ?? 1.3, k) }; };
  function pose() { if (!cam) return shot ? shots(shot)() : Object.values(set.shots)[0](); const to = shots(cam.to)(); if (cam.cut) return cam.t < cam.sec / 2 && cam.old ? shots(cam.old)() : to; if (!cam.from) return to; const k = smooth(0, cam.sec, cam.t), q = mixPose(cam.from, to, k); if (cam.up && k > 0 && k < 1) { const y = cam.up * Math.sin(k * Math.PI); q.p.y += y; q.l.y += y * .6; } return q; }
  /* 调度要知道镜头现在和马上要看哪里，好让人从画面外进来 */ const seen = () => { const to = cam ? shots(cam.to)() : shot ? shots(shot)() : Object.values(set.shots)[0](); return cam && cam.t < cam.sec ? [pose(), to] : [to]; };
  const moving = () => cam && cam.t < cam.sec;
  /* 翻页的时候先把台子摆好，等书页翻过去再开口 */ const instant = q => q.k === '看' || ((q.k === '镜头' || q.k === '请') && q.sec === 0) || (q.k === '摆' && !q.cue.from) || ['围', '拿', '戴'].includes(q.k) || (q.k === '跟') || (q.k === '变' && q.sec <= .1);
  function start(q) { cur = q; t = 0; verb = null; if (hold > 0 && !instant(q)) { later = q; return; } if (!wanted(q)) return next();
    if (q.k === '说') { b.say(q.key); }
    else if (CUES.includes(q.k)) { const busy = stage.run(q.cue, q.k); if (q.also || !busy()) next(); else wait = busy; }
    else if (q.k === '镜头') { let n = q.args[0]; if (!set.shots[n]) { const c = stage.shot(n); n += '@' + i; made[n] = c || Object.values(set.shots)[0]; } else stage.wide(); aimAt(n, q.sec); shot = n; if (q.also) next(); }
    else if (q.k === '变') { const to = q.args[1] === undefined ? 1 : +q.args[1]; tweens = tweens.filter(w => w.path !== q.args[0]); tweens.push({ path: q.args[0], from: val(q.args[0]), to, t: 0, sec: b.soft ? Math.min(q.sec ?? 1.2, 1.2) : q.sec ?? 1.2 }); if (q.also) next(); }
    else if (q.k === '声') { S.cue(q.args[0]); next(); }
    else if (q.k === '做' || q.k === '帮') { const [thing, ch] = at(q.args[1]); verb = VERBS[q.args[0]]({ b, q, thing, ch, path: q.args[1], set, place: q.args[2] && set.places[q.args[2]], get: () => val(q.args[1]), put: v => put(q.args[1], v) }); verb.help = q.k === '帮'; b.idle = quiet = 0; /* 轮到孩子动手才开始数“多久没人碰” */ } }
  function next() { i++; if (i < beats.length) start(beats[i]); else { cur = null; verb = null; b.hint(''); out = .001; } }
  const finish = done => { if (verb.help && done) { b.help[cur.keep || cur.args[1]] = true; } verb.end?.(); b.hint(''); if (b.want()) b.say(''); verb = null; next(); };
  return {
    keys: beats.filter(q => q.key).map(q => q.key), repeat: true, probe: () => ({ i, t, shot, n: verb?.count?.() ?? 0, fade, ...(set.probe?.() || {}) }),
    arm() { set = sets[name]; set.aim?.(); }, aim() { set?.aim?.(); if (b.act === act.name && b.ph === 'play') stage.again(); for (const q of beats) if (q.key) b.place(q.key, () => ({ ...(b.tall ? { up: .37 } : { up: .36 }), ...(b.tall ? {} : set?.words || {}), ...(b.tall ? {} : act.words || {}) })); },
    place: name, /* 借这一幕的台子和灯做点事，做完还原，画面上看不出来 */ under(f) { const l = [b.desk, stage.root, ...Object.values(sets).map(s => s.G)], was = l.map(o => o.visible); l.forEach(o => { o.visible = o === stage.root || o === set.G; }); const r = f(); l.forEach((o, i) => { o.visible = was[i]; }); return r; },
    frame: true, reset() { const how = b.arrive; b.arrive = null; hold = how === 'turn' ? 1.5 : how === 'in' ? .7 : how === 'look' ? 99 : 0; later = null; b.desk.visible = false; stage.root.visible = true; for (const s of Object.values(sets)) s.G.visible = s === set; vals = {}; tweens = []; cam = verb = shot = null; out = 0; fade = how ? 0 : 1; wait = null; set.reset(mood, b.help, used); stage.clear(set, seen); for (const q of act.first) if (wanted(q)) put(q.args[0], q.args[1] === undefined ? 1 : +q.args[1]); b.go('play'); b.warmWords = set.warm ?? 1; b.shade = set.shade || 0; i = -1; next(); },
    waiting: () => cur?.k === '说' && t > .9, moving: () => moving() || !!verb?.busy?.() || !!set.moving?.(),
    down(e) { quiet = 0; verb?.down?.(e); }, move(dx, dy, v) { if (Math.abs(dx) + Math.abs(dy) > 3) quiet = 0; verb?.move?.(dx, dy, v); }, up(tap) { quiet = 0; if (b.ph === 'after') { if (tap && b.pt > 1.2) b.next(); return; } verb?.up?.(tap); }, key() { b.ph === 'after' ? b.next() : verb?.key?.(); },
    update(dt, step) {
      if (hold > 0 && (hold -= dt) <= 0 && later) { const q = later; later = null; start(q); } if (b.post.fx.page > 0) b.post.fx.page = Math.max(0, b.post.fx.page - dt / .9); t += dt; fade = Math.max(0, fade - dt / 1.7); /* 后面那一幕还没到：停在这里等，不演缺人的戏 */ if (out && b.peek().ready === false) { out = .001; b.rush = true; if (t > .8) b.hint('后面的正在赶来……'); } else if (out && b.rush) { b.rush = false; b.hint(''); } if (out) out += dt; if (cam) cam.t += dt; b.black = Math.max(smooth(0, 1, fade), out && b.soft ? smooth(0, 1.1, out) : 0, cam?.cut && cam.t < cam.sec ? clamp(1.35 - Math.abs(cam.t - cam.sec / 2) / .55) : 0);
      for (const w of tweens) { w.t += dt; if (step || w.t >= w.sec) put(w.path, mix(w.from, w.to, smooth(0, w.sec, w.t))); } const running = tweens.some(w => w.t < w.sec); tweens = tweens.filter(w => w.t < w.sec);
      set.update(dt, step, b.help); stage.update(dt, step); if (out && !b.soft && out > .5) { const last = act === b.last; b.arrive = last ? 'close' : 'turn'; if (!last) { b.photo(b.pic); b.post.fx.pic = b.pic.texture; b.post.fx.turn = .001; S.leaf(1); } return b.next(); } if (out > 1.5) return b.next(); if (b.ph === 'after') { if (b.pt > 1.4) b.hint('从头再看'); return; }
      if (later) { } else if (cur?.k === '说') { if (t > 1.1 && (Vo.voiced() ? Vo.done(.55) : Vo.done(0))) next(); } else if (cur?.k === '镜头') { if (!moving()) next(); } else if (cur?.k === '变') { if (!running) next(); } else if (wait) { if (!wait()) { wait = null; next(); } } else if (cur?.k === '等') { if (t > cur.sec) next(); }
      else if (verb) { quiet += dt; b.idle = Math.max(b.idle, quiet); verb.update(dt, step); if (!b.idle) quiet = 0; if (verb.help && t > 11 && (!b.ptr.d || quiet > 4)) finish(false); else if (verb.done()) finish(true); else b.hint(verb.hint()); }
    },
    pose, light: (dt, step) => set.light(dt, step), look() { const q = pose(); return { at: q.at || q.l, aperture: q.ap ?? 1.8, expo: q.expo ?? 1.3, warm: set.warmth ?? .45, iris: 2.3 }; },
    /* 自动试玩：替孩子做一下当前这个动作 */ act() { verb?.play?.(); }, get verb() { return verb; },
  };
}
