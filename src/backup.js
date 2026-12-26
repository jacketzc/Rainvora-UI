// Offline review format. Only fixture IDs and booleans represent credentials.
// Keep this envelope separate from SSH lists and from the product's future age archive.
const backupHeader={format:'rainvora-ui-backup',format_version:1}
const backupGroups=[['password','已保存的密码'],['key','私钥'],['cert','用户证书'],['passphrase','密钥口令']]
const backupKinds={ssh:['term','local','sftp','ports'],edit:['doc'],db:['sql','table','design'],web:['web']}
const backupId=x=>x.backupId||x.id
function backupCheck(ok){if(!ok)throw Error('无效的备份内容')}
function backupText(v,blank=false){
 backupCheck(typeof v==='string'&&(blank||v.trim())&&v.length<=512&&!/[\x00-\x1f]/.test(v))
 return v
}
function backupAddress(value){
 const address=String(value||'').replace(/^https?:\/\//i,'').split(/[?#]/)[0]
 return /^[\w.-]+(?::\d+)?(?:\/[^@\s]*)?$/.test(address)&&address.length<=512?address:''
}
function backupPrefs(s){
 // Never include permission, service, token or installation settings.
 function one(v,values){backupCheck(values.includes(v));return v}
 const font=n=>one(n,[12,13,14,15,16,18,20]),{ssh,edit,db,web}=s.settings
 backupCheck(Number.isInteger(s.scale)&&s.scale>=85&&s.scale<=150&&s.scale%5===0)
 return {theme:one(s.theme,['bright','light','dark','darker']),density:one(s.density,['normal','dense']),
  ...(s.language===undefined?{}:{language:one(s.language,['system','zh-CN','en'])}),
  ...(s.closeToTray===undefined?{}:{closeToTray:one(s.closeToTray,[true,false])}),
  scale:s.scale,boot:one(s.boot,['home','restore','tool']),defaultTool:one(s.defaultTool,tools),
  sort:one(s.sort,['recent','name']),wsView:s.wsView==='list'?'list':'grid',
  settings:{ssh:{font:font(ssh.font),cursor:one(ssh.cursor,['块状','竖线','下划线']),doubleClick:one(ssh.doubleClick,['edit','transfer'])},
   edit:{font:font(edit.font),wrap:!!edit.wrap,nums:!!edit.nums,autosave:!!edit.autosave},
   db:{font:font(db.font),rows:one(db.rows,[8,12,20,50]),readonly:!!db.readonly},
   web:{font:one(web.font,[80,90,100,110,125,150])}}}
}
function backupScene(scene,ref){
 return scene.map(w=>{
  const tabs=w.tabs.filter(t=>!t.private&&!t.guideWeb&&!t.source&&!t.fresh&&backupKinds[t.tool]?.includes(t.kind)).map(t=>{
   const row={id:t.id,kind:t.kind,tool:t.tool,pinned:!!t.pinned,stashed:!!t.stashed}
   if(t.kind==='web')row.page=backupAddress(t.page)||'portal.example'
   else row.title=t.kind==='sql'&&/\.sql$/i.test(t.title)?'SQL 查询':t.title
   if(t.kind==='doc')Object.assign(row,{file:t.file,remote:ref(t.remote)})
   if(t.kind==='sftp')row.srcRid=ref(t.srcRid)
   if(t.tool==='db')row.table=t.table
   if(t.kind==='table'&&t.panel==='ddl')row.panel='ddl'
   if(t.kind==='table'&&t.panel==='ddl')row.panel='ddl'
   if(t.rid)row.rid=ref(t.rid)
   return row
  })
  const splits=w.splits.filter(g=>g.cells.every(c=>tabs.some(t=>t.id===c.id))).map(g=>({
   color:g.color,name:g.name,fold:!!g.fold,last:g.last,cells:g.cells.map(({id,pos})=>({id,pos}))
  }))
  return {tabs,splits,tool:w.tool,active:w.active||w.lastActive,maxPane:w.maxPane,child:!!w.child,
   roots:(w.roots||[]).filter(r=>!r.source).map(r=>({path:r.path,rid:ref(r.rid)}))}
 })
}
function makeBackup(opts={}){
 const ref=id=>id?backupId(profile(id)||{id:'unknown'}):''
 const identities=opts.key?S.identities.map(x=>{
  const row={id:backupId(x),name:x.name,key:x.key}
  if(opts.cert&&x.cert)row.cert=x.cert
  if(opts.passphrase&&(x.passphrase??x.key==='build'))row.passphrase=true
  return row
 }):[]
 const profiles=S.profiles.map(p=>{
  const row={id:backupId(p),name:p.name,tool:p.tool,cat:p.cat||'',host:p.host,user:p.user||'',port:p.port}
  if(p.tool==='ssh'){
   row.auth=p.auth||'密码';row.jump=ref(p.jump)
   if(opts.key&&row.auth==='私钥'&&sshIdentity(p.identity_id))row.identity_id=backupId(sshIdentity(p.identity_id))
  }else Object.assign(row,{engine:p.engine,via:ref(p.via)})
  if(opts.password&&p.savedPassword===true)row.savedPassword=true
  return row
 })
 return {...backupHeader,prefs:backupPrefs(S),profiles,identities,groups:sshCategories().filter(Boolean),
  forwards:S.forwards.map(f=>({id:backupId(f),name:f.name,rid:ref(f.rid),type:f.type,local:f.local,remote:f.remote})),
  bookmarks:[...new Set(S.web.book.map(backupAddress).filter(Boolean))],
  workspaces:S.workspaces.map(x=>({id:backupId(x),name:x.name,ico:x.ico,color:x.color,star:!!x.star,
   fixed:backupScene(x.fixed,ref),live:backupScene(x.live,ref)}))}
}
function backupRows(rows){
 backupCheck(Array.isArray(rows)&&rows.length<=2000)
 const ids=new Set()
 for(const x of rows){
  backupCheck(typeof x.id==='string'&&/^[\w-]{1,80}$/.test(x.id)&&!ids.has(x.id))
  ids.add(x.id)
 }
 return rows
}
function backupWindows(scene,wid,ref,profiles){
 backupCheck(Array.isArray(scene)&&scene.length>0&&scene.length<=64)
 return scene.map((v,i)=>{
  const w=blankWin(wid,tools.includes(v.tool)?v.tool:'home'),ids=new Map()
  w.child=!!i;w.roots=v.roots.map(r=>{
   backupCheck(typeof r.path==='string'&&(!r.path||validSamplePath(r.path)))
   return {path:r.path,rid:r.rid?ref(r.rid):''}
  })
  for(const raw of backupRows(v.tabs)){
   backupCheck(tools.includes(raw.tool)&&backupKinds[raw.tool].includes(raw.kind))
   const t=tab(raw.tool,raw.kind,'',{pinned:!!raw.pinned,stashed:!!raw.stashed})
   if(t.tool==='web'){
    t.page=backupAddress(raw.page)||'portal.example';t.title=pageName(t.page);t.history=[t.page];t.index=0
   }else t.title=backupText(raw.title)
   if(['term','sftp','sql','table','design'].includes(t.kind))t.rid=ref(raw.rid,t.tool)
   if(t.kind==='sftp'&&raw.srcRid)t.srcRid=ref(raw.srcRid)
   if(t.kind==='doc'){
    t.file=backupText(raw.file);backupCheck(validSamplePath(t.file));t.remote=raw.remote?ref(raw.remote):''
    const p=t.remote&&profiles.find(p=>p.id===t.remote)
    if(p)t.endpoint=[p.host,String(p.port),p.user].join('\n')
    t.body=t.original=''
   }
   if(t.tool==='db'){
    t.table=hasKey(S.schema,raw.table)?String(raw.table):'orders';t.sql=''
    if(t.kind==='table'&&raw.panel==='ddl')t.panel='ddl'
    if(t.kind==='design')resetDesign(t)
   }
   ids.set(raw.id,t.id);w.tabs.push(t)
  }
  for(const g of v.splits){
   backupCheck(g.cells.every(c=>typeof c.pos==='string'&&hasKey(slots,c.pos)))
   const group=makeSplit(w,g.cells.map(c=>ids.get(c.id)),g.cells.map(c=>c.pos))
   backupCheck(group)
   if(splitTints.includes(g.color))group.color=g.color
   group.name=backupText(g.name||'',true).slice(0,48);group.fold=!!g.fold
   if(group.cells.some(c=>c.id===ids.get(g.last)))group.last=ids.get(g.last)
  }
  setFocus(w,ids.get(v.active)||w.tabs[0]?.id)
  if(w.active)rememberSide(w,active(w))
  if(ids.has(v.maxPane)&&splitOf(w,ids.get(v.maxPane)))w.maxPane=ids.get(v.maxPane)
  return w
 })
}
function checkBackupHeader(data){
 backupCheck(data?.format===backupHeader.format&&data.format_version===backupHeader.format_version)
}
function backupTarget(p){return JSON.stringify([p.tool,p.engine,p.host,p.port,p.user||'',p.auth||(p.tool==='ssh'?'密码':'')])}
function planBackup(data,policy='skip',settings=false,secrets=false){
 checkBackupHeader(data)
 backupCheck(['skip','copy','replace'].includes(policy))
 const prefs=backupPrefs(data.prefs),next={...S},added={ssh:0,db:0,web:0},details=[]
 const address=p=>(p.user?p.user+'@':'')+p.host+(p.port?':'+p.port:'')
 let conflicts=0,skipped=0,blocked=0,missing=0,detached=0,replaced=0,created=0
 if(settings){
  Object.assign(next,prefs)
  for(const k of tools)next.settings[k]={...S.settings[k],...prefs.settings[k]}
  if(!toolAvailable(next.defaultTool))next.defaultTool=S.defaultTool
 }
 // Duplicate identity is the persistent source ID. A name clash only gets a unique label.
 function merge(key,rows,busy){
  const old=S[key],names=new Set(old.map(x=>x.name)),map=new Map()
  next[key]=old.slice()
  for(const raw of backupRows(rows)){
   const prev=old.find(x=>backupId(x)===raw.id),copy=!!prev&&policy==='copy'
   const locked=!!prev&&policy==='replace'&&busy(prev)
   const skip=!!prev&&(policy==='skip'||locked)
   if(prev)conflicts++
   if(locked)blocked++
   const id=prev&&!copy?prev.id:uid(),name=backupText(raw.name)
   let label=name,n=2
   if(!skip&&(!prev||copy||name!==prev.name)){
    while(names.has(label))label=name+' ('+(n++)+')'
    names.add(label)
   }
   const row={id,name:label,backupId:copy?id:raw.id}
   if(skip)skipped++
   else if(prev&&!copy){next[key][old.indexOf(prev)]=row;replaced++}
   else{next[key].push(row);created++}
   const before=key==='profiles'&&prev&&address(prev)!==address(raw)?address(prev)+' → ':''
   const detail=[key==='profiles'?label+' · '+before+address(raw):label,locked?'使用中，跳过':skip?'跳过':copy?'副本':prev?'覆盖':'新增']
   details.push(detail)
   map.set(raw.id,{raw,row,prev,skip,copy,detail})
  }
  return map
 }
 const identities=merge('identities',secrets?data.identities:[],x=>linkedProfiles(x.id).some(p=>profileBusy(p.id)))
 for(const x of backupRows(data.identities)){
  backupCheck(hasKey(sshKeys,x.key)&&typeof x.key==='string'&&(!x.cert||x.cert===x.key))
  if(secrets)Object.assign(identities.get(x.id).row,{key:x.key,cert:x.cert||'',passphrase:x.passphrase===true})
 }
 const profiles=merge('profiles',data.profiles,x=>profileBusy(x.id))
 function ref(id,k='ssh'){
  const entry=profiles.get(id)
  if(entry?.raw.tool===k&&(!entry.skip||backupTarget(entry.raw)===backupTarget(entry.prev)))return entry.row.id
  missing++;return 'unknown'
 }
 for(const {raw:p,row,prev,skip,copy,detail} of profiles.values()){
  const start=missing
  backupCheck(['ssh','db'].includes(p.tool)&&(!prev||prev.tool===p.tool))
  const ssh=p.tool==='ssh',sqlite=!ssh&&p.engine==='SQLite'
  backupCheck(sqlite||validPort(p.port))
  Object.assign(row,{tool:p.tool,host:backupText(p.host),user:backupText(p.user||'',!ssh),cat:backupText(p.cat||'',true)})
  if(!sqlite)row.port=+p.port
  if(ssh){
   backupCheck(['密码','私钥','SSH Agent','键盘交互'].includes(p.auth))
   row.auth=p.auth;row.jump=p.jump?ref(p.jump):''
  }else{
   backupCheck(['PostgreSQL','MySQL','MariaDB','SQLite'].includes(p.engine))
   row.engine=p.engine;row.via=p.via?ref(p.via):''
  }
  if(skip){missing=start;continue}
  if(!prev||copy)added[p.tool]++
  const retain=prev&&!copy&&backupTarget(row)===backupTarget(prev)
  if(!retain&&prev&&!copy&&(prev.savedPassword||prev.identity_id))detached++
  if(row.auth==='私钥'){
   const identity=identities.get(p.identity_id)
   if(identity&&(!identity.skip||identity.prev.key===identity.raw.key))row.identity_id=identity.row.id
   else if(retain&&!identity&&prev.identity_id)row.identity_id=prev.identity_id
   if(!row.identity_id)missing++
  }else if(!sqlite&&(!ssh||row.auth==='密码')){
   if(secrets&&p.savedPassword===true||retain&&prev.savedPassword)row.savedPassword=true
   else missing++
  }
  if(missing>start)detail[1]+=' · 待补充'
 }
 const hops=new Map(next.profiles.map(p=>[p.id,p.jump]))
 for(const id of hops.keys()){
  const seen=new Set()
  for(let p=id;p;p=hops.get(p)){backupCheck(!seen.has(p));seen.add(p)}
 }
 const forwards=merge('forwards',data.forwards,f=>S.tasks.some(t=>t.forward===f.id&&running(t)))
 for(const {raw:f,row,skip} of forwards.values()){
  backupCheck(['本地转发','远程转发','SOCKS5'].includes(f.type)&&validPort(f.local))
  if(f.type!=='SOCKS5')backupCheck(/^(?:[\w.-]+|\[[\da-f:]+\]):\d+$/i.test(f.remote)&&validPort(f.remote.split(':').pop()))
  Object.assign(row,{rid:skip?'':ref(f.rid),type:f.type,local:String(+f.local),remote:f.type==='SOCKS5'?'':backupText(f.remote)})
 }
 const workspaces=merge('workspaces',data.workspaces,x=>S.windows.some(w=>w.wid===x.id))
 for(const {raw:x,row,skip} of workspaces.values()){
  backupCheck(colors.includes(x.color)&&wsIcons.includes(x.ico))
  const start=missing
  Object.assign(row,{color:x.color,ico:x.ico,star:!!x.star,last:'已导入',
   fixed:backupWindows(x.fixed,row.id,ref,next.profiles),live:backupWindows(x.live,row.id,ref,next.profiles)})
  if(skip)missing=start
 }
 const known=new Set(sshCategories()),bookmarks=new Set(S.web.book.map(backupAddress))
 next.sshGroups=S.sshGroups.slice()
 for(const name of data.groups){
  if(known.has(backupText(name)))continue
  known.add(name);next.sshGroups.push(name);details.push(['分组 · '+name,'新增']);created++
 }
 next.web={...S.web,book:S.web.book.slice()}
 for(const url of data.bookmarks){
  backupCheck(url&&backupAddress(url)===url)
  if(!bookmarks.has(url)){bookmarks.add(url);next.web.book.push(url);added.web++;created++;details.push(['书签 · '+url,'新增'])}
 }
 return {next,added,details,conflicts,skipped,blocked,missing,detached,replaced,created}
}
const backupExclusions='不含 MCP 服务、令牌和权限，网页登录与信任、历史记录、任务、日志、草稿、用户文件、数据库内容或程序组件。'
function backupDialog(){
 modal('配置备份与恢复',`<div class="stack">
  <div>${line('导出配置','使用独立密码加密 .rainvora 文件',btn('backupExport','导出备份','download','edge'))}
  ${line('恢复配置','先解锁并预览，确认后再导入',btn('backupOpen','选择备份','folder-open','primary'))}</div>
  <small>${backupExclusions}</small>
  ${hint('仅供原型评审，使用示例配置与临时密码。模拟格式与正式版计划采用的 age 格式不兼容。')}
 </div>`,btn('backupExample','预览内置示例','eye')+spacer+btn('dismiss','完成','','edge'),478)
}
function backupSummary(data){
 const ssh=data.profiles.filter(p=>p.tool==='ssh')
 return `<div class="backup-summary">
  <span>${ic('layers')}偏好与 ${data.workspaces.length} 个工作空间</span><span>${ic('bookmark')}${data.bookmarks.length} 个书签</span>
  <span>${ic('terminal')}${ssh.length} 个 SSH 连接 · ${data.groups.length} 个分组</span><span>${ic('database')}${data.profiles.length-ssh.length} 个数据库连接</span>
  <span>${ic('network')}${ssh.filter(p=>p.jump).length} 个跳板关联 · ${data.forwards.length} 条端口映射</span><span>${ic('columns-2')}固定布局与最近布局</span></div>`
}
function exportBackup(){
 modal('导出配置备份',`<div class="stack">${backupSummary(makeBackup())}<small>${backupExclusions}</small>
  <div><b>携带示例凭据</b><div class="backup-checks">${backupGroups.map(([id,label],i)=>
   `<label class="row"><input type="checkbox" name="${id}" ${i>1?'disabled':''} ${id==='key'?'data-change="backupKey"':''}>${label}</label>`).join('')}</div>
   <small>默认不携带。选择私钥后可分别勾选配套证书和密钥口令。</small></div>
  <div class="two">${archiveField('独立备份密码','pass')}${archiveField('确认密码','again')}</div>
  <small>整份备份都会加密。请用临时测试密码，遗失后无法解锁。</small>${archiveMessage}
 </div>`,foot('加密导出',btn('backup','返回')),530,'backupExport')
}
function readBackup(data){
 checkBackupHeader(data)
 backupCheck(data.encrypted===true&&[data.salt,data.iv,data.content].every(v=>typeof v==='string'&&v))
 modal('解锁配置备份',`<div class="stack"><small>仅接受原型导出的 .rainvora 文件，解锁后可预览配置变更。</small>
  ${archiveField('独立备份密码','pass',true)}${archiveMessage}</div>`,foot('解锁并预览',btn('backup','返回')),415,'backupUnlock')
 D.archive=data
}
async function backupCrypt(form,f){
 const dialog=D,unlock=form==='backupUnlock'
 if(dialog.busy)return
 if(!f.pass?.trim())return archiveWarn('请输入独立备份密码。','pass')
 if(!unlock&&f.pass!==f.again)return archiveWarn('两次密码不一致。','again')
 if(!globalThis.crypto?.subtle)return archiveWarn('此环境不支持加密，请用桌面浏览器打开本地 HTML。')
 dialog.busy=true
 const fields=$$('#modal input,#modal [type=submit]')
 fields.forEach(el=>el.disabled=true)
 try{
  if(unlock){
   const pack=await unlockBundle(dialog.archive,f.pass)
   if(D===dialog)previewBackup(pack)
  }else{
   const {salt,iv,content}=await lockBundle(makeBackup(f),f.pass)
   if(D!==dialog)return
   const text=JSON.stringify({...backupHeader,encrypted:true,salt,iv,content})
   if(new Blob([text]).size>1e6)throw Error()
   download('Rainvora-UI.rainvora',text,'application/json')
   dismiss();toast('已请求下载加密配置备份')
  }
 }catch{
  if(D!==dialog)return
  dialog.busy=false
  fields.forEach(el=>{el.disabled=false;if(el.type==='password')el.value=''})
  if(!unlock)backupChange('backupKey',!!f.key)
  archiveWarn(unlock?'密码错误、版本不兼容或文件损坏，未导入配置。':'无法导出，请检查配置大小与浏览器支持。','pass')
 }
}
function previewBackup(data,example=false){
 const plan=planBackup(data)
 const counts=[data.profiles.filter(p=>p.savedPassword===true).length,data.identities.length,
  data.identities.filter(x=>x.cert).length,data.identities.filter(x=>x.passphrase===true).length]
 const secrets=counts.map((n,i)=>n&&backupGroups[i][1]+' × '+n).filter(Boolean).join('、')
 modal(example?'预览配置备份 · 内置示例':'预览配置备份',`<div class="stack">
  ${backupSummary(data)}
  <div class="between wrap"><b id="backupConflicts"></b>${choose('backupPolicy',[['skip','跳过重复项'],['copy','另存副本'],['replace','覆盖重复项']],'skip','重复项处理')}</div>
  <small>按资源标识识别，重名自动编号。相同书签与分组合并。</small>
  <div><label class="row"><input type="checkbox" name="prefs" data-change="backupPrefs">恢复外观、启动和工具偏好</label>
   ${secrets?`<label class="row"><input type="checkbox" name="secrets" data-change="backupSecrets">恢复示例凭据</label><small>${secrets}</small>`:'<small>未携带凭据，新增连接需补充认证信息。</small>'}</div>
  <div id="backupImpact" class="stack" aria-live="polite"></div>
  <small>仅写入配置，不会安装或启用组件、授权、连接服务器或启动映射。</small>
  ${archiveMessage}</div>`,foot('确认导入',`<label class="row muted"><input name="fail" type="checkbox">模拟提交失败</label>`),552,'backupImport')
 Object.assign(D,{data,policy:'skip',prefs:false,secrets:false})
 showBackupImpact(plan)
}
function showBackupImpact(plan){
 const {added,created,skipped,blocked,missing,detached,replaced,details}=plan
 $('#backupConflicts').textContent=plan.conflicts+' 个重复项'
 const range=['ssh','db','web'].map(k=>toolname(k)+' +'+added[k]+'（'+(!S.installed[k]?'未启用':['不可见','前台','后台'][S.settings[k].agent])+'）').join(' · ')
 $('#backupImpact').innerHTML=`<details class="backup-list"><summary>新增 ${created} · 跳过 ${skipped} · 覆盖 ${replaced}　查看明细</summary>
  <div class="scroll">${details.map(([name,result])=>`<div class="row"><span class="truncate grow" title="${esc(name)}">${esc(name)}</span><small>${result}</small></div>`).join('')}</div></details>
  ${blocked?`<small>${blocked} 个使用中的配置不会覆盖。</small>`:''}
  ${missing||detached?`<small class="amber">凭据或关联待补充 ${missing} 项。${detached?'目标变更，将解除 '+detached+' 个旧凭据关联。':''}</small>`:''}
  ${hint('MCP 全局权限保持不变。新增资源沿用当前权限。<br>'+range+'<br>服务当前'+(S.mcp.enabled?'已开启':'已关闭')+'，所有令牌共用权限。')}
  ${replaced?`<label class="row"><input name="replace" type="checkbox">确认覆盖上述 ${replaced} 个配置</label>`:''}`
}
function backupChange(key,v,el){
 if(key==='backupKey'){
  for(const input of $$('#modal [name=cert],#modal [name=passphrase]')){input.disabled=!v;if(!v)input.checked=false}
 }else if(['backupPolicy','backupPrefs','backupSecrets'].includes(key)&&D?.form==='backupImport'){
  if(key==='backupPolicy')D.policy=v
  else D[el.name]=v
  $('#archiveIssue').hidden=true
  try{showBackupImpact(planBackup(D.data,D.policy,D.prefs,D.secrets))}
  catch{archiveWarn('配置存在无效引用，请检查跳板关联或选择其他处理方式。')}
 }else return false
 return true
}
function backupSubmit(form,f){
 if(!['backupExport','backupUnlock','backupImport'].includes(form))return false
 if(D?.form!==form)return true
 if(form!=='backupImport'){backupCrypt(form,f);return true}
 try{
  const plan=planBackup(D.data,D.policy,D.prefs,D.secrets)
  if(plan.replaced&&!f.replace){archiveWarn('请先确认覆盖重复配置。');return true}
  if(f.fail)throw Error()
  if(!plan.created&&!plan.replaced&&!D.prefs){dismiss();toast('没有新增项，已保留原配置');return true}
  persist(key,plan.next)
  if(!storageOK)throw Error()
  S=plan.next
 }catch{archiveWarn('提交失败，原配置已保留。请检查关联或存储空间后重试。');return true}
 dismiss();render(false);toast('配置已导入，未启动任何连接')
 return true
}
function backupAction(a,b,c,el,ev){
 switch(a){
 case 'backup':backupDialog();break
 case 'backupOpen':pickFile('backup');break
 case 'backupExport':exportBackup();break
 case 'backupExample':{
  const data=makeBackup({password:true,key:true,cert:true,passphrase:true})
  const p=data.profiles.find(p=>p.tool==='ssh'&&p.identity_id)
  if(p){p.host='ssh-preview.example';delete p.identity_id}
  if(!data.profiles.some(p=>p.id==='preview-host'))data.profiles.push({id:'preview-host',name:'Review-01',tool:'ssh',host:'review.example',user:'demo',port:22,auth:'密码',cat:'验收'})
  if(!data.profiles.some(p=>p.id==='preview-db'))data.profiles.push({id:'preview-db',name:'Review-DB',tool:'db',host:'db-review.example',user:'demo',port:5432,engine:'PostgreSQL',via:'preview-host',cat:'验收'})
  if(!data.groups.includes('验收'))data.groups.push('验收')
  if(!data.bookmarks.includes('docs.example/releases'))data.bookmarks.push('docs.example/releases')
  previewBackup(data,true);break
 }
 default:return false
 }
 return true
}

