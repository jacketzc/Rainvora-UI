// Shell owns chrome and placement. Tools own the contents of each pane.
const rails={home:[['list','layout-grid','工作空间'],['center','blocks','工具中心']],ssh:[['connect','server','连接'],['sftp','arrow-down-up','文件传输'],['ports','network','端口映射'],['local','square-terminal','本地 Shell']],edit:[['files','files','文件'],['find','search','查找替换'],['diff','git-compare-arrows','文件比较']],web:[['book','bookmark','书签'],['history','history','历史记录'],['down','download','下载']],db:[['objects','database','对象'],['sql','square-plus','新建查询'],['queries','scroll-text','已保存的查询'],['history','history','查询历史']]}
const section=w=>w.tool==='ssh'&&!S.installed.ssh?'local':w.sections[w.tool]||rails[w.tool][0][0]
const showSide=w=>w.side[w.tool]??(innerWidth>540&&w.tool!=='web'&&!(w.floating&&w.width<690))
function railView(w){
 let tool=w.tool
 return `<div class="rail"><button class="logo" data-a="launcher" aria-expanded="false" aria-label="${toolname(tool)} · 切换工具" title="${toolname(tool)} · 切换工具">${trIcon(tool,31)}</button>
 ${rails[tool].filter(([k])=>tool!=='ssh'||S.installed.ssh||k==='local').map(([k,i,l])=>ib('rail:'+k,i,l,section(w)===k&&(tool==='home'||showSide(w))?'sel':'',18)).join('')}
 ${spacer}${ib('settings:'+ (tool==='home'?'general':tool),'settings',tool==='home'?'全局设置':toolname(tool)+'设置','',18)}</div>`
}
function launcher(anchor){
 anchor.setAttribute('aria-expanded','true')
 let w=win();const link=(t)=>`<button class="menuitem ${w.tool===t?'sel':''}" data-a="tool:${t}">${tsig(t)}<span><b>${toolname(t)}</b>${t==='home'?'<small>'+esc(ws()?.name||'工作空间主页')+'</small>':''}</span>${spacer}${w.tool===t?ic('check',15):''}</button>`
 pop(anchor,link('home')+'<hr>'+tools.filter(toolAvailable).map(link).join('')+menuHTML(['-',['savews','保存工作空间','save'],['wslist','打开工作空间','folder-open'],'-',['center','工具中心','blocks'],['settings:general','全局设置','settings']]),'popover launch')
}
function workspaceMenu(w){
 return [ws(w)?.name||'临时窗口',['savews','保存工作空间','save','Ctrl ⇧ S'],['saveas','另存为工作空间','copy'],w.wid&&['restore','恢复已保存布局','rotate-ccw'],'-',['newws','新建工作空间','folder-plus'],['wslist','打开工作空间','folder-open'],['importws','导入工作空间','upload'],w.wid&&['exportws:'+w.wid,'导出工作空间','download'],w.wid&&['settings:workspace','工作空间设置','settings'],'-', ['windows','切换窗口','panels-top-left'],w.wid&&['closews','关闭工作空间','x']]
}
function createEntries(w){
 return [['local','本地 Shell','square-terminal'],...(S.installed.ssh?[['profile:ssh','新建 SSH 连接','server'],['sftp','文件传输','arrow-down-up'],['ports','端口映射','network']]:[]),S.installed.web&&['new:web','新建网页','globe'],S.installed.edit&&['new:edit','新建文本文件','file-plus'],S.installed.edit&&['openfile','打开文件','folder-open'],S.installed.db&&['new:db','新建 SQL 查询','database'],S.installed.db&&['profile:db','新建数据库连接','unplug'],'-',['center','工具中心','blocks']]
}
function mainMenu(k,el){
 const w=win(),t=active(w)
 const lists={
 file:[...createEntries(w),'-',['newwin','新建窗口','app-window'],t&&['close:'+t.id,'关闭标签页','x'],['closewindow','关闭窗口','x'],['quit','退出 Rainvora','log-out']],
 edit:[['copyselection','复制选中内容','copy'],S.installed.edit&&['openfile','打开文件','folder-open'],t?.kind==='doc'&&['find','查找与替换','search','Ctrl F'],t?.kind==='doc'&&['docsave','保存文件','save','Ctrl S'],['settings:'+(t?.tool||w.tool),'当前工具设置','settings']],
 view:[['stash','暂存箱','inbox','Ctrl Alt R'],['side',showSide(w)?'隐藏侧边栏':'显示侧边栏','panel-left','Ctrl B'],['theme','切换深浅主题','sun-moon'],['appearance','外观主题','contrast'],['scale:up','放大','zoom-in'],['scale:down','缩小','zoom-out'],['scale:reset','实际大小','scan'],splitOf(w)&&['unsplit','结束分屏','square'],['tabs','所有标签','panels-top-left'],['windows','窗口列表','app-window']],
 tools:[...tools.filter(toolAvailable).map(t=>['tool:'+t,toolname(t)]),'-',['guide','接入 Agent','plug'],['settings:mcp','Agent 与 MCP','sliders-horizontal'],['tasks','后台任务','list-checks'],['center','工具中心','blocks'],['backup','配置备份与恢复','archive'],['settings:general','全局设置','settings']],
 help:[['review','U4 R2 · 更新、托盘与语言','clipboard-check','F1'],['shortcuts','快捷键与操作说明','keyboard'],['first','首次安装体验','package-open'],['checkall','检查更新','refresh-cw'],['recovery','启动恢复演示','history'],['about','关于 '+appName,'info']],
 workspace:workspaceMenu(w),
 ssh:!S.installed.ssh?[['local','本地 Shell','terminal'],['shells','选择本地 Shell','square-terminal'],['center','管理 SSH 组件','blocks']]:[['local','本地 Shell','terminal'],['profile:ssh','新建连接','plus'],['sftp','文件传输','arrow-down-up'],['ports','端口映射','network'],['shells','选择本地 Shell','square-terminal'],'-',['sshgroups','连接分组','folders'],['identities','身份与证书','key-round'],['profiles','连接导入与导出','folder-sync']],
 web:[['new:web','新建网页','globe'],['incognito','新建无痕网页','hat-glasses'],['rail:book','书签','bookmark'],['rail:history','历史记录','history'],['webdev','开发者工具','code']],
 edittool:[['new:edit','新建文档','file-plus'],['openfile','打开文件','folder-open'],['openfolder','打开文件夹','folder'],['find','查找和替换','search'],['compare','文件比较','git-compare-arrows']],
 db:[['profile:db','新建连接','database'],['new:db','新建 SQL 查询','square-plus'],['design','设计表','table-properties'],['dbimport','导入数据','upload'],['dbexport','导出数据','download']]
 }
 pop(el,lists[k]||lists.tools)
}
function titlebar(w){
 const x=ws(w),tool=w.tool
 const homeTitle=!x&&!w.sampleLabel&&tool==='home'&&!w.child
 return `<header class="titlebar"><nav>${[['file',isEnglish()?'File':'文件'],...(tool==='home'?[['workspace','工作空间']]:[['edit','编辑']]),['view','视图'],...(tool==='home'?[]:[[tool==='edit'?'edittool':tool,toolname(tool)]]),['tools','工具'],['help','帮助']].map(([k,l])=>btn('menu:'+k,l)).join('')}</nav>
 <button class="ws-title" data-a="wsmenu" title="工作空间操作">${x?wsMark(x,16):homeTitle?'':trIcon(tool)}<span ${x?'data-user':''} class="truncate${homeTitle?' rv-wordmark':''}">${esc(x?.name||w.sampleLabel||toolname(tool))}${w.child?' · 附属窗口':''}</span>${ic('chevron-down',13)}</button>
 <div class="bar actions">${btn('review','联合评审','clipboard-check','review','U4 R2 更新、托盘与语言 · F1') }${ib('scenes','layout-grid','全部页面入口','',15)}${ib('theme',document.documentElement.dataset.theme==='dark'||document.documentElement.dataset.theme==='darker'?'sun':'moon','切换明暗主题','',15)}${sep}${ib('mini','minus','最小化','',15)}${ib('maxwin',w.floating?'square':'copy',w.floating?'最大化':'还原窗口','',13)}${ib('closewindow','x','关闭窗口','x',16)}</div></header>`
}
function treeRow(a,i,l,on=false,extra='',cl='',attr=''){
 return `<button type="button" data-a="${a}" class="${on?'sel':''} ${cl}" ${attr} title="${esc(l)}">${typeof i==='string'&&i.startsWith('<')?i:ic(i,16)}<span class="truncate">${esc(l)}</span>${extra}</button>`
}
function sideHead(title,acts=''){return `<div class="sidehead"><b>${title}</b>${acts}</div>`}
function filterInput(label){return `<div class="search">${ic('search',15)}<input data-input="filter" aria-label="${label}" placeholder="${label}" spellcheck="false"></div>`}
function sideView(w){
 if(!showSide(w))return ''
 if(!toolAvailable(w.tool))return ''
 const part={home:homeSide,ssh:sshSide,web:webSide,edit:editSide,db:dbSide}[w.tool](w)
 return `<aside class="side" data-side="${w.tool}" style="--sw:${w.widths[w.tool]|| (w.tool==='home'?219:236)}px">${part}<div class="resize" data-resize="side" title="拖动调整宽度"></div></aside>`
}
function tabbar(w){
 const current=splitOf(w),held=w.tabs.filter(t=>t.stashed).length
 function one(t,g,last){
  const state=tabState(t)
  return `<div role="button" tabindex="0" class="tab ${t.preview?'preview':''} ${t.id===w.active?'current':current&&g===current?'companion':''} ${t.pinned?'pinned':''} ${g?'grouped':''} ${last?'last':''}" draggable="true" data-a="tab:${t.id}" data-tab="${t.id}" style="--grp:${g?.color||'transparent'}" title="${esc(t.title+(t.remote?' · '+(profile(t.remote)?.name||'未关联'):'')+(state?' · '+state:''))} · 中键关闭 · 右键管理标签">
  ${tabIcon(t)}${t.pinned?ic('pin',12):`<span class="grow truncate" ${['term','doc','sql','table','web'].includes(t.kind)?'data-user':''}>${esc(t.title)}</span>`}${t.control?ic('bot',14):t.mute?ic('volume-x',13):t.sleep?ic('moon',13):''}${t.dirty||t.txn?'<span class="dot amber"></span>':''}${!t.pinned?ib('close:'+t.id,'x','关闭 '+t.title,'closebtn',13):''}</div>`
 }
 const seen=new Set(),list=visibleTabs(w)
 const items=list.map(t=>{
  const g=splitOf(w,t.id)
  if(!g)return one(t)
  if(seen.has(g))return ''
  seen.add(g)
  const members=list.filter(other=>splitOf(w,other.id)===g)
  const label=(g.name||'分屏')+' · '+g.cells.map(c=>tid(c.id,w).title).join(' / ')
  const head=`<button class="tabgroup ${g.fold?'folded':''}" data-a="foldgroup:${g.id}" data-group="${g.id}" style="--grp:${g.color}" aria-expanded="${!g.fold}" title="${esc(label)} · ${g.fold?'展开':'折叠'}，右键管理" aria-label="${esc(label)}"><span class="swatchBlock"></span>${g.name?'<span class="truncate">'+esc(g.name)+'</span>':''}</button>`
  return head+(g.fold?`<button class="bundle ${g===current?'current':''}" data-a="gotoGroup:${g.id}" data-group="${g.id}" style="--grp:${g.color}" title="回到分屏 · ${esc(label)}">${ic(g.cells.length>2?'layout-grid':'columns-2',14)}<span class="truncate">${esc(tid(g.last,w).title)}</span></button>`:members.map((tab,i)=>one(tab,g,i===members.length-1)).join(''))
 }).join('')
 return `<div class="tabstrip">${ib('tool:'+w.tool,'house',toolname(w.tool)+'主页','homekey '+(!w.active?'sel':''),15)}
 <div class="tabs">${items}</div>
 ${ib('tabs','chevron-down','所有标签') }${sep}
 <button class="stashKey ${active(w)?.stashed?'sel':''}" data-a="stash" aria-label="暂存箱" title="暂存箱 · Ctrl + Alt + R">${ic('inbox',16)}<span>暂存箱</span>${held?'<b>'+held+'</b>':''}</button>
 ${ib('tabmore','ellipsis','标签与分屏') }${ib('new:'+(w.tool==='home'?active(w)?.tool:w.tool),'plus','新建标签页') }${ib('plus','chevron-down','选择新建类型','compact',13)}</div>`
}
function paneContent(t,w){
 if(!tabAvailable(t)){
  const k=t.remote||profile(t.rid)?.via?'ssh':t.tool,label=k==='ssh'?'SSH 客户端':toolname(k)
  return empty('package-open',label+(S.disabled[k]?'已禁用':'未安装'),'此标签位置会保留。请在工具中心管理组件。',btn('center','工具中心','blocks','primary')+btn('close:'+t.id,'关闭标签','','edge'))
 }
 if(t.guideLost)return empty('unplug','临时转发已失效','SSH 连接已断开。已保存的端口映射规则仍然保留。',btn('guide','重新接入','plug','primary'))
 if(t.kind==='doc'&&!t.dirty&&t.unavailable)return empty('file-warning','无法打开此文件',t.unavailable,btn('retryDoc','重新检查','refresh-cw','primary')+btn('close:'+t.id,'关闭标签','','edge'))
 if(t.rid&&!profile(t.rid))return empty('unplug','连接尚未关联','选择已保存的本机连接后即可继续。',btn('remap:'+t.id,'关联连接','link','primary'))
 if(t.restored&&(t.tool==='db'||t.kind==='sftp'))return empty('unplug','等待连接','布局已恢复，不会自动连接或执行操作。',btn('reconnect','连接示例','refresh-cw','primary'))
 return ({ssh:sshContent,web:webContent,db:dbContent,edit:editContent}[t.tool])(t,w)
}
function bodyView(w){
 if(w.tool==='home'&&!w.active)return w.home==='center'?centerPage(w):homePage(w)
 const g=splitOf(w)
 const panes=(w.maxPane?[w.maxPane]:paneIDs(w)).map(id=>tid(id,w)).filter(Boolean)
 return tabbar(w)+(panes.length?`<div class="panes n${panes.length}">
 ${panes.map(t=>`<section class="pane ${t.id===w.active&&g?'focus':''}" data-pane="${t.id}" style="${panes.length>1?gridAt(g.cells.find(c=>c.id===t.id).pos):''}">
 ${g||t.stashed?`<div class="phead" title="${g?'双击标题切换最大化':''}">${tabIcon(t,14)}<span class="grow truncate">${esc(t.title)}</span>${t.stashed?btn('park:'+t.id,'移回标签栏','archive-restore','tight link'):''}${g?ib('maxpane:'+t.id,w.maxPane?'minimize':'maximize',w.maxPane?'恢复分屏':'最大化分屏','',14)+ib('unpane:'+t.id,'x','移出分屏并保留标签','',14):''}</div>`:''}
 ${t.control?`<div class="toptools blue">${ic('bot')}<span class="grow">Agent 正在操作 · ${esc(t.control)}</span>${btn('takefront:'+t.id,'接管','','edge')}</div>`:''}
 ${agentTabStrip(t)}${paneContent(t,w)}</section>`).join('')}</div>`:`<div class="plain col">${toolHome(w)}</div>`)
}
function statusbar(w){
 const t=active(w),tasks=localTasks(w).filter(running).length
 const status=t?(t.rid&&profile(t.rid)?.name!==t.title?(profile(t.rid)?.name||'连接')+'  /  ':'')+t.title:w.tool==='home'?(w.home==='center'?'工具中心':'工作空间'):toolname(w.tool)+'主页'
 return `<footer class="status"><div class="statleft">${ib('side','panel-left',showSide(w)?'收起侧栏':'展开侧栏','',14)}${t?tabIcon(t,14):trIcon(w.tool,14)}<span>${esc(status)}</span></div>
 ${t?.kind==='doc'?`<button data-a="encoding" class="hide-small">${t.encoding||'UTF-8'}　${t.eol||'LF'}</button><span class="hide-small" data-position>行 1，列 1</span>`:''}
 ${spacer}<span class="hide-small">离线评审 · 模拟数据</span>${splitOf(w)?btn('unsplit','解除分屏','columns-2','hide-small'):''}
 ${updateBadge()}${btn('tasks','任务'+(tasks?' '+tasks:''),tasks?'loader-circle':'list-checks',tasks?'blue':'') }${trayWindows().length?ib('traymenu','chevron-up','系统托盘','',14):''}${btn('windows','窗口 '+S.windows.length,'app-window') }${btn('scale:reset',S.scale+'%','','hide-small','还原缩放')}</footer>`
}
function drawWindow(w,i){
 let pos=w.floating?`left:${w.x}px;top:${w.y}px;width:${w.width}px;height:${w.height}px;`:''
 return `<article class="win ${w.floating?'floating':''} ${w!==win()?'dim':''}" style="${pos}z-index:${i+1}" data-wid="${w.id}">
 ${titlebar(w)}<div class="frame">${railView(w)}${sideView(w)}<main class="main">${bodyView(w)}</main></div>${statusbar(w)}</article>`
}
function render(doSave=true){
 closeMenu();style();const prev={}
 const positions=()=>$$('#desktop .tree,#desktop .tabs,#desktop .scroll,#desktop .editinput,#desktop .launchpage')
 function pos(el){return [el.closest('[data-wid]')?.dataset.wid,el.closest('.side')?.dataset.side,el.closest('[data-pane]')?.dataset.pane,el.className].join('_')}
 positions().forEach(el=>prev[pos(el)]=[el.scrollLeft,el.scrollTop])
 const wins=appExited?[]:S.windows.filter(w=>!w.mini&&!trayHidden.has(w))
 let start=wins.length-1
 while(start>0&&wins[start].floating)start--
 $('#desktop').innerHTML=wins.length?wins.slice(Math.max(start,0)).map(drawWindow).join(''):trayDesktop()
 $('#tray').innerHTML=!wins.length&&!appExited?trayBar():''
 for(const w of wins){
  const side=$('[data-wid="'+w.id+'"] .side')
  const input=side&&$('[data-input=filter]',side),v=w.filters[w.tool]
  if(input&&v){input.value=v;$$('[data-search]',side).forEach(el=>el.hidden=!el.dataset.search.toLowerCase().includes(v.toLowerCase()))}
 }
 positions().forEach(el=>{let a=prev[pos(el)];if(a){el.scrollLeft=a[0];el.scrollTop=a[1]}})
 $$('.tabs .current,.stashKey.sel').forEach(el=>el.scrollIntoView({block:'nearest',inline:'nearest'}))
 $$('.terminal').forEach(el=>el.scrollTop=el.scrollHeight)
 $$('.editinput').forEach(el=>syncCode(el))
 if(doSave)save()
}
function narrow(w){return (w.floating?w.width:innerWidth*100/S.scale)<=540}
function keepPanes(w){
 if(w.active){w.lastActive=w.active;w.lastTool=w.tool}
}
function openTool(k,w=win()){
 if(!toolAvailable(k))return install(k)
 keepPanes(w)
 w.tool=k;w.home='list';if(k==='home')w.sections.home='list'
 if(narrow(w))w.side[k]=false
 w.active='';w.maxPane='';render()
}
function add(t,w=win()){
 if(!tabAvailable(t))return install(t.remote||profile(t.rid)?.via?'ssh':t.tool)
 w.tabs.push(t);activate(t.id,w)
 return t
}
function duplicate(t){
 const dup=cp(t);delete dup.tokenId;if(dup.guideWeb)dup.revoked=true;dup.id=uid();dup.control='';dup.pinned=false;delete dup.stashed;delete dup.pending;delete dup.txn
 delete dup.staged;delete dup.pendingTxn;delete dup.userTxn;delete dup.job;dup.busy=false;if(dup.kind==='term'||dup.kind==='local')dup.log=[]
 return dup
}
function closeSummary(tabs,tasks=[]){
 const lines=[]
 for(const t of tabs){
  const risks=[t.dirty&&'未保存',t.staged?.length&&'表格未保存',t.txn&&(!t.staged?.length||t.userTxn)&&'未提交事务',t.busy&&'执行中',t.control&&'前台任务',!t.disconnected&&!t.restored&&['term','local'].includes(t.kind)&&'终端会话'].filter(Boolean)
  if(risks.length)lines.push((t.stashed?uiText('[暂存]')+' ':'')+t.title+(t.remote?uiText('（远程）'):'')+'  ·  '+risks.map(uiText).join(isEnglish()?', ':'、'))
 }
 for(const task of tasks.filter(running))if(!tabs.some(t=>t.id===task.target&&t.control))lines.push(task.name+'  ·  '+task.state)
 return lines.join('\n')
}
function removeTab(w,id){
 const t=tid(id,w);if(!t)return
 const sibling=detachMember(w,id)
 w.tabs=w.tabs.filter(x=>x!==t)
 if(w.lastActive===id)w.lastActive=''
 if(w.active===id){
  w.maxPane='';w.active=''
  setFocus(w,sibling||visibleTabs(w).pop()?.id||w.tabs[w.tabs.length-1]?.id)
 }
}
function closeTabs(ids,w=win(),ok=false){
 const tabs=w.tabs.filter(t=>ids.includes(t.id))
 const summary=closeSummary(tabs)
 if(!ok&&summary)return ask('关闭前确认',summary+'\n\n未保存的更改会丢失，相关会话和操作将结束。',()=>closeTabs(ids,w,true),'放弃并关闭',true)
 for(const t of tabs){endFront(t);removeTab(w,t.id)}
 render()
}
function tabMenu(id,anchor){
 const w=win(),t=tid(id);if(!t)return pop(anchor,createEntries(w))
 const g=splitOf(w,id)
 pop(anchor,[t.title,t.preview&&['promote:'+id,'保留为正式标签','file-check'],['park:'+id,t.stashed?'移回标签栏':'放入暂存箱',t.stashed?'archive-restore':'inbox','Ctrl Alt S'],
 ...(g?[['maxpane:'+id,w.maxPane===id?'恢复分屏':'临时最大化','maximize'],['unpane:'+id,'移出分屏','panel-top-open'],['parkgroup:'+g.id,'暂存整组','archive'],['rmgroup:'+g.id,'解除分屏','square']]:
 [['split:'+id+':right','左右分屏','columns-2'],['split:'+id+':bottom','上下分屏','rows-2'],['split:'+id+':tl','三格或四格分屏','layout-grid']]),
 '-', ['pin:'+id,t.pinned?'取消固定':'固定标签','pin'],t.kind!=='doc'&&['duplicate:'+id,'复制标签','copy'],['rename:'+id,'重命名标签','pencil'],
 ['detach:'+id,'移到附属窗口','external-link'],siblings().length>1&&['move:'+id,'移到同一工作空间窗口…','panels-top-left'],
 allowed(t)&&['send:'+id,'发送给 Agent…','bot'],'-', ['close:'+id,'关闭标签','x'],['others:'+id,'关闭其他未固定标签','circle-x']])
}
function showTabs(el){
 const w=win()
 pop(el,['当前窗口',...w.tabs.map(t=>['tab:'+t.id,t.title,names[t.kind],t.stashed?'暂存箱':t.id===w.active?'当前':splitOf(w,t.id)?'分屏':toolname(t.tool)]),'-',['stash','暂存箱','inbox']])
}
function toolHome(w){
 const k=w.tool
 let acts={ssh:[['profile:ssh','新建连接','plus'],['local','本地 Shell','terminal'],['sftp','文件传输','folder-sync'],['ports','端口映射','network']],web:[['new:web','新建网页','plus'],['rail:book','书签','bookmark'],['rail:history','历史记录','history']],edit:[['new:edit','新建文件','file-plus'],['openfile','打开文件','folder-open'],['openfolder','打开文件夹','folder'],...(S.installed.ssh?[['addremote','打开远程目录','server']]:[])],db:[['profile:db','新建连接','plus'],['new:db','新建查询','square-plus'],['design','设计表','table-2']]}[k]
 if(k==='ssh'&&!S.installed.ssh)return empty('square-terminal','本地 Shell','SSH 组件未启用。本地终端可正常使用。',btn('local','打开本地 Shell','terminal','primary')+btn('center','工具中心','blocks','edge'))
 let rows=k==='web'?S.web.book.map((u,i)=>['book:'+i,pageName(u),u]):k==='edit'?Object.keys(S.files).map((f,i)=>['file:'+i,f,xfSize(fileBytes('',f))]):S.profiles.filter(x=>x.tool===k).map(x=>['connect:'+x.id,x.name,x.engine||x.host])
 return `<div class="toolhome"><div class="row gap">${tsig(k,true)}<div><h1>${toolname(k)}</h1><small>${purposes[k]}</small></div></div><div class="quick">${acts.map(r=>btn(...r)).join('')}</div>
 <div class="section" style="margin-left:0">${k==='web'?'常用书签':k==='edit'?'项目文件':'已保存连接'}</div>
 ${rows.slice(0,8).map(([a,l,d])=>`<button class="recent" data-a="${a}">${k==='edit'?fileMark(l,16):trIcon(k)}<span class="truncate">${esc(l)}</span><small>${esc(d)}</small></button>`).join('')}</div>`
}
