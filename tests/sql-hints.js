// The bar marks the caret. Exercises the offline matcher independently from popup placement.
{
 S=fullFixture()
 const query=queryTab('pg')
 let n=0
 function ok(v,title){if(!v)throw Error(title);n++}
 function hints(s,rid='pg',manual=false){
  const at=s.includes('|')?s.indexOf('|'):s.length
  return sqlHints({...query,rid},s.replace('|',''),at,manual)
 }
 const values=(...args)=>hints(...args).items.map(x=>x.value)
 const fields=s=>hints(s).items.filter(x=>x.kind==='字段').map(x=>x.value)
 const unchanged=JSON.stringify(S)
 ok(values('sEL')[0]==='SELECT','case insensitive keyword')
 ok(!values('SELECT').length&&values('SELECT','pg',true)[0]==='SELECT','complete keyword does not swallow Enter')
 ok(!values('').length&&values('','pg',true)[0]==='SELECT','explicit trigger on blank line')
 ok(['customer','orders','COUNT'].every(v=>values('SELECT ').includes(v)),'projection choices')
 ok(values('SELECT * FROM ord').join()==='orders,order_summary','relation filter and ordering')
 ok(hints('SELECT * FROM orders JOIN ').items.some(v=>v.kind==='视图'&&v.value==='order_summary'),'join includes views')
 ok(values('SELECT * FROM public.').join()===dbObjects().join(),'schema objects')
 ok(!values('SELECT * FROM public.','my').length&&values('SELECT * FROM main.','lite').includes('orders'),'dialect namespaces')
 ok(fields('SELECT * FROM customers WHERE ').join()===S.schema.customers.join(),'WHERE on named source')
 ok(values('SELECT COUNT(|) FROM customers')[0]==='*'&&fields('SELECT COUNT(|) FROM customers').includes('city'),'COUNT argument')
 ok(values('SELECT O.cU| FROM public.orders AS o').join()==='customer','later source and partial qualified field')
 ok(values('SELECT * FROM orders o JOIN customers c ON c.').join()===S.schema.customers.join(),'joined alias')
 ok(fields('SELECT * FROM orders o JOIN customers c ON o.id=c.id WHERE i').join()==='o.id,c.id','ambiguous field inserts a qualifier')
 ok(values('SELECT v.| FROM order_summary v').join()===dbColumns('order_summary').join(),'view projection')
 ok(values('SELECT "t".| FROM "orders" AS "t"').includes('status'),'quoted identifiers')
 ok(!values("SELECT * FROM customers c; SELECT c.|; SELECT * FROM customers c").length,'isolated statements')
 ok(values("SELECT 'x;FROM products' AS s, o.| /* ; */ FROM orders o").includes('total'),'literal and comment cannot change scope')
 for(const text of ["SELECT 'a''b sel|ect'","SELECT -- sel|ect\nFROM orders",'/* se|l */','SELECT $$text se|l$$','SELECT "se|l"','SELECT # sel']){
  ok(!values(text,'pg',true).length,'suppressed in '+text)
 }
 ok(values('SELECT DATE_T','pg').includes('DATE_TRUNC')&&!values('SELECT DATE_T','my').includes('DATE_TRUNC'),'PostgreSQL function')
 ok(values('SELECT DATE_F','my').includes('DATE_FORMAT')&&values('SELECT DATE_F','maria').includes('DATE_FORMAT'),'MySQL and MariaDB function')
 ok(values('SELECT STRF','lite').includes('STRFTIME')&&!values('SELECT STRF','pg').length,'SQLite function')
 const mid=hints('SELECT * FROM OR|derr WHERE id=1')
 ok(mid.start===14&&mid.end===20&&mid.items[0].value==='orders','replace entire identifier without erasing following text')
 const big=' '.repeat(91000)+'sel'
 ok(!values(big).length&&hints(big,'pg',true).start===91000&&values(big,'pg',true)[0]==='SELECT','bounded explicit completion')
 ok(!sqlHints(docTab('test.sql',''),'sel',3).items.length,'only SQL query tabs')
 ok(unchanged===JSON.stringify(S),'no query execution, sessions, or persistent state')
 const design=tab('db','design','orders',{rid:'pg',table:'orders'})
 resetDesign(design);design.fields[1].name='buyer'
 ok(values('SELECT orders.c').includes('customer'),'uncommitted design leaves candidates unchanged')
 ok(applyDesign(design)&&values('SELECT orders.b').includes('buyer')&&!values('SELECT orders.c').includes('customer'),'applied design refreshes fields')
 ok(!values('SELECT order_summary.').includes('customer'),'view excludes removed column')
 console.log('PASS',n,'SQL hint checks')
}
