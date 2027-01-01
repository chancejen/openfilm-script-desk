(()=>{
const make=t=>document.createElement(t),tools=$('#tools'),picker=$('#picker'),file=$('#file'),guide=$('#guide')
let anchor,active
function button(parent,text,fn){
 const b=make('button');b.textContent=text;b.onmousedown=e=>e.preventDefault();b.onclick=fn;parent.append(b);return b
}
function caret(el,end=false){
 const r=document.createRange();r.selectNodeContents(el);r.collapse(!end);ed.focus();getSelection().removeAllRanges();getSelection().addRange(r)
}
function point(){
 const s=getSelection()
 if(s.rangeCount&&ed.contains(s.anchorNode)){const r=s.getRangeAt(0).cloneRange();r.collapse(true);return r}
 const r=document.createRange();r.selectNodeContents(ed);r.collapse(false);return r
}
function topNode(n){while(n&&n!==ed&&n.parentNode!==ed)n=n.parentNode;return n}
function insert(node,r){
 if(!ed.contains(r.startContainer)){state.textContent='文档已更新，请重新插入';return false}
 const top=topNode(r.startContainer)
 if((node.tagName==='TABLE'||node.dataset.kind)&&top!==ed){
 if(top.nodeType===1&&top.matches('div,p')&&!top.textContent&&!top.querySelector('img,table'))top.replaceWith(node)
 else top.after(node)
 }else r.insertNode(node)
 if(node.dataset.kind){caret(node.querySelector('[data-kind=column]')||node)}else if(node.tagName==='TABLE'){
 if(!node.nextSibling){const p=make('p');p.append(make('br'));node.after(p)}
 caret(node.rows[0].cells[0]);select(node.rows[0].cells[0])
 }else{r.setStartAfter(node);r.collapse(true);select(node)}
 change();return true
}
window.placeBlock=insert;window.cursorRange=point
function build(rows,cols,labels){
 const t=make('table'),g=make('colgroup');t.append(g)
 for(let i=0;i<cols;i++){const c=make('col');c.width=(labels?[6.5,33.9,16.4,10.7,24.2,8.3][i]:100/cols)+'%';g.append(c)}
 const body=t.createTBody()
 for(let y=0;y<rows;y++){
 const row=body.insertRow();if(labels)row.setAttribute('height',y===1?'104':'43')
 for(let x=0;x<cols;x++){
 const c=make(y?'td':'th');if(!y&&labels)c.textContent=labels[x];else c.append(make('br'));row.append(c)
 }}
 closePanels();insert(t,anchor)
}
for(let y=1;y<=8;y++)for(let x=1;x<=8;x++){
 const b=button($('#grid'),'',()=>build(y,x));b.title=y+' 行 × '+x+' 列'
 b.onfocus=b.onmouseenter=()=>{$('#size').textContent=b.title;[...$('#grid').children].forEach((v,i)=>v.classList.toggle('lit',i%8<x&&i<8*y))}
}
window.flyout=(label,panel)=>{
 const show=()=>{
 if(title.disabled)return
 anchor=point();panel.hidden=false
 const rect=menu.getBoundingClientRect(),r=b.getBoundingClientRect()
 panel.style.left=Math.max(2,rect.right+panel.offsetWidth<=innerWidth?rect.right-2:rect.left>=panel.offsetWidth?rect.left-panel.offsetWidth+2:innerWidth-panel.offsetWidth-2)+'px'
 panel.style.top=Math.max(2,Math.min(r.top-6,innerHeight-panel.offsetHeight-6))+'px'
 }
 const b=button(menu,label+'　›',show);b.onmouseenter=b.onfocus=show
}
menu.addEventListener('mouseover',e=>{if(e.target.tagName==='BUTTON'){picker.hidden=true;$('#columnPick').hidden=true}})
window.flyout('▦　表格',picker)
button(menu,'▤　插入分镜表格',()=>{anchor=point();build(4,6,['镜号','画面 / 参考图','旁白','时长','音效','备注'])})
button(menu,'▧　图片',()=>{if(title.disabled)return;anchor=point();closePanels();file.click()})
document.addEventListener('keydown',e=>{if(e.key==='Escape'){picker.hidden=true;select(null)}})
function slider(label,min,max,val,fn){
 const l=make('label'),input=make('input');input.type='range';input.min=min;input.max=max;input.value=val;input.oninput=()=>{fn(+input.value);change()};l.append(label,input);tools.append(l)
}
function select(el){
 active?.removeAttribute('data-active');tools.replaceChildren();active=el
 if(!el||!ed.contains(el))return
 el.setAttribute('data-active','')
 const img=el.tagName==='IMG',t=el.closest('table'),block=img?el:t
 if(!img){window.tableUI?.show(t,el);return}
 const drag=button(tools,'⠿ 拖动',()=>{});drag.id='move';drag.onpointerdown=e=>move(e,block)
 if(img){
 slider('图宽',48,1000,el.getAttribute('width')||el.clientWidth,w=>el.width=w)
 button(tools,'移除图片',()=>{el.remove();select(null);change()});return
 }
}
window.moveScriptBlock=move
function move(e,block){
 e.preventDefault();const grip=e.currentTarget;grip.setPointerCapture(e.pointerId)
 let target,after
 grip.onpointermove=ev=>{
 const rect=ed.getBoundingClientRect(),sc=$('#scroll'),box=sc.getBoundingClientRect()
 if(ev.clientY<box.top+30)sc.scrollTop-=15
 if(ev.clientY>box.bottom-30)sc.scrollTop+=15
 const items=[...ed.childNodes].filter(n=>n!==block)
 const pos=n=>{const r=document.createRange();r.selectNode(n);return r.getBoundingClientRect()}
 target=items.find(n=>pos(n).bottom>=ev.clientY)||items.at(-1)
 if(!target)return
 const p=pos(target);after=ev.clientY>(p.top+p.bottom)/2
 Object.assign(guide.style,{left:rect.left+'px',width:rect.width+'px',top:(after?p.bottom:p.top)+'px'});guide.hidden=false
 }
 grip.onpointerup=()=>{guide.hidden=true;if(target&&target.parentNode===ed&&ed.contains(block)){if(after)target.after(block);else target.before(block);change()};grip.onpointermove=null}
 grip.onpointercancel=()=>{guide.hidden=true;grip.onpointermove=null}
}
ed.addEventListener('click',e=>select(reading?null:e.target.closest('td,th,img')))
ed.addEventListener('keydown',e=>{
 if(e.key!=='Tab')return
 const n=getSelection().anchorNode,c=(n?.parentElement===ed&&n.nodeType===3?null:(n?.nodeType===1?n:n?.parentElement))?.closest('td,th')
 if(reading||!c)return
 const cells=[...c.closest('table').querySelectorAll('td,th')],next=cells[cells.indexOf(c)+(e.shiftKey?-1:1)]
 if(next){e.preventDefault();caret(next);select(next)}
})
async function images(files,r){
 const sourceDoc=url
 if(!url||title.disabled)return
 for(const f of files){
 try{
 if(!/^image\/(png|jpeg|webp)$/.test(f.type))throw Error('支持 PNG、JPEG、WebP')
 const bitmap=await createImageBitmap(f),scale=Math.min(1,2048/Math.max(bitmap.width,bitmap.height)),canvas=make('canvas')
 canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale))
 canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close()
 const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/webp',.9))
 if(!blob||blob.type!=='image/webp')throw Error('图片转换失败')
 const src=new URL('assets/script-desk/'+crypto.randomUUID()+'.webp',url)
 const res=await fetch(src,{method:'PUT',headers:{'If-None-Match':'*'},body:blob})
 if(!res.ok)throw Error(res.status===403?'请允许脚本文档写入项目图片':'图片写入失败')
 const img=make('img');img.src=src.href;img.alt=f.name||'参考图';img.width=Math.min(canvas.width,560)
 if(sourceDoc!==url||reading||!insert(img,r))break
 }catch(err){state.textContent=err.message;break}
 }}
file.onchange=()=>{const files=[...file.files];file.value='';images(files,anchor)}
const paste=ed.onpaste
ed.onpaste=e=>{const files=[...e.clipboardData.files].filter(f=>f.type.startsWith('image/'));if(!files.length)return paste(e);e.preventDefault();images(files,point())}
ed.ondragover=e=>e.preventDefault()
ed.ondrop=e=>{e.preventDefault();const r=document.caretRangeFromPoint(e.clientX,e.clientY);images([...e.dataTransfer.files],r&&ed.contains(r.startContainer)?r:point())}
})()

