import * as THREE from 'three';
import { makeTextures, makeMats, weld, clamp, mix, smooth, noise } from './craft.js';
import { wall, buildStreet, buildGirl, buildRoom, buildMatch } from './stage.js';
import { CUE, buildGoose, dressPlatter, buildHand } from './goose.js';
import { AT, TOP, buildTree, buildSky } from './tree.js';
import { HOME, buildGranny } from './granny.js';
import { buildDawn } from './dawn.js';
import { END, LANE, DASH, floor, buildTown, buildStove } from './street.js';
import { buildDesk, ZB } from './desk.js';
import { shelf as link, breath, calm, begun } from './shelf-link.js';
import { warm, useEnv } from './kit/ready.js';
import { makeGuide, onScreen, below, aloud, keepAloud, pointOut } from './kit/guide.js';
import { loadModel, puppetMats, dress, pending, isPending, arrive as landed } from './puppet.js';
import { makePost } from './post.js';
import * as S from './sound.js';
import * as Vo from './voice.js';

const $ = id => document.getElementById(id), V = (x, y, z) => new THREE.Vector3(x, y, z);
const PAGE = {
  /* 雪夜街头 */
  s0: ['卖火柴的小女孩', '安徒生'], s1: ['天冷得厉害，|雪下个不停。', '这是一年里|最后一个晚上。'], s2: ['一个小女孩在街上走着。', '她没有帽子，脚上是妈妈的|旧拖鞋，大得总要掉。'], s3: ['两辆马车飞跑过来。', '她躲开了，|拖鞋却跑丢了。'], s4: ['她只好光着脚，|走在雪地里。', '围裙里兜着许多火柴，|这一整天，|没有人买过一根。'], s5: ['每扇窗子都亮着灯，', '街上飘着|烤鹅的香味。'], s6: ['两座房子中间，|有个背风的墙角。', '她不敢回家：火柴|一根也没卖掉，|爸爸会打她的。'],
  /* 火炉 */
  h0: ['她的小手冻得|快没有知觉了。', '哪怕只擦一根火柴，|也能暖一暖吧？'], h1: ['多亮、多暖的火苗啊！', '她觉得自己坐在|一个大铁炉跟前，', '炉脚是铜的，|炉身也镶着铜。'], h2: ['她把一双小脚|也伸了过去，', '想让它们|也暖一暖——'], h3: ['火苗灭了，|铁炉不见了。', '她手里只剩下|一小截烧过的火柴。'],
  /* 烤鹅 */
  before: ['她又抽出一根火柴。'], wall: ['火光落在墙上，', '墙忽然变得像薄纱一样透明。'], room: ['她一直看进了屋子里。', '雪白的桌布上，摆着一只', '热气腾腾的烤鹅。'], goose: ['更妙的是，烤鹅从盘子里跳了下来，', '背上插着刀叉，|摇摇摆摆地向她走来——'], after: ['火柴灭了。', '面前只有一堵又厚又冷的墙。'],
  /* 圣诞树 */
  third: ['她擦着了第三根。'], tree: ['现在，她坐在一棵|美丽的圣诞树下。'], light: ['绿枝上点着几千支蜡烛。', '火光照到哪里，|哪里就亮起来。'], hands: ['小女孩向它们|伸出双手……'], gone: ['火柴灭了。'], rise: ['可是，那些烛光没有灭。', '它们越升越高，越升越高。', '她这才看清，那是天上的星星。'], fall: ['有一颗落了下来，|在天上划出一道长长的光。', '“有一个人就要死了。”|小女孩说。'], tell: ['奶奶告诉过她：|一颗星星落下来，', '就有一个灵魂升到天上去。', '奶奶是唯一疼过她的人，|可是奶奶已经死了。'],
  /* 奶奶 */
  fourth: ['她在墙上又擦了一根火柴。'], see: ['四周亮了起来。', '奶奶就站在光里，|那么清楚，那么温柔。'], call: ['“奶奶！”小女孩喊起来，|“带我走吧！', '我知道，火柴一灭，|你就会不见的！”'], more: ['奶奶的样子|淡下去了。', '她赶紧去擦|剩下的火柴。'], bright: ['火柴放出那么亮的光，|比白天还要亮。', '奶奶从来没有这样高大，|这样美丽。'], flyA: ['她把小女孩抱在怀里。', '她们在光明和快乐中飞起来，|越飞越高，'], flyB: ['飞到没有寒冷、没有饥饿、', '也没有害怕的地方去了。'],
  /* 新年清晨 */
  d1: ['清晨，天很冷。', '小女孩坐在墙角里，|脸颊红红的，', '嘴边带着微笑。'], d2: ['她死了，', '冻死在旧年的|最后一个晚上。'], d3: ['新年的太阳升起来了，|照着她小小的身体。', '她手里还捏着|一把烧过的火柴。'], d4: ['“她是想让自己|暖和一下。”人们说。'], d5: ['没有人知道，|她看见过多么美丽的东西，', '也没有人知道，|她和奶奶一起，', '走进了怎样光明的新年。'], k1: ['不知是谁，把她的拖鞋|捡了回来，', '轻轻放在她身边。'], dend: ['卖火柴的小女孩', '安徒生　一八四五年'] };

const MODELS = ['girlBody', 'girlHead', 'girlHeadSleep', 'girlArms0', 'girlArms1', 'girlArms2', 'grannyBody', 'grannyHead', 'grannyFeet', 'grannyArmL', 'grannyArmR', 'hug', 'girlWarm1', 'girlWarm2', 'girlStand', 'girlLeg', 'man', 'woman', 'boot', 'horse', 'stove'];
performance.mark('书:开始'); let got = 0; /* 先把文件都叫上，拆包在后台线程里做；搭布景、备光影要等书落稳了再动手 */
/* 边看边下：先取书桌和街上要用的，别的排队，读字的时候填进去 */
const FIRST = ['girlHead', 'girlStand', 'girlLeg', 'boot', 'man', 'woman', 'horse'], NEED = { stove: ['stove', 'girlBody', 'girlArms0', 'girlArms1', 'girlArms2', 'girlWarm1', 'girlWarm2'], granny: ['grannyHead', 'grannyArmL', 'grannyArmR', 'grannyBody', 'hug', 'grannyFeet'], dawn: ['girlHeadSleep'] }, TURN = ['stove', 'goose', 'tree', 'granny', 'dawn'], flow = !location.hash, early1 = flow ? FIRST : MODELS;
const files = Promise.all(early1.map(async (n, i, l) => { const g = await loadModel(n); link?.load(++got / l.length); return [n, g]; })); files.catch(() => { }); const said = Vo.open(); let early = false; Vo.later(true); link?.choice.then(async listen => { if (await said && listen) { S.wake(); Vo.enable(true); Vo.speak('s0'); early = true; } }); said.then(ok => { if (ok && link) Vo.prime('s0'); }); await calm(); performance.mark('书:落桌');
const small = Math.min(screen.width, screen.height) < 820;
let R;
try { R = new THREE.WebGLRenderer({ canvas: $('c'), antialias: false, powerPreference: 'high-performance' }); } catch { $('msg').textContent = '这台设备的浏览器不支持 WebGL，暂时看不了这个镜头。'; throw new Error('no webgl'); }
R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.toneMapping = THREE.NoToneMapping;
R.outputColorSpace = THREE.LinearSRGBColorSpace;
await (link ? breath() : new Promise(r => setTimeout(r, 30)));

/* ───────── 搭景 ───────── */
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, .05, 60), words = new THREE.Scene();

let models; try { models = Object.fromEntries(MODELS.map(n => [n, pending()])); for (const [n, g] of await files) landed(models[n], g); } catch (e) { window.failed(); throw e; } performance.mark('书:文件'); await breath();
let rush = false, held = null; const undone = new Map(MODELS.filter(n => isPending(models[n])).map(n => [n, 1])), lacking = k => TURN.slice(0, TURN.indexOf(k) + 1).some(t => (NEED[t] || []).some(n => undone.has(n))); /* 演到 k 这一幕，还差不差东西 */
const got2 = Object.values(NEED).flat().filter(n => undone.has(n)).map(n => [n, (async () => { for (let k = 0; ; k++) try { return await loadModel(n); } catch { await new Promise(r => setTimeout(r, Math.min(8000, 1500 * (k + 1)))); } })()]); /* 断网了就一直再试 */
async function fillIn(pause) { for (const [n, q] of got2) { const g = await q; for (const f of landed(models[n], g)) { await pause(); f(); } moonDirty = 3; undone.delete(n); } }
/* 下一幕还没到：先不走，到了自动接着走 */
const holdFor = (k, again) => { if (!lacking(k)) return false; rush = true; held = { k, again }; hint('后面的正在赶来……'); return true; };
const T = makeTextures(link), M = makeMats(T); await breath(); const street = buildStreet(M), pm_ = puppetMats(T), girl = buildGirl(M, pm_, models); await breath(); const room = buildRoom(M), match = buildMatch(M), goose = buildGoose(M, T), plum = dressPlatter(M, room.G), hand = buildHand(M); await breath(); const tree = buildTree(M, T, small), sky = buildSky();
weld(room.G, [room.pend, room.G.userData.roller]); weld(hand); await breath(); const gran = buildGranny(M, T, models); await breath(); const dawn = buildDawn(M, girl, pm_, models); await breath(); const town = buildTown(M, T, pm_, models); await breath(); const stove = buildStove(M, pm_, models); await breath(); const desk = buildDesk(M, T, Object.entries(PAGE).filter(([k]) => !['s0', 'dend', 'k1'].includes(k)).flatMap(([, l]) => l.map(t => t.replaceAll('|', ''))));
const seat = [girl.body.children[1], dress(models.girlWarm1, pm_), dress(models.girlWarm2, pm_)], sit = i => seat.forEach((o, k) => { o.visible = k === i; }); girl.body.add(seat[1], seat[2]); sit(0); /* 把脚伸向炉火 */
scene.add(street, girl.G, room.G, match.G, goose.G, hand, tree.G, tree.flames, tree.comet, sky, gran.root, gran.props, dawn.crowd, town.G, stove.G, desk.G);
/* 捡回来的拖鞋，清晨摆在她身边 */
const shoes = new THREE.Group(); { street.updateMatrixWorld(true); const rc = new THREE.Raycaster(); town.lost.forEach((o, i) => { const m = new THREE.Mesh(o.geometry, o.material), x = -.36 + i * .21, z = 1.5 - i * .05; rc.set(V(x, 3, z), V(0, -1, 0)); m.position.set(x, (rc.intersectObject(street, true)[0]?.point.y ?? 0) + .03, z); m.rotation.y = .42 + i * .1; m.scale.setScalar(1.12); m.castShadow = m.receiveShadow = true; const s = new THREE.Mesh(new THREE.SphereGeometry(.05, 14, 8), M.snow); s.scale.set(1.1, .3, .8); s.position.set(0, .075, .12); m.add(s); shoes.add(m); }); shoes.visible = false; scene.add(shoes); }
if (link?.env) { scene.environment = useEnv(link.env); scene.environmentIntensity = .22; } else { /* 给铜器和玻璃珠一点可反射的东西 */
  const e = new THREE.Scene(), q = (c, i, x, y, z, s) => { const m = new THREE.Mesh(new THREE.SphereGeometry(s, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i) })); m.position.set(x, y, z); e.add(m); };
  e.background = new THREE.Color('#0b0f14'); q('#ff9a45', 7, 3, 3, -5, 1.2); q('#ffb060', 5, -4, 2, -3, .8); q('#6f97c4', 2.2, -3, 6, 6, 2.4); q('#ff8a3a', 4, 0, 4, 1, .6);
  const pm = new THREE.PMREMGenerator(R); scene.environment = pm.fromScene(e, .04).texture; scene.environmentIntensity = .22;
}
const hemi = new THREE.HemisphereLight('#5f86ad', '#1c2a38', .5); scene.add(hemi);
const moon = new THREE.DirectionalLight('#9dbfe6', 1.5); moon.position.set(4.2, 8.2, 7.2); moon.target.position.set(.4, .6, 0); moon.castShadow = true;
Object.assign(moon.shadow.camera, { left: -6, right: 7, top: 6, bottom: -5, near: 1, far: 22 }); moon.shadow.mapSize.set(small ? 1024 : 2048, small ? 1024 : 2048); moon.shadow.radius = 5; moon.shadow.bias = -.0006; moon.shadow.normalBias = .03; scene.add(moon, moon.target);
const pt = (c, d, sh, res = 512) => { const l = new THREE.PointLight(c, 0, d, 2); if (sh) { l.castShadow = true; l.shadow.mapSize.set(res, res); l.shadow.bias = -.004; l.shadow.normalBias = .025; l.shadow.radius = 4; l.shadow.camera.near = .08; l.shadow.camera.far = d; } scene.add(l); return l; };
const fire = pt('#ffa35c', 11, true, small ? 512 : 1024);
const lamp = pt('#ffbe88', 16, true, small ? 512 : 1024); lamp.position.set(.32, 3.3, -4.35);
const face = pt('#8fb4dc', 3.2, false); face.position.set(-.35, 1.75, 2.1); face.intensity = .9;
const table = pt('#ffb277', 6, false); table.position.set(.75, 2.35, -1.95);
const shelf = pt('#ffa868', 5, false); shelf.position.set(-2.6, 1.7, -4.4);
const doorway = pt('#ffb880', 7, false); doorway.position.set(.6, 2.3, -1.6);
const glowLo = pt('#ffb064', 7, false), glowHi = pt('#ffb064', 7, false); glowLo.position.set(.45, 1.55, 4.1); glowHi.position.set(.8, 3.7, 3.7);

/* 只点着这一刻用得上的灯，只摆出看得见的布景：0 墙外 / 1 穿墙途中 / 2 屋里 / 3 圣诞树 / 4 奶奶 / 5 清晨 / 6 街上 / 7 火炉 / 8 书桌 */
let setNow = -1, moonDirty = 6;
function stageSet(n) { if (n === setNow) return; setNow = n; const inn = n === 1 || n === 2; moon.visible = face.visible = sky.visible = n !== 2; street.visible = n !== 2 && n !== 6 && n !== 8; desk.G.visible = flurry.visible = n === 8; town.G.visible = n === 6; stove.G.visible = n === 7; lamp.visible = table.visible = shelf.visible = doorway.visible = room.G.visible = goose.G.visible = inn; glowLo.visible = glowHi.visible = n === 3 || n === 4 || n > 5; tree.G.visible = tree.flames.visible = n === 3; gran.root.visible = n === 4; gran.props.visible = n === 4 || n === 5; halo.visible = n === 4; if (n !== 3) tree.comet.visible = false; moonDirty = 3; }

/* 雪 */
const NS = 420, sg = new THREE.BufferGeometry(), sp = new Float32Array(NS * 3), sr = new Float32Array(NS); for (let i = 0; i < NS; i++) { sp.set([mix(-4, 6, Math.random()), Math.random() * 6.5, mix(.35, 8, Math.random())], i * 3); sr[i] = Math.random(); }
sg.setAttribute('position', new THREE.BufferAttribute(sp, 3)); sg.setAttribute('r', new THREE.BufferAttribute(sr, 1));
const snow = new THREE.Points(sg, new THREE.ShaderMaterial({ transparent: true, depthWrite: true, uniforms: { cx: { value: 0 }, t: { value: 0 }, k: { value: 1 }, f: { value: V(0, 0, 0) }, fi: { value: 0 }, dim: { value: 1 } },
  vertexShader: `attribute float r;uniform float t,k,fi,cx;uniform vec3 f;varying float a;varying vec3 col;void main(){vec3 p=position;p.y=mod(p.y-t*(.22+.25*r),6.5);p.x=cx-4.+mod(p.x+4.-cx,10.)+sin(t*.6+r*40.)*.16;p.z+=cos(t*.5+r*70.)*.1;vec4 m=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;gl_PointSize=(.022+.03*r)*k/max(.4,-m.z);a=smoothstep(.5,1.6,-m.z);float d=distance(p,f);col=vec3(.30,.40,.52)*.8+vec3(1.,.55,.22)*fi*1.6/(1.+d*d*1.5);}`,
  fragmentShader: `uniform float dim;varying float a;varying vec3 col;void main(){float d=length(gl_PointCoord-.5);if(d>.5||a<.05)discard;gl_FragColor=vec4(col*dim,smoothstep(.5,.28,d)*a);}` })); snow.frustumCulled = false; scene.add(snow);
