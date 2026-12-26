// Read the active connection's local fixtures. No editor, connection or query state is changed.
const sqlHintDialects={
 PostgreSQL:['ILIKE RETURNING','NOW DATE_TRUNC STRING_AGG','public'],
 MySQL:['SHOW DESCRIBE REPLACE','NOW IFNULL DATE_FORMAT GROUP_CONCAT'],
 MariaDB:['SHOW DESCRIBE REPLACE RETURNING','NOW IFNULL DATE_FORMAT GROUP_CONCAT'],
 SQLite:['PRAGMA GLOB RETURNING','IFNULL STRFTIME GROUP_CONCAT','main']
}
function sqlHints(t,text,caret,manual=false){
 const none={start:caret,end:caret,items:[]},p=profile(t?.rid)
 if(t?.kind!=='sql'||p?.tool!=='db'||(!manual&&text.length>90000))return none
 const [extra,funcs,schema]=sqlHintDialects[p.engine]||['','']
 const keywords=('SELECT FROM WHERE JOIN ON AS AND OR NOT NULL IS IN LIKE GROUP BY ORDER HAVING LIMIT OFFSET ASC DESC DISTINCT LEFT RIGHT INNER OUTER CROSS UNION ALL INSERT INTO VALUES UPDATE SET DELETE CREATE TABLE ALTER DROP INDEX VIEW CASE WHEN THEN ELSE END '+extra).split(' ')
 const functions=('COUNT SUM AVG MIN MAX COALESCE UPPER LOWER LENGTH ROUND '+funcs).split(' ')
 const ident=/^[a-z_][\w$]*$/i
 const lex=/--[^\r\n]*|#[^\r\n]*|\/\*[\s\S]*?(?:\*\/|$)|'(?:''|\\[\s\S]|[^'\\])*'?|"(?:""|[^"])*"?|\x60(?:\x60\x60|[^\x60])*\x60?|\$\$[\s\S]*?(?:\$\$|$)|[\w$]+|\S/g
 // Bound manual requests on long scripts while keeping replacements in editor coordinates.
 const base=Math.max(0,Math.min(text.length-90000,caret-60000))
 let start=caret,end=caret
 const before=[],scope=[]
 // Look past the caret for aliases in SELECT o.| FROM orders AS o, but never past a statement boundary.
 for(const m of text.slice(base,base+90000).matchAll(lex)){
  const word=m[0],i=base+m.index,j=i+word.length
  if(word===';'){
   if(i>=caret)break
   before.length=scope.length=0;continue
  }
  const comment=/^(--|#|\/\*)/.test(word),quoted=/^(['"\x60]|\$\$)/.test(word)
  if(i<caret&&caret<=j){
   if(comment||quoted)return none
   if(ident.test(word)){start=i;end=j}
  }
  if(comment)continue
  const token=quoted?(/^["\x60]/.test(word)?word.slice(1,-1):'?'):word
  scope.push(i===start&&end>start?'?':token)
  if(j<=start)before.push(token)
 }
 const prefix=text.slice(start,caret).toLowerCase(),prev=before.at(-1)?.toUpperCase(),left=before.at(-2)
 const dot=prev==='.',relation=['FROM','JOIN','INTO','UPDATE','TABLE'].includes(prev)
 if(!manual&&!prefix&&!dot&&!relation&&!['SELECT','WHERE','SET','AND','OR','ON','HAVING','BY','DISTINCT',',','('].includes(prev))return none
 const refs=[],names=dbObjects()
 let hasSource=false
 const resolve=word=>names.find(n=>n.toLowerCase()===word?.toLowerCase())
 for(let i=0;i<scope.length;i++){
  if(!/^(from|join|update|into)$/i.test(scope[i]))continue
  hasSource=true
  let j=i+1
  if(scope[j+1]==='.'){
   if(scope[j].toLowerCase()!==schema)continue
   j+=2
  }
  const name=resolve(scope[j])
  if(!name)continue
  const next=scope[j+1]?.toUpperCase()==='AS'?scope[j+2]:scope[j+1]
  const alias=ident.test(next||'')&&!keywords.includes(next.toUpperCase())?next:''
  if(refs.length<32&&!refs.some(r=>r.name===name&&r.alias===alias))refs.push({name,alias})
 }
 const items=[]
 function add(value,kind,detail='',match=value){
  if(!match.toLowerCase().startsWith(prefix)||items.some(x=>x.value===value))return
  items.push({value,kind,detail})
 }
 function relations(){
  for(const name of names)add(name,dbIsView(name)?'视图':'表',schema||p.name)
 }
 function fields(sources){
  const all=[]
  for(const {name,alias} of sources){
   const view=dbIsView(name),cols=dbColumns(name)
   if(!cols)continue
   for(const col of dbDefinition(view?'orders':name).fields){
    if(!view||cols.includes(col.name))all.push({col,name,alias})
   }
  }
  for(const {col,name,alias} of all){
   const duplicate=all.some(o=>o.col.name===col.name&&(o.name!==name||o.alias!==alias))
   add((duplicate?(alias||name)+'.':'')+col.name,'字段',name+' · '+col.type,col.name)
  }
 }
 if(dot){
  const owner=left?.toLowerCase(),ref=refs.find(r=>r.alias&&r.alias.toLowerCase()===owner)
  if(ref)fields([ref])
  else if(schema&&owner===schema)relations()
  else if(resolve(owner))fields([{name:resolve(owner)}])
 }else if(relation){
  relations()
  if(schema&&prefix)add(schema,'模式',p.name)
 }else{
  const count=prev==='('&&left?.toUpperCase()==='COUNT'
  if(count)add('*','运算符','COUNT')
  if(prev){
   fields(hasSource?refs:[{name:t.table||'orders'}])
   for(const r of refs)if(r.alias)add(r.alias,'别名',r.name)
   if(!count){
    if(prev==='SELECT'||prev===','||prefix)relations()
    for(const f of functions)add(f,'函数')
   }
  }
  if(!count&&(prefix||manual||!prev))for(const k of keywords)add(k,'关键字')
 }
 // Do not steal Enter to accept an already complete word.
 if(!manual&&items.some(r=>r.value.toLowerCase()===prefix)&&end===caret)return none
 return items.length?{start,end,items}:none
}
