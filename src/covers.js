// Only the arrangement and the kind of each pane come from the saved layout.
// The typography specimens below never inspect session output, URLs or file contents.
const demoRows=[
 ['1008','Northwind','shipped','208.90','14:16'],
 ['1007','Grove','pending','120.00','14:03'],
 ['1006','Moonrise','paid','316.50','13:54'],
 ['1005','Coast','paid','660.00','13:38'],
 ['1004','Studio A','pending','82.40','13:27'],
 ['1003','Windmill','shipped','51.30','13:16'],
 ['1002','Westfield','paid','162.10','13:04'],
 ['1001','Orchard','paid','247.50','12:59']
]
const coverTable='<div class="cv-table">'+[['ID','Customer','Status','Amount','Time'],...demoRows].map(row=>'<div>'+row.map((v,i)=>'<span class="'+(i===2?v:'')+'">'+v+'</span>').join('')+'</div>').join('')+'</div>'
const cvBar=(kind,title)=>'<div class="cvbar">'+tabIcon({kind,tool:kind==='web'?'web':kind==='doc'?'edit':['sql','table'].includes(kind)?'db':'ssh'},8)+title+'</div>'
const terminalBody=`<pre><em>dev</em> <i>~/project</i>  $ ls
src   docs   config.yml   README.md

<em>dev</em> <i>~/project</i>  $ service status
<em>●</em>  api           running
<em>●</em>  worker        running
<em>●</em>  cache         running

<em>dev</em> <i>~/project</i>  $ <u></u></pre>`
const terminalSample=cvBar('term','SSH')+terminalBody
const codeSample=cvBar('doc','Editor')+`<pre><i>package</i> main

<i>import</i> <em>"fmt"</em>

<i>func</i> <strong>main</strong>() {
    name := <em>"rainvora"</em>
    fmt.<strong>Println</strong>(name)
}</pre>`
const servicesSample=cvBar('term','SSH')+`<pre><em>ops</em> <i>~/services</i>  $ docker compose ps

NAME           IMAGE           STATUS        PORTS
<em>gateway</em>        nginx           Up 6 days     80/tcp
<em>api</em>            orders          Up 6 days     8080/tcp
<em>cache</em>          redis           Up 6 days     6379/tcp
<em>database</em>       postgres        Up 6 days     5432/tcp

<em>ops</em> <i>~/services</i>  $ <u></u></pre>`
const testSample=cvBar('term','SSH')+`<pre><em>dev</em> <i>~/project</i>  $ go test ./...

<em>ok</em>    project/client      0.09s
<em>ok</em>    project/config      0.12s
<em>ok</em>    project/session     0.21s
<em>ok</em>    project/ui          0.06s

<em>dev</em> <i>~/project</i>  $ <u></u></pre>`
const coverTemplates={
 local:cvBar('local','Shell')+terminalBody,doc:codeSample,
 ports:cvBar('ports','Ports')+`<pre>Local         Remote
<em>●</em>  8080   →   80
<em>●</em>  8081   →   3000</pre>`,
 sql:cvBar('sql','Query')+`<pre><i>SELECT</i> id, customer, status
<i>FROM</i> orders
<i>WHERE</i> status = <em>'paid'</em>
<i>ORDER BY</i> id <i>DESC</i>;</pre>`+coverTable,
 table:cvBar('table','Table')+coverTable,
 sftp:cvBar('sftp','SFTP')+`<pre>src/                 ——
docs/                ——
config.yml          200 B
README.md           237 B
settings.json        81 B
app.log             9.8 K</pre>`,
 markdown:cvBar('doc','Markdown')+`<pre><i>#</i> Quick start

<i>##</i> Install
<em>npm install</em>

<i>##</i> Usage
<em>npm run dev</em>

<i>##</i> Resources</pre>`,
 web:cvBar('web','Browser')+`<div class="cv-page"><span>Documentation</span><strong>Quick start</strong><p>Set up your workspace and get started.</p><h5>Install</h5><code>npm install</code><h5>Usage</h5><code>npm run dev</code></div>`
}
function layoutCover(x,cells){
 const terminal=cells.length===1?servicesSample:cells.some(c=>c.t?.kind==='doc')?testSample:terminalSample
 const pane=({t,at})=>{
  const kind=t?.kind==='doc'&&t.file?.toLowerCase().endsWith('.md')?'markdown':t?.kind
  const sample=kind==='term'?terminal:coverTemplates[kind]||(kind==='design'?coverTemplates.table:terminalSample)
  return '<div class="cv '+kind+'" style="'+at+'">'+sample+'</div>'
 }
 return '<div class="cover" aria-hidden="true" style="--cover:'+x.color+'">'+(cells.length?'<div class="cvframe">'+cells.map(pane).join('')+'</div>':wsMark(x,38))+'</div>'
}
