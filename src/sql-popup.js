// The suggestion menu lives only while its SQL editor owns the caret.
let sqlPopup=null
function clearSqlPopup(){
 const {el}=sqlPopup
 el.removeAttribute('aria-activedescendant')
 el.removeAttribute('aria-controls')
 sqlPopup=null
}
function sqlHintRow(row,i,prefix){
 const {kind,value,detail}=row
 const glyph={字段:'columns-2',视图:'panels-top-left',函数:'function-square',关键字:'braces',别名:'at-sign',模式:'layers',运算符:'asterisk'}[kind]
 const icon=kind==='表'?mark('table',15,'var(--violet)'):ic(glyph||'code',15)
 const n=value.toLowerCase().startsWith(prefix)?prefix.length:0
 const description=kind==='字段'?detail:kind
 return `<div role="option" id="sql-choice-${i}" aria-selected="${i===0}" data-index="${i}" data-kind="${esc(kind)}" title="${esc([value,kind,detail].filter(Boolean).join(' · '))}">
 ${icon}<span class="truncate"><b>${esc(value.slice(0,n))}</b>${esc(value.slice(n))}</span><small class="truncate">${esc(description)}</small></div>`
}
// The highlighted text and the textarea already share font, line height, tabs and scroll.
function sqlCaretRect(el){
 const paint=$('.paint',el.closest('.codebody')),walk=document.createTreeWalker(paint,4)
 let left=el.selectionStart
 while(walk.nextNode()){
  const node=walk.currentNode
  if(left<=node.length){
   const r=document.createRange()
   r.setStart(node,left);r.collapse(true)
   // A collapsed range after a newline can point at the previous line.
   if(el.value[el.selectionStart-1]==='\n'){
    if(left<node.length)r.setEnd(node,left+1)
    else if(walk.nextNode())r.setEnd(walk.currentNode,1)
   }
   return clientRect(r)
  }
  left-=node.length
 }
}
function positionSqlPopup(){
 if(!sqlPopup)return
 const {el,box,list}=sqlPopup,caret=sqlCaretRect(el),clip=clientRect(el)
 if(!caret||caret.bottom<clip.top||caret.top>clip.bottom||caret.left<clip.left-1||caret.left>clip.left+clip.width+1)return closeMenu()
 const z=S.scale/100,pane=clientRect(el.closest('.pane'))
 const left=Math.max(pane.left,0)/z+4,right=Math.min(pane.left+pane.width,innerWidth)/z-4
 const top=Math.max(pane.top,0)/z+4,bottom=Math.min(pane.bottom,innerHeight)/z-4
 const below=bottom-caret.bottom/z-5,above=caret.top/z-5-top
 const flip=below<Math.min(235,list.scrollHeight+34)&&above>below
 const room=flip?above:below
 if(room<37||right-left<100)return closeMenu()
 box.classList.toggle('compact',room<125||right-left<220)
 box.style.maxHeight=Math.min(235,room)+'px'
 box.style.width=Math.min(320,right-left)+'px'
 box.style.left=Math.max(left,Math.min(caret.left/z-7,right-box.offsetWidth))+'px'
 box.style.top=(flip?caret.top/z-box.offsetHeight-5:caret.bottom/z+5)+'px'
}
function selectSqlHint(index){
 const h=sqlPopup,options=h.list.children
 options[h.index].setAttribute('aria-selected','false')
 h.index=(index+options.length)%options.length
 const option=options[h.index]
 option.setAttribute('aria-selected','true')
 h.el.setAttribute('aria-activedescendant',option.id)
 option.scrollIntoView({block:'nearest'})
}
function acceptSqlHint(index){
 const {el,start,end,items,caret}=sqlPopup
 closeMenu()
 if(!el.isConnected||el.selectionStart!==caret||el.selectionEnd!==caret||el.readOnly)return
 el.focus({preventScroll:true})
 // Prefer a single native edit so Ctrl+Z restores the original prefix.
 el.setSelectionRange(start,end)
 if(document.execCommand?.('insertText',false,items[index].value))return
 el.setRangeText(items[index].value,start,end,'end')
 el.dispatchEvent(new window.Event('input',{bubbles:true}))
}
function openSqlHints(atEnd=false){
 const editor=activePane()?.querySelector('[data-input=sql]')
 if(!editor)return
 editor.focus({preventScroll:true})
 if(atEnd)editor.setSelectionRange?.(editor.value.length,editor.value.length)
 showSqlHints(editor,active(),true)
}
function showSqlHints(el,t,manual=false){
 if(sqlPopup)closeMenu()
 if(!t||D||G||t!==active()||el.readOnly||t.busy||t.control||t.tunnelLost||t.restored||el.selectionStart!==el.selectionEnd||document.activeElement!==el)return
 const caret=el.selectionStart,{start,end,items}=sqlHints(t,el.value,caret,manual)
 if(!items.length){if(manual)toast('当前位置没有可用的补全项');return}
 const p=profile(t.rid),schema=sqlHintDialects[p.engine]?.[2]
 const label=[p.name,schema].filter(Boolean).join(' / ')
 const prefix=el.value.slice(start,caret).toLowerCase()
 closeMenu()
 const f=$('#float')
 f.innerHTML=`<div class="sql-completion"><div id="sql-choices" role="listbox" aria-label="SQL 补全" class="sql-hints">${items.map((r,i)=>sqlHintRow(r,i,prefix)).join('')}</div>
 <div class="sql-hint-foot"><span class="truncate">${esc(label)}</span><span>Tab 确认</span></div></div>`
 const box=f.firstChild,list=box.firstChild
 sqlPopup={el,box,list,items,start,end,caret,index:0}
 el.setAttribute('aria-controls',list.id)
 el.setAttribute('aria-activedescendant',list.firstChild.id)
 box.onmousedown=e=>e.preventDefault()
 box.onclick=e=>{
  e.stopPropagation()
  const option=e.target.closest('[role=option]')
  if(sqlPopup?.box===box&&option)acceptSqlHint(+option.dataset.index)
 }
 positionSqlPopup()
}
function sqlHintKey(e,t){
 const el=e.target
 if(el.dataset?.input!=='sql'||D||G)return false
 if(e.ctrlKey&&!e.altKey&&!e.shiftKey&&(e.key===' '||e.code==='Space')){
  e.preventDefault();showSqlHints(el,t,true);return true
 }
 if(sqlPopup?.el!==el)return false
 if(e.ctrlKey||e.altKey||e.metaKey||e.shiftKey)return false
 if(['ArrowUp','ArrowDown','Tab','Enter','Escape'].includes(e.key)){
  e.preventDefault()
  if(e.key==='Escape')closeMenu()
  else if(e.key==='Tab'||e.key==='Enter')acceptSqlHint(sqlPopup.index)
  else selectSqlHint(sqlPopup.index+(e.key==='ArrowUp'?-1:1))
  return true
 }
 if(['ArrowLeft','ArrowRight','Home','End','PageUp','PageDown'].includes(e.key))closeMenu()
 return false
}
document.addEventListener('focusout',e=>{if(sqlPopup?.el===e.target)closeMenu()})
document.addEventListener('compositionstart',()=>{if(sqlPopup)closeMenu()})
document.addEventListener('selectionchange',()=>{
 if(sqlPopup&&(sqlPopup.el.selectionStart!==sqlPopup.caret||sqlPopup.el.selectionEnd!==sqlPopup.caret))closeMenu()
})
window.addEventListener('blur',()=>{if(sqlPopup)closeMenu()})