const fg = new THREE.BufferGeometry(), fp = sp.slice(); for (let i = 0; i < NS; i++) fp[i * 3 + 2] = mix(-7, -3.7, sr[i]); fg.setAttribute('position', new THREE.BufferAttribute(fp, 3)); fg.setAttribute('r', sg.attributes.r); const flurry = new THREE.Points(fg, snow.material); flurry.frustumCulled = false; flurry.visible = false; scene.add(flurry); /* 书桌窗外的雪 */
/* 火星、烟、呵气 */
const dust = []; const dg = new THREE.PlaneGeometry(1, 1), soft = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, '#fff'); q.addColorStop(.4, '#ffffff77'); q.addColorStop(1, '#fff0'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
for (let i = 0; i < 60; i++) { const m = new THREE.Mesh(dg, new THREE.MeshBasicMaterial({ map: soft, transparent: true, depthWrite: false, opacity: 0 })); m.visible = false; m.life = 0; scene.add(m); dust.push(m); }
/* 奶奶身后的光 */
const halo = new THREE.Mesh(dg, new THREE.MeshBasicMaterial({ map: soft, color: '#ffb050', transparent: true, depthWrite: false, opacity: 0, blending: THREE.AdditiveBlending })); halo.visible = false; scene.add(halo);
const puff = (kind, p, v) => { const m = dust.find(d => d.life <= 0); if (!m) return; m.kind = kind; m.position.copy(p); m.v = v; m.age = 0; m.life = m.max = kind === 'glint' ? .7 : kind === 'spark' ? .3 + Math.random() * .4 : 1.8 + Math.random(); m.material.color.set(kind === 'flake' ? '#e6eff8' : kind === 'spark' || kind === 'glint' || kind === 'mote' ? '#ffb050' : kind === 'smoke' ? '#5d6a75' : kind === 'steam' ? '#ffd9a8' : '#7d93a8').multiplyScalar(kind === 'spark' ? 7 : kind === 'glint' ? 5 : kind === 'mote' ? 2.2 : kind === 'flake' ? 1.1 : .5); m.visible = true; };

/* ───────── 镜头 ───────── */
let W = 1, H = 1, asp = 1, tall = false, pathP, pathL, res = 1, fov0 = 30, fov1 = 34;
const post = makePost(R, small);
function resize() {
  W = innerWidth; H = innerHeight; asp = W / H; tall = asp < .9;
  const px = Math.min(devicePixelRatio || 1, 2), cap = (small ? .8e6 : 1.45e6) * res, k = Math.min(px, Math.sqrt(cap / (W * H))); R.setPixelRatio(1); R.setSize(Math.round(W * k), Math.round(H * k), false); post.size(W * k, H * k, small);
  cam.aspect = asp; const hf = (deg) => THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(deg) / 2) / asp));
  fov0 = tall ? hf(26.5) : Math.min(34, hf(46)); fov1 = tall ? hf(37) : Math.min(42, hf(58)); snowK = H * k / Math.tan(THREE.MathUtils.degToRad(fov0) / 2) / 2.6;
  aim(); aimTree(); aimGranny(); aimDawn(); aimStreet(); aimStove(); layoutWords(); aimDesk();
}
function aim() {
  const c = wall.uC.value, z0 = tall ? 7.6 : 7.4, x0 = tall ? -.6 : -.05;
  pathP = new THREE.CatmullRomCurve3([V(x0, tall ? 1.75 : 1.42, z0), V(mix(x0, c.x, .5), mix(1.5, c.y, .5), 4.2), V(c.x, c.y + .02, 1.3), V(c.x * .8 + .1, 1.6, -.5), V(.2, 1.72, tall ? -1.25 : -1.55)], false, 'centripetal');
  pathL = new THREE.CatmullRomCurve3([V(x0 + .0, tall ? 1.55 : 1.5, 0), V(mix(x0, c.x, .7), mix(1.4, c.y, .8), -.6), V(c.x, c.y, -2.4), V(.3, 1.45, -4), V(.32, tall ? 1.62 : 1.5, -4.8)], false, 'centripetal');
}
/* 圣诞树的三个机位：墙角 → 树下仰望 → 星空 */
let treeP = [], snowK = 1;
function aimTree() { treeP = [pose(0), tall ? { p: V(-.2, 1.0, 7.3), l: V(.42, 2.6, 1.6), fov: fov1 + 6 } : { p: V(-.35, .95, 7.1), l: V(.02, 2.6, 1.6), fov: 50 }]; const p = V(.75, 1.15, 6.2); treeP.push({ p, l: p.clone().add(V(.9, 9, -3.6)), fov: tall ? fov1 + 4 : 50 }); tree.chart(treeP[2], asp); }
const treePose = c => blend(treeP, c), blend = (P, c) => { const i = Math.min(P.length - 2, Math.floor(c)), k = c - i, a = P[i], b = P[i + 1], da = a.l.clone().sub(a.p), db = b.l.clone().sub(b.p), p = a.p.clone().lerp(b.p, k), L = mix(da.length(), db.length(), k); return { p, l: p.clone().add(da.normalize().lerp(db.normalize(), k).normalize().multiplyScalar(L)), fov: mix(a.fov, b.fov, k) }; };
/* 奶奶：墙角 → 两个人都看得见的地方；飞起来以后，镜头一直望着她们 */
let granP = [], flyP = null, flyInv = new THREE.Matrix4();
function aimGranny() { granP = [pose(0), tall ? { p: V(-.35, 1.6, 7.1), l: V(-.35, 1.85, 1.2), fov: fov1 + 2 } : { p: V(-.3, 1.45, 6.6), l: V(-.3, 1.63, 1.2), fov: 39 }]; flyP = { p: V(-.1, 4.2, 9.6), l: V(-.2, 13.2, -5.7), fov: granP[1].fov }; const m = new THREE.PerspectiveCamera(); m.position.copy(flyP.p); m.lookAt(flyP.l); m.updateMatrixWorld(); flyInv.copy(m.matrixWorld).invert(); if (kind === 'granny') tree.chart(flyP, asp); }
const flight = (t, out) => { const e = smooth(.2, 13.5, t); return out.set(mix(HOME.x - (tall ? .62 : .2), -.2, smooth(0, .5, e)), HOME.y + 11 * Math.pow(e, 1.02), mix(HOME.z, -5.7, smooth(.42, 1, e))); };
const granPose = () => { if (ph !== 'fly' && ph !== 'after') return blend(granP, cv_); const a = granP[1], k = soft_ ? +(pt_ > 2) : smooth(.4, 12, pt_), at = flight(pt_, V(0, 0, 0)); return { p: a.p.clone().lerp(flyP.p, k), l: a.l.clone().lerp(soft_ ? flyP.l : at.add(V(0, 1.9, 0)), soft_ ? k : smooth(0, 3.2, pt_)), fov: a.fov }; };
/* 清晨：开头那个机位 → 靠近她 → 手上的金线 → 退回来 → 天空 */
let dawnP = []; const keptP = () => tall ? { p: V(-.5, 1.0, 4.9), l: V(-.5, .72, 1.2), fov: fov1 } : { p: V(-.1, .85, 4.1), l: V(-.32, .62, 1.2), fov: 34 }; /* 低头看见那双拖鞋 */
function aimDawn() { const a = pose(0), f = tall ? fov1 : 34; dawnP = [a, tall ? { p: V(-1.0, 1.35, 5.4), l: V(-1.12, 1.15, .9), fov: f } : { p: V(-.35, 1.2, 5.0), l: V(-.62, 1.08, .9), fov: f }, tall ? { p: V(-.7, 1.02, 3.0), l: V(-.8, .84, 1.0), fov: f } : { p: V(-.42, .98, 3.0), l: V(-.5, .76, 1.0), fov: f }, a, { p: V(.75, 1.15, 6.2), l: V(1.65, 7.6, .4), fov: treeP[2].fov }]; }
/* 街上：先从屋顶上看下来，再落到孩子的高度，陪着她走；x 都相对于她 */
let streetP = [], stoveP = []; const walkInv = new THREE.Matrix4();
function aimStreet() { streetP = [tall ? { p: V(4.2, 5.4, 15), l: V(4.2, 5.2, -2), fov: 52 } : { p: V(3.4, 5.6, 14.5), l: V(5.0, 5.0, -2), fov: 36 }, tall ? { p: V(.35, 1.75, 6.3), l: V(.35, 1.72, .2), fov: fov0 } : { p: V(.95, 1.45, 5.9), l: V(.95, 1.28, .2), fov: 33 }]; const m = new THREE.PerspectiveCamera(); m.position.copy(streetP[1].p); m.lookAt(streetP[1].l); m.updateMatrixWorld(); walkInv.copy(m.matrixWorld).invert(); }
/* 火炉：墙角 → 钻进火苗 → 从炉火里退出来 → 她和炉子 → 靠近 */
function aimStove() { stove.G.updateMatrixWorld(); const m = (y, z) => stove.mouth(V(0, 0, 0), y, z); stoveP = [pose(0), { p: V(-.25, 1.33, 2.5), l: V(-.25, 1.31, 2), fov: fov0 }, { p: m(.82, 1.05), l: m(.8, 0), fov: fov0 }, tall ? { p: V(-.32, 1.45, 7.4), l: V(-.32, 1.5, 1.1), fov: fov1 } : { p: V(-.3, 1.4, 6.6), l: V(-.3, 1.26, 1.1), fov: 36 }, tall ? { p: V(-.34, 1.2, 6.2), l: V(-.34, 1.3, 1.1), fov: fov1 } : { p: V(-.32, 1.15, 5.7), l: V(-.32, 1.1, 1.1), fov: 36 }]; }
/* 书桌：合着的书 → 翻开、纸街立起来 → 走到画跟前 → 清晨合上的书 */
let deskP = [], deskAsp = 0;
function aimDesk() { desk.fit(asp); const f = 70, D = desk.S.h / 2 / Math.tan(THREE.MathUtils.degToRad(f / 2)), y = desk.S.y, z = desk.S.z, fit = d => THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(d) / 2) / asp));
  deskP = [tall ? { p: V(.68, 4.2, 3.4), l: V(.68, .05, .12), fov: fit(23) } : { p: V(.5, 3.1, 4.0), l: V(.5, .2, -.1), fov: 34 }, tall ? { p: V(0, 2.1, 5.2), l: V(0, .5, 0), fov: fit(34) } : { p: V(0, 1.75, 4.7), l: V(.05, .62, -.1), fov: 34 }, { p: V(0, y, z + D), l: V(0, y, z), fov: f }, tall ? { p: V(1.18, 3.5, 3.7), l: V(1.18, .1, .3), fov: fit(27.5) } : { p: V(1.25, 2.3, 3.9), l: V(1.05, .2, .1), fov: 32 }];
  if (deskAsp && Math.abs(deskAsp - asp) > .01 && kind === 'desk' && ph !== 'back' && ph !== 'after' && !mute) { const k = [ph, pt_, idle, black, dK]; previewStreet(); kind = 'desk'; [ph, pt_, idle, black, dK] = k; } deskAsp = asp; }
/* c：蹲下来，和烤鹅一样高 */
const LOW = { p: V(.24, .8, -.9), l: V(.24, .5, -2.5) };
const pose = (u, c = 0) => { const p = pathP.getPoint(u), l = pathL.getPoint(u); if (c > 0) { const d = goose.state.pos, k = soft_ ? 1 : ph === 'in' ? smooth(CUE.jump2 - .25, CUE.land2 + .45, gt) : smooth(.1, .8, c), ly = Math.max(.52, d.y + .5); p.lerp(LOW.p, c); l.lerp(tall ? V(mix(LOW.l.x, d.x, .6), ly, Math.min(d.z, -2)) : V(mix(LOW.l.x, d.x, .6), ly, Math.min(d.z, -2)), k); } return { p, l, fov: mix(fov0, fov1, smooth(.35, 1, u)) }; };

/* ───────── 浮在场景里的字 ───────── */
const text = {}, hud = new THREE.Group(); hud.matrixAutoUpdate = false; words.add(hud); const hudW = new THREE.Group(); hudW.matrixAutoUpdate = false; words.add(hudW); const onWalk = k => /^s[1-6]$/.test(k);
function plane(key, lines, u, dist, up, c = 0, side = 0, wide = .62) {
  text[key]?.forEach(o => { o.removeFromParent(); o.geometry.dispose(); o.material.map.dispose(); o.material.dispose(); });
  const q = typeof u === 'object' ? u : c ? { p: LOW.p.clone(), l: V(.24, .52, -2.12), fov: fov1 } : pose(u), dir = q.l.clone().sub(q.p).normalize(), right = V(0, 1, 0).cross(dir).negate().normalize(), upv = right.clone().cross(dir).normalize(), hh = 2 * dist * Math.tan(THREE.MathUtils.degToRad(q.fov) / 2), unit = hh / H, fs = tall ? clamp(W * .056, 19, 27) : clamp(W * .023, 21, 34), D = 2, maxW = W * (tall ? .86 : wide);
  const g = document.createElement('canvas').getContext('2d'), font = `600 ${fs * D}px "Noto Serif SC","Songti SC","STSong",serif`; g.font = font;
  const rows = []; for (const l of lines.flatMap(l => tall ? l.split('|') : [l.replaceAll('|', '')])) { let cur = ''; for (const ch of l) { if (g.measureText(cur + ch).width > maxW * D && !'，。、'.includes(ch)) { rows.push(cur); cur = ch; } else cur += ch; } rows.push(cur); }
  text[key] = rows.map((l, i) => {
    const c = document.createElement('canvas'), x = c.getContext('2d'), pad = fs * D; x.font = font; c.width = Math.ceil(x.measureText(l).width + pad * 2); c.height = Math.ceil(fs * D * 2.6); x.font = font; x.textBaseline = 'middle'; x.fillStyle = '#fff'; x.shadowColor = key === 'dend' ? 'rgba(20,34,58,.55)' : 'rgba(0,0,0,.95)'; x.shadowBlur = fs * D * (key === 'dend' ? .9 : .55); x.fillText(l, pad, c.height / 2); x.fillText(l, pad, c.height / 2);
    const t = new THREE.CanvasTexture(c); t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; const m = new THREE.Mesh(new THREE.PlaneGeometry(c.width / D * unit, c.height / D * unit), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthTest: false, depthWrite: false, opacity: 0, premultipliedAlpha: false }));
    m.position.copy(q.p).addScaledVector(dir, dist).addScaledVector(upv, hh * up - i * fs * 1.75 * unit).addScaledVector(right, -hh * asp * side); m.lookAt(q.p.clone().add(m.position).sub(q.p.clone().addScaledVector(dir, dist))); (key.startsWith('fly') ? hud : onWalk(key) ? hudW : words).add(m); m.userData.hud = key.startsWith('fly') || onWalk(key); return m;
  });
}
function layoutWords() { const y = tall ? .235 : .33; plane('before', PAGE.before, 0, 6.3, y); plane('wall', PAGE.wall, 0, 6.2, y); plane('room', PAGE.room, 1, 2.1, tall ? .425 : .37); plane('goose', PAGE.goose, 1, 1.5, tall ? .40 : .455, 1); plane('after', PAGE.after, 0, 6.3, y);
  plane('third', PAGE.third, 0, 6.3, y); const s = tall ? 0 : .245, b = tall ? .43 : .33; for (const k of ['tree', 'light', 'hands', 'gone']) plane(k, PAGE[k], treeP[1], 2.4, b, 0, s, .42); plane('rise', PAGE.rise, treeP[2], 6, tall ? .3 : .22); plane('fall', PAGE.fall, treeP[2], 6, tall ? .3 : .22); plane('tell', PAGE.tell, treeP[2], 6, tall ? .3 : .26);
  plane('fourth', PAGE.fourth, 0, 6.3, y); for (const k of ['see', 'call', 'more', 'bright']) plane(k, PAGE[k], granP[1], 3.2, tall ? .40 : .40, 0, tall ? 0 : .235, .44); for (const k of ['flyA', 'flyB']) plane(k, PAGE[k], flyP, 3, tall ? -.24 : -.36);
  plane('d1', PAGE.d1, dawnP[0], 6.3, tall ? .24 : .33); plane('d2', PAGE.d2, dawnP[0], 6.3, tall ? .24 : .33); for (const k of ['d3', 'd4']) plane(k, PAGE[k], dawnP[1], 3.4, tall ? .325 : .36, 0, tall ? 0 : -.2, .44); plane('k1', PAGE.k1, soft_ ? dawnP[1] : keptP(), 3, tall ? .325 : .36, 0, tall ? 0 : -.2, .44); plane('d5', PAGE.d5, dawnP[2], 1.6, tall ? .42 : .34, 0, tall ? 0 : -.2, .46); plane('dend', PAGE.dend, dawnP[4], 6, .08);
  plane('s0', PAGE.s0, streetP[0], 6, tall ? .37 : .425); for (let i = 1; i < 7; i++) plane('s' + i, PAGE['s' + i], streetP[1], 3, tall ? .385 : .365); plane('h0', PAGE.h0, 0, 6.3, tall ? .30 : .33); for (const [k, i] of [['h1', 3], ['h2', soft_ ? 3 : 4]]) plane(k, PAGE[k], stoveP[i], 3, tall ? .285 : .375); plane('h3', PAGE.h3, 0, 6.3, tall ? .30 : .33); }
