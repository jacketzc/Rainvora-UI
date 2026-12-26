// SSH output uses a native text selection. Never turn a copy gesture into terminal input.
function sshSelectedText(){
 const sel=getSelection()
 if(!sel?.anchorNode||sel.isCollapsed)return ''
 const start=sel.anchorNode.nodeType===1?sel.anchorNode:sel.anchorNode.parentElement
 const terminal=start?.closest('.terminal[data-shell]')
 if(!terminal||!terminal.contains(sel.focusNode)||ctx({target:terminal}).t?.kind!=='term')return ''
 return sel.toString()
}
document.addEventListener('keydown',e=>{
 if(D||G||e.isComposing||e.altKey||e.metaKey||e.target.matches('input,textarea,select,button,.tab'))return
 const copy=e.ctrlKey&&e.shiftKey&&e.key.toLowerCase()==='c'
 if(!copy&&(e.key!=='Enter'||e.ctrlKey))return
 const text=sshSelectedText()
 if(!text)return
 e.preventDefault();e.stopImmediatePropagation()
 if(!e.repeat)copyText(text)
},true)
// Selecting text behind a floating window must not redraw the desktop under the pointer.
document.addEventListener('click',e=>{
 if(e.target.closest('.win.dim .terminal[data-shell]')&&sshSelectedText()){
  closeMenu();e.stopImmediatePropagation()
 }
},true)
document.addEventListener('mousedown',e=>{
 // Start a fresh Shift-drag even when an earlier selection or caret still exists.
 if(e.button===0&&e.shiftKey&&e.target.closest('.terminal[data-shell]')&&!e.target.matches('input')&&ctx(e).t?.kind==='term')getSelection()?.removeAllRanges()
 // Suppress browser auto-scroll, then close only on an actual middle click.
 if(e.button===1&&e.target.closest('.tabstrip .tab[data-tab]'))e.preventDefault()
},true)
document.addEventListener('auxclick',e=>{
 if(e.button!==1||D||G)return
 const tab=e.target.closest('.tabstrip .tab[data-tab]')
 if(!tab)return
 const {w}=ctx(e)
 if(!w||!tid(tab.dataset.tab,w))return
 e.preventDefault();closeMenu();closeTabs([tab.dataset.tab],w)
},true)
