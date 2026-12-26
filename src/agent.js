// Tasks live with the originating window. MCP access and tokens span all windows.
function makeTask(kind,name,desc,data={}){
 const task={id:uid(),wid:rootId(win()),kind,name,desc,time:now(),state:'运行中',progress:0,...data}
 S.tasks.unshift(task);render();if(kind!=='file')toast('已加入当前工作空间任务');return task
}
function releaseAgent(t){delete t.tokenId}
function stopMcpTasks(match){
 for(const r of S.tasks)if((r.kind==='agent'||r.kind==='file'&&r.tokenId)&&running(r)&&match(r)){
  r.state='已停止'
  if(r.target)for(const w of S.windows){const t=tid(r.target,w);if(t)t.control=''}
 }
}
function endFront(t){
 S.tasks.filter(r=>r.target===t.id&&running(r)).forEach(r=>r.state='已停止')
 t.control=''
}
function endForResource(id){
 for(let w of S.windows)for(let t of w.tabs)if(t.rid===id)endFront(t)
 stopMcpTasks(r=>r.rid===id||r.via===id||r.srcRid===id||r.dstRid===id)
}
function taskList(data,compact=false){
 if(!data.length)return `<div class="empty" style="min-height:70px">暂无任务</div>`
 return data.map(r=>r.kind==='file'?fileTaskRow(r):`<div class="item" data-task="${r.id}">${trIcon(r.tool||'ssh',18)}
 <div class="col grow"><span class="truncate">${esc(r.name)}</span><small class="truncate">${esc(r.desc)} · ${r.time}</small>${['file','download','query'].includes(r.kind)&&running(r)?`<progress value="${r.progress}" max="100"></progress>`:''}</div>
 <small class="${r.state==='运行中'?'green':''}">${r.state}</small>
 <div class="bar">${ib('taskdetail:'+r.id,'eye','查看任务') }${running(r)?(r.kind==='agent'&&!r.target?ib('takeover:'+r.id,'arrow-up-right','转为前台并接管'):['file','download','query'].includes(r.kind)?ib('pause:'+r.id,r.state==='运行中'?'pause':'play',r.state==='运行中'?'暂停':'继续'):'')+ib('stop:'+r.id,'square','停止任务'):ib('rmtask:'+r.id,'x','移除记录')}</div></div>`).join('')
}
function tasksDialog(){
 modal('后台任务 · '+(ws()?.name||'临时窗口'),`<div data-tasklist>${taskList(localTasks())}</div>`,btn('cleartasks','清除已结束的任务','','edge')+spacer+btn('dismiss','完成','','primary'),590,'tasks')
}
function taskDetail(r){
 modal('任务详情',`<div class="stack"><h3>${esc(r.name)}</h3><p>${esc(r.desc)} · ${r.state}</p>
 ${r.kind==='agent'?`<pre class="sample">任务　${esc(r.request||'查看运行状态')}\n处理方式　${r.target?'使用指定标签':'独立后台会话'}\n回执　${running(r)?'正在等待下一步操作':'已结束'}</pre>`:hint('该任务使用示例数据，仅供交互评审。')}</div>`,
 btn('tasks','返回任务列表','','edge')+(running(r)&&r.kind==='agent'?btn(r.target?'takefront:'+r.target:'takeover:'+r.id,'接管','arrow-up-right','primary'):''))
}
function simulateProgress(){
 let stop=transferTick(),change=false
 for(let r of S.tasks){
 if(r.state!=='运行中'||!['download','query'].includes(r.kind))continue
 r.progress=Math.min(100,r.progress+4);change=true
 if(r.progress===100){
 r.state='完成';stop=true
 }
 $$('[data-task="'+r.id+'"] progress').forEach(p=>p.value=r.progress)
 }
 if(change)persist()
 if(stop){
 for(const tree of $$('.filetree')){const w=S.windows.find(w=>w.id===tree.closest('[data-wid]').dataset.wid);if(w)tree.innerHTML=fileTree(w)}
 if(D?.form==='tasks')tasksDialog()
 if(!D&&!lastMenu&&!sshSelectedText()&&!document.activeElement?.matches('textarea,input,select,.xfpanel button,.xfdivider'))render()
 }
}
// These are simulated public labels, never usable credentials.
function newDemoToken(name){
 const suffix=uid().slice(-6)
 const token={id:uid(),name:String(name||'').trim().slice(0,40)||'Agent',suffix,enabled:true}
 S.mcp.tokens.unshift(token)
 return {token,secret:'rv_demo_'+uid()+'_'+suffix}
}
const activeToken=id=>S.mcp.enabled&&S.mcp.tokens.find(t=>t.id===id&&t.enabled)
const tokenLabel=t=>t.name+' · …'+t.suffix
function mcpTools(){
 if(!S.mcp.enabled)return []
 const names=[]
 if(S.settings.ssh.agent)names.push('terminal_run','terminal_io',...(S.installed.ssh?['sftp_transfer']:[]))
 if(S.installed.db&&S.settings.db.agent)names.push('db_inspect','db_execute','db_transaction')
 if(S.settings.web.agent)names.push('browser_view','browser_act')
 return names.length?['list_targets','close_session',...names]:[]
}
function applyPermissions(map){
 for(const k of ['ssh','web','db']){
  if(!hasKey(map,k))continue
  const mode=Number(map[k])
  if(![0,1,2].includes(mode)||S.settings[k].agent===mode)continue
  S.settings[k].agent=mode
  stopMcpTasks(r=>r.tool===k)
 }
}
function mcpPermissions(selected){
 return '<div class="mcp-perms">'+['ssh','web','db'].map(k=>{
  const unavailable=k==='db'&&!S.installed.db
  const label=k==='ssh'?(S.installed.ssh?'终端与 SFTP':'终端 · 本地 Shell'):toolname(k)
  const mode=selected?.[k]??S.settings[k].agent
  return `<label class="mcp-perm">${moduleMark(k)}<span class="grow">${label}</span>
  ${unavailable?'<small>组件未启用</small>':`<select aria-label="${label}" ${selected?'name="'+k+'"':'data-change="mcpMode:'+k+'"'}>${opts(['不可见','前台读写','后台读写'],mode)}</select>`}</label>`
 }).join('')+'</div>'
}
function mcpSettingsBody(){
 const {enabled,tokens}=S.mcp
 const tokenRows=tokens.map(t=>`<div class="mcp-token" data-token="${t.id}">
 ${ic('key-round',15)}<span class="truncate" title="${esc(t.name)}">${esc(t.name)}</span><small class="mono">…${esc(t.suffix)}</small>${spacer}
 ${btn('mcpList:'+t.id,'工具列表','','tight link','',(!enabled||!t.enabled?'disabled':''))}
 ${toggle('mcpToken:'+t.id,t.enabled,'启用令牌 '+t.name)}
 ${ib('mcpRevoke:'+t.id,'trash-2','撤销令牌 '+t.name,'',15)}</div>`).join('')
 return `<div class="mcp-settings">
 <div class="between wrap"><h2>Agent 与 MCP</h2><div class="bar">${btn('agent','模拟调用','','edge')}${btn('guide','接入引导','arrow-up-right','primary')}</div></div>
 <div class="mcp-service"><div class="row"><b>MCP 服务</b><small>Streamable HTTP · 离线模拟</small>${spacer}${toggle('mcpService',enabled,'启用 MCP 服务')}</div>
 <div class="row"><code>http://127.0.0.1:17890/mcp</code>${ib('mcpAddress','copy','复制本机地址','',14)}</div></div>
 <div class="between wrap"><h3>全局权限</h3><small>更改将影响所有令牌</small></div>
 ${mcpPermissions()}
 <small>前台可操作已打开的标签或新建标签，后台使用独立会话。文件管理和文本编辑不提供 MCP 工具。</small>
 <div class="between mcp-keys"><h3>Bearer 令牌</h3>${btn('mcpNew','新建令牌','plus','tight link')}</div>
 ${tokenRows||'<small>还没有令牌。每个 Agent 可以单独创建和停用令牌。</small>'}</div>`
}
function refreshMcp(){
 const top=$('.setbody')?.scrollTop||0
 render()
 settings('mcp')
 $('.setbody').scrollTop=top
}
function mcpAction(a,b,c,el){
 switch(a){
 case 'mcpNew':
  modal('新建演示令牌',`<div class="stack">${field('令牌名称','name','Agent '+(S.mcp.tokens.length+1)).replace('maxlength="180"','autofocus required maxlength="40"')}<small>仅用于区分接入端。所有令牌共用全局权限，可单独停用或撤销。</small></div>`,foot('创建'),420,'mcpNew')
  break
 case 'mcpCopy':{
  const input=$('.mcp-secret')
  if(!input)break
  input.select()
  if(navigator.clipboard?.writeText)navigator.clipboard.writeText(input.value).then(()=>toast('已复制演示令牌')).catch(()=>toast('请手动复制选中内容'))
  else toast('请手动复制选中内容')
  break}
 case 'mcpAddress':copyText('http://127.0.0.1:17890/mcp');break
 case 'mcpList':{
  const token=activeToken(b)
  if(!token){toast('服务或令牌未启用');break}
  const names=mcpTools()
  modal('可见工具 · '+names.length,`<div class="stack"><div class="row">${ic('key-round')}${esc(tokenLabel(token))}</div><small>模拟 tools/list 已成功返回，未打开连接或执行业务操作。</small>
  ${names.length?'<div class="mcp-list">'+names.map(name=>'<code>'+name+'</code>').join('')+'</div>':hint('当前没有可见工具，可在全局权限中调整。')}</div>`,
  btn('settings:mcp','返回设置','','edge')+btn('mcpTry:'+b,'模拟调用','','primary','',(!names.length?'disabled':'')),445)
  break}
 case 'mcpTry':agentDialog('',b);break
 case 'mcpRevoke':{
  const token=S.mcp.tokens.find(t=>t.id===b)
  if(!token)break
  ask('撤销令牌',tokenLabel(token)+' 将永久失效。停止该令牌的任务并释放后台会话，保留用户标签和其他令牌。',()=>{
   stopMcpTasks(r=>r.tokenId===b)
   S.mcp.tokens=S.mcp.tokens.filter(t=>t.id!==b)
   for(const w of S.windows)for(const t of w.tabs)if(t.tokenId===b){releaseAgent(t);if(t.guideWeb)t.revoked=true}
   refreshMcp()
  },'撤销令牌',true)
  break}
 default:return false
 }
 return true
}
function mcpSubmit(kind,f){
 if(kind!=='mcpNew')return false
 if(!f.name?.trim()){toast('请输入令牌名称');return true}
 const {token,secret}=newDemoToken(f.name)
 save()
 modal('已创建演示令牌',`<div class="stack"><b>${esc(token.name)}</b>
 <div class="row"><input class="mcp-secret grow mono" aria-label="演示令牌" value="${esc(secret)}" readonly>${ib('mcpCopy','copy','复制演示令牌')}</div>
 <small>原文仅在这里显示一次。演示令牌仅供原型使用，请勿放入提示词。</small></div>`,btn('settings:mcp','完成','','primary'),435)
 return true
}
function mcpChange(key,v,el){
 const [a,k]=key.split(':')
 if(a==='mcpService'){
  S.mcp.enabled=!!v
  if(!v)stopMcpTasks(()=>true)
 }else if(a==='mcpMode')applyPermissions({[k]:v})
 else if(a==='mcpToken'){
  const token=S.mcp.tokens.find(t=>t.id===k)
  if(token)token.enabled=!!v
  if(!v)stopMcpTasks(r=>r.tokenId===k)
 }else return false
 refreshMcp()
 return true
}
function allowed(t){
 if(!S.mcp.enabled||!t||!tabAvailable(t)||t.private||t.disconnected||t.restored||t.tunnelLost||t.guideLost||t.control||t.busy)return false
 if(S.settings[t.tool]?.agent!==1||t.rid&&!profile(t.rid))return false
 if(t.tool==='ssh')return t.kind==='local'||S.installed.ssh&&['term','sftp'].includes(t.kind)
 if(t.tool==='db')return S.installed.db&&['sql','table'].includes(t.kind)
 return t.tool==='web'&&t.kind==='web'
}
function savedTargets(mode){
 const items=S.profiles.filter(p=>S.installed[p.tool]&&['ssh','db'].includes(p.tool)&&S.settings[p.tool].agent===mode)
 if(S.settings.ssh.agent===mode)items.unshift({tool:'ssh',id:'local',name:'本地 Shell'})
 if(S.settings.web.agent===mode)S.web.book.forEach((url,i)=>items.push({tool:'web',id:'web'+i,name:pageName(url),url}))
 return items
}
const backgroundTargets=()=>savedTargets(2)
function sessionTab(p){
 if(p.id==='local')return localTab()
 if(p.tool==='ssh')return termTab(p.id,p.name)
 if(p.tool==='web')return {...webTab(),title:p.name,page:p.url,history:[p.url]}
 return {...queryTab(p.id,p.name+' · 查询'),ran:false,executed:''}
}
function sendAgent(id){
 if(!allowed(tid(id)))return toast('该标签暂不允许前台操作')
 agentDialog(id)
}
function agentDialog(target='',forcedTokenId=''){
 const tokens=S.mcp.tokens.filter(t=>t.enabled)
 if(!S.mcp.enabled||!tokens.length){
  modal('模拟调用',hint(!S.mcp.enabled?'启用 MCP 服务后即可模拟调用。':'请先创建或启用一个演示令牌。'),
  btn('settings:mcp','Agent 与 MCP','','edge')+btn('guide','接入引导','','primary'),405)
  return
 }
 const selected=forcedTokenId||activeToken(active()?.tokenId)?.id
 if(selected&&!activeToken(selected))return toast('令牌已停用或已撤销，请在全局设置中检查')
 const options=backgroundTargets().map(p=>['bg_'+p.id,'后台 · '+p.name+' · '+toolname(p.tool)])
 for(const [i,w] of S.windows.entries()){
  const name=ws(w)?.name||w.sampleLabel||'窗口 '+(i+1)
  for(const t of w.tabs.filter(allowed))options.push(['fg_'+t.id,'前台 · '+t.title+(t.stashed?'（暂存）':'')+' · '+name])
 }
 for(const p of savedTargets(1))options.push(['new_'+p.id,'前台新建 · '+p.name+' · '+toolname(p.tool)])
 if(target&&!options.some(([id])=>id==='fg_'+target))return toast('目标当前不可用，请重新选择')
 const initial=target?'fg_'+target:options[0]?.[0]
 modal('模拟调用',`<div class="stack">
 ${select('使用令牌','tokenId',opt(tokens.map(t=>[t.id,tokenLabel(t)]),selected||tokens[0].id))}
 ${options.length?select('操作目标','target',opt(options,initial))+field('任务说明','request',active()?.request||'查看运行状态')+
 '<small>已有标签保持原位，新标签在当前窗口打开。后台会话由所选令牌单独管理。</small>':hint(mcpTools().length?'当前没有可用目标。请先打开前台标签或添加后台可用的资源。':'当前权限下没有可见工具。')}
 </div>`,(mcpTools().includes('sftp_transfer')?btn('mcpTransfer','SFTP 传输','arrow-down-up','edge'):'')+btn('settings:mcp','全局权限','settings-2','edge')+spacer+(options.length?'<button type="submit" class="primary">模拟调用</button>':btn('dismiss','关闭','','edge')),465,'agent')
}
function submitAgent(f){
 const token=activeToken(f.tokenId)
 if(!token)return toast('服务或令牌未启用')
 const key=f.target||''
 const p=key.startsWith('bg_')?backgroundTargets().find(x=>x.id===key.slice(3)):null
 const fresh=key.startsWith('new_')?savedTargets(1).find(x=>x.id===key.slice(4)):null
 let t=key.startsWith('fg_')?S.windows.flatMap(w=>w.tabs).find(x=>x.id===key.slice(3)):null
 const resource=p||fresh,via=resource?.tool==='ssh'&&resource.id!=='local'?resource.id:resource?.via
 if(via&&sshIssue(via,!!p))return toast(sshIssue(via,!!p))
 if(fresh){
  if(fresh.via&&(!S.installed.ssh||!profile(fresh.via)))return toast('此连接需要有效的 SSH 隧道')
  t=sessionTab(fresh)
 }
 if(!p&&!allowed(t))return toast('目标不可用，请重新选择')
 if(p?.via&&sshIssue(p.via,true))return toast('后台连接所需的 SSH 隧道不可用')
 if(p?.auth==='键盘交互'||profile(p?.via)?.auth==='键盘交互')return toast('此连接需要交互认证，无法在后台使用')
 dismiss()
 if(fresh)add(t)
 if(t)t.control=token.name
 const label=p?.name||t.title
 const task=makeTask('agent',label,tokenLabel(token)+(p?' · 独立后台会话':' · 前台标签'),{
  tokenId:token.id,tool:(p||t).tool,rid:p?(p.url||p.id==='local'?undefined:p.id):t.rid,
  via:p?.via,extra:p&&(p.url||p.id==='local')?p:undefined,request:f.request,target:t?.id
 })
 tasksDialog()
 return task
}
function taskAct(action,id){
 const r=S.tasks.find(t=>t.id===id&&t.wid===rootId(win()));if(!r)return
 if(action==='taskdetail')return taskDetail(r)
 if(action==='stop'&&running(r)){
 const t=S.windows.flatMap(o=>o.tabs).find(t=>t.id===r.target)
 if(t)t.control=''
 r.state='已停止'
 }else if(action==='pause'&&r.kind!=='agent'&&running(r))r.state=r.state==='已暂停'?'运行中':'已暂停'
 else if(action==='rmtask'&&!running(r))S.tasks=S.tasks.filter(x=>x!==r)
 else if(action==='takeover'){
 let p=profile(r.rid)||r.extra
 if(!p||!running(r)||r.target||!activeToken(r.tokenId)||S.settings[r.tool].agent!==2)return toast('会话已结束')
 r.state='已接管';dismiss()
 const t=sessionTab(p)
 if(t.log)t.log.push({out:'已从后台接管。Agent 已停止操作。',ok:true})
 add(t);return toast('已接管，Agent 不再控制此会话')
 }
 render();if(D)tasksDialog()
}
