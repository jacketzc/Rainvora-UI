// Use LinkeDOM's synthetic editor to exercise real input and shortcut routing.
// Pixel bounds, scrolling and native undo are checked in the desktop browser.
;(()=>{
 let count=0
 const ok=(value,label)=>{if(!value)throw Error(label);count++}
 S=fullFixture();render();scene('sql')
 const el=$('[data-input=sql]'),t=active()
 Object.defineProperty(document,'activeElement',{value:el,configurable:true})
 el.closest('.pane').getBoundingClientRect=()=>({left:20,top:20,width:800,height:600,bottom:620})
 sqlCaretRect=()=>({left:40,top:42,bottom:52})
 el.setSelectionRange=(a,b)=>{el.selectionStart=a;el.selectionEnd=b}
 el.setRangeText=(v,a,b)=>{el.value=el.value.slice(0,a)+v+el.value.slice(b);el.setSelectionRange(a+v.length,a+v.length)}
 function fire(type,data){
  const ev=Object.assign(new window.Event(type,{bubbles:true,cancelable:true}),data)
  el.dispatchEvent(ev)
  return ev.defaultPrevented
 }
 function type(s,at=s.length){
  el.value=s;el.setSelectionRange(at,at);fire('input',{inputType:'insertText'})
 }
 const press=(key,meta={})=>fire('keydown',{key,...meta})
 type('sel')
 ok(sqlPopup?.items[0].value==='SELECT'&&el.hasAttribute('aria-controls'),'auto list')
 ok(press('Tab')&&t.sql==='SELECT'&&!sqlPopup&&t.dirty,'Tab accepts and marks draft')
 type('SELECT * FROM ord')
 ok(press('ArrowDown')&&sqlPopup.items[sqlPopup.index].value==='order_summary','move selection')
 ok(press('ArrowUp')&&press('Enter')&&t.sql.endsWith('orders')&&!t.busy,'Enter never runs a query')
 type('SELECT o.to FROM orders o;',11)
 ok(press('Escape')&&!sqlPopup&&!el.hasAttribute('aria-controls'),'dismiss')
 ok(press(' ',{ctrlKey:true})&&sqlPopup?.items[0].value==='total','manual')
 press('Tab')
 ok(t.sql==='SELECT o.total FROM orders o;'&&el.selectionStart===14,'replace prefix only')
 type('SELECT * FROM ')
 fire('compositionstart',{})
 ok(!sqlPopup&&!press('Enter',{isComposing:true}),'IME keeps Enter')
 type("SELECT 'se")
 ok(!sqlPopup,'no suggestions in string')
 type('SELECT * FROM orders WHERE ')
 ok(press('Enter',{ctrlKey:true})&&t.busy&&!sqlPopup&&t.sql.endsWith('WHERE '),'execution keeps SQL unchanged')
 perform('cancelquery')
 ok(!t.busy&&!S.tasks.length,'nothing detached')
 console.log('PASS',count,'SQL popup checks')
})()
