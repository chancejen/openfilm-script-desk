;(()=>{
const bubble=document.createElement('div'),toast=document.createElement('div')
bubble.id='bubble';bubble.hidden=true;toast.id='notice';toast.setAttribute('role','status');toast.hidden=true
document.body.append(bubble,toast)
let timer,held,request,pending='',last=0
function notify(text){clearTimeout(timer);toast.textContent=text;toast.hidden=false;timer=setTimeout(()=>toast.hidden=true,3400)}
function control(label,hint,fn,read=false){
 const b=document.createElement('button');b.textContent=label;b.title=hint;b.setAttribute('aria-label',hint)
 if(!read)b.className='writeOnly'
 b.onmousedown=e=>e.preventDefault()
 b.onclick=()=>{
 if(!held||!ed.contains(held.commonAncestorContainer))return
 chooseRange(held.cloneRange());fn()
 }
 bubble.append(b)
}
window.deskNotice=notify
window.quoteScript=text=>{
 if(!text.trim())return
 pending=text;request=crypto.randomUUID()
 post({action:'quote',request,text,file:fileName(current),doc:(title.value||docList.title)+(reviewing?'（修订稿）':'')})
 bubble.hidden=true;const id=request
 setTimeout(()=>{if(request===id){notify('未收到引用确认，请检查左侧草稿');request=null}},4500)
}
control('画布 ↗','送到画布',()=>{window.openCanvasDraft(getSelection().toString());bubble.hidden=true},true)
control('❝  引用内容','引用到 OpenFilm 对话草稿',()=>window.quoteScript(getSelection().toString()),true)
window.addEventListener('message',async e=>{
 if(e.origin!==host||e.source!==parent||!request)return
 if(e.data?.quoted===request){
 request=null;pending='';notify('已加入左侧对话草稿'+(e.data.count>1?' · '+e.data.count+' 条':'')+'，未发送')
 }else if(e.data?.quoteFailed===request){
 request=null
 try{await navigator.clipboard.writeText(pending);notify('当前版本未能直接引用，已复制，请粘贴到对话框')}
 catch{notify('未能直接引用，请按 ⌘C 复制选区')}
 }
})
control('T ▾','文字样式',()=>{bubble.hidden=true;hoverRange=held.cloneRange();setRail(hoverRange);rail.hidden=false;rail.style.left=bubble.style.left;rail.style.top=bubble.style.top;showPanel(bar)})
for(const [label,cmd,hint] of [['𝐁','bold','加粗'],['S̶','strikeThrough','删除线'],['𝐼','italic','斜体'],['U̲','underline','下划线'],['≡','justifyCenter','居中'],['☰','justifyLeft','左对齐']]){
 control(label,hint,()=>{document.execCommand(cmd,false);change();position()})
}
control('↗','添加链接',()=>{bubble.hidden=true;[...menu.children].find(b=>b.textContent.includes('超链接')).click()})
control('A','文字高亮',()=>{
 if(held.startContainer!==held.endContainer||held.startContainer.nodeType!==3){notify('请选择同一段连续文字来高亮');return}
 const mark=document.createElement('mark')
 if(held.startContainer.parentElement.closest('mark')){
 const old=held.startContainer.parentElement.closest('mark');old.replaceWith(...old.childNodes)
 }else held.surroundContents(mark)
 bubble.hidden=true;change()
})
function position(){
 const s=getSelection()
 if(!bar.hidden||!menu.hidden||!s.rangeCount||s.isCollapsed||!ed.contains(s.anchorNode)||!ed.contains(s.focusNode)||!s.toString().trim()||box.open||document.body.classList.contains('grab')){bubble.hidden=true;return}
 held=s.getRangeAt(0).cloneRange()
 const r=held.getBoundingClientRect(),v=$('#scroll').getBoundingClientRect()
 if(r.bottom<v.top||r.top>v.bottom)return bubble.hidden=true
 rail.hidden=true;window.tableUI.hide();bubble.hidden=false
 bubble.style.left=Math.max(5,Math.min(innerWidth-bubble.offsetWidth-5,(r.left+r.right-bubble.offsetWidth)/2))+'px'
 bubble.style.top=Math.max(3,Math.min(innerHeight-bubble.offsetHeight-4,r.top>v.top+bubble.offsetHeight+10?r.top-bubble.offsetHeight-8:r.bottom+7))+'px'
}
document.addEventListener('selectionchange',()=>{clearTimeout(last);last=setTimeout(position,110)})
ed.addEventListener('mouseup',()=>requestAnimationFrame(position))
$('#scroll').addEventListener('scroll',()=>bubble.hidden=true)
document.addEventListener('mousedown',e=>{if(!bubble.contains(e.target))bubble.hidden=true})
document.addEventListener('keydown',e=>{if(e.key==='Escape')bubble.hidden=true})
})()
