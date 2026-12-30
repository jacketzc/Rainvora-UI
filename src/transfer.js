// SFTP is a local demonstration. Tasks own endpoint references, never terminal input or file text.
const xfHost=rid=>rid?profile(rid)?.name||'未关联':'本地'
const xfSize=n=>n<1024?n+' B':n<1048576?+(n/1024).toFixed(1)+' KiB':+(n/1048576).toFixed(1)+' MiB'
const xfLookup=(rid,path)=>fileEntries(rid,parentPath(path)).find(e=>e.path===path)
const xfValidName=name=>!!name&&!name.includes('/')&&validSamplePath(name)
function xfEndpoint(t,i){
 const rid=i?t.rid:t.srcRid||'',dir=(i?t.dstDir:t.srcDir)||''
 return {rid,dir}
}
function xfNavigate(t,side,dir){
 t[side?'dstDir':'srcDir']=dir
 if(t.xfSelected)t.xfSelected[side]=''
 render()
 const list=activePane()?.querySelector('[data-xside="'+side+'"]')
 if(list)list.scrollTop=0
}
function xfBookmarks(t,side,el){
 const {rid,dir}=xfEndpoint(t,side),saved=S.xfFavorites?.[rid]||[]
 const links=saved.map((path,i)=>`<div class="row"><button class="menuitem" data-a="xfvisit:${side}:${i}" title="${esc(fullName(rid,path))}">${ic(path===dir?'check':'folder',15)}<span class="truncate">${esc(fullName(rid,path))}</span></button>${ib('xfremove:'+side+':'+i,'x','移除收藏 '+fullName(rid,path),'',14)}</div>`)
 pop(el,`<div class="xfmarks"><div class="menulabel truncate">${esc(xfHost(rid))} · 目录收藏</div>${menuHTML([[saved.includes(dir)?'xfremove:'+side+':'+saved.indexOf(dir):'xfadd:'+side,saved.includes(dir)?'取消收藏当前目录':'收藏当前目录',saved.includes(dir)?'star-off':'star']])}${links.length?'<hr>'+links.join(''):''}</div>`)
}
function xfBookmarkAction(t,action,side,index){
 const {rid,dir}=xfEndpoint(t,side)
 const saved=(S.xfFavorites??={})[rid]??=[]
 if(action==='xfvisit'){
  const path=saved[index]
  if(path===undefined||path&&!xfLookup(rid,path)?.dir)return toast('收藏的目录已不存在，可从收藏中移除')
  return xfNavigate(t,side,path)
 }
 if(action==='xfremove')saved.splice(index,1)
 else if(!saved.includes(dir))saved.push(dir)
 render()
}
function xfList(t,side){
 const {rid,dir}=xfEndpoint(t,side),target=xfEndpoint(t,1-side)
 const arrow=side?'arrow-left':'arrow-right'
 const rows=fileEntries(rid,dir).map((entry,i)=>{
  const key=side+':'+i
  const action=entry.dir?'打开目录':S.settings.ssh.doubleClick==='transfer'?'传输':'编辑'
  const title=action==='编辑'&&!editableTransferName(entry.path)?'仅支持传输':'双击'+action
  const sign=entry.dir?ic('folder',16):fileMark(entry.name,16)
  return `<tr data-xfile="${key}" data-xpath="${esc(entry.path)}" data-xdir="${+entry.dir}" class="${t.xfSelected?.[side]===entry.path?'sel':''}" data-a="openpath:${key}">
   <td><button class="tight xfopen" data-a="openpath:${key}" title="${title} · ${esc(entry.name)}">${sign}<span class="truncate">${esc(entry.name)}</span></button></td>
   <td class="muted"><span>${entry.dir?'—':xfSize(entry.size)}</span></td>
   <td>${ib('transfer:'+key,arrow,'传输 '+entry.name+' 到 '+xfHost(target.rid),'xfarrow',18)}</td>
  </tr>`
 }).join('')
 return `<table class="xftable"><thead><tr><th>名称</th><th>大小</th><th></th></tr>
 <tr><th colspan="3">${btn('xfup:'+side,'..','corner-left-up','tight xfparent',dir?'返回上一级':'已在根目录',dir?'':'disabled')}</th></tr></thead><tbody>${rows}</tbody></table>`+(rows?'':'<div class="xfempty">空目录</div>')
}
function xfRefresh(r){
 for(const list of $$('[data-xside]')){
  const {t}=ctx({target:list}),side=+list.dataset.xside
  const {rid,dir}=xfEndpoint(t,side)
  if(rid!==r.dstRid||dir!==parentPath(r.dstPath))continue
  const top=list.scrollTop,focused=document.activeElement
  const path=focused&&list.contains(focused)&&focused.closest('[data-xpath]')?.dataset.xpath
  if($('#float [data-a^="xfopen:'+side+':"]'))closeMenu()
  list.innerHTML=xfList(t,side)
  if(path){
   const row=$$('[data-xpath]',list).find(el=>el.dataset.xpath===path)
   $(focused.matches('.xfarrow')?'.xfarrow':'.xfopen',row)?.focus({preventScroll:true})
  }
  list.scrollTop=top
 }
}
function xfBrowser(t,side){
 const {rid,dir}=xfEndpoint(t,side),target=xfEndpoint(t,1-side)
 const options=S.profiles.filter(p=>p.tool==='ssh'&&p.id!==target.rid).map(p=>[p.id,p.name])
 if(!side)options.unshift(['','本地'])
 const here=fullName(rid,dir),starred=S.xfFavorites?.[rid]?.includes(dir)
 const problem=rid&&sshIssue(rid)
 return `<section class="col grow filepart xfpanel"><div class="toptools filetitle">
 ${ic(rid?'server':'monitor',16)}${choose('xfhost:'+side,options,rid,side?'右侧连接':'左侧连接')}${spacer}
 ${ib('xfstars:'+side,'star',xfHost(rid)+' · 目录收藏','xfstars'+(starred?' saved':''),15,problem?'disabled':'aria-haspopup="true"')}${ib('xfcreate:'+side,'plus','新建文件或目录','',16,problem?'disabled':'')}</div>
 <div class="pathbar">${ic('folder-open',14)}<span class="truncate" title="${esc(here)}">${esc(here)}</span></div>
 <div class="scroll grow xfscroll${side}" data-xside="${side}">${problem?empty('unplug','连接不可用',problem,btn('profile:ssh:'+rid,'编辑连接','','edge')):xfList(t,side)}</div></section>`
}
function xfSummary(tasks){
 const counts=new Map()
 for(const {state} of tasks)counts.set(state,(counts.get(state)||0)+1)
 const labels=[uiText('共 '+tasks.length+' 项')]
 for(const state of ['运行中','排队中','已暂停','已中断','失败','完成','已取消','已停止']){
  if(counts.has(state))labels.push(uiText(state==='完成'?'已完成':state)+' '+counts.get(state))
 }
 const summary=esc(labels.join('　'))
 return `<small class="truncate grow xfcounts" role="status" title="${summary}">${summary}</small>
 <button type="button" class="tight xfclear" data-a="xfclear" title="清除已完成" aria-label="清除已完成" ${counts.has('完成')?'':'disabled'}>${ic('list-checks')}<span>清除已完成</span></button>`
}
function sftpView(t,w){
 if(!profile(t.rid))return empty('server','未选择服务器','新建 SSH 连接以查看示例文件。',btn('profile:ssh','新建连接','plus','primary'))
 const cross=!!t.srcRid
 const tasks=localTasks(w).filter(r=>r.kind==='file'),closed=t.xfCollapsed
 return `<div class="toptools xfbar">
 ${segment('xfmode',[['normal','本地与远程'],['relay','跨服务器']],cross?'relay':'normal')}
 <span class="xfmethod muted">${cross?'经 Rainvora 中转':'SFTP'}</span>${spacer}
 ${choose('xfDouble',[['edit','双击编辑'],['transfer','双击传输']],S.settings.ssh.doubleClick||'edit','双击文件时')}
 ${mcpTools().includes('sftp_transfer')?ib('mcpTransfer','plug','模拟 Agent 传输'):''}
 ${ib('tasks','list-checks','全部任务')}</div>
 <div class="col grow xfsplit" style="--xf-dir:${t.xfRatio||75}%">
 <div class="row grow ftpbody xfer">${xfBrowser(t,0)}${xfBrowser(t,1)}</div>
 <div role="separator" tabindex="0" class="xfdivider" aria-label="目录区域高度" aria-orientation="horizontal" aria-valuemin="25" aria-valuemax="90" aria-valuenow="${t.xfRatio||75}" title="上下拖动调整高度 · 双击恢复初始比例" ${closed?'hidden':''}></div>
 <section class="col xfqueue${closed?' folded':''}"><div class="row xfhead"><b>传输队列</b>
 <div class="row grow xfsummary">${xfSummary(tasks)}</div>
 ${ib('xftoggle',closed?'chevron-up':'chevron-down',closed?'展开传输队列':'折叠传输队列','',16,'aria-expanded="'+!closed+'" aria-controls="xfjobs-'+t.id+'"')}</div>
 <div class="scroll grow xfjobs" id="xfjobs-${t.id}" ${closed?'hidden':''}>
 ${tasks.length?tasks.map(r=>fileTaskRow(r)).join(''):'<div class="xfempty">点击行尾箭头传输文件或目录</div>'}</div></section></div>`
}
// The saved ratio belongs to this transfer tab, including when it is placed in a split.
function xfRatio(handle,value){
 const {t}=ctx({target:handle})
 const area=handle.parentElement,style=getComputedStyle(area)
 const minPercent=key=>Math.ceil(100*parseFloat(style.getPropertyValue(key))/area.clientHeight)
 const min=Math.min(75,Math.max(25,minPercent('--xf-min-dir')))
 const max=Math.max(75,Math.min(90,100-minPercent('--xf-min-queue')))
 handle.setAttribute('aria-valuemin',min);handle.setAttribute('aria-valuemax',max)
 t.xfRatio=Math.max(min,Math.min(max,Math.round(value)))
 handle.parentElement.style.setProperty('--xf-dir',t.xfRatio+'%')
 handle.setAttribute('aria-valuenow',t.xfRatio)
}
document.addEventListener('pointerdown',e=>{
 const h=e.target.closest('.xfdivider')
 if(!h||e.button!==0)return
 const {t,w}=ctx(e)
 if(w!==win())bring(w)
 focusPane(e,w,t)
 h.focus({preventScroll:true})
 h.setPointerCapture(e.pointerId)
 h.onpointermove=move=>{
  const box=clientRect(h.parentElement)
  xfRatio(h,100*(move.clientY-box.top)/box.height)
 }
 h.onlostpointercapture=()=>{h.onpointermove=null;save()}
})
document.addEventListener('dblclick',e=>{
 if(e.target.matches('.xfdivider')){xfRatio(e.target,75);save()}
})
document.addEventListener('keydown',e=>{
 if(!e.target.matches('.xfdivider'))return
 const current=+e.target.getAttribute('aria-valuenow')
 const next={ArrowUp:current-5,ArrowDown:current+5,Home:25,End:90}[e.key]
 if(next!==undefined){e.preventDefault();xfRatio(e.target,next);save()}
})
function xfSend(t,side,entry){
 const {rid}=xfEndpoint(t,side),target=xfEndpoint(t,1-side)
 xfEnqueue({srcRid:rid,dstRid:target.rid,srcPath:entry.path,dstPath:pathJoin(target.dir,entry.name)})
}
function xfSelect(t,side,index,open,twice=false){
 const {rid,dir}=xfEndpoint(t,side),entry=fileEntries(rid,dir)[index]
 if(!entry)return
 if(!open){
  t.xfSelected??=[]
  t.xfSelected[side]=entry.path
  $$('[data-xside="'+side+'"] [data-xfile]',activePane()||document).forEach(n=>n.classList.toggle('sel',n.dataset.xfile===side+':'+index))
  return
 }
 if(entry.dir)return xfNavigate(t,side,entry.path)
 if(twice&&S.settings.ssh.doubleClick==='transfer')return xfSend(t,side,entry)
 openTransferDocument(rid,entry.path)
}
document.addEventListener('contextmenu',e=>{
 const row=e.target.closest('[data-xfile]')
 if(!row)return
 const {w,t}=ctx(e)
 if(!w||!t)return
 e.preventDefault()
 if(w!==win())bring(w)
 focusPane(e,w,t)
 const key=row.dataset.xfile,[side,index]=key.split(':').map(Number)
 const isDir=+row.dataset.xdir
 xfSelect(t,side,index,false)
 pop({left:e.clientX,bottom:e.clientY},[['xfopen:'+key,isDir?'打开目录':'编辑文件',isDir?'folder-open':'pencil'],['transfer:'+key,'传输到 '+xfHost(xfEndpoint(t,1-side).rid),'arrow-right-left']])
})
function xfSetHost(t,side,rid){
 if(rid&&profile(rid)?.tool!=='ssh'||side&&!rid||rid===xfEndpoint(t,1-side).rid)return
 t[side?'rid':'srcRid']=rid
 xfNavigate(t,side,'')
}
function xfCreate(t,side,dirOnly){
 const {rid,dir}=xfEndpoint(t,side)
 askText(dirOnly?'新建目录':'新建文件','名称',dirOnly?'新建目录':'notes.txt',name=>{
  const path=pathJoin(dir,name)
  if(!xfValidName(name)||xfLookup(rid,path))return toast('名称无效或已存在')
  if(dirOnly)makeDir(rid,path)
  else writeSample(rid,path,'',0)
  render()
 })
}
// The source manifest records metadata. Only a completed job publishes new files.
function xfManifest(rid,path){
 const root=xfLookup(rid,path),list=[]
 function visit(e){
  list.push({path:e.path,dir:e.dir,size:e.size,version:driveVersion(rid,e.path)})
  if(e.dir)fileEntries(rid,e.path).forEach(visit)
 }
 if(root)visit(root)
 return list
}
function xfPeers(job){return [job.srcRid,job.dstRid].filter(Boolean)}
function xfIdentity(rid){
 const p=profile(rid)
 return p?[p.host,String(p.port),p.user].join('\n'):''
}
function xfPermission(job){
 if(!S.installed.ssh)return '需要先启用 SSH 组件'
 if(job.tokenId&&(!activeToken(job.tokenId)||job.mode!==S.settings.ssh.agent||!mcpTools().includes('sftp_transfer')))return '令牌或传输权限已失效'
 for(const rid of xfPeers(job)){
  const err=sshIssue(rid,job.mode===2)
  if(err)return xfHost(rid)+' · '+err
  if(job.hosts&&job.hosts[rid]!==xfIdentity(rid))return '连接目标已更改，请重新发起传输'
 }
}
function xfCheck(job){
 const invalid=xfPermission(job)
 if(invalid)return invalid
 const {srcRid,dstRid,srcPath,dstPath}=job
 if(JSON.stringify(xfManifest(srcRid,srcPath))!==JSON.stringify(job.manifest))return '源文件或目录已更改，请重新发起传输'
 const parent=parentPath(dstPath)
 if(parent&&!xfLookup(dstRid,parent)?.dir)return '目标目录已移除'
 const current=xfLookup(dstRid,dstPath)
 if(job.overwrite){
  if(!current||current.dir||driveVersion(dstRid,dstPath)!==job.original)return '目标已更改，请重新确认覆盖'
 }else if(current)return '目标已存在，未覆盖同名内容'
}
function xfHasSlot(job){
 const peers=xfPeers(job),active=S.tasks.filter(r=>r.kind==='file'&&r!==job&&r.state==='运行中')
 return active.length<4&&peers.every(rid=>active.filter(r=>xfPeers(r).includes(rid)).length<2)
}
function xfPublish(r){
 const result=xfCheck(r)
 if(result){r.state='失败';r.reason=result;return}
 const source=drive(r.srcRid)
 for(const item of r.manifest){
  const dest=r.dstPath+item.path.slice(r.srcPath.length)
  if(item.dir)makeDir(r.dstRid,dest)
  else writeSample(r.dstRid,dest,source[item.path],item.size)
 }
 r.progress=100;r.state='完成';xfRefresh(r)
}
function xfEnqueue(job,overwrite=false,retry=null){
 const {srcRid,dstRid,srcPath,dstPath,tokenId}=job
 if(srcRid===dstRid||!validSamplePath(dstPath))return toast('请检查传输方向和目标名称')
 const reason=xfPermission(job)
 if(reason)return toast(reason)
 if(tokenId&&job.mode===1&&![job.srcTab,job.dstTab].every((id,i)=>xfTabs().some(t=>t.id===id&&t.rid===[srcRid,dstRid][i])))return toast('请选择可用的 SSH 标签')
 const current=xfLookup(dstRid,dstPath),source=xfLookup(srcRid,srcPath)
 if(!source)return toast('源文件已移除')
 if(S.tasks.some(r=>r.kind==='file'&&running(r)&&r.dstRid===dstRid&&r.dstPath===dstPath))return toast('目标路径已有传输任务')
 if(current&&!overwrite){
  if(tokenId)return toast('同名目标已存在，未覆盖。请更换目标名称。')
  const name=source.name,at=name.lastIndexOf('.'),base=!source.dir&&at>0?name.slice(0,at):name,ext=name.slice(base.length)
  let i=2,copy
  do{copy=base+' ('+(i++)+')'+ext}while(xfLookup(dstRid,pathJoin(parentPath(dstPath),copy)))
  const version=driveVersion(dstRid,dstPath)
  onConfirm=how=>{
   if(how==='overwrite'){
    if(current.dir||source.dir||driveVersion(dstRid,dstPath)!==version)return toast('目标已更改，请重新确认')
    return xfEnqueue({...job,original:version},true,retry)
   }
   askText('另存为','新名称',copy,v=>!xfValidName(v)?toast('名称无效'):xfEnqueue({...job,dstPath:pathJoin(parentPath(dstPath),v)},false,retry))
  }
  const canReplace=!source.dir&&!current.dir
  const target=xfHost(dstRid)+' · '+fullName(dstRid,dstPath)
  const message=canReplace?'目标目录已存在同名文件，是否覆盖？':'目标目录已存在同名项目，请跳过或另存为。'
  return modal('同名目标已存在',`<div class="stack xfdetail"><div>${message}</div><div>${esc(target)}</div>${canReplace?'<small>传入文件 '+xfSize(source.size)+'　现有文件 '+xfSize(current.size)+'</small>':''}</div>`,
   btn('dismiss','跳过','','edge')+spacer+(canReplace?btn('xfconflict:overwrite','覆盖文件','','danger'):'')+btn('xfconflict:copy','另存为','','primary'),440)
 }
 const manifest=xfManifest(srcRid,srcPath),hosts=Object.fromEntries(xfPeers(job).map(id=>[id,xfIdentity(id)]))
 const data={...job,tool:'ssh',manifest,hosts,overwrite,bytes:manifest.reduce((n,e)=>n+(e.dir?0:e.size),0),state:xfHasSlot(job)?'运行中':'排队中'}
 const check=xfCheck(data);if(check)return toast(check)
 dismiss()
 const tab=active(),name=leafName(dstPath),desc=xfHost(srcRid)+' → '+xfHost(dstRid)
 if(tab?.kind==='sftp')tab.xfCollapsed=false
 let task
 if(retry){
  task=Object.assign(retry,data,{name,desc,time:now(),progress:0})
  delete task.reason
  if(!overwrite)delete task.original
  S.tasks=[task,...S.tasks.filter(t=>t!==task)]
  render()
 }else task=makeTask('file',name,desc,data)
 const jobs=activePane()?.querySelector('.xfjobs')
 if(jobs)jobs.scrollTop=0
 if(tokenId)xfAgentDialog(tokenId,job)
 return task
}