const show = Object.fromEntries(Object.keys(PAGE).map(k => [k, 0])), want = { ...show };
const say = k => { if (!k && !skip && Vo.unread()) return; /* 还没读完的字，不许自己消失 */ for (const n in want) want[n] = +(n === k); $('say').textContent = k ? PAGE[k].join('').replaceAll('|', '') : ''; if (skip) Vo.stop(); if (k) Vo.speak(k); };
/* 朗读时，每个阶段在这些时刻停下来等声音读完；都选在镜头已经停稳的地方 */
const HOLD = { lower: [6.5], dash: [6.9], chill: [5.7], in: [3.1], grow: [6.7], blaze: [3.9], snuff: [4.1], meet: [8.9, 13.9], dazzle: [3.3], fly: [16.3] }, ACTS = { street: ['s0', 's1', 's2', 's3', 's4', 's5', 's6'], stove: ['h0', 'h1', 'h2', 'h3'], goose: ['before', 'wall', 'room', 'goose', 'after'], tree: ['third', 'tree', 'light', 'hands', 'gone', 'rise', 'fall', 'tell'], granny: ['fourth', 'see', 'call', 'more', 'bright', 'flyA', 'flyB'], dawn: ['d1', 'd2', 'd3', 'd4', 'k1', 'd5'], desk: ['s0'] }; let skip = false;
Vo.setWords(Object.fromEntries(Object.entries(PAGE).map(([k, l]) => [k, l.join('').replace(/[^\u4e00-\u9fff]/g, '').length])));
/* 自己读的时候，画面停在哪里等：和等朗读是同一批位置 */
const READ = '读完了，轻点继续'; let asking = false, paused = false;
const stops = () => ph === 'fly' && !Vo.voiced() ? [8.1, 13.6] : HOLD[ph];
function waiting() { if (!Vo.unread()) return false; const h = stops()?.find(x => x >= pt_ - .001); return (h !== undefined && h - pt_ < .05) || ph === 'walk' || ph === 'strike' || (ph === 'in' && want.goose && pt_ > CUE.near) || (ph === 'roam' && (soft_ ? pt_ > 1.5 : (!bare ? DASH : want.s5 ? END : 16.5) - sd < .4)) || (ph === 'hearth' && ((want.h1 && pt_ > 4.4) || wK >= 1)) || (ph === 'light' && tree.frac > .985); }
function askRead() { if (ph === 'after') Vo.finish(); if (waiting()) { asking = true; hint(READ); } else if (asking) { asking = false; hint(ph === 'strike' ? '按住，在墙上划一下' : ph === 'walk' ? (soft_ ? '轻点，进屋去' : '按住，走进去') : ''); } }
function pace(dt) { if (kind === 'granny' && ph === 'meet' && pt_ > 13.85 && guard > .5 && spare < 9 && !Vo.busy()) { spare += dt; return dt * .22; } /* 手挡着风，火苗就烧得慢一点 */ if (!Vo.busy()) return dt; if (ph === 'fly') { const m = pt_ < 8.2 ? 8.2 : 13.8; if (pt_ > 1.4 && pt_ < 13.8) dt *= clamp((m - pt_) / Vo.rest(), .45, 1); } const h = stops()?.find(x => x >= pt_); return h !== undefined && pt_ + dt > h ? h - pt_ : dt; }
const guide = makeGuide(), at2 = (x, y, z) => onScreen(x.isVector3 ? x : V(x, y, z), cam), inView = (q, m = 60) => ({ ...q, x: clamp(q.x, m, W - m), y: clamp(q.y, 90, H - m) });
/* 每句提示对应的光：落在哪、怎么动。返回 null 的（暂停、等下载）才显示字 */
function cueFor(s) {
  if (!s || /^(已暂停|后面的|先替她)/.test(s)) return null; const end = () => ({ kind: 'next', ...below(text[Object.keys(want).find(k => want[k])] || [], cam) }), u1 = Math.min(W, H);
  if (s === READ || s === '轻点，继续') return end();
  if (kind === 'desk') { if (ph === 'gate') return soft_ ? { kind: 'tap', ...at2(0, .62, ZB) } : { kind: 'walk', ...at2(0, .3, .1) }; return { kind: 'tap', ...at2(.75, .28, .13) }; }
  if (kind === 'street') { if (ph === 'slipper') { const o = town.lost.filter(o => o.visible).map(o => at2(o.position)); return { kind: 'tap', size: .9, ...inView(o[Math.floor(Tm / 2.4) % o.length] || { x: W / 2, y: H * .7 }) }; } const q = town.girl.getWorldPosition(V(0, 0, 0)), p = at2(q.x + (tall ? .55 : .85), .35, q.z); return soft_ ? { kind: 'tap', ...inView(p) } : { kind: 'walk', dir: 0, ...inView(p, 130) }; }
  if (ph === 'strike' || ph === 'more') { const a = at2(mp.x, mp.y + .12, .14); return ph === 'more' ? { kind: 'rub', w: 92, ...inView({ x: a.x, y: a.y }) } : { kind: 'drag', open: true, lift: .1, ...inView(a), to: { x: clamp(a.x + u1 * .3, 40, W - 40), y: Math.max(70, a.y - u1 * .16) } }; }
  if (ph === 'hearth') return { kind: 'walk', ...inView(at2(stove.mouth(V(0, 0, 0), .55, .5))) };
  if (ph === 'walk') return gt > CUE.reach ? { kind: 'hold', ...inView(at2(goose.G.getWorldPosition(V(0, 0, 0)).add(V(0, .3, 0)))) } : soft_ ? { kind: 'tap', x: W / 2, y: H * .6 } : { kind: 'walk', x: W / 2, y: H * .66 };
  if (ph === 'light') { const a = at2(mp); return { kind: 'drag', open: true, lift: .35, ...inView(a), to: { x: clamp(a.x + (a.x > W / 2 ? -1 : 1) * u1 * .3, 40, W - 40), y: clamp(a.y - u1 * .3, 70, H - 70) } }; }
  if (ph === 'brush') return { kind: 'rub', ...inView(at2(dawn.top?.() || girl.G.getWorldPosition(V(0, 0, 0)).add(V(0, 1.5, 0)))) };
  if (ph === 'after') return { kind: 'tap', ...inView(at2(girl.G.getWorldPosition(V(0, 0, 0)).add(V(.55, .95, .3)))) };
  if (/^按住/.test(s)) return { kind: 'hold', ...inView(at2(mp)) };
  return { kind: 'tap', x: W / 2, y: H * .6 };
}
/* 按着的时候，光环跟着走到几成 */ const heldPart = () => kind === 'desk' && ph === 'gate' && dK > 0 && dK < .5 ? { kind: 'walk', p: dK / .5, ...at2(0, .3, .1) } : ph === 'hearth' && wK > 0 && wK < .5 ? { kind: 'walk', p: wK / .5, ...inView(at2(stove.mouth(V(0, 0, 0), .55, .5))) } : null;
function lightUp() { const s = $('hint').hidden ? '' : $('hint').textContent, c = started && !paused ? cueFor(s) || heldPart() : null; $('hint').classList.toggle('lit-only', !!c); guide.show(c ? { ...c, down: ptr.d, say: c.kind === 'next' ? '' : s } : null); }
const hint = s => { if ($('hint').hidden === !s && $('hint').textContent === (s || '')) return; $('hint').hidden = !s; $('hint').textContent = s || ''; $('hint').style.pointerEvents = s && s.startsWith('按住') && ph !== 'strike' ? 'none' : ''; }; /* 要“按住”的时候，按在字上也算数 */

/* ───────── 状态 ───────── */
/* 你帮过她什么：故事不会因此改变，但会留下痕迹 */
const help = { shoe: false, snow: 0 }; let bare = false, pick = 0, guard = 0, spare = 0, kK = 0, brushT = 0, press = 0, lookK = 0;
let dK = 0, dC = 0, dF = 0, dStep = 0, mute = false, arrive = false, gK = 0, gCall = 0, strikes = 0, hugged = false, autoT = 0, lastS = -9, treeF = 6, sd = 0, sv = 0, sz = LANE, stepN = 0, wK = 0, frost = 0, fadeT = 0, kind = 'desk', cv_ = 0, dip = 0, treeLit = 0, autoA = 0, chimeT = 0, ph = 'load', pt_ = 0, Tm = 0, u = 0, vel = 0, reachK = 0, heat = 0, hot = 0, burn = 0, roomOn = 0, die = 0, black = 0, soft_ = false, tw = 0, frame12 = 0, idle = 0, crouch = 0, reachH = 0, gt = 0, lastStep = 0, cue = 0;
const look = { x: 0, y: 0, tx: 0, ty: 0 }, ptr = { d: false, x: 0, y: 0, t: 0, id: 0, held: 0 }; let acc = 0;
const mp = V(.4, 1.3, .32), mq = new THREE.Quaternion(), ray = new THREE.Raycaster(), wallPlane = new THREE.Plane(V(0, 0, 1), -.12);
const go = p => { ph = p; pt_ = 0; };
function onWall(x, y) { ray.setFromCamera(new THREE.Vector2(x / W * 2 - 1, 1 - y / H * 2), cam); const o = V(0, 0, 0); return ray.ray.intersectPlane(wallPlane, o) ? o : null; }
function ignite() {
  if (ph !== 'strike') return;
  if (kind === 'stove') { go('swell'); heat = 1; S.lit(); say(''); hint(''); idle = 0; for (let i = 0; i < 22; i++) puff('spark', mp, V((Math.random() - .5) * 2.4, Math.random() * 2, Math.random() * 1.6)); return; }
  if (kind === 'granny') { go('meet'); heat = 1; S.lit(); S.lullaby(); say(''); hint(''); idle = 0; for (let i = 0; i < 22; i++) puff('spark', mp, V((Math.random() - .5) * 2.4, Math.random() * 2, Math.random() * 1.6)); return; }
  if (kind === 'tree') { go('grow'); heat = 1; S.lit(); S.grow(); say(''); hint(''); idle = 0; for (let i = 0; i < 22; i++) puff('spark', mp, V((Math.random() - .5) * 2.4, Math.random() * 2, Math.random() * 1.6)); return; }
  go('open'); wall.uC.value.set(clamp(mp.x, -.1, 1.1), clamp(mp.y, 1.25, 1.75)); aim(); layoutWords(); heat = 1; S.lit(); say('wall'); hint(''); idle = 0;
  for (let i = 0; i < 22; i++) puff('spark', mp, V((Math.random() - .5) * 2.4, Math.random() * 2, Math.random() * 1.6)); if (navigator.userActivation?.hasBeenActive) navigator.vibrate?.(30);
}
function reset() { if (kind === 'desk') { previewStreet(); kind = 'desk'; } if (!mute) Vo.act(ACTS[kind]); if (kind === 'desk') { help.shoe = false; help.snow = 0; } bare = false; pick = guard = spare = lookK = 0; sd = sv = wK = stepN = 0; sz = LANE; sit(0); town.reset(); town.wiper.hold = false; town.wiper.z = 2.75; moon.target.position.set(.4, .6, 0); snow.material.uniforms.cx.value = 0; post.fx.flood = 0; cv_ = treeLit = autoA = gK = gCall = strikes = autoT = 0; lastS = -9; black = 0; hugged = false; tree.reset(); gran.left(gran.total); gran.stand.visible = true; gran.hug.visible = gran.feet.visible = false; gran.uni.uGold.value = 0; gran.root.scale.setScalar(1.1); if (kind === 'granny') { tree.chart(flyP, asp); tree.stars(); } else tree.chart(treeP[2], asp); dawnOn(kind === 'dawn'); go('strike'); u = vel = die = burn = crouch = reachH = gt = lastStep = cue = 0; hand.visible = false; wall.uR.value = -1; match.head.visible = true; match.stick.scale.y = 1; match.stick.position.y = 0; match.burnt.visible = false; say({ street: '', stove: 'h0', goose: 'before', tree: 'third', granny: 'fourth', dawn: '', desk: '' }[kind]); hint('按住，在墙上划一下'); acc = 0; look.tx = look.ty = 0; if (kind === 'dawn') { go('still'); hint(''); black = 1; gran.left(0); gran.threads.visible = false; reachK = 0; S.morning(); } if (kind === 'street') { go('title'); hint(''); black = arrive ? 0 : 1; frost = 0; if (!mute) { S.cold(); if (!arrive) S.opening(); } } if (kind === 'desk') { go('rest'); hint(''); black = 1; dK = dC = dF = dStep = 0; deskO = deskU = 0; desk.gift.visible = false; desk.set(0, 0, 0); post.fx.page = 0; S.room(); } }

