const docList=$('#docs'),newDoc=$('#newdoc'),rootURL=url&&new URL('.',url),indexURL=url&&new URL('script-desk-index.json',url)
let selectedFile='',current='main',entries=[{id:'main',name:'主文档'}],indexTag=null
function fileName(id){return id==='main'?'script-desk.html':'script-desk-doc-'+id+'.html'}
function renderDocs(){
 $('#trashDoc').disabled=current==='main'
 $('#trashDoc').title=current==='main'?'主文档保留，切换到其他文档后可删除':'移入回收站'
 $('#binDoc').disabled=false
 $('#binDoc').textContent='回收站（'+entries.filter(d=>d.trashed).length+'）'
 docList.replaceChildren(...entries.filter(d=>!d.trashed).map(d=>new Option(d.name,d.id)))
 docList.value=current;docList.title=docList.selectedOptions[0]?.text||'主文档'
}
async function loadIndex(){
 const r=await fetch(indexURL,{cache:'no-store'})
 if(r.status===404)return
 if(!r.ok||!r.headers.get('etag'))throw Error('文档列表读取失败')
 const d=await r.json()
 if(!Array.isArray(d.docs)||d.docs[0]?.id!=='main'||!d.docs.every(x=>typeof x.name==='string'&&(x.id==='main'||/^[a-f0-9-]{36}$/.test(x.id))))throw Error('文档目录格式异常')
 if(d.docs[0].trashed||new Set(d.docs.map(d=>d.id)).size!==d.docs.length)throw Error('文档目录异常')
 entries=d.docs;selectedFile=d.active;indexTag=r.headers.get('etag')
}
async function storeIndex(list,id){
 const body=JSON.stringify({active:fileName(id),docs:list.map(d=>({...d,file:fileName(d.id)}))},null,2)
 const r=await fetch(indexURL,{method:'PUT',headers:indexTag?{'If-Match':indexTag}:{'If-None-Match':'*'},body})
 if(!r.ok)throw Error(r.status===412?'文档列表已变动，请重新打开插件':'目录未保存，请检查写入权限')
 indexTag=r.headers.get('etag');entries=list;selectedFile=fileName(id)
}
async function switchDoc(id,name,rename=false,operation=null){
 if(window.changingDoc||mode.disabled||!url)return
 window.changingDoc=true;docList.disabled=newDoc.disabled=true
 
 try{
 if(!await flush())return
 while(checking)await new Promise(r=>setTimeout(r,30))
 if(dirty||busy)return
 mode.disabled=title.disabled=true;ed.contentEditable='false'
 closePanels();window.tableUI.hide()
 if(rename){await storeIndex(entries.map(d=>d.id===current?{...d,name}:d),current);return}
 const next=new URL(fileName(id),rootURL)
 if(name){
 const h=document.createElement('h1');h.textContent=name
 const res=await fetch(next,{method:'PUT',headers:{'If-None-Match':'*'},body:'<!doctype html><meta charset="utf-8">'+h.outerHTML+'<p><br></p>'})
 if(!res.ok)throw Error('无法新建文档，请检查项目写入权限')
 }
 const r=await fetch(next,{cache:'no-store'}),t=document.createElement('template')
 let data={title:'',html:''}
 if(r.ok){
 t.innerHTML=await r.text();const h=t.content.querySelector('h1')
 if(!h||!r.headers.get('etag'))throw Error('文档结构异常，已停止切换')
 data.title=h.textContent;h.remove();data.html=t.innerHTML
 }else if(id!=='main'||r.status!==404)throw Error('文档读取失败')
 if(operation){
 const removing=operation==='trash'
 if(removing&&(current==='main'||id!=='main'))throw Error('主文档不可删除')
 const target=removing?current:id
 const list=entries.map(d=>d.id===target?{...d,trashed:removing}:d)
 await storeIndex(list,id)
 }else if(name||selectedFile!==fileName(id))await storeIndex(name?[...entries,{id,name}]:entries,id)
 current=id;url=next;tag=r.headers.get('etag');reviewURL=new URL(id==='main'?'script-desk-review.json':'script-desk-doc-'+id+'.json',rootURL)
 revision++;draftTag=null;baseline='';versionAtStart=null;mode.options[1].text='修订'
 displayMode('edit');restore(data);state.textContent=tag?'已保存':'新文档'
 $('#scroll').scrollTo(0,0);localStorage.setItem('current:'+rootURL.href,id)
 await checkDraft()
 }catch(err){state.textContent=err.message}
 finally{mode.disabled=false;title.disabled=reading;ed.contentEditable=String(!reading);renderDocs();docList.disabled=newDoc.disabled=false;window.changingDoc=false}
}
docList.onchange=()=>{const id=docList.value;docList.value=current;if(id!==current)switchDoc(id)}
function nameDialog(rename){
 if(docList.disabled)return
 dialog(rename?'重命名文档':'新建文档',[['文档名称',rename?docList.title:'未命名文档 '+(entries.length+1)]],name=>{
 if(!name||entries.some(d=>d.name===name&&(!rename||d.id!==current))){state.textContent='请填写不重复的文档名称';return}
 switchDoc(rename?current:crypto.randomUUID(),name,rename)
 })
}
newDoc.onclick=()=>nameDialog(false)
$('#docname').onclick=()=>nameDialog(true)
$('#trashDoc').onclick=()=>{
 if(docList.disabled||current==='main')return
 const id=current
 dialog('将「'+docList.title+'」移入回收站？',[],()=>{
  if(current===id)return switchDoc('main',null,false,'trash')
 })
 fields.textContent='可从本项目回收站恢复。文档、修订稿和图片文件仍保留在项目中。'
}
$('#binDoc').onclick=()=>{
 if(docList.disabled)return
 const deleted=entries.filter(d=>d.trashed)
 dialog('回收站',[],()=>{})
 if(!deleted.length)fields.textContent='回收站为空'
 for(const d of deleted){
  const b=document.createElement('button')
  b.type='button';b.textContent='恢复并打开 · '+d.name
  b.style.cssText='display:block;text-align:left;width:100%;white-space:normal;overflow-wrap:anywhere'
  b.onclick=()=>{box.close('cancel');switchDoc(d.id,null,false,'restore')}
  fields.append(b)
 }
}
async function initDocs(){
 await start()
 if(!url||title.disabled)return
 try{
 await loadIndex()
 if(entries[0].name==='主文档'&&title.value)entries[0].name=title.value
 renderDocs()
 const id=entries.find(d=>fileName(d.id)===selectedFile)?.id||localStorage.getItem('current:'+rootURL.href)
 if(id&&id!=='main'&&entries.some(d=>d.id===id&&!d.trashed))await switchDoc(id)
 else await checkDraft()
 docList.disabled=newDoc.disabled=false
 }catch(e){state.textContent=e.message}
}
initDocs()
