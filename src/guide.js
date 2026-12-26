// The temporary guide owns no workspace cells. Commit only the chosen work tab.
let G=null
const mcpLocalPort=17890
const loopback=port=>'127.0.0.1:'+port
const guideBtn=(a,title,cl='primary',icon='')=>btn('g:'+a,title,icon,cl)
const optionRow=(a,title,desc,i)=>`<button class="gchoice" data-a="g:${a}">${i}<span class="grow col"><b>${title}</b><small>${desc}</small></span>${ic('chevron-right')}</button>`
const gTitle=(title,text)=>'<div class="gheading"><h1>'+title+'</h1><p>'+text+'</p></div>'
function startGuide(first=false){
 dismiss()
 G={step:first?'intro':'location',remote:false,mode:'cli',sshId:'',host:'dev.example',user:'dev',port:'22',name:'开发服务器',
  caller:'service',site:'http://127.0.0.1:3000',direct:false,mcpPort:'17890',webPort:'13000',maps:[],log:[],outcome:'ok',pick:'new',
  perms:Object.fromEntries(['ssh','web','db'].map(k=>[k,S.settings[k].agent]))}
 $('#desktop').inert=true;$('#tray').inert=true
 drawGuide()
}
function closeGuide(keep=false){
 const g=G
 if(!g)return
 S.guideSeen=true
 G=null
 $('#guide').innerHTML=''
 $('#desktop').inert=false;$('#tray').inert=false
 if(!keep){if(g.ssh||g.token)render();else save();return}
 const t=g.mode==='web'?{...webTab(),guideWeb:true,page:g.openUrl,history:[g.openUrl],title:'Agent 网页'}:g.remote?termTab(g.ssh.id,g.ssh.name):localTab()
 if(t.log){t.cleared=true;t.log=[...g.log,{out:'[模拟] '+g.token.name+' · MCP 接入验证通过',ok:true}]}
 t.tokenId=g.token.id
 if(g.maps.length)t.guideMaps=g.maps
 add(t)
}
function guideGo(step){
 G.error=''
 G.step=step
 drawGuide()
}
function guideAlert(message){
 G.error=message
 const box=$('#guide .gerror')
 if(box){box.textContent=message;box.hidden=false;box.scrollIntoView({block:'nearest'})}
}
function guideFields(){
 const fields={}
 for(const el of $$('#guide [name]'))fields[el.name]=el.type==='checkbox'?el.checked:String(el.value??'').trim()
 return fields
}
function readGuide(){
 const g=G,fields=guideFields()
 for(const k of Object.keys(fields)){
  if(['ssh','web','db'].includes(k))g.perms[k]=+fields[k]
  else if(['host','user','name','port','site','caller','direct','mcpPort','webPort','outcome','pick','tokenName','draft','sshId','sshResult','bindResult','webReady'].includes(k))g[k]=fields[k]
 }
}
function guideChange(el){
 if(!G)return
 readGuide()
 if(['caller','direct','pick','sshId','webReady'].includes(el.name)){G.error='';drawGuide()}
}
function guideKey(e,k){
 if(k==='escape'){e.preventDefault();guideAction('cancel');return}
 if(k==='enter'&&e.target.tagName==='INPUT'){
  e.preventDefault()
  if(e.target.name==='draft')return guideAction('run')
  const a=({ssh:'connect',route:'route',access:'authorize'})[G.step]
  if(a)guideAction(a)
 }
}
const guideType=()=>optionRow('cli','命令行 CLI',G.remote?'在 SSH 终端中打开 Agent':'在本地 Shell 中打开 Agent',tabIcon({kind:G.remote?'term':'local',tool:'ssh'},21))+optionRow('web','网页','用轻量浏览器打开 Agent 服务',moduleMark('web',21))
function compactGuide(){
 let html
 if(G.step==='intro')html=`<div class="gbrand">${trIcon('home',35)}<span class="rv-wordmark">Rainvora</span></div>
 ${gTitle('要接入 Agent 吗？','连接终端或网页中的 Agent，自行选择它可以使用的工具。')}
 <div class="gline"><small>也可以稍后从工作空间接入</small><div class="row">${guideBtn('skip','跳过','')}${guideBtn('start','开始接入')}</div></div>`
 else{
  const where=G.step==='location'
  html=`<div class="between"><div class="row">${where?trIcon('home',22):ib('g:back','arrow-left','上一步')}<b>接入 Agent</b></div>${ib('g:cancel','x','退出引导')}</div>
   ${gTitle(where?'Agent 在哪里运行？':'如何打开本机 Agent？',where?'选择运行 Agent 的设备。':'接入时会临时分屏，原来的标签和布局会保留。')}
   <div class="gchoices">${where?optionRow('local','本机','在这台电脑上运行',ic('monitor',20))+optionRow('remote','远程服务器',S.installed.ssh?'先通过 SSH 连接服务器':'需要先启用 SSH 组件',ic('server',20)):guideType()}</div>
   ${G.needSSH?'<div class="gline"><small>本机接入仍可使用</small>'+guideBtn('components','打开工具中心','edge')+'</div>':''}`
 }
 return '<section class="gcompact dialog">'+html+'</section>'
}
function guideSshForm(){
 const g=G
 return '<div class="gform stack">'+gTitle('连接服务器','使用已填好的示例即可体验。请勿输入真实凭据。')+
 select('SSH 连接','sshId',opt([['','新建连接'],...S.profiles.filter(p=>p.tool==='ssh').map(p=>[p.id,p.name+' · '+p.host])],g.sshId))+
 (!g.sshId?field('连接名称','name',g.name)+'<div class="ghostport">'+field('主机','host',g.host)+field('端口','port',g.port,'number')+'</div>'+field('用户名','user',g.user):'')+
 select('模拟连接结果','sshResult',opt([['ok','正常连接'],['fail','连接失败']],g.sshResult||'ok'))+
 '<div class="row">'+spacer+guideBtn('connect',g.sshId?'连接':'保存并连接')+'</div></div>'
}
function guideTerminal(){
 const g=G,owner=g.remote?g.ssh.user+'@'+g.ssh.host:'alex@local'
 const prompt='<span class="termuser">'+esc(owner)+'</span> <span class="termdir">~</span> $ '
 return `<div class="gterm mono"><div class="muted">${g.remote?'SSH · '+esc(g.ssh.name):'本地 Shell'}　/　模拟终端</div>
 <div class="goutput">${g.log.map(r=>'<div>'+ (r.cmd?prompt+esc(r.cmd):'')+'</div><div>'+esc(r.out)+'</div>').join('')}</div>
 <div class="row">${prompt}<input aria-label="终端输入" name="draft" value="${esc(g.draft||'')}" autocomplete="off" placeholder="${g.mode==='web'&&g.webReady==='off'?'输入 start 启动示例服务':'输入命令后按 Enter'}" spellcheck="false"></div>
 </div>`
}
function guideWebContent(t){
 const editing=!t.id&&G?.step==='verify'&&!G.preview
 const preview=!t.id&&G?.step==='verify'&&G.preview
 const connected=t.id?activeToken(t.tokenId):G?.step==='done'
 let body
 if(editing)body=`<textarea rows="5" aria-label="网页 Agent 提示词" placeholder="将左侧的接入提示词粘贴到这里，请勿输入真实令牌。" maxlength="1500"></textarea>
  <div class="between wrap">${guideBtn('fill','填入示例提示词','tight link','clipboard')}${guideBtn('preview','模拟提交','edge','arrow-up')}</div>`
 else if(preview)body=`<div class="gclient"><b>Rainvora</b><code>${esc(G.address)}</code><small>Streamable HTTP　·　Bearer</small></div><p>已识别接入配置。请在左侧模拟验证连接。</p>${guideBtn('editprompt','重新填写','link')}`
 else if(connected)body=`<p class="green">${ic('circle-check',15)} 已连接 Rainvora · ${mcpTools().length} 个可见工具</p>${t.tokenId?btn('mcpList:'+t.tokenId,'查看工具列表','list','edge'):''}`
 else if(t.tokenId||t.revoked)body=btn('settings:mcp','查看 MCP 设置','sliders-horizontal','edge')
 else body='<p>确认左侧权限后，可在这里试填接入提示词。</p>'
 return `<div class="gwebbody scroll"><div class="gchat">${moduleMark('web',26)}<h2>Agent 网页</h2><small>离线示例 · 不会发送消息</small><div class="gchatbox">${body}</div></div></div>`
}
function routePreview(){
 const g=G
 if(g.caller==='cloud')return '<div class="gwebbody"><div>'+ic('cloud-off',28)+'<h2>云端无法直连</h2><p>引导只使用本机或 SSH 回环地址。</p></div></div>'
 const link=(a,b,dest,reverse=false)=>'<div class="gflow"><b>'+a+'</b>'+ic(reverse?'arrow-left':'arrow-right')+'<b>'+b+'</b><code>'+esc(dest[0])+'</code><span></span><code>'+esc(dest[1])+'</code></div>'
 const local=g.remote&&!g.direct
 const remote=g.remote&&g.caller==='service'
 const host=g.site.replace(/^https?:\/\//,'').replace(/\/$/,'').split(/[?#]/)[0]
 return `<div class="gdiagram"><div class="row">${moduleMark('web',20)}<h2>连接预览</h2></div>
 <section><small>${local?'网页 · 本地转发':'网页 · 直接访问'}</small>
 ${link('本机浏览器',g.remote?'远程网页':'本机网页',[local?loopback(g.webPort):'直接访问',host||'填写地址'])}</section>
 <section><small>${remote?'MCP · 远程转发':'MCP · 本机调用'}</small>
 ${link('本机 MCP',remote?'远程 Agent':g.caller==='client'?'本机浏览器':'本机 Agent',[loopback(mcpLocalPort),remote?loopback(g.mcpPort):'本机调用'],true)}</section></div>`
}
document.addEventListener('input',e=>{
 if(!G||G.step!=='route'||!e.target.closest('#guide'))return
 const panel=$('#guide .gdiagram')
 if(panel){readGuide();panel.outerHTML=routePreview()}
})
function guideWork(){
 const g=G,web=g.mode==='web'
 if(g.step==='ssh')return guideSshForm()
 if(!web||g.showTerminal)return guideTerminal()
 if(g.step==='route')return routePreview()
 return '<div class="gaddress">'+ic('globe',15)+'<code class="truncate">'+esc(g.openUrl)+'</code></div>'+
 (g.webReady==='off'?empty('unplug','网页服务未启动','在右侧终端输入 start，按 Enter 后切回网页重试。',guideBtn('terminal','打开终端','edge')+guideBtn('retry','重试')):guideWebContent({page:g.openUrl}))
}
function routeOptions(){
 const g=G,web=g.mode==='web'
 const remoteMcp=g.remote&&(!web||g.caller==='service')
 let html=gTitle(web?'打开 Agent 网页':'确认 MCP 转发',web?'网页的访问地址和发起 MCP 请求的位置可以不同。':'远程 Agent 将通过 SSH 访问本机 MCP 服务。')
 if(web){
 html+=field('网页地址','site',g.site)+select('谁发起 MCP 请求？','caller',opt([['service',g.remote?'远程服务器上的网页服务':'本机网页服务'],['client','本机浏览器'],['cloud','第三方云平台']],g.caller))
 if(g.caller==='cloud')return html+hint('云平台无法使用此处的回环地址。请改用本机客户端或自管的远程服务。引导不会自动开放公网。',true)
 if(g.remote)html+='<label class="row"><input type="checkbox" name="direct" '+(g.direct?'checked':'')+'>本机可以直接访问这个网页</label>'
 }
 const local=g.remote&&web&&!g.direct
 const ports=[]
 if(remoteMcp)ports.push(field('MCP · 远端监听端口','mcpPort',g.mcpPort,'number'))
 if(local)ports.push(field('网页 · 本机监听端口','webPort',g.webPort,'number'))
 if(ports.length)html+='<div class="'+(ports.length>1?'two':'')+'">'+ports.join('')+'</div>'
 const checks=[]
 if(ports.length)checks.push(select('模拟端口绑定','bindResult',opt([['ok','仅绑定回环地址'],['fail','绑定失败']],g.bindResult||'ok')))
 if(web)checks.push(select('模拟网页服务','webReady',opt([['on','服务已启动'],['off','尚未启动']],g.webReady||'on')))
 html+='<div class="'+(checks.length>1?'two':'')+'">'+checks.join('')+'</div>'
 return html+'<div class="row gsubmit">'+guideBtn('route',ports.length?'确认转发并继续':'打开网页')+'</div>'
}
function accessOptions(){
 const g=G,web=g.mode==='web',tokens=S.mcp.tokens.filter(t=>t.enabled)
 return gTitle('选择可用工具','权限由所有令牌共享。前台使用已打开的标签，后台建立独立会话。')+
 '<div class="gpermissions">'+mcpPermissions(g.perms)+'</div>'+
 (tokens.length?select('Bearer 令牌','pick',opt([['new','创建新令牌'],...tokens.map(t=>[t.id,t.name+' · '+t.suffix])],g.pick)):'')+
 (g.pick==='new'?field('新令牌名称','tokenName',g.tokenName||((g.remote?'远程':'本机')+(web?'网页':' CLI')+' · '+(S.mcp.tokens.length+1))):'')+
 '<small>可先全部设为不可见，验证后再授权。确认后服务、令牌及权限将保留。</small>'+
 '<div class="row gsubmit">'+guideBtn('authorize',S.mcp.enabled?'确认权限并继续':'启用 MCP 并继续')+'</div>'
}
function guidePrompt(){
 return uiText('请将 Rainvora 添加到当前 Agent 的 MCP 配置中。使用 Streamable HTTP，服务地址为 '+G.address+'。使用 Bearer 认证，令牌由我在客户端安全设置中单独提供。请保留已有配置，仅通过 tools/list 验证连接并告诉我可用工具。')
}
function guideVerify(){
 const g=G,web=g.mode==='web'
 const token=g.secret?`<div class="gcopy"><div class="between"><b>模拟令牌 · 仅本次显示</b>${ib('g:secret','copy','复制模拟令牌')}</div><code>${esc(g.secret)}</code></div>`:
 '<small>请使用已保存的令牌 '+esc(g.token.name)+' · '+esc(g.token.suffix)+'。原文不会再次显示。</small>'
 return gTitle('配置 '+(web?'网页 Agent':'命令行 Agent'),web?'在右侧打开 Agent 网页，按提示配置 MCP。':'在右侧终端中自行启动 CLI，再将接入提示词交给 Agent。')+
 `<div class="gcopy"><div class="between"><b>接入提示词</b>${guideBtn('prompt','复制提示词','tight link','copy')}</div><p>${esc(guidePrompt())}</p></div>`+
 token+'<small>令牌请在客户端的安全设置中单独填写。</small>'+
 select('模拟验证结果','outcome',opt([['ok','正常返回'],['auth','令牌认证失败'],['list','工具发现失败']],g.outcome))+
 '<div class="row gsubmit">'+guideBtn('verify','模拟验证连接')+'</div>'
}
function guideDone(){
 const names=G.tools
 return `<div class="row green">${ic('circle-check',20)}模拟验证通过</div>`+
 gTitle('Agent 已接入',names.length?'当前可使用 '+names.length+' 个工具。':'连接正常。当前没有可见工具，可在全局设置中调整权限。')+
 `<div>${line('Bearer 认证',G.token.name,'<span class="green">通过</span>')}${line('tools/list',G.address,'<span class="green">已返回</span>')}</div>
 ${names.length?'<div class="gtools">'+names.map(n=>'<code>'+n+'</code>').join('')+'</div>':''}
 <small>完成后仅保留右侧操作标签，已有分屏保持原样。</small>
 <div class="row">${guideBtn('finish','完成')}</div>`
}
function guideLeft(){
 const g=G
 switch(g.step){
 case 'ssh':return gTitle('连接远程服务器','先在右侧新建或选择 SSH 连接。连接成功后，再选择命令行或网页。')+'<small>此连接会保存到终端的连接列表，其他工作空间也能使用。</small>'
 case 'type':return gTitle('如何打开远程 Agent？','已连接到 '+esc(g.ssh.name)+'。')+'<div class="gchoices">'+guideType()+'</div>'
 case 'route':return routeOptions()
 case 'access':return accessOptions()
 case 'verify':return guideVerify()
 case 'done':return guideDone()
 }
}
function drawGuide(){
 const g=G,root=$('#guide'),compact=['intro','location','localtype'].includes(g.step)
 const web=g.mode==='web',ssh=g.step==='ssh',isTerminal=!web||g.showTerminal
 const back=!['verify','done'].includes(g.step)
 const label=ssh?'新建 SSH 连接':isTerminal?(g.remote?g.ssh?.name:'本地 Shell'):'轻量浏览器'
 const content=compact?compactGuide():`<section class="gfull">
 <div class="between gtop"><div class="row">${trIcon('home',22)}<b>接入 Agent</b>${sep}<small>${g.remote?'远程':'本机'}${['ssh','type'].includes(g.step)?'':web?' / 网页':' / CLI'}</small></div>
 <div class="row"><small>离线评审 · 模拟数据</small>${guideBtn('cancel',g.step==='done'?'关闭引导':'退出引导','tight','x')}</div></div>
 <div class="gsplit">
 <div class="gleft col">
 <div class="gtab row">${back?ib('g:back','arrow-left','上一步','',15):ic('plug',15)}<span>接入引导</span></div>
 <div class="gbody scroll"><div class="gcontent stack">${guideLeft()}<div role="alert" class="gerror" ${g.error?'':'hidden'}>${esc(g.error)}</div></div></div>
 </div>
 <div class="gright col">
 <div class="gtab row">${ssh?ic('server',15):isTerminal?tabIcon({kind:g.remote?'term':'local',tool:'ssh'}):moduleMark('web')}<span class="grow truncate">${esc(label)}</span>
 ${web?guideBtn('swap',g.showTerminal?'切回网页':'打开终端','tight',g.showTerminal?'globe':'terminal'):''}</div>
 <div class="gwork scroll col">${guideWork()}</div>
 ${g.maps.length?'<div class="gmaps">'+g.maps.map(m=>'<div class="row">'+ic('arrow-right-left',14)+'<span>'+mapLine(m)+'</span></div>').join('')+'</div>':''}
 </div></div></section>`
 root.innerHTML='<div class="guide '+(compact?'compact':'')+'" role="dialog" aria-modal="true" aria-label="接入 Agent" tabindex="-1">'+content+'</div>'
 $('#guide .guide').focus({preventScroll:true})
}
function guideConnect(){
 const g=G
 if(!S.installed.ssh)return guideAlert('请先启用 SSH 组件。')
 if(!g.sshId&&(!g.name||!g.user||!g.host||!/^[\w.:-]+$/.test(g.host)||!validPort(g.port)))return guideAlert('请检查右侧连接名称、主机、端口和用户名。')
 if(g.sshResult==='fail')return guideAlert('模拟 SSH 连接失败。请检查连接，选择正常连接后重试。')
 if(!g.sshId){
  const p={id:uid(),tool:'ssh',host:g.host,port:+g.port,name:g.name,user:g.user,cat:'Agent 接入',auth:'密码'}
  S.profiles.push(p);g.sshId=p.id;save()
 }
 g.ssh=profile(g.sshId)
 if(!g.ssh||g.ssh.tool!=='ssh')return guideAlert('此连接已不可用。')
 g.log=[];g.draft='';g.mode='cli';guideGo('type')
 if(g.suggest){const pick=g.suggest;delete g.suggest;guideAction(pick)}
}
const validPort=v=>/^\d+$/.test(v)&&+v>0&&+v<=65535
const mapKey=m=>JSON.stringify([m.rid,m.direction,m.listen,m.target])
function usedMaps(){
 const entries=new Map()
 for(const t of S.windows.flatMap(w=>w.tabs)){
  for(const m of t.guideMaps||[]){
   const key=mapKey(m)
   if(!entries.has(key))entries.set(key,{...m,count:0})
   entries.get(key).count++
  }
 }
 return [...entries.values()]
}
function mapLine(m){
 const local=m.direction==='local'
 return (local?'本地转发':'远程转发')+'　'+(local?'本机':'远端')+' '+esc(m.listen)+' → '+(local?'远端':'本机')+' '+esc(m.target)
}
function resolveRoute(){
 const g=G,web=g.mode==='web',maps=[]
 if(web&&g.caller==='cloud')return guideAlert('请先更换 MCP 请求来源。')
 const remoteMcp=g.remote&&(!web||g.caller==='service')
 if(remoteMcp){
  if(!validPort(g.mcpPort))return guideAlert('远端监听端口需在 1 到 65535 之间。')
  maps.push({rid:g.ssh.id,direction:'remote',listen:loopback(+g.mcpPort),target:loopback(mcpLocalPort)})
 }
 if(web){
  let url
  try{url=new URL(g.site)}catch{}
  if(!url||!['http:','https:'].includes(url.protocol)||url.username||url.password||url.search||url.hash||url.port==='0')return guideAlert('请输入 http 或 https 网页地址，请勿加入账号、参数或临时链接。')
  if(g.remote&&!g.direct){
   if(!validPort(g.webPort)||+g.webPort===mcpLocalPort)return guideAlert('请选择有效的本地端口，避开 MCP 的 17890。')
   const host=['localhost','[::1]'].includes(url.hostname)?'127.0.0.1':url.hostname
   maps.push({rid:g.ssh.id,direction:'local',listen:loopback(+g.webPort),target:host+':'+(url.port||(url.protocol==='https:'?443:80))})
   url.host=loopback(+g.webPort)
  }
  g.openUrl=url.href
 }
 if(maps.length&&g.bindResult==='fail')return guideAlert('无法绑定回环地址，已停止转发。请调整端口后重试。')
 const existing=usedMaps()
 for(const m of maps){
  if(forwardBusy(m)||existing.some(x=>m.listen===x.listen&&m.direction===x.direction&&(m.direction==='local'||m.rid===x.rid)&&mapKey(m)!==mapKey(x)))return guideAlert('监听端口已被其他转发使用，请更换端口。')
 }
 g.maps=maps;g.address='http://'+loopback(remoteMcp?+g.mcpPort:mcpLocalPort)+'/mcp'
 guideGo('access')
}
function confirmAccess(){
 const g=G
 if(g.pick==='new'){
  if(!g.tokenName)return guideAlert('请填写令牌名称。')
  const {token,secret}=newDemoToken(g.tokenName)
  g.token=token;g.secret=secret
 }else{
  g.token=S.mcp.tokens.find(t=>t.id===g.pick&&t.enabled)
  if(!g.token)return guideAlert('请选择有效令牌。')
 }
 applyPermissions(g.perms)
 S.mcp.enabled=true;save();guideGo('verify')
}
function guideCopy(text){
 const fallback=()=>{const el=$('#guide .gcopy '+(text===G?.secret?'code':'p'));if(el){window.getSelection()?.selectAllChildren(el);toast('已选中，请手动复制')}}
 if(!navigator.clipboard?.writeText)return fallback()
 navigator.clipboard.writeText(text).then(()=>toast('已复制')).catch(fallback)
}
function guideAction(action){
 const g=G
 if(!g)return
 readGuide()
 switch(action){
 case 'skip':case 'cancel':return closeGuide()
 case 'components':closeGuide();return goCenter()
 case 'start':return guideGo('location')
 case 'local':g.remote=false;g.needSSH=false;g.log=[];g.draft='';return guideGo('localtype')
 case 'remote':if(!S.installed.ssh){g.needSSH=true;return drawGuide()}g.remote=true;g.mode='cli';return guideGo('ssh')
 case 'connect':return guideConnect()
 case 'cli':case 'web':
  g.mode=action;g.showTerminal=false;g.maps=[];g.tokenName='';g.started=false
  if(g.remote||action==='web')return guideGo('route')
  return resolveRoute()
 case 'route':return resolveRoute()
 case 'back':{
  g.maps=[];g.showTerminal=false
  const next={location:'intro',localtype:'location',ssh:'location',type:'ssh',route:g.remote?'type':'localtype',access:g.remote||g.mode==='web'?'route':'localtype'}
  if(g.step==='route')g.mode='cli'
  if(next[g.step])guideGo(next[g.step])
  return}
 case 'authorize':return confirmAccess()
 case 'fill':{
  const text=$('#guide .gchatbox textarea')
  if(text){text.value=guidePrompt();text.focus()}
  return}
 case 'preview':{
  const text=$('#guide .gchatbox textarea')
  if(!text)return
  if(text.value.includes('rv_demo_')){text.value='';return toast('请勿将令牌填入提示词。')}
  if(!text.value.includes(g.address))return toast('请填写包含当前 MCP 地址的接入提示词。')
  g.preview=true;return drawGuide()}
 case 'editprompt':g.preview=false;return drawGuide()
 case 'prompt':return guideCopy(guidePrompt())
 case 'secret':return guideCopy(g.secret)
 case 'verify':
  if(g.mode==='web'&&g.webReady==='off')return guideAlert('网页尚未启动。请在右侧打开终端，输入 start 后重试。')
  if(g.outcome==='auth'||!activeToken(g.token.id))return guideAlert('Bearer 认证失败，未请求工具列表。请检查令牌并重试。')
  if(g.outcome==='list')return guideAlert('认证通过，但 tools/list 未成功返回。请重试。')
  g.tools=mcpTools();delete g.secret;g.showTerminal=false;return guideGo('done')
 case 'finish':if(g.step==='done')return closeGuide(true);return
 case 'terminal':case 'swap':g.showTerminal=!g.showTerminal;drawGuide();if(g.showTerminal)$('#guide [name=draft]')?.focus();return
 case 'retry':if(!g.started)return guideAlert('请在右侧终端输入 start 启动示例服务。')
  g.webReady='on';g.error='';return drawGuide()
 case 'run':{
  const cmd=g.draft
  if(!cmd)return
  if(cmd==='start')g.started=true
  const out=cmd==='start'?'示例网页服务已启动。请切回网页并重试。':cmd==='help'?'可输入 agent 或 start 演示启动。':'已模拟打开 CLI。请在客户端单独配置令牌。'
  g.log.push({cmd:cmd.includes('rv_demo_')?'••••••':cmd.slice(0,120),out});g.draft=''
  drawGuide();$('#guide [name=draft]')?.focus();return}
 }
}
function temporaryMapList(){
 const maps=usedMaps()
 if(!maps.length)return ''
 return '<div class="section">Agent 临时转发</div>'+maps.map(m=>line(profile(m.rid)?.name||'SSH',mapLine(m),'<small>'+m.count+' 个标签</small>')).join('')
}
function agentTabStrip(t){
 if(!t.tokenId&&!t.guideMaps?.length)return ''
 const token=activeToken(t.tokenId)
 return '<div class="toptools agentstrip">'+ic('plug',15)+'<span class="grow truncate">'+(token?esc(token.name)+' · 已接入':'Agent · 访问已停用')+'</span>'+
 (t.guideMaps?.length?btn('mapinfo','转发 '+t.guideMaps.length,'arrow-right-left','tight'):'')+
 (token?btn('agentcall:'+token.id,'模拟调用','','tight link'):btn('settings:mcp','管理访问','','tight link'))+'</div>'
}
function mappingDetails(t){
 modal('Agent 临时转发','<div class="stack">'+t.guideMaps.map(m=>'<div>'+mapLine(m)+'</div>').join('')+'<small>关闭最后一个使用此转发的标签后自动释放。暂存仍保留连接。</small></div>',btn('maplost','模拟 SSH 断开','','edge')+spacer+btn('dismiss','关闭','','primary'),520)
}
function loseMaps(t){
 const id=t.guideMaps?.[0]?.rid
 if(!id)return
 dismiss()
 for(const tab of S.windows.flatMap(w=>w.tabs))if(tab.guideMaps?.some(m=>m.rid===id)){
  endFront(tab);delete tab.guideMaps;delete tab.tokenId;tab.guideLost=true
  if(tab.kind==='term')tab.disconnected=true
 }
 render()
}

