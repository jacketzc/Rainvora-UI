// U1. Exercise normal controls and the same DOM events used by the review scenarios.
;(()=>{
 let count=0
 function ok(value,message){
  if(!value)throw Error('FAIL '+message)
  count++
 }
 function fresh(k){
  dismiss();S=fullFixture();render()
  if(k)scene(k)
  else $('.wsrow').click()
  return win()
 }
 function click(a,root=document){
  const el=$('[data-a="'+a+'"]',root)
  if(!el)throw Error('Missing '+a)
  el.click()
 }
 function send(node,type,fields={}){
  const e=new window.Event(type,{bubbles:true,cancelable:true})
  Object.assign(e,fields)
  node.dispatchEvent(e)
 }
 function keypress(key,flags={}){
  send($('#modal form')||document.body,'keydown',{key,...flags})
 }
 function drag(id,to,u=.5,v=.5){
  const from=$('[data-tab="'+id+'"]'),rect=to.getBoundingClientRect()
  const fields={clientX:rect.left+rect.width*u,clientY:rect.top+rect.height*v,dataTransfer:{setData(){}}}
  send(from,'dragstart',fields);send(to,'dragover',fields)
  const hint=to.dataset.drop
  send(to,'drop',fields);send(from,'dragend',fields)
  return hint
 }
 const pane=id=>$('[data-pane="'+id+'"]')
 const ids=w=>w.tabs.map(t=>t.id).join()
 const colorsOf=w=>w.splits.map(g=>g.color).join()
 const intact=w=>w.splits.every(g=>validGrid(g.cells)&&g.cells.every(c=>tid(c.id,w)&&splitOf(w,c.id)===g)&&g.cells.some(c=>c.id===g.last))
 let w=fresh(),[term,query,doc,web,local]=w.tabs
 const order=ids(w),colors=colorsOf(w),[a,b]=w.splits
 ok(a.color!==b.color&&!a.name&&!b.name&&$$('.tabgroup').length===2,'two unlabeled swatches')
 send($('[data-input=sql]'),'focusin')
 ok(active()===query&&a.last===query.id&&w.tool==='ssh','keyboard focus in a pane follows its tab')
 w.widths.ssh=284;click('fold:sshcat1:0')
 const filter=$('[data-input=filter]');filter.value='Ubuntu';send(filter,'input')
 click('tab:'+doc.id)
 const draft='server: example\n# pending'
 const field=$('.editinput');field.value=draft;send(field,'input')
 click('tab:'+query.id)
 ok(w.active===query.id&&a.last===query.id&&pane(term.id)&&pane(query.id),'direct focus returns to same pair')
 ok(w.tool==='ssh'&&w.fold.sshcat1&&w.widths.ssh===284&&w.selected.ssh==='dev'&&$('[data-input=filter]').value==='Ubuntu','SSH tree independent of editor and SQL')
 click('tab:'+doc.id);ok($('.editinput').value===draft&&$$('.pane').length===1,'independent draft')
 keypress('s',{ctrlKey:true})
 ok(!doc.dirty&&S.files[doc.file]===draft&&w.tool==='ssh','save targets editor with SSH sidebar')
 click('tab:'+local.id);click('foldgroup:'+b.id)
 ok(b.fold&&!!$('.bundle')&&pane(web.id)&&pane(local.id),'fold only affects entries')
 click('tab:'+term.id);click('gotoGroup:'+b.id)
 ok(w.active===local.id&&b.fold&&colorsOf(w)===colors,'bundle keeps focus and colors')
 click('foldgroup:'+b.id)
 send($('[data-group="'+b.id+'"]'),'contextmenu',{clientX:42,clientY:53})
 click('renamegroup:'+b.id);submit(D.form,{name:'  <test> '})
 ok(b.name==='<test>'&&!$('.tabgroup test'),'optional group name is text')
 perform('renamegroup:'+b.id);submit(D.form,{name:' '})
 ok(!b.name,'empty name restores color-only group')
 click('maxpane:'+web.id)
 ok($$('.pane').length===1&&w.maxPane===web.id&&paneIDs(w).length===2,'temporary maximize keeps placement')
 keypress('Escape')
 ok(!w.maxPane&&$$('.pane').length===2&&ids(w)===order,'restore leaves order alone')
 perform('rmgroup:'+b.id)
 ok(!splitOf(w,web.id)&&w.splits[0]===a&&ids(w)===order,'dissolve only one group')

 // Preserving a live, in-use tab is independent of where its entry is shown.
 click('tab:'+query.id);query.txn=true;query.sql='SELECT 17';query.busy=true
 term.draft='pending input';const access=allowed(term)
 drag(query.id,$('.stashKey'))
 ok(query.stashed&&active()===query&&pane(query.id)&&query.busy&&query.txn,'drag into tray keeps current operation')
 perform('parkgroup:'+a.id)
 ok(!$('.tabgroup')&&w.tabs.length===7&&term.stashed&&allowed(term)===access,'last group entry disappears without closing')
 click('tab:'+doc.id);click('stash')
 const before=JSON.stringify(w)
 send($('[data-held="'+query.id+'"]'),'mouseover')
 ok($('.stashPreview').textContent.includes('SELECT 17')&&before===JSON.stringify(w),'preview has no side effects')
 click('tab:'+query.id,$('.stash'))
 ok(active()===query&&query.stashed&&pane(term.id)&&term.draft==='pending input','open from tray without moving entry')
 click('park:'+query.id,pane(query.id))
 ok(!query.stashed&&term.stashed&&$('.tabgroup')&&query.txn&&query.busy,'restore only one entry')
 keypress('s',{ctrlKey:true,altKey:true});keypress('r',{ctrlKey:true,altKey:true})
 ok(query.stashed&&$('.stash'),'stash keyboard shortcuts')
 click('close:'+query.id,$('.stash'));ok($('.dbody').textContent.includes('执行中'),'close held tab checks active operation')
 keypress('Escape');ok(active()===query&&query.txn&&!D,'cancel close preserves held state')
 click('tab:'+doc.id)
 const other=S.workspaces[1];loadWS(other.id)
 const w2=win(),both=JSON.stringify(S.windows)
 drag(web.id,$('[data-wid="'+w2.id+'"] .pane'),.02,.5)
 ok(JSON.stringify(S.windows)===both&&w!==w2,'drag across workspaces ignored')

 w=fresh('arrange')
 ok(!active().dirty&&!active().remote&&!active().diff,'comparison scene leaves the starter file alone')
 const list=w.tabs.map(t=>t.id),original=JSON.stringify(w)
 const [p,q,r,s,u]=list
 ok(drag(p,pane(p),.03,.05)==='tl'&&D.plan.corner,'corner hit')
 click('seatcount:4');click('pick:'+r);click('pickBack');click('pick:'+q);keypress('Escape')
 ok(!D&&JSON.stringify(w)===original,'cancel candidate selection is atomic')
 ok(drag(q,pane(p),.03,.5)==='left'&&!D.plan.corner,'edge hit')
 click('pick:'+s)
 ok(w.active===q&&splitOf(w).cells[0].pos==='left'&&intact(w),'two columns')
 const stable=JSON.stringify(w)
 perform('split:'+p+':bottom');keypress('Escape')
 ok(JSON.stringify(w)===stable,'cancel keeps unrelated pair')
 drag(r,pane(q),.5,.05)
 ok(paneIDs(w).length===3&&intact(w),'split a half into quarters')
 drag(p,pane(s),.5,.95)
 ok(paneIDs(w).length===4&&intact(w),'other half becomes quarters')
 const grid=JSON.stringify(splitOf(w).cells)
 ok(drag(u,pane(q),.07,.1)==='denied'&&grid===JSON.stringify(splitOf(w).cells),'no fifth pane')
 perform('new:edit')
 ok(!splitOf(w)&&$$('.pane').length===1,'new independent tab')
 click('tab:'+p)
 ok(grid===JSON.stringify(splitOf(w).cells)&&$$('.pane').length===4,'return to untouched full grid')
 for(const [id,n] of [[q,3],[r,2],[s,1]]){
  click('unpane:'+id)
  ok($$('.pane').length===n&&intact(w)&&tid(id,w)&&w.tabs.length===6,'remove and reflow to '+n)
 }
 ok(!w.splits.length&&ids(w).startsWith(list.join()),'last member becomes independent')
 for(const corner of quarters){
  perform('split:'+p+':'+corner);click('pick:'+s);click('pick:'+q)
  ok(intact(w)&&paneIDs(w).length===3&&splitOf(w).cells[0].pos===corner,'three seats from '+corner)
  perform('unsplit')
 }
 perform('split:'+u+':br');click('seatcount:4');click('pick:'+p);click('pick:'+r);click('pick:'+s)
 ok(intact(w)&&splitOf(w).cells[0].pos==='br'&&paneIDs(w).length===4,'four seats from corner')
 perform('unsplit')
 perform('split:'+s+':top');click('pick:'+q)
 ok(intact(w)&&splitOf(w).cells[1].pos==='bottom','vertical pair')
 perform('unsplit')
 ok($$('.tab').map(el=>el.dataset.tab).join()===ids(w),'original order after separating non-adjacent pair')

 w=fresh()
 const home=ws(),baseColors=colorsOf(w),g=w.splits[0]
 ;[term,query,doc,web]=w.tabs
 click('tab:'+doc.id);recordEdit(doc,'draft to discard')
 perform('park:'+doc.id);click('tab:'+query.id)
 click('foldgroup:'+g.id);saveWS()
 ok(home.live[0].tabs[2].dirty&&!home.fixed[0].tabs[2].dirty&&doc.dirty,'manual layout does not commit or revive draft')
 perform('rmgroup:'+g.id);perform('new:edit')
 ok(home.live[0].splits.length===1&&home.fixed[0].splits.length===2,'recent layout and fixed layout separate')
 perform('restore')
 ok($('.dbody').textContent.includes('[暂存] config.yml'),'restore warns about hidden edits')
 click('yes');w=win()
 ok(w.active!==query.id&&active()===w.tabs[1]&&intact(w)&&w.splits[0].fold&&colorsOf(w)===baseColors,'restored IDs, focus, colors and fold')
 ok(w.tabs[2].stashed&&!w.tabs[2].dirty&&w.tabs[2].body!==doc.body,'discarded text does not return')
 ok(!active().ran&&active().restored&&w.tabs[0].restored,'no connection or query replay')
 let data;const originalDownload=download
 download=(filename,raw)=>{data=JSON.parse(raw)}
 exportWS(home.id);download=originalDownload
 ok(!JSON.stringify(data).includes('draft to discard')&&!('body' in data.windows[0].tabs[2]),'export contains layout only')
 importWS(data)
 ok(intact(win())&&win().wid!==home.id&&colorsOf(win())===baseColors&&win().tabs[2].stashed&&active()===win().tabs[1],'import remaps groups and stash')
 w=fresh('risk')
 const risk=ws(w),hidden=w.tabs.find(t=>t.txn),unsaved=w.tabs.find(t=>t.dirty)
 const extra=makeSplit(w,[w.tabs[0].id,w.tabs[3].id],['top','bottom'])
 extra.fold=true
 S.tasks.push({name:'传输样例',state:'进行中',wid:w.wid,id:uid()})
 const untouched=JSON.stringify(w)
 perform('closews')
 const msg=$('.dbody').textContent
 ok($$('.dialog').length===1&&['[暂存] 订单查询','未提交事务','[暂存] config.yml','未保存','传输样例','Ubuntu-Dev'].every(s=>msg.includes(s)),'single summary covers held and folded entries and running task')
 click('dismiss')
 ok(JSON.stringify(w)===untouched&&unsaved.dirty&&hidden.txn&&running(S.tasks[0]),'cancel workspace close changes nothing')
 perform('closews');click('yes')
 ok(!D&&!S.windows.includes(w)&&!running(S.tasks[0]),'one confirmation ends workspace')
 loadWS(risk.id)
 ok(intact(win())&&win().tabs.filter(t=>t.stashed).length===2&&!win().tabs.some(t=>t.txn||t.busy||t.dirty||t.ran),'reopen recent layout without running operations')
 w=fresh('arrange')
 perform('incognito');const privateId=w.active
 makeSplit(w,[privateId,w.tabs[0].id],['left','right'])
 S.boot='restore';save();boot()
 ok(!tid(privateId)&&!win().splits.length&&!!active(),'private tab omitted with its layout references')
 openTool('home');keypress('r',{ctrlKey:true,altKey:true});keypress('Escape')
 ok(!$('#float').firstChild,'Escape closes tray without toolbar anchor')
 console.log(count+' U1 workspace checks passed')
})()