function update(dt) {
  Vo.tick(dt); Tm += dt; pt_ += pace(dt); idle += dt;
  /* 十二格每秒：只有"手工摆出来"的东西一格一格动，镜头保持顺滑 */
  const step = Math.floor(Tm * 12) !== frame12; if (step) frame12 = Math.floor(Tm * 12);
  if (kind === 'tree') treePhases(dt, step);
  if (kind === 'granny') grannyPhases(dt, step);
  if (kind === 'dawn') dawnPhases(dt, step);
  if (kind === 'street') streetPhases(dt, step);
  if (kind === 'stove') stovePhases(dt, step);
  if (kind === 'desk') deskPhases(dt, step); else if (post.fx.page > 0) post.fx.page = Math.max(0, post.fx.page - dt / .9);
  askRead();
  if (fadeT > 0) { fadeT -= dt; black = smooth(0, 1.3, fadeT); }
  iceOver(dt);
  if (ph === 'open') { wall.uR.value = mix(-.75, 3.3, smooth(.5, 6.2, pt_)); if (pt_ > 3.6) { go('walk'); wall.t0 = 3.6; idle = 0; hint(soft_ ? '轻点，进屋去' : '按住，走进去'); } }
  if (ph === 'walk') { const rd = Vo.unread();
    wall.uR.value = mix(-.75, 3.3, smooth(.5, 6.2, pt_ + 3.6));
    if (soft_) { if (!rd && (ptr.held > 0 && !tw || pt_ > 9 && !tw)) tw = .001; if (tw) { tw += dt; black = tw < 1.1 ? smooth(0, 1, tw) : 1 - smooth(1.4, 2.8, tw); if (tw > 1.2) u = 1; if (tw > 2.8) { tw = 0; black = 0; } } }
    else { const hold = rd ? 0 : ptr.d ? 1 : idle > 4 ? .5 : 0, lim = mix(.34, 1, smooth(1.6, 2.5, wall.uR.value)); vel += (hold * .155 - vel) * Math.min(1, dt * 1.5); const near = smooth(1.0, .86, u) * .85 + .15; u = Math.min(u + vel * near * dt, Math.max(u, lim)); }
    if (u > .22 && !rd) hint(''); if (u > .68) want.wall = 0;
    if (u > .985) { u = 1; if (!tw) { go('in'); vel = 0; say('room'); hint(''); } }
  }
  if (ph === 'in') {
    gt = pt_; if (soft_) { const a = CUE.land2 + .1; crouch = +(gt > a + .8); black = gt < a + .8 ? smooth(a, a + .75, gt) : 1 - smooth(a + .85, a + 1.7, gt); } else crouch = smooth(CUE.crouch2 - .5, CUE.walk + 1.2, gt);
    if (gt > CUE.jump1 && want.room) want.room = 0; if (gt > CUE.land2 + .4 && !want.goose && gt < CUE.near) say('goose'); if (gt > CUE.jump1 - .1 && Vo.voiced()) Vo.speak('goose');
    if (gt > CUE.walk && !ptr.d) { look.tx *= 1 - dt * .8; look.ty *= 1 - dt * .8; }
    if (gt > CUE.reach && !Vo.unread()) { hint(reachH < .5 ? '按住，伸出手' : ''); reachH = clamp(reachH + (ptr.d ? .42 : -.3) * dt); if (reachH > .5) { want.goose = 0; Vo.finish(); } }
    /* 就在快要碰到的时候 */
    if (Vo.done(.3) && ((gt > CUE.near + .55 && reachH > .93) || gt > CUE.near + 5.2)) { go('out'); say(''); hint(''); }
  }
  if (ph === 'open' || ph === 'walk') gt = 0;
  if (ph === 'out') {
    die = smooth(0, 2.0, pt_); if (pt_ > 1.15 && match.flame.material.uniforms.on.value > .01 && !match.dead) { match.dead = true; S.out(); for (let i = 0; i < 9; i++) setTimeout(() => puff('smoke', match.G.position, V((Math.random() - .5) * .1, .28, 0)), i * 130); }
    if (soft_) { black = pt_ < 3 ? smooth(1.6, 2.8, pt_) : 1 - smooth(3.6, 5.4, pt_); if (pt_ > 3) { u = 0; wall.uR.value = -1; } }
    else { const k = smooth(1.3, 4.7, pt_); u = Math.min(u, 1 - k); wall.uR.value = mix(-.8, 3.3, smooth(.02, .42, u)); }
    reachH = Math.max(0, reachH - (pt_ > 1.3 ? dt * .9 : 0)); crouch = soft_ ? +(pt_ < 3) : Math.min(crouch, 1 - smooth(1.4, 3.2, pt_));
    look.tx = look.ty = 0; if (pt_ > (soft_ ? 5 : 5.6)) { u = 0; wall.uR.value = -1; go('after'); idle = 0; say('after'); S.cold(); }
  }
  if (held) { if (!lacking(held.k)) { const f = held.again; held = null; rush = false; hint(''); f(); return; } else hint('后面的正在赶来……'); }
  if (!held && ph === 'after' && pt_ > (kind === 'goose' ? 5 : 1.5) && Vo.done(.6)) hint(kind === 'desk' ? link ? '轻点，放回书架' : '再翻开一次' : '再划一根');
  if (ph !== 'out') match.dead = ph === 'after' || OUT.has(ph);

  /* 光 */
  const lit = ph === 'open' || ph === 'walk' || ph === 'in' || ph === 'swell' || ph === 'hearth' || ph === 'grow' || ph === 'light' || ph === 'blaze' || ph === 'meet' || ph === 'more' || ph === 'dazzle' || (ph === 'out' && !match.dead); heat = Math.max(0, heat - dt * 1.8);
  if (ph === 'open') burn = pt_ / 3.6 * .12; if (ph === 'walk') burn = Math.max(burn, .12 + .33 * u); if (ph === 'in') burn = Math.min(1, Math.max(burn, .45) + dt * .55 / (CUE.near + 1.5));
  const weak = ph === 'in' ? 1 - .5 * smooth(CUE.near - 3, CUE.near + 1.5, pt_) : ph === 'out' ? .55 : ph === 'blaze' ? 1 - .55 * smooth(1.2, 3.2, pt_) : ph === 'meet' ? 1 - .62 * smooth(13, 18, pt_) : ph === 'more' ? .34 + .5 * heat : 1, fk = 1 + .09 * noise(Tm * 7, 1) + .05 * noise(Tm * 19, 4) + (ph === 'in' && pt_ > CUE.near - 2.5 ? .25 * noise(Tm * 11, 8) : 0);
  hot += ((lit ? weak : 0) - hot) * Math.min(1, dt * (lit ? 5 : 16));
  const openK = smooth(0, 2.4, wall.uR.value); roomOn = openK; const inn = smooth(.42, .8, u), alive = 1 - die;
  const fl = match.flame.material.uniforms; fl.t.value += dt; fl.on.value = hot * (1 + heat * .8); fl.lean.value += (clamp(-look.vx * .8 || 0, -.6, .6) - fl.lean.value) * Math.min(1, dt * 5);
  fire.intensity = (6.2 * hot + heat * 14) * fk * mix(1, mix(.32, 1.15, crouch), inn); wall.uGlow.value = openK * alive * 1.2 + heat * .3; wall.uT.value = frame12 * .11;
  fire.color.set('#ffa35c').lerp(warmer, crouch);
  const rk = Math.max(openK, inn) * (.25 + .75 * smooth(0, .45, openK)); const br = (a, s) => 1 + a * noise(Tm * 5, s);
  lamp.intensity = 13.5 * rk * (1 - smooth(.35, .95, die)) * br(.08, 3); table.intensity = 8 * rk * (1 - smooth(.2, .7, die)) * br(.14, 9); shelf.intensity = 3.6 * rk * (1 - smooth(0, .4, die)) * br(.14, 15); doorway.intensity = 3.2 * rk * (1 - smooth(.5, 1, die));
  hemi.intensity = mix(.5, .16, inn * alive) * (ph === 'out' ? mix(1, .5, die) : 1); hemi.color.set('#5f86ad').lerp(new THREE.Color('#c98a55'), inn * alive); moon.intensity = 1.7 * (1 - smooth(.5, .78, u));
  for (const { f, far } of room.flames) { f.material.uniforms.t.value += dt; f.material.uniforms.on.value = rk > .01 ? (1 - smooth(far * 1.1, far * 1.1 + .22, die)) * .95 : 0; }
  room.pend.rotation.z = Math.sin(Math.floor(Tm * 12) / 12 * Math.PI) * .13;
  if (kind === 'goose' && ph !== 'out' && ph !== 'after' && ph !== 'strike') S.inside(Math.max(openK * .35, inn));

  /* 烤鹅：同样一格一格地演 */
  if (step && goose.G.visible) {
    const g = goose.pose(ph === 'out' || ph === 'after' ? gt : Math.floor(gt * 12) / 12, { reach: reachH, look: -look.x }); const rolling = plum.roll(gt);
    if (ph === 'in') {
      if (g.step !== lastStep && gt > CUE.walk && gt < CUE.near) { lastStep = g.step; S.pat(); }
      const beats = [[CUE.wake + 1.98, () => S.honk(1)], [CUE.jump1, () => S.flap()], [CUE.jump1 + .06, () => S.clink()], [CUE.land1, () => S.thud(.5)], [CUE.jump2, () => { S.honk(1.18); S.flap(); }], [CUE.land2, () => S.thud(1)], [CUE.near - .5, () => S.honk(.86)]]; while (cue < beats.length && gt >= beats[cue][0]) beats[cue++][1]();
    }
    if (die < .3 && u > .15 && frame12 % (g.steam > .6 ? 5 : 11) === 0) puff('steam', g.pos.clone().add(V((Math.random() - .5) * .28, .36, (Math.random() - .5) * .1)), V((Math.random() - .5) * .04, .17 + Math.random() * .06, 0));
  }

  /* 布偶 */
  if (kind === 'dawn') { girl.pose(0); girl.head.rotation.set(.2, -.3, .2); girl.body.rotation.z = .02; girl.body.scale.set(1, 1, 1); } /* 只有这一幕，她一动不动 */
  else if (step && kind !== 'street' && kind !== 'desk') { reachK += ((lit && ph !== 'strike' ? 1 : 0) - reachK) * .22; girl.pose(reachK); const j = () => (Math.random() - .5) * .006, b = Math.sin(frame12 / 12 * 2.1); girl.head.rotation.set(mix(.2, -.13, reachK) + b * .012 + j(), mix(-.12, ph === 'hearth' ? -.3 : .34, reachK) + j(), mix(.06, -.05, reachK) + j()); girl.body.scale.set(1 + b * .004, 1 + b * .008, 1); girl.body.rotation.z = j() * .5;
    if (frame12 % 34 === 0 && u < .4) { const p = V(0, .1, .36).applyMatrix4(girl.head.matrixWorld); for (let i = 0; i < 3; i++) puff('breath', p, V(.16 + Math.random() * .1, .07, -.02)); } }

  /* 镜头 */
  const q = kind === 'desk' ? (dF > 0 ? blend([deskP[1], deskP[3]], dF) : blend(deskP, dC)) : kind === 'street' ? streetPose() : kind === 'stove' ? (ph === 'chill' && !soft_ ? blend([stoveP[4], stoveP[0]], chillP) : blend(ph === 'chill' ? [stoveP[3], stoveP[0]] : stoveP, cv_)) : kind === 'dawn' ? (kK > 0 ? blend([blend(dawnP, cv_), keptP()], smooth(0, 1, kK)) : blend(dawnP, cv_)) : kind === 'tree' ? treePose(cv_) : kind === 'granny' ? granPose() : pose(u, crouch), sway = soft_ ? 0 : kind === 'desk' ? smooth(.5, 1, Math.abs(dC - 2)) : 1; look.x += (look.tx - look.x) * Math.min(1, dt * 3.5); look.y += (look.ty - look.y) * Math.min(1, dt * 3.5);
  cam.position.copy(q.p).add(V(noise(Tm * .32, 2) * .035, noise(Tm * .27, 7) * .025 + Math.sin(u * 34) * .012 * smooth(.05, .3, u) * smooth(1, .8, u), 0).multiplyScalar(sway)); cam.up.set(0, 1, 0); cam.lookAt(q.l); const inTree = kind === 'tree' ? smooth(.4, 1, cv_) * smooth(1.6, 1, cv_) : 0; cam.rotateY(-look.x * mix(mix(.12, .78, inn), .12, inTree)); cam.rotateX(-look.y * mix(mix(.06, .3, inn), .34, inTree)); if (Math.abs(cam.fov - q.fov) > .01) { cam.fov = q.fov; cam.updateProjectionMatrix(); } cam.updateMatrixWorld(); hud.matrix.multiplyMatrices(cam.matrixWorld, flyInv); hud.matrixWorldNeedsUpdate = true; hudW.matrix.multiplyMatrices(cam.matrixWorld, walkInv); hudW.matrixWorldNeedsUpdate = true;

  /* 你的手 */
  hand.visible = reachH > .01 && u > .6; hand.userData.long.visible = false; if (hand.visible) { const e = smooth(0, 1, reachH), from = V(tall ? -.12 : -.3, -.5, -.3).applyMatrix4(cam.matrixWorld), dir = goose.state.beak.clone().sub(from).normalize(), tip = goose.state.beak.clone().addScaledVector(dir, -.14 - .015 * Math.sin(Tm * 2)); hand.position.copy(from).lerp(tip, e); hand.lookAt(hand.position.clone().add(dir)); hand.rotateZ(.35); hand.scale.setScalar(.92); }

  if (kind === 'granny' && guard > .01 && ph !== 'strike') { hand.visible = hand.userData.long.visible = true; const e = smooth(0, 1, guard), z = V(-.3, .62, -.72).normalize(), y_ = V(-.72, -.3, -.45), x_ = V(0, 0, 0).crossVectors(y_, z).normalize(); y_.crossVectors(z, x_).normalize(); hand.matrix.makeBasis(x_, y_, z); hand.quaternion.setFromRotationMatrix(hand.matrix); hand.position.copy(mp).add(V(mix(.8, .23, e), mix(-.8, -.04, e) + .006 * Math.sin(Tm * 2), .16)); hand.scale.setScalar(3.1); }

  /* 火柴：先在墙上划，再被拿到镜头前面 */
  const holdPos = V(tall ? .17 : .34, tall ? -.27 : -.22, -1.02).applyMatrix4(cam.matrixWorld), carry = ph === 'strike' ? 0 : ph === 'open' ? smooth(.5, 2.6, pt_) : 1;
  if (ph === 'strike' && !ptr.d) { const k = (Tm % 3) / 3, e = smooth(0, .5, k); mp.set(mix(.05, .95, e), mix(1.05, 1.5, e), .2 + .3 * smooth(.5, .7, k)); }
  match.G.visible = kind !== 'dawn' && kind !== 'street' && kind !== 'desk' && ph !== 'after' && !(ph === 'out' && u < .5 && pt_ > 3.2); match.G.position.copy(mp).lerp(holdPos, carry); const s = mix(.55, .23, carry); match.G.scale.setScalar(s); mq.copy(cam.quaternion).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(mix(.5, .28, carry), 0, mix(.45, .2, carry)))); match.G.quaternion.copy(mq);
  const cut = clamp(burn) * .62; match.stick.scale.y = 1 - cut; match.burnt.visible = burn > .03; match.head.scale.setScalar(burn > .03 ? .82 : 1); if (burn > .03) match.head.material = M.char; else match.head.material = M.red;
  if (kind === 'tree' && ph !== 'strike') { const k = smooth(0, 2.2, ph === 'grow' ? pt_ : 9); match.G.visible = lit || ph === 'snuff'; match.G.position.copy(mp); match.G.scale.setScalar(mix(.55, .36, k)); }
  if (kind === 'stove' && ph !== 'strike') { match.G.visible = ph === 'swell'; match.G.position.copy(mp); match.G.scale.setScalar(.5); }
  if (kind === 'granny' && ph !== 'strike') { match.G.visible = ph === 'meet' || ph === 'more' || (ph === 'dazzle' && pt_ < .8); match.G.position.copy(mp); match.G.scale.setScalar(.46); }
  /* 打光：火柴在镜头前，但照亮布偶的光放在她和墙之间 */
  fire.position.copy(match.G.position).add(V(0, .12, 0)); fire.position.z = Math.max(fire.position.z, ph === 'strike' || ph === 'open' ? .6 : -9); fire.position.lerp(V(.35, 1.35, 1.75), carry * smooth(.42, .12, u)); if (u > .4) fire.position.addScaledVector(cam.getWorldDirection(V(0, 0, 0)), .15); if (crouch > 0) fire.position.lerp(V(.62, 1.35, -.75), crouch);
  if (kind === 'tree' && ph !== 'strike') { fire.position.copy(mp).addScaledVector(V(0, 0, 0).subVectors(cam.position, mp).normalize(), .75).add(V(0, .12, 0)); fire.intensity = (4.4 * hot + heat * 10) * fk; }
  if (kind === 'granny' && ph !== 'strike') { fire.position.copy(mp).add(V(0, .12, 0)).lerp(V(-.25, 1.75, 3.0), ph === 'more' ? .55 : mix(.8, .12, guard)); fire.intensity = (5 * hot + heat * 11) * fk * mix(1, .7, guard); }
  if (kind === 'stove' && ph !== 'strike') stoveLight(fk);
  if (kind === 'street') streetLight();
  if (kind === 'dawn') dawnLight();
  if (kind === 'desk') { desk.shine.step(dt, H); deskLight(); }
  snow.material.uniforms.t.value = soft_ ? 0 : Tm; snow.material.uniforms.f.value.copy(fire.position); snow.material.uniforms.fi.value = hot; if (kind === 'granny') { const c = smooth(.1, 1, cv_); moon.intensity = mix(1.7, .75, c); hemi.intensity = mix(.5, .32, c); snow.material.uniforms.fi.value = hot * (1 - .6 * c); } if (kind === 'tree') { const n = smooth(.1, 1, cv_) * smooth(2, 1.4, cv_) ; moon.intensity = 1.7 * (1 - .72 * smooth(.1, 1, cv_)); hemi.intensity = mix(.5, .3, smooth(.1, 1, cv_)); snow.material.uniforms.fi.value = hot * (1 - .75 * n); } snow.visible = kind !== 'dawn' && kind !== 'desk' && u < .72 && !(ph === 'fly' && pt_ > 7.5) && !(kind === 'tree' && cv_ > 1.75); /* 抬头看星星的时候，雪停了 */ snow.material.uniforms.k.value = snowK * (kind === 'tree' ? smooth(1.75, 1.1, cv_) : ph === 'fly' ? smooth(7.4, 3, pt_) : 1); girl.G.visible = u < .6 && !hugged && kind !== 'street' && kind !== 'desk';
  for (const d of dust) if (d.life > 0) { d.life -= dt; d.age += dt; const k = d.life / d.max; d.position.addScaledVector(d.v, dt); if (d.kind === 'spark') d.v.y -= 4 * dt; d.quaternion.copy(cam.quaternion); d.scale.setScalar(d.kind === 'mote' ? .085 * Math.sin(k * Math.PI) + .004 : d.kind === 'flake' ? .022 : d.kind === 'glint' ? .05 * Math.sin(k * Math.PI) + .004 : d.kind === 'spark' ? .022 * k + .006 : d.kind === 'smoke' ? .03 + d.age * .1 : .07 + d.age * .16); d.material.opacity = d.kind === 'spark' || d.kind === 'glint' ? k : d.kind === 'mote' || d.kind === 'flake' ? .8 * Math.sin(k * Math.PI) : k * smooth(0, .3, d.age) * (d.kind === 'smoke' ? .4 : d.kind === 'steam' ? .11 : .22); if (d.life <= 0) d.visible = false; }

  /* 字：火光照着它，进屋时从身边掠过 */
  const busy = k => Object.keys(show).some(o => o !== k && !want[o] && show[o] > .03);
  for (const k in show) { show[k] += ((want[k] && !busy(k) ? 1 : 0) - show[k]) * Math.min(1, dt * (want[k] ? 1.1 : 2.6)); text[k]?.forEach((o, i) => { const a = clamp(show[k] * (1 + i * .5) - i * .5), near = o.userData.hud ? 1 : smooth(.5, 1.5, o.position.distanceTo(cam.position)); o.material.opacity = a * near; const wm = COOL.has(k) ? 0 : 1; o.material.color.setRGB(mix(.62, 1.25, wm) * (wm ? fk : 1), mix(.70, .90, wm) * (wm ? fk : 1), mix(.78, .55, wm)); o.visible = o.material.opacity > .004; }); }

  stageSet(kind === 'desk' ? 8 : kind === 'street' ? 6 : kind === 'stove' ? (ph === 'hearth' || (ph === 'chill' && pt_ < .12) ? 7 : ph === 'swell' ? 3.5 : 0) : kind === 'dawn' ? 5 : kind !== 'goose' ? (ph === 'strike' || ph === 'after' ? 0 : kind === 'tree' ? 3 : 4) : u > .8 ? 2 : u > .001 || wall.uR.value > -.7 ? 1 : 0); moon.shadow.autoUpdate = false; if (moonDirty > 0 || (step && u < .6 && (kind === 'goose' || kind === 'desk' || kind === 'street' || kind === 'stove' || ph === 'grow' || ph === 'snuff' || (kind === 'dawn') || (kind === 'granny' && ph !== 'strike' && frame12 % 2 === 0 && !(ph === 'fly' && pt_ > 12))))) { moon.shadow.needsUpdate = true; moonDirty--; }
  lamp.shadow.autoUpdate = false; if (moonDirty > 0 || (step && wall.uR.value > -.6 && (wall.uR.value < 3.29 || (inn > .1 && die < .95)))) lamp.shadow.needsUpdate = true; fire.shadow.autoUpdate = false; if (kind === 'desk' ? step : hot > .02 && (step || carry < 1)) fire.shadow.needsUpdate = true;
}
const warmer = new THREE.Color('#ffc796'), COOL = new Set(['before', 'after', 'third', 'gone', 'rise', 'fall', 'tell']), OUT = new Set(['chill', 'brush', 'kept', 'still', 'dead', 'sun', 'crowd', 'secret', 'end', 'rise', 'sky', 'fall', 'tell', 'down']); for (const k of ['fourth', 'more', 'd1', 'd2', 's0', 's1', 's2', 's3', 's4', 's5', 's6', 'h0', 'h3']) COOL.add(k);

