const {test}=require('node:test');
const assert=require('node:assert/strict');const fs=require('node:fs');const vm=require('node:vm');const path=require('node:path');
const admin='00000000-0000-4000-8000-000000000001',worker='00000000-0000-4000-8000-000000000002',m1='00000000-0000-4000-8000-000000000003',m2='00000000-0000-4000-8000-000000000004';
class El{
 constructor(tag){this.tagName=tag;this.children=[];this.dataset={};this.attributes={};this.listeners={};this.textContent='';this.hidden=false;this.open=false;this.value='';this.scrollHeight=0;this.scrollTop=0;this.clientHeight=100;}
 append(...nodes){this.children.push(...nodes)} after(n){root.append(n)} replaceChildren(){this.children=[]} setAttribute(k,v){this.attributes[k]=v} addEventListener(k,v){this.listeners[k]=v} showModal(){this.open=true} close(){this.open=false;this.listeners.close?.()} get childElementCount(){return this.children.length} querySelectorAll(s){return s==='[data-unread]'?this.children.filter(n=>!!n.dataset?.unread):[]} getBoundingClientRect(){return {top:0,bottom:100,height:100}}
}
const root=new El('root'),head=new El('head'),body=new El('body'),header=new El('header'),menu=new El('nav'),more=new El('section');menu.id='navMore37';more.id='more';root.append(head,body);body.append(header,menu,more);
const traverse=(node,p)=>p(node)?node:node.children.map(n=>traverse(n,p)).find(Boolean);
const getById=id=>traverse(root,n=>n.id===id),getClass=c=>traverse(root,n=>n.className===c);
const timers=[],winEvents={},docEvents={};
let focused=true,readCalls=0;
const doc={head,body,hidden:false,hasFocus:()=>focused,createElement:t=>new El(t),getElementById:getById,querySelector:s=>s==='header'?header:undefined,querySelectorAll:()=>[],addEventListener:(k,v)=>docEvents[k]=v};
let peers=[{id:worker,name:'Ricardo',unread:1}],msgs=[{id:m1,sender_id:worker,recipient_id:admin,body:'Ya estoy en el domicilio del cliente.',created_at:new Date().toISOString(),read_at:null,urgent:false}];
const window={proRole:'admin',proId:admin,proRefresh(){},history:{replaceState(){}},addEventListener:(k,v)=>winEvents[k]=v};
const ctx={document:doc,window,location:{href:'https://example.test/pruebas-v63/?desktop-companion=1&control=1'},navigator:{},URL,Map,Date,JSON,Number,Promise,setTimeout:fn=>timers.push(fn),setInterval:()=>{},requestAnimationFrame:f=>setImmediate(f),Option:class extends El{constructor(t,v){super('option');this.textContent=t;this.value=v}},lilucSupabase:{functions:{invoke:async(n,{body})=>{if(body.action==='chat_read')readCalls++;return ({data:body.action==='chat_peers'?{peers}:body.action==='chat_list'?{messages:msgs,hasMore:false}:{ok:true}})}}}};
const flush=()=>new Promise(r=>setImmediate(r));
test('desktop mode prevents background read and protects the notification identity',async()=>{
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../../pruebas-v63/chat-client.js'),'utf8'),ctx);
 timers.splice(0).forEach(f=>f());await flush();
 const card=getById('chat646Alert'),title=getClass('chat646-title'),message=getClass('chat646-body'),name=getClass('chat646-name');
 assert(!card.hidden);assert.equal(title.textContent,'Nuevo mensaje del operario');assert.equal(message.textContent,msgs[0].body);assert.equal(name.textContent,'Ricardo');assert(card.dataset.desktopAlertKey.includes(worker));
 // Open the chat while backgrounded: an incoming message must not be marked read.
 focused=false;
 getClass('chat646-action').onclick();await flush();await flush();
 assert(getById('chat49Dialog').open);assert.equal(readCalls,0);
 msgs.unshift({id:m2,sender_id:worker,recipient_id:admin,body:'Urgente.',created_at:new Date().toISOString(),read_at:null,urgent:true});peers[0].unread=2;winEvents.blur();await flush();winEvents.focus();await flush();await flush();
 assert(!card.hidden);assert.equal(card.dataset.urgent,'true');assert.equal(readCalls,0);
 // Once the administrator actually focuses the app, the open chat can mark visible messages read.
 focused=true;winEvents.focus();await flush();await flush();assert(card.hidden);assert(readCalls>0);
 window.proRole=null;window.proRefresh();assert(card.hidden);assert.equal(card.dataset.desktopAlertKey,undefined);
 console.log('PASS desktop bridge: background does not mark read; new urgent card while chat open; focus and logout');

});
