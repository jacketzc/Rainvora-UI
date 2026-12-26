function homeSide(w){
 return sideHead('工具',ib('center','blocks','管理工具'))+`<div class="tree toolside">
 ${tools.filter(toolAvailable).map(k=>treeRow('tool:'+k,moduleMark(k,17),toolname(k),false,'','toolrow')).join('')}
 ${tools.some(toolAvailable)?'<hr>':''}
 ${treeRow('center','package-plus','工具中心',w.home==='center')}
 ${treeRow('guide','plug','接入 Agent')}
 <div class="section">当前窗口</div>
 ${treeRow('tool:home','layout-grid','工作空间',w.home==='list')}
 ${w.tabs.map(t=>treeRow('tab:'+t.id,tabIcon(t),t.title,false,'','indent')).join('')}
 </div><div class="sidefoot">${btn('windows','切换窗口','app-window','snav') }${btn('settings:general','全局设置','settings-2','snav') }</div>`
}
function previewCells(x){
 const w=x.live.find(o=>!o.child)||x.live[0]
 if(!w)return []
 const first=tid(w.maxPane||w.active||w.lastActive,w)||w.tabs[0]
 if(!first)return []
 const g=!w.maxPane&&splitOf(w,first.id)
 return g?g.cells.map(c=>({t:tid(c.id,w),at:gridAt(c.pos)})):[{t:first,at:'grid-area:1/1/3/3'}]
}
function homePage(w){
 const gallery=S.wsView!=='list',stars=w.starredOnly,filter=w.filters.workspace||''
 let order=S.workspaces.filter(x=>!stars||x.star)
 if(S.sort==='name')order.sort((a,b)=>a.name.localeCompare(b.name,'zh'))
 function entry(x){
  const tabs=x.live.flatMap(y=>y.tabs),groups=x.live.reduce((n,w)=>n+w.splits.length,0)
  const held=tabs.filter(t=>t.stashed).length,open=S.windows.some(o=>o.wid===x.id)
  const toolset=tools.filter(k=>tabs.some(t=>t.tool===k)),cells=previewCells(x)
  const meta=[tabs.length+' 个标签',groups?groups+' 组分屏':x.live.length+' 个窗口',held?held+' 个暂存':''].filter(Boolean).join(' · ')
  const hide=!x.name.toLowerCase().includes(filter.toLowerCase())
  return `<div class="wsrow" role="button" tabindex="0" data-a="load:${x.id}" data-search="${esc(x.name)}" data-wsrow="${x.id}" ${hide?'hidden':''} title="${esc(x.name+' · '+meta+' · '+x.last)}">
   ${gallery?layoutCover(x,cells):''}
   <div class="wsinfo">${wsMark(x,gallery?20:26)}
    <div class="wsname"><div class="row"><b class="truncate">${esc(x.name)}</b>${open?'<span class="dot green" title="已打开" aria-label="已打开"></span>':''}</div>
     <small class="truncate">${gallery?esc(x.last)+' · ':''}${meta}</small></div>
    ${gallery?'':`<div class="mini">${toolset.map(k=>'<span title="'+toolname(k)+'">'+moduleMark(k,15)+'</span>').join('')}</div>
     <span class="layoutmark" title="${cells.length} 个窗格">${cells.map(c=>'<i style="'+c.at+'"></i>').join('')}</span>
     <time class="truncate">${esc(x.last)}</time>`}
    <div class="bar">${ib('star:'+x.id,'star',x.star?'取消收藏':'收藏',x.star?'marked':'fav',15)}${ib('wsrow:'+x.id,'ellipsis','更多工作空间操作')}</div>
   </div></div>`
 }
 const view=(v,i,l,on)=>ib('wsview:'+v,i,l,on?'on':'',16,'aria-pressed="'+on+'"')
 const group=(rows,caption='')=>rows.length?`<section class="wsbucket" ${rows.some(x=>x.name.toLowerCase().includes(filter.toLowerCase()))?'':'hidden'}>
  ${caption?'<header>'+caption+'</header>':''}${rows.map(entry).join('')}</section>`:''
 const body=gallery||stars?group(order):group(order.filter(x=>x.star),'已收藏')+group(order.filter(x=>!x.star),'最近使用')
 return `<div class="launchpage"><div class="content spaces">
  <div class="pageheading"><h1>工作空间</h1><div class="row">${btn('importws','导入','folder-open','edge')}${btn('newws','新建工作空间','plus','primary')}</div></div>
  <div class="wstools"><div class="wsfilters">${btn('wsfilter:all','全部','',!stars?'on':'','','aria-pressed="'+!stars+'"')}${btn('wsfilter:star','已收藏','',stars?'on':'','','aria-pressed="'+!!stars+'"')}</div>
   ${spacer}<label class="searchbox">${ic('search',15)}<input placeholder="查找工作空间" aria-label="查找工作空间" data-input="wsfilter" value="${esc(filter)}"></label>
   ${btn('sort',S.sort==='name'?'名称排序':'最近使用','arrow-down-wide-narrow','tight muted','更改排序') }
   <div class="views">${view('grid','layout-grid','预览视图',gallery)}${view('list','list','列表视图',!gallery)}</div>
  </div>
  <div class="wslist ${gallery?'gallery':'listview'}">${body}</div>
  <div class="empty" id="noresult" ${order.some(x=>x.name.toLowerCase().includes(filter.toLowerCase()))?'hidden':''}>${ic('folder-search',25)}${stars&&!order.length?'暂无收藏的工作空间':'没有匹配的工作空间'}</div>
  <div class="workspacefoot">${btn('newwin','新建临时窗口','app-window','tight muted') }${btn('wslist','打开工作空间','folder-open','tight muted') }${btn('savews','保存当前窗口','save','tight muted')}${ws(w)?btn('restore','恢复固定布局','rotate-ccw','tight muted'):''}</div>
 </div></div>`
}
function wsRowMenu(id,el){let x=S.workspaces.find(x=>x.id===id);pop(el,[['load:'+id,'打开工作空间','folder-open'],['star:'+id,x.star?'取消收藏':'收藏','star'],['editws:'+id,'名称、图标和颜色','pencil'],['exportws:'+id,'导出布局','download'],'-', ['deletews:'+id,'删除工作空间','trash-2',null,'red']])}
function wsList(){
 modal('打开工作空间',`<div class="tree">${S.workspaces.map(x=>treeRow('load:'+x.id,wsMark(x),x.name,false,'<small class="push">'+esc(S.windows.some(w=>w.wid===x.id)?'已打开':x.last)+'</small>','toolrow')).join('')||'暂无工作空间'}</div>`,btn('importws','导入','folder-open','edge')+btn('newws','新建工作空间','plus','primary'))
}
function colorPicker(c){return `<div class="field"><span>标识颜色</span><div class="row wrap">${colors.map(col=>`<label class="swatch" style="--c:${col}"><input type="radio" name="color" value="${col}" ${col===c?'checked':''} aria-label="${col}">${ic('check',14)}</label>`).join('')}</div></div>`}
function wsDialog(action,id){
 const x=S.workspaces.find(x=>x.id===id),y=ws()
 modal(x?'编辑工作空间':action==='newws'?'新建工作空间':'保存工作空间',`<div class="stack">
 ${field('名称','name',x?.name||(action==='saveas'&&y?y.name+' 副本':''),'text','例如　订单服务 · 开发').replace('<input ','<input required autofocus ')}
 <div class="field"><span>工作空间图标</span><div class="row wrap">${wsIcons.map((icon,i)=>`<label class="iconpick"><input type="radio" name="ico" value="${icon}" ${icon===(x?.ico||wsIcons[0])?'checked':''} aria-label="${icon}">${mark(icon,19,'var(--icon)')}</label>`).join('')}</div></div>
 ${colorPicker(x?.color||colors[0])}<label class="row"><input type="checkbox" name="star" ${x?.star?'checked':''}>收藏此工作空间</label>
 ${!x?hint(action==='newws'?'以空白布局开始，已打开的工作会留在原窗口。':'保存当前标签与分屏布局。后续工作现场会单独自动记录。'):''}</div>`,foot(x?'保存':action==='newws'?'创建并打开':'保存'),475,'workspace:'+action+':'+(id||''))
}
function wsSubmit(action,id,f){
 const old=S.workspaces.find(x=>x.id===id),name=f.name.trim()
 if(!name||S.workspaces.some(x=>x.name===name&&x!==old))return toast('请输入尚未使用的工作空间名称')
 const data={name,ico:f.ico,color:f.color,star:!!f.star}
 dismiss()
 if(old){Object.assign(old,data);return render()}
 let x=layout(name,f.color,f.ico,[],[],!!f.star,now()),curr=win()
 S.workspaces.unshift(x)
 if(action!=='newws'){
  save();let snaps=layoutSnapshot(siblings(curr));snaps.forEach(o=>{o.wid=x.id;delete o.sample;delete o.sampleLabel});x.live=snaps;x.fixed=fixedLayout(snaps)
  if(!curr.wid){S.tasks.filter(t=>t.wid===rootId(curr)).forEach(t=>t.wid=x.id);siblings(curr).forEach(o=>{o.wid=x.id;delete o.sample;delete o.sampleLabel});render();return toast('当前窗口已保存为 '+name)}
 }
 loadWS(x.id)
}
function newWindow(w,small=true){
 const z=S.scale/100,width=innerWidth/z,height=innerHeight/z
 w.floating=small;w.width=Math.round(width*.81);w.height=Math.round(height*.82);w.x=Math.round((width-w.width)*.6);w.y=Math.round((height-w.height)*.48)
 w.mini=false;S.windows.push(w);return w
}
function layoutSnapshot(windows){
 // The browser grants access for this page only. Discard those references before cloning.
 return windows.map(original=>{
  const w=cp({...original,tabs:original.tabs.map(t=>t.private?{id:t.id,private:true}:t)})
  delete w.pendingRead
  if(w.roots)w.roots=w.roots.filter(r=>!r.source)
  for(const key of Object.keys(w.fold))if([...browserFolders.keys()].some(id=>key.includes(id)))delete w.fold[key]
  w.mini=false
  for(const t of w.tabs.slice())if(t.private)removeTab(w,t.id)
  for(const t of w.tabs){
   if(t.guideWeb){t.page='agent.example';t.history=[t.page];t.index=0;t.title='Agent 网页'}
   for(const k of ['tokenId','revoked','guideWeb','guideMaps','guideLost','log','control','staged','txn','userTxn','pendingTxn','busy','job','results','resultIndex','tunnelLost','err','agent','executed','ran','historyDraft','draft','undo','redo'])delete t[k]
  }
  return w
 })
}
function cleanScene(scene,wid,firstDemo=false){
 const windows=firstDemo?cp(scene):layoutSnapshot(scene)
 for(const w of windows){
  w.wid=wid;w.id=uid();w.mini=false
  const map=new Map()
  for(const t of w.tabs){
   if(!firstDemo&&(['term','local','sftp'].includes(t.kind)||t.tool==='db'))t.restored=true
   if(!firstDemo&&t.kind==='doc'&&!t.dirty&&!t.fresh)refreshStoredDocument(t)
   const old=t.id;t.id=uid();map.set(old,t.id)
  }
  w.active=map.get(w.active)||'';w.lastActive=map.get(w.lastActive)||''
  w.maxPane=map.get(w.maxPane)||''
  for(const g of w.splits){
   g.id=uid();g.last=map.get(g.last)
   for(const c of g.cells)c.id=map.get(c.id)
  }
 }
 return windows
}
function resumeWindow(w){
 if(w.active||!w.tabs.length)return
 if(w.tool==='home'&&w.lastTool)w.tool=w.lastTool
 activate((tid(w.lastActive,w)||w.tabs[0]).id,w,true)
}
function discardEdits(w){
 for(const t of w.tabs)if(t.dirty){
  if(t.kind==='doc')t.body=t.original??''
  if(t.kind==='sql')t.sql=t.savedText??sqlSample
  if(t.kind==='design')resetDesign(t)
  t.dirty=false
 }
}
// A manual layout must never resurrect a draft after it was discarded.
function fixedLayout(windows){
 const copy=layoutSnapshot(windows)
 copy.forEach(discardEdits)
 return copy
}
function restoreLayout(w){
 if(!ws(w))return
 const risks=closeSummary(siblings(w).flatMap(o=>o.tabs),localTasks(w))
 const question='恢复上次手动保存的布局？当前布局将被替换。'
 ask('恢复固定布局',[risks,risks?'未保存的内容将被放弃，相关操作将结束。':'',question].filter(Boolean).join('\n\n'),
  ()=>{stopScene(w);loadWS(w.wid,true)},'恢复',!!risks)
}
function loadWS(id,force=false){
 const x=S.workspaces.find(x=>x.id===id);if(!x)return
 dismiss();let old=win(),found=S.windows.find(w=>w.wid===id&&!w.child)
 if(found&&!force){
  bring(found)
  resumeWindow(found)
  return render()
 }
 const replace=old&&!old.wid&&!old.tabs.length&&!old.child&&!localTasks(old).some(running)&&!old.mini&&!trayHidden.has(old)
 if(force)S.windows=S.windows.filter(w=>w.wid!==id)
 else if(replace)S.windows=S.windows.filter(w=>w!==old)
 const scene=cleanScene(force?x.fixed:x.live,id,!!x.demo&&!force);x.demo=false
 const main=scene.find(w=>!w.child)||scene[0];main.child=false
 const small=force?!!old?.floating:!replace&&S.windows.length>0
 resumeWindow(main)
 newWindow(main,small);scene.filter(w=>w!==main).forEach(w=>newWindow(w))
 x.last=now();S.workspaces=[x,...S.workspaces.filter(y=>y!==x)];render()
 if(small)toast('已在新窗口打开 · '+x.name)
}
function saveWS(){
 const x=ws();if(!x)return wsDialog('savews')
 save();x.fixed=fixedLayout(x.live);x.last=now();render();toast('已保存固定布局 · '+x.name)
}
function stopScene(w){
 const ids=new Set(siblings(w).flatMap(o=>o.tabs.map(t=>t.id)))
 stopMcpTasks(r=>r.wid===rootId(w)||ids.has(r.target))
 localTasks(w).filter(running).forEach(t=>t.state='已停止')}