/* ───────── 圣诞树这一幕 ─────────
   grow 长出来 → light 点蜡烛 → blaze 全亮 → snuff 火柴灭 → rise 烛光升空 → sky / fall / tell → down 回到墙角 */
const target = V(0, 0, 0);
/* 镜头从 a 机位移到 b；柔和模式改为黑场切换 */
function shift(a, b, t0, t1) { if (soft_) { const m = (t0 + t1) / 2; cv_ = pt_ > m ? b : a; black = Math.max(0, 1 - Math.abs(pt_ - m) / .9 + .25); black = clamp(black); } else cv_ = mix(a, b, smooth(t0, t1, pt_)); }
const tapOn = (wait, next, auto) => { if (pt_ < wait) return; if (!Vo.voiced()) return hint(READ); if (!Vo.done(.4)) return; hint('轻点，继续'); if (Vo.done(ph === 'dead' ? 4.5 : 2.6)) next(); }; /* 听故事时，读完停一停就自己往下讲 */
const showTell = () => { if (!$('tell').hidden) pointOut($('tell'), Vo.voiced() ? '想自己读，点这里' : '想听故事，点这里'); };
function advance() { if (pt_ < (ph === 'rest' ? 1.2 : 2.5)) return; if (ph === 'corner' && pt_ > 4.5 && holdFor('stove', advance)) return; skip = true; if (ph === 'rest') { desk.shine.pop(); setTimeout(showTell, 900); go('leaf'); hint(''); say(''); Vo.speak('s0'); } else if (ph === 'title' && pt_ > 3.4) { go('lower'); hint(''); say(''); } else if (ph === 'corner' && pt_ > 4.5) { go('wipe'); hint(''); say(''); } else if (ph === 'sky') { go('fall'); hint(''); say(''); } else if (ph === 'fall' && pt_ > 4.5) { go('tell'); hint(''); say('tell'); } else if (ph === 'tell' && pt_ > 4) { go('down'); hint(''); say(''); } else if (ph === 'hug' && pt_ > 4) { go('fly'); hint(''); say(''); S.fly(); } else if (ph === 'still' && pt_ > 8.5) { go('dead'); hint(''); say('d2'); } else if (ph === 'dead' && pt_ > 4) { go('sun'); hint(''); say(''); S.bells(); } else if (ph === 'sun' && pt_ > 8) { go('brush'); idle = 0; hint(''); say(''); } else if (ph === 'crowd' && pt_ > 7.5 && help.shoe) { go('kept'); hint(''); say(''); } else if ((ph === 'crowd' && pt_ > 7.5) || (ph === 'kept' && pt_ > 5)) { go('secret'); hint(''); say(''); S.steps(); } else if (ph === 'secret' && pt_ > 10) { go('end'); hint(''); say(''); S.ending(); } skip = false; }
function treePhases(dt, step) {
  const uG = tree.uni.uG, uF = tree.uni.uF, f = tree.frac; tree.time(Tm);
  if (ph === 'grow') {
    shift(0, 1, .9, 6.2); if (step) uG.value = smooth(.4, 6.6, pt_) * 1.12; burn = .12 * smooth(0, 6, pt_); if (pt_ > 1.8 && !want.tree) say('tree');
    mp.lerp(target.set(.05, mix(1.1, 1.35, smooth(1, 6, pt_)), 4.15), Math.min(1, dt * 1.4)); if (step && pt_ < 5.6 && frame12 % 3 === 0) puff('breath', V(AT.x + (Math.random() - .5) * 1.2, .15, AT.z + .5), V((Math.random() - .5) * .4, .25, .2));
    if (pt_ > 6.8) { uG.value = 1.12; go('light'); say('light'); idle = 0; }
  }
  if (ph === 'light') {
    if (!ptr.d && idle > 3) { autoA += dt; const k = (autoA * .075) % 1, y = mix(1.15, 5.2, k), a = Math.sin(autoA * .9) * 1.0; target.set(AT.x + Math.sin(a) * (tree.radius(y) + .2), y, AT.z + Math.cos(a) * (tree.radius(y) + .2)); look.ty += (-(y - 2.4) * .22 - look.ty) * Math.min(1, dt * 2); }
    else if (ptr.d) { ray.setFromCamera(new THREE.Vector2(ptr.x / W * 2 - 1, 1 - (ptr.y - 30) / H * 2), cam); tree.aim(ray.ray, target); const ny = ptr.y / H; look.ty = clamp(look.ty + ((ny < .3 ? (.3 - ny) * -3.4 : ny > .72 ? (ny - .72) * 3 : 0)) * dt, -1, .35); }
    mp.lerp(target, Math.min(1, dt * (ptr.d ? 11 : 3)));
    const near = []; for (const c of tree.cand) if (!c.lit && c.p.distanceTo(mp) < (ptr.d ? .66 : .5)) near.push(c);
    for (const c of near.slice(0, 9)) if (Math.random() < dt * (ptr.d ? 22 : 12)) kindle(c);
    /* 点得够多以后，火苗自己会一支传一支 */
    const spread = Math.max(smooth(.25, .7, f), smooth(13, 24, pt_)) * 95; for (let i = 0; i < 3; i++) if (Math.random() < spread * dt / 3) { const src = tree.cand[Math.random() * tree.total | 0]; if (src.lit) { const m = src.mates.find(o => !o.lit); if (m) kindle(m); } else if (f > .93 || pt_ > 22) kindle(src); }
    hint(f < .1 && pt_ > 1.2 ? '拖动火柴，点亮蜡烛' : ''); burn = Math.max(burn, .12 + .6 * Math.max(f, pt_ / 30)); S.inside(.25 + .6 * f);
    if (f > .985 && Vo.done(.2)) { go('blaze'); say('hands'); hint(''); }
  }
  if (ph === 'blaze') { look.ty += (-.12 - look.ty) * dt; look.tx *= 1 - dt; burn = mix(burn, 1, dt * .7); tree.topper(smooth(0, 1.2, pt_) * .9); mp.lerp(target.set(tall ? -.25 : -.1, 1.5 + Math.sin(Tm * 2) * .02, 4.0), Math.min(1, dt * 1.6)); for (const c of tree.cand) if (!c.lit) kindle(c); if (pt_ > 4) { go('snuff'); say(''); S.out(); for (let i = 0; i < 9; i++) setTimeout(() => puff('smoke', mp, V((Math.random() - .5) * .1, .28, 0)), i * 130); } }
  if (ph === 'snuff') { tree.uni.uLive.value = 1 - .93 * smooth(0, .25, pt_); tree.topper(0); if (step) uF.value = smooth(1.1, 3.0, pt_); if (pt_ > 1.5 && !want.gone) say('gone'); look.ty *= 1 - dt * 2; look.tx *= 1 - dt * 2; if (pt_ > 4.2) { go('rise'); uF.value = 1; S.rise(); } }
  if (ph === 'rise') { tree.rise(pt_ * 1.05); shift(1, 2, 1.6, 6.6); if (pt_ > 2) want.gone = 0; if (pt_ > 6.2 && !want.rise) say('rise'); if (pt_ > 8.6) go('sky'); }
  if (ph === 'sky') { cv_ = 2; tree.rise(9 + pt_); tapOn(3.6, advance, 15); }
  if (ph === 'fall') { cv_ = 2; if (!tree.comet.visible && pt_ > .9 && pt_ < 1.1) S.comet(); tree.fall(pt_ - .9, cam); if (pt_ > 2.3 && !want.fall) say('fall'); tapOn(6, advance, 17); }
  if (ph === 'tell') { cv_ = 2; tapOn(6, advance, 20); }
  if (ph === 'down') { shift(2, 0, .5, 4.8); tree.dim(1 - smooth(2.4, 4.4, pt_)); look.tx = look.ty = 0; if (pt_ > 5.2) { cv_ = 0; black = 0; go('after'); idle = 0; S.cold(); } }
  glowLo.position.set(.45, 1.55, 4.1); glowHi.position.set(.8, 3.7, 3.7); sky.material.uniforms.gold.value = 0;
  if (step) tree.step(frame12 / 12);
  /* 光：点亮的蜡烛越多，周围越暖 */
  const up = OUT.has(ph) || ph === 'snuff' ? .1 * smooth(3, 0, ph === 'snuff' ? pt_ : 9) + (ph === 'snuff' ? .12 : 0) : 1; treeLit += (f * up - treeLit) * Math.min(1, dt * (up < 1 ? 12 : 2.5)); const fl = 1 + .06 * noise(frame12 * .8, 3);
  glowLo.intensity = 7.5 * treeLit * fl; glowHi.intensity = 6 * smooth(.25, 1, treeLit) * fl; sky.material.uniforms.k.value = smooth(1.2, 2, cv_);
}
function kindle(c) { if (!tree.light(c)) return; if (Tm - chimeT > .085) { chimeT = Tm; S.chime(c.p.y / TOP); } }
/* ───────── 奶奶这一幕 ─────────
   meet 织出来 → more 脱线，要不停地划 → dazzle 光亮到看不清 → hug 抱住 → fly 飞走 */
