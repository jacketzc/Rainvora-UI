// R2 checks use only release metadata and in-memory settings.
;(()=>{
 let n=0
 function ok(value,message){if(!value)throw Error(message);n++}
 S=seed();S.guideSeen=true;render()
 const os='windows-x64',linux='linux-amd64'
 const fixture=sampleRelease('0.10.0',os),state=(r,current='0.9.9')=>releaseState(current,r,os)
 ok(releaseRepo==='jacketzc/Rainvora','correct product')
 ok(state(fixture)==='ok'&&state(fixture,'0.10.0')==='latest'&&state(fixture,'1.0.0')==='older','numeric versions')
 ok(archiveFor('0.10.0',os)==='Rainvora-v0.10.0-windows-x64-full.zip','Windows')
 ok(archiveFor('0.10.0',linux)==='Rainvora-v0.10.0-linux-amd64-full.tar.gz','Linux')
 ok(releaseState('0.9.9',fixture,linux)==='missing','platform mismatch')
 for(const x of [null,{...fixture,draft:true},{...fixture,prerelease:true}])ok(state(x)==='none','stable releases only')
 for(const x of ['v1.0.0-rc1','v01.1.0','1.0.0','v1.0','v1.1.1.1',12345,null])ok(state({...fixture,tag_name:x})==='invalid','invalid '+x)
 for(const x of fixture.assets){
  ok(state({...fixture,assets:fixture.assets.filter(a=>a!==x)})==='missing','missing '+x.name)
  ok(state({...fixture,assets:[...fixture.assets,x]})==='missing','duplicate '+x.name)
 }
 for(const stage of ['latest','missing','none','offline','limit']){
  updates(stage,os)
  ok(!D.planRelease&&!$('[data-a=updateall]'),'no download for '+stage)
 }
 updates('ok',os);preparedUpdate=D.planRelease;preparedDialog();applyComponent('db',true);perform('updaterestart')
 ok(D.title==='安装内容已变化'&&!preparedUpdate&&S.versions.app==='0.1.0','revalidate after later')
 dismiss();S=seed();render()
 for(const launch of [true,false]){
  firstInstall();submit('first',{bundle:'Full',ssh:true})
  ok(D.form==='installed'&&$('[name=launch]').hasAttribute('checked')&&!G,'finish before first run')
  submit('installed',launch?{launch:'on'}:{})
  ok(launch?G?.step==='intro':!G&&appExited&&awaitingLaunch&&!S.guideSeen,'first launch choice')
  if(!launch)perform('relaunch')
  ok(G?.step==='intro','guide available');guideAction('skip')
 }
 firstInstall();submit('first',{bundle:'Standard',ssh:true});perform('dismiss')
 ok(!G&&appExited&&awaitingLaunch,'closing finish page does not force start')
 perform('relaunch');guideAction('skip')
 ok(S.language==='system'&&S.closeToTray&&S.autoUpdateCheck,'default settings')
 S.language='en';S.closeToTray=false;S.autoUpdateCheck=false
 ok(uiText('启动 Rainvora')==='Launch Rainvora'&&uiText('关闭窗口时隐藏到系统托盘').startsWith('Hide'),'English')
 ok(uiText('1 个窗口 · 7 个标签')==='1 window · 7 tabs','counts')
 const prefs=backupPrefs(S)
 ok(prefs.language==='en'&&prefs.closeToTray===false&&!('autoUpdateCheck' in prefs),'portable settings only')
 delete prefs.language;delete prefs.closeToTray
 ok(!('language' in backupPrefs(prefs))&&!('closeToTray' in backupPrefs(prefs)),'older backups preserve current preferences')
 S.language='zh-CN'
 ok(uiText('启动 Rainvora')==='启动 Rainvora','Chinese')
 console.log('PASS',n,'R2 release, setup and language checks')
})()
