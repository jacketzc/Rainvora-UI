const {parseHTML}=await import(process.env.LINKEDOM_MODULE||'linkedom')
import fs from 'node:fs'
import vm from 'node:vm'
let src=fs.readFileSync('index.html','utf8')
const {document,window}=parseHTML(src)
const proto=window.HTMLElement.prototype
proto.scrollIntoView=function(){}
proto.getBoundingClientRect=function(){return {width:170,height:200,left:30,top:40,bottom:60}}
const map={}
const fake={document,window,console,crypto:globalThis.crypto,TextEncoder,TextDecoder,atob,btoa,innerWidth:1320,innerHeight:810,localStorage:{getItem:k=>map[k],setItem:(k,v)=>map[k]=v},matchMedia:()=>({matches:false,addEventListener(){}}),setInterval:()=>{},setTimeout,clearTimeout,Blob,URL, getSelection:()=>'', navigator:{}, FormData:class{constructor(form){this.form=form} *[Symbol.iterator](){for(let x of this.form.querySelectorAll('[name]')){if(['checkbox','radio'].includes(x.type)&&!x.checked&&!x.hasAttribute('checked'))continue;yield [x.name,x.tagName==='SELECT'?x.querySelector('option[selected]')?.value||x.querySelector('option')?.value||'':x.value]}}}}
const env=vm.createContext(fake)
const js=src.split('<script>')[1].split('</script>')[0]
vm.runInContext(js,env,{filename:'src.js'})
const run=s=>vm.runInContext(s,env)
// U1 workspace fixtures include a query and need the Full bundle. U2 exercises fresh boot separately.
if(process.argv[2]!=='onboarding.js')run("guideAction('skip')")
run("function fullFixture(){const v=seed();v.bundle='Full';v.installed.db=true;v.versions.db=v.versions.app;v.guideSeen=true;return v}")
const code=fs.readFileSync('tests/'+(process.argv[2]||'scenes.js'),'utf8')
await vm.runInContext(code,env,{filename:'test.js'})
process.exit(0)
