// Each offline volume has one relative path namespace shared by the tree and SFTP.
const fileMiB=1024*1024
const docLimit=rid=>(rid?4:32)*fileMiB
const basePath=rid=>rid?'/srv/orders':'~/Projects/orders'
const drive=rid=>rid?remoteFiles(rid):S.files
const pathJoin=(parent,name)=>[parent,name].filter(Boolean).join('/')
const parentPath=path=>path.split('/').slice(0,-1).join('/')
const leafName=path=>path.split('/').pop()
const fileKey=(rid,path)=>JSON.stringify([rid||'',path])
const driveVersion=(rid,path)=>S.fileRevisions[fileKey(rid,path)]||0
const dirList=rid=>S.directories[rid||'']||=[]
const sampleSize={'archive.log':64*fileMiB,'release.zip':8*fileMiB}
function sampleDrive(rid){
 const docs={...samples,'src/main.go':samples['main.go'],'docs/deploy.md':'# 发布流程\n\n- 检查配置文件\n- 运行测试\n- 发布到测试环境','src/router.go':'package main\n\n// orders / health\n'}
 if(rid){
  docs['release.zip']='[release.zip]'
  docs['logo.png']='[logo.png]'
  docs['config.yml']=docs['config.yml'].replace('staging',rid==='build'?'build':'development')
  if(rid==='dev')Object.assign(docs,{'build.log':'[14:32:00] orders-api  ·  build 143\n[14:32:01] 32 tests passed\n[14:32:02] ready\n','dist/app.js':'console.log("orders")','dist/static/app.css':'body { margin: 0 }'})
 }else docs['archive.log']='[archive.log]'
 return docs
}
function fileBytes(rid,path){
 const body=drive(rid)[path]
 return S.fileSizes[fileKey(rid,path)]??(hasKey(sampleSize,path)&&body==='['+path+']'?sampleSize[path]:new Blob([body??'']).size)
}
function writeSample(rid,path,body,size){
 const key=fileKey(rid,path)
 if(!validSamplePath(path))return false
 drive(rid)[path]=body
 if(size==null)delete S.fileSizes[key];else S.fileSizes[key]=size
 S.fileRevisions[key]=driveVersion(rid,path)+1
 return true
}
function makeDir(rid,path){
 if(!path||!validSamplePath(path)||hasKey(drive(rid),path))return false
 const dirs=dirList(rid)
 if(!dirs.includes(path))dirs.push(path)
 return true
}
function validSamplePath(path){
 return path.split('/').every(n=>n.trim()===n&&n&&!['.','..','__proto__','prototype','constructor'].includes(n)&&!/[\\:*?"<>|\x00-\x1f]/.test(n))
}
function fileEntries(rid,dir=''){
 const prefix=dir?dir+'/':'',entries=new Map()
 for(const path of [...dirList(rid),...Object.keys(drive(rid))]){
  if(!path.startsWith(prefix)||path===dir)continue
  const name=path.slice(prefix.length).split('/')[0],child=prefix+name
  if(entries.has(name))continue
  const folder=!hasKey(drive(rid),child)
  entries.set(name,{name,path:child,dir:folder,size:folder?0:fileBytes(rid,child)})
 }
 return Array.from(entries.values()).sort((a,b)=>Number(b.dir)-Number(a.dir)||a.name.localeCompare(b.name,'zh-CN'))
}

// Files chosen in the browser stay transient and separate from simulated connections.
const browserFolders=new Map()
const treeOwner=w=>siblings(w).find(o=>!o.child)||w
const fileRoots=w=>treeOwner(w).roots??=[{rid:'',path:''}]
const rootLabel=(rid,path)=>rid?(profile(rid)?.name||'未关联')+' / '+(leafName(path)||'orders'):leafName(path)||'orders'
const treeKey=(data,path)=>JSON.stringify([data.rid,data.path,data.source,path])
const fullName=(rid,path)=>pathJoin(basePath(rid),path)
function browserEntries(source,dir){
 const prefix=dir?dir+'/':'',map=new Map()
 for(const key of browserFolders.get(source)?.keys()||[]){
  if(!key.startsWith(prefix))continue
  const name=key.slice(prefix.length).split('/')[0]
  map.set(name,{name,path:prefix+name,dir:key!==prefix+name})
 }
 return [...map.values()].sort((a,b)=>Number(b.dir)-Number(a.dir)||a.name.localeCompare(b.name))
}
function fileTree(w){
 const open=active(w),filter=w.filters.edit?.trim().toLowerCase(),roots=fileRoots(w)
 function section(root,index){
  const {path,rid,source}=root,bad=rid&&(!S.installed.ssh||!profile(rid))
  function row(node,level){
   const key=treeKey(root,node.path),isRoot=!level
   let folded=node.dir&&(w.fold[key]??!isRoot),children=''
   if(node.dir&&!bad&&(!folded||filter)){
    const entries=source?browserEntries(source,node.path):fileEntries(rid,node.path)
    children=entries.map(item=>row(item,level+1)).join('')
    if(!entries.length&&!filter)children='<small class="emptydir" style="padding-left:'+(32+level*13)+'px">空文件夹</small>'
   }
   const label=isRoot?root.name||rootLabel(rid,path):node.name
   if(filter&&!label.toLowerCase().includes(filter)&&!children&&!isRoot)return ''
   const expanded=(!folded||!!filter)&&!bad
   const mark=node.dir?ic(expanded?'chevron-down':'chevron-right',13)+ic(isRoot&&rid?'server':expanded?'folder-open':'folder',15):fileMark(node.path,15)
   const selected=!node.dir&&open?.kind==='doc'&&open.source===source&&open.remote===rid&&open.file===node.path
   const hint=bad?'不可用':source?'本机副本':rid?'SSH':'本地'
   const title=source?pathJoin(root.name,node.path):fullName(rid,node.path)
   return `<button type="button" class="fnode ${selected?'sel':''} ${isRoot?'froot':''}" data-a="fileNode" data-path="${esc(node.path)}" data-rid="${esc(rid)}" data-root="${index}" data-dir="${+node.dir}" title="${esc(title)}" style="--indent:${5+level*13+(node.dir?0:18)}px" ${node.dir?'aria-expanded="'+expanded+'"':''}>${mark}<span class="truncate">${esc(label)}</span>${isRoot?'<small class="push">'+hint+'</small>':''}</button>`+children
  }
  return row({path,dir:true},0)
 }
 return roots.length?roots.map(section).join(''):btn('openfolder','打开文件夹','folder-open','snav')
}
function editSide(w){
 return sideHead('文件',ib('openfile','file-plus-2','打开文件')+ib('openfolder','folder-open','打开文件夹')+ib('new:edit','plus','新建文件'))+filterInput('查找文件')+'<div class="tree filetree">'+fileTree(w)+'</div><div class="sidefoot"><hr>'+btn('openfolder','添加目录','folder-plus','snav')+btn('compare','文件比较','git-compare-arrows','snav')+'</div>'
}
function folderDialog(rid=''){
 const choices=[['','本地示例'],...S.profiles.filter(p=>p.tool==='ssh'&&S.installed.ssh).map(p=>[p.id,p.name+' · SSH'])]
 const options=[]
 function list(path){options.push([path,fullName(rid,path)]);for(const e of fileEntries(rid,path))if(e.dir)list(e.path)}
 list('')
 modal('添加目录',`<div class="stack">${select('位置','rid',opt(choices,rid)).replace('<select ','<select data-change="rootHost" ')}${select('目录','path',opt(options,''))}<small>目录会出现在当前工作空间的文件树里。移除目录会保留已打开的标签。</small></div>`,foot('添加',btn('browsefolder','选择本机文件夹…','folder-open','tight')),436,'addRoot')
}
function addRoot(root){
 const {rid,path}=root,issue=rid&&sshIssue(rid)
 if(issue)return toast(issue)
 const w=win(),list=fileRoots(w)
 if(!list.some(r=>r.rid===rid&&r.path===path&&r.source===root.source))list.push(root)
 dismiss();w.tool='edit';w.side.edit=true;w.filters.edit='';w.fold[treeKey(root,path)]=false;render()
 const index=list.findIndex(r=>r.rid===rid&&r.path===path&&r.source===root.source)
 $('.win:last-child .filetree .froot[data-root="'+index+'"]')?.scrollIntoView({block:'nearest'})
}
function oversize(rid,path,size){
 const detail=leafName(path)+'（'+xfSize(size)+'）超过'+(rid?'远程文件 4 MiB':'本地文件 32 MiB')+' 的编辑上限。'
 modal(rid?'无法编辑远程文件':'请用其他程序打开',hint(esc(detail)+(rid?'可在 SFTP 中传输此文件。':'请使用其他程序查看此文件。'),true),btn('dismiss','知道了','','primary'),405)
}
function promote(t){
 if(!t?.preview)return
 delete t.preview
 const el=$('[data-tab="'+t.id+'"]')
 if(el){el.classList.remove('preview');el.title=t.title+' · 中键关闭 · 右键管理标签'}
 $('[data-pane="'+t.id+'"] [data-a^="promote:"]')?.remove()
}
function findDocument(test){
 for(const w of siblings()){
  const t=w.tabs.find(t=>t.kind==='doc'&&!t.fresh&&test(t,w))
  if(t)return {w,t}
 }
}
function showDocument(t,preview){
 if(!preview)return add(t)
 t.preview=true
 const old=findDocument((tab,w)=>tab.preview&&!tab.dirty&&!tab.stashed&&!tab.pinned&&!splitOf(w,tab.id))
 const w=win()
 if(!old)return add(t)
 t.id=old.t.id
 if(w===old.w)w.tabs[w.tabs.indexOf(old.t)]=t
 else{removeTab(old.w,t.id);w.tabs.push(t)}
 activate(t.id,w)
 return t
}
function reuseDocument(found,preview){
 if(found.t.unavailable)refreshStoredDocument(found.t)
 if(!preview)promote(found.t)
 bring(found.w);activate(found.t.id,found.w)
 return found.t
}
// File transfers can carry any file. The edit action only handles known text formats.
const textKinds=new Set(('txt text log md mdx markdown rst adoc csv tsv json jsonl ndjson jsonc xml yaml yml toml ini cfg conf config env properties sql '+
 'html htm css scss less svg js jsx mjs cjs ts tsx vue svelte go mod sum py java kt kts groovy gradle scala c cpp cxx h hpp cs fs rs php rb pl lua r swift dart '+
 'sh bash zsh fish ps1 cmd bat proto graphql gitignore gitattributes editorconfig').split(' '))
function editableTransferName(path){
 const name=leafName(path).toLowerCase()
 return ['readme','license','makefile','dockerfile','jenkinsfile','caddyfile','procfile','cmakelists.txt'].includes(name)||
  /^\.env(?:\.[a-z0-9_-]+)?$/.test(name)||name.includes('.')&&textKinds.has(name.split('.').pop())
}
function openTransferDocument(rid,path){return openDocument(rid,path,false,true)}
function openDocument(rid,path,preview=false,transfer=false){
 if(!S.installed.edit)return install('edit')
 delete win().pendingRead
 const found=findDocument(t=>!t.private&&t.remote===rid&&t.file===path)
 if(found&&!transfer)return reuseDocument(found,preview)
 const reason=rid&&sshIssue(rid)
 if(reason)return toast(reason)
 if(!hasKey(drive(rid),path))return toast('文件不存在，请刷新目录')
 const size=fileBytes(rid,path)
 if(size>docLimit(rid))return oversize(rid,path,size)
 if((transfer||rid)&&!editableTransferName(path))return toast('仅可编辑常见文本或源代码文件，其他类型可直接传输。')
 const body=drive(rid)[path],readSize=new Blob([body]).size
 if(readSize>docLimit(rid))return oversize(rid,path,readSize)
 if(body.includes('\0'))return toast('仅支持文本文件')
 if(found)return reuseDocument(found,preview)
 return showDocument({...docTab(path,body,rid),endpoint:rid?xfIdentity(rid):'',revision:driveVersion(rid,path)},preview)
}
function openFile(i){return openDocument('',Object.keys(S.files)[i])}
async function openBrowserFile(file,path,source,preview=false){
 const previous=source&&findDocument(t=>t.source===source&&t.file===path)
 if(previous)return reuseDocument(previous,preview)
 if(!file)return toast('请重新选择文件')
 if(file.size>docLimit(''))return oversize('',path,file.size)
 const w=win(),serial=uid()
 w.pendingRead=serial
 try{
  const body=await file.text()
  if(w!==win()||w.pendingRead!==serial)return
  if(body.includes('\0'))return toast('仅支持文本文件')
  showDocument({...docTab(path,body),private:true,source},preview)
 }catch{toast('读取失败，请重新选择文件')}
}
function openBrowserSelection(input){
 const file=input.files[0]
 if(!file)return
 if(!input.multiple)return openBrowserFile(file,file.name)
 const source=uid(),files=new Map(),name=file.webkitRelativePath.split('/')[0]
 for(const f of input.files)files.set(f.webkitRelativePath.split('/').slice(1).join('/'),f)
 browserFolders.set(source,files);addRoot({rid:'',path:'',source,name})
}

let fileClick,fileTarget
function fileDouble(key,event){
 const at=Date.now(),twice=event?.detail>0&&fileClick?.key===key&&at-fileClick.at<470
 fileClick=twice||!event?.detail?null:{key,at}
 return !!twice
}
function fileContext(el,anchor){
 const {path,rid,root,dir}=el.dataset,folder=!!+dir,isRoot=el.classList.contains('froot')
 const entry=fileRoots(win())[root],native=!!entry.source
 fileTarget={path,rid,folder,entry}
 pop(anchor,[!folder&&['node:open','打开','file-code-2'],
  !native&&['node:shell','在此处打开 Shell','square-terminal'],
  !native&&folder&&['node:new','新建文件','file-plus'],
  !native&&folder&&['node:mkdir','新建文件夹','folder-plus'],
  ['node:copy',native?'复制相对路径':'复制路径','copy'],
  !rid&&!native&&['node:locate','在文件管理器中显示','folder-open'],
  folder&&['node:refresh','刷新','refresh-cw'],
  isRoot&&'-',isRoot&&['node:unroot','从工作空间移除','folder-minus'],
  !isRoot&&!native&&'-',!isRoot&&!native&&['node:rename','重命名','pencil'],!isRoot&&!native&&['node:delete','删除','trash-2']])
}
function changeTreeNode({path,rid,folder},dest){
 const hits=f=>f===path||folder&&f?.startsWith(path+'/')
 if(S.windows.some(w=>w.tabs.some(t=>t.kind==='doc'&&!t.private&&t.remote===rid&&hits(t.file))||w.roots?.some(r=>!r.source&&r.rid===rid&&hits(r.path))))return toast('请先关闭相关文件，或移除关联的根目录')
 const db=drive(rid)
 for(const p of Object.keys(db).filter(hits)){
  if(dest)writeSample(rid,dest+p.slice(path.length),db[p],fileBytes(rid,p))
  const k=fileKey(rid,p)
  S.fileRevisions[k]=driveVersion(rid,p)+1;delete db[p];delete S.fileSizes[k]
 }
 S.directories[rid]=dirList(rid).flatMap(d=>!hits(d)?[d]:dest?[dest+d.slice(path.length)]:[])
 if(parentPath(path))makeDir(rid,parentPath(path))
 render()
}
function handleNode(op,node){
 if(!node)return
 const {path,rid,folder,entry}=node,w=win(),roots=fileRoots(w),{source}=entry
 const cwd=folder?path:parentPath(path),dir=fullName(rid,cwd)
 if(op==='unroot'){
  roots.splice(roots.indexOf(entry),1)
  if(source)browserFolders.delete(source)
  return render()
 }
 if(op==='copy')return copyText(source?pathJoin(entry.name,path):fullName(rid,path))
 const reason=rid&&sshIssue(rid)
 if(reason)return toast(reason)
 if(op==='refresh'){render();return toast('目录已刷新')}
 if(op==='locate')return toast('模拟定位到 '+fullName('',path))
 if(op==='shell'){
  const t=rid?termTab(rid,profile(rid).name):localTab()
  return add({...t,cwd:dir,cleared:true})
 }
 if(op==='open')return source?openBrowserFile(browserFolders.get(source)?.get(path),path,source):openDocument(rid,path)
 if(op==='delete')return ask('删除'+(folder?'文件夹':'文件'),fullName(rid,path)+(folder?' 及其内容将从示例目录中删除。':' 将从示例目录中删除。'),()=>changeTreeNode(node),'删除',true)
 const rename=op==='rename',parent=rename?parentPath(path):path
 askText(rename?'重命名':op==='new'?'新建文件':'新建文件夹','名称',rename?leafName(path):op==='new'?'notes.txt':'新建文件夹',name=>{
  if(!validSamplePath(name)||name.includes('/'))return toast('请输入有效的名称')
  if(fileEntries(rid,parent).some(e=>e.name===name))return toast('该名称已存在')
  const next=pathJoin(parent,name)
  if(rename)return changeTreeNode(node,next)
  w.fold[treeKey(entry,parent)]=false
  if(op==='mkdir'){makeDir(rid,next);render()}
  else{writeSample(rid,next,'');openDocument(rid,next)}
 })
}
function fileAction(a,b,c,el,ev){
 const w=win(),t=active()
 switch(a){
 case 'fileNode':{
  const {path,rid,root,dir}=el.dataset,entry=fileRoots(w)[root],key=treeKey(entry,path)
  if(+dir){
   if(rid&&(!S.installed.ssh||!profile(rid)))return toast('请在终端中检查 SSH 连接')||true
   w.fold[key]=!(w.fold[key]??(path!==entry.path));render()
  }else{
   const preview=!fileDouble(key,ev)&&ev?.detail!==0
   if(entry.source)openBrowserFile(browserFolders.get(entry.source)?.get(path),path,entry.source,preview)
   else openDocument(rid,path,preview)
  }
  break
 }
 case 'retryDoc':refreshStoredDocument(t);render();break
 case 'promote':promote(tid(b));render();break
 case 'node':handleNode(b,fileTarget);break
 case 'openfolder':folderDialog();break
 case 'addremote':folderDialog(b||firstConnection('ssh')||'');break
 case 'browsefolder':dismiss();pickFile('doc',true);break
 case 'reloadfile':ask('重新加载文件','丢弃此标签中未保存的更改？',()=>reloadDocument(t),'重新加载');break
 case 'doccopy':dismiss();perform('docdownload');break
 case 'docfault':
  if(b==='changed'){writeSample(t.remote,t.file,drive(t.remote)[t.file]+'\n# 已由其他用户更新');toast('已模拟远端变更')}
  else{t.offline=!t.offline;toast(t.offline?'已模拟中断，编辑内容仍保留':'已恢复连接')}
  render();break
 default:return false
 }
 return true
}
