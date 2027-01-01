const mode=$('#mode'),rail=$('#rail'),bar=$('#bar'),options=$('#options'),box=$('#box'),fields=$('#fields'),project=$('#project')
const host=new URLSearchParams(location.search).get('host'),post=data=>{if(host)parent.postMessage(data,host)}
let hoverRange,currentName='',baseline='',draftTag=null,reviewURL=url&&new URL('script-desk-review.json',url),versionAtStart=null
const serialize=()=>({title:title.value,html:clean(ed.innerHTML)})
function restore(obj){title.value=obj.title;ed.innerHTML=clean(obj.html,true);$('#tools').replaceChildren();refresh()}
function closePanels(){for(const p of [bar,menu,options,$('#picker'),$('#columnPick')])p.hidden=true}
function showPanel(panel){
 const r=rail.getBoundingClientRect();closePanels();panel.hidden=false
 panel.style.left=Math.max(4,Math.min(innerWidth-panel.offsetWidth-6,r.left))+'px'
 panel.style.top=Math.max(4,Math.min(innerHeight-panel.offsetHeight-6,r.bottom+4))+'px'
}
function act(root,label,fn){
 const b=document.createElement('button');b.textContent=label;b.onmousedown=e=>e.preventDefault()
 b.onclick=()=>{closePanels();if(!reading)fn()};root.append(b)
}
function dialog(caption,labels,submit){
 box.classList.remove('preview');$('#caption').textContent=caption;fields.replaceChildren();box.returnValue=''
 for(const [label,value] of labels){
 const l=document.createElement('label'),i=document.createElement('input');i.value=value;l.textContent=label;l.append(i);fields.append(l)
 }
 $('#cancel').hidden=false;$('#cancel').onclick=()=>box.close('cancel')
 box.onclose=()=>{if(box.returnValue==='ok')submit(...[...fields.querySelectorAll('input')].map(i=>i.value.trim()))}
 box.showModal()
}
function chooseRange(r){ed.focus();const s=getSelection();s.removeAllRanges();s.addRange(r)}
function locate(e){
 if(e.target.closest('table')){rail.hidden=true;return}
 if(reading||title.disabled||!menu.hidden||!bar.hidden||!$('#picker').hidden||box.open||e.buttons)return
 const bounds=ed.getBoundingClientRect()
 if(e.clientY<bounds.top||e.clientY>bounds.bottom||e.clientX<bounds.left-65||e.clientX>bounds.right){rail.hidden=true;return}
 const px=Math.max(bounds.left+2,e.clientX)
 const r=document.caretRangeFromPoint(px,e.clientY)
 if(!r||!ed.contains(r.startContainer))return
 const rect=r.getBoundingClientRect(),node=r.startContainer
 let y=rect.height?rect.top:(node===ed?bounds.top+2:(node.nodeType===1?node:node.parentElement).getBoundingClientRect().top+4)
 if(y<$('#scroll').getBoundingClientRect().top-4){rail.hidden=true;return}
 hoverRange=r;setRail(r);rail.hidden=false;rail.style.top=y-4+'px';rail.style.left=Math.max(1,bounds.left-39)+'px'
}
$('article').addEventListener('mousemove',e=>{if(e.clientX>=ed.getBoundingClientRect().left||rail.hidden)locate(e)})
$('#scroll').addEventListener('scroll',()=>{rail.hidden=true;closePanels()})
rail.onmousedown=e=>e.preventDefault()
for(const [b,p] of [[$('#add'),menu],[$('#style'),bar]])b.onclick=()=>{
 if(!hoverRange||reading)return
 const s=getSelection()
 if(s.isCollapsed||!ed.contains(s.anchorNode)||!s.containsNode(hoverRange.startContainer,true))chooseRange(hoverRange)
 showPanel(p)
}
document.addEventListener('mousedown',e=>{
 if(!e.target.closest('#bubble,#rail,#bar,#menu,#options,#more,#picker,#columnPick'))closePanels()
})
document.addEventListener('keydown',e=>{if(e.key==='Escape')closePanels()})

