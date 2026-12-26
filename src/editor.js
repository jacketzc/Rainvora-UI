function highlight(src,sql=false){
 if(src.length>90000)return esc(src)
 let re=/("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\/\/[^\n]*|#[^\n]*|--[^\n]*|\b(?:select|from|where|order|by|limit|delete|create|alter|table|primary|key|foreign|index|references|unique|not|integer|timestamp|decimal|varchar|desc|asc|insert|into|values|update|set|as|and|or|count|join|left|on|int|boolean|package|import|func|return|true|false|null)\b|\b\d+(?:\.\d+)?\b|[a-zA-Z_][\w-]*(?=:))/gi
 return src.split(re).map((p,i)=>i%2===0?esc(p):`<span class="${/^(#|\/\/|--)/.test(p)?'low':/^["']/.test(p)?'green':/^\d/.test(p)?'amber':sql?'violet':'blue'}">${esc(p)}</span>`).join('')
}
function codeArea(t,sql=false){
 const content=sql?t.sql||'':t.body||'',params=S.settings[sql?'db':'edit'],wrap=!!params.wrap&&!sql
 return `<div class="codearea ${wrap?'wrapcode':''} ${!sql&&!params.nums?'nonum':''}" style="--fs:${params.font}px">
 <pre class="gutter">${Array.from({length:Math.min(content.split('\n').length,15000)},(_,i)=>i+1).join('\n')}</pre>
 <div class="codebody"><pre class="paint" aria-hidden="true">${highlight(content,sql)}${'\n'}</pre><textarea class="editinput" ${sql?'aria-autocomplete="list" aria-keyshortcuts="Control+Space" autocomplete="off"':''} aria-label="${sql?'SQL 编辑器':'文本内容'}" data-input="${sql?'sql':'body'}" spellcheck="false" autocapitalize="off" autocomplete="off" wrap="${wrap?'soft':'off'}" ${t.control?'readonly':''}>${esc(content)}</textarea></div></div>`
}
function syncCode(el,change=false){
 let a=el.closest('.codearea');if(!a)return
 let p=$('.paint',a),g=$('.gutter',a)
 if(change){p.innerHTML=highlight(el.value,el.dataset.input==='sql')+'\n';g.textContent=Array.from({length:Math.min(el.value.split('\n').length,15000)},(_,i)=>i+1).join('\n')}
 p.style.width=el.clientWidth+'px';p.style.transform=`translate(${-el.scrollLeft}px,${-el.scrollTop}px)`;g.scrollTop=el.scrollTop
 let info=$('[data-position]',el.closest('.win'))
 if(info){let s=el.value.slice(0,el.selectionStart).split('\n');info.textContent=`行 ${s.length}，列 ${s[s.length-1].length+1}`}
}
function findbar(t){
 return `<div class="toptools findbar"><input data-input="needle" placeholder="查找" value="${esc(t.needle)}" aria-label="查找内容"><input data-input="replacement" placeholder="替换为" value="${esc(t.replacement)}" aria-label="替换内容">${btn('regex','.*','',t.regex?'sel':'','正则表达式') }${ib('nextmatch','arrow-down','下一个') }${btn('replaceall','全部替换') }${ib('find','x','关闭查找')}</div>`
}
function mdPreview(s){
 return `<article class="mdpreview scroll grow">${s.split('\n').map(l=>l.startsWith('# ')?'<h1>'+esc(l.slice(2))+'</h1>':l.startsWith('## ')?'<h2>'+esc(l.slice(3))+'</h2>':l.startsWith('- ')?'<p>•　'+esc(l.slice(2))+'</p>':'<p>'+esc(l)+'</p>').join('')}</article>`
}
function editContent(t){
 const isJSON=t.file?.endsWith('.json')
 return `<div class="toptools">${ib('new:edit','file-plus','新建文本文件') }${ib('openfile','folder-open','打开文件') }${ib('docsave','save',t.private?'下载副本':t.remote?'保存到远程原路径':'保存到示例项目') }${ib('docdownload','download','导出到本机') }${sep}
 ${ib('undo','undo-2','撤销') }${ib('redo','redo-2','重做') }${ib('find','search','查找替换',t.find?'sel':'') }${ib('wrap','wrap-text','自动换行',S.settings.edit.wrap?'sel':'') }${ib('outline','list-collapse','折叠视图',t.outline?'sel':'') }${ib('compare','columns-2','文件比较',t.diff?'sel':'') }${t.file?.endsWith('.md')?ib('md','book-open','预览 Markdown',t.md?'sel':''):''}
 ${isJSON?btn('format','格式化','braces'):''}${spacer}${ib('editmenu','ellipsis','更多编辑操作')}</div>
 <div class="pathbar">${ic(t.remote?'server':'folder',14)}${t.remote?'<span class="server-name truncate">'+esc(profile(t.remote)?.name||'未关联')+'</span>':''}<span class="truncate">${esc(t.private?'本机副本　/　'+t.file:t.fresh?t.file:fullName(t.remote,t.file))}</span>${spacer}${t.offline?'<small class="amber">已断开</small>':''}${t.preview?btn('promote:'+t.id,'预览','pin','keepfile tight','保留为正式标签'):''}${t.remote?ib('reloadfile','refresh-cw','重新加载远程文件','',14):''}</div>
 ${t.find?findbar(t):''}
 <div class="editparts grow">${t.diff?`<div class="col grow diffleft"><div class="pathbar">${t.compared?t.remote?'远端版本':'本地版本':'原始版本'}</div><pre class="scroll grow">${esc(t.original)}</pre></div>`:''}<div class="col grow">${t.diff?'<div class="pathbar">当前版本</div>':''}${t.outline?outlineDoc(t):codeArea(t)}</div>${t.md?mdPreview(t.body):''}</div>
 <div class="docfoot">${btn('encoding',(t.encoding||'UTF-8')+'  ·  '+(t.eol||'LF'),'','tight') }${spacer}<span data-count>${t.body.length} 字符</span></div>`
}
function recordEdit(t,val){
 if(t.body===val)return
 promote(t)
 if(t.body.length<100000){t.undo=t.undo||[];t.undo.push(t.body);t.undo=t.undo.slice(-25)}
 t.redo=[];t.body=val;t.dirty=val!==t.original
}
function docMatches(t){
 return drive(t.remote)[t.file]===t.original&&(t.revision??0)===driveVersion(t.remote,t.file)
}
function putDocument(t){
 if(!writeSample(t.remote,t.file,t.body))return false
 promote(t);t.compared=false;t.dirty=false;t.original=t.body;t.revision=driveVersion(t.remote,t.file)
 return true
}
function checkDocument(t,save=false){
 const {remote:rid,file:path}=t
 const fail=reason=>{modal('无法'+(save?'保存':'重新加载')+'文件',hint(esc(reason)+' 当前编辑已保留。',true),btn('doccopy','下载副本','download','edge')+btn('dismiss','返回编辑','','primary'),435);return false}
 if(rid){
  const issue=t.offline?'连接已中断。':sshIssue(rid)
  if(issue)return fail(issue)
  if(!t.endpoint||t.endpoint!==xfIdentity(rid))return fail('无法确认原始服务器，请核对连接后重新打开。')
 }
 if(!hasKey(drive(rid),path))return fail('原文件已移除或更名。')
 const size=Math.max(fileBytes(rid,path),new Blob([drive(rid)[path]]).size,save?new Blob([t.body]).size:0)
 if(size>docLimit(rid)){oversize(rid,path,size);return false}
 return true
}
function reloadDocument(t){
 if(!t.private&&!t.fresh){
  if(!checkDocument(t))return
  t.original=drive(t.remote)[t.file];t.revision=driveVersion(t.remote,t.file)
 }
 Object.assign(t,{body:t.original,dirty:false,compared:false,undo:[],redo:[],diff:false,outline:false});render()
}
function saveDoc(t){
 if(!t||t.kind!=='doc')return
 if(t.private){promote(t);perform('docdownload');render();return toast('已请求下载副本，原文件未改变')}
 if(t.fresh)return askText('保存文本文件','文件名',t.file,name=>{
  if(!validSamplePath(name)||name.includes('/'))return toast('请输入有效的文件名')
  if(fileEntries('').some(e=>e.name===name))return toast('文件已存在，请换一个名称')
  const size=new Blob([t.body]).size
  if(size>docLimit(''))return oversize('',name,size)
  t.fresh=false;t.title=t.file=name;putDocument(t);render()
 })
 if(!checkDocument(t,true))return
 if(!docMatches(t))return ask('文件版本已变化','原路径的内容已有更新。比较后，左侧显示最新版本，右侧保留当前编辑。确认内容后可再次保存。',()=>{
  if(!checkDocument(t,true))return
  promote(t);t.original=drive(t.remote)[t.file];t.revision=driveVersion(t.remote,t.file)
  Object.assign(t,{diff:true,compared:true,outline:false,md:false,dirty:t.body!==t.original});render()
 },'比较版本')
 function put(){
  if(!checkDocument(t,true))return
  if(!docMatches(t))return saveDoc(t)
  if(!putDocument(t))return toast('路径不可用，当前编辑已保留')
  render();toast(t.remote?'已保存到远程示例文件':'已保存到本地示例目录')
 }
 if(t.remote)return ask('确认保存远程文件','将当前编辑写回 '+profile(t.remote).name+' 的原路径。\n'+fullName(t.remote,t.file),put,'保存')
 put()
}
function findAction(t,all){
 if(!t.needle)return toast('请输入查找内容')
 const el=$('.editinput',activePane());if(!el)return
 try{
 let txt=el.value,pattern=t.regex?t.needle:t.needle.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')
 if(t.regex&&(/[(){}]/.test(pattern)||pattern.length>72||/[(){}\\][+*?]|[+*][+*]|\\[1-9]/.test(pattern)||txt.length>60000))return toast('请在短文本中使用简单正则')
 const re=new RegExp(pattern,'gi');if(all){const next=txt.replace(re,t.replacement||'');if(next===txt)return toast('没有需要替换的内容');recordEdit(t,next);render();return toast('已替换，可撤销')}
 re.lastIndex=el.selectionEnd;const m=re.exec(txt)||re.exec(txt);if(!m)return toast('没有匹配项')
 el.focus();el.setSelectionRange(m.index,m.index+m[0].length);el.scrollTop=Math.max(0,(txt.slice(0,m.index).split('\n').length-3)*S.settings.edit.font*1.7)
 }catch{toast('请检查正则表达式')}
}
function encoding(t){
 modal('文档格式',`<div class="stack">${select('编码标记','encoding',opt(['UTF-8','UTF-8 BOM','GBK','GB18030','UTF-16 LE','UTF-16 BE'],t.encoding))}${select('换行符','eol',opt(['LF','CRLF'],t.eol))}${hint('编码选项用于界面评审。文本导出统一使用 UTF-8。')}</div>`,foot(),365,'encoding')
}


// Multiline edits in a local sample buffer.
function bulkEdit(t){
 modal('多行编辑',`<div class="stack">
 ${hint('输入行号范围或用逗号分隔多个行号，在选定的每行同一位置插入文本。')}
 ${field('目标行','lines','1-3') }${field('插入列（从 1 开始）','column','1','number') }${field('插入文本','text','# ')}
 </div>`,foot('应用'),420,'bulk')
}
function applyBulk(t,f){
 let lines=t.body.split('\n'),sel=new Set()
 for(let seg of f.lines.split(/[,，]/)){
  let [i,j]=seg.trim().split('-').map(Number);if(j===undefined)j=i
  if(!Number.isInteger(i)||!Number.isInteger(j)||i<1||j>lines.length||j<i)return toast('行号超出了当前文档范围')
  for(let n=i;n<=j;n++)sel.add(n-1)
 }
 if(!sel.size||!f.text||Number(f.column)<1)return toast('请设置有效的行、列及文本')
 for(let n of sel){let pos=Number(f.column)-1;lines[n]=lines[n].slice(0,pos)+f.text+lines[n].slice(pos)}
 recordEdit(t,lines.join('\n'));dismiss();render()
}
function outlineDoc(t){
 let lines=t.body.split('\n')
 return `<div class="scroll grow outline">${lines.map((s,n)=>{let next=lines[n+1]||'',depth=s.match(/^\s*/)[0].length
 if(!s.trim()||depth>0||s.match(/^[}\]]/))return ''
 let count=0;for(let j=n+1;j<lines.length&&(lines[j].trim()===''||/^\s/.test(lines[j]));j++)count++
 return `<details><summary>${esc(s)} <small> · 第 ${n+1} 行</small></summary><pre>${esc(lines.slice(n+1,n+count+1).join('\n')||'此行没有缩进内容')}</pre></details>`}).join('')}</div>`
}
