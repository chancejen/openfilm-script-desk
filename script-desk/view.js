;(()=>{
const pane=$('#scroll'),paper=$('article'),hand=$('#hand'),slider=$('#scale')
let initialized=false,zoom=1,kind='width',manual=false,space=false,drag=null,scheduled=0
function layout(next,level=zoom,x,y){
 const box=pane.getBoundingClientRect(),old=paper.getBoundingClientRect()
 const px=(x??box.left+pane.clientWidth/2)-box.left,py=(y??box.top+pane.clientHeight/2)-box.top
 const anchorX=(box.left+px-old.left)/zoom,anchorY=(box.top+py-old.top)/zoom
 const w=pane.clientWidth,h=pane.clientHeight
 if(!w||!h)return
 closePanels();rail.hidden=true;kind=next
 const max={normal:880,wide:1180,full:Infinity}[document.body.dataset.width]||Infinity
 const width=Math.min(w,max)
 pane.toggleAttribute('data-compact',width<620)
 pane.toggleAttribute('data-fit',kind!=='manual')
 paper.style.margin='0 auto'
 paper.style.width=width+'px'


 if(next==='manual')zoom=Math.max(.1,Math.min(4,level))
 else{
  paper.style.zoom='1'
  const fit=Math.min(1,(w-2)/Math.max(width,paper.scrollWidth))
  zoom=next==='all'?Math.max(.001,Math.min(fit,(h-6)/Math.max(1,paper.scrollHeight))):Math.max(.1,fit>.99?1:fit)
 }
 paper.style.zoom=String(zoom)
 paper.style.margin=next==='manual'?(Math.ceil(h/2)/zoom)+'px '+(Math.ceil(w/2)/zoom)+'px':'0 auto'
 const now=paper.getBoundingClientRect()
 if(!initialized||next==='all'){initialized=true;pane.scrollLeft=0;pane.scrollTop=0}
 else{
  pane.scrollLeft=next==='width'?0:pane.scrollLeft+now.left-box.left+anchorX*zoom-px
  pane.scrollTop+=now.top-box.top+anchorY*zoom-py
 }
 slider.value=Math.round(zoom*100)
 $('#percent').textContent=(zoom<.01?'<1':Math.round(zoom*100))+'%'
 $('#fitW').setAttribute('aria-pressed',next==='width')
 $('#fitAll').setAttribute('aria-pressed',next==='all')
}
function update(){cancelAnimationFrame(scheduled);scheduled=requestAnimationFrame(()=>layout(kind))}
$('#fitW').onclick=()=>layout('width')
$('#fitAll').onclick=()=>layout('all')
$('#percent').onclick=()=>layout('width',1)
$('#minus').onclick=()=>layout('manual',Math.round(zoom*10-1)/10)
$('#plus').onclick=()=>layout('manual',Math.round(zoom*10+1)/10)
slider.oninput=()=>layout('manual',+slider.value/100)
$('#width').addEventListener('change',()=>layout('width'))
new ResizeObserver(update).observe(pane)
new ResizeObserver(()=>{if(kind==='all')update()}).observe(paper)
pane.addEventListener('wheel',e=>{
 if(!e.ctrlKey&&!e.metaKey)return
 e.preventDefault();layout('manual',zoom*Math.exp(-e.deltaY*(e.deltaMode===1 ? .06 : .008)),e.clientX,e.clientY)
},{passive:false})
function grab(){document.body.classList.toggle('grab',manual||space);hand.setAttribute('aria-pressed',String(manual));hand.textContent=manual?'恢复选择':'✋ 拖动'}
hand.onclick=()=>{manual=!manual;grab()}
window.addEventListener('keydown',e=>{
 if(box.open||e.isComposing)return
 if((e.ctrlKey||e.metaKey)&&['=','+','-','0'].includes(e.key)){
 e.preventDefault();e.stopPropagation();layout(e.key==='0'?'width':'manual',e.key==='0'?1:zoom+(e.key==='-'?-.1:.1));return
 }
 if(e.code==='Space'&&!e.target.isContentEditable&&!e.target.closest('textarea,input,select,button')){
 e.preventDefault();space=true;grab()
 }
},true)
window.addEventListener('keyup',e=>{if(e.code==='Space'){space=false;grab()}})
window.addEventListener('blur',()=>{space=false;drag=null;document.body.classList.remove('dragging');grab()})
pane.addEventListener('pointerdown',e=>{
 if(e.button!==1&&!(e.button===0&&(manual||space)))return
 e.preventDefault();e.stopPropagation();pane.setPointerCapture(e.pointerId)
 drag={x:e.clientX,y:e.clientY,left:pane.scrollLeft,top:pane.scrollTop}
 document.body.classList.add('dragging')
},true)
pane.addEventListener('pointermove',e=>{
 if(!drag)return
 pane.scrollLeft=drag.left+drag.x-e.clientX;pane.scrollTop=drag.top+drag.y-e.clientY
},true)
pane.addEventListener('lostpointercapture',()=>{drag=null;document.body.classList.remove('dragging')})
pane.addEventListener('click',e=>{
 if(manual||space){e.preventDefault();e.stopPropagation();return}
 if((e.target===pane||e.target===paper)&&!reading&&!title.disabled&&getSelection().isCollapsed){
 const r=document.createRange();r.selectNodeContents(ed);r.collapse(false);chooseRange(r)
 }
},true)
layout('width')
})()