function grandStrike() {
  if (ph !== 'more' || Tm - lastS < .95) return; lastS = Tm; /* 一根火柴总要烧一会儿：手再快，也只能一把接一把 */ strikes++; acc = 0; idle = 0; autoT = 0; heat = 1; burn = 0; gK = Math.min(1.08, gK + .27); gran.left(gran.total - 3 * strikes); S.strike(strikes); for (let i = 0; i < 16; i++) puff('spark', mp, V((Math.random() - .5) * 2.2, Math.random() * 2, Math.random() * 1.6)); if (navigator.userActivation?.hasBeenActive) navigator.vibrate?.(24);
  if (strikes >= 7) { go('dazzle'); say(''); hint(''); S.dazzle(); }
}
function grannyPhases(dt, step) {
  const was = gK; tree.time(Tm); sky.material.uniforms.gold.value = 0; sky.material.uniforms.k.value = 0;
  if (ph === 'meet') {
    shift(0, 1, .8, 5.4); gK = smooth(.6, 6.2, pt_) * 1.06; if (pt_ > 14) gK = mix(1.06, .52, smooth(14, 18.6, pt_)); gCall = smooth(9, 11.5, pt_); burn = smooth(0, 18, pt_); mp.lerp(target.set(-.34, 1.3, 2.3), Math.min(1, dt * 1.5)); S.inside(.15 + .75 * gK);
    if (pt_ > 3 && pt_ < 9 && !want.see) say('see'); if (pt_ > 9.4 && !want.call) say('call'); { const can = pt_ > 11.8 && pt_ < 17.6 && spare < 9 && Vo.done(.3); if (can) hint(ptr.d ? '' : '按住，用手护住火苗'); else if (pt_ > 11.8) hint(''); guard += ((can && ptr.d ? 1 : 0) - guard) * Math.min(1, dt * (can ? 4 : 1.6)); } if (pt_ > 18.6) { go('more'); say('more'); hint('快，在墙上不停地划'); acc = 0; idle = 0; }
  }
  if (ph === 'more') {
    gK = Math.max(.25, gK - dt * .17); burn = Math.min(1, burn + dt * .5); S.inside(.1 + .7 * Math.min(1, gK)); if (pt_ > 1.2) hint('快，在墙上不停地划');
    if (!ptr.d) { const k = (Tm % 1.5) / 1.5, e = smooth(0, .55, k); mp.lerp(target.set(mix(-.75, -.1, e), mix(1.35, 1.75, e), .2 + .35 * smooth(.55, .8, k)), Math.min(1, dt * 14)); if (idle > 9) { autoT += dt; if (autoT > 2.2) grandStrike(); } }
  }
  if (ph === 'dazzle') { gK = mix(gK, 1.25, Math.min(1, dt * 3)); if (pt_ > 1.3 && !hugged) { hugged = true; gran.stand.visible = false; gran.hug.visible = true; moonDirty = 3; } if (pt_ > 3.4) { go('hug'); say('bright'); } }
  if (ph === 'hug') { gK = 1.3; tapOn(5, advance, 13); }
  if (ph === 'fly') { gK = 1.3; gran.feet.visible = pt_ > .35; if (step && pt_ > 1.2 && pt_ < 13 && frame12 % 3 === 0) puff('mote', gran.root.position.clone().add(V((Math.random() - .5) * 1.5, .1, (Math.random() - .5) * .8 + .4)), V((Math.random() - .5) * .12, -.32 - Math.random() * .2, 0)); if (pt_ > 1.4 && pt_ < 7 && !want.flyA) say('flyA'); if (pt_ > 8.2 && !want.flyB && pt_ < 13.6) say('flyB'); if (pt_ > 14) want.flyB = 0; black = soft_ ? Math.max(clamp(1.25 - Math.abs(pt_ - 2) / .9), smooth(13.8, 16, pt_)) : smooth(13.8, 16, pt_); if (pt_ > 16.4 && holdFor('dawn', () => { })) { black = 1; pt_ = 16.41; return; } if (pt_ > 16.4) { black = 1; kind = 'dawn'; reset(); return; } }
  /* 布偶、金线 */
  const big = clamp(strikes / 7), held = hugged, r = gran.root; if (step) gran.step(frame12 / 12, gK, gCall, ph === 'more' && heat < .3 ? -1 : (gK - was) / Math.max(.001, dt), mp);
  if (held) { const f = ph === 'fly' ? pt_ : 0; flight(f, r.position); const st = Math.floor(Tm * 12) / 12; r.rotation.set(-.08 * smooth(.5, 2, f) + .56 * smooth(3, 9, f), -.12 + Math.sin(st * .7) * .05 + f * .02, Math.sin(st * .9) * (.012 + .03 * smooth(0, 3, f))); r.position.y += Math.sin(st * 1.1) * .03 * smooth(0, 2, f); r.scale.setScalar(1.24); gran.threads.visible = false; }
  else { r.position.copy(HOME); if (tall) r.position.x -= .12; r.rotation.set(0, -.84, 0); r.scale.setScalar(mix(r.scale.x, 1.1 + .1 * big, Math.min(1, dt * 3))); gran.threads.visible = true; }
  gran.uni.uGold.value = held ? .22 + .1 * smooth(0, 6, ph === 'fly' ? pt_ : 0) : .05 * big;
  const fl = 1 + .05 * noise(frame12 * .8, 3), k = Math.min(1, gK), day = held ? 1 : big, up = r.position; treeLit += (Math.max(k * .55, day) - treeLit) * Math.min(1, dt * 3);
  glowLo.position.set(up.x - 1.0, up.y + 2.1, up.z + 2.3); glowHi.position.set(up.x + 1.15, up.y + 2.95, up.z - .5); glowLo.intensity = (2.2 * k + 5.5 * day + heat * 3) * fl; glowHi.intensity = (1.8 * k + 3.4 * day) * fl;
  const cd = V(0, 0, 0).subVectors(up, cam.position).normalize(), far = ph === 'fly' ? smooth(3, 9, pt_) : 0; halo.position.copy(up).add(V(0, 1.7, 0)).addScaledVector(cd, .9); halo.quaternion.copy(cam.quaternion); halo.scale.setScalar(mix(4.4, 7.5, day) * (1 + heat * .2)); halo.material.opacity = (.12 * k + .3 * day) * fl * (1 - .75 * far);
  tree.flames.visible = ph === 'fly' && pt_ > 1; tree.dim(ph === 'fly' ? smooth(2, 7, pt_) : 0); sky.material.uniforms.k.value = far; sky.material.uniforms.gold.value = ph === 'fly' ? smooth(3.5, 13, pt_) : 0; if (ph === 'after' || ph === 'strike') halo.material.opacity = 0;
}
/* ───────── 新年清晨 ─────────
   still 静 → dead → sun 日出 → crowd 人们的影子 → secret 金线 → end 天空 */
let sunK = 0; const MOON = V(4.2, 8.2, 7.2), skyM = new THREE.Color('#5f86ad');
function dawnOn(v) { dawn.on(v); shoes.visible = v && help.shoe; kK = brushT = 0; if (v) dawn.snowBack(); sunK = 0; sky.material.uniforms.morn.value = +v; moon.position.copy(MOON); moon.color.set('#9dbfe6'); hemi.color.copy(skyM); hemi.groundColor.set(v ? '#8d8f9c' : '#1c2a38'); face.color.set(v ? '#ffd9c4' : '#8fb4dc'); face.intensity = .9; face.position.set(-.35, 1.75, 2.1); moonDirty = 4; }
function sweep(x, y, r) { const l = dawn.brush(cam, x, y, asp, r); l.forEach((p, i) => { if (i % 7 === 0) puff('flake', p, V((Math.random() - .3) * .3, -.12 - Math.random() * .2, .18)); }); return l.length; }
function dawnPhases(dt, step) {
  const t12 = frame12 / 12;
  if (ph === 'still') { cv_ = 0; black = 1 - smooth(2.4, 6.2, pt_); if (pt_ > 6.6 && !want.d1) say('d1'); tapOn(11, advance, 22); }
  if (ph === 'dead') tapOn(4.6, advance, 16);
  if (ph === 'sun') { shift(0, 1, .4, 9); if (soft_ && pt_ > 6.5) black = 0; sunK = smooth(.6, 8.5, pt_); if (pt_ > 5.4 && !want.d3) say('d3'); tapOn(9.5, advance, 22); }
  /* 轻轻拂去她头上的雪 */
  if (ph === 'brush') { cv_ = 1; sunK = 1; const b = dawn.brushed; if (brushT) { brushT += dt; hint(''); if (step && b < 1) dawn.drop(.16).forEach((p, i) => { if (i % 9 === 0) puff('flake', p, V((Math.random() - .3) * .3, -.12 - Math.random() * .2, .18)); }); if (brushT > 1.8) { help.snow = 1; go('crowd'); S.steps(); } } else { hint(b < .12 ? '轻轻拂去她头上的雪' : ''); if (b > .62) brushT = .001; else if (idle > (b > .05 ? 6 : 11) && !ptr.d) { help.snow = b; go('crowd'); hint(''); S.steps(); } } }
  if (ph === 'kept') { cv_ = 1; if (step) dawn.people(1, 0, t12); kK = soft_ ? 0 : smooth(.2, 3.4, pt_); if (pt_ > 2.2 && !want.k1) say('k1'); tapOn(5.4, advance, 15); }
  if (ph === 'secret') kK = Math.max(0, kK - dt / 2.4);
  if (ph === 'crowd') { cv_ = 1; if (step) dawn.people(clamp(pt_ / 5), 0, t12); if (pt_ > 4.4 && !want.d4) say('d4'); tapOn(8.5, advance, 18); }
  if (ph === 'secret') { shift(1, 2, 2.6, 9.2); if (step) dawn.people(1, clamp(pt_ / 4.4), t12); const g = smooth(6.5, 10, pt_); dawn.gold.emissiveIntensity = .2 + g * (.55 + .25 * Math.sin(pt_ * 1.7)); if (pt_ > 7.4 && !want.d5) say('d5'); if (step && pt_ > 8 && frame12 % 5 === 0) puff('glint', dawn.spark(((pt_ - 8) * .22) % 1.15, V(0, 0, 0)), V(0, .02, 0)); tapOn(13, advance, 26); }
  if (ph === 'end') { shift(2, 4, .6, 9.5); if (pt_ > 8 && pt_ < 11.6 && !want.dend) say('dend'); if (pt_ > 11.6) want.dend = 0; if (soft_ && pt_ > 11.8) black = smooth(11.8, 12.8, pt_); if (pt_ > 13) return leaveBook(); }
  if (ph === 'after') cv_ = 4;
  look.tx = look.ty = 0;
}
/* 太阳从很低的地方慢慢升起，先照到墙，再照到她 */
function dawnLight() { if (ph === 'still' || ph === 'dead') sunK = 0; moon.position.set(8.4, mix(2.0, 5.2, sunK), 6.6); moon.color.set('#ffb48a').lerp(new THREE.Color('#ffe2bd'), sunK); moon.intensity = 3.6 * smooth(0, .8, sunK); hemi.color.set('#b9cbe2'); hemi.intensity = mix(2.3, 1.7, sunK); face.intensity = .5 + .8 * sunK; fire.intensity = 0; }
function takeShoes() { if (ph !== 'slipper' || pick) return; help.shoe = true; pick = .001; town.lost.forEach(o => { o.userData.at = o.position.clone(); }); S.lift(); }
/* 点得离拖鞋够近，就算点中了 */
function tapShoes(x, y) { const r = Math.max(70, Math.min(W, H) * .13); if (town.lost.some(o => { const p = o.position.clone().project(cam); return Math.hypot((p.x * .5 + .5) * W - x, (.5 - p.y * .5) * H - y) < r; })) takeShoes(); }
/* ───────── 书桌 ─────────
   rest 合着的书 → leaf 翻开、纸街立起来 → gate 按住，走进书里 → （整本书） → back 从画里退出来，书合上 */
const pic = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false }); pic.texture.generateMipmaps = false;
/* 把此刻的画面拍成书里的一张画 */
function snap() { const c = R.domElement; pic.setSize(c.width, c.height); words.visible = false; const p = post.fx.page; post.fx.page = 0; post.fx.to = pic; draw(); post.fx.to = null; post.fx.page = p; words.visible = true; post.fx.pic = desk.pic.t.value = pic.texture; }
function previewStreet() { mute = arrive = true; kind = 'street'; reset(); update(1 / 30); black = 0; snap(); arrive = false; mute = false; }
function leaveBook() { black = 0; if (!soft_) snap(); kind = 'desk'; desk.shine.off(); go('back'); hint(''); say(''); idle = 0; dawnOn(false); desk.gift.visible = true; desk.melt(0, help.snow); dC = 2; dStep = 0; post.fx.page = 1; look.tx = look.ty = 0; dF = 0; if (soft_) { post.fx.page = 0; dC = dF = 1; black = 1; } desk.set(+!soft_, +!soft_, 1); S.room(); }
let deskO = 0, deskU = 0;/* dF：书合上以后，镜头挪到火柴那边 */
function deskPhases(dt, step) {
  const beat = (t, i, f) => { if (pt_ >= t && dStep === i) { dStep++; f(); } };
  if (ph === 'rest' && link) { dC = 0; black = 0; Vo.speak('s0'); if (pt_ > .25) { skip = true; desk.shine.pop(); setTimeout(showTell, 900); go('leaf'); hint(''); skip = false; } }
  else if (ph === 'rest') { dC = 0; black = 1 - smooth(.3, 2.2, pt_); desk.shine.on = pt_ > 1.2; if (pt_ > 1.9) hint('轻点，翻开书'); }
  if (ph === 'leaf') { if (link) pt_ += dt * .25; deskO = clamp(pt_ / 4.4); deskU = clamp((pt_ - 3.7) / 2.9); if (soft_) { dC = pt_ > 1.1 ? 1 : 0; black = clamp(1.25 - Math.abs(pt_ - 1.1) / .8); } else dC = smooth(.5, 5.6, pt_); desk.set(deskO, deskU, 0); beat(.05, 0, () => S.leaf(-4)); for (let i = 0; i < 5; i++) beat(1.05 + i * .42, i + 1, () => S.leaf(i)); beat(3.8, 6, () => S.unfold()); if (pt_ > 7) { go('gate'); idle = 0; desk.set(1, 1, 0); } }
  if (ph === 'gate') {
    const hold = ptr.d || ptr.held > 0;
    if (soft_) { hint(tw ? '' : '轻点，走进书里'); if (!tw && pt_ > .8 && (hold || pt_ > 10)) { tw = .001; S.enter(); } if (tw) { tw += dt; black = smooth(0, .9, tw); if (tw > 1.1) { tw = 0; kind = 'street'; arrive = true; reset(); black = 1; fadeT = 1.3; return; } } }
    else { if (dStep < 8) { dStep = 7; hint('按住，走进书里'); } const go_ = hold || dK > .55 || idle > 7; vel += ((go_ ? .3 : 0) - vel) * Math.min(1, dt * 2.4); if (dK < 1) { dK = Math.min(1, dK + vel * dt); if (dK > .004 && dStep === 7) { dStep = 8; hint(''); S.enter(); } } dC = 1 + smooth(0, 1, dK); if (dK > 0) desk.set(1, 1, smooth(.12, .8, dK));
      if (dK >= 1) { post.fx.page = Math.min(1, post.fx.page + dt / .8); if (post.fx.page >= 1) { kind = 'street'; arrive = true; reset(); return; } } }
  }
  if (ph === 'back') {
    if (soft_) { black = 1 - smooth(.6, 2.8, pt_); deskO = deskU = 0; dC = dF = 1; if (step) desk.set(0, 0, 0); if (pt_ > 5) { go('after'); idle = 0; } }
    else { post.fx.page = 1 - smooth(.2, 1.5, pt_); dC = pt_ < 5.8 ? 2 - smooth(.7, 5.8, pt_) : 1; dF = smooth(7.2, 12.8, pt_); deskU = 1 - smooth(5.2, 7.4, pt_); deskO = 1 - smooth(7.0, 10.6, pt_); desk.set(deskO, deskU, 1 - smooth(1.6, 4.4, pt_)); beat(5.4, 0, () => S.unfold()); for (let i = 0; i < 4; i++) beat(7.3 + i * .5, i + 1, () => S.leaf(3 - i)); beat(10.3, 5, () => S.shut()); if (pt_ > 13.4) { go('after'); idle = 0; desk.set(0, 0, 0); } }
    desk.melt(smooth(9, 60, pt_), help.snow);
  }
  if (ph === 'after') { dC = dF = 1; desk.shine.on = pt_ > .8; desk.melt(.02 + .98 * smooth(0, 55, pt_), help.snow); }
  /* 雪从翻开的书页里飘出来 */
  if (step && (ph === 'leaf' && pt_ > 2.2 || ph === 'gate') && frame12 % 2 === 0) puff('flake', V((Math.random() - .5) * 2.1, .25 + Math.random() * .9, (Math.random() - .5) * 1.3), V((Math.random() - .5) * .22, .1 + Math.random() * .16, .05));
  if (step && frame12 % 9 === 0 && dC < 1.4) puff('steam', desk.mug.clone().add(V((Math.random() - .5) * .16, 0, 0)), V((Math.random() - .5) * .04, .16, 0));
}
/* 开场是台灯下的夜里；回来的时候，窗外天已经亮了 */
function deskLight() { const m = +(ph === 'back' || ph === 'after'), f = 1 + .02 * noise(frame12 * .5, 3), near = smooth(1.2, 1.9, dC), up = smooth(.1, .9, m ? deskU : ph === 'rest' ? 0 : deskU);
  fire.position.copy(desk.lamp).add(V(.1, .35, .25)); fire.color.set('#ffc48c'); fire.intensity = mix(12, 1.2, m) * f; desk.shade.emissiveIntensity = mix(.95, .06, m);
  glowLo.position.set(-.5, 2.3, 3.0); glowLo.intensity = mix(mix(4.5, 11, up), 2.4, m) * f; glowHi.position.set(0, .75, .15); glowHi.intensity = 1.5 * up * f; face.position.set(1.6, 2.2, 1.6); face.intensity = mix(.5, .9, m);
  moon.position.set(3.35, 5.1, -7.6); moon.target.position.set(.95, 0, .35); moon.color.set(m ? '#ffd2a0' : '#7fa6dc'); moon.intensity = m ? 5.8 : 1.1; hemi.color.set(m ? '#b9cbe2' : '#5f86ad'); hemi.groundColor.set(m ? '#8d7a68' : '#2a2018'); hemi.intensity = m ? 1.9 : .32;
  sky.material.uniforms.morn.value = m; sky.material.uniforms.k.value = 0; sky.material.uniforms.gold.value = 0; desk.pic.k.value = mix(mix(.55, .8, up), 1.0, near); desk.pic.live.value = near; snow.material.uniforms.cx.value = 0; }
