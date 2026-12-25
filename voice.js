// 朗读：每段字幕一个录音文件；画面等它读完再往下走。没有 voice/voice.json 时，书和以前一样
import { context, isOn, duck } from './sound.js';
let man = null, on = false, cur = null, next = null, src = null, vol = null, loading = false, left = 0, endAt = 0, wait = 0, quiet = 9, run = 0; export const test = { sim: false }; /* 自动测试时用画面的时间代替声音的时间 */
const buf = new Map(), said = new Set();
export async function open() { try { const r = await fetch('voice/voice.json'); if (r.ok) man = await r.json(); } catch { } return !!man; }
export const active = () => !!man && on && isOn();
export const enable = v => { on = v; if (!v) stop(); return on; };
const fetchClip = async k => { for (let n = 0; ; n++) try { const r = await fetch(man.clips[k].src); if (!r.ok) throw 0; return await context().decodeAudioData(await r.arrayBuffer()); } catch { if (n > 2) { buf.delete(k); return null; } await new Promise(s => setTimeout(s, 300 * (n + 1))); } };
const get = k => { if (!buf.has(k)) buf.set(k, fetchClip(k)); return buf.get(k); };
/* 换幕：先把这一幕的录音备好，上一幕的放掉 */
export function act(keys) { stop(); said.clear(); if (!man || !on || !context()) return; for (const k of [...buf.keys()]) if (!keys.includes(k)) buf.delete(k); (async () => { for (const k of keys) if (man.clips[k]) await get(k); })(); }
export function speak(k) { if (!active() || !context() || !man.clips[k] || said.has(k)) return; said.add(k); if (cur) next = k; else start(k); }
async function start(k) {
  const id = ++run, lead = .6; cur = k; loading = true; wait = 0; left = man.clips[k].dur + lead; if (test.sim) { loading = false; return; } const b = await get(k); if (id !== run) return; loading = false; if (!b) return end();
  const ac = context(), t = ac.currentTime; src = ac.createBufferSource(); vol = ac.createGain(); vol.gain.value = 1; src.buffer = b; src.connect(vol).connect(ac.destination); src.start(t + lead); left = b.duration + lead; endAt = t + left; duck(.42, .35);
}
function end() { run++; src = vol = cur = null; loading = false; left = 0; quiet = 0; if (next) { const k = next; next = null; start(k); } else duck(1, .9); }
export function stop() { if (!cur) return; next = null; if (vol) { const t = context().currentTime; vol.gain.setTargetAtTime(0, t, .04); try { src.stop(t + .25); } catch { } } end(); quiet = 9; }
export function tick(dt) { if (!cur) { quiet += dt; return; } if (!active()) return stop(); if (loading) { wait += dt; if (wait > 5) end(); return; } left = test.sim ? left - dt : context().state === 'running' ? endAt - context().currentTime : left; if (left <= 0) end(); }
/* 还在读（或刚读完半秒内） / 已经读完并安静了 gap 秒 / 还要读多久 */
export const busy = () => active() && (!!cur || quiet < .5);
export const done = gap => !active() || (!cur && quiet > gap);
export const rest = () => cur ? left + (next ? man.clips[next].dur + .6 : 0) + .5 : Math.max(.1, .5 - quiet);
export const state = () => ({ cur, next, left: +left.toFixed(1), loading, quiet: +quiet.toFixed(1), active: active() });
