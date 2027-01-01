export default class ScriptDesk extends HTMLElement {
 connectedCallback(){
  if(this.childElementCount)return
  this.style.cssText+=';display:block;position:relative;overflow:hidden;min-width:0;min-height:0;max-width:100%;max-height:100%;align-self:stretch'
  const frame=document.createElement('iframe'),src=new URL('./index.html',import.meta.url),id=this.getAttribute('project-id')
  src.searchParams.set('project',this.getAttribute('project')||'')
  src.searchParams.set('host',location.origin)
  frame.title='脚本文档';frame.style.cssText='position:absolute;inset:0;width:100%;height:100%;min-width:0;min-height:0;border:0;display:block'
  frame.src=src.href
  const send=data=>frame.contentWindow?.postMessage(data,src.origin)
  let projects=[]
  async function list(){
   const res=await fetch('/api/projects',{cache:'no-store'})
   if(!res.ok)throw Error('请使用 OpenFilm 左侧项目栏切换')
   projects=(await res.json()).projects.filter(p=>!p.missing).map(p=>({id:p.id,name:p.name||p.path.split(/[\\/]/).pop()}))
   send({projects,id})
  }
  this.listener=async e=>{
   if(e.origin!==src.origin||e.source!==frame.contentWindow||!e.data)return
   const {action,target,name}=e.data
   try{
    if(action==='canvas'){
     const ticket=e.data.ticket
     try{send({ticket,result:await canvasTransfer(id,e.data)})}
     catch(err){send({ticket,failure:err.message})}
     return
    }
    if(action==='quote'){
     const {text,file,doc,request}=e.data
     if(typeof text!=='string'||!text.trim()||!/^script-desk(?:-doc-[a-f0-9-]{36})?\.html$/.test(file)||typeof doc!=='string')return
     const h=globalThis.openfilmHost
     if(typeof h?.refer!=='function'){send({quoteFailed:request});return}
     const parts=splitQuote(text),uid=crypto.randomUUID()
     try{
      for(const [i,part] of parts.entries()){
       const refId=uid+'-'+i
       const ref={owner:'script-desk',kind:'script-quote',id:'script-desk:script-quote:'+refId,label:part.replace(/\s+/g,' ').slice(0,38)+(part.length>38?'…':'')+(parts.length>1?' ('+(i+1)+'/'+parts.length+')':''),detail:doc.slice(0,60),facts:'引用自《'+doc.slice(0,65)+'》 ['+file+']：\n'+part}
       await h.refer(ref)
      }
      send({quoted:request,count:parts.length})
     }catch{send({quoteFailed:request})}
     return
    }
    if(action==='list')await list()
    if(action==='switch'){
     const p=projects.find(p=>p.id===target)
     if(p&&p.id!==id&&confirm('切换至「'+p.name+'」？请先保存其他编辑器的内容。'))location.assign('/projects/'+encodeURIComponent(p.id))
    }
    if(action==='rename'&&id&&typeof name==='string'&&name.trim()&&!/[\\/]/.test(name)&&confirm('将当前项目及本地文件夹重命名为「'+name.trim()+'」？')){
     const res=await fetch('/api/projects/'+encodeURIComponent(id),{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:name.trim()})})
     if(!res.ok)throw Error('改名失败，请检查名称是否重复或 AI 是否仍在运行')
     await list()
    }
   }catch(err){send({error:err.message})}
  }
  window.addEventListener('message',this.listener);this.append(frame)
  const fit=()=>{
   const b=this.getBoundingClientRect()
   let left=Math.max(0,b.left),right=Math.min(innerWidth,b.right),top=Math.max(0,b.top),bottom=Math.min(innerHeight,b.bottom)
   for(let p=this.parentElement;p;p=p.parentElement){
    const c=getComputedStyle(p),r=p.getBoundingClientRect()
    if(c.overflowX!=='visible'&&r.width){left=Math.max(left,r.left);right=Math.min(right,r.right)}
    if(c.overflowY!=='visible'&&r.height){top=Math.max(top,r.top);bottom=Math.min(bottom,r.bottom)}
   }
   if(right>left&&bottom>top)Object.assign(frame.style,{left:left-b.left+'px',top:top-b.top+'px',width:right-left+'px',height:bottom-top+'px'})
  }
  this.watch=new ResizeObserver(fit);this.watch.observe(this)
  for(let p=this.parentElement;p;p=p.parentElement)this.watch.observe(p)
  this.fit=fit;window.addEventListener('resize',fit);fit()
 }
 disconnectedCallback(){this.watch?.disconnect();window.removeEventListener('resize',this.fit);window.removeEventListener('message',this.listener);this.replaceChildren()}
}

