(()=>{
'use strict';
const byId=id=>document.getElementById(id);
const isWorker=()=>window.proRole==='worker'&&typeof window.proId==='string'&&!!window.proId;
const isAdmin=()=>window.proRole==='admin'&&!!window.proId;
const hasAccount=()=>isWorker()||isAdmin();
const uuid=s=>typeof s==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s);
const installed=()=>window.matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
const ios=()=>/iPhone|iPad|iPod/i.test(navigator.userAgent)||(/Macintosh/i.test(navigator.userAgent)&&navigator.maxTouchPoints>1);
const capable=()=>window.isSecureContext&&'serviceWorker'in navigator&&'PushManager'in window&&'Notification'in window;
const ownerKey='pruebas-v651:liluc.v50.device.owner';
const storageGet=k=>{try{return localStorage.getItem(k)}catch{return null}};
const storageSet=(k,v)=>{try{if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,v)}catch{}};
// Consent is local to this browser and account, independent of the current sign-in session.
const consentKey=uid=>ownerKey+':consent:'+uid;
const remembered=uid=>!!uid&&(storageGet(consentKey(uid))==='1'||storageGet(ownerKey)===uid);
const remember=uid=>storageSet(consentKey(uid),'1');
const invoke=async(action,body={})=>{
  const result=await lilucSupabase.functions.invoke('liluc-push49',{body:{action,...body}});
  if(result.error){
    let message='No se ha podido contactar con el servidor de avisos.';
    try{const x=await result.error.context?.json();if(typeof x?.error==='string')message=x.error}catch{}
    const err=Error(message);err.status=result.error.context?.status;throw err
  }
  if(result.data?.error)throw Error(result.data.error);
  if(isWorker()&&(action==='register'||(action==='status'&&result.data?.registered))){
    const endpoint=action==='register'?body.subscription?.endpoint:body.endpoint;
    const added=await lilucSupabase.functions.invoke('liluc-contact50',{body:{action:'attach',endpoint}});
    if(added.error||!added.data?.ok)throw Error('No se pudieron activar los recordatorios de contacto. Vuelve a intentarlo.');
  }
  if(isAdmin()&&(action==='register'||(action==='status'&&result.data?.registered))){
    const endpoint=action==='register'?body.subscription?.endpoint:body.endpoint;
    const added=await lilucSupabase.functions.invoke('liluc-assignment63',{body:{action:'attach',endpoint}});
    if(added.error||!added.data?.ok)throw Error('No se pudo vincular el dispositivo a las respuestas de servicios. Reintenta la activación.');
  }
  return result.data;
};
const create=(parent,tag,text,cls)=>{const a=document.createElement(tag);if(text!==undefined)a.textContent=text;if(cls)a.className=cls;parent.append(a);return a};
const menu=byId('navMore37'),entry=create(menu,'button','🔔 Notificaciones push'),adminEntry=create(byId('more'),'button','🔔 Notificaciones push');adminEntry.type='button';const centerEntry=byId('geoOffice')?create(byId('geoOffice').querySelector('.geo-head-actions'),'button','Avisos push','office-link'):null;if(centerEntry){centerEntry.type='button';centerEntry.id='geoPush64';}entry.id='lilucPushMenu49';entry.type='button';
const dialog=create(document.body,'dialog',undefined,'liluc-push-dialog49');dialog.id='lilucPushDialog49';dialog.setAttribute('aria-labelledby','pushTitle49');
const title=create(dialog,'h3','Notificaciones push');title.id='pushTitle49';
const details=create(dialog,'p','Avisos de servicios, respuestas de operarios, chat y plazos de contacto aunque la app esté cerrada.');
const status=create(dialog,'p','Comprobando…','liluc-push-status49');status.setAttribute('role','status');
const buttons=create(dialog,'div',undefined,'liluc-push-actions49');
const activate=create(buttons,'button','Activar notificaciones','liluc-push-primary49');activate.type='button';activate.disabled=true;
const disable=create(buttons,'button','Desactivar en este dispositivo');disable.type='button';disable.hidden=true;
const close=create(buttons,'button','Cerrar');close.type='button';
const help=create(dialog,'small','Comprueba los permisos del navegador y del sistema. En Mac, activa los banners o alertas en Ajustes del Sistema → Notificaciones; un modo de concentración puede silenciarlos.');
let registration=null,regPromise=null,publicKey=null,activeSub=null,owner='',generation=0,preparing=false,operation=false,registered=false,adminBusy=false;
function paint(text,state){status.textContent=text;status.dataset.state=state;entry.textContent=registered?'🔔 Notificaciones activadas':'🔔 Notificaciones push';adminEntry.textContent=entry.textContent;if(centerEntry){centerEntry.textContent=registered?'🔔 Push activo':'🔔 Activar push';centerEntry.dataset.active=String(registered);}}
function keyBytes(base64){const value=atob(base64.replace(/-/g,'+').replace(/_/g,'/')+'='.repeat((4-base64.length%4)%4));return Uint8Array.from(value,c=>c.charCodeAt(0));}
async function getReg(){
  if(!capable())throw Error('El navegador no admite notificaciones push.');
  if(registration?.active)return registration;
  if(regPromise)return regPromise;
  regPromise=(async()=>{
    const expected=new URL('./',location.href);expected.search='';expected.hash='';
    const r=await navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'});
    if(r.scope!==expected.href)throw Error('Ámbito de instalación incorrecto.');
    if(!r.active)await new Promise((resolve,reject)=>{
      const w=r.installing||r.waiting;
      const timer=setTimeout(()=>reject(Error('No se pudo instalar el servicio de avisos. Recarga la app.')),10000);
      const ready=()=>{if(r.active||w?.state==='activated'){clearTimeout(timer);w?.removeEventListener('statechange',ready);resolve()}else if(w?.state==='redundant'){clearTimeout(timer);reject(Error('No se pudo activar el servicio de avisos.'))}};
      if(w)w.addEventListener('statechange',ready);ready();
    });
    registration=r;return r;
  })().finally(()=>{regPromise=null});
  return regPromise;
}
function reset(){
  generation++;owner=hasAccount()?window.proId:'';publicKey=null;activeSub=null;registered=false;preparing=false;operation=false;
  activate.disabled=true;activate.hidden=false;disable.hidden=true;details.textContent='Avisos de servicios, respuestas de operarios, chat y plazos de contacto aunque la app esté cerrada.';
  paint('Notificaciones no comprobadas.','info');
  if(!owner&&dialog.open)dialog.close();
}
async function prepare(){
  if(!owner||!hasAccount()||owner!==window.proId||preparing||operation)return;
  const token=generation;preparing=true;activate.disabled=true;
  const valid=()=>token===generation&&owner===window.proId&&hasAccount();
  try{
    if(ios()&&!installed()){
      details.textContent='En el iPhone o iPad, abre este enlace en Safari, pulsa Compartir → Añadir a pantalla de inicio y activa «Abrir como app web» si aparece. Abre LiLuc desde su icono.';
      paint('Instala LiLuc antes de activar los avisos.','info');activate.hidden=true;disable.hidden=true;return;
    }
    if(!capable()){paint('Este navegador no admite Web Push. Usa Safari instalado en iPhone o un navegador compatible en Android.','error');activate.hidden=true;return;}
    activate.hidden=false;
    const reg=await getReg();if(!valid())return;
    const sub=await reg.pushManager.getSubscription();if(!valid())return;
    activeSub=sub;disable.hidden=!remembered(owner)&&(!sub||storageGet(ownerKey)!==owner);
    if(Notification.permission==='denied'){registered=false;paint('Permiso denegado. Autoriza las notificaciones en los ajustes del dispositivo.','error');return}
    const conf=await invoke('config');if(!valid())return;if(typeof conf.publicKey!=='string')throw Error('El servidor no ha proporcionado la clave de avisos.');
    publicKey=keyBytes(conf.publicKey);
    const previous=storageGet(ownerKey);
    if(remembered(owner)&&Notification.permission==='granted'){
      // Upgrade existing V65.27 consent and restore without requesting permission again.
      const uid=owner;remember(uid);
      let current=sub;
      if(current&&previous!==uid){
        if(!await current.unsubscribe()&&await reg.pushManager.getSubscription())throw Error('No se pudo liberar la suscripción de la cuenta anterior.');
        current=null;activeSub=null;
      }
      if(!valid())return;
      if(!current){
        current=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:publicKey});
        if(!valid()){await current.unsubscribe().catch(()=>{});return;}
        storageSet(ownerKey,uid);
      }
      activeSub=current;
      const server=await invoke('status',{endpoint:current.endpoint});if(!valid())return;
      if(!server.registered)await invoke('register',{subscription:current.toJSON()});
      if(!valid())return;
      storageSet(ownerKey,uid);registered=true;paint('Activadas en este dispositivo. Se mantienen al volver a iniciar sesión.','ok');activate.hidden=true;disable.hidden=false;return;
    }
    registered=false;
    paint(sub&&previous!==owner?'Vincula este dispositivo a tu cuenta para recibir avisos.':'Pulsa Activar para conceder permiso.','info');
    activate.disabled=false;
  }catch(e){if(valid()){registered=false;paint('No se pudieron restablecer los avisos: '+(e.message||'comprueba la conexión')+'. Puedes reintentar la activación.','error');activate.hidden=false;activate.disabled=!publicKey||Notification.permission==='denied';}}
  finally{if(token===generation)preparing=false;}
}
entry.onclick=adminEntry.onclick=()=>{if(!hasAccount())return;menu.hidden=true;if(!dialog.open)dialog.showModal();prepare()};if(centerEntry)centerEntry.onclick=()=>{if(isAdmin())adminEntry.click()};
close.onclick=()=>dialog.close();
activate.onclick=async()=>{
  if(!hasAccount()||owner!==window.proId||!publicKey||!registration||operation||!capable())return;
  const token=generation,uid=owner;operation=true;activate.disabled=true;
  const still=()=>token===generation&&hasAccount()&&owner===uid&&window.proId===uid;
  let newSubscription=null;
  try{
    // Must run in this direct user gesture on iOS, not from a timer.
    const permission=Notification.permission==='granted'?'granted':await Notification.requestPermission();
    if(!still())return;
    if(permission!=='granted'){paint('No has concedido el permiso de notificaciones. Puedes volver a intentarlo desde Ajustes.','error');return;}
    let sub=activeSub;
    if(!still())return;
    if(sub&&storageGet(ownerKey)!==uid){await sub.unsubscribe();sub=null;activeSub=null;}
    if(!sub){sub=await registration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:publicKey});newSubscription=sub;}
    if(!still()){if(newSubscription)await newSubscription.unsubscribe().catch(()=>{});return;}
    await invoke('register',{subscription:sub.toJSON()});
    if(!still()){await sub.unsubscribe().catch(()=>{});return;}
    activeSub=sub;registered=true;storageSet(ownerKey,uid);remember(uid);paint('Activadas en este dispositivo. Se mantienen al volver a iniciar sesión.','ok');
    activate.hidden=true;disable.hidden=false;
  }catch(e){if(newSubscription){await newSubscription.unsubscribe().catch(()=>{});activeSub=null;}if(still()){registered=false;paint(e.message||'No se han podido activar los avisos.','error')}}
  finally{if(token===generation){operation=false;activate.disabled=registered||!publicKey||Notification.permission==='denied';}}
};
async function deactivate({forget=true,park=false}={}){
  const uid=owner||window.proId;
  let sub=activeSub;try{if(!sub&&registration)sub=await registration.pushManager.getSubscription()}catch{}
  const owns=storageGet(ownerKey)===uid;
  // Do not remove another account's parked subscription when this account never activated it.
  if(sub&&(owns||registered)){
    const remove=invoke('unregister',{endpoint:sub.endpoint}).then(r=>r?.ok===true).catch(()=>false);
    const detached=await Promise.race([remove,new Promise(r=>setTimeout(()=>r(false),2500))]);
    // A confirmed server detach allows preserving the browser subscription on logout.
    // If detach failed (or activation was still running), unsubscribe locally for privacy.
    if(!park||!detached){
      const unsubscribed=await sub.unsubscribe().catch(()=>false);
      if(!unsubscribed&&await registration?.pushManager.getSubscription())throw Error('No se ha podido desactivar la suscripción. Revisa los permisos del dispositivo.');
    }
  }
  if(forget){storageSet(consentKey(uid),null);if(owns)storageSet(ownerKey,null);}
  activeSub=null;registered=false;
}
disable.onclick=async()=>{
  if(operation||preparing||!hasAccount())return;operation=true;disable.disabled=true;
  try{await deactivate();paint('Notificaciones desactivadas en este dispositivo.','info');disable.hidden=true;activate.hidden=false;activate.disabled=!publicKey;}
  catch(e){paint(e.message,'error')}finally{operation=false;disable.disabled=false;}
};
window.lilucPushBeforeLogout49=async()=>{
  if(!hasAccount())return;
  // Prevent a pending activation from completing after sign-out.
  const busy=preparing||operation;
  if(remembered(owner))remember(owner);
  generation++;operation=true;
  try{
    if(!registration&&capable())registration=await navigator.serviceWorker.getRegistration(new URL('./',location.href).href)||null;
    // Disconnect this session, but remember the one-time authorization for the next login.
    await deactivate({forget:false,park:!busy});
  }catch{/* Expired sessions are also purged by the server. */}
  finally{operation=false}
};

