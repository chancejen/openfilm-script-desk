;(()=>{
const layer=document.createElement('div'),line=document.createElement('div'),pane=$('#scroll')
layer.id='tableHandles';line.id='tableLine';line.hidden=true
document.body.append(layer,line)
let table,cell,drag,tid,locked=false
function hide(){if(locked)return;clearPick();clearTimeout(tid);tid=null;layer.replaceChildren();line.hidden=true;table=null}
function cols(t){
 let g=t.querySelector('colgroup')
 if(!g){g=document.createElement('colgroup');t.prepend(g)}
 while(g.children.length<t.rows[0].cells.length)g.append(document.createElement('col'))
 return [...g.children]
}
function rect(el){return el.getBoundingClientRect()}
function setWidths(t,sizes){
 const sum=sizes.reduce((a,b)=>a+b,0)
 cols(t).forEach((c,i)=>c.setAttribute('width',((sizes[i]||1)*100/sum).toFixed(4)+'%'))
}
function insert(axis,i){
 const t=table
 if(!t||!ed.contains(t)||reading)return
 const hr=rowHeader(t),hc=colHeader(t)
 if(axis==='row'){
 const n=t.rows[0].cells.length,r=t.insertRow(i)
 for(let j=0;j<n;j++)r.insertCell().append(document.createElement('br'))
 cell=r.cells[0]
 }else{
 const prev=[...t.rows[0].cells].map(c=>rect(c).width);prev.splice(i,0,rect(t).width/prev.length)
 const group=cols(t)[0].parentElement
 group.insertBefore(document.createElement('col'),group.children[i]||null)
 for(const row of t.rows){
 const c=document.createElement(row.cells[0]?.localName==='th'&&row.rowIndex===0?'th':'td')
 c.append(document.createElement('br'));row.insertBefore(c,row.cells[i]||null)
 }
 setWidths(t,prev);cell=t.rows[0].cells[i]
 }
 const yy=cell.parentElement.rowIndex,xx=cell.cellIndex;headers(t,hr,hc);cell=t.rows[yy].cells[xx]
 const r=document.createRange();r.selectNodeContents(cell);r.collapse(true);chooseRange(r)
 change();show(t,cell)
}
function btn(label,x,y,fn,cls='dot'){
 const b=document.createElement('button');b.className=cls;b.title=label;b.setAttribute('aria-label',label)
 Object.assign(b.style,{left:x+'px',top:y+'px'})
 b.onmousedown=e=>e.preventDefault();b.onclick=fn;layer.append(b);return b
}
function trace(axis,p,t){
 const r=rect(t);line.hidden=false
 Object.assign(line.style,{left:(axis==='col'?p:r.left)+'px',top:(axis==='row'?p:r.top)+'px',width:(axis==='col'?2:r.width)+'px',height:(axis==='row'?2:r.height)+'px'})
}
function show(t,c){
 if(!t||reading||title.disabled||document.body.classList.contains('grab')||!ed.contains(t)||!t.rows.length)return hide()
 if(drag)return
 clearPick();table=t;cell=c||t.rows[0].cells[0];clearTimeout(tid);tid=null;line.hidden=true;layer.replaceChildren()
 const r=rect(t),v=rect(pane)
 const dot=(axis,i,p)=>{
 const x=axis==='col'?p:r.left-13,y=axis==='row'?p:r.top-13
 if(y<v.top+6||y>v.bottom-5||x<v.left+5||x>v.right-5)return
 const b=btn(axis==='col'?'插入列':'插入行',x,y,()=>insert(axis,i))
 b.onmouseenter=()=>trace(axis,p,t);b.onmouseleave=()=>line.hidden=true
 }
 ;[...t.rows].forEach((row,i)=>dot('row',i,rect(row).top));dot('row',t.rows.length,r.bottom)
 ;[...t.rows[0].cells].forEach((col,i)=>dot('col',i,rect(col).left));dot('col',t.rows[0].cells.length,r.right)
 const y=Math.max(v.top+15,r.top-14)
 const grip=btn('拖动表格',r.left-34,y,null,'grip');grip.textContent='⠿'
 grip.onpointerdown=e=>{locked=true;window.moveScriptBlock(e,t)}
 grip.onlostpointercapture=()=>{locked=false;hide()}
 const more=btn('表格操作',r.left-56,y,()=>openMenu(t,more),'grip tableMenu');more.textContent='▦'
 function axisButton(axis,i,start,end){
  const isCol=axis==='col',mid=(start+end)/2
  const x=isCol?mid:r.left-12,y=isCol?r.top-12:mid
  if(x<v.left||x>v.right||y<v.top+4||y>v.bottom-4||end-start<20)return
  const b=btn(isCol?'选择整列':'选择整行',x,y,()=>pick(t,axis,i),'strip '+axis)
  b.style[isCol?'width':'height']=Math.max(8,end-start-22)+'px'
 }
 ;[...t.rows].forEach((row,i)=>{const b=rect(row);axisButton('row',i,b.top,b.bottom)})
 ;[...t.rows[0].cells].forEach((c,i)=>{const b=rect(c);axisButton('col',i,b.left,b.right)})
 const size=btn('拖动调整整个表格大小',r.right+1,r.bottom+1,null,'resizeTable')
 size.onpointerdown=e=>{
  e.preventDefault();locked=true;size.setPointerCapture(e.pointerId)
  const zoom=Number($('article').style.zoom)||1,rows=[...t.rows],heights=rows.map(row=>rect(row).height/zoom),parentW=rect(t.parentElement).width
  ;[...layer.children].forEach(el=>{if(el!==size)el.hidden=true})
  size.onpointermove=ev=>{
   let width=Math.max(100,Math.min(parentW*3,r.width+ev.clientX-e.clientX))
   let factor=ev.shiftKey?width/r.width:Math.max(.1,(r.height+ev.clientY-e.clientY)/r.height)
   t.style.width=Math.max(10,100*width/parentW).toFixed(2)+'%'
   rows.forEach((row,i)=>row.setAttribute('height',Math.max(32,Math.min(5000,Math.round(heights[i]*factor)))))
   const now=rect(t);size.style.left=now.right+'px';size.style.top=now.bottom+'px'
  }
  size.onlostpointercapture=()=>{locked=false;size.onpointermove=null;change();show(t)}
 }
}
let picked=[],popup=null
function clearPick(){for(const c of picked)c.removeAttribute('data-picked');picked=[];popup?.remove();popup=null}
function rowHeader(t){return t.dataset.headrow!==undefined?t.dataset.headrow==='1':[...t.rows[0].cells].every(c=>c.tagName==='TH')}
function colHeader(t){return t.dataset.headcol!==undefined?t.dataset.headcol==='1':[...t.rows].every(r=>r.cells[0]?.tagName==='TH')}
function headers(t,a,b){
 t.dataset.headrow=+a;t.dataset.headcol=+b
 for(const row of t.rows)for(const c of [...row.cells]){
  const tag=(a&&row.rowIndex===0)||(b&&c.cellIndex===0)?'th':'td'
  if(c.localName===tag)continue
  const n=document.createElement(tag);n.style.cssText=c.style.cssText;n.append(...c.childNodes);c.replaceWith(n)
 }
}
function removeBand(t,axis,i){
 if(!confirm('删除所选'+(axis==='row'?'行':'列')+'及其中的内容？'))return
 const a=rowHeader(t),b=colHeader(t)
 if(axis==='row')t.rows[i].remove()
 else{
 const sizes=[...t.rows[0].cells].map(c=>rect(c).width);sizes.splice(i,1);cols(t)[i].remove()
 for(const row of t.rows)row.cells[i]?.remove()
 setWidths(t,sizes)
 }
 headers(t,a,b);change();hide()
}
function pick(t,axis,i){
 clearPick();clearTimeout(tid);tid=null;getSelection().removeAllRanges();ed.querySelectorAll('[data-active]').forEach(c=>c.removeAttribute('data-active'))
 const isCol=axis==='col'
 picked=isCol?[...t.rows].map(row=>row.cells[i]).filter(Boolean):[...t.rows[i].cells]
 picked.forEach(c=>c.dataset.picked='1')
 const p=popup=document.createElement('div');p.className='pop band';layer.append(p)
 const text=()=>picked.map(c=>c.innerText).join(isCol?'\n':'\t')
 function action(label,name,fn){
 const b=document.createElement('button');b.title=name;b.setAttribute('aria-label',name);b.textContent=label;b.onmousedown=e=>e.preventDefault();b.onclick=fn;p.append(b)
 }
 if(!isCol&&i>0)action('画布 ↗','发送这一镜',()=>{window.openCanvasDraft(t,i);hide()})
 action('❝ 引用内容','引用内容',()=>quoteScript(text()))
 for(const [label,key,on,off] of [['B','fontWeight','700','400'],['𝘐','fontStyle','italic','normal'],['U̲','textDecorationLine','underline','none'],['A','backgroundColor','rgb(255, 237, 161)','']]){
 action(label,({B:'加粗','𝘐':'斜体','U̲':'下划线',A:'底色'})[label],()=>{
 const val=picked[0].style[key]===on?off:on
 picked.forEach(c=>{c.style[key]=val;if(key==='backgroundColor')c.style.color=val?'#3b3318':''});change()
 })
 }
 action('居中','水平居中',()=>{const align=picked[0].style.textAlign==='center'?'left':'center';picked.forEach(c=>c.style.textAlign=align);change()})
 action('复制','复制所选内容',async()=>{try{await navigator.clipboard.writeText(text());deskNotice('已复制')}catch{deskNotice('复制失败，请检查剪贴板权限')}})
 action(isCol?'＋列':'＋行','在后面插入',()=>insert(axis,i+1))
 if((isCol?t.rows[0].cells.length:t.rows.length)>1)action('删除','删除所选',()=>removeBand(t,axis,i))
 const b=rect(picked[0]),v=rect(pane);anchorPanel(p,b.left,Math.max(v.top+3,b.top-p.offsetHeight-25))
}
function openMenu(t,button){
 clearPick();clearTimeout(tid);tid=null
 const p=popup=document.createElement('div');p.className='pop tablePop';layer.append(p)
 const action=(icon,name,fn)=>popupButton(p,icon,name,()=>{if(!ed.contains(t))return;fn()})
 const update=fn=>{fn();change();show(t)}
 action('↗','送到画布',()=>{window.openCanvasDraft(t);hide()})
 action('❝','引用内容',()=>{quoteScript(t.innerText);hide()})
 divider(p)
 async function copy(cut){
 try{
 const html=clean(t.outerHTML)
 await navigator.clipboard.write([new ClipboardItem({'text/plain':new Blob([t.innerText],{type:'text/plain'}),'text/html':new Blob(['<!--script-desk-table-->'+html],{type:'text/html'})})])
 if(cut&&ed.contains(t)&&!reading&&clean(t.outerHTML)===html){t.remove();change()}
 hide();deskNotice(cut?'表格已剪切':'表格已复制')
 }catch{deskNotice('无法访问剪贴板，表格已保留')}
 }
 action('✂','剪切',()=>copy(true));action('⧉','复制',()=>copy(false))
 action('▦','复制一份表格',()=>update(()=>t.after(t.cloneNode(true))))
 action('⌫','删除表格',()=>{if(confirm('移除整个表格及其内容？')){t.remove();hide();change()}})
 divider(p)
 const a=rowHeader(t),b=colHeader(t)
 for(const [label,checked,fn] of [['标题行',a,()=>headers(t,!a,b)],['标题列',b,()=>headers(t,a,!b)]]){
 const item=action('▤',label,()=>update(fn));item.setAttribute('role','switch');item.setAttribute('aria-checked',String(checked))
 }
 action('↔','均分列宽',()=>update(()=>setWidths(t,[...t.rows[0].cells].map(()=>1))))
 action('⤢','恢复满宽',()=>update(()=>{t.style.width='100%'}))
 divider(p);action('＋','在下方添加',()=>{hide();belowBlock(t)})
 const r=rect(button);anchorPanel(p,r.right+3,r.top)
}
document.addEventListener('mousedown',e=>{if(!layer.contains(e.target))clearPick()})
window.tableUI={show,hide}
function edge(e,c){
 const r=rect(c),x=e.clientX,y=e.clientY,t=c.closest('table')
 if(Math.abs(y-r.bottom)<5)return ['row',c.parentElement.rowIndex,r.bottom]
 if(Math.abs(y-r.top)<5&&c.parentElement.rowIndex)return ['row',c.parentElement.rowIndex-1,r.top]
 if(Math.abs(x-r.right)<6&&c.cellIndex<t.rows[0].cells.length-1)return ['col',c.cellIndex,r.right]
 if(Math.abs(x-r.left)<6&&c.cellIndex)return ['col',c.cellIndex-1,r.left]
}
document.addEventListener('pointermove',e=>{
 if(drag||locked||popup)return
 if(document.querySelector('#bubble:not([hidden])'))return
 if(layer.contains(e.target)){clearTimeout(tid);tid=null;return}
 const c=e.target.closest('#ed td,#ed th')
 if(!c||reading||document.body.classList.contains('grab')){
 ed.style.cursor='';line.hidden=true
 if(!popup&&table&&!tid)tid=setTimeout(hide,250)
 return
 }
 clearTimeout(tid);tid=null
 const t=c.closest('table');if(t!==table)show(t,c)
 cell=c
 const hit=edge(e,c);ed.style.cursor=hit?hit[0]+'-resize':''
 if(hit)trace(hit[0],hit[2],t);else line.hidden=true
})
ed.addEventListener('pointerdown',e=>{
 const c=e.target.closest('td,th')
 if(!c||reading||e.button!==0||document.body.classList.contains('grab'))return
 const hit=edge(e,c);if(!hit)return
 e.preventDefault();e.stopPropagation()
 const [axis,i,p]=hit,t=c.closest('table')
 drag={t,axis,i,p,x:e.clientX,y:e.clientY,sizes:[...t.rows[0].cells].map(a=>rect(a).width),height:rect(t.rows[i]||c.parentElement).height}
 layer.replaceChildren();ed.setPointerCapture(e.pointerId)
},true)
ed.addEventListener('pointermove',e=>{
 if(!drag)return
 const {t,axis,i,p,x,y,sizes,height}=drag
 if(axis==='row'){
 const z=Number($('article').style.zoom)||1
 t.rows[i].setAttribute('height',Math.max(32,Math.min(5000,Math.round((height+e.clientY-y)/z))))
 trace(axis,rect(t.rows[i]).bottom,t)
 }else{
 const min=Math.min(45,sizes[i]/2,sizes[i+1]/2),d=Math.max(min-sizes[i],Math.min(sizes[i+1]-min,e.clientX-x))
 const next=sizes.slice();next[i]+=d;next[i+1]-=d;setWidths(t,next);trace(axis,p+d,t)
 }
})
ed.addEventListener('lostpointercapture',()=>{if(drag){drag=null;hide();change()}})
pane.addEventListener('scroll',hide);window.addEventListener('resize',hide)
document.addEventListener('keydown',e=>{if(e.key==='Escape')hide()})
})()
