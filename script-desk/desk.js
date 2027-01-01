const $=q=>document.querySelector(q),ed=$('#ed'),title=$('article textarea'),state=$('#state'),menu=$('#menu'),side=$('aside')
const base=new URLSearchParams(location.search).get('project');let url=base&&new URL('script-desk.html',new URL(base,location.href))
let tag=null,dirty=false,busy=false,timer,blocked=false
side.hidden=true
$('#toggle').onclick=()=>side.hidden=!side.hidden
document.body.classList.toggle('dark',localStorage.deskDark==='1')
$('#theme').onclick=()=>localStorage.deskDark=+document.body.classList.toggle('dark')
function clean(html,live=false){
 const t=document.createElement('template');t.innerHTML=html
 for(const e of [...t.content.querySelectorAll('*')]){
 if(!/^(H[234]|PRE|CODE|DIV|P|UL|OL|LI|BR|B|STRONG|I|EM|U|BLOCKQUOTE|A|SPAN|MARK|S|STRIKE|TABLE|THEAD|TBODY|TFOOT|COLGROUP|COL|TR|TH|TD|IMG)$/.test(e.tagName)){e.replaceWith(...e.childNodes);continue}
 const align=e.style.textAlign, saved={...e.dataset},style=e.style
 const styles=['color','backgroundColor','fontWeight','fontStyle','textDecorationLine','paddingLeft','marginLeft','width'].map(k=>[k,style[k]])

 const kind=e.getAttribute('data-kind'),href=e.getAttribute('href')
 const height=parseInt(e.getAttribute('height')),width=e.getAttribute('width')||''
 const src=e.getAttribute('src')||'',alt=e.getAttribute('alt')||'参考图',w=parseInt(e.getAttribute('width'))
 for(const a of [...e.attributes])e.removeAttribute(a.name)
 for(const [k,val] of styles){
 if(!val)continue
 if(k==='width'){if(e.tagName==='TABLE'&&/^\d+(?:\.\d+)?%$/.test(val))e.style.width=Math.max(10,Math.min(300,parseFloat(val)))+'%';continue}
 if(['paddingLeft','marginLeft'].includes(k)&&!/^\d{1,3}px$/.test(val))continue
 if(!/url|var\(|expression/i.test(val))e.style[k]=val
 }
 if(e.tagName==='SPAN'){
  if(saved.ink==='1')e.dataset.ink='1'
  if(['shot','block'].includes(saved.role))e.dataset.role=saved.role
 }
 if(e.tagName==='TABLE')for(const key of ['headrow','headcol'])if(['0','1'].includes(saved[key]))e.dataset[key]=saved[key]
 if(['left','center','right','justify'].includes(align))e.style.textAlign=align
 if(e.tagName==='DIV'&&['columns','column','callout'].includes(kind))e.dataset.kind=kind
 if(e.tagName==='A'&&/^https?:\/\//i.test(href)){e.href=href;e.target='_blank';e.rel='noopener noreferrer'}
 if(e.tagName==='IMG'){
 const path=url&&src.startsWith(new URL('.',url).href)?src.slice(url.href.lastIndexOf('/')+1):src
 if(!/^assets\/script-desk\/[a-f0-9-]{36}\.webp$/.test(path)){e.remove();continue}
 e.setAttribute('src',live?new URL(path,url).href:path);e.alt=alt
 }
 if(e.tagName==='TR'&&height>0)e.setAttribute('height',Math.min(5000,height))
 if(e.tagName==='COL'&&/^\d+(?:\.\d+)?%$/.test(width))e.setAttribute('width',Math.min(100,parseFloat(width))+'%')
 else if(['COL','IMG'].includes(e.tagName)&&w>0)e.width=Math.min(2000,w)
 }
 return t.innerHTML
}
function refresh(){
 updateBands()
 const nav=$('nav');nav.replaceChildren()
 for(const h of ed.querySelectorAll('h2,h3,h4')){
 const b=document.createElement('button');b.textContent=h.textContent||'未命名章节'
 if(h.tagName==='H3')b.style.paddingLeft='24px'
 b.onclick=()=>{h.scrollIntoView({behavior:'smooth'});if(innerWidth<670)side.hidden=true};nav.append(b)}
 if(!nav.children.length)nav.textContent='添加标题后显示章节'
 const clone=ed.cloneNode(true);clone.querySelectorAll('h2,h3,h4,blockquote,table,span[data-role=shot]').forEach(e=>e.remove())
 const n=clone.textContent.replace(/\s/g,'').length,s=Math.round(n*60/220)
 $('#count').textContent='正文 '+n+' 字　约 '+Math.floor(s/60)+' 分 '+s%60+' 秒'
}
function change(){revision++;refresh();dirty=true;if(blocked)return;state.textContent='待保存';clearTimeout(timer);timer=setTimeout(save,550)}
async function save(){
 if(reviewing)return saveReview()
 if(!dirty||busy||blocked||!url)return
 busy=true;dirty=false;state.textContent='保存中…'
 const h=document.createElement('h1');h.textContent=title.value
 try{
 const res=await fetch(url,{method:'PUT',headers:tag?{'If-Match':tag}:{'If-None-Match':'*'},body:'<!doctype html><meta charset="utf-8">'+h.outerHTML+clean(ed.innerHTML),keepalive:ed.innerHTML.length<14000})
 if(res.status===412){blocked=true;throw Error('外部已修改，请复制草稿后重开')}
 if(!res.ok)throw Error(res.status===403?'请允许插件写入项目，再点保存':'未保存，点击保存重试')
 tag=res.headers.get('etag');state.textContent='已保存';busy=false;if(dirty)save()
 }catch(e){busy=false;dirty=true;state.textContent=e instanceof TypeError?'未保存，请重试':e.message}
}
let checking=false,revision=0
async function start(sync=false){
 if(sync&&(window.changingDoc||reviewing||checking||dirty||busy||blocked||document.hidden||(title.disabled&&!reading)))return
 const before=revision
 checking=true
 if(!url){state.textContent='请从 OpenFilm 项目打开';return}
 try{
 const res=await fetch(url,{cache:'no-store',headers:sync&&tag?{'If-None-Match':tag}:{}})
 if(sync&&(reviewing||busy||dirty||revision!==before||res.status===304||res.headers.get('etag')===tag))return
 if(res.ok){
 const nextTag=res.headers.get('etag');if(!nextTag)throw Error()
 const t=document.createElement('template');t.innerHTML=await res.text()
 const h=t.content.querySelector('h1');if(!h)throw Error()
 if(sync&&(reviewing||busy||dirty||revision!==before))return;tag=nextTag;title.value=h.textContent;h.remove();ed.innerHTML=clean(t.innerHTML,true);document.querySelector("#tools")?.replaceChildren()
 }else if(res.status!==404)throw Error()
 ed.contentEditable=String(!reading);title.disabled=reading;$('#mode').disabled=false;refresh();state.textContent=tag?'已保存':'新文档'
 }catch{if(!sync)state.textContent='读取失败，已保护原稿'}finally{checking=false}
}
ed.onkeydown=e=>{
 if(reading||e.isComposing)return
 if(e.key==='/'&&!menu.hidden){menu.hidden=true;return}
 if(e.key==='/'&&!e.metaKey&&!e.ctrlKey&&getSelection().isCollapsed){
 e.preventDefault();const r=getSelection().getRangeAt(0).getBoundingClientRect();menu.hidden=false
 menu.style.left=Math.max(0,Math.min(r.x||ed.getBoundingClientRect().left,innerWidth-185))+'px'
 menu.style.top=Math.max(0,Math.min((r.bottom||ed.getBoundingClientRect().top)+6,innerHeight-menu.offsetHeight-8))+'px'
 }else menu.hidden=true
}
document.addEventListener('mousedown',e=>{if(!menu.contains(e.target)&&!e.target.closest('#picker,#columnPick'))menu.hidden=true})
document.onkeydown=e=>{if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='s'){e.preventDefault();save()}}
title.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();ed.focus()}}
ed.onpaste=e=>{e.preventDefault();document.execCommand('insertText',false,e.clipboardData.getData('text/plain'))}
ed.ondrop=e=>e.preventDefault()
ed.oninput=title.oninput=change
$('#save').onclick=save
$('#copy').onclick=async e=>{const b=e.currentTarget;try{await navigator.clipboard.writeText(title.value+'\n'+ed.innerText);b.textContent='已复制'}catch{const r=document.createRange();r.selectNodeContents(ed);getSelection().removeAllRanges();getSelection().addRange(r);b.textContent='请按 ⌘C'}setTimeout(()=>b.textContent='复制全文',2000)}
addEventListener('pagehide',save);document.addEventListener('visibilitychange',()=>{if(document.hidden)save()})
let reviewing=false,reading=false

setInterval(()=>start(true),2500)
