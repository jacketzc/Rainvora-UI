// The selectors below are fixture references. No key files or secrets are read.
const sshKeys={
 dev:{algorithm:'Ed25519',fp:'DEMO-dev-P31x',pub:'ssh-ed25519 [demo-dev]'},
 build:{algorithm:'Ed25519',fp:'DEMO-build-Gw73',pub:'ssh-ed25519 [demo-build]'},
 ops:{algorithm:'RSA 3072',fp:'DEMO-ops-Bv26',pub:'ssh-rsa [demo-ops]'}
}
function sshSeed(){
 return {sshGroups:[],identities:[
  {id:'dev-key',name:'开发密钥',key:'dev',cert:''},
  {id:'build-cert',name:'构建服务器证书',key:'build',cert:'build'}
 ]}
}
const sshProfiles=()=>S.profiles.filter(p=>p.tool==='ssh')
const sshCategories=()=>[...new Set([...sshProfiles().map(p=>p.cat),...S.sshGroups])]
const sshIdentity=id=>S.identities.find(x=>x.id===id)
const linkedProfiles=id=>sshProfiles().filter(p=>p.identity_id===id)
function sshIssue(rid,background=false){
 return S.installed.ssh?sshRouteIssue(profile(rid),background):'请先启用 SSH 客户端'
}
function sshRouteIssue(p,background=false){
 const seen=new Set()
 while(p?.tool==='ssh'){
  if(seen.has(p.id))return '跳板机不能形成循环'
  seen.add(p.id)
  if(p.auth==='私钥'){
   const key=sshIdentity(p.identity_id)
   if(!key)return p.name+' 需要选择已保存的身份'
   if(!sshKeys[key.key]||key.cert&&key.cert!==key.key)return p.name+' 的证书与私钥不匹配'
  }
  if(background&&p.auth==='键盘交互')return p.name+' 需要键盘交互，无法在后台连接'
  if(!p.jump)return ''
  p=profile(p.jump)
 }
 return 'SSH 连接或跳板机缺失，请重新关联'
}
function profileBusy(id){
 // A session may also reach this profile through a database tunnel or jump host.
 const uses=rid=>{
  const seen=new Set()
  while(rid&&!seen.has(rid)){
   if(rid===id)return true
   seen.add(rid)
   const p=profile(rid)
   rid=p?.jump||p?.via
  }
  return false
 }
 const refers=x=>[x.rid,x.remote,x.via,x.srcRid,x.dstRid].some(uses)||x.guideMaps?.some(m=>uses(m.rid))
 return S.windows.some(w=>w.tabs.some(refers)||w.roots?.some(refers))||S.tasks.some(r=>running(r)&&refers(r))
}
function deleteProfile(id){
 if(profileBusy(id))return toast('请先关闭相关标签、移除已打开的目录并停止任务')
 const dependent=S.profiles.find(p=>p.jump===id||p.via===id)
 if(dependent)return toast('请先解除「'+dependent.name+'」的跳板机或 SSH 隧道关联')
 const warning=S.forwards.some(f=>f.rid===id)?'\n关联的端口映射将失效，重新指定连接后可用。':''
 ask('删除连接','移除全局示例连接「'+profile(id).name+'」？'+warning,()=>{
  endForResource(id)
  if(S.xfFavorites)delete S.xfFavorites[id]
  S.profiles=S.profiles.filter(p=>p.id!==id)
  render()
 },'删除',true)
}
function manageGroups(){
 const list=sshCategories().map((cat,i)=>line(cat||'未分组',sshProfiles().filter(p=>p.cat===cat).length+' 个连接',
  cat?ib('sshgroup:'+i,'pencil','重命名')+ib('sshungroup:'+i,'trash-2','移除分组'):'')).join('')
 modal('管理连接分组',list?'<div class="ssh-list">'+list+'</div>':'<small>暂无分组</small>',btn('sshgroup','新建分组','folder-plus','primary'),405)
}
function renameGroup(i,cat){
 const before=sshCategories()[i]
 if(cat&&cat!==before&&sshCategories().includes(cat)){manageGroups();return toast('已有同名分组')}
 if(before)sshProfiles().filter(p=>p.cat===before).forEach(p=>p.cat=cat)
 S.sshGroups=S.sshGroups.filter(x=>x!==before)
 if(cat)S.sshGroups.push(cat)
 render();manageGroups()
}
function identityList(){
 const list=S.identities.map(x=>line(x.name,(x.cert?'OpenSSH 用户证书':'私钥')+' · '+sshKeys[x.key].algorithm+' · '+linkedProfiles(x.id).length+' 个连接',
  btn('identity:'+x.id,'详情','','edge')+ib('keyedit:'+x.id,'pencil','更新身份')+ib('keydel:'+x.id,'trash-2','删除身份'))).join('')
 modal('身份与证书',list?'<div class="ssh-list">'+list+'</div>':'<small>暂无身份</small>',btn('keyedit','导入示例身份','plus','primary'))
}
function identityDetails(id){
 const x=sshIdentity(id),key=sshKeys[x.key]
 const info=[['算法',key.algorithm],['指纹','SHA256:'+key.fp],['公钥',key.pub],
  ...(x.cert?[['OpenSSH 用户证书',x.cert+'-cert.pub'],['有效期','2026-01-01 至 2028-12-31']]:[]),
  ['关联连接',linkedProfiles(id).map(p=>p.name).join('、')||'暂无']]
 modal(x.name,'<div class="ssh-meta">'+info.map(([k,v])=>'<small>'+k+'</small><span>'+esc(v)+'</span>').join('')+
  '</div><small>仅展示公钥信息。关联的示例私钥可随 Rainvora 清单加密导出。</small>',
  btn('identities','返回列表','','edge')+spacer+btn('keyedit:'+id,'更新身份','pencil','primary'))
}
function editIdentity(id){
 const x=sshIdentity(id)||{key:'ops',cert:''},keys=Object.keys(sshKeys)
 modal(id?'更新身份':'导入示例身份','<div class="stack">'+field('身份名称','name',x.name||'运维密钥')+
 select('示例私钥','key',opt(keys.map(k=>[k,k+' · '+sshKeys[k].algorithm]),x.key))+
 select('OpenSSH 用户证书','cert',opt([['','不使用'],...keys.map(k=>[k,k+'-cert.pub'])],x.cert))+
 '<small>证书需与同名私钥配套。仅可选择内置示例。</small></div>',foot(id?'保存':'导入',btn('identities','返回列表')),425,'keyedit:'+(id||''))
}
function saveIdentity(id,f){
 const name=f.name.trim()
 if(!name||S.identities.some(x=>x.name===name&&x.id!==id))return toast('请填写唯一的身份名称')
 if(!sshKeys[f.key]||f.cert&&f.cert!==f.key)return toast('请选择与证书配套的私钥')
 const x=sshIdentity(id),data={name,key:f.key,cert:f.cert}
 if(x){
  if((x.key!==f.key||x.cert!==f.cert)&&linkedProfiles(id).some(p=>profileBusy(p.id)))return toast('关联连接正在使用，暂时无法更换私钥或证书')
  Object.assign(x,data)
 }else S.identities.push({...data,id:uid()})
 render();identityList()
}
function removeIdentity(id){
 const linked=linkedProfiles(id)
 if(linked.length)return toast('请先在「'+linked[0].name+'」'+(linked.length>1?'等连接':'')+'中更换身份')
 ask('删除身份','移除「'+sshIdentity(id).name+'」？',()=>{
  S.identities=S.identities.filter(x=>x.id!==id)
  render();identityList()
 },'删除',true)
}
function importProfilesDialog(){
 modal('连接导入与导出',
  line('Xshell','内置会话示例',btn('sshimport:xshell','预览导入','upload','edge'))+
  line('Tabby','内置 SSH 配置示例',btn('sshimport:tabby','预览导入','upload','edge'))+
  line('Rainvora 清单','可选加密导出已保存的凭据',btn('importprof','导入','upload','edge')+btn('exportprof','导出','download','edge')))
}
function importSpecs(source){
 const tabby=source==='tabby',cat=tabby?'Tabby':'Xshell'
 const hosts=tabby?[['Build-02','build','ci'],['Stage-01','stage','test']]:[['Ubuntu-Dev','dev','dev'],['Gateway-02','gateway2','ops']]
 return hosts.map(([name,host,user])=>({name,host:host+'.example',user,port:22,cat,tool:'ssh',auth:'密码'}))
}
function previewProfiles(source){
 const rows=importSpecs(source)
 const list=rows.map((p,i)=>{
  const conflict=sshProfiles().some(x=>x.name===p.name)
  return '<label class="item"><input type="checkbox" name="include'+i+'" checked><span class="col grow"><b>'+p.name+'</b><small>'+p.user+'@'+p.host+' · '+p.port+'</small></span>'+(conflict?'<small class="amber">同名连接</small>':'')+'</label>'
 }).join('')
 modal('导入预览 · '+rows[0].cat,'<div class="stack"><div>'+list+'</div>'+
 select('同名连接','policy',opt([['skip','跳过'],['copy','保留两份 · 自动重命名']]))+
 '<small>仅导入内置示例到同名分组，不读取配置文件或凭据。</small></div>',foot('导入',btn('profiles','返回')),430,'sshimport:'+source)
}
function importExamples(source,f){
 let count=0,skipped=0
 importSpecs(source).forEach((p,i)=>{
  if(!f['include'+i])return
  const name=p.name
  let n=1
  while(sshProfiles().some(x=>x.name===p.name)){
   if(f.policy!=='copy'){skipped++;return}
   p.name=name+' ('+(++n)+')'
  }
  S.profiles.push({...p,id:uid()});count++
 })
 if(!count&&!skipped)return toast('请至少选择一个连接')
 dismiss();render();toast('已导入 '+count+' 个连接，跳过 '+skipped+' 个')
}
function sshAction(a,b,c,el){
 switch(a){
 case 'profiles':importProfilesDialog();break
 case 'sshimport':previewProfiles(b);break
 case 'profilecopy':{
  const p=profile(b)
  S.profiles.push({...p,id:uid(),backupId:undefined,savedPassword:false,name:p.name+' 副本'});render();break}
 case 'delprof':deleteProfile(b);break
 case 'testprof':{
  const [,tool,id]=D.form.split(':')
  const values=Object.fromEntries(new FormData($('#modal form')))
  $('#testresult').textContent=profileIssue({...values,id,tool})||'模拟连接成功 · 未发起网络请求'
  break}
 case 'sshgroups':manageGroups();break
 case 'sshgroup':askText(b?'重命名分组':'新建分组','分组名称',sshCategories()[b]||'',v=>renameGroup(b,v));break
 case 'sshungroup':ask('移除分组','「'+sshCategories()[b]+'」中的连接将移至未分组。',()=>renameGroup(b,''),'移除',true);break
 case 'identities':identityList();break
 case 'identity':identityDetails(b);break
 case 'keyedit':editIdentity(b);break
 case 'keydel':removeIdentity(b);break
 case 'shells':{
  const choices=['Bash','Zsh','Fish','PowerShell','CMD','Git Bash','WSL']
  modal('选择本地 Shell',choices.map(x=>btn('shellnew:'+x,x,'terminal','snav')).join('')+'<hr><small>仅模拟新终端，不检测或启动本机程序。</small>','',335)
  break}
 case 'shellnew':{
  const t=active()
  dismiss();add({...localTab(),shell:b,title:b,cwd:t?.kind==='local'?t.cwd:undefined})
  break}
 case 'reconnect':{
  const t=active(),reason=t?.kind==='term'&&sshIssue(t.rid)
  if(!reason)return false
  toast(reason);break}
 case 'ports':add(tab('ssh','ports','端口映射',{forRid:b}));break
 case 'forward':forwardDialog(b);break
 case 'fstart':runForward(b);break
 case 'fmore':{
  const task=S.tasks.find(r=>r.forward===b&&running(r))
  if(task&&task.wid!==rootId(win()))toast('请在启动规则的工作区操作')
  else pop(el,[task&&['flost:'+b,'模拟断线','unplug'],['fdel:'+b,'删除规则','trash-2',null,'red']])
  break}
 case 'flost':{
  const task=localTasks().find(r=>r.forward===b&&running(r))
  if(task){task.state='失败';render();toast('连接已断开。可手动重新启动映射。')}
  break}
 case 'fdel':ask('删除规则','相关模拟转发将停止。',()=>{
   S.forwards=S.forwards.filter(f=>f.id!==b)
   S.tasks.filter(r=>r.forward===b&&running(r)).forEach(r=>r.state='已停止')
   render()
  },'删除',true);break
 default:return false
 }
 return true
}
function sshChange(key,v){
 if(key==='sshAuth'){$('#ssh-key').hidden=v!=='私钥';$('#ssh-password').hidden=v!=='密码'}
 else if(key==='sshForward'){
  $('#fw-target').hidden=v==='SOCKS5'
  $('#forward-note').textContent=forwardNote(v)
 }else return false
 return true
}
function sshSubmit(form,f){
 const [kind,id]=form.split(':')
 if(kind==='forward')saveForward(id,f)
 else if(kind==='keyedit')saveIdentity(id,f)
 else if(kind==='sshimport')importExamples(id,f)
 else return false
 return true
}
