// Check the two home views, sample-only previews, and identity across surfaces.
let passed=0
function expect(ok,note){if(!ok)throw Error(note);passed++}
S=seed()
render()
expect(document.documentElement.dataset.theme==='dark','fresh theme')
expect($('style').textContent.includes('data:font/woff2;base64,'),'embedded font')
expect($$('.gallery .cover[aria-hidden=true]').length===S.workspaces.length,'cover count')
const x=S.workspaces[0],w=x.live[0]
expect(previewCells(x).length===2,'main split')
const child=blankWin(x.id)
child.child=true
x.live.unshift(child)
expect(previewCells(x).length===2,'ignore child window order')
x.live.shift()
w.maxPane=w.tabs[0].id
expect(previewCells(x).length===1,'maximized preview')
w.maxPane=''
for(const t of w.tabs)Object.assign(t,{title:'PRIVATE_SAMPLE',log:[{out:'PRIVATE_SAMPLE'}],body:'PRIVATE_SAMPLE',query:'PRIVATE_SAMPLE'})
expect(!layoutCover(x,previewCells(x)).includes('PRIVATE_SAMPLE'),'sample content only')
perform('wsfilter:star')
const stars=S.workspaces.filter(o=>o.star).length
expect($$('.gallery .wsrow').length===stars,'favorites')
perform('wsview:list')
expect($$('.listview .wsrow').length===stars&&!$('.cover'),'list keeps filter')
perform('wsview:grid')
expect($$('.gallery .wsrow').length===stars,'preview keeps filter')
perform('wsfilter:all')
expect($$('.wsrow').length===S.workspaces.length,'restore all')
for(const t of ['term','local','ports','sftp','web','doc','sql','table','design']){
 const svg=tabIcon({kind:t,tool:['doc'].includes(t)?'edit':t==='web'?'web':['sql','table','design'].includes(t)?'db':'ssh'})
 expect(svg.includes('viewBox="0 0 16 16"')&&!svg.includes('undefined'),'glyph '+t)
}
applyComponent('db',true);scene('transfer3')
expect($$('.pane').length===3&&$$('.pane .terminal').length===2,'transfer and two terminals')
expect($('.tab.current [data-mark=sftp]')&&$('.pane.focus .phead [data-mark=sftp]'),'focused transfer glyph')
console.log('PASS',passed,'visual structure checks')