/* ───────── 雪夜街头 ─────────
   title 屋顶和雪 → lower 落到孩子的高度 → roam 按住，陪她走 → dash 马车 → corner 墙角 → wipe 路人的大衣擦过镜头 */
const streetPose = () => { const q = blend(streetP, cv_), dx = sd * cv_; q.p.x += dx; q.l.x += dx; if (lookK > 0) { const e = smooth(0, 1, lookK); q.p.y += .35 * e; q.p.x += .1 * e; q.l.y -= (tall ? .95 : .72) * e; q.l.z += .7 * e; } return q; }; /* lookK：低头找拖鞋 */
const STOPS = [4.4, DASH, 11.5, 15.9, END];
function streetPhases(dt, step) {
  if (ph === 'title' && arrive) { cv_ = 0; if (!mute && pt_ > 2.6) { arrive = false; go('lower'); } }
  else if (ph === 'title') { cv_ = 0; black = 1 - smooth(.3, 3, pt_); if (pt_ > 1.6 && !want.s0) say('s0'); tapOn(4.5, advance, 13); }
  if (ph === 'lower') { shift(0, 1, .3, 6.2); if (pt_ > 4.6 && !want.s1) say('s1'); if (pt_ > 6.6) { cv_ = 1; black = 0; go('roam'); idle = 0; } }
  if (ph === 'roam') {
    const hold = ptr.d || ptr.held > 0; cv_ = 1; if ((sd < .3 || sv < .05) && (hold || Vo.done(.3) || sd < 7)) hint(soft_ ? (tw ? '' : '轻点，陪她往前走') : '按住，陪她往前走'); else hint('');
    if (soft_) { if (!tw && pt_ > 1.5 && Vo.done(.4) && (hold || pt_ > (Vo.voiced() ? 4 : 12))) tw = .001; if (tw) { const a = tw; tw += dt; black = tw < 1 ? smooth(0, .9, tw) : 1 - smooth(1.2, 2.2, tw); if (a < 1.1 && tw >= 1.1) sd = STOPS.find(x => x > sd + .5) ?? END; if (tw > 2.3) { tw = 0; black = 0; pt_ = 0; } } }
    else { const gate = !bare ? DASH : want.s5 ? END : 16.5, most = Vo.busy() ? Math.max(0, gate - sd) / Vo.rest() : 9; sv += (Math.min(most, hold ? 1.02 : idle > 7 ? .7 : 0) - sv) * Math.min(1, dt * 3); sd += sv * dt; }
    sz += (LANE - sz) * Math.min(1, dt * 2); const gone = bare;
    if (!gone && sd > .3 && !want.s2) say('s2'); if (gone && sd > DASH + .5 && sd < 13.7 && !want.s4) say('s4'); if (sd >= 13.7 && !want.s5 && Vo.done(.3)) say('s5');
    if (!gone && sd >= DASH && !tw && !Vo.busy()) { sd = DASH; bare = true; go('dash'); hint(''); say(''); S.coach(); } if (sd >= END && !tw && !Vo.busy()) { sd = END; go('corner'); hint(''); say('s6'); }
  }
  if (ph === 'dash') { sv += -sv * Math.min(1, dt * 8); sz = mix(LANE, -.3, smooth(.45, 1.0, pt_) * smooth(5.8, 4.6, pt_)); town.dash(pt_, sd); if (step) town.fling(Math.max(0, pt_ - 1.05), sd); if (pt_ > 2.6 && !want.s3) say('s3'); if (pt_ > 7) { town.dash(0, sd); go('slipper'); want.s3 = 0; idle = 0; } }
  /* 拖鞋落在雪里：可以替她捡起来，也可以直接往前走 */
  { const on = ph === 'slipper' && pick < 1.3; if (soft_) lookK = 0; else lookK = clamp(lookK + (on ? 1 : -1) * dt / 1.5); if (ph === 'dash' && pt_ > 1.5 && pt_ < 1.8) { town.wiper.X = cam.position.x + 12.5; town.wiper.hold = true; } if (ph === 'roam' && town.wiper.hold) town.wiper.hold = false; }
  if (ph === 'slipper') { sv = 0; if (!pick) { hint('轻点雪里的拖鞋，替她捡起来'); press = ptr.d ? press + dt : 0; if (press > 2.2 || idle > 11) { hint(''); go('roam'); idle = 0; } }
    else { pick += dt; if (pick < 2.6) hint('先替她收好'); town.lost.forEach((o, i) => { const k = smooth(i * .22, 1.05 + i * .22, pick - .001); o.position.lerpVectors(o.userData.at, target.set(tall ? .06 : .2, -.42, -1.15).applyMatrix4(cam.matrixWorld), k).y += Math.sin(k * Math.PI) * .35; o.rotation.z = k * .5; o.scale.setScalar(1.12 * (1 - k * .55)); o.visible = k < .995; }); if (pick > 2.4) { hint(''); go('roam'); idle = 0; } } }
  if (ph === 'corner') { sv *= 1 - Math.min(1, dt * 5); tapOn(5.5, advance, 15); }
  if (ph === 'wipe') { const w = town.wiper; w.hold = true; w.z = 4.75; w.X = cam.position.x + (1.15 - pt_) * 3.4; black = smooth(.85, 1.25, pt_); if (pt_ > 1.9) { kind = 'stove'; reset(); black = 1; fadeT = 1.6; return; } }
  town.move(dt, sd, sz, cam.position.x, Tm);
  if (step) { const k = clamp(sv / .8); town.girl.rotation.y = ph === 'corner' ? mix(1.2, .7, smooth(0, 2, pt_)) : 1.2; town.pose(sd, k, mix(-.42, -.1, k)); const n = Math.floor(sd * 5.4 / Math.PI + .5); if (n !== stepN) { stepN = n; if (k > .2) S.tread(); }
    if (frame12 % 30 === 0 && cv_ > .5) { const p = V(0, .1, .36).applyMatrix4(town.head.matrixWorld); for (let i = 0; i < 3; i++) puff('breath', p, V(.2 + Math.random() * .1, .07, .02)); } }
}
function streetLight() { const x = cam.position.x, [wx, wk] = town.window(x), [lx, lk] = town.lampAt(x), f = 1 + .05 * noise(frame12 * .8, 3), g = sd * cv_; glowLo.position.set(wx, 1.7, -1.05); glowLo.intensity = 7.5 * wk * f; glowHi.position.set(lx, 3.2, -.55); glowHi.intensity = 9 * lk * f; fire.intensity = 0; face.intensity = 1.1; face.position.set(g + .9, 1.9, 2.7); hemi.intensity = .72; moon.position.set(MOON.x + g, MOON.y, MOON.z); moon.target.position.x = g + .4; moon.intensity = 1.35; sky.material.uniforms.k.value = 0; sky.material.uniforms.gold.value = 0; snow.material.uniforms.cx.value = g; }
/* ───────── 大铁炉 ─────────
   strike → swell 火苗越来越大，充满画面 → hearth 按住靠近，霜慢慢化掉 → chill 火灭，霜一下子爬回来 */
let asked7 = false;
function stovePhases(dt, step) {
  if (ph === 'swell') { burn = .06 * pt_; mp.lerp(target.set(-.25, 1.2, 2.0), Math.min(1, dt * 2.2)); if (!soft_) cv_ = smooth(.6, 3.1, pt_); post.fx.flood = smooth(2.1, 3.0, pt_); if (pt_ > 3.15) { go('hearth'); cv_ = soft_ ? 3 : 2; reachK = 1; idle = 0; asked7 = false; S.hearth(); } }
  if (ph === 'hearth') {
    post.fx.flood = 1 - smooth(0, 1.7, pt_); burn = clamp(.2 + pt_ * .03 + wK * .4); if (pt_ > 2.6 && !want.h1 && wK < .5) say('h1'); const hold = ptr.d || ptr.held > 0;
    if (pt_ > 7 && (wK > 0 || Vo.done(.3))) { if (!asked7) { asked7 = true; idle = 0; } /* 光亮起来以后先等孩子动手 */ hint(wK < .06 ? '按住，靠近炉火' : ''); wK = clamp(wK + (hold ? .17 : idle > 6 ? .1 : 0) * dt); } cv_ = soft_ ? 3 : pt_ < 4.6 ? mix(2, 3, smooth(.1, 4.5, pt_)) : 3 + smooth(0, 1, wK);
    if (wK > .5 && !want.h2) { say('h2'); autoT = 0; } if (wK > .5) autoT += dt; if (step) sit(wK > .8 ? 2 : wK > .62 ? 1 : 0); S.inside(.4 + .5 * wK);
    if (wK >= 1 && autoT > 4.6 && Vo.done(.8)) { go('chill'); say(''); hint(''); S.out(); sit(0); }
  }
  if (ph === 'chill') { shift(0, 1, 1.6, 5.2); chillP = cv_; if (pt_ > 1.8 && !want.h3) say('h3'); if (pt_ > 5.8) { cv_ = 0; black = 0; go('after'); idle = 0; S.cold(); } }
  if (stove.G.visible) stove.burn(dt, ph === 'hearth' ? 1 : 0, noise(Tm * 6, 2));
}
let chillP = 1;
function stoveLight(fk) { const on = ph === 'hearth'; if (ph === 'swell') { fire.position.copy(mp).add(V(0, .12, .35)); fire.intensity = (4.6 * hot + heat * 9) * fk; glowLo.intensity = glowHi.intensity = 0; return; } const k = on ? hot * (.8 + .35 * wK) : 0; stove.mouth(fire.position, .95, .74); fire.intensity = 4.6 * k * fk; stove.mouth(glowLo.position, .9, .95); glowLo.intensity = 1.7 * k * fk; glowHi.position.set(-.5, 2.0, 3.0); glowHi.intensity = 2.2 * k; }
/* 霜：越冷，从屏幕边上爬进来得越多 */
function iceOver(dt) { const t = kind === 'desk' ? 0 : kind === 'street' ? .08 + .26 * sd / END : kind === 'stove' ? (ph === 'hearth' ? .4 * (1 - smooth(0, .85, wK)) : ph === 'chill' ? .56 : ph === 'after' ? .46 : .4) : kind === 'goose' && ph === 'strike' ? Math.min(frost, .3) : 0; frost += (t - frost) * Math.min(1, dt * (ph === 'chill' ? 3.2 : .9)); post.fx.frost = frost; }
/* 讲到哪一幕 */
const nextAct = () => { if (link && kind === 'desk') return link.back(true); if (holdFor({ street: 'stove', stove: 'goose', goose: 'tree', tree: 'granny', granny: 'dawn' }[kind], nextAct)) return; Vo.stop(); kind = { desk: 'desk', street: 'stove', stove: 'goose', goose: 'tree', tree: 'granny', granny: 'dawn', dawn: 'street' }[kind]; reset(); };
function draw() {
  const inn = smooth(.42, .8, u), tgt = u < .5 ? V(-.2, 1.2, .5) : V(.35, 1.2, -4.3), df = Math.max(.5, V(0, 0, 0).subVectors(tgt, cam.position).dot(cam.getWorldDirection(V(0, 0, 0)))), foc = u < .5 ? mix(df, Math.max(1.6, cam.position.z + 4.2), smooth(.18, .5, u)) : df, rack = smooth(1.5, 3, wall.uR.value) * .35 + smooth(.03, .24, u) * .65, focus = u < .5 ? 1 / mix(1 / df, 1 / (cam.position.z + 4.1), clamp(rack)) : mix(mix(foc, Math.max(.45, goose.state.beak.clone().add(V(0, 0, -.13)).sub(cam.position).dot(cam.getWorldDirection(V(0, 0, 0)))), smooth(0, .5, crouch)), 5, smooth(.35, .9, Math.abs(look.x)) * (1 - crouch));
  const dark = ph === 'out' ? die * smooth(5.4, 2.2, pt_) : ph === 'after' ? smooth(2.5, 0, pt_) * 0 : 0;
  if (kind === 'desk') { const dir = cam.getWorldDirection(V(0, 0, 0)), n = smooth(1.1, 1.9, dC), at = ph === 'rest' ? V(.8, .2, .3) : V(0, .5, mix(.25, ZB, n)).lerp(V(1.2, .2, .4), dF), d = Math.max(.3, at.sub(cam.position).dot(dir)); treeF += (d - treeF) * (pt_ < .1 ? 1 : .2); return post.render(scene, cam, words, { focus: treeF, aperture: mix(4.2, 0, n), time: Math.floor(Tm * 24) / 24, warm: ph === 'back' || ph === 'after' ? .35 : .4, expo: 1.35, iris: mix(1.9, 2.3, n), fade: 1 - black }); }
  if (kind === 'street') { const dir = cam.getWorldDirection(V(0, 0, 0)), d = Math.max(1, V(sd, 1.3, sz + .1).sub(cam.position).dot(dir)); return post.render(scene, cam, words, { focus: mix(16, d, smooth(.2, 1, cv_)), aperture: mix(2, 3.4, cv_), time: Math.floor(Tm * 24) / 24, warm: .25, expo: 1.5, iris: 2.3, fade: 1 - black }); }
  if (kind === 'stove' && ph !== 'strike' && ph !== 'after') { const dir = cam.getWorldDirection(V(0, 0, 0)), to = ph === 'swell' ? mp.clone().lerp(V(-1.1, 1.2, 1.1), smooth(.5, 0, cv_)) : cv_ < 2.6 && ph === 'hearth' ? stove.mouth(V(0, 0, 0), .8, .3) : V(-.6, 1.1, 1.2), d = Math.max(.3, to.sub(cam.position).dot(dir)); treeF += (d - treeF) * (pt_ < .1 ? 1 : .2); return post.render(scene, cam, words, { focus: treeF, aperture: ph === 'swell' ? mix(5.5, 1.2, cv_) : 2.4, time: Math.floor(Tm * 24) / 24, warm: ph === 'hearth' ? .8 : 0, expo: 1.4 * (ph === 'chill' ? mix(.5, 1, smooth(0, 4, pt_)) : 1), iris: 2.3, fade: 1 - black }); }
  if (kind === 'dawn') { const s = smooth(3.1, 3.9, cv_), c = smooth(.3, 2, cv_) * smooth(3, 2.2, cv_), dir = cam.getWorldDirection(V(0, 0, 0)), d = Math.max(1, (cv_ > 1.5 && cv_ < 2.6 ? V(-.72, .72, 1.05) : V(-1.2, .95, 1.1)).sub(cam.position).dot(dir)); treeF += (mix(d, 19, s) - treeF) * .2;
    return post.render(scene, cam, words, { focus: treeF, aperture: mix(mix(4.5, 2.4, c), 1, s), time: Math.floor(Tm * 24) / 24, warm: .5 * sunK, expo: 1.3, iris: 2.4, fade: 1 - black }); }
  if (kind === 'granny') { const c = smooth(0, 1, cv_), dir = cam.getWorldDirection(V(0, 0, 0)), at = hugged ? gran.root.position.clone().add(V(0, 1.7, .6)) : V(-.35, 1.4, 1.5), d = Math.max(1, at.sub(cam.position).dot(dir)); treeF += (mix(df, d, c) - treeF) * .15; const z = ph === 'dazzle' ? 1 + 6 * smooth(0, 1.2, pt_) * smooth(3.4, 1.5, pt_) : 1, e = ph === 'fly' ? 1 + .9 * smooth(9, 15, pt_) : 1;
    return post.render(scene, cam, words, { focus: treeF, aperture: mix(tall ? 5.5 : 6.5, 2.2, c), time: Math.floor(Tm * 24) / 24, warm: treeLit * .75, expo: mix(1.45, 1.35, c) * z * e, iris: 2.2, fade: 1 - black }); }
  if (kind === 'tree') { const c = smooth(0, 1, cv_), s = smooth(1.15, 1.8, cv_), dir = cam.getWorldDirection(V(0, 0, 0)), df_ = Math.max(1.2, V(0, 0, 0).subVectors(mp, cam.position).dot(dir) + .25); treeF += (mix(df, OUT.has(ph) || ph === 'snuff' ? 4.2 : df_, c) - treeF) * .12; return post.render(scene, cam, words, { focus: 1 / mix(1 / treeF, 1 / 19, s), aperture: mix(mix(tall ? 5.5 : 6.5, 2.6, c), 1.1, s), time: Math.floor(Tm * 24) / 24, warm: treeLit * .8, expo: mix(1.45, mix(1.3, 1.5, s), c) * (ph === 'snuff' ? mix(1, .72, smooth(0, .3, pt_)) : ph === 'rise' ? mix(.72, 1, smooth(0, 4, pt_)) : 1), iris: 2.2, fade: 1 - black }); }
  post.render(scene, cam, words, { focus, aperture: mix(mix(tall ? 5.5 : 6.5, 3.6, inn), 1.25, crouch), time: Math.floor(Tm * 24) / 24, warm: inn * (1 - die), expo: mix(1.45, 1.0, inn) * (ph === 'after' && kind === 'goose' ? mix(.45, 1, smooth(0, 4, pt_)) : ph === 'snuff' ? mix(1, .72, smooth(0, .3, pt_)) : ph === 'out' ? mix(1, .45, smooth(2.5, 5, pt_)) : 1), iris: mix(2.2, .62, dark), fade: 1 - black });
}