// Explicit acknowledgement is stored on the server, not inferred from provider acceptance.
// Failed confirmations remain pending locally and retry while the app is open.
const ackKey=uid=>'pruebas-v651:liluc.v50.ack.pending:'+uid;
function readAcks(uid){try{const a=JSON.parse(storageGet(ackKey(uid))||'[]');return Array.isArray(a)?a.filter(x=>uuid(x.jobId)&&typeof x.urgent==='boolean').slice(-100):[]}catch{return[]}}
let ackBusy=false;
async function flushAcks(){
  if(ackBusy||document.hidden||!isWorker())return;
  const uid=window.proId;ackBusy=true;
  try{
    for(const a of readAcks(uid)){
      if(!isWorker()||window.proId!==uid)return;
      try{await invoke('ack',a)}catch(e){if(![400,403].includes(e.status))break}
      const remaining=readAcks(uid).filter(x=>x.jobId!==a.jobId||x.urgent!==a.urgent);storageSet(ackKey(uid),JSON.stringify(remaining));
    }
  }finally{ackBusy=false;}
}
window.lilucPushAck49=(jobId,urgent)=>{if(!isWorker()||!uuid(jobId)||typeof urgent!=='boolean')return;const uid=window.proId,items=readAcks(uid);if(!items.some(x=>x.jobId===jobId&&x.urgent===urgent)){items.push({jobId,urgent});storageSet(ackKey(uid),JSON.stringify(items.slice(-100)))}flushAcks()};

