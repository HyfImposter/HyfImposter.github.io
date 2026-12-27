// 读字幕的节奏。听故事：每段一个录音，画面等它读完；自己读：字一直留着，画面等孩子轻点。两种都用 busy / done 来问“读完了没有”
import { context, isOn, duck, wake, output } from './sound.js';
let man = null, on = false, cur = null, next = null, src = null, vol = null, loading = false, left = 0, endAt = 0, wait = 0, quiet = 9, run = 0, lost = false, still = 0, clock = -1; export const test = { sim: false }; /* 自动测试时用画面的时间代替声音的时间 */
const buf = new Map(), raw = new Map(), said = new Set(); let manual = false, short = false, age = 0, rate = '', words = {}; const SKIP = new Set(['s0', 'dend']); /* 书名不用等 */
export const setWords = w => { words = w; };
const clip = k => (rate && man[rate]?.[k]) || man.clips[k];
export async function open(url = 'voice/voice.json') { try { const r = await fetch(url); if (r.ok) man = await r.json(); } catch { } return !!man; }
export const voiced = () => !!man && on && isOn() && !!context();
/* 换快慢：从下一段开始 */
export const setRate = v => { rate = man?.[v] ? v : ''; buf.clear(); if (man && on && context()) stock([]); return rate; }; /* '' 正常，slow 慢，fast 快 */
export const setSlow = v => !!setRate(v ? 'slow' : '');
export const hasSlow = () => !!man?.slow, hasFast = () => !!man?.fast;
export const enable = v => { on = v; if (!v) stop(); else if (man && context()) stock([]); return on; };
/* 整本书的录音一翻开就全部下载好（一本两三兆），中途断网或者服务停了也能听到结尾 */
const load = src => { if (!raw.has(src)) raw.set(src, (async () => { for (let n = 0; ; n++) try { const r = await fetch(src); if (!r.ok) throw 0; return await r.arrayBuffer(); } catch { if (n > 2) { raw.delete(src); return null; } await new Promise(s => setTimeout(s, 300 * (n + 1))); } })()); return raw.get(src); };
/* 书还没翻开时先别下录音，把路让给开头要用的东西 */ let waiting = false; export const later = v => { waiting = v; };
let stocking = null; async function stock(first) { const tag = rate; if (waiting || stocking === tag) return; stocking = tag; const l = [...new Set([...first, ...Object.keys(man.clips)])].filter(k => man.clips[k]).map(k => clip(k).src); let bad = 0; await Promise.all([0, 1, 2, 3].map(async () => { while (l.length && rate === tag && bad < 4) if (!await load(l.shift())) bad++; })); if (stocking === tag && bad) stocking = null; /* 没下全，换幕时再试 */ }
/* 开头那句先取来，一选好马上就能读 */
export const prime = k => { if (man?.clips[k]) load(clip(k).src); };
export const stocked = () => man ? Object.keys(man.clips).filter(k => raw.has(clip(k).src)).length + '/' + Object.keys(man.clips).length : '';
/* 换了语速又下载不到，就先用正常语速的那份 */
const fetchClip = async k => { try { const d = await load(clip(k).src) || await load(man.clips[k].src); if (d) return await context().decodeAudioData(d.slice(0)); } catch { } buf.delete(k); return null; };
const get = k => { if (!buf.has(k)) buf.set(k, fetchClip(k)); return buf.get(k); };
/* 换幕：先把这一幕的录音备好，上一幕的放掉 */
export function act(keys) { stop(); if (!guard) said.clear(); if (!man || !on || !context()) return; for (const k of [...buf.keys()]) if (!keys.includes(k)) buf.delete(k); stock(keys); (async () => { for (const k of keys) if (man.clips[k]) await get(k); })(); }
export function speak(k) { if (said.has(k)) return; if (voiced() && man.clips[k]) { said.add(k); if (manual) end(); if (cur) next = k; else start(k); } else if (!voiced() && words[k] && !SKIP.has(k)) { said.add(k); if (cur && !manual) stop(); run++; next = null; read(k); } }
/* 字留在画面上，等孩子自己读 */
function read(k) { cur = k; manual = true; loading = false; age = 0; short = words[k] <= 12; left = words[k] / 1.5 + 2; }
/* 声音没拿到，或者放不出来：不跳过，改成自己读这一段 */
function mute(k) { if (src) try { src.stop(); } catch { } if (!words[k] || SKIP.has(k)) return end(); run++; src = vol = null; lost = true; duck(1, .9); read(k); }
export const silent = () => lost;
/* 中途切换听 / 读：眼前这段重新开始等 */
export function again(k) { stop(); if (k) { said.delete(k); speak(k); } }
/* 孩子点了“读完了” */
export const finish = () => { if (manual) end(); };
/* 有没有字在等孩子读（很短的句子不用点，给足时间就自己过） */
export const unread = () => manual && !short;
async function start(k) {
  const id = ++run, lead = .6; cur = k; loading = true; wait = 0; left = clip(k).dur + lead; if (test.sim) { loading = false; return; } const b = await get(k); if (id !== run) return; loading = false; if (!b) return mute(k); still = 0; clock = -1;
  const ac = context(), t = ac.currentTime; src = ac.createBufferSource(); vol = ac.createGain(); vol.gain.value = 1; src.buffer = b; src.connect(vol).connect(output()); src.start(t + lead); left = b.duration + lead; endAt = t + left; duck(.42, .35);
}
function end() { manual = lost = false; run++; src = vol = cur = null; loading = false; left = 0; quiet = 0; if (next) { const k = next; next = null; start(k); } else duck(1, .9); }
let guard = false; export const keep = v => { guard = v; }; /* 书名已经在念了，换场景时别打断 */
export function stop() { if (!cur || guard) return; next = null; if (vol) { const t = context().currentTime; vol.gain.setTargetAtTime(0, t, .04); try { src.stop(t + .25); } catch { } } end(); quiet = 9; }
export function tick(dt) { if (!cur) { quiet += dt; return; } if (manual) { if (voiced() && !lost) return stop(); age += dt; left -= dt; if (short && left <= 0) end(); return; } if (!voiced()) return stop(); if (loading) { wait += dt; if (wait > 5) mute(cur); return; }
  /* 耳机断开、系统抢走声音时，时钟会停住：先试着叫醒，还不行就改成自己读 */ if (!test.sim) { const t = context().currentTime; if (t === clock) { const w = still; still += dt; if (Math.floor(still) > Math.floor(w)) wake(); if (still > 6) return mute(cur); } else { clock = t; still = 0; } }
  left = test.sim ? left - dt : context().state === 'running' ? endAt - context().currentTime : left; if (left <= 0) end(); }
/* 还在读（或刚读完半秒内） / 已经读完并安静了 gap 秒 / 还要读多久 */
export const busy = () => !!cur || (voiced() && quiet < .5);
export const done = gap => !cur && (!voiced() || quiet > gap);
export const rest = () => manual ? .35 : cur ? left + (next ? clip(next).dur + .6 : 0) + .5 : Math.max(.1, .5 - quiet);
export const state = () => ({ cur, next, left: +left.toFixed(1), loading, quiet: +quiet.toFixed(1), voiced: voiced(), manual, age: +age.toFixed(1), slow: rate === 'slow', rate });
