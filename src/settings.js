// Component state is global. Local shells and the built-in tools have no installer.
function goCenter(){dismiss();const w=win();keepPanes(w);w.home='center';w.sections.home='center';w.tool='home';w.active='';w.maxPane='';if(narrow(w))w.side.home=false;render()}
const componentNames={ssh:'SSH 客户端',db:'数据库'}
const bundled=k=>S.installed[k]||S.disabled[k]
function usage(k){
 const uses=t=>k==='ssh'
  ?(t.tool==='ssh'&&t.kind!=='local')||t.remote||t.guideMaps?.length||profile(t.rid)?.via
  :t.tool===k
 const usesTask=r=>k==='ssh'
  ?(r.tool==='ssh'&&(r.kind!=='agent'||r.rid))||r.via
  :r.tool===k
 return S.windows.reduce((n,w)=>n+w.tabs.filter(uses).length,0)+S.tasks.filter(r=>running(r)&&usesTask(r)).length
}
let awaitingLaunch=false
function firstInstall(){
 const choice=(v,desc)=>`<label class="pack-option"><input type="radio" name="bundle" value="${v}" ${v==='Standard'?'checked':''}><span class="col"><b>${v}</b><small>${desc}</small></span></label>`
 modal('首次安装',`<div class="stack">
 <p>选择 GitHub 发布的安装包</p>
 <div class="two">${choice('Standard','日常工具，可另加数据库')}${choice('Full','附带数据库组件，可离线安装')}</div>
 <small>两种安装包都内置本地 Shell 和文件管理，浏览器均为轻量版。</small>
 <label class="row pack-ssh">${moduleMark('ssh',20)}<span class="col grow"><b>同时安装 SSH 客户端</b><small>用于远程终端、文件传输与端口映射。以后也可添加。</small></span><input type="checkbox" name="ssh" checked></label>
 <small>仅模拟首次安装，保留现有工作区与设置。</small>
 </div>`,foot('模拟安装'),490,'first')
}
function centerPage(){
 const row=(icon,title,desc,action,status='')=>`<div class="item component-row">${icon}<div class="col grow"><b>${title}</b><small>${desc}</small></div><small class="component-state">${status}</small><div class="bar">${action}</div></div>`
 const built=(k,title,desc,action)=>row(k==='local'?tabIcon({kind:'local',tool:'ssh'},25):trIcon(k,26),title,desc,btn(action,'打开','','edge')+ib('settings:'+(k==='local'?'ssh':k),'settings',title+'设置'))
 const extra=k=>{
  const on=S.installed[k],off=S.disabled[k],name=componentNames[k]
  const state=on?(usage(k)?'使用中':'已启用'):off?'已禁用':'未安装'
  const main=on?btn('tool:'+k,'打开','','edge'):btn('install:'+k,off?'启用':'添加','','edge')
  const more=bundled(k)?ib('installmenu:'+k,'ellipsis','管理'+name):'<span class="component-spacer"></span>'
  return row(trIcon(k,26),name,k==='ssh'?'远程终端、SFTP 与端口映射':'对象管理、SQL 查询与数据编辑',main+more,state)
 }
 return `<div class="launchpage"><div class="content component-page"><div class="pageheading"><h1>工具中心</h1>${btn('first','体验首次安装','package-open','edge')}</div>
 <div class="sectionhead">内置工具</div>
 ${built('local','本地 Shell','直接在本机打开终端','local')}
 ${built('edit','文件管理','浏览文件、编辑文本与比较差异','tool:edit')}
 ${built('web','轻量浏览器','浏览网页、管理书签与下载','tool:web')}
 <div class="sectionhead">可选组件</div>${extra('ssh')}${extra('db')}
 <div class="sectionhead">版本与更新</div>
 ${row(trIcon('home',26),appName+' '+S.bundle+'　<small>v'+esc(S.versions.app)+'</small>','已安装组件随主程序统一更新。',btn('checkall','检查更新','refresh-cw','edge'))}
 </div></div>`
}
function installMenu(k,el){
 if(!componentNames[k]||!bundled(k))return
 const on=S.installed[k]
 pop(el,[componentNames[k],on&&['settings:'+k,'工具设置','settings'],on?['disable:'+k,'禁用','pause']:['install:'+k,'启用','play'],'-',['uninstall:'+k,'移除组件','trash-2',null,'red']])
}
function componentBusy(k){
 modal(componentNames[k]+'正在使用','请先关闭使用此组件的标签页并停止相关任务。暂存箱内的标签页也会占用组件。',btn('dismiss','取消','','edge')+btn('windows','查看窗口','','primary'))
}
function applyComponent(k,on,off=false){
 S.installed[k]=on;S.disabled[k]=off
 if(on||off)S.versions[k]=S.versions.app
 else delete S.versions[k]
 if(k==='db'&&!on){
  if(S.defaultTool==='db')S.defaultTool='ssh'
  for(const w of S.windows)if(w.tool==='db'){w.tool='home';w.home='list';w.sections.home='list'}
 }
}
function install(k){
 if(!componentNames[k]||S.installed[k])return
 const label=S.disabled[k]?'启用':'添加'
 ask(label+componentNames[k],`组件将随 Rainvora v${S.versions.app} 统一更新，并在所有工作区可用。`,()=>{
  applyComponent(k,true);render();toast('已'+label+componentNames[k])
 },label)
}
function removeComponent(k,disable){
 if(!componentNames[k]||!bundled(k))return
 if(S.installed[k]&&usage(k))return componentBusy(k)
 const label=disable?'禁用':'移除'
 const effect=k==='ssh'?'本地 Shell 仍可使用。远程连接、传输与 SSH 隧道将不可用。':'已保存的连接与工作区布局将保留。'
 ask(label+componentNames[k],effect+(disable?'组件会继续随主程序更新。':'以后可在工具中心重新添加。'),()=>{
  if(S.installed[k]&&usage(k))return componentBusy(k)
  applyComponent(k,false,disable);render();toast('已'+label+componentNames[k])
 },label,!disable)
}
function componentAction(a,b,c,el){
 switch(a){
 case 'first':firstInstall();break
 case 'install':install(b);break
 case 'installmenu':installMenu(b,el);break
 case 'uninstall':case 'disable':removeComponent(b,a==='disable');break
 default:return false
 }
 return true
}
function componentSubmit(kind,f){
 if(kind==='installed'){
  dismiss()
  if(f.launch)startGuide(true)
  else{awaitingLaunch=true;appExited=true;render(false)}
  return true
 }
 if(kind!=='first')return false
 const plan={ssh:!!f.ssh,db:f.bundle==='Full'}
 for(const k of Object.keys(plan))if(!plan[k]&&S.installed[k]&&usage(k)){componentBusy(k);return true}
 S.bundle=plan.db?'Full':'Standard'
 for(const k of Object.keys(plan))applyComponent(k,plan[k])
 S.guideSeen=false;dismiss();render()
 modal('安装完成',`<div class="stack">
 <div class="row gap">${trIcon('home',36)}<div class="col"><b>Rainvora ${esc(S.bundle)}</b><small>Windows x64 · v${esc(S.versions.app)}</small></div></div>
 <label class="row gap"><input name="launch" type="checkbox" checked>启动 Rainvora</label>
 <small>也可以稍后从开始菜单打开。</small></div>`,spacer+'<button type="submit" class="primary">完成</button>',396,'installed')
 return true
}
function settings(k='general'){
 if(k==='home')k='general'
 if(k==='workspace'&&!ws())return toast('请先创建或打开工作空间')
 if(!['general','workspace','mcp'].includes(k)&&!toolAvailable(k))k='general'
 let cfg=S.settings[k],x=ws(),nav=[['general','常规','settings-2'],['mcp','Agent 与 MCP','bot'],...(x?[['workspace','工作空间',wsMark(x,16)]]:[]),...tools.filter(toolAvailable).map(t=>[t,toolname(t),moduleMark(t)])]
 const chooseSet=(l,d,n,data)=>line(l,d,choose('set:'+k+':'+n,data,cfg[n],l))
 const check=(l,d,n)=>line(l,d,toggle('set:'+k+':'+n,cfg[n],l))
 let body=''
 if(k==='general'){
 body=`<h2>常规</h2>${line('外观','应用于所有窗口',segment('appear',[['bright','明亮'],['light','亮'],['dark','暗'],['darker','更暗']],S.theme))}
 ${line('界面语言','应用于所有窗口',choose('language',[['system','跟随系统'],['zh-CN','简体中文'],['en','English']],S.language||'system','界面语言'))}
 ${line('界面密度','调整字号与列表行高',segment('density',[['normal','标准'],['dense','紧凑']],S.density))}
 ${line('缩放比例','影响全部工具',choose('scale',[85,90,100,110,125,150].map(n=>[n,n+'%']),S.scale,'缩放比例'))}
 ${line('启动时','下次重新载入时生效',choose('boot',[['home',appName+' 主页'],['restore','恢复上次窗口'],['tool','默认工具']],S.boot,'启动时'))}
 ${S.boot==='tool'?line('默认工具','',choose('defaultTool',tools.filter(toolAvailable).map(t=>[t,toolname(t)]),S.defaultTool,'默认工具')):''}
 ${line('关闭窗口时隐藏到系统托盘','保留会话和任务，可从托盘退出',toggle('closeToTray',S.closeToTray!==false,'关闭窗口时隐藏到系统托盘'))}
 ${updateSettings()}
 ${line('管理工具','内置工具、可选组件和主程序更新',btn('center','工具中心','blocks','edge'))}
 ${line('配置备份与恢复','导出配置或从备份还原',btn('backup','管理备份','folder-archive','edge'))}

 ${line('演示数据','恢复示例内容，评审笔记保留',btn('reset','恢复初始状态','rotate-ccw','edge'))}`
 }
 else if(k==='mcp')body=mcpSettingsBody()
 else if(k==='workspace')body=line(x.name,'工作空间名称、图标与颜色',btn('editws:'+x.id,'编辑','pencil','edge'))+line('固定布局','最近状态会单独记录',btn('savews','保存当前布局','save','edge'))+line('分屏与暂存','仅改变标签的显示位置',btn('shortcuts','操作说明','keyboard','edge'))
 else{
 body=`<h2>${toolname(k)}</h2>`+chooseSet(k==='web'?'页面缩放':'字号','', 'font',k==='web'?[80,90,100,110,125,150].map(n=>[n,n+'%']):[12,13,14,15,16,18,20])
 if(k==='ssh')body+=chooseSet('光标样式','终端输入区域','cursor',['块状','竖线','下划线'])+(S.installed.ssh?line('连接管理','保存的连接全局共享',btn('profiles','导入与导出','folder-sync','edge')):line('SSH 客户端',S.disabled.ssh?'已禁用':'未安装',btn('install:ssh',S.disabled.ssh?'启用':'添加','package-plus','edge')))
 if(k==='ssh'&&S.installed.ssh)body+=chooseSet('双击文件','仅限文件传输页。双击目录始终进入目录。','doubleClick',[['edit','编辑'],['transfer','传输']])
 if(k==='edit')body+=check('自动换行','长行换行显示','wrap')+check('显示行号','代码区左侧','nums')+check('自动保存','仅写入本地示例项目，不自动上传远程文件','autosave')
 if(k==='web')body+=line('示例站点登录',S.web.login?'Alex · 全局共享':'未登录',btn('loginsetting',S.web.login?'退出登录':'模拟登录','','edge'))+line('历史记录',S.web.visits.length+' 条',btn('clearhistory','清空历史','','edge'))
 if(k==='db')body+=chooseSet('每页记录数','影响表格与查询结果','rows',[8,12,20,50])+check('只读模式','限制本地模拟数据编辑','readonly')
 }
 modal('设置',`<div class="setlayout"><div class="setnav tree">${nav.map(([n,l,i])=>treeRow('settings:'+n,i,l,k===n)).join('')}</div><div class="setbody scroll">${body}</div></div>`,btn('dismiss','完成','','primary'),750,'set:'+k,false)
}
