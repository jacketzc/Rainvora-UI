// The review page models the OS tray without putting visibility into saved layouts.
const trayHidden=new WeakMap()
let trayOrder=0,appExited=false
function trayWindows(){
 return S.windows.filter(w=>trayHidden.has(w)).sort((a,b)=>trayHidden.get(b)-trayHidden.get(a))
}
function hideToTray(w){
 trayHidden.set(w,++trayOrder)
 render()
}
function trayMenu(el){
 const rows=trayWindows().map(w=>['window:'+w.id,windowLabel(w),w.child?'panels-top-left':'app-window'])
 pop(el,[['showapp','显示 Rainvora','panel-left'],'-',...rows,'-',['quit','退出 Rainvora','log-out']])
}
function trayDesktop(){
 if(awaitingLaunch)return `<div class="desk-empty">${brandLogo()}<span>安装已完成，尚未启动</span>${btn('relaunch','打开 Rainvora','app-window','primary')}</div>`
 if(appExited)return `<div class="desk-empty">${brandLogo()}<span>已模拟退出 Rainvora</span>${btn('relaunch','重新打开 Rainvora','rotate-ccw','edge')}</div>`
 const hidden=trayWindows().length>0
 return `<div class="desk-empty">${brandLogo()}
 ${hidden?'<span>Rainvora 已隐藏到系统托盘</span>':''}
 <div class="row gap wrap">${hidden?btn('showapp','显示 Rainvora','app-window','primary'):''}${btn('newwin','打开新窗口','plus','edge')}</div></div>`
}
function trayBar(){
 const minimized=S.windows.filter(w=>w.mini).map(w=>btn('window:'+w.id,windowLabel(w),'app-window')).join('')
 return minimized+(trayWindows().length?`<button type="button" data-a="traymenu" aria-haspopup="menu">${trIcon('home',18)}系统托盘${ic('chevron-up',13)}</button>`:'')
}
function allWindowRisks(){
 const tabs=S.windows.flatMap((w,i)=>{
  const name=ws(w)?.name||w.sampleLabel||'窗口 '+(i+1)
  return S.windows.length===1?w.tabs:w.tabs.map(t=>({...t,title:name+' / '+t.title}))
 })
 return closeSummary(tabs,S.tasks)
}
function requestQuit(){
 const risks=allWindowRisks()
 const quit=()=>{
  S.windows.forEach(discardEdits)
  S.tasks.filter(running).forEach(t=>t.state='已停止')
  browserFolders.clear()
  S.windows=layoutSnapshot(S.windows)
  save()
  appExited=true
  render(false)
 }
 if(!risks)return quit()
 ask('退出 Rainvora',risks+'\n\n退出将放弃未保存的修改，结束全部会话和任务。',quit,'放弃并退出',true)
}
