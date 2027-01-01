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
#chat49Banner strong{flex:1;min-width:0;overflow-wrap:anywhere}
#chat49Banner .chat49-banner-actions{display:flex;flex:none;gap:6px;align-items:center}
#chat49Banner .chat49-banner-dismiss{min-width:44px;width:44px;padding:0;font-size:23px;line-height:1;background:transparent;border-color:transparent;color:inherit}
@media(max-width:370px){#chat49Banner{padding:9px;gap:6px}#chat49Banner .chat49-banner-actions{gap:2px}#chat49Banner .chat49-banner-actions button{padding:6px 9px;font-size:13px}#chat49Banner .chat49-banner-actions .chat49-banner-dismiss{font-size:23px;padding:0}}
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
const bannerText=add(banner,'strong','💬 Nuevo mensaje');const bannerActions=add(banner,'div',undefined,'chat49-banner-actions');const bannerOpen=button(bannerActions,'Abrir chat');
const bannerDismiss=button(bannerActions,'×','chat49-banner-dismiss');bannerDismiss.setAttribute('aria-label','Ocultar aviso sin marcar el mensaje como leído');bannerDismiss.title='Ocultar aviso';
banner.setAttribute('aria-label','Aviso de chat. Desliza lateralmente para ocultarlo.');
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

// V65.13: local, account-scoped dismissal. Keep unread count and chat data unchanged.
// A new unread message (or new conversation) makes the banner visible again.
// Read reductions update the baseline without bringing back already dismissed alerts.
let workerHiddenCounts=null;
const workerNoticeStorage=()=> 'pruebas-v651:chat-banner-dismiss-v6513:'+current;
const workerCounts=()=>peers.filter(p=>Number(p.unread)>0).map(p=>[p.id,Number(p.unread)]).sort((a,b)=>a[0].localeCompare(b[0]));
function restoreWorkerNotice(){
 workerHiddenCounts=null;
 if(!current||window.proRole!=='worker')return;
 try{const x=JSON.parse(localStorage.getItem(workerNoticeStorage())||'null');if(Array.isArray(x)&&x.length&&x.every(a=>Array.isArray(a)&&uuid(a[0])&&Number.isSafeInteger(a[1])&&a[1]>0))workerHiddenCounts=new Map(x)}catch{}
}
function saveWorkerNotice(){
 if(!current||window.proRole!=='worker')return;
 try{if(workerHiddenCounts?.size)localStorage.setItem(workerNoticeStorage(),JSON.stringify([...workerHiddenCounts]));else localStorage.removeItem(workerNoticeStorage())}catch{}
}
function workerBannerHidden(count){
 if(!current||window.proRole!=='worker'||!workerHiddenCounts)return false;
 const now=workerCounts();
 if(!count||now.some(([id,n])=>n>(workerHiddenCounts.get(id)||0))){workerHiddenCounts=null;saveWorkerNotice();return false;}
 if(JSON.stringify([...workerHiddenCounts])!==JSON.stringify(now)){workerHiddenCounts=new Map(now);saveWorkerNotice();}
 return true;
}
function dismissWorkerBanner(){
 if(!current||window.proRole!=='worker'||banner.hidden)return;
 const counts=workerCounts();if(!counts.length)return;
 workerHiddenCounts=new Map(counts);saveWorkerNotice();banner.hidden=true;
}
bannerDismiss.onclick=dismissWorkerBanner;
window.lilucBindSwipe6513?.(banner,{key:()=>banner.hidden?'':JSON.stringify([current,workerCounts()]),dismiss:dismissWorkerBanner});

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
 banner.hidden=!current||!count||d.open||window.proRole==='admin'||!!workerHiddenCounts;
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
  peers=(r.peers||[]).filter(p=>uuid(p.id));if(window.proRole==='worker')workerBannerHidden(peers.reduce((sum,p)=>sum+Number(p.unread||0),0));unreadUI();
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
  generation++;resetAlert();current=id;restoreWorkerNotice();peer='';peers=[];messages=[];more=false;draft=null;busy=false;listBusy=false;peersBusy=false;peersPromise=null;readBusy=false;paging=false;listKey='';input.value='';urgent.checked=false;history.replaceChildren();sel.replaceChildren();if(d.open)d.close();unreadUI();controls();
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

;
(()=>{
'use strict';
const uuid=s=>typeof s==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s);
const identity=()=>window.proRole==='worker'&&uuid(window.proId)?window.proId:'';
const add=(p,t,v,c)=>{const e=document.createElement(t);if(v!==undefined)e.textContent=v;if(c)e.className=c;p.append(e);return e};
const btn=(p,v,c)=>{const b=add(p,'button',v,c);b.type='button';return b};
const css=add(document.head,'style');css.textContent=`
#syncPanel40 .contact50-timer{display:block;width:100%;margin-top:7px;line-height:1.35;color:#a6e5c4;font-size:12px;font-weight:650;pointer-events:none}
#syncPanel40 .contact50-timer[hidden]{display:none!important}
#syncPanel40 .contact50-timer[data-tone=warning]{color:#ffdc95}
#syncPanel40 .contact50-timer[data-tone=danger]{color:#ffb1b1}
#syncPanel40 .contact50-timer[data-tone=neutral]{color:#acbdcb}
#syncPanel40 .contact50-text{display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:3px 8px}
#syncPanel40 .contact50-countdown{font-size:14px;font-weight:800;font-variant-numeric:tabular-nums;white-space:nowrap}
#syncPanel40 .contact50-countdown[hidden]{display:none!important}
#syncPanel40 .contact50-track{display:block;height:10px;background:#344657;border:1px solid #536a7d;border-radius:20px;overflow:hidden;margin-top:5px;box-sizing:border-box}
#syncPanel40 .contact50-track[hidden]{display:none!important}
#syncPanel40 .contact50-timer[data-tone=danger] .contact50-track{border-color:#ed777e;background:#3c2935}
#syncPanel40 .contact50-fill{display:block;height:100%;background:#48c98a;border-radius:20px;width:100%;transition:width 1s linear,background-color 1s linear}
@media (prefers-reduced-motion:reduce){#syncPanel40 .contact50-fill{transition:none}}
#syncPanel40 .sync-card[data-contact50-overdue=true]{border-color:#f08087!important;box-shadow:inset 4px 0 #f08087}
#contact50Dialog{width:min(92vw,490px);max-width:92vw;box-sizing:border-box;background:#1a2938;color:#fff4f4;border:2px solid #e6a14a;border-radius:20px;padding:22px;text-align:center;box-shadow:0 12px 70px #000b}
#contact50Dialog[data-tone=danger]{border-color:#f06f78;background:#34232b}
#contact50Dialog::backdrop{background:#050a12db}
#contact50Dialog h2{color:#ffdda0;font-size:clamp(22px,6vw,32px);line-height:1.1;margin:4px 0 12px}
#contact50Dialog[data-tone=danger] h2{color:#ffc4c7}
#contact50Dialog .contact50-client{font-size:23px;font-weight:800;margin:10px 0;overflow-wrap:anywhere}
#contact50Dialog .contact50-clock{font-size:40px;font-variant-numeric:tabular-nums;font-weight:800;margin:14px 0}
#contact50Dialog p{line-height:1.45;font-size:16px;margin:10px 0}
#contact50Dialog button{width:100%;min-height:54px;font-size:17px;font-weight:750;margin:7px 0;background:#34475b;color:#f0f7ff;border:1px solid #6c8aa4;border-radius:12px}
#contact50Dialog .contact50-call{background:#1b7150;border-color:#76d6a5}
#contact50Dialog .contact50-call:disabled{opacity:.55}
`;
const dialog=add(document.body,'dialog');dialog.id='contact50Dialog';dialog.setAttribute('aria-labelledby','contact50Title');
const heading=add(dialog,'h2','⚠️ CONTACTO PENDIENTE');heading.id='contact50Title';
const client=add(dialog,'div','Cliente','contact50-client');
const clock=add(dialog,'div','00:00','contact50-clock');
const explanation=add(dialog,'p','Contacta al cliente y confirma su cita.');
const callBtn=btn(dialog,'📞 Llamar al cliente','contact50-call'),viewBtn=btn(dialog,'Ver servicio'),ackBtn=btn(dialog,'Entendido');
let owner='',generation=0,records=new Map(),busy=false,lastSync=0,timeAnchor=0,monoAnchor=0,current=null,seen=new Map(),audio=null,alertNodes=[],soundTimer=null,pendingTarget=null;
const url=new URL(location.href);if(uuid(url.searchParams.get('contact'))){pendingTarget=url.searchParams.get('contact');url.searchParams.delete('contact');window.history.replaceState(null,'',url.href)}
const mono=()=>performance.now();
const now=()=>timeAnchor?timeAnchor+mono()-monoAnchor:Date.now();
const valid=r=>uuid(r.id)&&uuid(r.job_id)&&r.worker_id===owner&&Number.isFinite(Date.parse(r.starts_at))&&Number.isFinite(Date.parse(r.deadline_at))&&['Pendiente de contactar','Cliente no localizado'].includes(r.status);
function stage(r,t=now()){const left=Date.parse(r.deadline_at)-t;return left<=0?3:left<=300000?2:left<=(r.urgent?600000:900000)?1:0}
function remaining(r){return Math.max(0,Date.parse(r.deadline_at)-now())}
function fmt(ms){const secs=Math.ceil(ms/1000);return String(Math.floor(secs/60)).padStart(2,'0')+':'+String(secs%60).padStart(2,'0')}
function phone(s){const p=String(s||'').trim().replace(/[\s()-]/g,'');return /^\+?\d{6,16}$/.test(p)?p:null}
function seenKey(){return 'pruebas-v651:liluc.v50.contacts.seen:'+owner}
function loadSeen(){try{const x=JSON.parse(localStorage.getItem(seenKey())||'[]');return new Map(Array.isArray(x)?x.filter(a=>Array.isArray(a)&&uuid(a[0])&&[1,2,3].includes(a[1])):[])}catch{return new Map()}}
function saveSeen(){try{localStorage.setItem(seenKey(),JSON.stringify([...seen].slice(-1000)))}catch{}}
function silence(){if(soundTimer!==null){clearTimeout(soundTimer);soundTimer=null}for(const o of alertNodes)try{o.stop()}catch{}alertNodes=[];try{navigator.vibrate?.(0)}catch{}}
function unlock(){
 if(!owner)return;try{const C=window.AudioContext||window.webkitAudioContext;if(!C)return;if(!audio)audio=new C();if(audio.state==='suspended')audio.resume().catch(()=>{});}catch{}
}
document.addEventListener('pointerdown',unlock,{passive:true});document.addEventListener('keydown',unlock,{passive:true});
function ring(){
 silence();try{navigator.vibrate?.([600,200,600,200,600,200,600,200,600,200,600])}catch{}
 if(audio?.state==='running'){
  const base=audio.currentTime;
  for(let i=0;i<6;i++)try{
   const o=audio.createOscillator(),gain=audio.createGain();o.type='sine';o.frequency.value=720;
   const start=base+i*.8,end=start+.56;gain.gain.setValueAtTime(0,start);gain.gain.linearRampToValueAtTime(.17,start+.04);gain.gain.setValueAtTime(.17,end-.06);gain.gain.linearRampToValueAtTime(0,end);
   o.connect(gain);gain.connect(audio.destination);o.start(start);o.stop(end);alertNodes.push(o);
  }catch{}
 }
 soundTimer=setTimeout(silence,5000);
}
function closeAlert(){current=null;silence();if(dialog.open)dialog.close()}
function ack(){if(!current)return;seen.set(current.id,Math.max(seen.get(current.id)||0,current.stage));saveSeen();closeAlert();setTimeout(tick,250)}
ackBtn.onclick=ack;dialog.addEventListener('cancel',e=>{e.preventDefault();ack()});
window.lilucBindSwipe6513?.(dialog,{key:()=>dialog.open&&current?owner+':'+current.id+':'+current.stage:'',dismiss:ack});
callBtn.onclick=()=>{if(!current)return;const r=records.get(current.id),p=phone(r?.phone);if(!p)return;ack();location.href='tel:'+p};
viewBtn.onclick=()=>{if(!current)return;const j=current.job;ack();window.lilucPushFocus49?.(j)};
function paintAlert(r,s,play){
 current={id:r.id,stage:s,job:r.job_id};
 heading.textContent=s===3?'🚨 ¡CONTACTO VENCIDO!':s===2?'🚨 ¡CONTACTA AHORA!':'⚠️ CONTACTO PENDIENTE';
 dialog.dataset.tone=s>=2?'danger':'warning';
 client.textContent=r.client_name||'Cliente';
 explanation.textContent=s===3?'Ha vencido el plazo de contacto. Llama al cliente y confirma la cita.':'Llama al cliente antes de que termine el plazo y confirma la cita.';
 clock.textContent=s===3?'PLAZO VENCIDO':fmt(remaining(r));
 callBtn.disabled=!phone(r.phone);
 if(!dialog.open)dialog.showModal();
 if(play)ring();
}
function updateCards(){
 if(!owner)return;
 const byJob=new Map([...records.values()].map(r=>[r.job_id,r]));
 for(const card of document.querySelectorAll('#syncPanel40 .sync-card[data-job]')){
  const title=card.querySelector('.sync-compact-main');if(!title)continue;
  const badge=card.querySelector('.sync-badge'),pending=['Por contactar','No localizado'].includes(badge?.textContent?.trim());
  let el=title.querySelector('.contact50-timer');
  if(!pending){if(el)el.hidden=true;delete card.dataset.contact50Overdue;continue}
  if(!el){el=add(title,'span',undefined,'contact50-timer');const text=add(el,'span',undefined,'contact50-text');add(text,'span','Tiempo para contactar','contact50-label');const count=add(text,'span','','contact50-countdown');count.hidden=true;const track=add(el,'span',undefined,'contact50-track');track.setAttribute('role','progressbar');track.setAttribute('aria-label','Tiempo disponible para contactar');track.setAttribute('aria-valuemin','0');track.setAttribute('aria-valuemax','100');add(track,'span',undefined,'contact50-fill');}
  el.hidden=false;const label=el.querySelector('.contact50-label'),count=el.querySelector('.contact50-countdown'),track=el.querySelector('.contact50-track'),fill=el.querySelector('.contact50-fill'),r=byJob.get(card.dataset.job);
  if(!r){el.dataset.tone='neutral';label.textContent=!lastSync?'Consultando plazo…':'Sin plazo de contacto registrado';count.hidden=true;count.textContent='';track.hidden=true;delete card.dataset.contact50Overdue;continue}
  const left=remaining(r),s=stage(r),stale=!lastSync||mono()-lastSync>45000;
  el.dataset.tone=s>=2?'danger':s===1?'warning':'ok';label.textContent=stale?'Último plazo disponible':s===3?'Plazo vencido':'Tiempo para contactar';
  count.hidden=false;count.textContent=fmt(left);
  count.setAttribute('aria-label',(s===3?'Plazo vencido: ':'Tiempo restante: ')+Math.floor(Math.ceil(left/1000)/60)+' min '+Math.ceil(left/1000)%60+' s');
  const total=r.urgent?1800000:3600000,ratio=Math.max(0,Math.min(1,left/total)),first=r.urgent?600000:900000,second=300000;
  // This indicator depletes continuously; the warning thresholds stay tied
  // to the server's real reminder stages, not to animation or device uptime.
  const hue=left>first?48+97*Math.min(1,(left-first)/(total-first)):left>second?9+39*(left-second)/(first-second):9*Math.max(0,left/second);
  track.hidden=false;fill.style.width=(ratio*100)+'%';fill.style.backgroundColor='hsl('+Math.round(hue)+', 75%, 53%)';
  track.setAttribute('aria-valuenow',String(Math.round(ratio*100)));track.setAttribute('aria-valuetext',(s===3?'Plazo vencido':s===2?'Tiempo crítico':s===1?'Tiempo próximo a vencer':'Tiempo disponible')+' · '+fmt(left));
  if(s===3)card.dataset.contact50Overdue='true';else delete card.dataset.contact50Overdue;
 }
}
function tick(){
 if(!owner||document.hidden||identity()!==owner)return;
 updateCards();
 // Do not display alarms on unverified stale records after network loss.
 if(!lastSync||mono()-lastSync>45000)return;
 if(pendingTarget){const r=records.get(pendingTarget);pendingTarget=null;if(r&&stage(r)>0){silence();paintAlert(r,stage(r),false);return}}
 if(current){
  const r=records.get(current.id);if(!r){closeAlert()}else{
   const s=stage(r);if(s>current.stage){paintAlert(r,s,true)}else clock.textContent=s===3?'PLAZO VENCIDO':fmt(remaining(r));return;
  }
 }
 const due=[...records.values()].filter(r=>stage(r)>(seen.get(r.id)||0)).sort((a,b)=>stage(b)-stage(a)||Date.parse(a.deadline_at)-Date.parse(b.deadline_at));
 if(due.length)paintAlert(due[0],stage(due[0]),true);
}
async function refresh(){
 if(!owner||busy||document.hidden)return;
 const token=generation,uid=owner;busy=true;
 try{
  const result=await lilucSupabase.functions.invoke('liluc-contact50',{body:{action:'list'}});
  if(generation!==token||identity()!==uid)return;
  if(result.error||!Array.isArray(result.data?.deadlines)||!Number.isFinite(Date.parse(result.data?.serverNow)))return;
  timeAnchor=Date.parse(result.data.serverNow);monoAnchor=mono();lastSync=mono();
  records=new Map(result.data.deadlines.filter(valid).map(r=>[r.id,r]));
  if(current&&!records.has(current.id))closeAlert();tick();
 }catch{}finally{if(generation===token)busy=false}
}
function sync(){
 const id=identity();if(id===owner)return;
 generation++;closeAlert();owner=id;busy=false;records.clear();lastSync=0;timeAnchor=0;monoAnchor=0;seen=owner?loadSeen():new Map();
 if(owner)refresh();
}
if('serviceWorker'in navigator)navigator.serviceWorker.addEventListener('message',e=>{
 if(e.data?.type==='liluc-contact-open50'&&uuid(e.data.deadlineId)){pendingTarget=e.data.deadlineId;sync();refresh()}
});
const previous=window.proRefresh;window.proRefresh=()=>{previous();sync();};
window.addEventListener('focus',()=>{sync();refresh();tick()});
window.addEventListener('liluc-sync-stats',()=>{if(owner)refresh()});
document.addEventListener('visibilitychange',()=>{if(document.hidden){silence()}else{sync();refresh();tick()}});
setInterval(()=>{sync();tick()},1000);
window.lilucContact64={settled(jobId){for(const [id,r] of records)if(r.job_id===jobId)records.delete(id);if(current?.job===jobId)closeAlert();updateCards();refresh();}};
setInterval(refresh,10000);
sync();
})();
