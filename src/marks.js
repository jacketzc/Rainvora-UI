// Fit the filled shapes to a 16px grid. The open cuts stay clear at tab size.
const silhouettes={
 atlas:'<path d="m8 1 7 13h-3.6L8 7l-3.4 7H1Z"/><path d="m8 9.4 2.5 4.6h-5Z" opacity=".55"/>',
 docs:'<path d="M1 2.5c2-.8 4.5-.4 6.5.9v11C5 13 3 12.7 1 13.2Z"/><path d="M15 2.5c-2-.8-4.5-.4-6.5.9v11c2.5-1.4 4.5-1.7 6.5-1.2Z" opacity=".7"/>',
 status:'<circle cx="8" cy="8" r="7"/><path class="cut" d="M2.8 8.5h2.8L7 5l2.2 6 1.2-2.5h2.8"/>',
 compass:'<circle cx="8" cy="8" r="7"/><path d="m11.7 4.3-2.3 5.1-5.1 2.3 2.3-5.1Z" fill="var(--card)"/>',
 notes:'<rect x="3" y="1" width="11" height="14" rx="1.5"/><path class="cut" d="M6 2.5v11M8.5 5h3"/>',
 code:'<path d="M2 1h8l4 4v10H2Z"/><path class="cut" d="M6.3 6.5 4 9l2.3 2.5m3.4-5L12 9l-2.3 2.5"/>',
 markdown:'<rect x="1" y="2" width="14" height="12" rx="2"/><path class="cut" d="M4 10.5v-5L8 9l4-3.5v5"/>',
 config:'<path d="m8 1 6.5 3.5v7L8 15l-6.5-3.5v-7Z"/><circle cx="8" cy="8" r="2.7" fill="var(--card)"/>',
 term:'<rect x="1" y="2" width="14" height="12" rx="2.5"/><path class="cut" d="m4 5.5 2.8 2.6L4 10.6M8.6 10.5h3.2"/>',
 local:'<path d="M3 3h10a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2" opacity=".18"/><path class="hair" d="m3.7 5.5 2.9 2.6-2.9 2.6m5-.2h3.6"/><rect class="hair" x="1.5" y="2.5" width="13" height="11" rx="2"/>',
 sftp:'<path d="M1 4a2 2 0 0 1 2-2h3l2 2h5a2 2 0 0 1 2 2v6H1z" opacity=".58"/><path d="M1 5h14v7a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2Z"/><path class="cut" d="M4.5 8H11L9.4 6.5m2.1 4.5H5l1.6 1.5"/>',
 ports:'<circle cx="4" cy="4" r="3"/><circle cx="12" cy="12" r="3"/><path class="hair" d="M4 7v3a2 2 0 0 0 2 2h3m3-3V6a2 2 0 0 0-2-2H7"/>',
 web:'<circle cx="8" cy="8" r="7"/><path class="cut" d="M3 8h10M8 2.3C4.6 5 4.6 11 8 13.7 11.4 11 11.4 5 8 2.3Z"/>',
 private:'<path d="M2 7 4.4 2l3.6.9 3.6-.9L14 7H2Z"/><path class="hair" d="M1 7.6h14M6.5 11h3"/><circle cx="4.2" cy="11.6" r="2.7"/><circle cx="11.8" cy="11.6" r="2.7"/>',
 doc:'<path d="M2.5 2.5A1.5 1.5 0 0 1 4 1h5v4a1 1 0 0 0 1 1h3.5v7.5A1.5 1.5 0 0 1 12 15H4a1.5 1.5 0 0 1-1.5-1.5Z"/><path d="M10 1v4h3.7z" opacity=".65"/><path class="cut" d="M5.4 8.7h5.1m-5.1 2.5h3.2"/>',
 sql:'<ellipse cx="8" cy="3.6" rx="6" ry="2.6"/><path d="M2 5.6C4 8 12 8 14 5.6V8C14 11.7 2 11.7 2 8Z" opacity=".78"/><path d="M2 10c2 2.4 10 2.4 12 0v2.1c0 3.8-12 3.8-12 0Z"/>',
 table:'<rect x="1" y="1.5" width="14" height="13" rx="2"/><path class="cut" d="M2.8 5.5h10.4M2.8 9.6h10.4m-6.7-4v7.1"/>',
 design:'<path d="M1 3a2 2 0 0 1 2-2h3v14H3a2 2 0 0 1-2-2Zm6.5-2H13a2 2 0 0 1 2 2v4H7.5Z"/><path d="M7.5 8.5H15V13a2 2 0 0 1-2 2H7.5Z" opacity=".58"/>',
 'folder-code':'<path d="M1 3.6A1.6 1.6 0 0 1 2.6 2H6l2 2h5.4A1.6 1.6 0 0 1 15 5.6V12H1Z" opacity=".55"/><path d="M1 5h14v7a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2Z"/><path class="cut" d="m6.4 7.6-2 1.9 2 1.9m3.2-3.8 2 1.9-2 1.9"/>',
 boxes:'<path d="m8 .8 6.6 3.5L8 8 1.4 4.3Z"/><path d="m1 5.3 6.5 3.6v6.4L1 11.6Z" opacity=".78"/><path d="M15 5.3 8.5 8.9v6.4l6.5-3.7Z" opacity=".5"/>',
 server:'<rect x="1" y="1.5" width="14" height="5.7" rx="1.7"/><rect x="1" y="8.8" width="14" height="5.7" rx="1.7" opacity=".74"/><path class="cut" d="M4 4.4h.3M4 11.6h.3m5.1-7.2h2.5m-2.5 7.2h2.5"/>',
 cloud:'<path d="M4 13a3.8 3.8 0 0 1-.5-7.6A4.9 4.9 0 0 1 13 7a3.1 3.1 0 0 1-1 6H4Z"/><path d="M9.4 3.2A4.9 4.9 0 0 0 3.5 5.4 3.8 3.8 0 0 0 4 13h.6Z" fill="white" opacity=".2"/>',
 layers:'<path d="m.5 10.6 7.5 4 7.5-4-2.2-1.2L8 12.2 2.7 9.4Z" opacity=".48"/><path d="m.5 7.6 7.5 4 7.5-4-2.2-1.2L8 9.2 2.7 6.4Z" opacity=".76"/><path d="m.5 4.7 7.5 4 7.5-4L8 .8Z"/>',
 'flask-conical':'<path d="M5 1h6v1.4h-1v3L14.7 13a1.3 1.3 0 0 1-1.2 2h-11a1.3 1.3 0 0 1-1.2-2L6 5.4v-3H5Z"/><path class="cut" d="M5.4 9.2c2.4-1.5 3.2 1.3 5.2 0"/>',
 'briefcase-business':'<rect x="1" y="4" width="14" height="10" rx="2"/><path class="hair" d="M5 4V3a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v1"/><path class="cut" d="M2.5 8h11M8 7v2.2"/>'
}
const markAlias={terminal:'term',database:'sql',globe:'web'}
function mark(kind,n,tone){
 const k=markAlias[kind]||kind
 return '<svg class="sign" aria-hidden="true" data-mark="'+k+'" width="'+n+'" height="'+n+'" viewBox="0 0 16 16" style="--tone:'+tone+'">'+silhouettes[k]+'</svg>'
}
function wsMark(x,n=20){return '<span class="ws-sign">'+mark(x.ico,n,x.color)+'</span>'}
function fileMark(file,n=16){
 const ext=String(file).split('.').pop().toLowerCase()
 const kind=ext==='md'?'markdown':['json','yaml','yml','toml'].includes(ext)?'config':ext==='sql'?'sql':['go','py','js','html'].includes(ext)?'code':'doc'
 const color={markdown:'--tool-web',config:'--tool-edit',code:'--teal',sql:'--tool-db',doc:'--icon'}[kind]
 return mark(kind,n,'var('+color+')')
}
function tabIcon(t,n=16){
 if(!t.private&&t.kind==='web'){
  const i=webPages.findIndex(p=>p[0]===t.page)
  if(i>=0)return mark(['compass','docs','status','atlas','notes'][i],n,'var('+['--tool-web','--tool-web','--tool-ssh','--tool-db','--tool-edit'][i]+')')
 }
 if(t.kind==='doc'&&t.file)return fileMark(t.file,n)
 return mark(t.private?'private':t.kind,n,t.private?'var(--violet)':t.kind==='sftp'?'var(--transfer)':tabColors[t.tool])
}
function moduleMark(k,n=16){return tabIcon({tool:k,kind:({ssh:'term',edit:'doc',web:'web',db:'sql'})[k]},n)}
// Shell actions are drawn on the same grid, with a lighter, unfilled silhouette.
const fineLines={
 'layout-grid':'<rect x="2" y="2" width="4.6" height="4.6" rx="1"/><rect x="9.4" y="2" width="4.6" height="4.6" rx="1"/><rect x="2" y="9.4" width="4.6" height="4.6" rx="1"/><rect x="9.4" y="9.4" width="4.6" height="4.6" rx="1"/>',
 'list':'<path d="M5.7 3.6h8M5.7 8h8M5.7 12.4h8M2.5 3.6h.2M2.5 8h.2M2.5 12.4h.2"/>',
 'house':'<path d="m2 7 6-5.3L14 7v6a1 1 0 0 1-1 1h-3v-4H6v4H3a1 1 0 0 1-1-1Z"/>',
 'inbox':'<path d="m1.5 9 2-5.5q.2-.8 1-.8h7q.8 0 1 .8l2 5.5v3q0 1.5-1.5 1.5H3q-1.5 0-1.5-1.5ZM2 9h3.7l1 1.6h2.6l1-1.6H14"/>',
 'folder':'<path d="M1.5 4a1.5 1.5 0 0 1 1.5-1.5h3L8 4.6h5a1.5 1.5 0 0 1 1.5 1.5V12a1.5 1.5 0 0 1-1.5 1.5H3A1.5 1.5 0 0 1 1.5 12Z" fill="currentColor" fill-opacity=".14"/>',
 'panel-left':'<rect x="1.5" y="2.5" width="13" height="11" rx="1.6"/><path d="M6 3v10"/>',
 'plus':'<path d="M2.8 8h10.4M8 2.8v10.4"/>',
 'x':'<path d="m3.5 3.5 9 9m0-9-9 9"/>',
 'search':'<circle cx="6.8" cy="6.8" r="4.75"/><path d="m10.5 10.5 3.4 3.4"/>',
 'chevron-down':'<path d="m4 6 4 4 4-4"/>',
 'chevron-right':'<path d="m6 4 4 4-4 4"/>',
 'ellipsis':'<g fill="currentColor" stroke="none"><circle cx="3" cy="8" r="1.1"/><circle cx="8" cy="8" r="1.1"/><circle cx="13" cy="8" r="1.1"/></g>',
 'arrow-down-up':'<path d="M4.8 2v11.5m-3-3 3 3 3-3M11.2 14V2.5m-3 3 3-3 3 3"/>',
 'server':'<rect x="1.6" y="2" width="12.8" height="12" rx="2"/><path d="M2 8h12M4.2 5H5m-.8 6H5"/>',
 'square-terminal':'<rect x="1.5" y="2.5" width="13" height="11" rx="2"/><path d="M4.2 5.8 6.6 8l-2.4 2.2m4.4 0h3"/>'
}