// Task controls stay available after closing the transfer tab.
function xfRoute(r){
 const parts=[[r.srcRid,r.srcPath],[r.dstRid,r.dstPath]].map(([rid,path])=>{
  const host=rid?xfHost(rid):uiText('本地')
  const dir=fullName(rid,parentPath(path))
  const label=host+' · '+(rid?'…/':'')+leafName(dir)
  return {label,full:host+' · '+fullName(rid,path)}
 })
 return {title:parts.map(p=>esc(p.full)).join(' → '),line:parts.map(p=>`<span class="truncate" data-user>${esc(p.label)}</span>`).join('<span>→</span>')}
}
function fileTaskRow(r,actor=''){
 const key=r.id+(actor?':'+actor:''),resume=['已暂停','已中断'].includes(r.state)
 const show=running(r),progress=show&&r.state!=='排队中',failed=r.state==='失败'
 const route=xfRoute(r),direction=r.srcRid?(r.dstRid?'arrow-right':'arrow-down'):'arrow-up'
 const label=({'运行中':'传输中','完成':'已完成','失败':'传输失败'})[r.state]||r.state
 const tone=r.state==='完成'?'done':failed?'failed':resume?'paused':r.state==='运行中'?'active':''
 const controls=show?(
  (resume||r.state==='运行中'?ib('pause:'+key,resume?'play':'pause',resume?'续传':'暂停'):'')+ib('stop:'+key,'square','取消传输')
 ):(failed?ib('xfretry:'+key,'rotate-ccw','重试'):'')+(actor?'':ib('rmtask:'+key,'x','移除记录'))
 return `<div class="xfjob ${tone}" data-task="${r.id}" data-actor="${actor}">
 ${ic(direction,19)}
 <div class="grow xfbody" title="${route.title}">
 <div class="row xftop"><span class="grow truncate" data-user>${esc(r.name)}</span>
 <small class="xfstate">${label}${progress?' <span data-xprogress>'+r.progress+'%</span>':''}</small>
 <small class="xfsize">${xfSize(r.bytes)}</small></div>
 <small class="row xfroute">${r.tokenId?'<span>Agent ·</span>':''}${route.line}</small>
 ${progress?'<progress aria-label="'+esc(r.name)+'" max="100" value="'+r.progress+'"></progress>':''}</div>
 <div class="bar">${ib('taskdetail:'+key,'info','查看任务')}${controls}</div></div>`
}
function xfDetail(r,actor){
 const token=S.mcp.tokens.find(t=>t.id===r.tokenId)
 const via=r.srcRid&&r.dstRid?'经 Rainvora 中转 · 两端无需互通':'SFTP'
 const info=r.reason||[via,r.manifest.filter(e=>!e.dir).length+' 个文件',xfSize(r.bytes)].join(' · ')
 const interrupt=r.state==='运行中'?btn('xfbreak:'+r.id+(actor?':'+actor:''),'模拟中断','unplug','edge'):''
 const title=token?tokenLabel(token)+' · '+(r.mode===1?'前台':'后台'):''
 const paths=[['来源',r.srcRid,r.srcPath],['目标',r.dstRid,r.dstPath]].map(([label,rid,path])=>
  `<div><small>${label} · ${esc(xfHost(rid))}</small><div class="mono">${esc(fullName(rid,path))}</div></div>`).join('')
 modal('传输详情',`<div class="stack xfdetail">${paths}<small>${esc(title)}</small>${hint(esc(info),!!r.reason)}${fileTaskRow(r,actor)}</div>`,
  btn(actor?'mcpTransfer:'+actor:'tasks','返回任务列表','','edge')+spacer+interrupt+btn('dismiss','关闭','','primary'),540,'xfdetail')
 D.xfToken=actor;D.xfTask=r.id
}
function xfControl(action,r,actor=''){
 if(actor!==String(D?.xfToken||'')||(actor?actor!==r.tokenId||!activeToken(actor)||!mcpTools().includes('sftp_transfer'):!localTasks().includes(r)))return toast('该任务不可用')
 if(action==='taskdetail')return xfDetail(r,actor)
 if(action==='xfretry'&&r.state==='失败'){
  // Recheck the original endpoints, then request a fresh manifest and overwrite decision.
  const issue=xfPermission(r)
  if(issue)return toast(issue)
  const {srcRid,dstRid,srcPath,dstPath,tokenId,mode,srcTab,dstTab}=r
  return xfEnqueue({srcRid,dstRid,srcPath,dstPath,tokenId,mode,srcTab,dstTab},false,r)
 }
 if(action==='rmtask'&&!actor&&!running(r)){
  S.tasks=S.tasks.filter(x=>x!==r)
  if(D?.form==='xfdetail')dismiss()
 }else if(!running(r))return
 else if(action==='stop')r.state='已取消'
 else if(action==='xfbreak'&&r.state==='运行中')r.state='已中断'
 else if(action==='pause'){
  if(r.state==='运行中')r.state='已暂停'
  else if(['已暂停','已中断'].includes(r.state)){
   const reason=xfCheck(r)
   if(reason){r.state='失败';r.reason=reason;toast(reason)}
   else r.state=xfHasSlot(r)?'运行中':'排队中'
  }
 }
 render()
 if(D?.form==='tasks')tasksDialog()
 else if(D?.form==='xfdetail')xfDetail(r,actor)
 else if(D?.form==='xfagent')$('#modal [data-task="'+r.id+'"]').outerHTML=fileTaskRow(r,actor)
}
function transferTick(){
 let changed=false,redraw=false
 for(const r of [...S.tasks].reverse()){
  if(r.kind!=='file'||!['运行中','排队中'].includes(r.state))continue
  const before=r.state
  if(before==='排队中'&&!xfHasSlot(r))continue
  const reason=xfPermission(r)
  if(reason){r.state='已停止';r.reason=reason}
  else{
   r.state='运行中'
   if(r.progress>=94)xfPublish(r)
   else r.progress+=6
  }
  changed=true
  $$('[data-task="'+r.id+'"]').forEach(row=>{
   if(before!==r.state)row.outerHTML=fileTaskRow(r,row.dataset.actor)
   else{
    $('progress',row).value=r.progress
    $('[data-xprogress]',row).textContent=r.progress+'%'
   }
  })
  if(before!==r.state){
   redraw=true
   if(D?.form==='xfdetail'&&D.xfTask===r.id)xfDetail(r,D.xfToken)
  }
 }
 if(redraw)for(const head of $$('.xfsummary')){
  const {w}=ctx({target:head})
  head.innerHTML=xfSummary(localTasks(w).filter(t=>t.kind==='file'))
 }
 if(changed)persist()
 return redraw
}

