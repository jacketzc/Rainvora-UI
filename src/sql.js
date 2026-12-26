// Local interaction model only. Never evaluate user SQL or open a database.
function dbEngineFields(engine,reset){
 const form=$('#modal form'),local=engine==='SQLite',host=$('[name=host]',form),port=$('[name=port]',form)
 const hostRow=host.closest('.ssh-host')
 $('span',host.closest('label')).textContent=local?'数据库文件':'主机'
 host.placeholder=local?'demo.sqlite':'demo.example'
 hostRow.classList.toggle('two',!local)
 port.closest('label').hidden=local
 $('[name=user]',form).closest('.two').hidden=local
 const installBtn=$('[data-a="install:ssh"]',form)
 if(installBtn)installBtn.hidden=local
 if(reset){
  port.value=engine==='PostgreSQL'?5432:3306
  if(local||hostRow.dataset.local==='yes')host.value=''
  $('#testresult').textContent='仅使用示例配置，不接收真实密码或私钥。'
 }
 hostRow.dataset.local=local?'yes':'no'
}
function dbOffline(t,p){
 return empty('unplug','SSH 隧道不可用',sshIssue(p.via)||'连接已断开。保留当前编辑，不会自动直连或重放查询。',
  btn('dbretry','重新连接','refresh-cw','primary')+btn('profile:db:'+p.id,'连接设置','settings','edge'))
}
const sqlExample=sqlSample+"\n\nSELECT COUNT(*) FROM orders;\nSELECT * FROM customers LIMIT 5;"
function sqlView(t,w){
 const tx=t.userTxn?btn('txnCommit','提交','check','green')+btn('rollback','回滚','undo-2','red'):btn('txn','开启事务','square-stack','','仅在本标签开启事务',t.staged?.length?'disabled':'')
 const run=t.busy?btn('cancelquery','停止','square','edge'):btn('runquery','运行','play','primary','执行选中内容或当前语句 · Ctrl + Enter')+ib('runmenu','chevron-down','选择执行范围','sql-more',13)
 const groups=t.results||[],index=t.resultIndex||0
 const tabs=t.ran&&groups.length?`<div class="sql-results">${groups.map((r,i)=>btn('resultset:'+i,'结果 '+(i+1),'',i===index?'on':'',r.text.slice(0,160))).join('')}${spacer}<small>${esc(groups[index].label)} · ${groups[index].ms} ms</small></div>`:''
 const result=t.busy?empty('loader-circle',t.job?.title||'正在执行','当前操作随查询标签结束。',btn('cancelquery','停止','','edge')):
 t.err?empty('circle-alert','查询提示',t.err,btn('examplesql','载入示例','','edge')):
 !t.ran?empty('play','运行查询','Ctrl + Space 补全 · Ctrl + Enter 执行当前语句或选区'):
 groups[index]?.affected?empty('check','已模拟执行',groups[index].label+'。演示不写入数据，修改示例行请使用表格。'):
 dbGridTools(t)+dbTable(t)
 return `<div class="toptools sql-bar"><span class="row sql-run">${run}</span>${ib('savesql','save','保存查询 · Ctrl + S')}${ib('sqlformat','align-left','格式化 SQL')}${ib('plan','workflow','查看执行计划')}${sep}${t.busy?'':tx}${spacer}
 ${ib('dbreadonly',S.settings.db.readonly?'lock-keyhole':'lock-keyhole-open',S.settings.db.readonly?'当前只读，切换到可编辑':'允许编辑，切换为只读',S.settings.db.readonly?'':'amber')}
 ${ib('inspect','panel-right','对象信息',w.inspect?'sel':'')}${ib('dbmenu','ellipsis','数据库操作')}</div>
 ${dbPath(t)}<div class="grow dbarea"><div class="col grow">
 <div class="sqleditor" style="height:${t.sqlHeight||35}%">${codeArea(t,true)}</div>
 <div class="sqlresize" data-resize="sql" title="拖动调整结果区高度"></div>${tabs}${result}</div>${dbInspect(t,w)}</div>`
}
// Only separate statements outside comments and common quoted literals.
const sqlTokens=/'(?:''|[^'])*'|"(?:""|[^"])*"|\x60[^\x60]*\x60|--[^\n]*|\/\*[\s\S]*?\*\/|;|\b(?:order\s+by|group\s+by|select|from|where|join|limit|and|or|as|having|asc|desc|update|set|insert|into|delete|values|count|null)\b/gi
function sqlParts(text){
 let parts=[],start=0
 for(const m of text.matchAll(sqlTokens))if(m[0]===';'){
  parts.push({start,end:m.index+1,text:text.slice(start,m.index+1).trim()});start=m.index+1
 }
 parts.push({start,end:text.length,text:text.slice(start).trim()})
 return parts.filter(p=>p.text&&p.text!==';')
}
function sqlRange(t,scope){
 const editor=$('[data-input=sql]',activePane()||document),a=editor?.selectionStart||0,b=editor?.selectionEnd||0
 const selected=t.sql.slice(a,b).trim()
 if(scope==='all')return t.sql
 if(scope==='selected'||scope==='auto'&&selected)return selected
 const parts=sqlParts(t.sql)
 return (parts.find(p=>p.end>a)||parts.at(-1))?.text||''
}
function sqlFormat(text){
 if(text.length>90000){toast('演示只格式化 90,000 字符以内的脚本');return text}
 return text.replace(sqlTokens,(s,idx)=>/^[a-z]/i.test(s)?(idx&&/^(from|where|order|group|limit|join|having|values|set)/i.test(s)&&!/\n[ \t]*$/.test(text.slice(Math.max(0,idx-80),idx))?'\n':'')+s.toUpperCase():s).replace(/[ \t]+\n/g,'\n').trim()
}
function sqlSimulate(text){
 const q=text.replace(/^(?:\s|--[^\n]*\n|\/\*[\s\S]*?\*\/)*/,'')
 const name=q.match(/\b(?:from|into|update)\s+(?:[\w".\x60]+\.)?["\x60]?(\w+)/i)?.[1]?.toLowerCase()
 if(!name||!hasKey(S.schema,name)&&!dbIsView(name))return {error:'示例库中找不到该表或视图。可以尝试 orders 或 order_summary。'}
 const read=/^select\b/i.test(q)
 if(!read&&dbIsView(name))return {error:'示例视图仅供查询。'}
 if(!read&&!/^(update|insert|delete)\b/i.test(q))return {error:'仅演示 SELECT 与常见数据修改语句。结构变更请从设计表进入。'}
 if(!read&&S.settings.db.readonly)return {error:'已开启只读保护。此语句需要允许编辑。'}
 const count=/count\s*\(/i.test(q)
 const rows=dbRows({kind:'sql',table:name,executed:q})
 return {text,name,ms:6+text.length%17,affected:!read,label:read?(count?1:rows.length)+' 行':'影响 1 行（模拟）'}
}
function showResult(t,index){
 const r=t.results?.[index];if(!r)return
 if(t.staged?.length||t.pendingTxn?.length&&r.name!==t.table)return toast('请先保存表格或结束当前表的事务')
 Object.assign(t,{resultIndex:index,table:r.name,executed:r.text,pageNum:0,filter:'',sort:undefined,row:undefined})
}
function runQuery(t,w,scope='auto'){
 if(t?.kind!=='sql'||t.busy||t.restored||t.tunnelLost||t.control)return
 if(t.staged?.length)return toast('请先保存或撤销表格修改')
 const query=sqlRange(t,scope).trim()
 if(!query)return toast(scope==='selected'?'请先选中 SQL 语句':'请输入 SQL 语句')
 const parts=sqlParts(query)
 if(!parts.length||parts.length>20)return toast('演示每次支持 1 至 20 条语句')
 const job=t.job={title:'正在执行 '+parts.length+' 条语句'}
 t.busy=true;t.err='';render()
 setTimeout(()=>{
  const owner=S.windows.find(x=>tid(t.id,x)===t)
  if(t.job!==job||!owner)return
  t.busy=false;delete t.job
  const results=parts.map(p=>sqlSimulate(p.text))
  const failure=results.find(r=>r.error)
  if(failure){t.err=failure.error;t.ran=false}
  else if(t.pendingTxn?.length&&results.some(r=>r.name!==t.table)){toast('请先提交或回滚当前表的事务')}
  else{
   t.results=results;t.ran=true;showResult(t,0)
   S.sqlhistory.unshift({name:now()+' · '+t.table,sql:query,rid:t.rid});S.sqlhistory=S.sqlhistory.slice(0,40)
   if(owner.active===t.id)rememberSide(owner,t)
  }
  render()
 },680)
}
function sqlAction(a,b,c,el){
 const t=active(),w=win(),p=profile(t?.rid)
 if(['savesql','runmenu','sqlformat','plan','examplesql','cancelquery','resultset'].includes(a)&&t?.kind!=='sql')return true
 switch(a){
 case 'query':{
  w.selected.db=b
  if(add({...queryTab(b,'新建查询'),sql:'',savedText:'',executed:'',ran:false}))activePane()?.querySelector('[data-input=sql]')?.focus()
  return true}
 case 'savedquery':{
  const q=(+c?S.sqlhistory:S.savedSQL)[+b],rid=profile(q?.rid)?.id||dbKey()
  if(!rid)profileDialog('db')
  else if(q)add({...queryTab(rid,q.name),sql:q.sql,savedText:q.sql,ran:false,savedId:+c?'':q.id})
  return true}
 case 'savesql':
  askText('保存查询','查询名称',t.title,name=>{
   const old=S.savedSQL.find(q=>q.id===t.savedId)
   const value={name,sql:t.sql,rid:t.rid}
   if(old)Object.assign(old,value)
   else S.savedSQL.unshift({...value,id:t.savedId=uid()})
   t.savedText=t.sql;t.title=name;t.dirty=false;render();toast('查询已保存')
  });return true
 case 'runmenu':pop(el,[['runquery:current','运行当前语句','play'],['runquery:selected','运行选中内容','text-select'],['runquery:all','运行全部','list-start','Ctrl ⇧ Enter'],'-',['dbscript','打开 SQL 脚本','file-code-2']]);return true
 case 'runquery':runQuery(t,w,b||'auto');return true
 case 'cancelquery':t.busy=false;delete t.job;toast('已停止执行');break
 case 'resultset':showResult(t,+b);break
 case 'sqlformat':t.sql=sqlFormat(t.sql);t.dirty=t.sql!==(t.savedText??sqlSample);break
 case 'plan':modal('执行计划 · 示例',`<pre class="sample">Limit  (cost=4.31..4.36)\n  Sort  ·  id DESC\n    Seq Scan  ·  ${esc(t.table)}\n      Filter  ·  status</pre>`,btn('dismiss','完成','','primary'));return true
 case 'examplesql':add({...queryTab(t.rid,'查询示例'),sql:sqlExample,savedText:sqlExample,ran:false});return true
 case 'txn':if(!t.staged?.length)t.userTxn=t.txn=true;break
 case 'commit':commitData(t);return true
 case 'txnCommit':
  ask('提交事务',t.staged?.length?'同时保存本标签的表格修改并提交事务。':'提交当前标签中的事务，其他标签不受影响。',()=>{
   if(dbEdits(t).length&&S.settings.db.readonly)return toast('只读保护已开启，暂未提交')
   if(applyData(t)){render();toast('事务已提交')}
  },'提交');return true
 case 'rollback':
  t.staged=[];t.pendingTxn=[];t.txn=t.userTxn=false;toast('已撤销本标签中的修改');break
 case 'dbreadonly':S.settings.db.readonly=!S.settings.db.readonly;toast(S.settings.db.readonly?'只读保护已开启':'示例表允许编辑');break
 case 'sqlhint':openSqlHints();return true
 case 'dbmenu':pop(el,[t?.kind==='sql'&&['sqlhint','SQL 智能补全','list-filter','Ctrl Space'],['design','设计表','table-properties'],['dbimport','导入 CSV 或 SQL','upload'],['dbexport','导出数据','download'],p?.via&&['dbdrop','模拟 SSH 隧道中断','unplug'],['settings:db','数据库设置','settings']]);return true
 case 'dbdrop':
  if(t.txn||t.busy||t.staged?.length){toast('请先结束当前操作，再模拟断开');return true}
  t.tunnelLost=true;t.ran=false;delete t.results;break
 case 'dbretry':
  if(sshIssue(p.via)){toast(sshIssue(p.via));return true}
  delete t.tunnelLost;toast('隧道已恢复，请手动执行查询');break
 case 'dbimport':case 'dbexport':case 'dbscript':
  if(t?.tool!=='db'||t.restored||!p||t.tunnelLost||p.via&&sshIssue(p.via)){toast('请先打开已连接的数据库表或查询');return true}
  if(t.busy){toast('请等待当前查询完成');return true}
  if(a==='dbexport')dbExport(t)
  else pickFile('db')
  return true
 default:return false
 }
 render();return true
}

// Small local fixtures only. File actions stay attached to their originating tab.
function sqlChange(key,v,el){
 if(key==='dbengine'){dbEngineFields(v,true);return true}
 if(key==='dbexporttype'){$('#csv-extra').hidden=v!=='CSV';return true}
 if(key==='csvformat'){
  const form=el.closest('form')
  csvPreview(D.bytes,form.querySelector('[name=encoding]').value,form.querySelector('[name=delimiter]').value)
  return true
 }
 return false
}
function csvParse(body,sep){
 let out=[],row=[],cell='',quoted=false
 for(let i=0;i<body.length;i++){
  const ch=body[i]
  if(ch==='"'){
   if(quoted&&body[i+1]==='"'){cell+='"';i++}
   else quoted=!quoted
  }else if(!quoted&&(ch===sep||ch==='\n'||ch==='\r')){
   row.push(cell);cell=''
   if(ch!==sep){
    if(row.length>1||row[0])out.push(row)
    row=[];if(ch==='\r'&&body[i+1]==='\n')i++
   }
  }else cell+=ch
  if(out.length>101||row.length>100||cell.length>4096)throw Error('演示上限为 100 行数据、100 列，每格最多 4096 字符。')
 }
 if(quoted)throw Error('引号未闭合，请检查分隔符和文件内容。')
 if(cell||row.length)out.push([...row,cell])
 if(out.length>101)throw Error('演示上限为 100 行数据。')
 if(out.length<2||out.some(r=>r.length!==out[0].length))throw Error('需要表头和等长的数据行，请检查分隔符。')
 return out
}
const csvSeps=[['comma','逗号 ,'],['tab','制表符'],['semi','分号 ;']]
const csvSep=name=>name==='tab'?'\t':name==='semi'?';':','
function csvPreview(bytes,encoding='utf-8',delimiter='comma'){
 const name=dbTableName(active()),columns=S.schema[name]
 let csv=[],issue=''
 try{csv=csvParse(new TextDecoder(encoding,{fatal:true}).decode(bytes),csvSep(delimiter))}
 catch(e){issue=e.message.includes('演示')||e.message.includes('分隔符')?e.message:'无法解码，请切换字符编码。'}
 const ranges=csv[0]?.map((n,i)=>[i,n.slice(0,48)+' · '+String(csv[1][i]).slice(0,24)])||[]
 const option=(l,k,choices,v)=>select(l,k,opt(choices,v)).replace('<select ','<select data-change="csvformat" ')
 const mapping=columns.map((col,j)=>{
  let index=csv[0]?.indexOf(col)
  if(index<0&&ranges.length===columns.length)index=j
  return select(esc(col),'map'+j,opt([['-1','留空'],...ranges],index))
 }).join('')
 modal('导入 CSV',`<div class="stack"><div class="two">${option('编码','encoding',[['utf-8','UTF-8'],['gb18030','GB18030'],['utf-16le','UTF-16 LE']],encoding)}${option('分隔符','delimiter',csvSeps,delimiter)}</div>
 ${issue?hint(esc(issue),true):`<small>${esc(name)}　·　${csv.length-1} 行　·　为目标字段选择来源列，右侧为首行示例</small><div class="two csv-map">${mapping}</div>${hint('数据先暂存在当前标签，手动保存后才生效。')}`}</div>`,issue?btn('dismiss','取消','','edge'):foot('暂存数据'),550,'csv-import')
 Object.assign(D,{bytes,csv,tab:active()})
}
async function sqlImportFile(file){
 const t=active(),w=win(),bytes=await file.arrayBuffer()
 if(t?.tool!=='db'||w!==win()||active()!==t||t.tunnelLost||t.busy||t.restored)return toast('请在原数据库标签重新选择文件')
 if(/\.sql$/i.test(file.name)){
  const sql=new TextDecoder('utf-8',{fatal:true}).decode(bytes)
  if(!sql.trim())return toast('SQL 文件为空')
  add({...queryTab(t.rid,file.name),sql,savedText:sql,ran:false,executed:''});toast('脚本已打开，等待手动执行')
 }else if(/\.csv$/i.test(file.name)){
  if(dbIsView(t.table))return toast('示例视图只读，请打开目标数据表')
  if(t.kind==='design'||t.kind==='sql'&&(!t.ran||/count\s*\(/i.test(t.executed)||t.results?.[t.resultIndex]?.affected))return toast('请先打开目标数据表')
  dbWritable(()=>csvPreview(bytes))
 }else toast('请选择 .sql 或 .csv 文件')
}
function dbExport(t){
 const name=dbTableName(t),n=dbRecords(name).length,view=dbIsView(name)
 modal('导出数据',`<div class="stack">${line((view?'示例视图 ':'示例表 ')+name,view?'导出视图的全部行。':'仅导出已提交的整表数据。',n+' 行')}${select('格式','type',opt(view?['CSV','JSON']:['CSV','SQL','JSON'],'CSV')).replace('<select ','<select data-change="dbexporttype" ')}
 <div id="csv-extra">${select('CSV 分隔符','delimiter',opt(csvSeps,'comma'))}</div><small>导出编码为 UTF-8</small></div>`,foot('导出文件'),412,'exportdb')
 D.tab=t
}
function sqlSubmit(form,f){
 if(!['csv-import','exportdb'].includes(form))return false
 const t=active()
 if(!t||t!==D.tab||t.busy||t.tunnelLost){dismiss();toast('标签已变更，请重试');return true}
 const name=dbTableName(t),cols=dbColumns(name),rows=dbRecords(name),csv=D.csv
 const importing=form==='csv-import'
 const indices=cols.map((_,j)=>+f['map'+j])
 if(importing&&(!csv?.length||!indices.some(i=>i>=0))){toast('请至少映射一列');return true}
 modal(importing?'正在导入':'正在导出',line(name,'取消后不会修改示例数据或下载文件。',ic('loader-circle')),btn('dismiss','取消','','edge'),410)
 const dialog=D
 setTimeout(()=>{
  if(D!==dialog||active()!==t)return
  dismiss()
  if(importing){
   if(S.settings.db.readonly)return toast('当前表为只读')
   let i=Math.min(0,...dbEdits(t).map(e=>e.i))
   for(const r of csv.slice(1).reverse())dbStage(t,{i:--i,add:indices.map(i=>r[i]??'')})
   t.pageNum=0;t.panel='data';render();return toast('已暂存 '+(csv.length-1)+' 行，请检查后保存')
  }
  const safe=v=>{const x=String(v);return '"'+(/^\s*[+=@-]/.test(x)?"'":'')+x.replace(/"/g,'""')+'"'}
  const s=f.type==='CSV'?'\ufeff'+[cols,...rows].map(r=>r.map(safe).join(csvSep(f.delimiter))).join('\r\n'):f.type==='JSON'?JSON.stringify(rows.map(r=>Object.fromEntries(cols.map((n,i)=>[n,r[i]]))),null,2):rows.map(row=>'INSERT INTO '+name+' VALUES ('+row.map(x=>"'"+String(x).replace(/'/g,"''")+"'").join(', ')+');').join('\n')
  download(name+'.'+f.type.toLowerCase(),s)
 },800)
 return true
}
