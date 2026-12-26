// Only synthetic fixtures are used. Exercise the real browser-compatible export and import code.
;(async()=>{
 let n=0
 const check=(ok,name)=>{if(!ok)throw Error(name);n++}
 S=seed();S.guideSeen=true;render()
 profile('dev').jump='prod'
 S.profiles.push({...profile('dev'),id:'mirror',name:'Mirror'})
 const orig=JSON.stringify(S),saveDownload=download
 let output=null
 download=(name,text)=>{output=JSON.parse(text)}
 perform('profiles');perform('exportprof')
 check(!$('#modal [name=include]').checked&&$('#archiveFields').hidden,'configuration only is the default')
 await submit('archiveExport',{})
 const plain=output
 check(plain.list.length===5&&!plain.identities&&!plain.encrypted,'plain SSH profiles only')
 check(plain.list.every(x=>!('savedPassword' in x||'identity' in x||'identity_id' in x||'password' in x)),'no saved authentication data in plain export')
 perform('exportprof');toggleArchiveFields(true)
 output=null
 const pass='for testing only 42'
 await submit('archiveExport',{include:'on',pass:'',again:''})
 check(!output&&D&&$('#archiveIssue').textContent.includes('请输入'),'requires password')
 await submit('archiveExport',{include:'on',pass,again:'other'})
 check(!output&&D&&$('#archiveIssue').textContent.includes('不一致'),'password confirmation')
 await submit('archiveExport',{include:'on',pass,again:pass})
 check(!!output.encrypted&&!output.list&&!output.identities&&!JSON.stringify(output).includes('Gateway-01'),'protected payload')
 check(!D&&orig===JSON.stringify(S)&&!localStorage.getItem(key).includes(pass),'export password is not saved')
 const archive=output
 readProfiles(archive)
 check(D.form==='archiveUnlock','unlock required before preview')
 await submit('archiveUnlock',{pass:'other'})
 check(D.form==='archiveUnlock'&&!D.profiles&&JSON.stringify(S)===orig,'no state change on wrong password')
 await submit('archiveUnlock',{pass})
 check(D.form==='archiveImport'&&JSON.stringify(S)===orig&&D.profiles.length===5,'preview before merge')
 const rows=D.profiles,identities=D.identities
 check(identities.length===2&&rows[0].identity_id===rows[4].identity_id,'shared key copied once')
 check(rows[2].savedPassword&&rows[0].jump===rows[2].id&&rows[0].id!=='dev','new identities and translated jump references')
 check(identities[1].cert==='build'&&rows[1].identity_id===identities[1].id,'certificate and identity remain associated')
 submit('archiveImport',{})
 check(sshProfiles().length===10&&S.identities.length===4&&!sshIssue(rows[0].id)&&profile('dev').name==='Ubuntu-Dev','import as copies without overwriting')
 readProfiles(plain)
 check(!D.identities.length&&D.profiles.every(p=>!p.savedPassword&&!p.identity_id),'plain reimport cannot inherit credentials')
 dismiss();const before=JSON.stringify(S)
 readProfiles({format:'rainvora-profiles',list:[{...plain.list[0],jump:null,auth:'密码',savedPassword:true}]})
 check(!D.profiles[0].savedPassword,'ignore credential markers in clear files')
 dismiss()
 readProfiles(archive)
 const pending=submit('archiveUnlock',{pass})
 dismiss()
 await pending
 check(!D&&JSON.stringify(S)===before,'cancelled unlock cannot reopen a closed preview')
 download=saveDownload
 console.log('SSH export checks passed',n)
})()
