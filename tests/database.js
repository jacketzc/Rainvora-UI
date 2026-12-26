// Full-bundle database prototype. Run against the offline build with tests/run.mjs.
{
 let passed=0
 function ok(test,label){if(!test)throw Error(label);passed++}
 function fresh(){dismiss();S=fullFixture();render();scene('data')}
 function action(a,detail=1){
  const el=$('[data-a="'+a+'"]')
  if(!el||el.hasAttribute('disabled'))throw Error('No enabled control: '+a)
  perform(a,el,{detail})
 }
 function cell(t,i,j,value){editCell(t,i,j);submit(D.form,{value})}
 function object(key){action(key);action(key,2)}
 fresh()
 const before=active(),count=win().tabs.length
 ok($$('.dbtree .branch').length===4&&$('.dbtree [data-a="dbschema:pg"]'),'four engines and a real schema branch')
 action('dbschema:pg');ok(!$('[data-a="table:pg:0"]'),'collapse schema')
 action('dbschema:pg');action('table:pg:3')
 ok(active()===before&&win().tabs.length===count&&win().selected.table==='events','single click selects only')
 action('table:pg:3',2)
 const tab1=active()
 ok(tab1.table==='events'&&tab1.rid==='pg'&&!tab1.preview&&win().tabs.length===count+1,'double click opens a regular tab')
 object('table:pg:3')
 ok(active()===tab1&&win().tabs.length===count+1,'reuse object tab')
 action('dbpanel:ddl')
 const fmt=$('.dbcode').textContent
 ok(/CREATE TABLE public\.events \(\n    id/.test(fmt)&&fmt.includes('\n    PRIMARY KEY')&&fmt.includes('\n    FOREIGN KEY'),'indented keys and references')
 action('ddlfmt:source');const raw=$('.dbcode').textContent
 ok(raw!==fmt&&raw.includes('create table'),'source definition')
 action('ddlfmt:pretty');action('ddlmenu');action('ddlfault')
 ok($('.dbcode').textContent===raw&&$('.notice'),'format failure falls back to source')
 action('refreshddl');ok($('.dbcode').textContent===fmt,'retry')
 action('ddlsql');ok(active().kind==='sql'&&active().sql===fmt&&!active().ran&&active().rid==='pg','new unsent SQL with original connection')
 action('dbfold:my');object('table:my:3')
 ok(active().rid==='my'&&active()!==tab1,'separate tabs for the same object on different connections')
 ok(ddlFor('orders','my').includes('\n    KEY idx_orders_status')&&ddlFor('orders','maria').includes('KEY idx_orders_status')&&ddlFor('orders','pg').includes('\nCREATE INDEX idx_orders_status'),'dialect-aware indexes')

 fresh();object('table:pg:4')
 const view=active(),viewResult=sqlSimulate('SELECT * FROM public.order_summary LIMIT 2;')
 ok(view.kind==='sql'&&!view.ran&&view.sql==='SELECT * FROM order_summary;'&&viewResult.name===view.table,'open view as unexecuted SQL')
 object('table:pg:4')
 ok(active()===view&&sqlSimulate('SELECT * FROM order_summary').name==='order_summary','reopen same view and query without schema')
 action('dbreadonly')
 view.results=[viewResult];view.ran=true;showResult(view,0);render()
 ok($$('.result tbody tr').length===2&&dbRows(view)[0].r.join(',')===[0,1,3].map(i=>S.rows.orders[0][i]).join(','),'view projects order columns')
 ok(!$('.result [data-cell]')&&!$('[data-a=addrow]')&&!$('[data-a=delrow]')&&sqlSimulate('DELETE FROM order_summary').error,'view remains read-only')
 action('design:selected')
 ok(active()===view,'view cannot redirect design to source table')
 fresh();action('dbreadonly')
 const t=active(),rows=S.rows.orders,initial=cp(rows)
 action('sortcol:0');action('page:next')
 const i=+$('.result tbody tr').dataset.a.split(':')[1]
 ok(i===35,'sort and paging preserve original row offsets')
 cell(t,i,1,'first');cell(t,i,1,'edited')
 ok(t.staged.length===1&&rows[i][1]===initial[i][1],'repeated edits are staged once')
 action('selectrow:34');action('delrow')
 ok($('.dbdeleted')&&rows.length===initial.length,'delete stays pending')
 action('delrow');ok(!$('.dbdeleted'),'undo delete')
 action('delrow');action('addrow')
 submit(D.form,{c0:'9999',c1:'new',c2:'paid',c3:'100',c4:'today'})
 cell(t,t.row,1,'saved')
 action('commit');action('yes')
 const stored=S.rows.orders
 ok(stored.length===initial.length&&stored[0][1]==='saved'&&!stored.some(r=>r[0]===initial[34][0])&&stored.find(r=>r[0]===initial[i][0])[1]==='edited','apply edits, delete and insert together')
 t.filter='saved';render()
 ok($$('.result tbody tr').length===1,'row filter')
 action('refreshdb');cell(t,0,1,'');action('rollback')
 ok(!t.txn&&S.rows.orders[0][1]==='saved','rollback keeps original value')
 action('txn');cell(t,0,1,'txn edit');action('commit')
 ok(t.userTxn&&t.pendingTxn.length===1&&!t.staged.length&&S.rows.orders[0][1]==='saved','explicit transaction defers persistence')
 cell(t,0,1,'discard');action('dbundo')
 ok(dbRows(t).find(r=>r.i===0).r[1]==='txn edit'&&applyData(t)&&S.rows.orders[0][1]==='txn edit','discard draft and commit saved transaction')
 cell(t,0,1,'outdated');S.rows.orders.unshift(initial[34])
 ok(!applyData(t)&&S.rows.orders[0][1]===initial[34][1],'concurrent insert cannot redirect an edit')
 fresh();action('dbreadonly');action('design')
 const design=active(),original=S.rows.orders[0][1]
 design.fields[1].name='buyer'
 action('addcol');action('addindex')
 submit(D.form,{name:'idx_buyer',column:'1',type:'普通'})
 action('ddlsave');ok($('.dbcode').textContent.includes('idx_buyer')&&S.schema.orders[1]==='customer','preview only')
 action('applydesign')
 ok(S.rows.orders[0][1]===original&&S.schema.orders[1]==='buyer'&&ddlFor('orders','pg').includes('idx_buyer'),'rename preserves data and commits index')
 ok(!dbColumns('order_summary').includes('customer')&&dbRecords('order_summary')[0].length===2,'renamed columns disappear from examples')
 action('dbfold:lite');object('table:lite:0');action('design')
 ok(!$('[data-a="rmcol:1"]')&&!$('[data-change="coltype:1"]')&&$('.dbdesign .info').textContent.includes('不自动重建'),'SQLite has no destructive rebuild path')
 console.log('Database checks',passed)
}