$('#more').onclick=()=>{const open=options.hidden;closePanels();options.hidden=!open}
options.addEventListener('click',()=>options.hidden=true)
state.onclick=save
$('#width').onchange=e=>document.body.dataset.width=localStorage.deskWidth=e.target.value
$('#width').value=document.body.dataset.width=localStorage.deskWidth||'normal'
act(menu,'↗　超链接',()=>{
 const s=getSelection(),r=s.rangeCount?s.getRangeAt(0).cloneRange():cursorRange()
 dialog('插入超链接',[['显示文字',s.toString()],['网址','https://']],(text,href)=>{
 let u;try{u=new URL(href);if(!/^https?:$/.test(u.protocol))throw Error()}catch{state.textContent='请输入有效的网页地址';return}
 if(!ed.contains(r.startContainer)||reading)return
 const a=document.createElement('a');a.href=u.href;a.target='_blank';a.rel='noopener noreferrer';a.textContent=text||u.href
 r.deleteContents();r.insertNode(a);r.setStartAfter(a);r.collapse(true);chooseRange(r);change()
 })
})
const columnPick=document.createElement('div');columnPick.id='columnPick';columnPick.className='pop';columnPick.hidden=true;document.body.append(columnPick)
function addLayout(n){
 const r=cursorRange(),node=document.createElement('div');node.dataset.kind=n?'columns':'callout'
 if(n)node.innerHTML='<div data-kind="column"><br></div>'.repeat(n)
 else node.append(document.createElement('br'))
 if(!placeBlock(node,r))return
 if(!node.nextSibling){const p=document.createElement('p');p.append(document.createElement('br'));node.after(p)}
 change()
}
for(let i=2;i<=5;i++)act(columnPick,i+' 栏',()=>addLayout(i))
window.flyout('◫　分栏',columnPick)
act(menu,'◇　高亮块',()=>{
 const s=getSelection()
 if(!s.isCollapsed&&ed.contains(s.anchorNode)&&ed.contains(s.focusNode))paintSelection(s.getRangeAt(0),'block')
 else addLayout(0)
})
async function flush(){
 clearTimeout(timer);if(dirty&&!busy)await save()
 for(let i=0;i<100&&busy;i++)await new Promise(resolve=>setTimeout(resolve,50))
 return !dirty&&!blocked&&!busy
}
window.addEventListener('message',e=>{
 if(e.source!==parent||e.origin!==host||!e.data)return
 const {projects,id,error}=e.data
 if(error){state.textContent=error;return}
 if(!Array.isArray(projects))return
 project.replaceChildren()
 for(const p of projects)project.add(new Option(p.name,p.id))
 if(!projects.some(p=>p.id===id))project.add(new Option('当前项目',id))
 project.value=id;project.dataset.id=id;currentName=project.selectedOptions[0]?.text||'';project.title=currentName
})
post({action:'list'})
project.onchange=async()=>{const target=project.value;project.value=project.dataset.id;if(await flush())post({action:'switch',target})}
$('#rename').onclick=()=>dialog('修改项目及文件夹名称',[['项目名称',currentName]],async name=>{
 if(!name||/[\\/]/.test(name)){state.textContent='项目名无效';return}
 if(name!==currentName&&await flush())post({action:'rename',name})
})
async function readDraft(){
 const res=await fetch(reviewURL,{cache:'no-store'})
 if(res.status===404){draftTag=null;return null}
 if(!res.ok||!res.headers.get('etag'))throw Error('无法读取修订稿')
 draftTag=res.headers.get('etag');return res.json()
}
async function checkDraft(){
 if(!reviewURL||title.disabled)return
 try{if((await readDraft())?.draft)mode.options[1].text='修订 · 有草稿'}catch(e){state.textContent=e.message}
}
async function putDraft(data){
 const res=await fetch(reviewURL,{method:'PUT',headers:draftTag?{'If-Match':draftTag}:{'If-None-Match':'*'},body:JSON.stringify(data)})
 if(!res.ok)throw Error(res.status===412?'修订稿已被修改，请复制后重开':'修订未保存，请检查写入权限')
 draftTag=res.headers.get('etag')
}
async function saveReview(){
 if(!dirty||busy||blocked)return
 busy=true;dirty=false
 try{await putDraft({base:baseline,tag:versionAtStart,draft:serialize()});state.textContent='修订已保存';mode.options[1].text='修订 · 有草稿';busy=false;if(dirty)saveReview()}
 catch(e){busy=false;dirty=true;state.textContent=e.message}
}
function displayMode(v){
 mode.value=v;reading=v==='read';reviewing=v==='review'
 document.body.classList.toggle('read',reading);ed.contentEditable=String(!reading);title.disabled=reading
 $('#review').hidden=!reviewing;rail.hidden=true;closePanels();$('#tools').replaceChildren()
 ed.querySelectorAll('[data-active]').forEach(e=>e.removeAttribute('data-active'))
}
mode.onchange=async()=>{
 const v=mode.value,old=reviewing?'review':reading?'read':'edit';mode.value=old
 if(!await flush())return
 mode.disabled=true
 try{
 if(v==='review'){
 const d=await readDraft()
 if(dirty||busy)return
 baseline=d?.draft?d.base:serialize();versionAtStart=d?.draft?d.tag:tag
 if(d?.draft)restore(d.draft)
 state.textContent='修订中'
 }else if(reviewing){restore(baseline);tag=versionAtStart;state.textContent='原稿'}
 displayMode(v)
 if(v!=='review')await start(true)
 }catch(e){state.textContent=e.message}finally{mode.disabled=false}
}
$('#compare').onclick=()=>{
 dialog('原稿与修订稿',[],()=>{});box.classList.add('preview');$('#cancel').hidden=true
 const pair=document.createElement('div');pair.className='pair';fields.append(pair)
 for(const [name,data] of [['原稿',baseline],['修订稿',serialize()]]){
 const section=document.createElement('section'),h=document.createElement('h3');h.textContent=name+' · '+data.title
 section.append(h);section.insertAdjacentHTML('beforeend',clean(data.html,true));pair.append(section)
 }}
