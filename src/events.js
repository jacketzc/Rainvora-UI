const activePane=()=>$('.win:last-child [data-pane="'+(win()?.active||'-')+'"]')
function pickFile(type,folder=false){
 let f=$('#filepick');f.value='';f.dataset.use=type;f.multiple=folder
 f.toggleAttribute('webkitdirectory',folder);f.accept=type==='doc'?'.txt,.md,.js,.go,.json,.log,.csv,.sql,.xml,.html,.py,.toml,.yaml,.yml,.css':type==='db'?'.csv,.sql':type==='backup'?'.rainvora':'.json';f.click()
}
$('#filepick').onchange=async e=>{
 let use=e.target.dataset.use
 if(use==='doc')return openBrowserSelection(e.target)
 try{
 for(const file of [...e.target.files].slice(0,35)){
 if(file.size>1e6||['__proto__','prototype','constructor'].includes(file.name))throw Error()
 if(use==='db')return sqlImportFile(file)
 let body=await file.text()
 if(use==='backup')return readBackup(JSON.parse(body))
 if(use==='ws')importWS(JSON.parse(body))
 else if(use==='profiles')return readProfiles(JSON.parse(body))
 }
 render()
 }catch{toast('未能读取该示例。请选择格式匹配、单文件不超过 1 MB 的内容。')}
}
function fallback(k,target){modal('尚未安装'+toolname(k),hint('可模拟交给'+target+'，也可先添加内置工具。'),btn('fallback','交给'+target,'external-link','edge')+btn('install:'+k,'添加工具','plus','primary'))}
function newTab(k){
 if(k==='ssh')return S.installed.ssh?profileDialog(k):add(localTab())
 if(k==='web')return add(webTab())
 if(k==='edit')return add({...docTab('未命名.txt',''),fresh:true})
 if(k==='db'){if(!dbKey())return profileDialog('db');return perform('query:'+dbKey())}
}
function cancelDialog(){
 if(D?.form==='installed')return componentSubmit('installed',{})
 dismiss()
}
function perform(action,el,ev){
 if(appExited){if(action==='relaunch'){appExited=false;if(awaitingLaunch){awaitingLaunch=false;render();startGuide(true)}else boot()}return}
 let [a,b,c,d]=action.split(':'),w=win(),t=active(),g=w?.splits.find(x=>x.id===b)
 if(!w&&!['window','newwin','dismiss','review','yes'].includes(a))return
 if(a==='guide')return startGuide()
 if(a==='g')return guideAction(b,c,el)
 if(a==='agentcall')return agentDialog('',b)
 if(a==='mapinfo')return mappingDetails(t)
 if(a==='maplost')return loseMaps(t)
 if(transferAction(a,b,c,el,ev)||sshAction(a,b,c,el)||fileAction(a,b,c,el,ev))return
 if(dbAction(a,b,c,el,ev)||sqlAction(a,b,c,el,ev)||backupAction(a,b,c,el,ev)||updateAction(a,b,c,el,ev))return
 if(componentAction(a,b,c,el)||mcpAction(a,b,c,el))return
 switch(a){
 case 'dismiss':return cancelDialog()
 case 'yes':{let fn=onConfirm;dismiss();return fn?.()}
 case 'menu':return mainMenu(b,el)
 case 'launcher':return launcher(el)
 case 'wsmenu':return pop(el,workspaceMenu(w))
 case 'wsrow':return wsRowMenu(b,el)
 case 'tool':dismiss();return openTool(b)
 case 'center':return goCenter()
 case 'rail':
 if(w.tool==='home'){if(b==='center')return goCenter();return openTool('home')}
 if(['sftp','ports','local','find','compare','down','sql'].includes(b))return perform(({down:'tasks',sql:'new:db'})[b]||b,el,ev)
 w.side[w.tool]=section(w)===b?!showSide(w):true;w.sections[w.tool]=b;break
 case 'side':w.side[w.tool]=!showSide(w);break
 case 'fold':w.fold[b]=!(w.fold[b]??!!+c);break
 case 'newws':case 'saveas':case 'editws':return wsDialog(a,b)
 case 'newwin':newWindow(blankWin(),S.windows.length>0);break
 case 'star':{let x=S.workspaces.find(x=>x.id===b);x.star=!x.star;break}
 case 'wsview':S.wsView=b;break
 case 'wsfilter':w.starredOnly=b==='star';break
 case 'sort':S.sort=S.sort==='name'?'recent':'name';break
 case 'load':return loadWS(b)
 case 'deletews':if(S.windows.some(o=>o.wid===b))return toast('请先关闭这个工作空间');return ask('删除工作空间','删除布局及自动记录，不影响全局资源。',()=>{S.workspaces=S.workspaces.filter(x=>x.id!==b);render()},'删除',true)
 case 'savews':dismiss();return saveWS()
 case 'restore':return restoreLayout(w)
 case 'wslist':return wsList()
 case 'exportws':return exportWS(b)
 case 'importws':return pickFile('ws')
 case 'windows':dismiss();return windowsMenu(el?.isConnected?el:null)
 case 'window':bring(S.windows.find(o=>o.id===b));break
 case 'traymenu':return trayMenu(el)
 case 'showapp':bring(trayWindows()[0]);break
 case 'quit':return requestQuit()
 case 'closews':return closeWindow(w,true)
 case 'closewindow':return closeWindow(w)
 case 'mini':w.mini=true;break
 case 'maxwin':
 if(w.floating)w.floating=false
 else{w.width=innerWidth*.79/(S.scale/100);w.height=innerHeight*.83/(S.scale/100);w.x=innerWidth*.09;w.y=innerHeight*.07;w.floating=true}
 break
 case 'new':return newTab(b)
 case 'plus':return pop(el,createEntries(w))
 case 'tabs':return showTabs(el)
 case 'tab':if(tid(b)?.preview&&el?.dataset.tab&&fileDouble('tab:'+b,ev))promote(tid(b));return activate(b)
 case 'tabmore':return tabMenu(w.active,el)
 case 'pin':{const tt=tid(b);promote(tt);tt.pinned=!tt.pinned;w.tabs.sort((u,v)=>Number(!!v.pinned)-Number(!!u.pinned));break}
 case 'duplicate':if(tid(b).kind==='doc')return activate(b);return add(duplicate(tid(b)))
 case 'rename':return askText('重命名标签','标签名称',tid(b).title,v=>{promote(tid(b));tid(b).title=v;render()})
 case 'foldgroup':if(g)g.fold=!g.fold;break
 case 'gotoGroup':if(g)return activate(g.last);return
 case 'renamegroup':if(g)return splitName(g);return
 case 'rmgroup':return dissolve(w,g)
 case 'park':return parkTab(w,b)
 case 'parkgroup':return parkSplit(w,b)
 case 'stash':return showStash(el,w)
 case 'split':return split(b,c)
 case 'seatcount':case 'pick':case 'pickBack':return chooseSlot(a,b)
 case 'unsplit':return dissolve(w,splitOf(w))
 case 'unpane':{
  const next=detachMember(w,b)
  if(w.active===b&&next)return activate(next,w)
  break
 }
 case 'maxpane':return toggleMax(w,b)
 case 'detach':return detach(w,b)
 case 'move':return pop(el,siblings().filter(o=>o!==w).map(o=>['moveto:'+o.id+':'+b,(o.child?'附属窗口':'主窗口')+' · '+(active(o)?.title||'主页'),'app-window']))
 case 'moveto':return moveTab(w,S.windows.find(o=>o.id===b),c)
 case 'close':return closeTabs([b])
 case 'others':return closeTabs(visibleTabs(w).filter(t=>!t.pinned&&t.id!==b).map(t=>t.id))
 case 'settings':return settings(b)
 case 'theme':S.theme=({dark:'bright',bright:'dark',light:'darker',darker:'light'})[S.theme]||'dark';break
 case 'appearance':return settings('general')
 case 'scale':S.scale=b==='reset'?100:Math.max(85,Math.min(150,S.scale+(b==='up'?5:-5)));break
 case 'appear':S.theme=b;render();return settings('general')
 case 'density':S.density=b;render();return settings('general')
 case 'reset':return ask('恢复初始状态','清除本地模拟数据与布局，保留评审意见？',()=>{browserFolders.clear();preparedUpdate=null;updateNotice='';S=seed();render();scheduleUpdateCheck();startGuide(true)},'恢复',true)
 case 'copyselection':return copyText(String(getSelection())||t?.body||t?.sql||t?.title||'')
 case 'about':return modal(appName+' · UI 评审 U4 R2',`<div class="stack">${brandLogo()}<div><h3>U4 R2 · 更新、托盘与语言</h3><small>离线交互原型　/　模拟数据</small></div>${hint('所有主机、网页、数据库和 Agent 调用均为本地模拟。请勿使用真实凭据或敏感数据。文件与意见保存在浏览器本地。')}<small>Rainvora 主标 R3 · 工具图标 R2。操作图标采用 Lucide，授权文本见项目 assets 目录及 HTML 源码。</small></div>`,btn('review','联合评审','','primary'))
 case 'shortcuts':return shortcuts()
 case 'review':return review(b===undefined?topic:b)
 case 'vote':(feedback[topic]=feedback[topic]||{}).result=b;persist(noteKey,feedback);return review()
 case 'exportnotes':return exportNotes()
 case 'scenes':return allScenes()
 case 'scene':return scene(b)
 case 'profile':return profileDialog(b,c)
 case 'importprof':return pickFile('profiles')
 case 'exportprof':return sshExportDialog()
 case 'remap':return pop(el,S.profiles.filter(p=>p.tool===tid(b).tool).map(p=>['mapto:'+b+':'+p.id,p.name,'link']).concat([['profile:'+tid(b).tool,'新建连接','plus']]))
 case 'mapto':tid(b).rid=c;break
 case 'connect':if(profile(b))w.selected[profile(b).tool]=b;return connect(b)
 case 'local':w.selected.ssh='local';return add(localTab())
 case 'sftp':return add(tab('ssh','sftp','文件传输',{rid:b||(t?.tool==='ssh'&&t.rid)||(profile(w.selected.ssh)?.tool==='ssh'&&w.selected.ssh)||firstConnection('ssh')}))
 case 'disconnect':endFront(t);if(t.guideMaps?.length)loseMaps(t);delete t.tokenId;t.disconnected=true;break
 case 'reconnect':t.disconnected=false;t.restored=false;t.log=[];break
 case 'clear':t.cleared=true;t.log=[];break

 case 'fallback':dismiss();return toast('已模拟调用系统程序')
 case 'agent':return agentDialog()
 case 'manualopen':dismiss();return connect(b)
 case 'send':return sendAgent(b)
 case 'takefront':{let target=S.windows.flatMap(o=>o.tabs).find(t=>t.id===b);if(target)endFront(target);dismiss();toast('用户已接管');break}
 case 'tasks':return tasksDialog()
 case 'cleartasks':S.tasks=S.tasks.filter(t=>t.wid!==rootId(w)||running(t));save();return tasksDialog()
 case 'taskdetail':case 'pause':case 'stop':case 'takeover':case 'rmtask':return taskAct(a,b)
 default:return toolAction(a,b,c,el,t,w)
 }
 render()
}

