(()=>{
'use strict';
const $=id=>document.getElementById(id);
const uuid=s=>typeof s==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s);
const allowed=()=>['admin','worker'].includes(window.proRole)&&uuid(window.proId);
const identity=()=>allowed()?window.proRole+':'+window.proId:'';
const add=(p,t,v,c)=>{const e=document.createElement(t);if(v!==undefined)e.textContent=v;if(c)e.className=c;p.append(e);return e};
const button=(p,v,c)=>{const b=add(p,'button',v,c);b.type='button';return b};
async function call(action,body={}){
 const r=await lilucSupabase.functions.invoke('liluc-push49',{body:{action,...body}});
 if(r.error){let msg='No se pudo conectar con el chat. Inténtalo de nuevo.';try{const x=await r.error.context?.json();if(typeof x?.error==='string')msg=x.error}catch{}throw Error(msg)}
 if(r.data?.error)throw Error(r.data.error);return r.data;
}
const css=add(document.head,'style');
css.textContent=`
#chat49Dialog{color:#eaf3ff;background:#172432;border:1px solid #587b96;border-radius:20px;padding:0;width:min(94vw,630px);max-width:94vw;max-height:88dvh;overflow:hidden;box-shadow:0 12px 50px #0009}
#chat49Dialog::backdrop{background:#071019c9}
#chat49Dialog .chat49-layout{display:flex;flex-direction:column;max-height:88dvh;min-height:min(65dvh,460px)}
#chat49Dialog .chat49-head{display:flex;justify-content:space-between;align-items:center;padding:15px 16px 10px;gap:12px;border-bottom:1px solid #354b5d}
#chat49Dialog h2{margin:0;font-size:20px}#chat49Dialog small{color:#b4cadb}
#chat49Dialog button,#chat49Banner button{min-height:44px;background:#28445d;border:1px solid #527a99;color:#eaf4ff;border-radius:10px;padding:8px 13px;font-weight:700}
#chat49Dialog button:disabled{opacity:.55}
#chat49Dialog select,#chat49Dialog textarea{background:#101b26;color:#f0f7ff;border:1px solid #4f718e;border-radius:10px;padding:11px;width:100%;font-size:16px;box-sizing:border-box}
#chat49Dialog .chat49-select{padding:10px 16px}
#chat49Dialog [hidden]{display:none!important}
#chat49Dialog .chat49-history{padding:8px 16px;overflow:auto;min-height:100px;flex:1;display:flex;flex-direction:column;gap:10px;overscroll-behavior:contain}
#chat49Dialog .chat49-bubble{max-width:85%;align-self:flex-start;border-radius:13px 13px 13px 3px;background:#263a4d;color:#eef6ff;padding:10px 13px;overflow-wrap:anywhere;white-space:pre-wrap}
#chat49Dialog .chat49-bubble.mine{align-self:flex-end;background:#18587e;border-radius:13px 13px 3px 13px}
#chat49Dialog .chat49-bubble.urgent{border:1px solid #ed9290}
#chat49Dialog .chat49-bubble p{margin:4px 0;white-space:pre-wrap}
#chat49Dialog .chat49-bubble small{display:block;font-size:11px;line-height:1.35;color:#c0d8e9;white-space:normal}
#chat49Dialog .chat49-bubble strong{color:#ffd0c9;font-size:12px}
#chat49Dialog .chat49-compose{padding:10px 16px 16px;border-top:1px solid #354b5d;display:grid;gap:8px}
#chat49Dialog textarea{resize:vertical;min-height:65px;max-height:120px}
#chat49Dialog .chat49-compose-row{display:flex;align-items:center;justify-content:space-between;gap:8px}
#chat49Dialog .chat49-compose-row label{display:flex;align-items:center;gap:6px;margin:0;color:#ffdbd3;font-size:13px}
#chat49Dialog .chat49-compose-row input{width:auto;margin:0;accent-color:#e87974}
#chat49Dialog .chat49-send{background:#1768a6;border-color:#76bce8;min-width:100px}
#chat49Dialog .chat49-status{padding:0 16px 6px;font-size:12px;color:#b5c8d8;min-height:16px}
#chat49Dialog .chat49-status[data-error="1"]{color:#ffd0a3}
#chat49Dialog .chat49-older{align-self:center;flex:none;font-size:12px}
#chat49Banner{margin:9px auto;width:calc(100% - 24px);max-width:850px;padding:10px 13px;border-radius:12px;border:1px solid #6298bd;background:#173d59;color:#e9f5ff;display:flex;align-items:center;justify-content:space-between;gap:10px;box-sizing:border-box}
#chat49Banner[hidden]{display:none!important}
#chat646Alert{position:fixed;z-index:260;top:calc(16px + env(safe-area-inset-top,0px));right:16px;width:min(390px,calc(100vw - 32px));box-sizing:border-box;padding:14px;background:linear-gradient(145deg,#172e4b,#0d213c 72%);color:#f2f7ff;border:1px solid #52769d;border-radius:20px;box-shadow:0 12px 36px #0009,inset 0 1px 0 #ffffff0f;font:inherit;text-align:left;overflow:hidden}
#chat646Alert[hidden]{display:none!important}
#chat646Alert .chat646-head{display:grid;grid-template-columns:58px minmax(0,1fr);align-items:center;gap:12px;min-width:0}
#chat646Alert .chat646-logo{width:58px;height:58px;object-fit:contain;display:block;border:0;border-radius:13px;background:#0d1624}
#chat646Alert .chat646-labels{min-width:0;border-left:1px solid #466185;padding-left:12px}
#chat646Alert .chat646-brand-row{display:flex;align-items:baseline;justify-content:space-between;gap:8px;margin-bottom:6px}
#chat646Alert .chat646-brand{font-size:17px;font-weight:800;line-height:1.2;color:#fff}
#chat646Alert .chat646-meta{color:#b2c7df;font-size:11px;line-height:1.3;white-space:nowrap;flex:none}
#chat646Alert .chat646-title{display:inline-block;max-width:100%;padding:5px 9px;border-radius:10px;background:#155fb6;color:#fff;font-size:12px;font-weight:750;line-height:1.3;overflow-wrap:anywhere}
#chat646Alert .chat646-name{font-weight:750;font-size:13px;line-height:1.35;margin:8px 0 3px;color:#e5efff;overflow-wrap:anywhere}
#chat646Alert .chat646-body{font-size:13px;line-height:1.4;margin:0;color:#d0def0;white-space:pre-wrap;overflow-wrap:anywhere;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:3;overflow:hidden}
#chat646Alert .chat646-actions{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:12px}
#chat646Alert .chat646-actions button{width:100%;margin:0;min-height:44px;padding:8px;border:1px solid #577397;border-radius:12px;font:700 13px/1.2 system-ui,sans-serif;cursor:pointer}
#chat646Alert .chat646-close{color:#eff5ff;background:#344966}
#chat646Alert .chat646-action{color:#fff;background:#0768d8;border-color:#398cf1}
#chat646Alert .chat646-actions button:focus-visible{outline:2px solid #cbe4ff;outline-offset:2px}
#chat646Alert[data-urgent=true]{border-color:#f1a4a0}
#chat646Alert[data-urgent=true] .chat646-title{background:#a84143;color:#fff}
@media(max-width:500px){#chat646Alert{top:calc(10px + env(safe-area-inset-top,0px));right:10px;width:calc(100vw - 20px);padding:12px}}
@media(max-width:350px){#chat646Alert .chat646-head{grid-template-columns:44px minmax(0,1fr);gap:8px}#chat646Alert .chat646-logo{width:44px;height:44px;border-radius:10px}#chat646Alert .chat646-labels{padding-left:8px}}
#home .geo-person-actions{flex-wrap:wrap}
#home .geo-person-actions .chat49-map-button{background:#1b5878;border-color:#71aed4;color:#e5f6ff;font-weight:750}
`;
const banner=document.createElement('aside');banner.id='chat49Banner';banner.hidden=true;
const bannerText=add(banner,'strong','💬 Nuevo mensaje');const bannerOpen=button(banner,'Abrir chat');
document.querySelector('header').after(banner);
const alertCard=add(document.body,'aside');alertCard.id='chat646Alert';alertCard.hidden=true;alertCard.setAttribute('aria-label','Aviso de comunicación interna');
const alertHead=add(alertCard,'div',undefined,'chat646-head');
const alertLogo=add(alertHead,'img',undefined,'chat646-logo');alertLogo.src='./icon-192.png?v=logo-oficial2';alertLogo.alt='';
const alertLabels=add(alertHead,'div',undefined,'chat646-labels');
const alertBrandRow=add(alertLabels,'div',undefined,'chat646-brand-row');
add(alertBrandRow,'strong','LiLuc','chat646-brand');
const alertMeta=add(alertBrandRow,'small','Ahora','chat646-meta');
const alertTitle=add(alertLabels,'strong','Nuevo mensaje del operario','chat646-title');
const alertName=add(alertLabels,'div','Operario','chat646-name');
const alertBody=add(alertLabels,'p','Tienes una respuesta en comunicación interna.','chat646-body');alertBody.setAttribute('role','status');
const alertActions=add(alertCard,'div',undefined,'chat646-actions');
const alertClose=button(alertActions,'Ahora no','chat646-close');alertClose.setAttribute('aria-label','Cerrar aviso sin marcar como leído');
const alertOpen=button(alertActions,'Ver chat','chat646-action');
const d=add(document.body,'dialog');d.id='chat49Dialog';d.setAttribute('aria-labelledby','chat49Title');
const layout=add(d,'div',undefined,'chat49-layout'),head=add(layout,'div',undefined,'chat49-head');
const titles=add(head,'div');const title=add(titles,'h2','Chat privado');title.id='chat49Title';const subtitle=add(titles,'small','Administración y operario');
const close=button(head,'Cerrar');close.onclick=()=>d.close();
const selectWrap=add(layout,'div',undefined,'chat49-select'),sel=add(selectWrap,'select');sel.setAttribute('aria-label','Conversación');
const status=add(layout,'div','', 'chat49-status');status.setAttribute('role','status');
const history=add(layout,'div',undefined,'chat49-history');history.setAttribute('role','log');history.setAttribute('aria-label','Historial de mensajes');
const compose=add(layout,'form',undefined,'chat49-compose');
const input=add(compose,'textarea');input.placeholder='Escribe un mensaje…';input.maxLength=2000;input.required=true;input.setAttribute('aria-label','Mensaje');
const row=add(compose,'div',undefined,'chat49-compose-row'),priority=add(row,'label'),urgent=add(priority,'input');urgent.type='checkbox';add(priority,'span','Urgente');
const send=add(row,'button','Enviar','chat49-send');send.type='submit';send.disabled=true;
let current='',generation=0,peer='',peers=[],messages=[],more=false,paging=false,pendingTarget=null,busy=false,listBusy=false,peersBusy=false,peersPromise=null,readBusy=false,draft=null;
const pendingURL=new URL(location.href);if(uuid(pendingURL.searchParams.get('chat'))){pendingTarget=pendingURL.searchParams.get('chat');pendingURL.searchParams.delete('chat');window.history.replaceState(null,'',pendingURL.href)}
// Dedicated desktop companion only; standard web/tablet/mobile behavior is unchanged.
const desktopCompanion=pendingURL.searchParams.get('desktop-companion')==='1';
const chatForeground=()=>d.open&&(!desktopCompanion||document.hasFocus());
let alertKey='',alertDismissed='',alertPeer='',alertPreview=null,alertRequest='',alertHint=null,alertHandledHint='',alertCounts=new Map(),alertEpoch=0;
function resetAlert(){
 alertEpoch++;alertKey='';alertDismissed='';alertPeer='';alertPreview=null;alertRequest='';alertHint=null;alertHandledHint='';alertCounts=new Map();alertCard.hidden=true;if(desktopCompanion)delete alertCard.dataset.desktopAlertKey;alertName.textContent='Operario';alertBody.textContent='';alertMeta.textContent='Ahora';alertTitle.textContent='Nuevo mensaje del operario';alertCard.dataset.urgent='false';
}
alertClose.onclick=()=>{alertDismissed=alertKey;alertCard.hidden=true;};
alertOpen.onclick=()=>{const p=alertPeer;if(p&&current&&allowed()&&!busy){alertDismissed=alertKey;alertCard.hidden=true;open(p)}};
function paintAlert(count,selected){
 const m=alertPreview;alertCard.dataset.urgent=String(m?.urgent===true);
 alertTitle.textContent=m?.urgent?'Mensaje urgente del operario':'Nuevo mensaje del operario';
 let moment='Ahora';if(m&&Number.isFinite(Date.parse(m.created_at))&&Date.now()-Date.parse(m.created_at)>60000)moment=new Date(m.created_at).toLocaleTimeString('es-ES',{timeZone:'Europe/Madrid',hour:'2-digit',minute:'2-digit'});
 alertMeta.textContent=moment;
 alertName.textContent=(selected?.name||'Operario')+(count>1?' · '+count+' sin leer':'');
 alertBody.textContent=m?.body||'Tienes una respuesta en comunicación interna.';
 if(desktopCompanion)alertCard.dataset.desktopAlertKey=alertKey;
 alertCard.hidden=!current||window.proRole!=='admin'||!count||chatForeground()||alertDismissed===alertKey;
}
function updateAdminAlert(count){
 if(!current||window.proRole!=='admin'||!count){if(alertKey||alertPeer)resetAlert();else alertCard.hidden=true;return}
 const unread=peers.filter(p=>p.unread>0);
 const hint=unread.find(p=>p.id===alertHint?.peerId);
 const selected=(hint&&alertHint.messageId!==alertHandledHint?hint:null)||unread.find(p=>p.unread>(alertCounts.get(p.id)||0))||unread.find(p=>p.id===alertPeer)||unread[0];
 if(!selected){alertCard.hidden=true;return}
 const signature=unread.map(p=>p.id+':'+p.unread).sort().join('|')+(hint?'|'+alertHint.messageId:'');
 if(alertKey!==signature){
  alertKey=signature;alertPeer=selected.id;alertPreview=null;alertRequest='';
  alertCounts=new Map(unread.map(p=>[p.id,p.unread]));if(hint)alertHandledHint=alertHint.messageId;
 }
 const chosen=unread.find(p=>p.id===alertPeer)||selected;
 paintAlert(count,chosen);
 if(chatForeground()||document.hidden||alertDismissed===alertKey||alertRequest===alertKey)return;
 const key=alertKey,target=alertPeer,token=generation,epoch=alertEpoch;
 alertRequest=key;
 call('chat_list',{peerId:target}).then(r=>{
  if(token!==generation||epoch!==alertEpoch||identity()!==current||key!==alertKey||target!==alertPeer||window.proRole!=='admin')return;
  const candidates=(r.messages||[]).filter(m=>m.sender_id===target&&m.recipient_id===window.proId&&!m.read_at&&typeof m.body==='string');
  alertPreview=candidates.find(m=>m.id===alertHint?.messageId)||candidates[0]||null;
  const unreadCount=peers.reduce((sum,p)=>sum+(p.unread||0),0);
  paintAlert(unreadCount,peers.find(p=>p.id===target));
 }).catch(()=>{if(token===generation&&epoch===alertEpoch&&key===alertKey)alertRequest='';});
}
const stateLabels={pending:'Aviso pendiente',sending:'Enviando aviso',sent:'Aviso aceptado',no_device:'Sin dispositivo push activo',failed:'Aviso no enviado',cancelled:'Aviso cancelado',expired:'Aviso caducado'};
function note(t='',error=false){status.textContent=t;status.dataset.error=error?'1':'0'}
function valid(token,selected=peer){return token===generation&&identity()===current&&!!current&&peer===selected}
function paintRole(){
 const worker=window.proRole==='worker';
 title.textContent=worker?'Chat soporte':'Chat privado';
 subtitle.hidden=worker;selectWrap.hidden=worker;
}
function unreadUI(){
 paintRole();
 const count=peers.reduce((sum,p)=>sum+(p.unread||0),0);
 banner.hidden=!current||!count||d.open||window.proRole==='admin';
 updateAdminAlert(count);
 const unreadPeer=peers.find(p=>p.unread);bannerText.textContent=window.proRole==='admin'&&unreadPeer?(count===1?'Nuevo mensaje de '+(unreadPeer.name||'operario'):count+' mensajes sin leer · '+(unreadPeer.name||'operario')):count===1?'💬 Tienes un mensaje nuevo':'💬 '+count+' mensajes sin leer';
 for(const b of [...document.querySelectorAll('#navMore37 button,#more button')]){
   if(b.textContent.startsWith('Chat con Administración')||b.textContent.startsWith('Chat soporte')||b.textContent.startsWith('Comunicación interna'))b.textContent=(window.proRole==='worker'?'Chat soporte':'Comunicación interna')+(count?' ('+count+')':'');
 }
}
function controls(){const ready=!!peer&&peers.some(p=>p.id===peer)&&!!current&&!busy;input.disabled=!ready;urgent.disabled=!ready;send.disabled=!ready;sel.disabled=busy;}
function options(){
 sel.replaceChildren();if(!peers.length){sel.append(new Option('Sin conversaciones disponibles',''));controls();return}
 sel.append(new Option('Seleccionar conversación',''));
 for(const p of peers)sel.append(new Option((window.proRole==='worker'?'Soporte':(p.name||'Usuario'))+(p.unread?' ('+p.unread+' sin leer)':''),p.id));
 sel.value=peer;controls();
}
async function loadPeers(){
 if(!current||document.hidden)return;
 if(peersBusy)return peersPromise;
 const token=generation;peersBusy=true;
 peersPromise=(async()=>{try{
  const r=await call('chat_peers');if(token!==generation||identity()!==current)return;
  peers=(r.peers||[]).filter(p=>uuid(p.id));unreadUI();
  if(d.open){if(peer&&!peers.some(p=>p.id===peer)){selectPeer('');note('Conversación no disponible.',true)}else options();}
 }catch(e){if(token===generation){if(d.open)note(e.message,true);if(desktopCompanion){alertCard.hidden=true;delete alertCard.dataset.desktopAlertKey;}}}
 finally{if(token===generation){peersBusy=false;peersPromise=null}}})();
 return peersPromise;
}
function selectPeer(id){
 peer=id;messages=[];listKey='';more=false;paging=false;draft=null;input.value='';urgent.checked=false;history.replaceChildren();controls();options();
 if(peer)loadMessages();else note(window.proRole==='worker'?'Soporte no disponible en este momento.':'Selecciona una conversación.');
}
sel.onchange=()=>selectPeer(sel.value);
function render(scrollEnd=false){
 const oldHeight=history.scrollHeight,oldTop=history.scrollTop,nearEnd=oldHeight-oldTop-history.clientHeight<70;
 history.replaceChildren();
 if(more){const older=button(history,'Cargar mensajes anteriores','chat49-older');older.disabled=paging;older.onclick=()=>olderMessages()}
 if(!messages.length)add(history,'small','Aún no hay mensajes. Inicia la conversación.');
 for(const m of messages){
   const mine=m.sender_id===window.proId,b=add(history,'article',undefined,'chat49-bubble'+(mine?' mine':'')+(m.urgent?' urgent':''));
   if(!mine&&!m.read_at)b.dataset.unread=m.id;
   if(m.urgent)add(b,'strong','🚨 URGENTE');
   add(b,'p',m.body);
   let foot=new Date(m.created_at).toLocaleString('es-ES',{timeZone:'Europe/Madrid',day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'});
   if(mine){foot+=' · '+(m.read_at?'✓ Leído':'Enviado');
     if(!m.read_at&&m.push){foot+=' · '+(stateLabels[m.push.state]||'Estado de aviso desconocido');if(m.push.state==='sent')foot+=' ('+m.push.sent_count+' dispositivo'+(m.push.sent_count===1?'':'s')+')';}
   }
   add(b,'small',foot);
 }
 if(scrollEnd||nearEnd)history.scrollTop=history.scrollHeight;else history.scrollTop=oldTop;
 requestAnimationFrame(markVisible);
}
let listKey='';
function sameRows(a){return JSON.stringify(a)}
async function loadMessages(){
 if(listBusy||!current||!peer||!d.open||document.hidden)return;
 const token=generation,selected=peer;listBusy=true;
 try{
  const r=await call('chat_list',{peerId:selected});
  if(!valid(token,selected)||!d.open)return;
  const incoming=(r.messages||[]).slice().reverse();
  const older=messages.filter(m=>!incoming.some(n=>n.id===m.id)&&incoming.length&&Date.parse(m.created_at)<Date.parse(incoming[0].created_at));
  const next=older.concat(incoming);
  if(!older.length)more=r.hasMore===true;
  const k=sameRows(next);if(k!==listKey){listKey=k;messages=next;render(!history.childElementCount)}
  if(!busy)note('Conectado');
 }catch(e){if(valid(token,selected))note(e.message,true)}
 finally{if(token===generation){listBusy=false;if(d.open&&selected!==peer&&peer)loadMessages()}}
}
async function olderMessages(){
 if(paging||!messages.length||!peer)return;
 const token=generation,selected=peer;paging=true;
 const anchor=history.scrollHeight-history.scrollTop;
 try{const r=await call('chat_list',{peerId:selected,before:messages[0].created_at});if(!valid(token,selected))return;
  const oldest=(r.messages||[]).slice().reverse().filter(m=>!messages.some(n=>n.id===m.id));
  messages=oldest.concat(messages);more=r.hasMore===true;listKey=sameRows(messages);render();history.scrollTop=Math.max(0,history.scrollHeight-anchor);
 }catch(e){if(valid(token,selected))note(e.message,true)}
 finally{if(token===generation)paging=false}
}
async function markVisible(){
 if(readBusy||!peer||!chatForeground()||document.hidden||!current)return;
 const rect=history.getBoundingClientRect();
 const ids=[...history.querySelectorAll('[data-unread]')].filter(n=>{const r=n.getBoundingClientRect();return Math.min(r.bottom,rect.bottom)-Math.max(r.top,rect.top)>Math.min(30,r.height/2)}).map(n=>n.dataset.unread).filter(uuid).slice(0,100);
 if(!ids.length)return;
 const token=generation,selected=peer;readBusy=true;
 try{await call('chat_read',{peerId:selected,messageIds:ids});if(valid(token,selected)){for(const n of history.querySelectorAll('[data-unread]'))if(ids.includes(n.dataset.unread))delete n.dataset.unread;for(const m of messages)if(ids.includes(m.id))m.read_at=m.read_at||new Date().toISOString();loadPeers();}}
 catch(e){if(valid(token,selected))note('Lectura pendiente de confirmar.',true)}
 finally{if(token===generation)readBusy=false}
}
history.addEventListener('scroll',markVisible,{passive:true});
compose.onsubmit=async e=>{
 e.preventDefault();const body=input.value.trim();if(!body||!peer||busy||!current)return;
 const token=generation,selected=peer,priority=urgent.checked;
 if(!draft||draft.body!==body||draft.peer!==selected||draft.urgent!==priority)draft={id:crypto.randomUUID(),body,peer:selected,urgent:priority};
 busy=true;controls();note('Enviando…');
 try{
  const r=await call('chat_send',{peerId:selected,messageId:draft.id,body,urgent:priority});
  if(!valid(token,selected))return;if(!r.ok)throw Error('No se confirmó el envío.');
  draft=null;input.value='';urgent.checked=false;note('Mensaje guardado. Aviso en cola.');loadMessages();
 }catch(e){if(valid(token,selected))note(e.message,true)}
 finally{if(token===generation){busy=false;controls()}}
};
async function open(target){
 if(!current||!allowed())return;
 if(busy)return;
 $('navMore37').hidden=true;
 paintRole();if(!d.open)d.showModal();
 note('Cargando conversaciones…');const token=generation;
 await loadPeers();if(!valid(token,peer)||!d.open)return;
 const preferred=uuid(target)&&peers.some(p=>p.id===target)?target:peers.some(p=>p.id===peer)?peer:peers.find(p=>p.unread)?.id|| ((peers.length===1||window.proRole==='worker'&&peers.length>0)?peers[0].id:'');
 if(uuid(target)&&preferred!==target){note('Conversación no disponible.',true);return}
 if(peer!==preferred||!messages.length)selectPeer(preferred);else{options();loadMessages();markVisible()}
 unreadUI();
}
window.lilucChatOpen49=open;
bannerOpen.onclick=()=>open(peers.find(p=>p.unread)?.id);
d.addEventListener('close',()=>{unreadUI()});
function sync(){
 const id=identity();
 if(id!==current){
  generation++;resetAlert();current=id;peer='';peers=[];messages=[];more=false;draft=null;busy=false;listBusy=false;peersBusy=false;peersPromise=null;readBusy=false;paging=false;listKey='';input.value='';urgent.checked=false;history.replaceChildren();sel.replaceChildren();if(d.open)d.close();unreadUI();controls();
  if(id)setTimeout(()=>{if(identity()===id){loadPeers();if(pendingTarget){const t=pendingTarget;pendingTarget=null;open(t)}}},100)
 }
}
if('serviceWorker'in navigator)navigator.serviceWorker.addEventListener('message',e=>{if(e.data?.type==='liluc-chat-refresh64'&&current){if(window.proRole==='admin'&&uuid(e.data.peerId)&&uuid(e.data.messageId))alertHint={peerId:e.data.peerId,messageId:e.data.messageId};loadPeers();if(d.open)loadMessages();}if(e.data?.type==='liluc-chat-open49'&&uuid(e.data.peerId)){if(current)open(e.data.peerId);else pendingTarget=e.data.peerId}});
const prev=window.proRefresh;window.proRefresh=()=>{prev();sync()};
window.addEventListener('focus',()=>{sync();if(current){if(desktopCompanion)unreadUI();loadPeers();if(d.open){loadMessages();markVisible()}}});
if(desktopCompanion)window.addEventListener('blur',()=>{if(current&&window.proRole==='admin')unreadUI()});
document.addEventListener('visibilitychange',()=>{if(!document.hidden){sync();loadPeers();loadMessages();markVisible()}});
setInterval(()=>{if(!document.hidden){sync();if(d.open){loadMessages();markVisible()}}},4000);
setInterval(()=>{if(!document.hidden&&current)loadPeers()},5000);
sync();
})();
