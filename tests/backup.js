;(async()=>{
 const ok=(v,msg)=>{if(!v)throw Error(msg)}
 const rejects=(fn,msg)=>{let failed=false;try{fn()}catch{failed=true}ok(failed,msg)}
 S=fullFixture();render()
 const all={password:true,key:true,cert:true,passphrase:true}
 const sentry='PRIVATE_MARKER'
 S.scale=105
 S.mcp={enabled:true,tokens:[{id:sentry}]};S.settings.ssh.agent=2
 S.sshGroups.push('空分组');S.web.login=true
 S.web.visits.push(sentry);S.web.book.push('portal.example/test?'+sentry,'demo:'+sentry+'@example')
 profile('build').jump='dev';profile('pg').via='build'
 const w=S.workspaces[0].live[0]
 w.tabs[0].log=[sentry];w.tabs[1].sql=sentry;w.tabs[2].body=sentry
 w.tabs.push({...docTab('real.txt',sentry),private:true})
 w.roots=[{path:sentry,source:'private'},{path:'',rid:'build'}]
 const basic=makeBackup(),full=makeBackup(all),onlyKey=makeBackup({key:true})
 ok(full.prefs.scale===105,'toolbar zoom setting')
 ok(!JSON.stringify(full).includes(sentry)&&!JSON.stringify(full).includes('real.txt'),'private resources excluded')
 ok(!basic.identities.length&&!basic.profiles.some(p=>p.identity_id||p.savedPassword),'secrets opt-in')
 ok(onlyKey.identities.every(x=>!x.cert&&!x.passphrase)&&full.identities.some(x=>x.cert&&x.passphrase),'independent credential options')
 ok(full.profiles.some(p=>p.savedPassword)&&full.groups.includes('空分组'),'fixture password and groups')
 ok(!('agent' in full.prefs.settings.ssh)&&!full.mcp&&!full.installed&&!full.files&&!full.rows,'configuration allowlist')
 ok(!planBackup(full).created,'duplicates skipped by default')
 const copy=planBackup(full,'copy',true,true).next
 const find=id=>copy.profiles.find(p=>p.name===profile(id).name+' (2)')
 ok(find('pg').via===find('build').id&&find('build').jump===find('dev').id,'tunnel and jump remap')
 ok(copy.forwards.at(-1).rid===find('dev').id&&find('dev').identity_id!==profile('dev').identity_id,'rule and identity remap')
 const imported=copy.workspaces[S.workspaces.length]
 for(const scene of [imported.fixed,imported.live]){
  const main=scene[0]
  ok(main.tabs[0].rid===find('dev').id&&main.tabs[1].rid===find('pg').id,'workspace profile references')
  ok(main.splits.length===2&&splitOf(main,main.tabs[0].id)&&main.tabs.filter(t=>t.stashed).length===2,'split groups and stash')
 }
 ok(imported.live[0].roots[0].rid===find('build').id,'remapped remote directory')
 ok(!planBackup(full,'copy').next.profiles.slice(S.profiles.length).some(p=>p.savedPassword||p.identity_id),'no local credential inheritance')
 const uninstalled=S.installed.db
 S.installed.db=false
 const unloaded=planBackup(full,'copy',true,true).next
 ok(!unloaded.installed.db&&!unloaded.tasks.length,'unavailable tools remain disabled')
 S.installed.db=uninstalled
 const changed=cp(basic)
 changed.profiles.find(p=>p.id==='dev').host='new.example'
 changed.profiles.find(p=>p.id==='prod').user='another'
 changed.profiles.push({...changed.profiles[1],id:'different'})
 changed.prefs.settings.ssh.agent=0
 const replacement=planBackup(changed,'replace',true)
 ok(replacement.detached===2&&!replacement.next.profiles.find(p=>p.id==='dev').identity_id&&!replacement.next.profiles.find(p=>p.id==='prod').savedPassword,'changed targets detached')
 ok(replacement.added.ssh===1&&replacement.next.profiles.at(-1).name!==changed.profiles[1].name,'same name is not identity')
 ok(replacement.next.settings.ssh.agent===2&&replacement.next.mcp===S.mcp,'MCP unchanged')
 win().tabs=[termTab('dev','已打开')]
 const busy=planBackup(changed,'replace',true)
 ok(busy.blocked===1&&busy.next.profiles.find(p=>p.id==='dev').host===profile('dev').host,'skip active targets')
 win().tabs=[]
 const loop=cp(full);loop.profiles[0].jump=loop.profiles[1].id
 rejects(()=>planBackup(loop,'copy'),'reject jump cycle')
 rejects(()=>readBackup({...full,encrypted:false}),'reject plaintext')
 rejects(()=>planBackup({...full,format_version:2}),'reject unsupported version')
 const original=JSON.stringify(S)
 backupAction('backupExample');ok(D.form==='backupImport'&&D.policy==='skip','default preview')
 backupChange('backupPolicy','replace');backupSubmit('backupImport',{})
 ok(JSON.stringify(S)===original&&$('#archiveIssue').textContent.includes('确认'),'explicit overwrite confirmation')
 backupSubmit('backupImport',{replace:true,fail:true})
 ok(JSON.stringify(S)===original&&$('#archiveIssue').textContent.includes('原配置'),'failed transaction rollback')
 dismiss()
 const saveDownload=download
 let file
 download=(name,text)=>{ok(name.endsWith('.rainvora'),'extension');file=JSON.parse(text)}
 exportBackup();await backupCrypt('backupExport',{...all,pass:'sample',again:'sample'})
 download=saveDownload
 ok(file.encrypted&&!JSON.stringify(file).includes('Ubuntu-Dev')&&file.format!==profileFormat,'separate encrypted envelope')
 readBackup(file);await backupCrypt('backupUnlock',{pass:'invalid'})
 ok(D.form==='backupUnlock'&&JSON.stringify(S)===original,'wrong password leaves state alone')
 await backupCrypt('backupUnlock',{pass:'sample'})
 ok(D.form==='backupImport'&&JSON.stringify(S)===original,'preview before changes')
 dismiss();backupAction('backupExample');backupSubmit('backupImport',{})
 const host=S.profiles.find(p=>p.backupId==='preview-host')
 ok(host&&S.profiles.find(p=>p.backupId==='preview-db').via===host.id,'example applied')
 ok(!S.tasks.length&&!win().tabs.length&&S.mcp.tokens[0].id===sentry,'no automatic actions')
 backupAction('backupExample');ok(!planBackup(D.data).created,'repeat preview is safe')
 console.log('PASS configuration backup, encrypted round trip, references, permissions, conflict handling and rollback')
})()
