// Display-only adapter for the offline review. Native resource keys live in the desktop design.
const english=/*ENGLISH*/{}
function isEnglish(){
 const language=S?.language||'system'
 return language==='en'||(language==='system'&&!/^zh\b/i.test(navigator.language||'zh-CN'))
}
const uiPatterns=Object.entries(english).filter(([key])=>key.includes('{0}')).sort(([a],[b])=>b.length-a.length).map(([key,value])=>{
 const fields=[]
 const parts=key.split(/(\{\d+\})/).map(part=>{
  if(!/^\{\d+\}$/.test(part))return part.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')
  fields.push(Number(part.slice(1,-1)));return '(.+?)'
 })
 return [new RegExp('^'+parts.join('')+'$'),fields,value,key.includes('·')]
})
function uiText(text){
 if(!isEnglish()||!/[\u3400-\u9fff]/.test(text))return text
 const translate=raw=>{
  const key=raw.trim()
  if(!/[\u3400-\u9fff]/.test(key)||key.length>600)return raw
  if(hasKey(english,key))return raw.replace(key,()=>english[key])
  const compound=key.includes('·')
  for(const [pattern,fields,value,multi] of uiPatterns){
   if(compound!==multi)continue
   const m=key.match(pattern)
   if(m)return raw.replace(key,()=>value.replace(/\{(\d+)\}/g,(_,n)=>{
    const part=m[fields.indexOf(+n)+1]
    return /^(?:文件传输|端口映射|SQL 智能补全|本地 Shell|本地)$/.test(part)?english[part]||part:part
   }))
  }
  return raw
 }
 const exact=translate(text)
 if(exact!==text)return exact
 return text.split(/(\s+·\s+|\n|\s+\/\s+)/).map(translate).join('')
}
const leaveAlone='svg,script,style,textarea,pre,code,[contenteditable],.mdpreview,.webpage,.goutput,.result tbody,.wsname b,[data-user],.terminal>div:not(.agentbox,.termline)'
function translateUI(root){
 if(root.nodeType===3){
  const old=root.nodeValue,next=uiText(old)
  if(next!==old)root.nodeValue=next
  return
 }
 if(root.nodeType!==1||root.matches(leaveAlone))return
 for(const name of ['aria-label','title','placeholder']){
  if(!root.hasAttribute(name))continue
  const raw=root.getAttribute(name),next=root.dataset.a==='bookmark'&&raw==='取消收藏'?'Remove bookmark':uiText(raw)
  if(next!==raw)root.setAttribute(name,next)
 }
 if(root.tagName==='OPTION'&&!root.hasAttribute('value'))root.value=root.textContent
 for(const child of root.childNodes)translateUI(child)
}
let englishView
function applyLocale(){
 const en=isEnglish()
 document.documentElement.lang=en?'en':'zh-CN'
 document.title=en?'Rainvora · Workspace':'Rainvora · 工作空间'
 if(en===!!englishView||typeof MutationObserver==='undefined')return
 if(!en){englishView.disconnect();englishView=null;return}
 englishView=new MutationObserver(events=>{
  for(const event of events){
   if(event.target.closest(leaveAlone))continue
   for(const child of event.addedNodes)if(child.isConnected)translateUI(child)
  }
 })
 englishView.observe(document.body,{childList:true,subtree:true})
}
