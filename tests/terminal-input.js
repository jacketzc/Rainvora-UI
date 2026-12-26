// U3-R1. Exercise the same key and middle-button handlers as the browser.
;(()=>{
 let count=0
 function check(value,label){if(!value)throw Error(label);count++}
 function fire(node,type,fields){
  const e=Object.assign(new window.Event(type,{bubbles:true,cancelable:true}),fields)
  node.dispatchEvent(e)
  return e.defaultPrevented
 }
 const press=(key,fields={},node=document.body)=>fire(node,'keydown',{key,...fields})
 function middle(el){return fire(el,'auxclick',{button:1})}
 const item=t=>$('.tab[data-tab="'+t.id+'"]')
 S=fullFixture();render();scene('terminal')
 const [ssh,local]=win().tabs
 const savedSelection=getSelection,savedCopy=copyText,results=[]
 const term=$('.terminal'),line=$('.termuser',term).firstChild
 let text='  config.yml\nREADME.md  '
 const selection={
  anchorNode:line,focusNode:line,isCollapsed:false,
  toString(){return this.isCollapsed?'':text},
  removeAllRanges(){this.isCollapsed=true}
 }
 getSelection=()=>selection
 copyText=s=>results.push(s)
 check(press('C',{ctrlKey:true,shiftKey:true}),'Ctrl Shift C')
 check(press('Enter'),'Enter')
 check(press('Enter',{shiftKey:true}),'Shift Enter')
 check(results.length===3&&results.every(s=>s===text)&&ssh.log.length===0,'exact output preserved')
 fire(term,'mousedown',{button:0,shiftKey:true})
 check(selection.isCollapsed,'Shift-drag starts fresh')
 check(!press('Enter'),'no text leaves Enter unchanged')
 selection.isCollapsed=false
 check(press('Enter'),'Shift-drag then Enter')
 check(!press('Enter',{isComposing:true})&&!press('Enter',{ctrlKey:true})&&!press('c',{ctrlKey:true}),'unrelated keys preserved')
 selection.focusNode=$('.side')
 check(!press('Enter'),'out-of-pane selection ignored')
 selection.focusNode=line
 perform('close:'+ssh.id)
 check(!press('Enter'),'modal cannot copy stale terminal selection')
 dismiss()
 const input=$('.termline input')
 input.value='pwd'
 selection.isCollapsed=true
 press('Enter',{},input)
 check(ssh.log.at(-1).cmd==='pwd'&&results.length===4,'normal command input')
 getSelection=savedSelection;copyText=savedCopy

 check(fire(item(local),'mousedown',{button:1}),'suppress auto-scroll on tab')
 check(middle($('.truncate',item(local)))&&D?.title==='关闭前确认','inactive connected tab asks before close')
 dismiss()
 check(active()===ssh&&tid(local.id)===local,'cancel preserves focus')
 middle(item(local));perform('yes')
 check(!tid(local.id)&&active()===ssh,'only targeted tab closed')
 scene('editor')
 const [doc,other]=win().tabs
 recordEdit(doc,'draft')
 middle(item(doc))
 check(D&&$('.dbody').textContent.includes('未保存'),'unsaved editor asks')
 dismiss()
 check(doc.body==='draft'&&active()===doc,'cancel preserves unsaved editor')
 middle(item(other))
 check(!D&&!tid(other.id)&&active()===doc,'clean editor closes')
 scene('transfer3')
 const n=win().tabs.length,member=active()
 check(!middle($('.stashKey'))&&!middle($('.tabgroup'))&&win().tabs.length===n,'tray and group untouched')
 check(middle(item(member))&&win().tabs.length===n-1&&paneIDs(win()).length===2,'close one split member')
 console.log(count,'terminal input checks passed')
})()
