// Offline release fixtures only. The native client uses GitHub's releases/latest endpoint.
const releaseVersion='0.1.1',releaseRepo='jacketzc/Rainvora'
const updateCases=[
 ['ok','有新版本'],['latest','已是最新'],['none','无正式版'],['offline','网络不可用'],['limit','请求受限'],
 ['missing','缺少发行文件'],['download','下载中断'],['verify','校验失败'],
 ['switch','版本切换失败'],['migrate','数据迁移失败'],['start','启动检查失败']
]
const updatePlatforms=[['windows-x64','Windows x64'],['linux-amd64','Linux amd64']]
const currentPlatform=()=>/linux/i.test(navigator.platform||'')?'linux-amd64':'windows-x64'
const archiveFor=(version,os)=>'Rainvora-v'+version+'-'+os+'-full.'+(os==='windows-x64'?'zip':'tar.gz')
const installedParts=()=>Object.keys(componentNames).filter(bundled)
function releaseState(current,release,os){
 if(!release||release.draft||release.prerelease)return 'none'
 const pattern=/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/
 const tag=release.tag_name
 if(typeof tag!=='string'||!tag.startsWith('v')||!pattern.test(tag.slice(1))||!pattern.test(current))return 'invalid'
 const from=current.split('.').map(Number),to=tag.slice(1).split('.').map(Number)
 if(![...from,...to].every(Number.isSafeInteger))return 'invalid'
 const i=from.findIndex((n,i)=>to[i]!==n)
 if(i<0)return 'latest'
 if(to[i]<from[i])return 'older'
 const needed=[archiveFor(tag.slice(1),os),'SHA256SUMS','SHA256SUMS.sig']
 return Array.isArray(release.assets)&&needed.every(name=>release.assets.filter(a=>a?.name===name&&a.state==='uploaded').length===1)?'ok':'missing'
}
function sampleRelease(version,os,missing=false){
 const files=[archiveFor(version,os),'SHA256SUMS','SHA256SUMS.sig']
 return {tag_name:'v'+version,draft:false,prerelease:false,assets:files.slice(missing?1:0).map(name=>({name,state:'uploaded'}))}
}
let preparedUpdate,updateNotice='',checkTimer
function updateBadge(){
 const label=preparedUpdate?'重启更新':updateNotice
 return '<span class="update-badge">'+(label?btn('checkall',label,'download','blue'):'')+'</span>'
}
function showUpdateNotice(label){
 updateNotice=label
 for(const node of $$('.update-badge'))node.outerHTML=updateBadge()
}
function scheduleUpdateCheck(){
 clearTimeout(checkTimer)
 if(S.autoUpdateCheck===false)return
 checkTimer=setTimeout(()=>{
  if(appExited||S.autoUpdateCheck===false||preparedUpdate)return
  const os=currentPlatform()
  if(releaseState(S.versions.app,sampleRelease(releaseVersion,os),os)==='ok')showUpdateNotice('有新版本')
 },1500)
}
function updateSettings(){
 return line('启动时检查更新','仅检查 GitHub 正式版，下载前询问',toggle('autoUpdateCheck',S.autoUpdateCheck!==false,'启动时检查更新'))
}
function updates(stage='',os=currentPlatform()){
 if(preparedUpdate&&!stage)return preparedDialog()
 const current=S.versions.app
 const normal=releaseState(current,sampleRelease(releaseVersion,os),os)
 if(!stage)stage=normal==='ok'?'ok':'latest'
 const later=normal!=='ok'
 const version=stage==='latest'&&normal==='ok'?current:stage==='latest'?releaseVersion:later?current.replace(/\d+$/,n=>Number(n)+1):releaseVersion
 const info=sampleRelease(version,os,stage==='missing')
 const status=['none','offline','limit'].includes(stage)?stage:releaseState(current,info,os)
 const messages={
  latest:['已是最新版本','当前版本与 GitHub 最新正式版一致。'],
  none:['暂未找到正式版','仓库中没有可用的公开正式版，或暂时无法访问。'],
  offline:['无法连接 GitHub','请检查网络连接后重试。当前版本可继续使用。'],
  limit:['GitHub 请求受限','请稍后再试。当前版本可继续使用。'],
  missing:['缺少发行文件','未找到匹配的程序包或签名清单，已停止更新。'],
  invalid:['版本格式不受支持','未能识别版本号，已停止更新。'],
  older:['无需更新','本机版本较新，保留当前版本。']
 }
 const available=status==='ok'
 const [headline,detail]=messages[status]||['有新版本','改进 SQL 智能补全，修复窗口恢复问题。']
 const parts=installedParts().map(k=>'<span>'+componentNames[k]+'</span>'+(S.disabled[k]?'<small>（保持禁用）</small>':'')).join(' · ')
 const test=choose('update-stage',updateCases,stage,'更新场景')+choose('update-platform',updatePlatforms,os,'模拟平台')
 const primary=available?btn('updateall','下载更新','download','primary'):status==='latest'?btn('dismiss','完成','','primary'):btn('checkall','重新检查','refresh-cw','primary')
 modal('检查更新',`<div class="stack release">
 <div class="row gap">${trIcon('home',36)}<div class="col grow"><b>${headline}</b><small>Rainvora ${esc(S.bundle)} · v${esc(current)}${available?' → v'+esc(version):''}</small></div><small>GitHub · ${releaseRepo}</small></div>
 <div>${detail}</div>
 ${available?`<div class="release-files"><span>主程序与内置工具</span>${parts?' · '+parts:''}<small>${esc(archiveFor(version,os))}</small></div>`:''}
 <div class="row wrap release-sim"><small class="grow">离线模拟</small>${test}</div>
 </div>`,(status==='latest'?'':btn('dismiss',available?'稍后':'关闭','','edge'))+primary,488)
 D.updateStage=stage;D.planRelease=available?{stage,os,version,current,parts:installedParts().join(',')}:null
 D.updateOS=os
}
function downloadUpdate(plan){
 if(!plan)return
 modal('下载更新',`<div class="stack"><b>Rainvora v${esc(plan.version)}</b><progress class="release-progress" max="100" value="0"></progress><small id="update-step">正在下载发行包…</small></div>`,btn('dismiss','取消下载','','edge'),426)
 const view=D
 function advance(n){
  if(D!==view)return
  if(n===3&&plan.stage==='download')return finishUpdate(plan)
  if(n===5){
   if(plan.stage==='verify')return finishUpdate(plan)
   preparedUpdate=plan;showUpdateNotice('');return preparedDialog()
  }
  $('.release-progress').value=Math.min(n*25,100)
  if(n===4)$('#update-step').textContent='正在验证签名与 SHA-256…'
  setTimeout(()=>advance(n+1),230)
 }
 advance(0)
}
function preparedDialog(){
 if(!preparedUpdate)return
 modal('更新已就绪',`<div class="stack"><div class="row gap">${trIcon('home',32)}<div class="col"><b>Rainvora v${esc(preparedUpdate.version)}</b><small>签名与 SHA-256 已验证 · 离线模拟</small></div></div>
 <div>重启后更新主程序和所有已安装组件。可以稍后继续。</div></div>`,btn('dismiss','稍后','','edge')+btn('updaterestart','重启并更新','refresh-cw','primary'),442)
 D.ready=preparedUpdate
}
function beginUpdate(plan){
 if(!plan||plan!==preparedUpdate)return
 if(plan.current!==S.versions.app||plan.parts!==installedParts().join(',')){
  preparedUpdate=null;showUpdateNotice('');return modal('安装内容已变化','请重新检查更新。',btn('checkall','重新检查','','primary'))
 }
 const risks=allWindowRisks()
 if(!risks)return finishUpdate(plan)
 modal('更新前关闭检查',`<div class="stack">
 <div>重启会退出所有窗口，包括已隐藏的窗口。请先保存修改并处理未提交的事务。</div>
 <div class="update-risks scroll">${esc(risks)}</div>
 <small>演示只模拟重启，当前编辑、会话和任务都会保留。</small>
 </div>`,btn('dismiss','返回处理','','edge')+btn('updatecontinue','继续模拟','','primary'),496)
 D.pendingUpdate=plan
}
function finishUpdate(plan){
 const {stage,version}=plan
 preparedUpdate=null;showUpdateNotice('')
 const old='v'+S.versions.app
 const failed=updateCases.find(([k])=>k===stage)?.[1]
 const result=(title,detail,action)=>modal(title,`<div class="stack">
 <div class="row gap">${trIcon('home',32)}<div class="col"><b>Rainvora ${esc(S.bundle)}</b><small>v${esc(S.versions.app)} · 离线模拟</small></div></div>
 <div>${detail}</div></div>`,btn('dismiss',action?'关闭':'完成','',action?'edge':'primary')+action,450)
 if(stage==='download'||stage==='verify'){
  const reason=stage==='download'?'未下载完整安装包。':'校验未通过，已丢弃安装包。'
  return result(failed,reason+'当前版本和数据均未改变。',btn('checkall','重新检查','','primary'))
 }
 if(stage==='switch'||stage==='migrate'||stage==='start'){
  const data=stage==='switch'?'尚未迁移数据，继续使用当前数据库。':'数据库已还原到升级前的内部快照。'
  return result(failed+'，已回滚',`主程序和配套组件已恢复到 ${esc(old)}。${data}版本与数据匹配，已启动旧版。`,btn('checkall','重新检查','','primary'))
 }
 if(stage!=='ok'||!version||S.versions.app!==plan.current)return
 const versions={app:version}
 for(const k of tools)if(bundled(k))versions[k]=version
 S.versions=versions
 render()
 result('更新完成','主程序和组件已同步更新。启动检查通过，已清理旧版和快照。','')
}

