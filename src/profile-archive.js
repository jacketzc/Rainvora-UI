// Dedicated SSH list. Only fixture identifiers enter the encrypted sample payload.
// The browser never reads system secrets, SSH key files or the user's SSH config.
function profileBundle(include){
 const profiles=sshProfiles(),linked=[]
 const list=profiles.map(p=>{
  const {name,host,user,port,cat}=p
  const row={name,host,user,port,cat,auth:p.auth||'密码'}
  if(p.jump)row.jump=profiles.findIndex(x=>x.id===p.jump)
  if(include&&row.auth==='密码'&&p.savedPassword)row.savedPassword=true
  if(include&&row.auth==='私钥'){
   const identity=sshIdentity(p.identity_id)
   if(identity){
    if(!linked.includes(identity))linked.push(identity)
    row.identity=linked.indexOf(identity)
   }
  }
  return row
 })
 return include?{list,identities:linked.map(({name,key,cert})=>({name,key,cert}))}:{list}
}
const bundleHeader={format:profileFormat,version:2}
const bundleCount=pack=>pack.list.length+' 个连接'+(pack.identities?'　·　'+pack.list.filter(p=>p.savedPassword).length+' 个已存密码　·　'+pack.identities.length+' 个身份':'')
function archiveField(label,name,unlock=false){
 return `<label class="field"><span>${label}</span><input type="password" name="${name}" autocomplete="new-password" ${unlock?'autofocus':''} spellcheck="false" maxlength="256"></label>`
}
const archiveMessage='<small role="alert" class="red" id="archiveIssue" hidden></small>'
function sshExportDialog(){
 const bundle=profileBundle(true)
 if(!bundle.list.length)return toast('没有可导出的 SSH 连接')
 modal('导出 Rainvora 清单',`<div class="stack">
  <div class="row">${ic('server',16)}<b>${bundle.list.length} 个 SSH 连接</b>${spacer}<small>Rainvora JSON</small></div>
  <label class="row"><input type="checkbox" name="include" data-change="archiveSecrets">携带已保存的凭据</label>
  <small id="archivePlain">仅导出连接配置，不含密码、私钥或证书。</small>
  <div id="archiveFields" class="stack" hidden>
   <small>整份清单将加密，包含关联的示例密码、私钥和用户证书。导入时需要相同密码。</small>
   <div class="two">${archiveField('导出密码','pass')}${archiveField('确认密码','again')}</div>
   <small>仅用于离线评审，请使用临时测试密码。</small>
  </div>${archiveMessage}</div>`,foot('导出',btn('profiles','返回')),448,'archiveExport')
}
function toggleArchiveFields(checked){
 $('#archiveFields').hidden=!checked
 $('#archivePlain').hidden=checked
 $('#archiveIssue').hidden=true
 for(const field of $$('#archiveFields input'))field.value=''
 $('#modal [type=submit]').textContent=checked?'加密导出':'导出'
 if(checked)$('#archiveFields input').focus()
}
function archiveWarn(text,field){
 const label=$('#archiveIssue')
 label.hidden=false;label.textContent=text
 if(field)$('#modal [name="'+field+'"]')?.focus()
}
function encodeBytes(buffer){
 let bin=''
 for(const b of new Uint8Array(buffer))bin+=String.fromCharCode(b)
 return btoa(bin)
}
function decodeBytes(text){return Uint8Array.from(atob(text),s=>s.charCodeAt(0))}
async function archiveKey(pass,salt,op){
 const api=globalThis.crypto.subtle
 const password=await api.importKey('raw',new TextEncoder().encode(pass),'PBKDF2',false,['deriveKey'])
 return api.deriveKey({name:'PBKDF2',iterations:600000,hash:'SHA-256',salt},password,{name:'AES-GCM',length:256},false,[op])
}
async function lockBundle(data,pass){
 const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12))
 const key=await archiveKey(pass,salt,'encrypt')
 const bytes=new TextEncoder().encode(JSON.stringify(data))
 const content=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,bytes)
 return {...bundleHeader,encrypted:true,salt:encodeBytes(salt),iv:encodeBytes(iv),content:encodeBytes(content)}
}
async function unlockBundle(archive,pass){
 const salt=decodeBytes(archive.salt),iv=decodeBytes(archive.iv)
 if(salt.length!==16||iv.length!==12)throw Error()
 const key=await archiveKey(pass,salt,'decrypt')
 const data=await crypto.subtle.decrypt({name:'AES-GCM',iv},key,decodeBytes(archive.content))
 return JSON.parse(new TextDecoder().decode(data))
}
function readProfiles(archive){
 if(![profileFormat,'rainbow-profiles','aio-profiles'].includes(archive.format))throw Error()
 if(!archive.encrypted)return previewBundle(archive,false)
 if(archive.format!==profileFormat||archive.version!==2||!archive.content||!archive.salt||!archive.iv)throw Error()
 modal('解锁 Rainvora 清单','<div class="stack"><small>此清单已加密。输入导出时设置的密码，解锁后可预览导入内容。</small>'+
  archiveField('导出密码','pass',true)+archiveMessage+'</div>',foot('解锁'),398,'archiveUnlock')
 D.archive=archive
}
async function submitArchive(form,f){
 const dialog=D,unlock=form==='archiveUnlock'
 if(!dialog||dialog.busy||dialog.form!==form)return
 if(unlock||f.include){
  if(!f.pass?.trim())return archiveWarn('请输入导出密码。','pass')
  if(!unlock&&f.pass!==f.again)return archiveWarn('两次输入的密码不一致。','again')
  if(!globalThis.crypto?.subtle)return archiveWarn('当前环境不支持加密操作。请用桌面浏览器打开本地 HTML。')
 }
 dialog.busy=true
 const button=$('#modal [type=submit]'),label=button.textContent
 const fields=$$('#modal input')
 fields.forEach(field=>field.disabled=true)
 button.disabled=true;button.textContent=unlock?'解锁中…':'导出中…'
 $('#archiveIssue').hidden=true
 try{
  if(unlock){
   const data=await unlockBundle(dialog.archive,f.pass)
   if(D===dialog)previewBundle(data,true)
  }else{
   const pack=profileBundle(!!f.include)
   const archive=f.include?await lockBundle(pack,f.pass):{...bundleHeader,...pack}
   if(D!==dialog)return
   const text=JSON.stringify(archive,null,2)
   if(new Blob([text]).size>1e6)throw Error()
   download('Rainvora-SSH'+(f.include?'-Encrypted':'')+'.json',text,'application/json')
   dismiss();toast(f.include?'已请求下载加密清单':'已请求下载不含凭据的清单')
  }
 }catch{
  if(D!==dialog)return
  dialog.busy=false;button.disabled=false;button.textContent=label
  fields.forEach(field=>{field.disabled=false;if(field.type==='password')field.value=''})
  archiveWarn(unlock?'密码不正确或清单已损坏，未导入任何内容。':'导出失败，请检查清单大小和浏览器支持。',unlock?'pass':'')
 }
}
// Copy only known fields, replace file-local references and stage the full import before applying.
function previewBundle(data,locked){
 const {list}=data
 if(!Array.isArray(list)||!list.length)throw Error()
 const names=new Set(S.profiles.map(p=>p.name)),keys=new Set(S.identities.map(x=>x.name))
 function unique(set,name){
  let next=name,n=2
  while(set.has(next))next=name+' ('+(n++)+')'
  set.add(next);return next
 }
 const identities=locked?data.identities.map(x=>{
  if(!hasKey(sshKeys,x.key)||!x.name?.trim()||x.cert&&x.cert!==x.key)throw Error()
  return {id:uid(),name:unique(keys,x.name),key:x.key,cert:x.cert||''}
 }):[]
 const ids=list.map(()=>uid())
 const profiles=list.map((row,i)=>{
  if(!row.name?.trim()||!row.host?.trim()||!row.user?.trim()||!validPort(row.port))throw Error()
  const auth=row.auth||'密码'
  if(!['密码','私钥','SSH Agent','键盘交互'].includes(auth))throw Error()
  const p={id:ids[i],tool:'ssh',name:unique(names,row.name),host:row.host,user:row.user,port:+row.port,cat:String(row.cat??'导入连接'),auth}
  if(row.jump!=null){
   if(!Number.isInteger(row.jump)||!ids[row.jump]||row.jump===i)throw Error()
   p.jump=ids[row.jump]
  }
  if(locked&&auth==='密码'&&row.savedPassword===true)p.savedPassword=true
  if(locked&&auth==='私钥'&&row.identity!=null){
   if(!Number.isInteger(row.identity)||!identities[row.identity])throw Error()
   p.identity_id=identities[row.identity].id
  }
  return p
 })
 modal('导入 Rainvora 清单',`<div class="stack">
  <div class="row">${ic(locked?'lock':'server')}<b>${bundleCount(locked?{list:profiles,identities}:{list:profiles})}</b></div>
  <div class="scroll" style="max-height:36vh">${profiles.map(p=>line(p.name,p.host,esc(p.identity_id?identities.find(x=>x.id===p.identity_id)?.cert?'用户证书':'私钥':p.auth==='私钥'?'待选择身份':p.savedPassword?'已存密码':p.auth))).join('')}</div>
  <small>${locked?'将恢复示例凭据。':'不含凭据，私钥连接需重新选择身份。'}同名项自动重命名。导入后沿用终端全局权限。</small>
 </div>`,foot('导入'),450,'archiveImport')
 D.profiles=profiles;D.identities=identities
}
function acceptBundle(){
 if(D?.form!=='archiveImport')return
 S.identities.push(...D.identities);S.profiles.push(...D.profiles)
 const count=D.profiles.length
 dismiss();render();toast('已导入 '+count+' 个连接')
}