async function resolveDraft(accept){
 if(!await flush())return
 if(accept&&versionAtStart!==tag){state.textContent='原稿已变化，请对照后手动合并';return}
 mode.disabled=true;ed.contentEditable='false';title.disabled=true
 try{
 if(accept){
 const obj=serialize(),h=document.createElement('h1');h.textContent=obj.title
 const res=await fetch(url,{method:'PUT',headers:versionAtStart?{'If-Match':versionAtStart}:{'If-None-Match':'*'},body:'<!doctype html><meta charset="utf-8">'+h.outerHTML+obj.html})
 if(!res.ok)throw Error(res.status===412?'原稿已变更，已保留修订稿，请手动合并':'无法写入原稿')
 tag=res.headers.get('etag');baseline=obj;versionAtStart=tag
 }
 await putDraft({});if(!accept){restore(baseline);tag=versionAtStart}
 mode.options[1].text='修订';displayMode('edit');state.textContent=accept?'已采纳':'已放弃修订';await start(true)
 }catch(e){state.textContent=e.message}
 finally{mode.disabled=false;title.disabled=false;ed.contentEditable='true'}
}
$('#accept').onclick=()=>dialog('将全部修订写入原稿？',[],()=>resolveDraft(true))
$('#reject').onclick=()=>dialog('放弃这份修订草稿？',[],()=>resolveDraft(false))


ed.addEventListener('input',()=>rail.hidden=true)
ed.addEventListener('keydown',e=>{
 if(e.key!=='Enter'||reading||e.isComposing)return
 const s=getSelection(),n=s.anchorNode
 const b=(n?.nodeType===1?n:n?.parentElement)?.closest('[data-kind=column],[data-kind=callout]')
 if(!b)return
 if(e.metaKey||e.ctrlKey){
 e.preventDefault()
 const block=b.closest('[data-kind=columns]')||b,p=document.createElement('p');p.append(document.createElement('br'));block.after(p)
 const r=document.createRange();r.setStart(p,0);r.collapse(true);chooseRange(r);change()
 }else if(!b.querySelector('td,th')){e.preventDefault();document.execCommand('insertLineBreak')}
})
