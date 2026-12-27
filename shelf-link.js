// 书是从书架上抽下来的时候（外面套着 shelf.html），两边怎么打招呼。单独打开一本书时 shelf 是 null，什么都不变
// 书架给书：calm 落桌了、可以放手干活 / T、seed 现成的材质图 / audio、out 已经能出声的声音通道 / soft 不移动镜头
// 书给书架：load(k) 准备到几成 / ready() 好了，等读者选“听”还是“读” / begun() 画面接过来了 / back(done) 放回去 / trouble() 出问题了
let p = null; try { p = window.parent !== window && window.parent.__shelf || null; } catch { }
export const shelf = p;
/* 干一小段活就让一下，画面才不会停住 */
export const breath = () => new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); r(); }; c.port2.postMessage(0); });
/* 让显卡在后台编好这一幕的光影，编好再画，画面不停；最多等 0.6 秒 */
export async function settle(R, scene, cam) { try { const l = [...R.compile(scene, cam)], t = performance.now(); while (performance.now() - t < 600 && l.some(m => { const q = R.properties.get(m).currentProgram; return q && !q.isReady(); })) await breath(); } catch { } }
export const calm = () => p ? p.calm : Promise.resolve();
if (p) {
  const st = document.createElement('style'); st.textContent = `html,body{background:transparent}#c{transition-duration:.7s}#wait{visibility:hidden}.trouble #wait{visibility:visible}`; document.head.append(st);
  const b = document.createElement('button'); b.id = 'home'; b.textContent = innerWidth < 430 ? '书架' : '放回书架'; b.setAttribute('aria-label', '把书放回书架'); b.hidden = true; b.onclick = () => p.back(false); document.getElementById('bar').prepend(b);
  const m = document.getElementById('msg'), plain = m.textContent; new MutationObserver(() => { if (m.textContent !== plain && m.textContent !== document.title) { document.documentElement.classList.add('trouble'); b.hidden = false; p.trouble(); } }).observe(m, { childList: true, characterData: true, subtree: true });
}
/* 读者选好了，书里的画面接过去 */
export function begun() {
  if (!p) return; document.getElementById('home').hidden = false; p.begun(); setTimeout(() => { document.documentElement.style.background = '#05080b'; }, 1200);
}
