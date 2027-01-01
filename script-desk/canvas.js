;(()=>{
const sheet=document.createElement('dialog')
sheet.id='storySend'
sheet.innerHTML=`<h3>送到画布</h3><div class="targets"><select aria-label="内容范围"></select><select aria-label="目标画布"></select></div>
<section></section><small role="status"></small><div class="targets"><button>取消</button><button disabled>添加到画布</button></div>`
document.body.append(sheet)
const css=document.createElement('style')
css.textContent=`
#storySend{width:min(590px,95vw);max-height:91vh}
#storySend .targets,#storySend .shotLine{display:flex;align-items:center;justify-content:space-between;gap:8px}
#storySend select{background:var(--soft);max-width:50%;text-overflow:ellipsis}
#storySend section{max-height:49vh;overflow:auto;margin:14px 0;border-block:1px solid var(--line)}
#storySend section>div{padding:12px 4px;border-bottom:1px solid var(--line)}
#storySend textarea{display:block;width:100%;font:inherit;line-height:1.6;background:var(--paper);color:var(--ink);padding:9px;border:1px solid var(--line);border-radius:7px;resize:vertical;margin-top:8px;min-height:78px}
#storySend small{display:block;color:var(--dim);line-height:1.6;margin-bottom:16px;overflow-wrap:anywhere}
#storySend strong{overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
#storySend .targets button:last-child{background:#3269f5;color:white;padding:8px 15px}
#storySend button:disabled{opacity:.45}
#toBoard{color:var(--blue);flex:none}
`
document.head.append(css)
const [scope,dest]=sheet.querySelectorAll('select'),[cancel,go]=sheet.querySelectorAll('button'),status=sheet.querySelector('small'),list=sheet.querySelector('section')
function call(payload){
 return new Promise((resolve,reject)=>{
  const ticket=crypto.randomUUID()
  function stop(){clearTimeout(timeout);window.removeEventListener('message',receive)}
  function receive(e){
   if(e.source!==parent||e.origin!==host||e.data?.ticket!==ticket)return
   stop();if(e.data.failure)reject(Error(e.data.failure));else resolve(e.data.result)
  }
  const timeout=setTimeout(()=>{stop();reject(Error('画布未响应，请检查画布后重试'))},30000)
  window.addEventListener('message',receive);post({action:'canvas',ticket,...payload})
 })
}
function shots(t,index){
 const rows=[...t.rows],headers=Array.from(rows[0]?.cells||[],c=>c.innerText.trim())
 const visual=headers.findIndex(h=>/画面|视觉|提示词|镜头描述/.test(h)),num=headers.findIndex(h=>/镜号|序号|镜头号/.test(h))
 if(visual<0)return []
 return rows.flatMap((r,i)=>{
  if(!i||index&&i!==index)return []
  const values=Array.from(r.cells,c=>c.innerText.trim())
  const refs=Array.from(r.querySelectorAll('img'),img=>new URL(img.src).pathname.match(/assets\/script-desk\/[a-f0-9-]{36}\.webp$/)?.[0]).filter(Boolean)
  if(!refs.length&&!values.some((v,j)=>v&&j!==num))return []
  return [{label:'镜头 '+(values[num]||i),text:values.map((v,j)=>v&&j!==num?(headers[j]||'第 '+(j+1)+' 列')+' · '+v:'').filter(Boolean).join('\n'),prompt:values[visual]||'',refs}]
 })
}
$('#toBoard').onclick=()=>window.openCanvasDraft()
cancel.onclick=()=>sheet.close()
let sending=false,session=0
sheet.oncancel=e=>{if(sending)e.preventDefault()}
window.openCanvasDraft=async(source,index)=>{
 if(sheet.open)return
 const stamp=++session
 closePanels()
 const table=source?.tagName==='TABLE'
 const rows=table?shots(source,index):source===undefined?[...ed.querySelectorAll('table')].flatMap(t=>shots(t)):[]
 const raw=(table?(index?source.rows[index]:source).innerText:source??ed.innerText).trim()
 if(!rows.length&&!raw)return deskNotice('请先写入脚本或选择文字')
 const doc=(title.value||docList.title||'脚本')+(reviewing?'（修订稿）':''),file=fileName(current)
 scope.replaceChildren();dest.replaceChildren();go.disabled=true
 if(rows.length)scope.add(new Option('按分镜发送 · '+rows.length+' 镜','shots'))
 if(raw)scope.add(new Option(source===undefined?'完整脚本':'所选内容','text'))
 sheet.querySelector(".batch")?.remove()
 const batch=document.createElement('div')
 batch.className='batch';list.before(batch)
 batch.style.marginTop='8px'
 for(const [label,value] of [['全部跳过','skip'],['全部仅便签','note']]){
  const button=document.createElement('button')
  button.textContent=label
  button.onclick=()=>{if(!sending)for(const sel of list.querySelectorAll('select')){sel.value=value;sel.onchange()}}
  batch.append(button)
 }
 function render(){
  batch.hidden=scope.value!=='shots'||rows.length<2
  list.replaceChildren()
  const data=scope.value==='shots'?rows:[{label:scope.options[scope.selectedIndex].text,text:raw,prompt:raw,refs:[]}]
  for(const item of data){
   const wrap=document.createElement('div')
   wrap.innerHTML='<div class="shotLine"><strong></strong><select aria-label="节点类型"></select></div><textarea aria-label="画面提示词或便签补充"></textarea>'
   const b=wrap.querySelector('strong'),sel=wrap.querySelector('select'),field=wrap.querySelector('textarea')
   b.textContent=item.label+(item.refs.length?' · '+item.refs.length+' 张参考图':'')
   b.title=item.text
   for(const [k,v] of Object.entries({note:'仅便签',image:'生成图片',video:'生成视频',pair:'先图后视频',skip:'跳过'}))sel.add(new Option(v,k))
   field.value=item.prompt;field.placeholder='填写画面提示词，留空可仅发送便签'
   sel.onchange=()=>{field.disabled=sel.value==='skip'}
   wrap.draft=()=>({...item,kind:sel.value,prompt:sel.value==='note'&&field.value===item.prompt?'':field.value.trim()})
   list.append(wrap)
  }
 }
 scope.onchange=render;render();sheet.showModal()
 status.textContent='正在读取项目画布…'
 try{
  const result=await call({})
  if(session!==stamp||!sheet.open)return
  for(const b of result.boards)dest.add(new Option(b.name|| (b.id==='main'?'主画布':b.id),b.id))
  dest.value=result.active;go.disabled=false
  status.textContent='保留原文便签，下方可改画面提示词。只添加节点，不自动生成。相同内容会跳过。'
 }catch(e){status.textContent=e.message;return}
 go.onclick=async()=>{
  const items=Array.from(list.children,w=>w.draft()).filter(it=>it.kind!=='skip')
  if(!items.length||items.length>40){status.textContent='每次请选择 1–40 镜';return}
  if(items.some(it=>it.kind!=='note'&&!it.prompt)){status.textContent='请为生成节点填写画面提示词';return}
  sending=cancel.disabled=go.disabled=true;list.inert=scope.disabled=dest.disabled=true
  status.textContent='正在保存脚本并添加到画布…'
  try{
   if(!await flush()||file!==fileName(current))throw Error('请先确认当前文档已保存')
   const result=await call({items,board:dest.value,file,doc})
   sheet.close();deskNotice(dest.selectedOptions[0].text+' · 新增 '+result.count+' 组，跳过 '+result.skipped+' 组。请在画布查看')
  }catch(e){status.textContent=e.message}
  finally{sending=cancel.disabled=go.disabled=list.inert=scope.disabled=dest.disabled=false}
 }
}
})()
