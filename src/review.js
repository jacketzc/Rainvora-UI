// Review routes use the same components and event handlers as normal navigation.
const topics=[
 ['连接与对象树','在左侧展开四种连接。单击选择对象，双击打开表，再双击应回到原标签。新建 SQLite 连接时只需填写文件信息。','data'],
 ['DDL 与表结构','切换格式化和源定义，试用复制、另存与新建查询。通过更多菜单模拟格式化失败，刷新后核对源定义。进入设计表，调整字段或索引后预览变更。','ddl'],
 ['SQL 智能补全','输入 ord，按 Tab 选中 orders。接着输入「 WHERE 」查看字段。用 ↑ ↓ 选择，Enter 确认，Esc 收起，Ctrl + Space 再次唤起。Ctrl + Enter 执行当前语句或选区。','hints'],
 ['表格与事务','本标签已开启事务。双击单元格修改，保存后核对事务仍未提交。回滚并检查旧值，再试一次手动提交。','transaction'],
 ['暂存与关闭','远程 config.yml 有未保存编辑，订单查询持有未提交事务。两者都在暂存箱。点击顶部居中的工作空间名称，选择「关闭工作空间」检查汇总，点取消后核对两项都还在。','mixedrisk'],
 ['配置备份与恢复','先用内置示例查看同名冲突，分别试用跳过、复制及覆盖。再用临时密码导出备份并导入，检查密码错误、恢复前预览与失败回滚。','backup'],
 ['更新、托盘与语言','演练更新，检查隐藏窗口与退出提示。在常规设置中切换语言，再试安装完成后是否立即启动。','updates'],
 ['启动恢复与复查','分别演练最近布局有效、损坏及两份布局均损坏。确认草稿可取回、缺失资源有占位。通过「全部页面入口」复查四轮交互。','recovery']
]
let topic=6
function review(n=topic){
 topic=Number(n);let [title,desc,scene]=topics[topic],v=feedback[topic]||{}
 modal('U4 R2 · 更新、托盘与语言',`<div class="setlayout reviewlayout"><div class="setnav tree">
 ${topics.map(([l],i)=>treeRow('review:'+i,`<span class="reviewno">0${i+1}</span>`,l,i===topic,feedback[i]?.result?ic(feedback[i].result==='通过'?'circle-check':'pencil',13):'')).join('')}</div>
 <div class="setbody scroll"><div class="stack"><h2>${title}</h2><p class="muted">${desc}</p>
 <div class="row wrap">${btn('scene:'+scene,'打开评审场景','arrow-up-right','primary') }${scene==='updates'?btn('scene:theme','常规设置','settings','edge')+btn('scene:first','首次安装','package-open','edge'):''}${scene==='hints'?btn('scene:sql','SQL 与结果集','play','edge'):''}${btn('scenes','全部页面入口','layout-grid','edge')}</div>
 <hr><div class="between"><b>评审意见</b><small>${Object.values(feedback).filter(x=>x.result).length} / ${topics.length} 项已有结论</small></div>
 ${segment('vote',[['待定','待定'],['需修改','需修改'],['通过','通过']],v.result||'')}
 <textarea data-input="feedback" rows="5" aria-label="评审意见" placeholder="记录需要保留或调整的界面细节…">${esc(v.text)}</textarea>
 <small>${storageOK?'意见保存在当前浏览器，导出后可交给下一轮修改。':'当前浏览器不支持本地保存，请及时导出。'}　F1 重新打开评审。</small>
 </div></div></div>`,btn('exportnotes','导出评审记录','download','edge')+spacer+btn('dismiss','继续体验','','primary'),810,'review',false)
}
function exportNotes(){
 let md='# '+appName+' · U4 R2 更新、托盘与语言\n\n'+topics.map(([title,desc],i)=>'## U4.'+(i+1)+' '+title+'　'+(feedback[i]?.result||'未评审')+'\n\n'+desc+'\n\n'+(feedback[i]?.text||'暂无意见')).join('\n\n')
 const old=Object.entries(previousNotes)
 if(old.length)md+='\n\n## U4 R1 评审记录（独立存档）\n\n'+old.map(([n,v])=>'旧 U4.'+(+n+1)+' '+(v.result||'未评审')+'\n\n'+(v.text||'')).join('\n\n')
 download(appName+'-UI-Review-U4-R2.md',md,'text/markdown')
}
function allScenes(){
 modal('全部页面入口',`<div class="scenegrid">${[
 ['数据库',[['hints','SQL 智能补全'],['dbnew','新建连接'],['data','表数据'],['ddl','DDL 定义'],['design','表结构设计'],['sql','SQL 查询'],['transaction','显式事务'],['error','查询错误'],['tunnel','隧道中断']]],
 ['备份与恢复',[['mixedrisk','暂存与关闭'],['backup','配置备份'],['updates','GitHub 更新'],['recovery','启动恢复']]],
 ['SSH 管理',[['sshprofile','编辑连接'],['sshgroups','分组'],['identities','身份与证书'],['imports','连接导入'],['xshell','Xshell'],['tabby','Tabby'],['shells','本地 Shell 列表']]],
 ['文件与传输',[['files','多目录与预览'],['remoteedit','远程编辑'],['conflict','保存冲突'],['sftp','SFTP 传输'],['relay','跨服务器中转']]],
 ['Agent 接入',[['welcome','首次启动'],['localcli','本机 CLI'],['localweb','本机网页'],['remotecli','远程 CLI'],['remoteweb','远程网页'],['mcp','权限与令牌']]],
 ['工作空间',[['home','主页'],['child','附属窗口'],['split','左右分屏'],['transfer3','传输与双终端'],['pairs','两组分屏'],['arrange','拖动吸附'],['stash','暂存箱'],['risk','关闭确认'],['four','四分屏'],['missing','缺失工具']]],
 ['终端',[['terminal','SSH 会话'],['agent','本地 Shell'],['ports','端口映射'],['disconnected','断线恢复']]],
 ['浏览器',[['web','网页与文档'],['browser','浏览器主页'],['download','下载任务']]],
 ['文本编辑器',[['editor','配置文件'],['markdown','Markdown 预览'],['json','JSON 编辑'],['diff','远程文件比较']]],
 ['全局',[['tools','工具中心'],['theme','偏好设置'],['first','首次安装'],['shortcuts','交互说明']]]
 ].map(([h,links])=>`<div><h3>${h}</h3><div class="row wrap">${links.map(([k,l])=>btn('scene:'+k,l,'','edge')).join('')}</div></div>`).join('')}</div>`,btn('review','返回评审','arrow-left','edge'),720)
}
function scene(k){
 dismiss()
 if(k==='backup')return backupDialog()
 if(k==='updates')return updates()
 if(k==='recovery')return recoveryDialog()
 if(k==='welcome')return startGuide(true)
 if(k==='mcp')return settings('mcp')
 if(['localcli','localweb','remotecli','remoteweb'].includes(k)){
  startGuide()
  if(k.startsWith('remote')){G.suggest=k.slice(6);return guideAction('remote')}
  guideAction('local');return guideAction(k.slice(5))
 }
 if(k==='home')return openTool('home')
 if(k==='tools')return goCenter()
 if(k==='first')return firstInstall()
 if(k==='theme')return settings('general')
 if(k==='shortcuts')return shortcuts()
 if(k==='risk'){
  const prior=S.windows.find(w=>w.sample==='risk')
  if(prior){bring(prior);return render()}
 }
 const sshDialogs={sshprofile:'profile:ssh:dev',sshgroups:'sshgroups',identities:'identities',imports:'profiles',xshell:'sshimport:xshell',tabby:'sshimport:tabby',shells:'shells'}
 const fileScene=['files','remoteedit','conflict'].includes(k)
 const required={hints:'db',dbnew:'db',ddl:'db',transaction:'db',relay:'ssh',terminal:'ssh',sftp:'ssh',ports:'ssh',disconnected:'ssh',data:'db',sql:'db',design:'db',error:'db',browser:'web',web:'web',download:'web',editor:'edit',markdown:'edit',json:'edit',diff:'edit',child:'ssh',split:'ssh',four:'ssh'}
 const need=k==='mixedrisk'?['edit','ssh','db']:k==='tunnel'?['ssh','db']:fileScene?['edit','ssh']:sshDialogs[k]?k==='shells'?[]:['ssh']:k==='transfer3'?['web','db','ssh']:['four','pairs','arrange','stash','risk'].includes(k)?tools:k==='split'?['ssh','db']:k==='web'?['edit','web']:[required[k]]
 if(need.some(t=>t&&!S.installed[t]))return ask('此场景需要更多工具','模拟添加 '+need.filter(t=>!S.installed[t]).map(t=>t==='ssh'?'SSH 客户端':toolname(t)).join('、')+' 后继续。',()=>{need.filter(t=>t&&!S.installed[t]).forEach(t=>applyComponent(t,true));scene(k)},'添加并继续')
 if(k==='dbnew')return profileDialog('db')
 if(sshDialogs[k]){
  if(win().tool!=='ssh')openTool('ssh')
  return perform(sshDialogs[k])
 }
 if(k==='missing'){
  if(S.installed.db)return modal('数据库已启用',hint('在工具中心禁用数据库后，可以从此场景查看保留的数据库标签。'),btn('center','工具中心','','primary'))
  const w=newWindow(blankWin('','home'))
  const t=queryTab('pg');t.restored=true;w.tabs=[t];w.active=t.id;return render()
 }
 const wseed=seed(),base=wseed.workspaces[0].fixed[0].tabs
 let [st,qt,et,wt,at]=base
 const doc=name=>docTab(name,S.files[name]??samples[name])
 const remoteDoc=(path)=>({...docTab(path,drive('dev')[path]??'', 'dev'),revision:driveVersion('dev',path),endpoint:xfIdentity('dev')})
 let data={
 files:[],remoteedit:[remoteDoc('config.yml')],conflict:[remoteDoc('config.yml')],
 relay:[termTab('dev','Ubuntu-Dev'),tab('ssh','sftp','文件传输',{rid:'build',srcRid:'dev'}),{...termTab('build','Build-02'),stashed:true}],
 transfer3:[st,tab('ssh','sftp','文件传输',{rid:'build'}),termTab('build','Build-02'),tab('db','table','events',{rid:'pg',table:'events'}),termTab('dev','Ubuntu-Dev'),webTab(),wt,at,qt],
 pairs:[st,qt,et,wt,at],stash:[st,qt,et,wt,at],risk:[st,qt,et,wt,at],arrange:[et,st,qt,wt,at],
 terminal:[st,at],agent:[at],split:[st,qt,et,wt,at],four:[st,qt,et,wt,at],child:[st,at],
 web:[wt,doc('README.md')],browser:[webTab()],download:[webTab(4)],editor:[et,doc('main.go')],json:[doc('settings.json')],markdown:[Object.assign(doc('README.md'),{md:true})],diff:[{...remoteDoc('config.yml'),diff:true,body:remoteDoc('config.yml').body+'\n# 修改后',dirty:true}],
 mixedrisk:[{...remoteDoc('config.yml'),stashed:true},{...qt,userTxn:true,txn:true,stashed:true}],
 ddl:[tab('db','table','orders',{rid:'pg',table:'orders',panel:'ddl'})],
 transaction:[tab('db','table','orders',{rid:'pg',table:'orders',userTxn:true,txn:true})],
 hints:[{...queryTab('pg','SQL 智能补全'),sql:'SELECT *\nFROM ',savedText:'SELECT *\nFROM ',ran:false,executed:''}],
 tunnel:[{...queryTab('maria','隧道查询'),ran:false,tunnelLost:true}],
 data:[tab('db','table','orders',{rid:'pg',table:'orders'}),qt],sql:[{...qt,sql:sqlExample,savedText:sqlExample,results:sqlParts(sqlExample).map(x=>sqlSimulate(x.text)),resultIndex:0}],error:[{...qt,sql:'SELECT * FROM archive;',err:'演示数据中没有 archive 表。请载入示例后重试。'}],design:[qt],sftp:[tab('ssh','sftp','文件传输',{rid:'dev'})],ports:[tab('ssh','ports','端口映射')],disconnected:[{...st,disconnected:true}]
 }[k]
 const label='评审 · '+({mixedrisk:'暂存与关闭',ddl:'对象定义',transaction:'显式事务',tunnel:'隧道中断',files:'文件管理',remoteedit:'远程编辑',conflict:'保存冲突',relay:'跨服务器中转',transfer3:'传输与双终端',child:'窗口',four:'四分屏',split:'左右分屏',pairs:'两组分屏',arrange:'拖动吸附',stash:'暂存箱',risk:'关闭确认'}[k]||data[0].title)
 let other=S.windows.find(w=>w.sample===k)
 if(other){bring(other);render();if(k==='stash')showStash();if(k==='hints'&&active()?.kind==='sql')openSqlHints(true);return}
 let prior=win()
 if(prior?.sample&&!siblings(prior).some(w=>w.tabs.some(t=>t.dirty||t.txn||t.busy||t.control))&&!localTasks(prior).some(running)){
 S.windows=S.windows.filter(w=>rootId(w)!==rootId(prior))
 }
 if(prior&&!prior.wid&&!prior.tabs.length&&!prior.child&&!localTasks(prior).some(running)&&siblings(prior).length===1)S.windows=S.windows.filter(w=>w!==prior)
 const w=newWindow(blankWin('',data[0]?.tool||'edit'),false);w.sample=k;w.sampleLabel=label;w.tabs=data
 w.active=data[0]?.id||'';rememberSide(w,data[0])
 if(fileScene)w.roots=[{rid:'',path:''},{rid:'',path:'docs'},{rid:'dev',path:''}]
 if(k==='conflict'){
  const t=data[0]
  t.original=t.body+'\n# 上一版本';t.body+='\n# 本地编辑';t.dirty=true
  render();return saveDoc(t)
 }
 if(k==='relay')setFocus(w,data[1].id)
 if(k==='transfer3'){
  w.tool='web';w.sections.web='history';w.side.web=!narrow(w);w.selected.web=S.web.visits[0]
  makeSplit(w,data.slice(0,3).map(t=>t.id),['tr','left','br'])
  makeSplit(w,data.slice(3,5).map(t=>t.id),['left','right'])
  data.slice(6).forEach(t=>t.stashed=true)
  setFocus(w,data[1].id)
 }
 if(k==='four')makeSplit(w,data.slice(0,4).map(t=>t.id),quarters)
 if(['web','split','pairs','stash'].includes(k))makeSplit(w,[data[0].id,data[1].id],['left','right'])
 if(['pairs','stash'].includes(k))makeSplit(w,[wt.id,at.id],['top','bottom'])
 if(k==='stash'){wt.stashed=at.stashed=et.stashed=true}
 if(k==='risk'){
  makeSplit(w,[et.id,qt.id],['left','right'])
  et.stashed=qt.stashed=true;et.body+='\n# 待确认';et.dirty=true;qt.txn=true
  const x=layout('关闭检查 · '+uid().slice(0,4),colors[2],'layers',[],[])
  w.wid=x.id;x.fixed=fixedLayout([w]);S.workspaces.push(x)
 }
 if(k==='mixedrisk'){
  const [doc,query]=data
  doc.body+='\n# 待确认的远程修改';doc.dirty=true
  makeSplit(w,[doc.id,query.id],['left','right'])
  const x=layout('暂存与关闭 · '+uid().slice(0,4),colors[3],'layers',[],[])
  w.wid=x.id;x.fixed=fixedLayout([w]);S.workspaces.push(x)
  setFocus(w,doc.id)
 }
 w.inspect=k==='data'
 if(k==='child')return detach(w,at.id)
 if(k==='design')return designView()
 if(k==='download')return makeTask('download','atlas-example.zip','浏览器下载',{tool:'web'})
 render()
 if(k==='hints')openSqlHints(true)
 if(k==='stash')showStash()
}
function shortcuts(){modal('交互说明',hint('这是本地 HTML 交互稿。多窗口在同一浏览器画布内模拟，右下角的窗口列表可切换已打开的窗口。')+
 [['联合评审与页面入口','F1'],['手动补全 SQL','Ctrl + Space'],['选择或关闭候选','↑ ↓ / Esc'],['接受 SQL 候选','Tab 或 Enter'],['执行选区或当前 SQL','Ctrl + Enter'],['执行全部 SQL','Ctrl + Shift + Enter'],['关闭标签页','鼠标中键'],['Windows 桌面端关闭标签','Ctrl + W（仅标注）'],['Linux 桌面端关闭标签','Ctrl + Shift + W（仅标注）'],['复制 SSH 选区','Ctrl + Shift + C 或 Enter'],['复制 SSH 选区（tmux）','Shift + Enter'],['强制选择 SSH 文本','Shift + 拖选，再按 Enter'],['传输队列高度','拖动分割线 · 双击恢复 75% / 25%'],['关闭菜单、取消分屏选择或还原窗格','Esc'],['暂存当前标签','Ctrl + Alt + S'],['打开暂存箱','Ctrl + Alt + R'],['分屏组','单击色块折叠 · 右键命名'],['侧边栏展开或收起','Ctrl + B'],['保存固定工作空间布局','Ctrl + Shift + S'],['文件树','单击预览 · 双击保留 · 右键打开 Shell'],['编辑器保存 / 查找','Ctrl + S / F'],['运行模拟 SQL','Ctrl + Enter'],['命令提示','在示例终端输入 help'],['分屏','拖至内容边缘，或右键标签'],['附属窗口','拖到标题栏，或右键移出'],['标签上下文','右键标签、连接、分组或书签'],['编辑数据','双击数据单元格'],['接入 Agent','工具 → 接入 Agent'],['发送给 Agent','把允许前台读写的标签拖到已接入的标签中央']].map(([l,v])=>line(l,'','<small>'+v+'</small>')).join(''),btn('review','联合评审','','edge')+btn('dismiss','知道了','','primary'),555)}
