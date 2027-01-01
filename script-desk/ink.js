// Measure every text intersection before mutating the live Range.
function paintSelection(range,mode,color){
 if(reading||!ed.contains(range.startContainer)||!ed.contains(range.endContainer))return
 const walk=document.createTreeWalker(ed,NodeFilter.SHOW_TEXT),parts=[]
 for(let n=walk.nextNode();n;n=walk.nextNode()){
  if(!range.intersectsNode(n))continue
  const a=n===range.startContainer?range.startOffset:0,b=n===range.endContainer?range.endOffset:n.length
  if(a<b)parts.push({n,a,b})
 }
 if(!parts.length)return
 for(const {n,a,b} of parts.reverse()){
  if(b<n.length)n.splitText(b)
  const text=a?n.splitText(a):n
  // Separate partial selections from adjacent styled text, retaining other styles.
  let span=text.parentElement
  if(span.matches('span[data-ink],mark')){
   const old=span
   span=old.cloneNode(false)
   const after=old.cloneNode(false)
   while(text.nextSibling)after.append(text.nextSibling)
   span.append(text);old.after(span)
   if(after.hasChildNodes())span.after(after)
   if(!old.hasChildNodes())old.remove()
  }else{
   span=document.createElement('span');text.before(span);span.append(text)
  }
  if(span.localName==='mark'){
   const s=document.createElement('span');s.style.backgroundColor='#fff1a5';s.style.color='#433b00'
   span.replaceWith(s);s.append(text);span=s
  }
  span.dataset.ink='1'
  if(mode==='fg')span.style.color=color||'var(--ink)'
  if(mode==='bg')span.style.backgroundColor=color||''
  if(mode==='shot'||mode==='block'){
   span.dataset.role=mode;span.style.color='';span.style.backgroundColor=''
  }
  if(mode==='voice'){
   delete span.dataset.role;span.style.backgroundColor='';span.style.color='var(--ink)'
  }
 }
 change();getSelection().removeAllRanges();rail.hidden=true
}
function updateBands(){
 for(const p of ed.querySelectorAll('[data-band]'))p.removeAttribute('data-band')
 const blocks=new Set([...ed.querySelectorAll('span[data-role]')].map(s=>s.closest('p,h2,h3,h4,li,blockquote,div')))
 for(const p of blocks){
  if(!p||p===ed||p.querySelector('table,img,p,div,ul,ol'))continue
  const walk=document.createTreeWalker(p,NodeFilter.SHOW_TEXT)
  let role=''
  for(let n=walk.nextNode();n;n=walk.nextNode()){
   if(!n.data.trim())continue
   const tag=n.parentElement.closest('span[data-role]')?.dataset.role
   if(!tag||role&&role!==tag){role='';break}
   role=tag
  }
  if(role)p.dataset.band=role
 }
}
;(()=>{
 const panel=document.createElement('dialog');panel.id='inkPicker'
 panel.innerHTML='<h3>选择颜色</h3><div class="swatch" title="拖动选择饱和度与亮度"><i></i></div><input type="range" min="0" max="359" aria-label="色相"><div class="codes"><b></b><input type="text" maxlength="7" aria-label="HEX 色值"><button>默认</button></div><div class="actions"><button>取消</button><button>应用</button></div>'
 document.body.append(panel)
 const box=panel.querySelector('.swatch'),dot=box.firstChild,[hue,hex]=panel.querySelectorAll('input'),[reset,cancel,ok]=panel.querySelectorAll('button')
 let saved,mode,s=.75,v=1
 const last={fg:'#4096ff',bg:'#ffe68a'}
 const palette=document.createElement('section')
 panel.prepend(palette)
 for(const [key,label,colors] of [
  ['fg','字体颜色',['','#9298a1','#e24846','#e68116','#c3a014','#29a05b','#3874ed','#8853da']],
  ['bg','背景颜色',['','#f1f2f5','#ffbbba','#ffdfb5','#fff799','#c3efbc','#ccdcff','#dcc8ff','#e5e6e8','#b9bdc1','#fa6864','#ffa641','#ffeb34','#60ce59','#92b5ff','#be9aff']]
 ]){
  const line=document.createElement('div');line.className='tones'
  const name=document.createElement('strong');name.textContent=label
  const custom=document.createElement('button');custom.textContent='自定义颜色';custom.dataset.key=key
  custom.onclick=()=>selectMode(key)
  line.append(name,custom)
  colors.forEach(c=>{
   const b=document.createElement('button');b.title=label+' · '+(c||'恢复默认')
   b.setAttribute('aria-label',b.title)
   if(key==='fg'){b.textContent='A';if(c)b.style.color=c}
   else if(c)b.style.background=c
   else b.style.background='linear-gradient(135deg,transparent 48%,#aaa 49% 51%,transparent 52%)'
   b.onclick=()=>{mode=key;finish(c)}
   line.append(b)
  })
  palette.append(line)
 }
 function selectMode(key){
  mode=key
  for(const b of palette.querySelectorAll('[data-key]'))b.classList.toggle('active',b.dataset.key===mode)
  panel.querySelector('h3').textContent=mode==='fg'?'自定义字体颜色':'自定义背景颜色'
  reset.textContent=mode==='fg'?'默认字色':'清除底色'
  load(last[mode])
 }
 function show(){
  box.style.backgroundColor='hsl('+hue.value+' 100% 50%)';dot.style.left=s*100+'%';dot.style.top=(1-v)*100+'%'
  panel.querySelector('b').style.background=hex.value
 }
 function load(code){
  const [r,g,b]=code.slice(1).match(/../g).map(x=>parseInt(x,16)/255)
  v=Math.max(r,g,b);const d=v-Math.min(r,g,b);s=v?d/v:0
  if(d)hue.value=(360+60*(v===r?(g-b)/d:v===g?2+(b-r)/d:4+(r-g)/d))%360
  hex.value=code;ok.disabled=false;show()
 }
 function draw(){
  hex.value='#'+[5,3,1].map(i=>{
   const k=(i+hue.value/60)%6
   return Math.round(255*v*(1-s*Math.max(0,Math.min(k,4-k,1)))).toString(16).padStart(2,'0')
  }).join('');ok.disabled=false;show()
 }
 function move(e){
  const r=box.getBoundingClientRect(),clip=x=>Math.max(0,Math.min(1,x))
  s=clip((e.clientX-r.left)/r.width);v=1-clip((e.clientY-r.top)/r.height);draw()
 }
 box.onpointerdown=e=>{box.setPointerCapture(e.pointerId);move(e)}
 box.onpointermove=e=>{if(box.hasPointerCapture(e.pointerId))move(e)}
 hue.oninput=draw
 hex.oninput=()=>{if(/^#?[a-f0-9]{6}$/i.test(hex.value))load('#'+hex.value.slice(-6));else ok.disabled=true}
 cancel.onclick=()=>panel.close()
 function finish(code){panel.close();if(code)last[mode]=code;paintSelection(saved,mode,code)}
 reset.onclick=()=>finish('')
 ok.onclick=()=>finish(hex.value)
 hex.onkeydown=e=>{if(e.key==='Enter'&&!ok.disabled)ok.click()}
 window.pickInk=(r,type)=>{
  saved=r.cloneRange();closePanels();selectMode(type)
  panel.showModal();panel.scrollTop=0
 }
})()
