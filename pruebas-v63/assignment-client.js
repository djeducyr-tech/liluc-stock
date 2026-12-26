(()=>{
'use strict';
const byId=id=>document.getElementById(id);
const admin=()=>window.proRole==='admin'&&!!window.proId;
const worker=()=>window.proRole==='worker'&&!!window.proId;
const make=(parent,tag,text,cls)=>{const a=document.createElement(tag);if(text!==undefined)a.textContent=text;if(cls)a.className=cls;parent.append(a);return a};
const button=(parent,text,cls)=>{const b=make(parent,'button',text,cls);b.type='button';return b};
const number=v=>v==null?'—':String(v).padStart(6,'0');
const label={accepted:'Aceptado',rejected:'Rechazado',pending:'Pendiente de respuesta'};
const pushLabel={pending:'Push pendiente',sending:'Enviando push…',sent:'Push enviado',no_device:'Sin dispositivo push activo',failed:'No se pudo enviar el push',expired:'Aviso caducado'};
const time=v=>new Date(v).toLocaleString('es-ES',{timeZone:'Europe/Madrid',dateStyle:'short',timeStyle:'short'});
const monitor=()=>new URLSearchParams(location.search).get('control')==='1';
async function invoke(action,body={}){
 const r=await lilucSupabase.functions.invoke('liluc-assignment63',{body:{action,...body}});
 if(r.error){let msg='No se ha podido contactar con el servidor de respuestas.';try{const x=await r.error.context?.json();if(typeof x?.error==='string')msg=x.error}catch{}throw Error(msg)}
 if(r.data?.error)throw Error(r.data.error);return r.data;
}
async function loadOffers(ids){
 const all=new Map();const unique=[...new Set(ids)];
 for(let i=0;i<unique.length;i+=100){
  const r=await invoke('list',{jobIds:unique.slice(i,i+100)});
  for(const a of r?.offers||[])all.set(a.job_id,a);
 }return all;
}
function card({role,j,card,detail,titleArea,valid,reload,workers,closed}){
 const a=j.assignment63;
 if(!a){if(j.assignmentReady63===false&&!closed)make(titleArea,'small','Confirmación no disponible','assignment-status63');return false;}
 const badge=make(titleArea,'small',label[a.decision]||'Respuesta no disponible','assignment-status63');badge.dataset.decision=a.decision;
 if(a.decided_at)badge.title=time(a.decided_at);
 if(role==='admin'){
   if(a.decision==='rejected'&&!closed&&!['En curso','Operario en domicilio'].includes(j.status)){
     const wrap=make(detail,'div',undefined,'assignment-actions63');
     make(wrap,'strong','Reasignar servicio rechazado');
     const select=make(wrap,'select');select.setAttribute('aria-label','Seleccionar nuevo operario');
     select.add(new Option('Selecciona otro operario',''));for(const [id,name] of workers){if(id!==j.assigned_worker_id)select.add(new Option(name,id))}
     const assign=button(wrap,'Reasignar','sync-primary');assign.disabled=true;select.onchange=()=>assign.disabled=!select.value;
     const status=make(wrap,'small','');status.setAttribute('role','status');
     assign.onclick=async()=>{if(!valid()||!select.value||!workers.has(select.value)||!confirm('¿Reasignar el servicio '+number(j.service_number)+' a '+workers.get(select.value)+'?'))return;
       assign.disabled=true;select.disabled=true;status.textContent='Reasignando…';
       try{
         const r=await lilucSupabase.from('jobs').update({assigned_worker_id:select.value}).eq('id',j.id).eq('assigned_worker_id',j.assigned_worker_id).eq('status',j.status).select('id').single();
         if(r.error)throw r.error;if(valid()){status.textContent='Servicio reasignado.';await reload();}
       }catch(e){if(valid()){status.textContent='No se ha podido reasignar. Actualiza el servicio.';select.disabled=false;assign.disabled=!select.value}}
     };
   }
   return false;
 }
 if(role!=='worker'||closed||a.decision==='accepted')return false;
 if(a.decision==='rejected'){make(detail,'p','Servicio rechazado. Administración ha recibido tu respuesta y decidirá su reasignación.','sync-note');return true;}
 if(a.decision!=='pending')return false;
 const wrap=make(card,'div',undefined,'assignment-actions63');card.insertBefore(wrap,detail);
 make(wrap,'strong','¿Aceptas este servicio?');
 const row=make(wrap,'div',undefined,'assignment-buttons63'),yes=button(row,'✓ Aceptar servicio','assignment-yes63'),no=button(row,'Rechazar','assignment-no63');
 const status=make(wrap,'small','');status.setAttribute('role','status');
 if(j.assignmentReady63===false){yes.disabled=no.disabled=true;status.textContent='Sin conexión con el servidor de respuestas. Actualiza para responder.'}
 async function decide(decision){
   if(!valid()||yes.disabled||no.disabled)return;
   if(decision==='rejected'&&!confirm('¿Rechazar el servicio '+number(j.service_number)+'? Administración recibirá el aviso.'))return;
   yes.disabled=no.disabled=true;status.textContent='Registrando respuesta…';
   try{
     const r=await invoke('decide',{offerId:a.id,decision});
     if(!r?.ok)throw Error('Respuesta no confirmada');
     if(valid()){badge.textContent=label[decision];badge.dataset.decision=decision;status.textContent='Respuesta registrada. Actualizando…';await reload();}
   }catch(e){if(valid()){status.textContent=e.message;yes.disabled=no.disabled=false}}
 }
 yes.onclick=()=>decide('accepted');no.onclick=()=>decide('rejected');
 return true;
}
window.lilucAssignment63={list:loadOffers,card};
const open=byId('geoOpen63'),full=byId('geoFull63'),clock=byId('controlClock63'),modeHead=byId('controlMonitorHead63'),brand=byId('brandHome63');
const feed=byId('assignmentFeedRows63'),feedStatus=byId('assignmentFeedStatus63'),drawer=byId('geoDrawer63'),drawerClose=byId('geoDrawerClose63');
let drawerOpen=false;
function measureHeader(){if(monitor()&&admin()){const hdr=document.querySelector('header');document.documentElement.style.setProperty('--control-header63',Math.ceil(hdr?.getBoundingClientRect().height||0)+'px')}}
function paintDrawer(){const active=admin()&&monitor();document.body.classList.toggle('control-drawer63',active&&drawerOpen);drawer.hidden=!active;drawerClose.hidden=!active;drawer.setAttribute('aria-expanded',String(active&&drawerOpen));drawer.textContent=drawerOpen?'Ocultar equipo y avisos':'Equipo y avisos'}
drawer.onclick=()=>{if(admin()&&monitor()){drawerOpen=!drawerOpen;paintDrawer()}};
drawerClose.onclick=()=>{drawerOpen=false;paintDrawer();drawer.focus()};
window.addEventListener('resize',measureHeader);
if(typeof ResizeObserver==='function'){const header=document.querySelector('header');if(header)new ResizeObserver(measureHeader).observe(header)}
const toastArea=make(document.body,'div',undefined,'assignment-toasts63');toastArea.id='assignmentToasts63';toastArea.setAttribute('aria-live','polite');toastArea.setAttribute('aria-relevant','additions');
function updateClock(){if(document.body.classList.contains('control63'))clock.textContent=new Date().toLocaleString('es-ES',{timeZone:'Europe/Madrid',weekday:'short',day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit'});}
function applyMode(){
 const active=admin()&&monitor();document.body.classList.toggle('control63',active);
 brand.disabled=!admin();open.hidden=active;modeHead.hidden=!active;full.hidden=!active||!document.documentElement.requestFullscreen;
 byId('geoMapHelp63').textContent=active?'Ubicación y disponibilidad del equipo en jornada.':'Pulsa sobre el mapa para comparar distancias al nuevo servicio. Los libres se muestran primero.';
 if(!active)drawerOpen=false;paintDrawer();if(active)measureHeader();document.title=active?'LiLuc · Monitor panorámico V63':'LiLuc Stock · Professional · Pruebas V63';updateClock();
}
brand.onclick=()=>{
 if(!admin())return;
 if(monitor()){const url=new URL(location.href);url.searchParams.delete('control');history.replaceState(null,'',url.href);applyMode();document.exitFullscreen?.().catch(()=>{});}
 window.lilucSyncClose?.();
 for(const id of ['chat31','ops35','navMore37','agendaSwitch37','schedule36']){const el=byId(id);if(el)el.hidden=true;}
 window.proGo?.('home');window.scrollTo(0,0);setTimeout(()=>window.dispatchEvent(new Event('resize')),60);
};
open.onclick=()=>{
 if(!admin())return;
 const url=new URL('./',location.href);url.searchParams.set('control','1');url.searchParams.set('ajuste','panoramico3');
 const w=window.open(url.href,'LiLucControl63','popup=yes,width=1500,height=900,resizable=yes,scrollbars=yes');
 if(w){try{w.opener=null;w.focus()}catch{}}
 else{const a=make(byId('geoOfficeStatus').parentNode,'a','Abrir monitor de oficina','control-fallback63');a.href=url.href;a.target='_blank';a.rel='noopener noreferrer';open.disabled=true}
};
full.onclick=async()=>{if(!admin()||!monitor())return;try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{full.textContent='Usa F11 para pantalla completa'}};
document.addEventListener('fullscreenchange',()=>{full.textContent=document.fullscreenElement?'Salir de pantalla completa':'Pantalla completa';window.dispatchEvent(new Event('resize'))});
function toast(e){
 const t=make(toastArea,'article',undefined,'assignment-toast63');t.dataset.decision=e.decision;
 const badge=make(t,'div',undefined,'assignment-toast-title63');make(badge,'strong',e.decision==='accepted'?'✓ Servicio aceptado':'✕ Servicio rechazado');
 const dismiss=button(badge,'×','assignment-dismiss63');dismiss.setAttribute('aria-label','Cerrar aviso');dismiss.onclick=()=>t.remove();
 make(t,'p',(e.worker_name||'Operario')+' · '+number(e.service_number));
 make(t,'small',time(e.decided_at));while(toastArea.children.length>4)toastArea.firstElementChild.remove();
 setTimeout(()=>t.remove(),14000);
}
let owner='',seen=new Set(),started=0,reading=false,generation=0,lastPaint='';
function repaint(rows){
 const data=JSON.stringify(rows.slice(0,8));if(data===lastPaint)return;lastPaint=data;feed.replaceChildren();
 if(!rows.length){make(feed,'p','Todavía no hay respuestas registradas.','assignment-empty63');return;}
 for(const e of rows.slice(0,8)){
  const line=make(feed,'article',undefined,'assignment-feed-item63');line.dataset.decision=e.decision;
  const top=make(line,'div',undefined,'assignment-feed-line63');make(top,'strong',e.worker_name||'Operario');make(top,'span',number(e.service_number),'assignment-number63');
  const foot=make(line,'div');make(foot,'span',label[e.decision]||'Respuesta','assignment-outcome63');make(foot,'small',time(e.decided_at));
  if(pushLabel[e.push_state])make(line,'small',pushLabel[e.push_state],'assignment-delivery63');
 }
}
async function refresh(){
 if(!admin()||reading||document.hidden)return;
 const token=generation,uid=owner;reading=true;
 const valid=()=>token===generation&&admin()&&uid===window.proId;
 try{
  const r=await invoke('recent');if(!valid())return;const rows=r?.events||[];repaint(rows);
  for(const e of [...rows].reverse()){
   if(!seen.has(e.id)&&Date.parse(e.decided_at)>=started)toast(e);
   seen.add(e.id);
  }
  if(seen.size>500)seen=new Set(rows.map(e=>e.id));feedStatus.textContent='Actualizado '+new Date().toLocaleTimeString('es-ES',{timeZone:'Europe/Madrid',hour:'2-digit',minute:'2-digit',second:'2-digit'});
 }catch{if(valid())feedStatus.textContent='Conexión no disponible · reintentando';}
 finally{if(token===generation)reading=false;}
}
function reset(){
 const id=admin()?window.proId:'';
 if(id!==owner){owner=id;generation++;reading=false;started=Date.now()-2000;seen.clear();lastPaint='';feed.replaceChildren();toastArea.replaceChildren();feedStatus.textContent=id?'Consultando…':'';}
 if(owner)refresh();
}
const oldRefresh=window.proRefresh;window.proRefresh=()=>{applyMode();oldRefresh();reset()};
applyMode();reset();
setInterval(refresh,5000);setInterval(updateClock,1000);window.addEventListener('focus',refresh);document.addEventListener('visibilitychange',refresh);
let target=new URL(location.href).searchParams.get('respuesta');
function openResponse(){if(!admin()||!target||monitor())return;if(!/^\d{1,15}$/.test(target)){target=null;return;}const q=target;target=null;const url=new URL(location.href);url.searchParams.delete('respuesta');history.replaceState(null,'',url.href);window.lilucSyncOpen?.('lookup',{query:q});}
if('serviceWorker'in navigator)navigator.serviceWorker.addEventListener('message',e=>{if(e.data?.type==='liluc-assignment63-refresh')refresh();if(e.data?.type==='liluc-assignment63-open'){refresh();if(!monitor()){target=e.data.serviceNumber;openResponse();}}});
const lastRefresh=window.proRefresh;window.proRefresh=()=>{lastRefresh();if(admin()&&target&&!monitor())setTimeout(openResponse,0)};if(admin()&&target)openResponse();
if(monitor())window.lilucControlRestore63?.();
})();