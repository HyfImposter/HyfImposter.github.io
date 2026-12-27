// 书是从书架上抽下来的时候（外面套着 shelf.html），两边怎么打招呼。单独打开一本书时 shelf 是 null，什么都不变
let p = null; try { p = window.parent !== window && window.parent.__shelf || null; } catch { }
export const shelf = p;
if (p) {
  const st = document.createElement('style'); st.textContent = `html,body{background:transparent}#c{transition-duration:.9s}#wait{display:flex;flex-wrap:wrap;justify-content:center;align-content:flex-end;padding-bottom:max(18px,env(safe-area-inset-bottom));gap:10px 14px;transition-duration:.4s}#wait p{flex:0 0 100%;max-width:none}#msg.name{display:none}#wait button{min-width:8em}`; document.head.append(st);
  const b = document.createElement('button'); b.id = 'home'; b.textContent = innerWidth < 430 ? '书架' : '放回书架'; b.setAttribute('aria-label', '把书放回书架'); b.onclick = () => p.back(false); document.getElementById('bar').prepend(b); /* 书还在准备的时候也能反悔 */
  const m = document.getElementById('msg'), name = () => m.classList.toggle('name', m.textContent === document.title); new MutationObserver(name).observe(m, { childList: true, characterData: true, subtree: true }); /* 桌上的书已经写着书名，不用再写一遍 */
}
/* 读者选好“听”还是“读”，书里的画面接过去了 */
export function begun() {
  if (!p) return; p.begun(); setTimeout(() => { document.documentElement.style.background = '#05080b'; }, 1500);
}