function closeWindow(w,home=false){
 if(!home&&S.closeToTray!==false)return hideToTray(w)
 const children=siblings(w),all=!w.child||home
 if(!home&&all&&children.length===S.windows.length)return requestQuit()
 const close=()=>{
 if(all)children.forEach(discardEdits)
 save()
 if(all){stopScene(w);S.windows=S.windows.filter(o=>!children.includes(o))}
 else{const main=children.find(o=>!o.child);w.tabs.slice().forEach(t=>moveTab(w,main,t.id,true));S.windows=S.windows.filter(o=>o!==w);bring(main)}
 if(home)newWindow(blankWin(),S.windows.length>0)
 render()
 }
 if(!all)return close()
 const risks=closeSummary(children.flatMap(o=>o.tabs),localTasks(w))
 if(w.wid||w.tabs.length||risks)ask(home?'关闭工作空间':'关闭窗口',
 [risks,risks?'关闭将放弃未保存内容并结束相关操作。':'',w.wid?'保留最近布局，重新打开时不会自动连接或恢复事务。':'临时窗口关闭后不保留布局。'].filter(Boolean).join('\n\n'),close,'关闭',!!risks)
 else close()
}
function windowLabel(w){
 return (ws(w)?.name||w.sampleLabel||'临时窗口')+(w.child?' · 附属窗口':'')
}
function windowsMenu(el){
 pop(el,['当前窗口列表',...S.windows.map(w=>['window:'+w.id,windowLabel(w),w.child?'panels-top-left':'app-window',trayHidden.has(w)?'已隐藏':w.mini?'已最小化':w===win()?'当前':w.tabs.length+' 个标签']),'-',['newwin','新建临时窗口','plus'],['wslist','打开工作空间','folder-open'],['tool:home','返回主页','layers']])
}
function moveTab(from,to,id,silent=false){
 if(!from||!to||rootId(from)!==rootId(to))return
 const t=tid(id,from);if(!t||from===to)return
 removeTab(from,id)
 to.tabs.push(t);activate(id,to,true)
 if(!silent){bring(to);render()}
}
function detach(w,id){
 const n=blankWin(w.wid,w.tool);n.child=true;n.owner=rootId(w);n.side[n.tool]=false
 newWindow(n);moveTab(w,n,id)
}
function exportWS(id){
 save();const x=S.workspaces.find(x=>x.id===id);if(!x)return
 const windows=layoutSnapshot(x.live).sort((a,b)=>Number(!!a.child)-Number(!!b.child)).map(w=>({
  tool:w.tool,active:w.active||w.lastActive,child:w.child,splits:w.splits,
  roots:w.roots?.map(r=>({path:r.path,remote:!!r.rid,ref:r.rid,profile:profile(r.rid)?.name})),
  tabs:w.tabs.map(t=>({id:t.id,kind:t.kind,tool:t.tool,title:t.title,profile:profile(t.rid||t.remote)?.name,ref:t.rid||t.remote,source:t.srcRid,file:t.file,page:t.page?.split('?')[0],table:t.table,pinned:t.pinned,stashed:t.stashed,remote:!!t.remote}))
 }))
 download('workspace-'+id+'.json',JSON.stringify({format:workspaceFormat,name:x.name,color:x.color,ico:x.ico,windows},null,2),'application/json')
 toast('布局已导出，不包含文档正文、登录状态及授权')
}
function refreshStoredDocument(t){
 const rid=t.remote||'',path=t.file
 if(rid&&(!S.installed.ssh||!profile(rid)||t.endpoint!==xfIdentity(rid))){t.unavailable='无法确认原始服务器，请检查 SSH 连接。';return}
 if(!hasKey(drive(rid),path)){t.unavailable='原路径已不存在，请从文件树重新选择。';return}
 if(fileBytes(rid,path)>docLimit(rid)){t.unavailable=rid?'文件超过远程编辑上限 4 MiB。':'文件超过本地编辑上限 32 MiB，请用其他程序打开。';return}
 if(rid&&!editableTransferName(path)){t.unavailable='仅可编辑常见文本或源代码文件。';return}
 delete t.unavailable
 t.original=t.body=drive(rid)[path];t.revision=driveVersion(rid,path)
}
function layoutProfile(ref,name,tool='ssh'){
 const found=S.profiles.filter(p=>p.tool===tool&&(ref?p.id===ref:p.name===name))
 return found.length===1?found[0].id:'unknown'
}
function importWS(data){
 if(![workspaceFormat,'Rainvora-UI-1','Rainbow-UI-1','AIO-UI-1'].includes(data.format)||!data.windows?.length)throw Error()
 const x=layout(String(data.name||'导入工作空间').slice(0,80)+' · 导入',colors.includes(data.color)?data.color:colors[0],wsIcons.includes(data.ico)?data.ico:wsIcons[0],[],[],false,now())
 x.live=data.windows.slice(0,8).map((y,i)=>{
  const w=blankWin(x.id,tools.includes(y.tool)?y.tool:'home'),ids=new Map()
  w.child=!!i
  if(!i&&Array.isArray(y.roots))w.roots=y.roots.filter(r=>typeof r.path==='string'&&(!r.path||validSamplePath(r.path))).map(r=>({path:r.path,rid:r.remote?layoutProfile(r.ref,r.profile):''}))
  for(const v of y.tabs){
   if(ids.has(v.id)||!({ssh:['term','local','sftp','ports'],edit:['doc'],db:['sql','table','design'],web:['web']})[v.tool]?.includes?.(v.kind))continue
   const f=String(v.file||'未命名'),t=tab(v.tool,v.kind,String(v.title||'标签页'),{pinned:!!v.pinned,stashed:!!v.stashed})
   if(['term','sftp','sql','table','design'].includes(v.kind))t.rid=layoutProfile(v.ref,v.profile,v.tool)
   if(t.kind==='sftp'&&v.source)t.srcRid=layoutProfile(v.source)
   if(t.tool==='edit'){
    if(!validSamplePath(f))continue
    t.remote=v.remote?layoutProfile(v.ref,v.profile):''
    if(t.remote)t.endpoint=xfIdentity(t.remote)
    t.file=f;t.body=t.original=''
   }
   if(t.tool==='web'){t.page=String(v.page||'portal.example');t.history=[t.page];t.index=0}
   if(t.tool==='db'){t.table=hasKey(S.schema,v.table)?v.table:'orders';t.sql=sqlSample;if(t.kind==='design')resetDesign(t)}
   ids.set(v.id,t.id);w.tabs.push(t)
  }
  for(const raw of y.splits||[]){
   if(!Array.isArray(raw.cells)||!raw.cells.every(c=>hasKey(slots,c.pos)))continue
   const g=makeSplit(w,raw.cells.map(c=>ids.get(c.id)),raw.cells.map(c=>c.pos))
   if(!g)continue
   if(splitTints.includes(raw.color))g.color=raw.color
   g.name=String(raw.name||'').slice(0,48);g.fold=!!raw.fold
   if(g.cells.some(c=>c.id===ids.get(raw.last)))g.last=ids.get(raw.last)
  }
  if(!y.splits&&y.panes?.length>=2){
   const p=y.panes.slice(0,4).map(k=>ids.get(k))
   makeSplit(w,p,p.length===4?quarters:p.length===3?['left','tr','br']:y.horizontal?['top','bottom']:['left','right'])
  }
  setFocus(w,ids.get(y.active)||w.tabs[0]?.id)
  if(w.active&&w.tool==='home'&&data.format!==workspaceFormat)w.tool=tid(w.active,w).tool
  if(w.active)rememberSide(w,active(w))
  return w
 })
 x.fixed=cp(x.live);S.workspaces.unshift(x);loadWS(x.id)
}