/* ───────── 手势 ───────── */
const cv = $('c');
cv.addEventListener('pointerdown', e => { if (paused) return; S.wake(); { const c = guide.cue; if (c && ['tap', 'next'].includes(c.kind)) guide.pop(...(c.kind === 'next' ? [c.x, c.y, .5] : [e.clientX, e.clientY, 1])); } try { cv.setPointerCapture(e.pointerId); } catch { } Object.assign(ptr, { d: true, x: e.clientX, y: e.clientY, t: e.timeStamp, id: e.pointerId, held: 1 }); acc = 0; idle = 0; ptr.sx = e.clientX; ptr.sy = e.clientY; ptr.st = e.timeStamp; ptr.ask = asking; if (ph === 'after' && pt_ > 2.5) return nextAct(); if (ph === 'slipper') return tapShoes(e.clientX, e.clientY); if (ph === 'brush') { sweep(e.clientX / W, e.clientY / H, .05); return; } if (kind !== 'goose') advance(); if (ph === 'strike' || ph === 'more') { const o = onWall(e.clientX, e.clientY - 26); if (o) mp.set(o.x, Math.max(.3, o.y), .2); } });
cv.addEventListener('pointermove', e => {
  if (!ptr.d || e.pointerId !== ptr.id) return; const dx = e.clientX - ptr.x, dy = e.clientY - ptr.y, d = Math.hypot(dx, dy), v = d / Math.max(1, e.timeStamp - ptr.t); ptr.x = e.clientX; ptr.y = e.clientY; ptr.t = e.timeStamp;
  if (ph === 'strike' || ph === 'more') { const o = onWall(e.clientX, e.clientY - 26); if (o) mp.set(o.x, Math.max(.3, o.y), .2); if (v > .2) { acc += d; S.scratch(clamp(v * .16, .03, .3)); if (Math.random() < .7) puff('spark', mp, V((Math.random() - .5) * 1.4, Math.random(), Math.random())); if (acc > clamp(Math.min(W, H) * .28, 80, 180)) { if (ph === 'more') grandStrike(); else { S.scratch(0); ignite(); } } } else { acc *= .92; S.scratch(0); } }
  else if (ph === 'brush') { idle = 0; S.scratch(sweep(ptr.x / W, ptr.y / H, .055) ? .035 : 0); }
  else if (kind === 'dawn') { S.scratch(v > .2 ? clamp(v * .05, .008, .05) : 0); /* 火柴已经用完了 */ }
  else if (kind !== 'goose') { if (ph === 'light') { idle = 0; look.tx = clamp(look.tx + (((ptr.x / W) * 2 - 1) * .5 - look.tx) * .08, -1, 1); } }
  else { look.tx = clamp(look.tx - dx / W * 1.9, -1, 1); look.ty = clamp(look.ty - dy / H * 1.6, -1, 1); look.vx = dx * .1; }
});
const up = e => { if (e.pointerId !== ptr.id) return; if (ptr.ask && e.type === 'pointerup' && Math.hypot(e.clientX - ptr.sx, e.clientY - ptr.sy) < 14 && e.timeStamp - ptr.st < 700) Vo.finish(); ptr.ask = false; ptr.d = false; ptr.held = 0; acc = 0; look.vx = 0; idle = 0; S.scratch(0); }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
const act = () => { if (paused) return pause(false); S.wake(); if (asking) return Vo.finish(); if (ph === 'strike') { mp.set(.5, 1.45, .2); ignite(); } else if (ph === 'after' && pt_ > 1.5) nextAct(); else if (ph === 'more') grandStrike(); else if (ph === 'slipper') takeShoes(); else if (ph === 'brush') brushT ||= .001; else if (ph === 'roam' || ph === 'hearth' || ph === 'gate') { idle = 9; ptr.held = +(soft_ && ph === 'gate'); } else if (kind !== 'goose') advance(); else if (ph === 'walk') { idle = 9; ptr.held = 1; } };
/* 右上：声音、暂停；左上：朗读、慢速 */
const pressed = (id, v, label) => { $(id).setAttribute('aria-pressed', v); $(id).setAttribute('aria-label', label); $(id).title = label; };
$('hint').onclick = act; $('snd').onclick = () => { const on = S.toggle(); pressed('snd', on, '声音 ' + (on ? '开' : '关')); };
const tell = v => { Vo.enable(v); $('tell').setAttribute('aria-pressed', v); $('tell').textContent = 'AI 朗读 ' + (v ? '开' : '关'); $('slow').hidden = !v || !Vo.hasSlow(); Vo.again(Object.keys(want).find(k => want[k])); };
$('tell').onclick = () => { S.wake(); const v = $('tell').getAttribute('aria-pressed') !== 'true'; keepAloud(v); tell(v); };
$('slow').onclick = () => { const v = Vo.setSlow($('slow').getAttribute('aria-pressed') !== 'true'); $('slow').setAttribute('aria-pressed', v); $('slow').textContent = '慢速 ' + (v ? '开' : '关'); Vo.again(Object.keys(want).find(k => want[k])); };
/* 暂停：画面、声音、字都停住；正在浮现的字立刻显示完整 */
let kept = '';
function pause(v) { if (v === paused) return; paused = v; S.hold(v); pressed('stop', v, v ? '继续' : '暂停'); if (v) { ptr.d = false; ptr.held = 0; kept = $('hint').hidden ? '' : $('hint').textContent; for (const k in show) show[k] = want[k]; update(.0001); draw(); hint('已暂停，轻点这里继续'); } else hint(kept); }
$('stop').onclick = () => pause(!paused);
addEventListener('keydown', e => { if (e.metaKey || e.ctrlKey) return; if ((e.key === 'p' || e.key === 'P' || e.key === 'Escape') && started && !e.repeat) return pause(!paused); if (paused && !(e.key === ' ' || e.key === 'Enter')) return; if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowUp') { if (e.target.tagName === 'BUTTON' && e.key !== 'ArrowUp') return; e.preventDefault(); if (paused || asking) { if (!e.repeat) act(); return; } if (ph === 'walk' || ph === 'roam' || ph === 'hearth' || ph === 'gate' || ph === 'meet') { ptr.d = true; ptr.held = 1; ptr.id = -1; } else if (!e.repeat) act(); } if (e.key === 'ArrowLeft') look.tx = clamp(look.tx - .15, -1, 1); if (e.key === 'ArrowRight') look.tx = clamp(look.tx + .15, -1, 1); });
addEventListener('keyup', () => { if (ptr.id === -1) { ptr.d = false; ptr.held = 0; } });
document.addEventListener('visibilitychange', () => S.hide(document.hidden));
let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { resize(); if (paused) { update(.0001); draw(); } }, 120); });

/* ───────── 开机 ───────── */
/* 省电：镜头不动时 30 帧（布偶本来就只有 12 格），移动时电脑上 60 帧，没人碰就更慢 */
let last = 0, slow = 0, started = false;
const rate = () => { const moving = (kind === 'desk' && (ph === 'leaf' || ph === 'back' || (ph === 'gate' && vel > .01))) || (kind === 'street' && (ph === 'lower' || ph === 'slipper' || ph === 'dash' || ph === 'wipe' || sv > .05)) || (kind === 'stove' && ((ph === 'swell' && pt_ > .5) || (ph === 'hearth' && (pt_ < 4.6 || ptr.d)) || (ph === 'chill' && pt_ > 1.5))) || (ph === 'walk' && vel > .01) || (ph === 'out' && pt_ > 1.2) || (kind === 'tree' && ((ph === 'light' && ptr.d) || (ph === 'rise' && pt_ > 1.4 && pt_ < 7) || ph === 'down' || ph === 'grow' && pt_ > .8)) || (kind === 'granny' && ((ph === 'meet' && pt_ > .7 && pt_ < 5.5) || (ph === 'more' && ptr.d) || ph === 'fly')) || Math.abs(look.tx - look.x) + Math.abs(look.ty - look.y) > .03; if ((ph === 'strike' || ph === 'after') && idle > 20) return 12; return moving && !small && res > .5 ? 60 : 30; };
function loop(t) {
  requestAnimationFrame(loop); if (!started || document.hidden || paused || window.__pause) { last = t; return; }
  const fps = rate(), raw = (t - last) / 1000; if (raw < 1 / fps - .005) return; last = t; update(Math.min(.09, raw)); draw(); lightUp();
  if (raw < .25) { slow = raw > 1.55 / fps ? slow + 1 : Math.max(0, slow - 1); if (slow > 24 && res > .34) { res *= .8; slow = 0; resize(); } }
}
await Promise.race([document.fonts.load('600 20px "Noto Serif SC"', Object.values(PAGE).flat().join('')), new Promise(r => setTimeout(r, 2500))]).catch(() => { });
performance.mark('书:搭好'); resize(); lamp.shadow.needsUpdate = true;
window.__film = { whole: async () => { hurryAll = true; await everything; }, get want() { return Object.keys(want).filter(k => want[k]); }, get shown() { return Object.fromEntries(Object.entries(show).filter(([, v]) => v > .5)); }, pause, get asking() { return asking; }, get paused() { return paused; }, help, dawn, shoes, takeShoes, tapShoes, sweep, set brush(v) { brushT = v; }, get h() { return { guard, spare, pick, kK, brushed: dawn.brushed }; }, desk, get d() { return { dK, dC, dF, page: post.fx.page, deskO, deskU }; }, Vo, town, stove, get x() { return { sd, sv, wK, frost, want: Object.keys(want).filter(k => want[k]) }; }, grandStrike, gran, get g() { return { gK, strikes, hugged, sunK, kind }; }, set soft(v) { soft_ = v; }, get black() { return black; }, tree, set kind(k) { kind = k; reset(); }, tap() { advance(); }, get cv() { return cv_; }, mp, ptr, CUE, dbg: { post, R, scene, lamp, fire, moon, goose, room, street }, at(t) { ph = 'in'; u = 1; wall.uR.value = 3.3; pt_ = t; cue = 99; update(1 / 12); update(1 / 12); for (let i = 0; i < 40; i++) { pt_ -= 1 / 30; update(1 / 30); } draw(); }, set hold(v) { ptr.d = v; }, step(n) { for (let i = 0; i < n * 30; i++) update(1 / 30); draw(); lightUp(); }, ignite, reset, get s() { return { ph, u, pt_, R: wall.uR.value, res, info: R.info.render }; }, set u(v) { u = v; }, look };
document.fonts.addEventListener?.('loadingdone', () => layoutWords());
/* 从书架来的先备书桌和街上，马上能翻开；后面几幕等画面不动的时候再备，画在看不见的地方 */
const LATER = flow ? [7, 0, 1, 2, 3, 4, 5] : []; let everything = Promise.resolve(), hurryAll = false; async function prepareLater() { const still = () => started && !paused && !document.hidden && !ptr.d && rate() < 60 && kind !== 'desk' && (asking || Vo.state().cur); const pause = async () => { if (rush || hurryAll) return breath(); await new Promise(r => setTimeout(r, 90)); while (!still() && !rush && !hurryAll) await new Promise(r => setTimeout(r, 100)); }; await fillIn(pause); for (const n of LATER) { if (hurryAll) break; const under = f => { const k = setNow; stageSet(n); const r = f(); stageSet(k); return r; }; await warm(R, scene, cam, post, { under, size: 2, before: pause }); } }
window.__calm = () => !ptr.d && rate() < 60;
for (const n of flow ? [6, 8] : [2, 1, 3, 4, 5, 7, 6, 8, 0]) { stageSet(n); await warm(R, scene, cam, post, { size: 6, before: async () => link?.gap() }); draw(); await breath(); } setNow = -1; performance.mark('书:预演'); /* 提前把三种灯光的着色器备好，免得走到一半卡一下 */
try { sessionStorage.removeItem('retry'); } catch { }
const begin = soft => { started = true; soft_ = soft; layoutWords(); $('wait').classList.add('off'); $('snd').hidden = $('stop').hidden = false; cv.classList.add('on'); if (['#desk', '#street', '#stove', '#goose', '#tree', '#granny', '#dawn'].includes(location.hash)) kind = location.hash.slice(1); Vo.later(false); reset(); Vo.keep(false); begun(); everything = prepareLater(); };
requestAnimationFrame(loop);
const spoken = await said; let still = false;
if (link) { performance.mark('书:好了'); const listen = await link.ready(); still = link.soft; S.wake(); Vo.keep(early); if (spoken) { $('tell').hidden = false; tell(listen); } } else {
/* 单独打开：不再先问，书在桌上发光，点它就翻开 */ still = matchMedia('(prefers-reduced-motion:reduce)').matches; if (spoken) { $('tell').hidden = false; tell(aloud()); } }
guide.soft = still; window.__ready = true;
begin(still);