// Foreground references an open SSH tab, including a stashed tab. Background references a saved connection.
const xfTabs=()=>S.windows.flatMap(w=>w.tabs).filter(t=>t.kind==='term'&&allowed(t))
function xfTargets(){
 if(!mcpTools().includes('sftp_transfer'))return []
 if(S.settings.ssh.agent===2)return S.profiles.filter(p=>p.tool==='ssh').map(p=>({id:p.id,rid:p.id,label:p.name}))
 return xfTabs().map(t=>({id:t.id,rid:t.rid,label:t.title+(t.stashed?'（暂存）':'')}))
}
function xfAgentDialog(tokenId,job={}){
 const tokens=S.mcp.tokens.filter(t=>t.enabled)
 tokenId=tokenId||tokens[0]?.id
 if(!activeToken(tokenId)||!mcpTools().includes('sftp_transfer'))return modal('模拟 SFTP 传输',
  hint('请启用 MCP、有效令牌和终端与 SFTP 权限。'),btn('settings:mcp','Agent 与 MCP','','edge'))
 const bg=S.settings.ssh.agent===2,targets=xfTargets()
 const src=targets.find(t=>t.id===job.srcTab)||targets[0]
 const others=targets.filter(t=>t.rid!==src.rid)
 const dst=others.find(t=>t.id===job.dstTab)||others[0]
 const files=src&&dst?fileEntries(src.rid):[]
 const file=files.find(e=>e.path===job.srcPath)||files.find(e=>e.name==='build.log')||files[0]
 const picker=(label,name,options,value)=>select(label,name,opt(options,value)).replace('<select ','<select data-change="xfpick:'+name+'" ')
 const choices=arr=>arr.map(t=>[t.id,t.label])
 const tasks=S.tasks.filter(r=>r.kind==='file'&&r.tokenId===tokenId)
 const fields=dst?`<div class="two">
  ${picker('来源','srcTab',choices(targets),src.id)}${select('目标','dstTab',opt(choices(others),dst.id))}
  ${picker('源文件或目录','srcPath',files.map(e=>[e.path,e.name+(e.dir?'/':'')]),file?.path)}
  ${field('目标名称','dstPath',file?.name)}</div>
  <small>经 Rainvora 中转 · 两端无需互通，同名目标自动拒绝。</small>`:
  hint(bg?'请先添加两台不同的 SSH 服务器。':'请先打开两台不同服务器的 SSH 标签，暂存的标签也可用。')
 modal('模拟 SFTP 传输',`<div class="stack">
  ${picker('使用令牌','tokenId',tokens.map(t=>[t.id,tokenLabel(t)]),tokenId)}
  <h3>${bg?'后台 · 已保存的连接':'前台 · 已打开的 SSH 标签'}</h3>${fields}
  <div><h3>当前令牌的传输</h3>${tasks.length?tasks.map(r=>fileTaskRow(r,tokenId)).join(''):'<small>暂无传输记录</small>'}</div></div>`,
  btn('agent','返回模拟调用','','edge')+spacer+(file?'<button type="submit" class="primary">开始传输</button>':''),530,'xfagent')
 D.xfToken=tokenId
}
function transferSubmit(form,f){
 if(form!=='xfagent')return false
 const targets=xfTargets(),src=targets.find(t=>t.id===f.srcTab),dst=targets.find(t=>t.id===f.dstTab)
 const dstPath=f.dstPath?.trim()
 if(!src||!dst||!activeToken(f.tokenId)||D?.xfToken!==f.tokenId||!xfValidName(dstPath)||!xfValidName(f.srcPath))toast('请检查令牌、连接和文件名')
 else xfEnqueue({srcRid:src.rid,dstRid:dst.rid,srcPath:f.srcPath,dstPath,tokenId:f.tokenId,mode:S.settings.ssh.agent,srcTab:src.id,dstTab:dst.id})
 return true
}
function transferChange(key,v,el){
 const [action,field]=key.split(':')
 if(action==='xfDouble'){S.settings.ssh.doubleClick=v==='transfer'?'transfer':'edit';render()}
 else if(action==='xfhost')xfSetHost(active(),+field,v)
 else if(action==='xfpick'){
  const data=Object.fromEntries(new FormData(el.closest('form')))
  data[field]=v
  if(field==='srcPath')el.closest('form').querySelector('[name="dstPath"]').value=v
  else xfAgentDialog(data.tokenId,data)
 }else return false
 return true
}
function transferAction(a,b,c,el,ev){
 if(['pause','stop','taskdetail','rmtask','xfbreak','xfretry'].includes(a)){
  const task=S.tasks.find(t=>t.id===b)
  if(task?.kind!=='file')return false
  xfControl(a,task,c)
  return true
 }
 const t=active()
 if(a==='mcpTransfer')xfAgentDialog(b||$('#modal [name="tokenId"]')?.value)
 else if(a==='xfconflict'){const fn=onConfirm;dismiss();fn?.(b)}
 else if(t?.kind!=='sftp')return false
 else if(a==='xftoggle'){
  t.xfCollapsed=!t.xfCollapsed
  render()
  activePane()?.querySelector('[data-a=xftoggle]')?.focus({preventScroll:true})
 }else if(a==='xfclear'){
  const wid=rootId()
  S.tasks=S.tasks.filter(task=>task.wid!==wid||task.kind!=='file'||task.state!=='完成')
  render()
 }else if(a==='xfmode'){
  const other=S.profiles.find(p=>p.tool==='ssh'&&p.id!==t.rid)
  if(b==='relay'&&!other)toast('请先添加另一台 SSH 服务器')
  else if((b==='relay')!==!!t.srcRid)xfSetHost(t,0,b==='relay'?other.id:'')
 }else if(a==='xfup')xfNavigate(t,+b,parentPath(xfEndpoint(t,+b).dir))
 else if(a==='xfstars')xfBookmarks(t,+b,el)
 else if(['xfadd','xfvisit','xfremove'].includes(a))xfBookmarkAction(t,a,+b,+c)
 else if(a==='xfcreate')pop(el,[['xfnew:'+b+':dir','新建目录','folder-plus'],['xfnew:'+b+':file','新建文件','file-plus']])
 else if(a==='xfnew')xfCreate(t,+b,c==='dir')
 else if(a==='openpath'||a==='xfopen')xfSelect(t,+b,+c,a==='xfopen'||!ev?.detail||ev.detail===2,a==='openpath'&&ev?.detail===2)
 else if(a==='transfer'){
  const {rid,dir}=xfEndpoint(t,+b),entry=fileEntries(rid,dir)[+c]
  if(entry){xfSelect(t,+b,+c,false);xfSend(t,+b,entry)}
 }else return false
 return true
}

