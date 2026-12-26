// Offline update, crash recovery, and the separation between the two.
;(async()=>{
 let count=0
 function ok(value,name){if(!value)throw Error('FAIL '+name);count++}
 const dialog=()=>$('#modal').textContent
 function change(key,v){
  const el=$('#modal [data-change="'+key+'"]')
  for(const o of el.querySelectorAll('option'))o.toggleAttribute('selected',o.value===v)
  el.dispatchEvent(new window.Event('change',{bubbles:true}))
 }
 const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms))
 async function attempt(stage){
  perform('checkall')
  if(D.updateStage){
   change('update-stage',stage);perform('updateall')
   for(let i=0;i<45&&$('.release-progress');i++)await wait(40)
  }
  if(D.ready)perform('updaterestart')
 }
 S=seed();S.guideSeen=true;render()
 settings();ok($('#modal [data-a="backup"]'),'backup from general settings')
 perform('first')
 ok(['GitHub','Standard','Full','轻量'].every(s=>dialog().includes(s)),'package choices')
 dismiss()
 applyComponent('ssh',false,true)
 const before=JSON.stringify(S.versions)
 for(const [stage,expected] of [['download','下载中断'],['verify','校验失败'],['switch','尚未迁移'],['migrate','内部快照'],['start','内部快照']]){
  await attempt(stage)
  ok(dialog().includes(expected)&&JSON.stringify(S.versions)===before,stage+' preserves versions')
  ok(dialog().includes('回滚')===['switch','migrate','start'].includes(stage),stage+' rollback boundary')
 }
 await attempt('ok')
 ok(S.versions.app==='0.1.1'&&S.disabled.ssh&&!S.installed.ssh&&!S.versions.db,'disabled retained, absent omitted')
 ok(Object.values(S.versions).every(v=>v===S.versions.app),'matching versions')
 perform('checkall');ok(dialog().includes('已是最新'),'latest')
 await attempt('start');ok(dialog().includes('回滚')&&S.versions.app==='0.1.1','rehearse a later failure without downgrading')
 dismiss()
 S=fullFixture()
 applyComponent('ssh',false)
 const dirty={...docTab('draft.md','unfinished'),stashed:true,dirty:true}
 const query={...queryTab('pg'),txn:true,userTxn:true,busy:true}
 const table=tab('db','table','orders',{rid:'pg',table:'orders',staged:[{}]})
 win().tabs.push(dirty);newWindow(blankWin()).tabs.push(query,table)
 S.tasks.push({name:'后台任务',state:'运行中'})
 render();await attempt('ok')
 ok(['[暂存]','未保存','未提交事务','执行中','orders','后台任务'].every(s=>dialog().includes(s)),'one close check across windows')
 perform('dismiss')
 ok(S.versions.app==='0.1.0'&&dirty.dirty&&query.txn,'cancel restart')
 await attempt('ok');perform('updatecontinue')
 ok(S.versions.app==='0.1.1'&&S.versions.db==='0.1.1'&&!S.versions.ssh,'update Full without reinstalling SSH')
 ok(query.txn&&dirty.dirty&&S.tasks[0].state==='运行中','simulated restart preserves edits and tasks')
 dismiss()
 applyComponent('ssh',true)
 const state=()=>JSON.stringify([S.versions,S.rows,S.remote,S.files,S.tasks,S.profiles,S.workspaces])
 const current=state(),origin=win()
 for(const [mode,path,tabs] of [['recent','最近布局',5],['fixed','固定布局',4],['empty','空工作空间',2]]){
  perform('recovery');change('recovery-layout',mode)
  ok($('#recovery-layout').textContent.includes(path),mode+' preview')
  submit('recovery-demo',{})
  const w=win(),t=active(),docs=w.tabs.filter(x=>x.kind==='doc')
  ok(w!==origin&&w.tabs.length===tabs&&w.splits.length===(mode==='recent'?1:0),mode+' scene')
  ok(w.tabs.filter(x=>x.tool==='ssh').every(x=>x.restored),mode+' no reconnection')
  if(mode!=='empty')ok(paneContent(w.tabs[0],w).includes('连接尚未关联'),mode+' missing connection')
  ok(docs.length===2&&docs.every(x=>x.dirty&&x.fresh&&!x.remote&&x.body),mode+' independent drafts')
  saveDoc(t);ok(D.form==='text',mode+' save as local file');dismiss()
  t.body='keep editing';perform('recovery');change('recovery-layout',mode);submit('recovery-demo',{})
  ok(win()===w&&active().body==='keep editing',mode+' repeated review preserves edits')
  ok(state()===current&&dirty.dirty&&query.txn,mode+' current data only')
 }
 console.log('PASS '+count+' U4 update and recovery checks')
})()
