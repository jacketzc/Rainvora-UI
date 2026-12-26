let count=0;function ok(v,msg){if(!v)throw Error('FAIL '+msg);count++}
function act(a){const q=document.querySelector('[data-a="'+a+'"]');if(!q)throw Error('Missing '+a);q.click()}
function reset(){if(G)closeGuide();dismiss();S=fullFixture();render()}
const screens=['sshprofile','sshgroups','identities','imports','xshell','tabby','shells','files','remoteedit','conflict','relay','welcome','localcli','localweb','remotecli','remoteweb','mcp','home','child','split','pairs','transfer3','arrange','stash','risk','four','missing','terminal','agent','sftp','ports','disconnected','web','browser','download','editor','markdown','json','diff','data','sql','hints','design','error','ddl','transaction','mixedrisk','tunnel','dbnew','backup','updates','recovery','tools','theme','first','shortcuts']
let icons=new Set()
function inspect(){for(let el of $$('[data-icon]'))if(!glyphs[el.dataset.icon]&&!fineLines[el.dataset.icon])icons.add(el.dataset.icon)}
for(let name of screens){
 reset();if(name==='missing')applyComponent('db',false);scene(name)
 ok($('#desktop').textContent.includes('工作空间')||$('.pane')||$('.launchpage')||$('.filetree .froot')||D,name)
 inspect();console.log(name,'panes',$$('.pane').length,'buttons',$$('button').length, D?.title||'')
}
for (let k of ['general','mcp','ssh','db','web','edit']){
 settings(k);inspect();ok($('.setbody'),k)
}
if(icons.size)throw Error('Unknown icons '+[...icons].join(', '))
reset();review();inspect();act('scenes');ok($$('.scenegrid button').length===screens.length,'all scene routes')
console.log(count,'passed')
