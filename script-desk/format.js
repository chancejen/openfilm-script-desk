function lineAt(r){
 let n=r.startContainer
 if(n===ed)n=ed.childNodes[r.startOffset]||ed.lastChild||ed
 if(n.nodeType===3&&n.parentNode===ed)return n
 return (n.nodeType===1?n:n.parentElement).closest('p,li,h2,h3,h4,pre,blockquote,td,th,div')||ed
}
function setRail(r){
 const n=lineAt(r),has=!!n.textContent.trim()
 $('#style').hidden=!has;$('#add').hidden=has
}
function belowBlock(el){
 if(!ed.contains(el))return
 const p=document.createElement('p');p.append(document.createElement('br'))
 if(el===ed)ed.append(p);else el.after(p)
 const r=document.createRange();r.setStart(p,0);r.collapse(true);chooseRange(r);change()
 hoverRange=r;setRail(r);rail.hidden=false
 const b=p.getBoundingClientRect();rail.style.left=Math.max(3,b.left-39)+'px';rail.style.top=b.top+'px';showPanel(menu)
}
function popupButton(parent,icon,name,fn){
 const b=document.createElement('button');b.className='item';b.title=name;b.onmousedown=e=>e.preventDefault()
 const i=document.createElement('span');i.textContent=icon;b.append(i,document.createTextNode(name));parent.append(b);b.onclick=fn;return b
}
function divider(p){p.append(document.createElement('hr'))}
function anchorPanel(p,x,y){
 p.style.left=Math.max(4,Math.min(innerWidth-p.offsetWidth-5,x))+'px'
 p.style.top=Math.max(4,Math.min(innerHeight-p.offsetHeight-5,y))+'px'
}
;(()=>{
 bar.replaceChildren()
 let range,block
 function open(){
  const s=getSelection()
  if(!s.rangeCount||!ed.contains(s.anchorNode))return
  range=s.getRangeAt(0).cloneRange();block=lineAt(range)
  for(const b of bar.querySelectorAll('[data-fmt]'))b.classList.toggle('on',b.dataset.fmt===(block.localName||'p')||(b.dataset.fmt==='p'&&block.localName==='div'))
  const pos=rail.getBoundingClientRect()
  anchorPanel(bar,pos.left>bar.offsetWidth+8?pos.left-bar.offsetWidth-4:pos.right+5,pos.top-55)
 }
 new MutationObserver(()=>{if(!bar.hidden)open()}).observe(bar,{attributes:true,attributeFilter:['hidden']})
 function run(fn,whole=false){
  if(!range||!ed.contains(range.startContainer)||reading)return
  const r=range.cloneRange()
  if(whole&&r.collapsed&&block!==ed)r.selectNodeContents(block)
  closePanels();chooseRange(r);fn(r);change();rail.hidden=true
 }
 function item(icon,name,fn){return popupButton(bar,icon,name,()=>run(fn,true))}
 item('❝','引用内容',r=>quoteScript(r.toString()))
 divider(bar)
 const grid=document.createElement('div');grid.className='formatGrid';bar.append(grid)
 for(const [label,hint,cmd] of [['T','正文','p'],['H₁','一级标题','h2'],['H₂','二级标题','h3'],['H₃','三级标题','h4'],['1.☰','有序列表','insertOrderedList'],['•☰','无序列表','insertUnorderedList'],['B','加粗','bold'],['𝘐','斜体','italic'],['U̲','下划线','underline'],['S̶','删除线','strikeThrough'],['{ }','代码块','pre'],['❝','镜头备注','blockquote']]){
  const b=document.createElement('button');b.title=hint;b.setAttribute('aria-label',hint);b.textContent=label;b.dataset.fmt=cmd
  b.onmousedown=e=>e.preventDefault();b.onclick=()=>run(()=>{if(['p','h2','h3','h4','pre','blockquote'].includes(cmd))document.execCommand('formatBlock',false,cmd);else document.execCommand(cmd)},true)
  grid.append(b)
 }
 divider(bar)
 function submenu(symbol,label,options){
  const b=popupButton(bar,symbol,label,()=>{area.hidden=!area.hidden;anchorPanel(bar,parseFloat(bar.style.left),parseFloat(bar.style.top))})
  b.classList.add('sub');const area=document.createElement('div');area.className='mini';area.hidden=true;bar.append(area)
  for(const [text,fn,color] of options){
   const c=document.createElement('button');c.title=text;c.setAttribute('aria-label',text);if(color)c.style.background=color;else c.textContent=text
   c.onmousedown=e=>e.preventDefault();c.onclick=()=>{area.hidden=true;run(fn,true)};area.append(c)
  }
 }
 const element=()=>{if(block.nodeType===3){const p=document.createElement('p');block.replaceWith(p);p.append(block);block=p}return block}
 submenu('☰','缩进和对齐',[['减少',()=>adjust(-24)],['增加',()=>adjust(24)],...['左','中','右'].map((v,i)=>[v,()=>document.execCommand(['justifyLeft','justifyCenter','justifyRight'][i])])])
 function adjust(n){const el=element();if(el!==ed)el.style.paddingLeft=Math.min(144,Math.max(0,(parseInt(el.style.paddingLeft)||0)+n))+'px'}
 item('◉','文字颜色',r=>pickInk(r,'fg'))
 item('▧','文字底色',r=>pickInk(r,'bg'))
 item('◇','高亮块',r=>paintSelection(r,'block'))
 item('▣','镜头说明',r=>paintSelection(r,'shot'))
 item('T','恢复口播样式',r=>paintSelection(r,'voice'))
 divider(bar)
 item('↺','清除格式',()=>{document.execCommand('removeFormat');if(block.style&&block!==ed){block.style.color='';block.style.textAlign='';block.style.paddingLeft=''}})
 item('✂','剪切',()=>document.execCommand('cut'))
 item('⧉','复制',()=>document.execCommand('copy'))
 item('⌫','删除',r=>{if(block!==ed&&block.localName!=='td'&&block.localName!=='th'&&r.toString()===block.textContent)block.remove();else r.deleteContents()})
 divider(bar)
 item('＋','在下方添加',()=>belowBlock(block))
})()
ed.addEventListener('paste',e=>{
 if(reading||title.disabled)return
 const html=e.clipboardData.getData('text/html')
 if(!html.includes('<!--script-desk-table-->'))return
 const t=document.createElement('template');t.innerHTML=clean(html,true)
 const table=t.content.querySelector('table')
 if(!table||!table.rows.length||!table.rows[0].cells.length)return
 e.preventDefault();e.stopImmediatePropagation();placeBlock(table,cursorRange())
},true)