// Office status never claims a notification was seen unless the worker acknowledged it.
const labels={pending:'Aviso pendiente de envío',sending:'Enviando aviso…',sent:'Push aceptado · sin confirmar',no_device:'Sin dispositivo push activo',failed:'No se pudo enviar el aviso',cancelled:'Aviso cancelado',expired:'Aviso caducado'};
window.lilucPushAdminCards49=async()=>{
  if(adminBusy||document.hidden||!isAdmin())return;
  const uid=window.proId;
  const nodes=[...document.querySelectorAll('#syncPanel40:not([hidden]) [data-push49-job]')];if(!nodes.length)return;
  adminBusy=true;
  try{
    const jobs=[...new Set(nodes.map(n=>n.dataset.push49Job))];
    for(let i=0;i<jobs.length;i+=100){
      const ids=jobs.slice(i,i+100),result=await invoke('admin_status',{jobIds:ids});if(!isAdmin()||window.proId!==uid)return;
      const rows=new Map((result.events||[]).map(r=>[r.job_id,r]));
      for(const node of nodes.filter(n=>ids.includes(n.dataset.push49Job)&&n.isConnected)){
        const e=rows.get(node.dataset.push49Job);
        if(!e||e.worker_id!==node.dataset.worker){node.textContent='Sin aviso push registrado';node.dataset.state='none';continue;}
        node.textContent=e.ack_at?'✓ Confirmado por el operario':labels[e.state]||'Estado no disponible';
        node.dataset.state=e.ack_at?'ok':e.state==='sent'?'sent':e.state==='failed'||e.state==='no_device'?'warning':'none';
      }
    }
  }catch{if(isAdmin()&&window.proId===uid)for(const n of nodes){n.textContent='Estado push no disponible';n.dataset.state='warning';}}
  finally{adminBusy=false}
};
function deepLink(){
  const url=new URL(location.href),id=url.searchParams.get('aviso');
  if(uuid(id)){
    const item={jobId:id,urgent:url.searchParams.get('urgente')==='1'};
    url.searchParams.delete('aviso');url.searchParams.delete('urgente');history.replaceState(null,'',url.href);
    return item;
  }return null
}
let pendingTarget=deepLink();
async function openTarget(){
  if(!pendingTarget||!isWorker())return;
  const target=pendingTarget;pendingTarget=null;
  const result=await window.lilucPushFocus49?.(target.jobId);
  if(result===true)window.lilucPushAck49(target.jobId,target.urgent);
  // If an editable card is open, V46's existing in-app alert stays available; no forced navigation.
}
if('serviceWorker'in navigator)navigator.serviceWorker.addEventListener('message',e=>{
  if(e.data?.type==='liluc-push-open49'&&uuid(e.data.jobId)){
    pendingTarget={jobId:e.data.jobId,urgent:e.data.urgent===true};openTarget().catch(()=>{});
  }
});
const previous=window.proRefresh;
window.proRefresh=()=>{previous();const current=hasAccount()?window.proId:'';if(current!==owner){reset();if(current){
  // Let the regular sign-in finish opening the agenda before following a notification.
  setTimeout(()=>{if(hasAccount()&&window.proId===current){if(capable()&&(!ios()||installed()))prepare();openTarget().catch(()=>{});flushAcks()}},0)
}}};
function restoreIfNeeded(){
  if(hasAccount()&&capable()&&remembered(owner)&&!registered&&Notification.permission==='granted'&&(!ios()||installed()))prepare();
}
window.addEventListener('focus',()=>{if(hasAccount()&&dialog.open)prepare();else restoreIfNeeded();if(isWorker())flushAcks();if(isAdmin())window.lilucPushAdminCards49()});
window.addEventListener('online',restoreIfNeeded);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)restoreIfNeeded()});
setInterval(()=>{if(!document.hidden)restoreIfNeeded()},60000);
setInterval(()=>{if(!document.hidden){flushAcks();window.lilucPushAdminCards49()}},15000);
reset();if(hasAccount()){prepare();openTarget().catch(()=>{})}
})();
