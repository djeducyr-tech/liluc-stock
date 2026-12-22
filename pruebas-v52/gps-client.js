/* DaMi GPS V52: authenticated route preview, plus the V51 external options. */
(()=>{
'use strict';
const key='liluc-gps-preference51';
const providers={
 dami:{label:'DaMi GPS',desc:'Vista previa integrada'},
 google:{label:'Google Maps',desc:'Navegación por carretera',url:a=>'https://www.google.com/maps/dir/?api=1&destination='+encodeURIComponent(a)+'&travelmode=driving&dir_action=navigate'},
 waze:{label:'Waze',desc:'Navegación por carretera y tráfico',url:a=>'https://waze.com/ul?q='+encodeURIComponent(a)+'&navigate=yes&utm_source=liluc'},
 apple:{label:'Apple Maps',desc:'En iPhone o web compatible',url:a=>'https://maps.apple.com/?daddr='+encodeURIComponent(a)+'&dirflg=d'}
};
function pref(){try{const p=localStorage.getItem(key);return Object.hasOwn(providers,p)?p:null}catch{return null}}
function save(p){try{if(p)localStorage.setItem(key,p);else localStorage.removeItem(key)}catch{}}
function open(p,a,source,request){if(!Object.hasOwn(providers,p)||!a)return;if(p==='dami'){preview(a,source,request);return;}const link=document.createElement('a');link.href=providers[p].url(a);link.target='_blank';link.rel='noopener noreferrer';document.body.append(link);link.click();link.remove()}
let active=null;
const art={
 dami:'<svg viewBox="0 0 48 48" fill="none" aria-hidden="true"><path d="M24 4 43 43 24 34 5 43Z" fill="#55B6FF"/><path d="M24 4v30L5 43Z" fill="#E5F5FF"/></svg>',
 google:'<svg viewBox="0 0 48 48" fill="none" aria-hidden="true"><path d="M24 43S9 28 9 19a15 15 0 1 1 30 0c0 9-15 24-15 24Z" fill="#42A5F5"/><path d="M12 12a15 15 0 0 1 12-8v15Z" fill="#34D399"/><path d="M39 19a15 15 0 0 0-5-11L24 19l10 10c3-4 5-7 5-10Z" fill="#FBBF24"/><circle cx="24" cy="19" r="6" fill="#F8FAFC"/></svg>',
 waze:'<svg viewBox="0 0 48 48" fill="none" aria-hidden="true"><path d="M11 27c-4-1-6-4-6-8 3 2 5 1 6-1C13 9 20 5 29 6c9 1 15 7 15 16 0 9-7 16-17 16H13l5-5c-4-1-6-3-7-6Z" fill="#71D6FC" stroke="#E8F8FF" stroke-width="2" stroke-linejoin="round"/><circle cx="23" cy="18" r="2" fill="#10374C"/><circle cx="34" cy="18" r="2" fill="#10374C"/><path d="M23 25c3 3 7 3 10 0" stroke="#10374C" stroke-width="2" stroke-linecap="round"/><circle cx="21" cy="38" r="4" fill="#E8F8FF" stroke="#10374C" stroke-width="2"/><circle cx="35" cy="38" r="4" fill="#E8F8FF" stroke="#10374C" stroke-width="2"/></svg>',
 apple:'<svg viewBox="0 0 48 48" fill="none" aria-hidden="true"><rect x="4" y="4" width="40" height="40" rx="10" fill="#B5E4B8"/><path d="M15 4v40M4 28h40" stroke="#F8FAFC" stroke-width="6"/><path d="M5 38 43 10" stroke="#FBBF24" stroke-width="5"/><circle cx="27" cy="24" r="11" fill="#2784EE" stroke="#F8FAFC" stroke-width="2"/><path d="m27 16 5 14-5-3-5 3 5-14Z" fill="#fff"/></svg>'
};
function choose(address,source,request){if(!address)return;active?.close();const d=document.createElement('dialog');d.className='liluc-gps51';d.setAttribute('aria-labelledby','lilucGPS51Title');d.innerHTML='<div class="gps51-head"><h3 id="lilucGPS51Title">Navegar con</h3><button class="gps51-cancel" type="button" aria-label="Cerrar selector">×</button></div><div class="gps51-destination"><span aria-hidden="true">⌖</span><p class="gps51-address"></p></div><div class="gps51-list"></div><label class="gps51-remember"><input type="checkbox" checked><span>Guardar como favorito</span></label>';
 d.querySelector('.gps51-address').textContent=address;
 const list=d.querySelector('.gps51-list'),selected=pref()||'dami',remember=d.querySelector('input');
 for(const [id,p] of Object.entries(providers)){const b=document.createElement('button');b.type='button';b.className='gps51-option';b.dataset.favorite=String(selected===id);b.setAttribute('aria-label',p.label+(selected===id?', favorito':''));const pic=document.createElement('span');pic.className='gps51-icon';pic.innerHTML=art[id];const text=document.createElement('span');text.className='gps51-name';text.textContent=p.label;b.append(pic,text);if(selected===id){const mark=document.createElement('span');mark.className='gps51-mark';mark.setAttribute('aria-hidden','true');mark.textContent='✓';b.append(mark)}b.onclick=()=>{if(remember.checked)save(id);d.close();open(id,address,source,request)};list.append(b)}
 d.querySelector('.gps51-cancel').onclick=()=>d.close();
 d.addEventListener('click',e=>{if(e.target===d){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close()}});
 d.addEventListener('close',()=>{if(active===d)active=null;d.remove();if(source?.isConnected)source.focus({preventScroll:true})},{once:true});
 document.body.append(d);active=d;d.showModal();
}

function preview(address,source,request){
 active?.close();
 const d=document.createElement('dialog');d.className='liluc-gps51 dami52';d.setAttribute('aria-labelledby','dami52-title');
 d.innerHTML='<div class="gps51-head"><h3 id="dami52-title">DaMi GPS</h3><button class="gps51-cancel" type="button" aria-label="Cerrar DaMi GPS">×</button></div><p class="dami52-sub">Destino del servicio</p><p class="dami52-address"></p><p class="dami52-note">Vista previa de ruta · Piloto V52. Consulta puntual de tu ubicación y destino a Mapbox. Utiliza otro GPS para la navegación en marcha.</p><div class="dami52-results" hidden><div class="dami52-metrics"><span><small>Distancia</small><strong data-metric="distance"></strong></span><span><small>Tiempo</small><strong data-metric="duration"></strong></span><span><small>Llegada estimada</small><strong data-metric="eta"></strong></span></div><p class="dami52-resolved"></p><img class="dami52-map" alt="Mapa de la ruta calculada, origen A y destino B"><details><summary>Indicaciones del recorrido</summary><ol></ol></details><p class="dami52-quota"></p></div><p class="dami52-status" role="status" aria-live="polite"></p><button class="dami52-route" type="button">Calcular ruta</button><button class="dami52-alt" type="button">Elegir otro navegador</button>';
 d.querySelector('.dami52-address').textContent=address;
 const act=d.querySelector('.dami52-route'),status=d.querySelector('.dami52-status'),results=d.querySelector('.dami52-results');
 const actor=window.proId;let busy=false,alive=true;
 const current=()=>alive&&d.open&&window.proRole==='worker'&&window.proId===actor;
 const fmtDist=m=>m>=1000?(m/1000).toLocaleString('es-ES',{maximumFractionDigits:1})+' km':Math.round(m)+' m';
 d.querySelector('.gps51-cancel').onclick=()=>d.close();
 d.querySelector('.dami52-alt').onclick=()=>{d.close();choose(address,source,request)};
 d.addEventListener('close',()=>{alive=false;d.querySelector('.dami52-map').removeAttribute('src');d.remove();if(active===d)active=null;if(source?.isConnected)source.focus({preventScroll:true})},{once:true});
 act.onclick=async()=>{
  if(busy||!current())return;
  if(typeof request!=='function'){status.textContent='DaMi no está disponible para este servicio.';return}
  if(!navigator.geolocation){status.textContent='Este navegador no permite utilizar el GPS.';return}
  busy=true;act.disabled=true;results.hidden=true;d.querySelector('.dami52-map').removeAttribute('src');status.textContent='Obteniendo tu ubicación…';
  try{
   const position=await new Promise((resolve,reject)=>navigator.geolocation.getCurrentPosition(resolve,reject,{enableHighAccuracy:true,maximumAge:0,timeout:12000}));
   if(!current())return;
   status.textContent='Calculando el recorrido…';
   const {data,error}=await request([position.coords.longitude,position.coords.latitude]);
   if(!current())return;
   if(error){let message='No se pudo consultar DaMi. Puedes utilizar otro navegador.';try{const body=await error.context?.json();if(typeof body?.error==='string')message=body.error.slice(0,250)}catch{}throw Error(message)}
   if(!data||!Number.isFinite(data.distance)||!Number.isFinite(data.duration)||!['image/png','image/jpeg'].includes(data.map?.type)||typeof data.map?.data!=='string')throw Error('La respuesta de DaMi no contiene una ruta válida.');
   d.querySelector('[data-metric="distance"]').textContent=fmtDist(data.distance);
   d.querySelector('[data-metric="duration"]').textContent=Math.max(1,Math.ceil(data.duration/60))+' min';
   d.querySelector('[data-metric="eta"]').textContent=new Date(Date.now()+data.duration*1000).toLocaleTimeString('es-ES',{hour:'2-digit',minute:'2-digit',timeZone:'Europe/Madrid'});
   const resolved=d.querySelector('.dami52-resolved');resolved.textContent='Destino localizado: '+(data.destination||address)+(data.precise?'':' · Ubicación aproximada; confirma calle y número antes de salir.');
   d.querySelector('.dami52-map').src='data:'+data.map.type+';base64,'+data.map.data;
   const steps=d.querySelector('ol');steps.replaceChildren();
   for(const step of Array.isArray(data.steps)?data.steps:[]){const li=document.createElement('li');li.textContent=step.instruction+' · '+fmtDist(step.distance);steps.append(li)}
   d.querySelector('.dami52-quota').textContent='Pruebas restantes del piloto: '+data.remaining;
   results.hidden=false;status.textContent='Ruta calculada. Revisa el destino.';act.textContent='Recalcular ruta';
  }catch(e){if(current())status.textContent=e?.code===1?'Permiso de ubicación denegado. Actívalo en tu navegador o elige otro GPS.':e?.code===2?'No se ha podido obtener la ubicación.':e?.code===3?'El GPS tarda demasiado. Inténtalo otra vez.':e instanceof Error?e.message:'No se pudo calcular la ruta.'}
  finally{if(current()){busy=false;act.disabled=false}}
 };
 document.body.append(d);active=d;d.showModal();
}

function bind(b,getAddress,request){let timer=null,from=null,suppressUntil=0;
 const stop=()=>{if(timer!==null)clearTimeout(timer);timer=null;from=null};
 const show=()=>{const a=getAddress();if(a)choose(a,b,request)};
 b.setAttribute('aria-label','GPS / mapa. Pulsa para navegar; mantén pulsado o usa Mayús F10 para elegir otro navegador');
 b.classList.add('gps51-control');
 b.addEventListener('pointerdown',e=>{stop();if(e.button!==0||!e.isPrimary)return;suppressUntil=0;from={x:e.clientX,y:e.clientY};timer=setTimeout(()=>{timer=null;from=null;suppressUntil=Date.now()+1000;show()},550)});
 b.addEventListener('pointermove',e=>{if(from&&Math.hypot(e.clientX-from.x,e.clientY-from.y)>12)stop()});
 for(const type of ['pointerup','pointercancel','pointerleave','lostpointercapture'])b.addEventListener(type,stop);
 b.addEventListener('contextmenu',e=>{e.preventDefault();stop();if(Date.now()<suppressUntil)return;suppressUntil=Date.now()+1000;show()});
 b.addEventListener('keydown',e=>{if((e.shiftKey&&e.key==='F10')||e.key==='ContextMenu'){e.preventDefault();show()}});
 b.addEventListener('click',e=>{if(Date.now()<suppressUntil){e.preventDefault();e.stopPropagation();return}const a=getAddress();if(!a)return;const p=pref()||'dami';open(p,a,b,request)});
}
const css=".gps51-control{touch-action:manipulation;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}\n.liluc-gps51{position:fixed;inset:auto 0 max(12px,env(safe-area-inset-bottom)) 0;margin:0 auto;width:min(460px,calc(100% - 24px));max-width:calc(100% - 24px);max-height:85dvh;overflow:auto;box-sizing:border-box;background:#152332;color:#eef6ff;border:1px solid #405a70;border-radius:22px;padding:14px;box-shadow:0 12px 48px #000a}\n.liluc-gps51::backdrop{background:#071019ae}\n.liluc-gps51 .gps51-head{position:static;display:flex;align-items:center;justify-content:space-between;gap:8px;margin:0;padding:0;background:transparent;border:0;box-shadow:none;height:auto}\n.liluc-gps51 h3{margin:0;font-size:19px;line-height:1.2;color:#f4f8fc;letter-spacing:-.3px;font-weight:750}\n.liluc-gps51 button{margin:0;box-sizing:border-box;font-family:inherit;color:#f0f7ff;min-width:0}\n.liluc-gps51 .gps51-cancel{width:44px;height:44px;min-height:44px;min-width:44px;padding:0;border:0;border-radius:50%;background:#243749;font-size:27px;font-weight:400;line-height:1;display:grid;place-items:center}\n.liluc-gps51 .gps51-destination{display:flex;align-items:baseline;gap:6px;margin:1px 0 13px;color:#a8bed2;font-size:13px;line-height:1.35}\n.gps51-destination>span{color:#7ac8ff;font-size:17px}\n.liluc-gps51 .gps51-address{margin:0;min-width:0;overflow-wrap:anywhere;color:#b8cbdc;font-size:13px;line-height:1.35}\n.liluc-gps51 .gps51-list{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px;margin:0 0 10px}\n.liluc-gps51 .gps51-option{position:relative;display:flex;flex-direction:column;justify-content:center;align-items:center;gap:8px;min-height:112px;width:100%;padding:10px 4px 9px;border:1px solid #425d74;border-radius:14px;background:#1f3345;text-align:center;line-height:1.13}\n.liluc-gps51 .gps51-option[data-favorite=\"true\"]{border:2px solid #6cc5ff;background:#183c58;padding:9px 3px 8px}\n.liluc-gps51 .gps51-option:active{background:#30536f;transform:scale(.97)}\n.liluc-gps51 button:focus-visible{outline:2px solid #86d0ff;outline-offset:2px}\n.gps51-icon{display:grid;place-items:center;width:48px;height:48px;border-radius:12px;background:#102334;flex:none}\n.gps51-icon svg{display:block;width:40px;height:40px}\n.gps51-name{font-size:13px;font-weight:750;line-height:1.2;overflow-wrap:anywhere}\n.gps51-mark{position:absolute;top:5px;right:5px;font-weight:800;font-size:12px;width:19px;height:19px;display:grid;place-items:center;border-radius:50%;background:#75c9ff;color:#09293e}\n.liluc-gps51 .gps51-remember{display:flex;align-items:center;justify-content:space-between;min-height:44px;gap:12px;margin:0;padding:4px 2px;color:#dfebf5;font-weight:650;font-size:14px;line-height:1.2;cursor:pointer}\n.liluc-gps51 .gps51-remember input{order:2;appearance:none;-webkit-appearance:none;position:relative;width:44px;height:26px;min-width:44px;box-sizing:border-box;border:1px solid #617588;background:#34485c;border-radius:99px;margin:0;padding:0;transition:background .15s}\n.liluc-gps51 .gps51-remember input:before{content:\"\";position:absolute;left:3px;top:3px;width:18px;height:18px;border-radius:50%;background:#e8f2f8;transition:transform .15s}\n.liluc-gps51 .gps51-remember input:checked{background:#278de0;border-color:#76c7ff}\n.liluc-gps51 .gps51-remember input:checked:before{transform:translateX(18px)}\n.liluc-gps51 .gps51-remember input:focus-visible{outline:2px solid #86d0ff;outline-offset:2px}\n@media(max-width:350px){.liluc-gps51{padding:10px}.liluc-gps51 .gps51-list{gap:5px}.gps51-name{font-size:12px}.liluc-gps51 .gps51-option{min-height:100px}}\n";
const style=document.createElement('style');style.textContent=css;document.head.append(style);
const damiStyle=document.createElement('style');damiStyle.textContent=`
.dami52{max-height:88dvh}
.dami52 .dami52-sub{margin:8px 0 2px;color:#a8bed2;font-size:12px}
.dami52 .dami52-address{margin:0 0 12px;color:#eff8ff;font-size:16px;overflow-wrap:anywhere;font-weight:650}
.dami52 .dami52-note{font-size:13px;color:#b9cddd;line-height:1.45;margin:8px 0}
.dami52 .dami52-results[hidden]{display:none}
.dami52 .dami52-metrics{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin:12px 0}
.dami52 .dami52-metrics span{display:grid;gap:4px;padding:8px;border:1px solid #415d74;border-radius:10px;background:#203547}
.dami52 .dami52-metrics small{font-size:11px;color:#b7cbdc}
.dami52 .dami52-metrics strong{font-size:16px;color:#fff}
.dami52 .dami52-map{display:block;width:100%;height:auto;border-radius:12px;border:1px solid #486279;margin:10px 0}
.dami52 .dami52-resolved,.dami52 .dami52-quota,.dami52 .dami52-status{font-size:13px;line-height:1.4;color:#c3dfef;overflow-wrap:anywhere}
.dami52 details{padding:10px;border:1px solid #465e73;background:#1f3345;border-radius:10px}
.dami52 details li{color:#e2eef8;line-height:1.5;font-size:13px;padding:4px 0}
.dami52 .dami52-route,.dami52 .dami52-alt{width:100%;min-height:48px;margin:6px 0 0;border-radius:10px;font-weight:750;border:1px solid #72b8f1;background:#185e9c;color:white}
.dami52 .dami52-alt{background:#243749;border-color:#58728a}
.dami52 .dami52-route:disabled{opacity:.55}
`;document.head.append(damiStyle);
window.lilucGPS51=Object.freeze({bind});
})();