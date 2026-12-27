// 手能做的事。每个动作说清楚两只手放在哪、手背朝哪边，身子和头怎么配合；不认是谁，也不认是哪个故事
// 位置：x 往外（0 是身子正中），y 是身高的几成，z 是离开身子前面多远。每个人胖瘦不同，都会自己贴合
const { sin, cos, abs, max, min, PI } = Math, sm = (a, b, x) => { const t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, bump = k => sin(min(1, max(0, k)) * PI);
const front = (I, y) => { const u = min(7.999, max(0, (y - .4) / .56 * 8)), i = Math.floor(u); return I.front[i] + (I.front[i + 1] - I.front[i]) * (u - i); };
export const REST = '站着';
/* 每个都返回 { R, L, bend, pitch, yaw, roll }；R、L 写成 [x, y, z, 手背方向] */
const IN = s => [s, 0, .15], UP = [0, 1, .2], DOWN = [0, -1, 0], BACK = [0, .2, -1], FWD = [0, .2, 1];
export const HANDS = {
  站着: (k, f, I, o) => I.rest === '双手交叠' && !o.walk ? { R: [.05, .62, .075, [.4, .3, 1]], L: [.045, .6, .05, [-.4, .3, 1]] } : { R: ['out', .5, .03 + (o.walk ? sin(f * .85) * .09 : 0), IN(1)], L: ['out', .5, .03 - (o.walk ? sin(f * .85) * .09 : 0), IN(-1)] },
  /* 织布：两只手一前一后，像在推拉梭子 */ 织: (k, f) => ({ R: [.17 + .06 * sin(f * .5), .66, .24 + .1 * sin(f * .5), UP], L: [.17 - .06 * sin(f * .5), .66, .24 - .1 * sin(f * .5), UP], pitch: .16, bend: .07 + .03 * sin(f * .5) }),
  /* 剪：右手拿剪刀往前走，左手捏着看不见的布 */ 剪: (k, f) => ({ R: [.06 - .13 * ((f * .035) % 1), .76 + .015 * sin(f * 1.6), .3, IN(1)], L: [.27, .74, .25, UP], pitch: .14, bend: .06 }),
  /* 缝：右手一下一下把针拉出来 */ 缝: (k, f) => { const u = (f * .05) % 1, p = u < .35 ? sm(0, .35, u) : 1 - sm(.35, 1, u); return { R: [.03 + .24 * p, .72 + .26 * p, .2 + .1 * p, [1, .3, .2]], L: [.1, .7, .2, UP], pitch: .2 - .2 * p, yaw: -.08 * p }; },
  /* 捧：两手托着，手心朝上 */ 捧: (k, f) => ({ R: [.2, .72 + .008 * sin(f * .4), .26, DOWN], L: [.2, .72 + .008 * sin(f * .4), .26, DOWN], pitch: .06 }),
  /* 展示：两手高高提着，像提着一件衣服 */ 提: (k, f) => ({ R: [.42, .88 + .015 * sin(f * .35), .27, BACK], L: [.42, .88 + .015 * sin(f * .35 + .4), .24, BACK], pitch: -.08 }),
  /* 托着后摆：弯着腰，两手放低 */ 托: (k, f) => ({ R: [.13, .55, .27, DOWN], L: [.13, .55, .27, DOWN], bend: .2, pitch: .1 }),
  /* 举着杆子 */ 举杆: (k, f) => ({ R: [.0, .86, .17, [1, 0, .2]], L: [-.0, .66, .17, [-1, 0, .2]] }),
  拍手: (k, f) => { const g = .035 + .1 * abs(sin(f * .95)); return { R: [g, .8, .22, [1, .2, 0]], L: [g, .8, .22, [-1, .2, 0]], pitch: -.06 }; },
  欢呼: (k, f) => { const u = abs(sin(f * .55)); return { R: [.43, 1.13 + .1 * u, .16, BACK], L: [.43, 1.13 + .1 * abs(sin(f * .55 + .5)), .16, BACK], pitch: -.14 }; },
  挥手: (k, f) => ({ R: [.45 + .08 * sin(f * .8), 1.1, .16, BACK], L: ['out', .5, .03, IN(-1)], roll: .06 }),
  摊手: (k, f) => ({ R: [.42, .7, .16, [.2, -1, 0]], L: [.42, .7, .16, [-.2, -1, 0]], pitch: -.04, roll: .05 }),
  /* 吃惊：两手举到脸边 */ 吃惊: (k, f) => ({ R: [.38, .97, .2, BACK], L: [.38, .97, .2, BACK], pitch: -.12, bend: -.05 }),
  捂嘴: (k, f) => ({ R: [.02, .985, .25, FWD], L: ['rest'], pitch: .04 }),
  /* 说悄悄话：手挡在嘴边 */ 耳语: (k, f) => ({ R: [.2, 1.0, .24, [1, 0, .3]], L: ['rest'], roll: -.12 - .02 * sin(f * .9), yaw: .3 }),
  叉腰: () => ({ R: ['hip', .62, -.05, [1, .3, .3]], L: ['hip', .62, -.05, [-1, .3, .3]], pitch: -.1 }),
  /* 搓手：打着小算盘 */ 搓手: (k, f) => ({ R: [.035 + .02 * sin(f * .9), .68 + .025 * sin(f * .9), .17, [1, .4, .3]], L: [.035 - .02 * sin(f * .9), .68 - .025 * sin(f * .9), .17, [-1, .4, .3]], pitch: .05 }),
  /* 下面这些做到几成由故事说了算，做完手就收回来 */
  指: (k, f, I, o) => ({ aim: 1, L: ['rest'], R: ['rest'] }), 给: (k, f, I, o) => ({ aim: .92, palm: DOWN, L: ['rest'], R: ['rest'] }),
  接: () => ({ R: [.09, .72, .3, DOWN], L: [.09, .72, .3, DOWN], pitch: .08 }),
  /* 塞口袋：伸出去抓一把，塞进衣服里，来回三次 */ 塞口袋: k => { const u = (k * 3) % 1, p = bump(u); return { R: [.12 + .3 * p, .56 + .1 * p, .04 + .24 * p, IN(1)], L: [.12, .58, .05, [-.4, .3, 1]], pitch: .14, yaw: -.12 }; },
  脱衣: k => { const u = sm(0, .5, k); return { R: [.06 + .42 * u, .84 - .1 * u, .12 - .06 * u, FWD], L: [.06 + .42 * u, .84 - .1 * u, .12 - .06 * u, FWD], pitch: .1 }; },
  /* 给对面的人穿衣服：两手绕上去，抻一抻 */ 帮穿: (k, f) => ({ R: [.16 + .05 * sin(f * .45), .9 + .1 * sin(f * .3), .32, BACK], L: [.16 - .05 * sin(f * .45), .9 - .1 * sin(f * .3), .32, BACK], bend: .05 }),
};
export const HAND = Object.keys(HANDS).filter(n => n !== REST);
export function gesture(name, k, f, I, o = {}) {
  const g = (HANDS[name] || HANDS[REST])(k, f, I, o), rest = HANDS[REST](1, f, I, {}), put = (h, s) => { if (h[0] === 'rest') h = rest[s > 0 ? 'R' : 'L']; let [x, y, z, b] = h; const base = front(I, y); if (x === 'out') return { p: [s * (I.out + .012), y * I.H, .06 + z], b }; if (x === 'hip') return { p: [s * (I.out * .82), y * I.H, .03 + z], b }; return { p: [s * x * (.7 + I.H * .24), y * I.H, base + z], b }; };
  const out = { ...g, R: put(g.R, 1), L: put(g.L, -1) };
  /* 指着、递给：离得近的那只手伸过去 */ if (g.aim && o.aim) { const [ax, ay, az] = o.aim, s = o.side || (ax >= 0 ? 1 : -1), l = (I.up + I.lo) * g.aim, S = [I.S[0] * s, I.S[1], I.S[2]], d = [ax - S[0], ay - S[1], az - S[2]], n = Math.hypot(...d) || 1, r = min(l, n); out[s > 0 ? 'R' : 'L'] = { p: d.map((v, i) => S[i] + v / n * r), b: g.palm || [0, 1, .1] }; }
  return out;
}
