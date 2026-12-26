const dbSelection=w=>profile(w.selected.db)?.tool==='db'?w.selected.db:firstConnection('db')
// The example view projects committed orders only and never stores a second row set.
const dbIsView=name=>hasKey(sqlViews,name)
const dbObjects=()=>Object.keys(S.schema).concat(Object.keys(sqlViews))
const dbColumns=name=>dbIsView(name)?sqlViews[name].filter(c=>S.schema.orders.includes(c)):S.schema[name]
function dbRecords(name){
 if(!dbIsView(name))return S.rows[name]
 const indices=dbColumns(name).map(c=>S.schema.orders.indexOf(c))
 return S.rows.orders.map(row=>indices.map(i=>row[i]))
}
function dbKey(){return active()?.tool==='db'&&active().rid||dbSelection(win())}
function dbTableName(t){
 const table=t?.tool==='db'?t.table:win().selected.table
 return hasKey(S.schema,table)||dbIsView(table)?table:'orders'
}
function dbSide(w){
 const current=dbSelection(w),k=section(w),hist=k==='history'
 if(['queries','history'].includes(k))return sideHead(hist?'查询历史':'已保存查询',ib('new:db','plus','新建查询'))+`<div class="tree">${(hist?(S.sqlhistory||[]):S.savedSQL).map((s,i)=>treeRow('savedquery:'+i+':'+Number(hist),'scroll-text',s.name)).join('')||'<small>暂无查询记录</small>'}</div>`
 const arrow=open=>ic(open?'chevron-down':'chevron-right',13)
 const tree=S.profiles.filter(p=>p.tool==='db').map(p=>{
  const open=!(w.fold['db'+p.id]??(p.id!==current)),pg=p.engine==='PostgreSQL',show=!pg||!w.fold['schema'+p.id]
  const head=treeRow('dbfold:'+p.id,arrow(open)+moduleMark('db',15),p.name,false,`<small>${esc(p.engine)}</small>`,'branch',`data-prof="${p.id}" aria-expanded="${open}"`)
  if(!open)return head
  const schema=pg?treeRow('dbschema:'+p.id,arrow(show)+ic('layers',14),'public',false,'','indent',`aria-expanded="${show}"`):''
  const tables=dbObjects().map((f,i)=>treeRow('table:'+p.id+':'+i,dbIsView(f)?ic('eye',15):mark('table',15,'var(--icon)'),f,current===p.id&&w.selected.table===f,dbIsView(f)?'<small>视图</small>':'',pg?'deep':'indent',`data-search="${esc(f)}"`)).join('')
  return head+schema+(show?tables:'')+treeRow('query:'+p.id,'square-plus','新建查询',false,'','indent blue')
 }).join('')
 return sideHead('数据库对象',ib('profile:db','plus','新建数据库连接')+ib(current?'query:'+current:'new:db','square-plus','新建 SQL 查询')+(current?ib('profile:db:'+current,'pencil','编辑连接'):''))+filterInput('查找表或视图')+`<div class="tree dbtree">${tree||btn('profile:db','添加连接','plus','edge')}</div><div class="sidefoot"><hr>${btn('design:selected','设计表','table-properties','snav')}${btn('rail:queries','已保存的查询','scroll-text','snav')}</div>`
}
// Fold state defaults to the currently selected connection. Preserve other branches when it changes.
function dbSelect(w,rid,table=''){
 const current=dbSelection(w)
 if(current!==rid&&current)w.fold['db'+current]??=false
 w.selected.db=rid;w.selected.table=table
}
function openDbObject(rid,table,kind='table'){
 const view=dbIsView(table)
 if(view&&kind==='design')return toast('示例视图只读，请选择数据表')
 if(view)kind='sql'
 for(const w of siblings()){
  const found=w.tabs.find(t=>t.kind===kind&&t.rid===rid&&t.table===table&&(!view||t.viewName===table))
  if(found){bring(w);found.stashed=false;dbSelect(w,rid,table);activate(found.id,w);return}
 }
 const t=tab('db',kind,(kind==='design'?'设计 · ':'')+table,{rid,table})
 if(view){
  const sql='SELECT * FROM '+table+';'
  Object.assign(t,{viewName:table,sql,savedText:sql,ran:false})
 }
 if(kind==='design')resetDesign(t)
 dbSelect(win(),rid,table);add(t)
}
function dbPath(t){
 const p=profile(t.rid),names=[p?.name,p?.via?'SSH · '+(profile(p.via)?.name||'隧道'):'',p?.engine==='PostgreSQL'?'public':'',t.table].filter(Boolean)
 const state=t.userTxn?t.pendingTxn?.length?'事务中 · 待提交':'事务中':dbIsView(t.table)?'只读视图':t.staged?.length?'有未保存的修改':S.settings.db.readonly?'只读':'可编辑'
 return `<div class="dbpath"><span class="dot green"></span><span class="truncate">${esc(names.join('　/　'))}</span>${spacer}<small>${state}</small></div>`
}
function dbContent(t,w){
 const p=profile(t.rid)
 if(!p)return empty('database','还没有连接','添加示例连接继续。',btn('profile:db','添加连接','plus','primary'))
 if(t.tunnelLost||p.via&&sshIssue(p.via))return dbOffline(t,p)
 if(t.kind==='sql')return sqlView(t,w)
 if(t.kind==='design')return designContent(t)
 const ddl=t.panel==='ddl'
 return `<div class="toptools dbtools">
 ${segment('dbpanel',[['data','数据'],['ddl','DDL']],ddl?'ddl':'data')}${sep}
 ${btn('query:'+t.rid,'新建查询','square-plus') }${btn('design','设计表','table-properties')}
 ${spacer}${!t.txn?btn('txn','事务','square-stack'):t.userTxn?btn('txnCommit','提交','check','green')+btn('rollback','回滚','undo-2','red'):btn('rollback','撤销修改','undo-2','red','撤销全部未保存的修改')}
 ${ib('dbreadonly',S.settings.db.readonly?'lock-keyhole':'lock-keyhole-open',S.settings.db.readonly?'当前只读，切换到可编辑':'允许编辑，切换为只读',S.settings.db.readonly?'':'amber')}
 ${!ddl?ib('inspect','panel-right','对象信息',w.inspect?'sel':''):''}${ib('dbmenu','ellipsis','数据库操作')}</div>
 ${dbPath(t)}
 ${ddl?ddlPanel(t):`<div class="grow dbarea"><div class="col grow">${dbGridTools(t)}${dbTable(t)}</div>${dbInspect(t,w)}</div>`}`
}
function dbGridTools(t){
 const sql=t.kind==='sql',pending=t.staged?.length||0,count=sql&&/count\s*\(/i.test(t.executed||'')
 if(t.row!=null){
  const n=+S.settings.db.rows,start=(t.pageNum||0)*n
  if(!dbRows(t).slice(start,start+n).some(x=>x.i===t.row))delete t.row
 }
 const removed=t.staged?.some(e=>e.i===t.row&&e.remove)
 return `<div class="toptools dbtools"><b class="small">${sql?esc(t.table):'数据'}</b>
 ${sql?'':ib('refreshdb','refresh-cw','刷新数据')}
 ${pending?btn('commit','保存 '+pending+' 项','save','amber')+(t.userTxn||sql?ib('dbundo','undo-2','撤销全部未保存的修改'):''):''}
 ${spacer}<input data-input="rowfilter" placeholder="筛选 · 回车" aria-label="筛选结果" value="${esc(t.filter)}">
 ${count||dbIsView(t.table)?'':ib('addrow','plus','添加记录')+ib('delrow',removed?'undo-2':'trash-2',removed?'撤销删除':'删除选中记录','',16,t.row==null?'disabled':'')}
 ${ib('dbexport','download','导出数据')}</div>`
}
// Retain source offsets throughout filtering, sorting and paging. Draft inserts have negative IDs.
const dbEdits=t=>[...(t.pendingTxn||[]),...(t.staged||[])]
function dbRows(t){
 const name=dbTableName(t),cols=dbColumns(name),s=t.kind==='sql'?t.executed||'':''
 const rowsById=dbRecords(name).map((r,i)=>({i,r:r.slice()}))
 const inserted=[]
 for(const e of dbEdits(t)){
  if(e.add){rowsById[e.i]={i:e.i,r:e.add.slice(),added:true};inserted.unshift(rowsById[e.i])}
  else if(e.remove&&rowsById[e.i])rowsById[e.i].removed=true
  else if(rowsById[e.i])rowsById[e.i].r[e.j]=e.val
 }
 let rows=rowsById
 const status=s.match(/status\s*=\s*'(\w+)'/i)?.[1]
 if(status)rows=rows.filter(x=>x.r[cols.indexOf('status')]===status)
 if(t.filter)rows=rows.filter(x=>x.r.join(' ').toLowerCase().includes(t.filter.toLowerCase()))
 if(t.sort!=null)rows.sort((a,b)=>String(a.r[t.sort]).localeCompare(String(b.r[t.sort]),'zh',{numeric:true})*(t.desc?-1:1))
 const lim=s.match(/limit\s+(\d+)/i)?.[1]
 if(lim!=null)rows=rows.slice(0,+lim)
 return inserted.concat(rows)
}
function dbTable(t){
 const name=dbTableName(t),cols=dbColumns(name),rows=dbRows(t)
 if(t.kind==='sql'&&/count\s*\(/i.test(t.executed||''))return `<div class="zone"><small>COUNT(*)</small><h1>${rows.length}</h1></div>`
 const pageSize=Number(S.settings.db.rows),pages=Math.ceil(rows.length/pageSize)||1,page=t.pageNum=Math.max(0,Math.min(t.pageNum||0,pages-1))
 const visible=rows.slice(page*pageSize,(page+1)*pageSize)
 function row({i,r,added,removed},n){
  const number=removed?'−':added?'+':page*pageSize+n+1
  return `<tr data-a="selectrow:${i}" class="${t.row===i?'sel':''} ${removed?'dbdeleted':''}"><td class="faint">${number}</td>${r.map((val,j)=>{
   const changed=added||dbEdits(t).some(x=>x.i===i&&x.j===j)
   const text=cols[j]==='status'?`<span class="dbval ${val==='paid'?'green':val==='pending'?'amber':val==='failed'?'red':'blue'}"><span class="dot"></span>${esc(val)}</span>`:esc(val)
   if(dbIsView(name))return `<td>${text}</td>`
   return `<td data-cell="${i}:${j}" class="${changed?'changed':''}" title="${removed?'已标记删除':'双击编辑单元格'}">${text}</td>`
  }).join('')}</tr>`
 }
 return `<div class="scroll grow result"><table><thead><tr><th>#</th>${cols.map((c,j)=>`<th class="hit" data-a="sortcol:${j}">${esc(c)} ${t.sort===j?ic(t.desc?'arrow-down':'arrow-up',12):''}</th>`).join('')}</tr></thead>
 <tbody>${visible.map(row).join('')}</tbody></table>
 ${rows.length?'':empty('table-2','无匹配行','调整筛选条件后再试。')}</div>
 <div class="docfoot"><span>${rows.length} 行 · 模拟结果</span>${spacer}${ib('page:prev','chevron-left','上一页','',15,page?'':'disabled')}${page+1} / ${pages}${ib('page:next','chevron-right','下一页','',15,page<pages-1?'':'disabled')}</div>`
}
function dbWritable(go){
 if(!S.settings.db.readonly)return go()
 ask('只读模式','是否允许编辑本地示例数据？不会连接真实数据库。',()=>{S.settings.db.readonly=false;render();go()},'允许编辑')
}
function editCell(t,i,j){
 if(dbEdits(t).some(e=>e.i===i&&e.remove))return toast('请先撤销删除')
 const draft=dbEdits(t).find(e=>e.i===i&&e.add)
 const val=dbEdits(t).findLast(e=>e.i===i&&e.j===j)?.val??draft?.add[j]??S.rows[t.table]?.[i]?.[j]
 dbWritable(()=>{
  modal('编辑单元格',field(t.table+' · '+S.schema[t.table][j],'value',val).replace('<input ','<input autofocus '),foot('暂存'),410,'dbcell:'+i+':'+j)
 })
}
function dbStage(t,e){
 t.staged??=[]
 if(!e.add)e.before=JSON.stringify(S.rows[t.table][e.i])
 t.staged.push(e);t.txn=true
}
function applyData(t){
 const edits=dbEdits(t),rows=S.rows[t.table]
 if(edits.some(e=>e.before&&e.before!==JSON.stringify(rows[e.i]))){
  toast('原记录已变化，请撤销修改后刷新数据');return false
 }
 if(edits.length)S.rows[t.table]=dbRows({...t,kind:'table',filter:'',sort:null}).filter(row=>!row.removed).map(row=>row.r)
 t.staged=[];t.pendingTxn=[];t.txn=false;t.userTxn=false;delete t.row
 return true
}
function commitData(t){
 const count=t.staged?.length||0
 if(t.userTxn){
  if(!count)return toast('没有待保存的修改')
  return dbWritable(()=>{t.pendingTxn=dbEdits(t);t.staged=[];delete t.row;render();toast('修改已保存到事务，提交后生效')})
 }
 if(!count){t.txn=false;render();return toast('已结束模拟事务')}
 dbWritable(()=>ask('提交更改',`将对示例表 ${t.table} 应用 ${count} 项修改。`,()=>{
  if(applyData(t)){render();toast('模拟事务已提交')}
 },'提交'))
}

// The prototype stores names and example rows in S.schema / S.rows. Types and indexes are optional.
function dbDefinition(table){
 const fields=S.schema[table].map((name,i)=>{
  const type=['id','stock','user_id'].includes(name)?'INTEGER':['total','price'].includes(name)?'DECIMAL':name==='created_at'?'TIMESTAMP':'VARCHAR'
  return {name,type,nullable:i>0,reference:table==='events'&&name==='user_id'}
 })
 const indexes=table==='orders'?[{name:'idx_orders_status',column:2}]:[]
 return cp(S.tableMeta?.[table]||{fields,indexes})
}
function ddlFor(table,rid=dbKey(),source=false,def=dbDefinition(table)){
 const engine=profile(rid)?.engine,inline=['MariaDB','MySQL'].includes(engine)
 const target=engine==='PostgreSQL'?'public.'+table:table
 const {fields,indexes}=def,types={VARCHAR:'VARCHAR(120)',DECIMAL:'DECIMAL(12, 2)'}
 const lines=fields.map(f=>f.name+' '+(types[f.type]||f.type)+(f.nullable?'':' NOT NULL'))
 lines.push('PRIMARY KEY ('+fields[0].name+')')
 const extras=[]
 for(const index of indexes){
  const cols=' ('+fields[index.column].name+')',unique=index.unique?'UNIQUE ':''
  if(inline)lines.push(unique+'KEY '+index.name+cols)
  else extras.push('CREATE '+unique+'INDEX '+index.name+' ON '+target+cols+';')
 }
 for(const f of fields)if(f.reference)lines.push('FOREIGN KEY ('+f.name+') REFERENCES '+(engine==='PostgreSQL'?'public.':'')+'customers (id)')
 const sql='CREATE TABLE '+target+' (\n    '+lines.join(',\n    ')+'\n);'+(extras.length?'\n\n'+extras.join('\n'):'')
 return source?sql.replace(/\s*\n\s*/g,' ').replace(/\b(?:CREATE|TABLE|PRIMARY|KEY|UNIQUE|INDEX|ON|FOREIGN|REFERENCES|NOT|NULL)\b/g,x=>x.toLowerCase()):sql
}
function ddlText(t){return ddlFor(dbTableName(t),t.rid,t.ddlSource||t.ddlFault)}
function ddlPanel(t){
 const source=t.ddlSource||t.ddlFault
 return `<div class="toptools dbtools">${segment('ddlfmt',[['pretty','格式化'],['source','源定义']],source?'source':'pretty')}
 ${ib('refreshddl','refresh-cw','刷新定义')}${spacer}${ib('copyddl','copy','复制 DDL')}${ib('ddlfile','download','另存为 .sql')}
 ${btn('ddlsql','在新查询中打开','square-plus','edge')}${ib('ddlmenu','ellipsis','DDL 操作')}</div>
 ${t.ddlFault?hint('格式化失败，已显示源定义。刷新后重试。',true):''}
 <pre class="scroll grow dbcode" tabindex="0" aria-label="DDL 只读">${highlight(ddlText(t),true)}</pre>
 <div class="docfoot">${esc(profile(t.rid).engine)} · 只读${spacer}${source?'源定义':'四空格缩进'}</div>`
}
function dbInspect(t,w){
 if(!w.inspect)return ''
 const name=dbTableName(t),p=profile(t.rid)
 if(dbIsView(name))return `<aside class="inspect scroll"><div class="between"><b>对象信息</b>${ib('inspect','x','隐藏信息')}</div><h3>${esc(name)}</h3><small>${esc(p.engine)}　·　只读视图</small><pre>${dbColumns(name).map(esc).join('\n')}</pre></aside>`
 return `<aside class="inspect scroll"><div class="between"><b>对象信息</b>${ib('inspect','x','隐藏信息')}</div>
 <h3>${esc(name)}</h3><small>${esc(p.engine)}　·　表</small>
 ${segment('dbinfo',[[0,'字段'],[1,'DDL']],t.ddl?1:0)}
 ${t.ddl?btn('fullddl','查看完整 DDL','arrow-up-right','link')+`<pre>${highlight(ddlFor(name,t.rid),true)}</pre>`:S.schema[name].map((c,j)=>`<button data-a="fieldinfo:${j}">${ic(j?'columns-2':'key-round',14)}${esc(c)}</button>`).join('')}</aside>`
}
function resetDesign(t){
 const {fields,indexes}=dbDefinition(t.table)
 t.fields=fields.map((f,i)=>({...f,origin:i}));t.indexes=indexes;t.dirty=false
}
function designView(selected=false){
 const rid=selected?dbSelection(win()):dbKey()
 if(!rid)return profileDialog('db')
 openDbObject(rid,dbTableName(selected?null:active()),'design')
}
function designContent(t){
 if(!t.indexes)resetDesign(t)
 const lite=profile(t.rid).engine==='SQLite'
 const fields=t.fields.map((c,i)=>{
  const fixed=!i||lite&&c.origin!=null||c.reference
  return `<tr><td><input data-input="column" data-n="${i}" value="${esc(c.name)}" aria-label="字段名" ${!i?'readonly':''}></td>
  <td>${fixed?esc(c.type):choose('coltype:'+i,['INTEGER','VARCHAR','DECIMAL','TIMESTAMP','TEXT'],c.type,'字段类型')}</td>
  <td>${fixed||lite?(c.nullable?'是':'否'):toggle('nullable:'+i,c.nullable,'允许为空',false)}</td>
  <td class="small">${!i?'主键':c.reference?'外键':''}</td>
  <td>${fixed?'':ib('rmcol:'+i,'trash-2','移除字段')}</td></tr>`
 }).join('')
 const indexes=t.indexes.map((idx,i)=>`<tr><td>${esc(idx.name)}</td><td>${esc(t.fields[idx.column]?.name)}</td><td>${idx.unique?'唯一':'普通'}</td><td>${ib('rmindex:'+i,'trash-2','移除索引')}</td></tr>`).join('')
 return `<div class="toptools dbtools"><b class="truncate">设计表 · ${esc(t.table)}</b>${spacer}${t.dirty?btn('resetdesign','撤销修改','undo-2'):''}${btn('ddlsave','预览变更','save','primary')}</div>
 ${dbPath(t)}<div class="scroll grow dbdesign">
 ${lite?hint('SQLite 仅演示添加字段、重命名和索引调整，不自动重建表。'):''}
 <div class="between"><h3>字段</h3>${btn('addcol','添加字段','plus','edge')}</div>
 <div class="scroll"><table><thead><tr><th>名称</th><th>类型</th><th>允许为空</th><th>约束</th><th></th></tr></thead><tbody>${fields}</tbody></table></div>
 <div class="between"><h3>索引</h3>${btn('addindex','添加索引','plus','edge')}</div>
 <div class="scroll"><table><thead><tr><th>名称</th><th>字段</th><th>类型</th><th></th></tr></thead><tbody>${indexes||'<tr><td colspan="4" class="small">暂无索引</td></tr>'}</tbody></table></div></div>`
}
function designError(t){
 const names=t.fields.map(f=>f.name.trim().toLowerCase())
 if(names.some(n=>!n)||new Set(names).size!==names.length)return '字段名称不能为空或重复'
 if(names.some(n=>!/^[a-z_][a-z0-9_]*$/i.test(n)))return '此示例的字段名仅支持字母、数字和下划线，且不能以数字开头'
 if(S.windows.some(w=>w.tabs.some(x=>x!==t&&x.tool==='db'&&x.table===t.table&&(x.txn||x.kind==='design'&&x.dirty))))return '请先处理此表在其他标签中的未提交更改'
 return ''
}
function applyDesign(t){
 const error=designError(t)
 if(error){toast(error);return false}
 const fields=t.fields.map(({origin,...f})=>({...f,name:f.name.trim()}))
 S.rows[t.table]=S.rows[t.table].map(r=>t.fields.map(f=>r[f.origin]??''))
 S.schema[t.table]=fields.map(f=>f.name)
 S.tableMeta??={};S.tableMeta[t.table]={fields,indexes:cp(t.indexes)}
 for(const w of S.windows)for(const x of w.tabs)if(x.table===t.table&&x.kind==='design')resetDesign(x)
 return true
}
function previewDesign(t){
 const error=designError(t)
 if(error)return toast(error)
 const removed=S.schema[t.table].filter((name,i)=>!t.fields.some(f=>f.origin===i))
 const warn=removed.length?hint('应用后将删除字段及其数据 · '+removed.map(esc).join('、'),true):''
 modal('预览变更 · '+t.table,warn+`<pre class="dbcode">${highlight(ddlFor(t.table,t.rid,false,t),true)}</pre>`,btn('dismiss','取消','','edge')+btn('applydesign','应用到示例表','','primary','',t.dirty?'':'disabled'),600)
}

// Route database controls through the shared event dispatcher.
function dbAction(a,b,c,el,ev){
 const t=active(),w=win()
 switch(a){
 case 'dbfold':{
  const key='db'+b;w.fold[key]=!(w.fold[key]??(b!==dbSelection(w)))
  if(!w.fold[key])dbSelect(w,b)
  break
 }
 case 'dbschema':w.fold['schema'+b]=!w.fold['schema'+b];break
 case 'table':{
  const name=dbObjects()[+c];dbSelect(w,b,name)
  // Keep the clicked element alive until the second click, including inside a filtered tree.
  if(ev?.detail===2)openDbObject(b,name)
  else if(el?.closest('.dbtree')){
   const tree=el.closest('.dbtree')
   $$('[data-search]',tree).forEach(x=>x.classList.toggle('sel',x===el))
   const edit=$('[data-a^="profile:db:"]',tree.closest('.side'))
   if(edit)edit.dataset.a='profile:db:'+b
   const query=$('.sidehead [data-a^="query:"]',tree.closest('.side'))
   if(query)query.dataset.a='query:'+b
   saveLater()
  }
  return true
 }
 case 'inspect':w.inspect=!w.inspect;break
 case 'dbinfo':t.ddl=!!+b;break
 case 'dbpanel':t.panel=b;break
 case 'fullddl':{
  const name=dbTableName(t)
  if(t.kind!=='table')openDbObject(t.rid,name)
  if(active()?.kind==='table')active().panel='ddl'
  break
 }
 case 'ddlfmt':t.ddlSource=b==='source';break
 case 'refreshddl':if(t.ddlFault)t.ddlSource=false;t.ddlFault=false;toast('已刷新示例定义');break
 case 'copyddl':copyText(ddlText(t));return true
 case 'ddlfile':download(t.table+'.sql',ddlText(t),'application/sql');return true
 case 'ddlsql':add({...queryTab(t.rid,t.table+'.sql'),table:t.table,sql:ddlText(t),ran:false,executed:'',dirty:true});return true
 case 'ddlmenu':pop(el,[['ddlfault','模拟格式化失败','triangle-alert']]);return true
 case 'ddlfault':t.ddlFault=true;break
 case 'fieldinfo':{
  const f=dbDefinition(dbTableName(t)).fields[+b]
  modal('字段信息',line('名称','',esc(f.name))+line('类型','',esc(f.type))+line('允许为空','',f.nullable?'是':'否')+line('约束','',!+b?'主键':f.reference?'外键 · customers.id':'无'),btn('dismiss','完成','','primary'),380);return true
 }
 case 'sortcol':t.desc=t.sort===+b?!t.desc:false;t.sort=+b;t.pageNum=0;delete t.row;break
 case 'page':t.pageNum=(t.pageNum||0)+(b==='next'?1:-1);delete t.row;break
 case 'refreshdb':t.filter='';t.pageNum=0;delete t.row;toast('已刷新数据，保留未提交的修改');break
 case 'selectrow':{
  t.row=+b
  $$('tbody tr',activePane()).forEach(x=>x.classList.toggle('sel',x.dataset.a==='selectrow:'+b))
  const del=$('[data-a=delrow]',activePane())
  if(del){
   const undo=t.staged?.some(e=>e.i===t.row&&e.remove)
   del.disabled=false;del.removeAttribute('disabled');del.innerHTML=ic(undo?'undo-2':'trash-2')
   del.title=undo?'撤销删除':'删除选中记录';del.setAttribute('aria-label',del.title)
  }
  return true
 }
 case 'addrow':dbWritable(()=>modal('新增记录','<div class="stack">'+S.schema[t.table].map((n,i)=>field(n,'c'+i)).join('')+'</div>',foot('暂存'),405,'addrow'));return true
 case 'delrow':{
  const i=t.row
  if(i==null)return true
  dbWritable(()=>{
   const staged=t.staged||[]
   if(staged.some(e=>e.i===i&&e.add))t.staged=staged.filter(e=>e.i!==i)
   else if(staged.some(e=>e.i===i&&e.remove))t.staged=staged.filter(e=>e.i!==i||!e.remove)
   else dbStage(t,{i,remove:true})
   if(!t.staged.length&&!t.userTxn)t.txn=false
   render()
  });return true
 }
 case 'dbundo':t.staged=[];t.txn=!!t.userTxn;delete t.row;toast('已撤销未保存的修改');break
 case 'design':designView(b==='selected');return true
 case 'resetdesign':resetDesign(t);break
 case 'addcol':t.fields.push({name:'new_field',type:'TEXT',nullable:true});t.dirty=true;break
 case 'rmcol':{
  const i=+b,f=t.fields[i]
  if(!i||f.reference||profile(t.rid).engine==='SQLite'&&f.origin!=null)return true
  if(t.indexes.some(idx=>idx.column===i)){toast('请先移除该字段上的索引');return true}
  t.fields.splice(i,1);t.indexes.forEach(idx=>{if(idx.column>i)idx.column--});t.dirty=true;break
 }
 case 'addindex':{
  const cols=t.fields.map((f,i)=>[i,f.name])
  modal('添加索引','<div class="stack">'+field('索引名称','name','idx_'+t.table+'_')+select('字段','column',opt(cols,1))+select('类型','type',opt(['普通','唯一'],'普通'))+'</div>',foot('添加'),410,'dbindex');return true
 }
 case 'rmindex':t.indexes.splice(+b,1);t.dirty=true;break
 case 'ddlsave':previewDesign(t);return true
 case 'applydesign':dismiss();dbWritable(()=>{if(applyDesign(t)){render();toast('已更新示例表结构')}});return true
 default:return false
 }
 render();return true
}
function dbChange(key,v,el){
 const [a,i]=key.split(':')
 if(!['coltype','nullable'].includes(a))return false
 const t=active()
 t.fields[i][a==='coltype'?'type':'nullable']=v;t.dirty=true;render();return true
}
function dbSubmit(form,f){
 const [kind,idx,col]=form.split(':'),t=active()
 if(kind==='addrow'){
  const i=Math.min(0,...dbEdits(t).map(e=>e.i))-1
  dbStage(t,{i,add:S.schema[t.table].map((_,j)=>f['c'+j])})
  t.pageNum=0;t.row=i
 }else if(kind==='dbcell'){
  const i=+idx,j=+col,add=t.staged?.find(e=>e.i===i&&e.add)
  if(add)add.add[j]=f.value
  else{
   const old=t.pendingTxn?.findLast(e=>e.i===i&&e.j===j)?.val??t.pendingTxn?.find(e=>e.i===i&&e.add)?.add[j]??S.rows[t.table]?.[i]?.[j]
   t.staged=(t.staged||[]).filter(e=>e.i!==i||e.j!==j)
   if(String(old)!==f.value)dbStage(t,{i,j,val:f.value})
   if(!t.staged.length&&!t.userTxn)t.txn=false
  }
 }else if(kind==='dbindex'){
  const name=f.name.trim()
  if(!/^[a-z_][a-z0-9_]*$/i.test(name)||t.indexes.some(x=>x.name.toLowerCase()===name.toLowerCase())){
   toast('索引名称无效或已存在');return true
  }
  t.indexes.push({name,column:+f.column,unique:f.type==='唯一'});t.dirty=true
 }else return false
 dismiss();render();return true
}