function splitQuote(text){
 const parts=[]
 while(text.length>1750){
  let n=text.lastIndexOf('\n',1749)+1
  if(n<950)n=1750
  if(/[\uD800-\uDBFF]/.test(text[n-1]))n--
  parts.push(text.slice(0,n));text=text.slice(n)
 }
 if(text)parts.push(text)
 return parts
}

// Only accept script drafts. The host resolves the folder and constructs add-only operations.
async function canvasTransfer(id,{board,items,file,doc}){
 const res=await fetch('/api/projects',{cache:'no-store'})
 const folder=(await res.json()).projects.find(p=>p.id===id&&!p.missing)?.path
 if(!folder)throw Error('请先打开 OpenFilm 项目')
 async function api(body){
  const r=await fetch('/api/plugins/canvas/agent?project='+encodeURIComponent(folder),{
   method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({folder,...body})})
  if(!r.ok)throw Error('画布不可用（'+r.status+'），请检查画布插件是否启用')
  const data=await r.json()
  if(!data.ok)throw Error(data.stale?'画布刚有更改，请重试':data.text||'无法访问画布')
  return data
 }
 const first=await api({})
 if(!items)return {boards:first.boards,active:first.board.id}
 if(!first.boards.some(b=>b.id===board)||!/^script-desk(?:-doc-[a-f0-9-]{36})?\.html$/.test(file)||!Array.isArray(items)||items.length>40)throw Error('请确认目标画布，每次最多发送 40 镜')
 const {canvas,rev}=await api({board,flush:true})
 const ops=[],seen=new Set(canvas.nodes.map(n=>n.id))
 let y=canvas.nodes.reduce((v,n)=>Math.max(v,n.y+(n.h||600)+160),0),count=0
 for(const item of items){
  const {kind,label,text,prompt,refs}=item
  if(!['note','image','video','pair'].includes(kind)||![label,text,prompt,doc].every(x=>typeof x==='string')||!Array.isArray(refs)||refs.some(p=>!/^assets\/script-desk\/[a-f0-9-]{36}\.webp$/.test(p)))throw Error('请检查分镜内容')
  const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify([file,item])))
  const key='sd'+Array.from(new Uint8Array(hash).slice(0,12),b=>b.toString(16).padStart(2,'0')).join('')
  if(seen.has(key))continue
  seen.add(key);count++
  let x=0
  const around=[]
  function add(kind,fields){
   const id=around.length?key+'n'+around.length:key
   ops.push({op:'add',kind,id,x,y,w:420,h:360,...fields})
   x+=490;around.push(id);return id
  }
  add('note',{text:[doc+' · '+label,text,kind==='note'?prompt:'',file].filter(Boolean).join('\n\n')})
  let inputs=refs.map(path=>add('file',{path}))
  if(kind==='image'||kind==='pair')inputs=[add('image',{prompt,inputs})]
  if(kind==='video'||kind==='pair')add('video',{prompt,inputs})
  if(around.length>1)ops.push({op:'add',kind:'group',name:label+' · '+doc.slice(0,36),around})
  y+=540
 }
 if(ops.length)await api({board,base:rev,ops})
 return {count,skipped:items.length-count}
}
