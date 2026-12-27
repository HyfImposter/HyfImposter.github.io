// 全部实时合成：风、划擦、点燃、屋里的暖音和钟摆
import { shelf } from './shelf-link.js';
let ac = null, M, D, on = true; const n = {}, forever = [];
/* 从书架来的书用书架那条声音通道：那边已经被读者点开过，这边不用再等一次点击 */
export const output = () => shelf?.out || ac.destination; if (shelf) window.__quit = () => forever.forEach(s => { try { s.stop(); } catch { } });
const to = (p, v, s) => { if (ac && p) { p.cancelScheduledValues(ac.currentTime); p.setTargetAtTime(v, ac.currentTime, s); } };
let held = false; /* 读者按了暂停：声音也停住 */
export const hold = v => { held = v; if (ac) v ? ac.suspend() : ac.resume(); };
/* 书架闲着的时候先把声音通道搭好（还不出声），点下去那一刻就不用再搭 */
export const prepare = () => { if (!ac) wake(); };
export function wake() {
  if (ac) { if (ac.state !== 'running' && !held) ac.resume().catch(() => { }); return; }
  try { ac = shelf?.audio || new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
  M = ac.createGain(); M.gain.value = on ? .9 : 0; D = ac.createGain(); M.connect(D).connect(output());
  const b = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const noise = (type, f, q) => { const s = ac.createBufferSource(), k = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; s.loop = true; k.type = type; k.frequency.value = f; k.Q.value = q; g.gain.value = 0; s.connect(k).connect(g).connect(M); s.start(); forever.push(s); return g.gain; };
  n.wind = noise('bandpass', 420, 1.1); n.wind2 = noise('bandpass', 760, 3); n.scr = noise('bandpass', 3400, .7); n.fire = noise('lowpass', 240, .4);
  const pad = ac.createGain(), lp = ac.createBiquadFilter(); pad.gain.value = 0; lp.type = 'lowpass'; lp.frequency.value = 700; lp.connect(pad).connect(M); n.pad = pad.gain; n.lp = lp.frequency;
  for (const [i, f] of [110, 164.8, 220, 277.2, 329.6].entries()) for (const dt of [-5, 5]) { const o = ac.createOscillator(), g = ac.createGain(); o.type = 'triangle'; o.frequency.value = f; o.detune.value = dt + i; g.gain.value = .5 / (i + 1.5); o.connect(g).connect(lp); o.start(); forever.push(o); }
  to(n.wind, .1, 1.5);
}
export const toggle = () => { on = !on; wake(); to(M?.gain, on ? .9 : 0, .05); return on; };
/* 朗读的时候，把环境声压低 */
export const context = () => ac, isOn = () => on, duck = (v, s) => to(D?.gain, v, s);
export const scratch = v => to(n.scr, v, .015);
export function burst(dur, vol, f0, f1) { if (!ac) return; const t = ac.currentTime, b = ac.createBuffer(1, ac.sampleRate * dur, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 2; const s = ac.createBufferSource(), k = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; k.type = 'bandpass'; k.Q.value = .6; k.frequency.setValueAtTime(f0, t); k.frequency.exponentialRampToValueAtTime(f1, t + dur); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(.012, dur * .2)); s.connect(k).connect(g).connect(M); s.start(); }
export const lit = () => { burst(.75, .85, 5200, 500); to(n.fire, .1, .3); to(n.wind, .05, .8); };
let was = -1;
export const inside = k => { if (Math.abs(k - was) < .02 && k !== 1 && k !== 0 || k === was) return; was = k; to(n.pad, .085 * k, .5); to(n.lp, 380 + 1000 * k, .5); to(n.wind, .06 * (1 - k), .4); };
export const out = () => { was = -1; to(n.pad, 0, .05); to(n.fire, 0, .03); to(n.wind, .015, .03); };
export const cold = () => to(n.wind, .1, 1.6);
export const hide = h => { if (ac) h || held ? ac.suspend() : ac.resume(); };
/* 烤鹅的声音 */
/* 布脚掌踩在木地板上：低而软，没有"咔"的那一下 */
let foot = 0;
export function pat() { if (!ac) return; const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain(), f = (foot ^= 1) ? 118 : 104; o.frequency.setValueAtTime(f * 1.5, t); o.frequency.exponentialRampToValueAtTime(f * .7, t + .09); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.075, t + .014); g.gain.exponentialRampToValueAtTime(.0002, t + .15); o.connect(g).connect(M); o.start(t); o.stop(t + .17); }
export const thud = v => { burst(.22, .9 * v, 300, 70); };
/* 扑翅膀：一口气起伏的布料声，不是五个分开的响声 */
export function flap() { if (!ac) return; const t = ac.currentTime, b = ac.createBuffer(1, ac.sampleRate * .6, ac.sampleRate), d = b.getChannelData(0); let lp = 0; for (let i = 0; i < d.length; i++) { const k = i / d.length; lp += ((Math.random() * 2 - 1) - lp) * .09; d[i] = lp * Math.sin(k * Math.PI) * (.45 + .55 * Math.sin(k * Math.PI * 9) ** 2); } const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; g.gain.value = .55; s.connect(g).connect(M); s.start(t); }
export function clink() { if (!ac) return; const t = ac.currentTime; for (const [f, d] of [[2310, 0], [3480, .03], [2790, .13], [4120, .16], [2310, .24]]) { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f; g.gain.setValueAtTime(0, t + d); g.gain.linearRampToValueAtTime(.045, t + d + .004); g.gain.exponentialRampToValueAtTime(.0001, t + d + .5); o.connect(g).connect(M); o.start(t + d); o.stop(t + d + .55); } }
export function honk(p) { if (!ac) return; const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain(), a = ac.createBiquadFilter(), b = ac.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.setValueAtTime(250 * p, t); o.frequency.linearRampToValueAtTime(345 * p, t + .05); o.frequency.linearRampToValueAtTime(270 * p, t + .24); a.type = 'bandpass'; a.frequency.value = 980; a.Q.value = 3; b.type = 'lowpass'; b.frequency.value = 2300; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.3, t + .025); g.gain.exponentialRampToValueAtTime(.001, t + .27); o.connect(a).connect(b).connect(g).connect(M); o.start(t); o.stop(t + .3); }
/* 圣诞树：抽枝的沙沙声、点烛的轻响、升空、流星 */
const swell = (dur, vol, f0, f1, q, shape) => { if (!ac) return; const t = ac.currentTime, b = ac.createBuffer(1, Math.ceil(ac.sampleRate * dur), ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * shape(i / d.length); const s = ac.createBufferSource(), k = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; k.type = 'bandpass'; k.Q.value = q; k.frequency.setValueAtTime(f0, t); k.frequency.linearRampToValueAtTime(f1, t + dur); g.gain.value = vol; s.connect(k).connect(g).connect(M); s.start(t); };
const note = (f, vol, at, len, type = 'sine') => { if (!ac) return; const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(.6, .012 + len * .08)); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g).connect(M); o.start(t); o.stop(t + len + .05); return o; };
export const grow = () => { swell(6.4, .16, 900, 2300, .8, k => Math.sin(k * Math.PI) ** .7 * (.45 + .55 * Math.sin(k * 60) ** 2)); [220, 277.2, 329.6, 440, 554.4].forEach((f, i) => note(f, .028, .6 + i * 1.1, 3.4, 'triangle')); };
const SC = [440, 493.9, 554.4, 659.3, 740, 880, 987.8, 1108.7, 1318.5]; export const chime = h => note(SC[Math.min(8, Math.floor(h * 7 + Math.random() * 2.2))], .018, 0, 1.1);
export const rise = () => { to(n.wind, .012, .5); [440, 554.4, 659.3, 880, 1108.7, 1318.5].forEach((f, i) => note(f, .02, .8 + i * .95, 6.5)); swell(7, .03, 1800, 4200, .6, k => Math.sin(k * Math.PI) ** 2); };
export const comet = () => { const o = note(1318.5, .035, 0, 2.6); if (o) o.frequency.exponentialRampToValueAtTime(440, ac.currentTime + 2.2); swell(2.2, .05, 3800, 900, 1.2, k => Math.sin(k * Math.PI) ** 1.5); };
/* 奶奶：一段很轻的哼唱、连续划火柴、光亮起来、飞走 */
const song = (at, vol) => [[329.6, 0], [440, .7], [554.4, 1.4], [493.9, 2.5], [440, 3.2], [370, 3.9], [329.6, 5.0], [440, 6.2], [493.9, 6.9], [554.4, 7.6], [659.3, 8.7], [554.4, 9.8], [493.9, 10.5], [440, 11.6]].forEach(([f, t]) => { note(f, vol, at + t, 1.9, 'triangle'); note(f / 2, vol * .5, at + t, 2.2); });
export const lullaby = () => song(2.6, .034);
export const strike = i => { swell(.6, .3, 2300, 420, .7, k => Math.min(1, k * 14) * (1 - k) ** 2); note(220 * Math.pow(2, [0, 2, 4, 7, 9, 12, 14][i - 1] / 12), .04, .05, 2.2, 'triangle'); to(n.wind, .04, .2); };
export const dazzle = () => { [220, 329.6, 440, 554.4, 659.3, 880].forEach((f, i) => note(f, .034, i * .16, 6, 'triangle')); swell(3.2, .05, 1400, 5200, .5, k => Math.sin(k * Math.PI) ** 1.4); };
export const fly = () => { song(1, .03); [220, 277.2, 329.6, 440, 554.4, 659.3, 880, 1108.7].forEach((f, i) => note(f, .017, .5 + i * 1.5, 8)); swell(13, .025, 900, 3600, .5, k => Math.sin(k * Math.PI) ** 1.5); to(n.pad, 0, 5); };
/* 新年清晨：几乎没有声音；远处的钟；雪地上的脚步；最后几个音 */
export const morning = () => { to(n.pad, 0, .1); to(n.fire, 0, .1); to(n.wind, .012, 2); };
const bell = (f, at, v) => [[.5, .6, 6], [1, 1, 4.6], [1.19, .4, 3.4], [1.5, .25, 2.6], [2, .3, 2]].forEach(([m, a, d]) => note(f * m, v * a, at, d));
export const bells = () => { for (let i = 0; i < 4; i++) bell(i % 2 ? 196 : 233, 1.5 + i * 2.3, .03); };
export const steps = () => { for (let i = 0; i < 9; i++) setTimeout(() => swell(.32, .06, 700, 420, .7, k => Math.sin(k * Math.PI) * (.6 + .4 * Math.sin(k * 40))), 350 + i * 430 + Math.random() * 90); };
export const ending = () => { [[329.6, 1], [440, 1.9], [554.4, 2.8], [493.9, 4.2], [440, 5.1]].forEach(([f, t]) => { note(f, .03, t, 3, 'triangle'); note(f / 2, .014, t, 3.4); }); for (let i = 0; i < 2; i++) bell(196, 7.4 + i * 3, .02); };
/* 除夕的街：光脚踩雪、马车冲过、炉火 */
let ft = 0; export const tread = () => { ft ^= 1; swell(.24, .05, ft ? 620 : 540, 380, .7, k => Math.sin(k * Math.PI) ** 1.3); };
export const coach = () => { swell(4.4, .5, 150, 210, .5, k => Math.sin(Math.min(1, k * 1.15) * Math.PI) ** 2 * (.45 + .55 * Math.sin(k * 74) ** 2)); swell(4.2, .1, 900, 420, .5, k => Math.sin(k * Math.PI) ** 3); };
export const opening = () => { [[329.6, 1.2], [440, 2.2], [554.4, 3.2], [493.9, 4.7], [440, 5.7]].forEach(([f, t]) => { note(f, .026, t, 3.2, 'triangle'); note(f / 2, .013, t, 3.6); }); };
export const hearth = () => { [220, 277.2, 329.6, 440].forEach((f, i) => note(f, .03, i * .35, 6, 'triangle')); to(n.fire, .2, .8); };
/* 书桌：翻书页的沙沙声、纸房子立起来、走进书里、合上书 */
export const room = () => { to(n.wind, .022, 1.2); to(n.pad, .012, 2); to(n.lp, 420, 1); };
export const leaf = i => swell(.62, .085, 1500 + i * 90, 3100, .5, k => Math.sin(Math.min(1, k * 1.1) * Math.PI) ** 1.6 * (.6 + .4 * Math.sin(k * 23 + i)));
export const unfold = () => { swell(2.6, .05, 900, 2400, .6, k => Math.sin(k * Math.PI) ** 1.4 * (.5 + .5 * Math.sin(k * 34) ** 2)); [329.6, 440, 554.4, 659.3].forEach((f, i) => note(f, .02, .25 + i * .55, 3.6, 'triangle')); };
export const enter = () => { to(n.wind, .1, 1.6); to(n.pad, 0, 1); swell(3, .05, 500, 1900, .5, k => Math.sin(k * Math.PI) ** 1.5); [440, 554.4, 659.3, 880].forEach((f, i) => note(f, .018, i * .3, 4)); };
export const shut = () => swell(.5, .2, 210, 110, .7, k => Math.sin(Math.min(1, k * 2.2) * Math.PI / 2) * (1 - k) ** 2);
/* 故事文件里“声：”后面能写的名字 */
export const cue = n => ({ 雷: rumble, 揭晓: reveal, 敲门: knock, 开门: gust, 落下: () => flump(1), 滴水: drip, 清晨: morning, 夜: night, 转动: toss, 微风: () => leaf(0), 安静: morning }[n] || (() => { }))();
export const knock = () => { for (let i = 0; i < 3; i++) setTimeout(() => swell(.24, .3, 170, 95, .7, k => Math.sin(Math.min(1, k * 5) * Math.PI / 2) * (1 - k) ** 2.4), i * 330); };
export const gust = () => { swell(3.4, .22, 380, 900, .7, k => Math.sin(k * Math.PI) ** 1.3 * (.7 + .3 * Math.sin(k * 17))); swell(.5, .22, 130, 80, .7, k => Math.sin(Math.min(1, k * 3) * Math.PI / 2) * (1 - k) ** 2); };
export const drip = () => note(880 + Math.random() * 260, .02, 0, .35);
/* 替她捡起拖鞋 */
export const lift = () => { swell(.5, .07, 800, 1700, .6, k => Math.sin(k * Math.PI) ** 1.4); [554.4, 659.3].forEach((f, i) => note(f, .02, .15 + i * .3, 2.6, 'triangle')); };
/* 豌豆公主：雨夜、甩床垫、软软地落下、揭晓 */
export const night = () => { to(n.wind, .03, 1.5); to(n.scr, .011, 2); to(n.fire, 0, .5); to(n.pad, .02, 3); to(n.lp, 480, 2); };
export const toss = () => swell(.42, .06, 420, 1300, .6, k => Math.sin(k * Math.PI) ** 1.5);
export const flump = v => { swell(.42, .3 * v, 210, 90, .55, k => Math.sin(Math.min(1, k * 3.2) * Math.PI / 2) * (1 - k) ** 2.2); swell(.5, .035 * v, 1100, 500, .5, k => Math.sin(k * Math.PI) * (1 - k)); };
export const rumble = () => swell(4.2, .16, 95, 60, .5, k => Math.sin(Math.min(1, k * 1.6) * Math.PI / 2) * (1 - k) ** 1.6 * (.6 + .4 * Math.sin(k * 31) ** 2));
export const reveal = () => { [220, 277.2, 329.6, 440, 554.4, 659.3, 880].forEach((f, i) => note(f, .028, .3 + i * .42, 4.4, 'triangle')); };
