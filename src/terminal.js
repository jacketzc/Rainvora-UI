// Profiles are mock objects. No secrets are accepted or stored.
function branch(w,id,label,rows,collapsed=false){
 if(!rows)return ''
 let closed=w.fold[id]??collapsed
 return treeRow('fold:'+id+':'+(+collapsed),ic(closed?'chevron-right':'chevron-down',14)+ic('folder',15),label,false,'','branch')+(closed?'':rows)
}
function savedTree(w){
 return sshCategories().map((cat,i)=>{
  const rows=sshProfiles().filter(p=>p.cat===cat).map(p=>{
   const live=w.tabs.some(t=>t.kind==='term'&&t.rid===p.id&&!t.disconnected&&!t.restored)
   const extra='<span class="push"></span>'+(p.jump?ic('waypoints',13):'')+(live?'<span class="dot green"></span>':'')
   return treeRow('connect:'+p.id,tabIcon({tool:'ssh',kind:'term'}),p.name,w.selected.ssh===p.id,extra,'indent',`data-prof="${p.id}" data-search="${esc([cat,p.name,p.host,p.user].join(' '))}"`)
  }).join('')
  return branch(w,'sshcat'+i,cat||'未分组',rows||'<small class="ssh-none">暂无连接</small>')
 }).join('')
}
function sshSide(w){
 const local='<div class="row ssh-local">'+treeRow('local',tabIcon({kind:'local',tool:'ssh'}),'本地 Shell',w.selected.ssh==='local')+ib('shells','chevron-down','选择本地 Shell')+'</div>'
 if(!S.installed.ssh)return sideHead('终端')+'<div class="tree">'+local+'</div><div class="sidefoot">'+btn('install:ssh',S.disabled.ssh?'启用 SSH 客户端':'添加 SSH 客户端','package-plus','snav')+'</div>'
 return sideHead('连接',ib('profile:ssh','plus','新建 SSH 连接')+ib('profiles','folder-sync','导入与导出')+ib('sshgroups','folder-cog','管理分组'))+filterInput('查找连接')+
 `<div class="tree">${local}${savedTree(w)}</div><div class="sidefoot"><hr>
 ${btn('identities','身份与证书','key-round','snav')}${btn('sftp','文件传输','arrow-down-up','snav')}${btn('ports','端口映射','network','snav')}</div>`
}
function profileMenu(id,el){
 const p=profile(id),ssh=p.tool==='ssh'
 pop(el,[p.name,['connect:'+id,'打开会话',ssh?'terminal':'database'],['profile:'+p.tool+':'+id,'编辑连接','pencil'],ssh&&['addremote:'+id,'打开远程目录','folder-open'],ssh&&['sftp:'+id,'文件传输','folder-sync'],ssh&&['ports:'+id,'端口映射','network'],['profilecopy:'+id,'复制连接','copy'],'-',['delprof:'+id,'删除连接','trash-2',null,'red']])
}
function profileDialog(k,id,link){
 const db=k==='db',p=profile(id)||{name:'',user:'demo',cat:'开发环境',host:'',port:db?5432:22}
 if(!db&&!S.installed.ssh)return install('ssh')
 const jumps=S.installed.ssh?sshProfiles().filter(x=>x.id!==id).map(x=>[x.id,x.name]):[]
 if(db&&p.via&&!jumps.some(([id])=>id===p.via))jumps.push([p.via,(profile(p.via)?.name||'原连接')+' · 不可用'])
 const keyAuth=p.auth==='私钥',keys=S.identities.map(x=>[x.id,x.name+(x.cert?' · 证书':'')])
 const group=field('分组','cat',p.cat).replace('<input ','<input list="ssh-cats" ')+
 '<datalist id="ssh-cats">'+opt([...new Set(S.profiles.filter(p=>p.tool===k).map(p=>p.cat).concat(db?[]:S.sshGroups))])+'</datalist>'
 modal((id?'编辑':'新建')+(db?'数据库连接':' SSH 连接'),`<div class="stack ssh-form">
 <div class="two">${field('连接名称','name',p.name,'text','示例连接')}${group}</div>
 ${db?select('数据库类型','engine',opt(['PostgreSQL','MySQL','MariaDB','SQLite'],p.engine)).replace('<select ','<select data-change="dbengine" '):''}
 <div class="two ssh-host">${field(db?'主机或数据库文件':'主机','host',p.host,'text','demo.example')}${field('端口','port',p.port,'number')}</div>
 <div class="two">${field('用户名','user',p.user)}${db?select('SSH 隧道','via',opt([['','直连'],...jumps],p.via)):select('认证方式','auth',opt([['密码','密码'],['私钥','保存的身份或证书'],'SSH Agent','键盘交互'],p.auth)).replace('<select ','<select data-change="sshAuth" ')}</div>
 ${db?(!S.installed.ssh?btn('install:ssh',S.disabled.ssh?'启用 SSH 客户端以使用隧道':'添加 SSH 客户端以使用隧道','package-plus','edge'):''):
 `<div id="ssh-key" ${keyAuth?'':'hidden'}>${select('保存的身份','identity_id',opt([['','请选择身份'],...keys],p.identity_id))}<small>在终端侧栏的「身份与证书」中管理。</small></div>
 <label class="row" id="ssh-password" ${!p.auth||p.auth==='密码'?'':'hidden'}><input type="checkbox" name="savedPassword" ${p.savedPassword?'checked':''}>保存示例密码</label>
 ${select('跳板机','jump',opt([['','直连'],...jumps],p.jump))}`}
 <small id="testresult" role="status">仅使用示例配置，不接收真实密码或私钥。</small>
 </div>`,foot('保存',btn('testprof','测试连接','zap','edge')),480,'profile:'+k+':'+(id||'')+':'+(link||''))
 if(db)dbEngineFields(p.engine||"PostgreSQL",false)
}
function profileIssue(p){
 if(!p.name?.trim()||!p.host?.trim())return '请输入示例连接名称和主机'
 if(p.tool==='db'&&p.engine==='SQLite')return ''
 if(!validPort(p.port))return '端口范围为 1 到 65535'
 if(p.tool==='db')return p.via?sshIssue(p.via):''
 if(!p.user?.trim())return '请填写 SSH 用户名'
 return sshRouteIssue(p)
}
function putProfile(k,id,f){
 const old=profile(id)
 const p={...old,id:id||uid(),tool:k,name:f.name.trim(),cat:f.cat.trim(),host:f.host.trim(),user:(f.user||'').trim(),port:+f.port}
 if(k==='ssh')Object.assign(p,{auth:f.auth,savedPassword:f.auth==='密码'&&!!f.savedPassword&&(!old||old.host===p.host&&old.user===p.user&&old.port===p.port),jump:f.jump||'',identity_id:f.auth==='私钥'?f.identity_id:''})
 else if(f.engine==='SQLite')Object.assign(p,{engine:'SQLite',via:'',user:'',port:0})
 else Object.assign(p,{engine:f.engine,via:f.via||''})
 const reason=profileIssue(p)
 if(reason)return toast(reason)
 if(old){
  const keys=['host','port','user','jump','via','identity_id','engine']
  const changed=keys.some(key=>String(p[key]??'')!==String(old[key]??''))||p.auth!==(old.auth||(k==='ssh'?'密码':undefined))
  if(changed&&profileBusy(id))return toast('连接正在使用。请先关闭相关标签、目录和任务。')
  Object.assign(old,p)
  S.windows.forEach(w=>w.tabs.forEach(t=>{if(t.rid===id&&t.kind==='term')t.title=p.name}))
 }else S.profiles.push(p)
 win().selected[k]=p.id
 dismiss();render();toast('连接已保存 · '+p.name)
}
function connect(id){
 const p=profile(id);if(!p)return
 if((p.tool==='ssh'||p.via)&&!S.installed.ssh)return install('ssh')
 const reason=p.tool==='ssh'?sshIssue(id):p.via?sshIssue(p.via):''
 if(reason)return toast(reason)
 if(p.tool==='ssh')return add(termTab(id,p.name))
 add(tab('db','table','orders',{rid:id,table:'orders'}))
}
function firstConnection(k){return S.profiles.find(p=>p.tool===k)?.id}
function terminalView(t){
 const p=profile(t.rid),local=t.kind==='local',host=local?'desktop':p?.host
 if(t.disconnected||t.restored)return empty('unplug',t.restored?'待恢复会话':'已断开连接','现场保留，历史命令不会自动执行。',btn('reconnect',local?'打开本地 Shell':'重新连接','refresh-cw','primary'))
 const shell=t.shell||'Bash',cwd=t.cwd|| (local?'~/Projects':'~/orders')
 let prompt=`<span class="termuser">${esc(local?'alex':p.user)}@${esc(host)}</span> <span class="termdir">${esc(cwd)}</span> <span>$</span>`
 let demo=local||t.cwd?'':`<div>${prompt} ls -1</div><div>config.yml<br>README.md<br>app.log<br>orders.sql</div><div class="termspace"></div><div>${prompt} service status</div><div><span class="termuser">●</span> orders-api     running   14:32:01</div><div><span class="termuser">●</span> worker         running   14:32:02</div><div class="termspace"></div>`
 return `<div class="toptools session"><span class="dot green"></span><span class="truncate">${esc(local?'本机 · '+shell:p.user+'@'+p.host+' · '+p.port+(p.jump?' · 经 '+(profile(p.jump)?.name||'跳板机'):'')+(p.identity_id?' · '+(sshIdentity(p.identity_id)?.name||'身份缺失'):''))}</span>${spacer}
 ${!t.tokenId?btn('guide','接入 Agent','bot'):''}${local?ib('shells','chevron-down','选择本地 Shell'):ib('sftp:'+p.id,'folder-open','文件传输')+ib('ports:'+p.id,'network','端口映射')}
 ${ib('clear','eraser','清屏') }${ib('disconnect','unplug','断开')}</div>
 <div class="terminal scroll grow" style="font-size:${S.settings.ssh.font}px" data-shell="${t.id}">
 ${!t.cleared?demo:''}
 ${(t.log||[]).map(l=>`<div>${l.cmd?prompt+' '+esc(l.cmd):''}</div><div class="${l.ok?'termuser':''}">${esc(l.out)}</div>`).join('')}
 <div class="termline" data-cursor="${S.settings.ssh.cursor}">${prompt}<input aria-label="终端输入" data-input="command" placeholder="help" value="${esc(t.draft||'')}" spellcheck="false" autocomplete="off" ${t.control?'disabled':''}></div></div>`
}
function command(t,line){
 let cmd=line.trim();t.draft=''
 if(cmd==='clear'){t.log=[];t.cleared=true}
 else if(cmd==='exit')return perform('disconnect')
 else if(cmd==='agent')return perform('guide')
 else {
  const dir=t.cwd?.startsWith(basePath(t.rid)+'/')?t.cwd.slice(basePath(t.rid).length+1):''
  let out=({'help':'可试用  ls  ·  pwd  ·  date  ·  whoami  ·  clear  ·  exit  ·  agent','ls':cmd==='ls'?fileEntries(t.rid,dir).map(x=>x.name+(x.dir?'/':'')).join('   '):'','pwd':t.cwd||(t.kind==='local'?'/home/alex/Projects':'/home/'+profile(t.rid).user+'/orders'),'date':stamp(),'whoami':profile(t.rid)?.user||'alex','service status':'orders-api   running\nworker       running'})[cmd]
 ;(t.log=t.log||[]).push({cmd,out:typeof out==='string'?out:'模拟终端未执行此命令。输入 help 查看可试用内容。'})}
 render();$('.termline input',activePane()||document)?.focus()
}
function remoteFiles(id){if(!S.remote[id])S.remote[id]=sampleDrive(id);return S.remote[id]}
function portView(t,w){
 const rows=S.forwards.map(f=>{
  const task=S.tasks.find(x=>x.forward===f.id&&running(x)),local=task?.wid===rootId(w)
  const reason=sshIssue(f.rid),status=reason?'不可用':task?(local?'运行中':'其他窗口使用中'):S.tasks.find(x=>x.forward===f.id)?.state==='失败'?'已断开':'未启动'
  const description=f.type+' · '+(profile(f.rid)?.name||'连接缺失')
  const dest=f.type==='SOCKS5'?'': ' → '+f.remote
  return `<div class="portline">
   <div class="grow col"><b class="truncate">${esc(f.name)}</b><small class="truncate">${esc(description)}</small></div>
   <code>${esc('127.0.0.1:'+f.local+dest)}</code>
   <small class="${reason?'amber':task?'green':''}" title="${esc(reason)}">${status}</small>
   <div class="bar">${ib('fstart:'+f.id,task?'square':'play',task?'停止':'启动','',15,task&&!local?'disabled':'')}${ib('forward:'+f.id,'pencil','编辑规则','',15,task?'disabled':'')}${ib('fmore:'+f.id,'ellipsis','更多操作')}</div>
   </div>`
 }).join('')
 return `<div class="scroll grow ssh-ports"><div class="between"><h1>端口映射</h1>${btn('forward','新增规则','plus','primary')}</div>
 ${rows||empty('network','暂无规则','在右上角添加端口映射。')}${temporaryMapList()}
 <small>离线模拟 · 关闭此页后，运行中的规则可在任务中停止。</small></div>`
}
function forwardDialog(id){
 const f=S.forwards.find(f=>f.id===id)||{},selected=active()?.forRid||win().selected.ssh
 if(!sshProfiles().length)return modal('添加端口映射','请先新建一个 SSH 连接。',btn('profile:ssh','新建连接','plus','primary'))
 if(id&&S.tasks.some(t=>t.forward===id&&running(t)))return toast('请先停止规则')
 modal(id?'编辑端口映射':'新增端口映射',`<div class="stack">
 ${field('规则名称','name',f.name||'开发服务')}
 ${select('连接','rid',opt(sshProfiles().map(x=>[x.id,x.name]),f.rid||selected))}
 <div class="two">${select('类型','type',opt(['本地转发','远程转发','SOCKS5'],f.type)).replace('<select ','<select data-change="sshForward" ')}${field('监听端口','local',f.local||'18081','number')}</div>
 <div id="fw-target" ${f.type==='SOCKS5'?'hidden':''}>${field('目标地址','remote',f.remote||'127.0.0.1:8080')}</div>
 <small id="forward-note">${forwardNote(f.type)}</small></div>`,foot(),435,'forward:'+(id||''))
}
function forwardNote(type){
 return type==='SOCKS5'?'模拟本机回环地址上的动态代理，无需固定目标。':type==='远程转发'?'远端回环监听 → 通过本机访问目标。':'本机回环监听 → 通过远端访问目标。'
}
function saveForward(id,f){
 if(!f.name.trim()||!profile(f.rid)||!validPort(f.local))return toast('请检查名称、连接与监听端口')
 const target=f.type==='SOCKS5'?'':f.remote.trim(),port=target.slice(target.lastIndexOf(':')+1)
 if(f.type!=='SOCKS5'&&(!/^(?:[\w.-]+|\[[\da-f:]+\]):\d+$/i.test(target)||!validPort(port)))return toast('请填写目标主机和有效端口，例如 localhost:8080')
 const data={id:id||uid(),name:f.name.trim(),rid:f.rid,type:f.type,local:String(+f.local),remote:target}
 if(id)Object.assign(S.forwards.find(r=>r.id===id),data)
 else S.forwards.push(data)
 dismiss();render()
}
function forwardBusy(m){
 return S.forwards.some(f=>loopback(f.local)===m.listen&&
  (m.direction==='remote'?f.type==='远程转发'&&m.rid===f.rid:f.type!=='远程转发')&&
  S.tasks.some(t=>t.forward===f.id&&running(t)))
}
function runForward(id){
 const f=S.forwards.find(x=>x.id===id),task=S.tasks.find(x=>x.forward===id&&running(x))
 if(task){
  if(task.wid!==rootId(win()))return toast('请在启动规则的工作区停止')
  task.state='已停止';return render()
 }
 const error=sshIssue(f.rid)
 if(error)return toast(error)
 const remote=f.type==='远程转发',direction=remote?'remote':'local',listen=loopback(f.local)
 const busy=(!remote&&S.mcp.enabled&&+f.local===mcpLocalPort)||forwardBusy({direction,listen,rid:f.rid})||
  usedMaps().some(m=>m.listen===listen&&m.direction===direction&&(!remote||m.rid===f.rid))
 if(busy)return toast('监听端口已被占用，请更换端口')
 makeTask('forward',f.name,f.type+' · '+f.local,{tool:'ssh',forward:id,rid:f.rid})
}
function sshContent(t,w){return t.kind==='sftp'?sftpView(t,w):t.kind==='ports'?portView(t,w):terminalView(t)}