function toolAction(a,b,c,el,t,w){
 switch(a){
 case 'goto':return navigate(t,webPages[+b][0])
 case 'incognito':return add({...webTab(),private:true,title:'无痕网页'})
 case 'book':case 'visit':w.selected.web=(a==='book'?S.web.book:S.web.visits)[+b];return navigate(t,w.selected.web)
 case 'delbook':(c==='history'?S.web.visits:S.web.book).splice(+b,1);break
 case 'clearhistory':return ask('清空历史记录','所有工作空间共享的模拟历史将清空。',()=>{S.web.visits=[];render()},'清空')
 case 'login':if(t.private)return toast('无痕示例页不保存登录状态');S.web.login=!S.web.login;toast(S.web.login?'已模拟登录 · 全局共享':'已退出模拟账户');break
 case 'loginsetting':S.web.login=!S.web.login;render();return settings('web')
 case 'siteperm':return siteDialog()
 case 'bookimports':return importBookmarks()

 case 'webback':case 'webforward':t.index+=a==='webback'?-1:1;return navigate(t,t.history[t.index],true)
 case 'webrefresh':t.sleep=false;toast('已刷新离线文档');break
 case 'webmenu':return browserMenu(t,el)
 case 'bookmark':
 if(t?.tool!=='web')return toast('请先打开网页')
 if(t.guideWeb&&t.guideMaps?.some(m=>m.direction==='local'))return toast('临时转发地址无法收藏')
 if(S.web.book.includes(t.page))S.web.book=S.web.book.filter(u=>u!==t.page)
 else S.web.book.push(t.page);break
 case 'webfind':t.webfind=!t.webfind;render();activePane()?.querySelector('[data-input=webfind]')?.focus();return
 case 'webdev':if(t?.tool!=='web')return toast('请先激活网页标签页');t.devtools=!t.devtools;break
 case 'webzoom':{const levels=[80,90,100,110,125,150],j=levels.indexOf(S.settings.web.font);S.settings.web.font=levels[Math.max(0,Math.min(levels.length-1,j+(b==='up'?1:-1)))];break}
 case 'sleep':t.sleep=!t.sleep;break
 case 'mute':t.mute=!t.mute;toast(t.mute?'已静音':'已取消静音');break
 case 'printpage':return modal('打印预览 · '+t.title,`<article class="printdoc">${esc($('.webarticle',activePane())?.innerText||'')}</article>`,btn('dismiss','关闭预览','','primary'),590)


 case 'copyapi':return copyText('/api/orders/{id}')
 case 'webdownload':return makeTask('download','atlas-example.zip','来自版本记录',{tool:'web'})
 case 'file':return openFile(+b)
 case 'openfile':if(!S.installed.edit)return install('edit');return pickFile('doc')
 case 'encoding':return encoding(t)
 case 'bulk':return bulkEdit(t)
 case 'outline':t.outline=!t.outline;t.diff=false;t.md=false;break
 case 'editmenu':return pop(el,[['bulk','多行与列编辑','text-select'],['outline',t.outline?'返回编辑':'折叠视图','list-collapse'],['encoding','编码与换行符','file-cog'],['compare','与原始版本比较','columns-2'],['reloadfile','还原文件','rotate-ccw'],['settings:edit','编辑器设置','settings'],...(t.remote?['-','离线评审',['docfault:changed','模拟远端已修改','file-clock'],['docfault:lost',t.offline?'恢复连接':'模拟连接中断','unplug']]:[])])
 case 'docsave':return saveDoc(t)
 case 'docdownload':return download(leafName(t.file),t.eol==='CRLF'?t.body.replace(/\r?\n/g,'\r\n'):t.body)
 case 'md':t.outline=false;t.md=!t.md;t.diff=false;break
 case 'find':case 'compare':
 if(t?.kind!=='doc')return toast('请先激活一个文本文件')
 if(a==='find'){t.find=!t.find;t.outline=false;}else{t.outline=false;t.diff=!t.diff;t.md=false}
 render();if(t.find)$('[data-input=needle]',activePane())?.focus();return
 case 'nextmatch':case 'replaceall':return findAction(t,a==='replaceall')
 case 'regex':t.regex=!t.regex;break
 case 'wrap':S.settings.edit.wrap=!S.settings.edit.wrap;break
 case 'format':try{recordEdit(t,JSON.stringify(JSON.parse(t.body),null,2))}catch{return toast('JSON 格式有误，请检查内容')}break
 case 'undo':case 'redo':
 if(!t[a]?.length)return toast('没有更多记录')
 const back=a==='undo'?'redo':'undo';if(!t[back])t[back]=[];t[back].push(t.body);t.body=t[a].pop();t.dirty=t.body!==t.original;break
 default:console.warn('Unknown action',a);return
 }
 render()
}
function submit(form,f){
 let [kind,k,id]=form.split(':'),w=win(),t=active()
 if(form==='archiveExport'||form==='archiveUnlock')return submitArchive(form,f)
 if(form==='archiveImport')return acceptBundle()
 if(form==='addRoot')return addRoot({rid:f.rid,path:f.path})
 if(transferSubmit(form,f)||sshSubmit(form,f))return
 if(dbSubmit(form,f)||sqlSubmit(form,f)||backupSubmit(form,f)||updateSubmit(form,f))return
 if(componentSubmit(form,f)||mcpSubmit(form,f))return
 switch(kind){
 case 'workspace':return wsSubmit(k,id,f)
 case 'profile':return putProfile(k,id,f)
 case 'text':if(!f.value.trim())return toast('内容不能为空');{let cb=onConfirm;dismiss();return cb(f.value.trim())}
 case 'splitname':{
 const g=w.splits.find(g=>g.id===k)
 if(g)g.name=f.name.trim().slice(0,48)
 break}
 case 'agent':return submitAgent(f)
 case 'encoding':t.encoding=f.encoding;t.eol=f.eol;break
 case 'bulk':return applyBulk(t,f)
 case 'bookmarks':{
 const list=f.links.split(/\n/).map(s=>s.trim().replace(/^https?:\/\//,'')).filter(s=>s.length&&s.length<=250)
 S.web.book=[...new Set(S.web.book.concat(list))];w.side.web=true;w.sections.web='book';toast('已合并到全局书签');break}
 default:return
 }
 dismiss();render()
}

// UI event routing. Window membership is checked again at drop time.
document.addEventListener('submit',e=>{e.preventDefault();submit(e.target.dataset.form,Object.fromEntries(new FormData(e.target)))})
function ctx(e){
 let w=S.windows.find(x=>x.id===e.target.closest('[data-wid]')?.dataset.wid),t=tid(e.target.closest('[data-pane]')?.dataset.pane,w||win())
 return {w,t}
}
function focusPane(e,w,t){
 if(!w||!t||t.id===w.active)return
 setFocus(w,t.id)
 const root=e.target.closest('.win')
 $$('.pane',root).forEach(el=>el.classList.toggle('focus',!!splitOf(w)&&el.dataset.pane===t.id))
 $$('.tab',root).forEach(el=>{el.classList.toggle('current',el.dataset.tab===t.id);el.classList.toggle('companion',!!splitOf(w)&&el.dataset.tab!==t.id&&paneIDs(w).includes(el.dataset.tab))})
 $('.status',root).outerHTML=statusbar(w)
 $('.stashKey',root)?.classList.toggle('sel',!!t.stashed)
 saveLater()
}
document.addEventListener('focusin',e=>{
 const {w,t}=ctx(e)
 if(w===win())focusPane(e,w,t)
})
document.addEventListener('click',e=>{
 const el=e.target.closest('[data-a]'),action=el?.dataset.a
 if(e.target.id==='modal')return cancelDialog()
 if(lastMenu===el&&el){closeMenu();return}
 if(!e.target.closest('#float'))closeMenu()
 let {w,t}=ctx(e),refresh=false
 if(w&&w!==win()){bring(w);refresh=true}
 focusPane(e,w,t)
 if(!action){
 if(refresh&&!e.target.closest('[data-cell]'))render()
 if(e.target.closest('.terminal')&&!e.target.matches('input,textarea')&&!String(getSelection()))activePane()?.querySelector('.termline input')?.focus()
 return
 }
 if(e.target.closest('#float'))closeMenu()
 perform(action,el,e)
})
document.addEventListener('dblclick',e=>{
 const el=e.target.closest('[data-cell]');if(el){let {t}=ctx(e);if(t)editCell(t,...el.dataset.cell.split(':').map(Number))}
 const head=e.target.closest('.phead')
 if(head&&!e.target.closest('button')){const {w,t}=ctx(e);if(t)toggleMax(w,t.id)}
 if(e.target.matches('.titlebar'))perform('maxwin')
})
document.addEventListener('contextmenu',e=>{
 const tray=e.target.closest('[data-a=traymenu]')
 if(tray){e.preventDefault();return trayMenu(tray)}
 let el=e.target.closest('.fnode,[data-tab],[data-prof],[data-group],[data-book],[data-wsrow],.tabstrip button[data-a^="new:"]')
 if(!el)return;e.preventDefault()
 let {w}=ctx(e);if(w)bring(w)
 const a={left:e.clientX,bottom:e.clientY,top:e.clientY}
 let {tab,prof,group,book,wsrow}=el.dataset
 if(el.dataset.a==='fileNode')return fileContext(el,a)
 if(tab)return tabMenu(tab,a)
 if(prof)return profileMenu(prof,a)
 if(group)return groupEdit(group,a)
 if(wsrow)return wsRowMenu(wsrow,a)
 if(book){let [k,n]=book.split(':');return pop(a,[['delbook:'+n+':'+k,'移除记录','trash-2']])}
 pop(a,createEntries(w))
})
document.addEventListener('input',e=>{
 let el=e.target,key=el.dataset.input,{t,w}=ctx(e),v=el.value
 if(!key)return
 if(key==='feedback'){(feedback[topic]=feedback[topic]||{}).text=v;return persist(noteKey,feedback)}
 if(key==='wsfilter'||key==='filter'){
 if(w)w.filters[key==='filter'?w.tool:'workspace']=v
 if(key==='filter'&&w?.tool==='edit'){$('.filetree',el.closest('.side')).innerHTML=fileTree(w);return}
 let r=el.closest(key==='filter'?'.side':'.launchpage')
 $$('[data-search]',r).forEach(o=>o.hidden=!o.dataset.search.toLowerCase().includes(v.toLowerCase()))
 $$('.wsbucket',r).forEach(x=>x.hidden=!$('[data-search]:not([hidden])',x))
 if($('#noresult',r))$('#noresult',r).hidden=!!$('[data-search]:not([hidden])',r)
 return
 }
 if(!t)return
 if(key==='body'||key==='sql'){
 if(key==='body'){
 recordEdit(t,v)
 if(S.settings.edit.autosave&&!t.remote&&!t.fresh&&!t.private&&docMatches(t)&&new Blob([v]).size<=docLimit(''))putDocument(t)
 if(t.md){let preview=$('.mdpreview',el.closest('.pane'));if(preview)preview.outerHTML=mdPreview(v)}
 let count=$('[data-count]',el.closest('.pane'));if(count)count.textContent=v.length+' 字符'
 }else{t.sql=v;t.dirty=v!==(t.savedText??sqlSample)}
 let item=$('[data-tab="'+t.id+'"]')
 if(t.dirty&&item&&!$('.dot',item))item.insertAdjacentHTML('beforeend','<span class="dot amber"></span>')
 if(!t.dirty&&!t.txn&&item)$('.dot',item)?.remove()
 syncCode(el,true)
 if(key==='sql'&&!e.isComposing&&/^(insertText|insertCompositionText|deleteContentBackward|deleteContentForward)$/.test(e.inputType))showSqlHints(el,t)
 else if(sqlPopup?.el===el)closeMenu()
 }
 if(key==='column'){t.fields[+el.dataset.n].name=v;t.dirty=true}
 if(['needle','replacement'].includes(key))t[key]=v
 if(key==='command')t.draft=v
 if(key==='webfind'){
 let page=$('.webarticle',el.closest('.pane'))
 if(page){let c=page.innerText.toLowerCase().split(v.toLowerCase()).length-1;$('[data-hits]',el.closest('.pane')).textContent=v?c+' 项':''}
 }
 saveLater()
})
document.addEventListener('scroll',e=>{if(e.target.matches?.('.editinput'))syncCode(e.target);if(sqlPopup?.el===e.target)positionSqlPopup()},true)
document.addEventListener('selectionchange',()=>{if(document.activeElement?.matches('.editinput'))syncCode(document.activeElement)})
document.addEventListener('change',e=>{
 const el=e.target
 if(el.closest('#guide'))return guideChange(el)
 if(!el.dataset.change)return
 let [a,k,n]=el.dataset.change.split(':'),v=el.type==='checkbox'?el.checked:el.value,w=win(),t=active()
 if(a==='archiveSecrets')return toggleArchiveFields(v)
 if(a==='rootHost')return folderDialog(v)
 if(transferChange(el.dataset.change,v,el)||sshChange(el.dataset.change,v,el))return
 if(dbChange(el.dataset.change,v,el)||sqlChange(el.dataset.change,v,el)||backupChange(el.dataset.change,v,el)||updateChange(el.dataset.change,v,el))return
 if(mcpChange(el.dataset.change,v,el))return
 let page=D?.form?.split(':')[1]
 switch(a){
 case 'set':S.settings[k][n]=['font','rows'].includes(n)?+v:v;break
 case 'boot':case 'defaultTool':case 'language':S[a]=v;break
 case 'closeToTray':S.closeToTray=v;save();return
 case 'scale':S.scale=+v;break

 case 'siteperm':{const site='site_'+(t.page?.replace(/^https?:\/\//,'').split('/')[0]||'docs.example');(S.web.access[site]=S.web.access[site]||{})[k]=v;save();return}


 }
 render();if(page)settings(page)
})
document.addEventListener('keydown',e=>{
 if(appExited||e.isComposing||e.keyCode===229)return
 let m=e.metaKey||e.ctrlKey,el=e.target,k=e.key.toLowerCase(),{t,w}=ctx(e)
 if(G)return guideKey(e,k)
 if(sqlHintKey(e,t))return
 if(!D&&!$('.win')){if(k==='escape')closeMenu();return}
 if(k==='escape'){e.preventDefault();if(lastMenu||$('#float').firstChild)return closeMenu();if(D)return cancelDialog();if(win()?.maxPane){win().maxPane='';return render()}if(active()?.find)return perform('find');return}
 if(k==='f1'&&!D?.plan&&D?.form!=='installed'){e.preventDefault();return review()}
 if(D)return
 if(e.ctrlKey&&e.altKey&&!e.repeat&&win()&&['s','r'].includes(k)){
  e.preventDefault()
  if(k==='r')return showStash()
  if(active()&&!active().stashed)parkTab(win(),win().active)
  return
 }
 if(k==='enter'&&el.matches('.tab,.wsrow')){e.preventDefault();el.click();return}
 if(k==='enter'&&t){
 switch(el.dataset.input){
 case 'command':return command(t,el.value)
 case 'websearch':case 'address':return navigate(t,el.value)
 case 'rowfilter':t.filter=el.value;t.pageNum=0;return render()
 case 'needle':case 'replacement':return findAction(t,false)
 case 'sql':if(m){e.preventDefault();return runQuery(t,w,e.shiftKey?'all':'auto')}
 }}
 if(k==='tab'&&el.matches('.editinput')&&!m&&!e.shiftKey){e.preventDefault();el.setRangeText('  ',el.selectionStart,el.selectionEnd,'end');return el.dispatchEvent(new window.Event('input',{bubbles:true}))}
 if(!m||!win())return
 const act=k==='b'?'side':k==='s'?(e.shiftKey?'savews':active()?.kind==='doc'?'docsave':active()?.kind==='sql'?'savesql':'savews'):k==='f'?(active()?.kind==='doc'?'find':active()?.tool==='web'?'webfind':''):''
 if(act){e.preventDefault();perform(act)}
})
document.addEventListener('pointerdown',e=>{
 const handle=e.target.closest('[data-resize]'),{t,w}=ctx(e)
 if(!w||e.button!==0)return
 let r=e.target.closest('.win')
 if((e.target.matches('.titlebar,.titlebar nav')&&w.floating)||handle){
 let type=handle?.dataset.resize||'win'
 if(type==='win')bring(w)
 resizing={w,t,type,el:r,base:handle?clientRect(handle.parentElement):null,x:e.clientX,y:e.clientY,start:w.x,top:w.y}
 document.body.style.cursor=type==='win'?'move':type==='sql'?'row-resize':'col-resize';e.preventDefault()
 }
})
document.addEventListener('pointermove',e=>{
 if(!resizing)return
 let {w,t,type,el,base,x,y,start,top}=resizing,z=S.scale/100
 if(type==='win'){
 w.x=Math.max(0,Math.min(innerWidth/z-155,start+(e.clientX-x)/z));w.y=Math.max(0,Math.min(innerHeight/z-70,top+(e.clientY-y)/z))
 el.style.left=w.x+'px';el.style.top=w.y+'px'
 }else if(type==='side'){
 let sw=w.widths[w.tool]=Math.round(Math.min(460,Math.max(154,(e.clientX-base.left)/z)));$('.side',el).style.setProperty('--sw',sw+'px')
 }else{
 let area=clientRect($('[data-pane="'+t.id+'"] .dbarea',el))
 t.sqlHeight=Math.max(14,Math.min(70,(e.clientY-area.top)*100/area.height));$('[data-pane="'+t.id+'"] .sqleditor',el).style.height=t.sqlHeight+'%'
 }
})
document.addEventListener('pointerup',()=>{
 if(resizing){resizing=null;document.body.style.cursor='';render()}
 $$('.win.floating').forEach(el=>{let w=S.windows.find(w=>w.id===el.dataset.wid);if(w){w.width=el.offsetWidth;w.height=el.offsetHeight}})
})
function clearDrops(){
 $$('[data-drop]').forEach(n=>n.removeAttribute('data-drop'))
 $$('.dragto').forEach(n=>n.classList.remove('dragto'))
}
document.addEventListener('dragstart',e=>{
 const el=e.target.closest('[data-tab]');if(!el)return
 const {w}=ctx(e)
 closeMenu();dragItem={w,id:el.dataset.tab}
 e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',appName+' Tab')
})
function dropzone(e){
 const {w,t}=ctx(e),from=dragItem.w,id=dragItem.id
 if(!w||rootId(w)!==rootId(from)||!tid(id,from))return
 if(w!==from)return {kind:'move',w}
 const el=e.target.closest('[data-tab]')
 if(el)return {kind:'sort',el,to:el.dataset.tab,w}
 const tray=e.target.closest('[data-a="stash"]')
 if(tray)return {kind:'park',el:tray,w}
 if(e.target.closest('.titlebar'))return {kind:'detach',w}
 const pane=e.target.closest('.pane')
 if(!pane)return
 const rect=clientRect(pane),u=(e.clientX-rect.left)/rect.width,v=(e.clientY-rect.top)/rect.height
 const dx=Math.min(u,1-u),dy=Math.min(v,1-v)
 if(dx>.23&&dy>.23)return {kind:t?.tokenId&&id!==t.id?'agent':'activate',el:pane,w,t}
 if(w.maxPane||splitOf(w,id))return {kind:'denied',reason:w.maxPane?'请先恢复分屏':'请先移出分屏',w,el:pane}
 const cell=splitOf(w,t.id)?.cells.find(c=>c.id===t.id)
 let pos
 if(cell){
  if(!halves[cell.pos])return {kind:'denied',reason:'已达到最小格位',w,el:pane}
  const col=cell.pos==='left'||cell.pos==='right'
  pos=halves[cell.pos][(col?v:u)<.5?0:1]
  return {kind:'extend',w,member:t.id,el:pane,pos,area:col?(v<.5?'top':'bottom'):(u<.5?'left':'right')}
 }
 if(dx<=.20&&dy<=.20)pos=(v<.5?'t':'b')+(u<.5?'l':'r')
 else pos=dx<dy?(u<.5?'left':'right'):(v<.5?'top':'bottom')
 return {kind:'snap',w,el:pane,pos,area:pos}
}
document.addEventListener('dragover',e=>{
 if(!dragItem)return
 e.preventDefault()
 const z=dropzone(e)
 clearDrops()
 e.dataTransfer.dropEffect=!z||z.kind==='denied'?'none':'move'
 if(!z?.el)return
 if(z.kind==='sort'||z.kind==='park')z.el.classList.add('dragto')
 else if(z.area||z.kind==='agent'||z.kind==='denied'){
  z.el.dataset.drop=z.area||z.kind
  z.el.dataset.hint=z.reason||(z.pos?slots[z.pos][4]+'分屏':'发送给 Agent')
 }
})
document.addEventListener('dragend',()=>{dragItem=null;clearDrops()})
document.addEventListener('drop',e=>{
 e.preventDefault();clearDrops()
 if(!dragItem)return
 const z=dropzone(e),{w:src,id}=dragItem
 dragItem=null
 if(!z)return
 const {w,kind}=z,dragged=tid(id,src)
 if(kind==='move')return moveTab(src,w,id)
 if(kind==='denied')return toast(z.reason)
 bring(w)
 if(kind==='park')return parkTab(w,id)
 if(kind==='detach')return detach(w,id)
 if(kind==='agent'){
  if(!allowed(dragged))return toast('目标未获前台授权')
  return agentDialog(id,z.t.tokenId)
 }
 if(kind==='sort'&&z.to!==id){
  const n=w.tabs.findIndex(t=>t.id===z.to)
  w.tabs=w.tabs.filter(t=>t!==dragged);w.tabs.splice(n,0,dragged)
  return render()
 }
 if(kind==='snap')return split(id,z.pos,w)
 if(kind==='extend')return extendSplit(w,id,z.member,z.pos)
 if(kind==='activate')activate(id,w)
})
document.addEventListener('wheel',e=>{
 const tabs=e.target.closest('.tabs')
 if(!tabs||e.ctrlKey||e.shiftKey||!e.deltaY||tabs.scrollWidth<=tabs.clientWidth)return
 e.preventDefault();tabs.scrollLeft+=e.deltaY
},{passive:false})
window.addEventListener('resize',()=>{closeMenu();for(let w of S.windows.filter(x=>x.floating)){w.x=Math.max(0,Math.min(w.x,innerWidth*.08));w.y=Math.max(0,Math.min(w.y,innerHeight*.08))}render()})
window.addEventListener('pagehide',()=>save())
matchMedia('(prefers-color-scheme:dark)').addEventListener('change',()=>style())
function boot(){
 S=read(key,null)||seed()
 if(S.boot!=='restore'||!S.windows.length){
 S.windows=[blankWin('',S.boot==='tool'&&toolAvailable(S.defaultTool)?S.defaultTool:'home')]
 }else S.windows=S.windows.map(w=>{
 const restored=layoutSnapshot([w])[0]
 for(const t of restored.tabs)if(['term','local','sftp'].includes(t.kind)||t.tool==='db')t.restored=true
 return restored
 })
 S.tasks.filter(running).forEach(t=>t.state='已停止')
 render();if(!S.guideSeen)startGuide(true);scheduleUpdateCheck()
}
boot()
setInterval(simulateProgress,700)