// Isolated review windows exercise the existing layout, placeholder and save-as paths.
const recoveryLayouts=[
 ['recent','最近布局有效','使用最近布局','保留上次的标签和分屏。'],
 ['fixed','最近布局损坏','回退到固定布局','使用上次手动保存的标签。'],
 ['empty','两份布局均损坏','打开空工作空间','跳过布局，仍会检查编辑副本。']
]
function recoveryPreview(mode){
 const [,,label,desc]=recoveryLayouts.find(([k])=>k===mode)
 return `<div class="col"><b>${label}</b><small>${desc}${mode==='empty'?'':'缺失的连接保留占位。'}</small></div>`
}
function recoveryDialog(){
 modal('异常退出恢复',`<div class="stack">
 <div>上次意外退出时没有待完成的更新。仅恢复工作空间，不回滚数据库。</div>
 <label class="between wrap">模拟启动检查${choose('recovery-layout',recoveryLayouts,'recent','布局状态')}</label>
 <div class="recovery-summary">
 <div id="recovery-layout">${recoveryPreview('recent')}</div>
 <div class="col"><b>找到 2 份编辑草稿</b><small>远程 config.yml 和 SQL 草稿仅恢复为本地副本。不会连接服务器、写回文件或执行查询。</small></div>
 </div>
 <small>在新窗口中打开示例，保留现有工作空间。</small></div>`,foot('打开恢复示例'),470,'recovery-demo')
 D.recoveryMode='recent'
}
function openRecovery(mode){
 const key='recovery-'+mode
 const existing=S.windows.find(w=>w.sample===key)
 dismiss()
 if(existing){bring(existing);return render()}
 const source=blankWin('','edit')
 if(mode!=='empty'){
  source.tabs=[termTab('missing-recovery','归档服务器'),localTab()]
  if(mode==='recent'){
   source.tabs.push(webTab(1))
   makeSplit(source,source.tabs.slice(0,2).map(t=>t.id),['left','right'])
  }
 }
 const [w]=cleanScene([source],'')
 const draft=(file,body)=>({...docTab(file,''),body,dirty:true,fresh:true})
 w.tabs.push(draft('config.远程副本.yml',samples['config.yml'].replace('8080','8081')),draft('订单查询.恢复.sql',sqlSample))
 w.active=w.tabs.at(-2).id
 rememberSide(w,tid(w.active,w))
 w.sample=key;w.sampleLabel='恢复示例 · '+recoveryLayouts.find(([k])=>k===mode)[2]
 newWindow(w,false);render()
}
function updateAction(a,b,c,el,ev){
 switch(a){
 case 'checkall':updates();break
 case 'updateall':downloadUpdate(D?.planRelease);break
 case 'updaterestart':beginUpdate(D?.ready);break
 case 'updatecontinue':if(D?.pendingUpdate)finishUpdate(D.pendingUpdate);break
 case 'recovery':recoveryDialog();break
 default:return false
 }
 return true
}
function updateSubmit(form,f){
 if(form!=='recovery-demo')return false
 if(D?.recoveryMode)openRecovery(D.recoveryMode)
 return true
}
function updateChange(key,v,el){
 if(key==='update-stage'&&D?.updateStage){updates(v,D.updateOS);return true}
 if(key==='update-platform'&&D?.updateStage){updates(D.updateStage,v);return true}
 if(key==='autoUpdateCheck'){
  S.autoUpdateCheck=v;clearTimeout(checkTimer)
  if(v)scheduleUpdateCheck();else showUpdateNotice('')
  save();return true
 }
 if(key==='recovery-layout'&&D?.recoveryMode){
  D.recoveryMode=v;$('#recovery-layout').innerHTML=recoveryPreview(v);return true
 }
 return false
}
