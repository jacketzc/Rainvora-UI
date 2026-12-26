// U2 keeps first-run state separate from the U1 Full fixtures.
;(()=>{
 let count=0
 function ok(value,name){if(!value)throw Error('FAIL '+name);count++}
 function action(name){const b=$('#guide [data-a="g:'+name+'"]');if(!b)throw Error('Missing step '+name);b.click()}
 function choose(key,value){
  const el=$('#guide [name="'+key+'"]')
  if(!el)throw Error('Missing '+key)
  if(el.tagName==='SELECT'){
   for(const a of el.querySelectorAll('option'))a.toggleAttribute('selected',a.value===value)
  }else el.value=value
  el.dispatchEvent(new window.Event('change',{bubbles:true}))
 }
 ok(G.step==='intro'&&!S.mcp.enabled&&S.mcp.tokens.length===0,'first use')
 ok(S.bundle==='Standard'&&S.installed.ssh&&!S.installed.db&&S.installed.edit&&S.installed.web,'standard defaults')
 action('skip')
 ok(!G&&S.guideSeen&&!S.mcp.enabled,'skip')
 S=fullFixture();render();scene('four')
 const origin=win(),first=origin.active,layout=JSON.stringify(origin.splits)
 startGuide();action('remote')
 ok(G.step==='ssh'&&!$('#guide [data-a="g:cli"]'),'remote must connect first')
 action('connect');action('web')
 choose('caller','cloud')
 ok(!$('#guide [data-a="g:route"]'),'cloud does not use a loopback endpoint')
 action('cancel')
 ok(win()===origin&&win().active===first&&JSON.stringify(win().splits)===layout&&!S.mcp.enabled,'cancel and restore')
 for(const loc of ['local','remote'])for(const kind of ['cli','web']){
  startGuide();action(loc)
  if(loc==='remote'){choose('sshId','dev');action('connect')}
  action(kind)
  if(G.step==='route'){
   if(loc==='remote')choose('mcpPort','18991')
   action('route')
  }
  ok(G.step==='access'&&G.maps.length===(loc==='local'?0:kind==='web'?2:1),loc+' '+kind+' forwarding')
  ok(G.address.endsWith((loc==='local'?'17890':'18991')+'/mcp'),'prompt port')
  action('authorize')
  const secret=G.secret,id=G.token.id
  ok(secret&&!guidePrompt().includes(secret)&&!localStorage.getItem(key).includes(secret),'secret isolation')
  if(kind==='web'){
   action('fill');action('preview')
   ok(G.preview&&$('.gclient').textContent.includes(G.address),'offline prompt')
  }
  choose('outcome','auth');action('verify')
  ok(G.step==='verify'&&G.error.includes('认证失败'),'bad authentication')
  choose('outcome','list');action('verify')
  ok(G.step==='verify'&&G.error.includes('tools/list'),'failed discovery')
  choose('outcome','ok');action('verify')
  ok(G.step==='done'&&!G.tools.length&&!G.secret,'valid empty list')
  action('finish')
  ok(active().tokenId===id&&!splitOf(win())&&JSON.stringify(win().splits)===layout,'independent new tab')
  ok(!localStorage.getItem(key).includes('guideMaps')&&!localStorage.getItem(key).includes('rv_demo_'),'no ephemeral data')
 }
 ok(usedMaps().length===2&&usedMaps().some(m=>m.count===2),'identical maps shared')
 ok(!S.tasks.length&&S.mcp.tokens.length===4,'discovery creates no tasks')
 const [a,b]=S.mcp.tokens
 applyPermissions({ssh:2,web:1,db:2})
 ok(mcpTools().length===10&&!allowed(origin.tabs.find(t=>t.kind==='doc')),'10 tools and no file access')
 const bg=tokenId=>submitAgent({tokenId,target:'bg_dev',request:'inspect'})
 const one=bg(a.id),two=bg(b.id)
 ok(running(one)&&running(two)&&!one.target&&!two.target,'independent background sessions')
 mcpChange('mcpToken:'+a.id,false)
 ok(!running(one)&&running(two)&&activeToken(b.id),'selective disable')
 mcpAction('mcpRevoke',b.id);perform('yes')
 ok(!running(two)&&!S.mcp.tokens.some(t=>t.id===b.id),'selective revoke')
 dismiss()
 const target=origin.tabs.find(t=>t.kind==='term')
 target.stashed=true
 const before=win().active,tokenId=S.mcp.tokens.find(t=>t.enabled).id
 applyPermissions({ssh:1})
 const task=submitAgent({tokenId,target:'fg_'+target.id,request:'read'})
 ok(target.control&&running(task)&&before===win().active&&target.stashed,'foreground does not activate held target')
 applyPermissions({ssh:2})
 ok(!running(task)&&!target.control&&!allowed(target),'mode change clears control')
 dismiss()
 S=seed();applyComponent('ssh',false)
 S.mcp.enabled=true;applyPermissions({ssh:1})
 const t=newDemoToken('local').token
 ok(mcpTools().includes('terminal_io')&&!mcpTools().includes('sftp_transfer'),'no SSH')
 const local=submitAgent({tokenId:t.id,target:'new_local',request:'read'})
 ok(active().kind==='local'&&active().id===local.target,'open visible shell')
 console.log('PASS',count,'U2 checks')
})()
