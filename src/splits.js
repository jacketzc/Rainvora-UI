// A split owns placement. The ordered list w.tabs owns tab instances and their entry locations.
const slots={
 left:[1,1,1,2,'左侧'],right:[2,1,1,2,'右侧'],top:[1,1,2,1,'上方'],bottom:[1,2,2,1,'下方'],
 tl:[1,1,1,1,'左上'],tr:[2,1,1,1,'右上'],bl:[1,2,1,1,'左下'],br:[2,2,1,1,'右下']
}
const halves={left:['tl','bl'],right:['tr','br'],top:['tl','tr'],bottom:['bl','br']}
const opposite={left:'right',right:'left',top:'bottom',bottom:'top'}
const quarters=['tl','tr','bl','br']
const splitTints=['#5587e7','#aa72d4','#19a48b','#e38a41','#e06186','#359aae']
const splitOf=(w,id=w.active)=>w.splits.find(g=>g.cells.some(c=>c.id===id))
const paneIDs=w=>splitOf(w)?.cells.map(c=>c.id)||(w.active?[w.active]:[])
function gridAt(pos){
 const [x,y,width,height]=slots[pos]
 return 'grid-column:'+x+' / span '+width+';grid-row:'+y+' / span '+height
}
function validGrid(cells){
 const keys=cells.flatMap(c=>halves[c.pos]||[c.pos])
 return keys.length===4&&quarters.every(k=>keys.includes(k))
}
function makeSplit(w,ids,positions){
 const cells=ids.map((id,i)=>({id,pos:positions[i]}))
 if(!validGrid(cells)||new Set(ids).size!==ids.length||ids.some(id=>!tid(id,w)||splitOf(w,id)))return
 const color=splitTints.find(c=>!w.splits.some(g=>g.color===c))||splitTints[w.splits.length%splitTints.length]
 const g={id:uid(),name:'',color,cells,last:ids[0],fold:false}
 ids.forEach(id=>promote(tid(id,w)))
 w.splits.push(g)
 return g
}
function detachMember(w,id){
 const g=splitOf(w,id);if(!g)return
 const lost=g.cells.find(c=>c.id===id).pos
 const left=g.cells=g.cells.filter(c=>c.id!==id)
 if(g.last===id)g.last=left[0]?.id
 if(left.length<2)w.splits=w.splits.filter(x=>x!==g)
 else if(left.length===3){
  const side=halves.left.includes(lost)?'left':'right'
  left.find(c=>halves[side].includes(c.pos)).pos=side
 }else{
  const big=left.find(c=>halves[c.pos])
  if(big)left.find(c=>c!==big).pos=opposite[big.pos]
  else for(const c of left)c.pos=lost==='left'||lost==='right'?(halves.top.includes(c.pos)?'top':'bottom'):(halves.left.includes(c.pos)?'left':'right')
 }
 if(w.maxPane&&!splitOf(w,w.maxPane))w.maxPane=''
 return g.last
}
function dissolve(w,g){
 if(!g)return
 if(splitOf(w)===g)w.maxPane=''
 w.splits=w.splits.filter(x=>x!==g)
 render()
}
function setFocus(w,id){
 if(!tid(id,w))return
 w.active=id
 const g=splitOf(w)
 if(g)g.last=id
}
function activate(id,w=win(),silent=false){
 if(!tid(id,w))return
 w.maxPane='';setFocus(w,id)
 if(!silent)render()
}
function toggleMax(w,id){
 if(!splitOf(w,id))return
 w.maxPane=w.maxPane===id?'':id;setFocus(w,id);render()
}
function parkTab(w,id){
 const t=tid(id,w);if(!t)return
 promote(t);t.stashed=!t.stashed
 render()
 toast(t.stashed?'已暂存 · '+t.title:'已移回标签栏 · '+t.title)
}
function parkSplit(w,id){
 const g=w.splits.find(g=>g.id===id);if(!g)return
 g.cells.forEach(c=>tid(c.id,w).stashed=true)
 render();toast('分屏已暂存，当前内容保持打开')
}
function splitName(g){
 modal('命名分屏',field('名称','name',g.name,'text','留空时只显示色块').replace('<input ','<input autofocus '),foot(),380,'splitname:'+g.id)
}
function groupEdit(id,el){
 pop(el,[['gotoGroup:'+id,'查看分屏','columns-2'],['foldgroup:'+id,'折叠或展开','chevrons-up-down'],['renamegroup:'+id,'命名分屏','pencil'],['parkgroup:'+id,'暂存整组','inbox'],'-',['rmgroup:'+id,'解除分屏','square']])
}
function tabState(t){
 return [t.preview&&'预览',t.dirty&&'未保存',t.txn&&'事务中',t.busy&&'执行中',t.control&&'前台使用中',(t.disconnected||t.restored)&&'未连接'].filter(Boolean).join(' · ')
}
function showStash(el,w=win()){
 const held=w.tabs.filter(t=>t.stashed)
 const anchor=el?.isConnected?el:$('[data-wid="'+w.id+'"] [data-a=stash]')
 const rows=held.map(t=>{
  const g=splitOf(w,t.id)
  return `<div class="held" data-held="${t.id}" style="--grp:${g?.color||'transparent'}">
   <button type="button" class="heldGo" data-a="tab:${t.id}" title="查看 · ${esc(t.title)}">${tabIcon(t)}<span class="truncate">${esc(t.title)}</span>${w.active===t.id?ic('check',14):''}<small class="push truncate">${esc(tabState(t)||g?.name||(g?'分屏':toolname(t.tool)))}</small></button>
   ${ib('park:'+t.id,'archive-restore','移回标签栏') }${ib('close:'+t.id,'x','关闭标签', '',14)}</div>`
 }).join('')
 const html=`<div class="between stashHead"><b>暂存箱${held.length?' · '+held.length:''}</b>${w.active&&!active(w)?.stashed?btn('park:'+w.active,'暂存当前','inbox','tight link'):''}</div>
 ${held.length?`<div class="stashRows scroll">${rows}</div><div class="stashPreview"></div><div class="stashFoot">点击查看 · ${ic('archive-restore',14)} 移回标签栏</div>`:
 '<div class="stashBlank">'+ic('inbox',24)+'<b>暂无标签</b><small>拖放标签到暂存箱，或按 Ctrl + Alt + S</small></div>'}`
 pop(anchor,html,'popover stash')
 if(held.length)previewHeld(held.find(t=>t.id===w.active)?.id||held[0].id)
}
// This is a read-only excerpt. No tool renderers or commands run on hover.
function previewHeld(id){
 const box=$('.stashPreview'),w=win(),t=tid(id,w)
 if(!box||!t?.stashed||box.dataset.preview===id)return
 box.dataset.preview=id
 $$('.held').forEach(n=>n.classList.toggle('previewing',n.dataset.held===id))
 const g=splitOf(w,id),term=['term','local'].includes(t.kind)
 let snippet=t.kind==='doc'?t.body:t.kind==='sql'?t.sql:t.kind==='web'?pageName(t.page)+'\n'+String(t.page||'').split(/[?#]/)[0]:
 term?(t.log||[]).slice(-6).map(l=>[l.cmd,l.out].filter(Boolean).join('\n')).join('\n')||tabState(t)||'终端已打开':
 t.kind==='table'?(S.schema[t.table]||[]).join('    '):t.title
 box.innerHTML=`<div class="row">${tabIcon(t)}<b class="truncate">${esc(t.title)}</b>${g?`<span class="push small" style="color:${g.color}">${g.cells.length} 格分屏</span>`:''}</div><pre class="${term?'termShot':''}">${esc(String(snippet||'空白文档').slice(0,1050))}</pre>`
}
document.addEventListener('mouseover',e=>{let n=e.target.closest?.('[data-held]');if(n)previewHeld(n.dataset.held)})
document.addEventListener('focusin',e=>{let n=e.target.closest?.('[data-held]');if(n)previewHeld(n.dataset.held)})

// A draft belongs to the dialog only. Escape or outside click discards it without touching the window.
function split(id,dir='right',w=win()){
 if(!tid(id,w)||splitOf(w,id))return toast('请先将标签移出原分屏')
 if(dir==='down')dir='bottom'
 const candidates=w.tabs.filter(t=>t.id!==id&&!splitOf(w,t.id))
 if(!candidates.length)return toast('请再打开一个独立标签')
 const corner=quarters.includes(dir)
 if(corner&&candidates.length<2)return toast('角落吸附需要三个独立标签，可改拖至侧边')
 const side=halves.left.includes(dir)?'left':'right'
 const positions=corner?[dir,halves[side].find(k=>k!==dir),opposite[side]]:[dir,opposite[dir]]
 pickSplit({w,id,positions,picked:[id],corner,three:positions})
}
function pickSplit(plan){
 const {w,id,positions,picked,corner}=plan
 const free=w.tabs.filter(t=>!splitOf(w,t.id)&&!picked.includes(t.id))
 if(!free.length)return dismiss()
 const next=positions[picked.length]
 const grid=positions.map((pos,i)=>{
  const t=tid(picked[i],w)
  return `<div class="seat ${pos===next?'next':''}" style="${gridAt(pos)}">${t?tabIcon(t,18):ic(pos===next?'plus':'square',16)}<span class="truncate">${esc(t?.title||slots[pos][4])}</span></div>`
 }).join('')
 const rows=free.map(t=>`<button type="button" class="candidate" data-a="pick:${t.id}">${tabIcon(t)}<span class="truncate">${esc(t.title)}</span><small class="push">${t.stashed?'暂存箱':toolname(t.tool)}</small></button>`).join('')
 const count=positions.length
 modal('选择'+slots[next][4]+'标签',`<div class="chooser"><div><div class="seatgrid">${grid}</div>
 <div class="row splitCaption">${corner&&free.length+picked.length>=4?segment('seatcount',[[3,'三格'],[4,'四格']],count):'<small>选齐后建立分屏</small>'}</div></div><div class="choices scroll">${rows}</div></div>`,
 (picked.length>1?btn('pickBack','上一步','arrow-left','edge'):'')+spacer+btn('dismiss','取消分屏','','edge'),560)
 D.plan=plan
}
function chooseSlot(action,b){
 const p=D?.plan
 if(!p)return
 if(action==='seatcount'){
  p.positions=b==='3'?p.three:[p.three[0],...quarters.filter(k=>k!==p.three[0])]
  p.picked=[p.id]
 }else if(action==='pickBack')p.picked.pop()
 else{
  if(!tid(b,p.w)||p.picked.includes(b)||splitOf(p.w,b))return
  p.picked.push(b)
 }
 if(p.picked.length<p.positions.length)return pickSplit(p)
 const {w,picked,positions,id}=p
 dismiss()
 if(!S.windows.includes(w)||!makeSplit(w,picked,positions))return toast('可选标签已经变化，请重新选择')
 activate(id,w)
}
function extendSplit(w,id,member,pos){
 const g=splitOf(w,member),target=g?.cells.find(c=>c.id===member)
 if(!target||!tid(id,w)||splitOf(w,id)||!halves[target.pos]?.includes(pos))return
 const remaining=halves[target.pos].find(k=>k!==pos)
 promote(tid(id,w));target.pos=remaining;g.cells.push({id,pos});g.fold=false
 activate(id,w)
}
