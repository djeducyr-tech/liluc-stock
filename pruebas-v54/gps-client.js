/* DaMi GPS V54: full-screen route review; protected V52 routing and quota unchanged. */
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
function open(p,a,source,request,arrival){if(!Object.hasOwn(providers,p)||!a)return;if(p==='dami'){preview(a,source,request,arrival);return;}const link=document.createElement('a');link.href=providers[p].url(a);link.target='_blank';link.rel='noopener noreferrer';document.body.append(link);link.click();link.remove()}
let active=null;
const art={
 dami:'<svg viewBox="0 0 48 48" fill="none" aria-hidden="true"><path d="M24 4 43 43 24 34 5 43Z" fill="#55B6FF"/><path d="M24 4v30L5 43Z" fill="#E5F5FF"/></svg>',
 google:'<svg viewBox="0 0 48 48" fill="none" aria-hidden="true"><path d="M24 43S9 28 9 19a15 15 0 1 1 30 0c0 9-15 24-15 24Z" fill="#42A5F5"/><path d="M12 12a15 15 0 0 1 12-8v15Z" fill="#34D399"/><path d="M39 19a15 15 0 0 0-5-11L24 19l10 10c3-4 5-7 5-10Z" fill="#FBBF24"/><circle cx="24" cy="19" r="6" fill="#F8FAFC"/></svg>',
 waze:'<svg viewBox="0 0 48 48" fill="none" aria-hidden="true"><path d="M11 27c-4-1-6-4-6-8 3 2 5 1 6-1C13 9 20 5 29 6c9 1 15 7 15 16 0 9-7 16-17 16H13l5-5c-4-1-6-3-7-6Z" fill="#71D6FC" stroke="#E8F8FF" stroke-width="2" stroke-linejoin="round"/><circle cx="23" cy="18" r="2" fill="#10374C"/><circle cx="34" cy="18" r="2" fill="#10374C"/><path d="M23 25c3 3 7 3 10 0" stroke="#10374C" stroke-width="2" stroke-linecap="round"/><circle cx="21" cy="38" r="4" fill="#E8F8FF" stroke="#10374C" stroke-width="2"/><circle cx="35" cy="38" r="4" fill="#E8F8FF" stroke="#10374C" stroke-width="2"/></svg>',
 apple:'<svg viewBox="0 0 48 48" fill="none" aria-hidden="true"><rect x="4" y="4" width="40" height="40" rx="10" fill="#B5E4B8"/><path d="M15 4v40M4 28h40" stroke="#F8FAFC" stroke-width="6"/><path d="M5 38 43 10" stroke="#FBBF24" stroke-width="5"/><circle cx="27" cy="24" r="11" fill="#2784EE" stroke="#F8FAFC" stroke-width="2"/><path d="m27 16 5 14-5-3-5 3 5-14Z" fill="#fff"/></svg>'
};
function choose(address,source,request,arrival){if(!address)return;active?.close();const d=document.createElement('dialog');d.className='liluc-gps51 gps53-selector';d.setAttribute('aria-labelledby','lilucGPS51Title');d.innerHTML='<div class="gps51-head"><h3 id="lilucGPS51Title">Navegar con</h3><button class="gps51-cancel" type="button" aria-label="Cerrar selector">×</button></div><div class="gps51-destination"><span aria-hidden="true">⌖</span><p class="gps51-address"></p></div><div class="gps51-list"></div><label class="gps51-remember"><input type="checkbox" checked><span>Guardar como favorito</span></label>';
 d.querySelector('.gps51-address').textContent=address;
 const list=d.querySelector('.gps51-list'),saved=pref(),selected=saved||'dami',remember=d.querySelector('input');
 for(const [id,p] of Object.entries(providers)){
  const b=document.createElement('button');b.type='button';b.className='gps51-option';b.dataset.provider=id;b.dataset.favorite=String(selected===id);
  b.setAttribute('aria-label',p.label+(selected===id?(saved?', favorito':', predeterminado'):''));
  const pic=document.createElement('span');pic.className='gps51-icon';pic.innerHTML=art[id];
  const copy=document.createElement('span');copy.className='gps53-copy';
  const name=document.createElement('span');name.className='gps51-name';name.textContent=p.label;copy.append(name);
  if(id==='dami'){const desc=document.createElement('span');desc.className='gps53-desc';desc.textContent='Ruta integrada';copy.append(desc)}
  b.append(pic,copy);
  if(selected===id){const mark=document.createElement('span');mark.className='gps51-mark';mark.setAttribute('aria-hidden','true');mark.textContent='✓';b.append(mark)}
  if(id==='dami'){const arrow=document.createElement('span');arrow.className='gps53-arrow';arrow.setAttribute('aria-hidden','true');arrow.textContent='›';b.append(arrow)}
  b.onclick=()=>{if(remember.checked)save(id);d.close();open(id,address,source,request,arrival)};
  if(id==='google'){const label=document.createElement('span');label.className='gps53-external-label';label.textContent='Otros navegadores';list.append(label)}
  list.append(b)
 }
 d.querySelector('.gps51-cancel').onclick=()=>d.close();
 d.addEventListener('click',e=>{if(e.target===d){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close()}});
 d.addEventListener('close',()=>{if(active===d)active=null;d.remove();if(source?.isConnected)source.focus({preventScroll:true})},{once:true});
 document.body.append(d);active=d;d.showModal();
}

function preview(address,source,request,arrival){
 active?.close();
 const d=document.createElement('dialog');d.className='liluc-gps51 dami52 dami53 dami54';d.setAttribute('aria-labelledby','dami52-title');
 d.innerHTML=`<div class="gps51-head"><div class="dami53-brand"><span class="dami53-brand-icon"></span><h3 id="dami52-title">DaMi GPS</h3></div><button class="gps51-cancel" type="button" aria-label="Cerrar DaMi GPS">×</button></div>
 <div class="dami53-destination"><span class="dami53-pin" aria-hidden="true">⌖</span><div><p class="dami52-sub">Destino</p><p class="dami52-address"></p></div></div>
 <p class="dami52-note">Consulta la ruta antes de salir. Para conducir, elige otro navegador.</p>
 <div class="dami52-results" hidden>
   <div class="dami54-maparea"><div class="dami54-mapscroll" tabindex="0" aria-label="Mapa de la ruta. Desliza para explorar al ampliar."><img class="dami52-map" alt="Mapa de la ruta calculada, origen A y destino B" draggable="false"></div><div class="dami54-mapbuttons"><button type="button" class="dami54-plus" aria-label="Ampliar mapa">+</button><button type="button" class="dami54-minus" aria-label="Reducir mapa">−</button><button type="button" class="dami54-fit" aria-label="Ver ruta completa">⌖</button><button type="button" class="dami54-max" aria-label="Mapa a pantalla completa" aria-pressed="false">⛶</button></div></div>
   <div class="dami54-credits">© Mapbox · © OpenStreetMap <span>Vista previa</span></div>
   <div class="dami52-metrics"><span><small>Distancia</small><strong data-metric="distance"></strong></span><span><small>Tiempo</small><strong data-metric="duration"></strong></span><span><small>Llegada est.</small><strong data-metric="eta"></strong></span></div>
   <p class="dami52-resolved"></p>
   <section class="dami54-review" hidden aria-label="Revisar indicaciones del recorrido"><div class="dami54-stephead"><strong>Indicaciones</strong><small class="dami54-counter"></small></div><div class="dami54-step" aria-live="polite"><span class="dami54-turn" aria-hidden="true"></span><div><strong class="dami54-instruction"></strong><small class="dami54-stepdist"></small></div></div><div class="dami54-stepbuttons"><button type="button" class="dami54-prev" aria-label="Indicación anterior">‹</button><button type="button" class="dami54-voice">Escuchar</button><button type="button" class="dami54-next" aria-label="Siguiente indicación">›</button></div></section>
   <details><summary>Ver todo el recorrido</summary><ol></ol></details><p class="dami52-quota"></p>
 </div><p class="dami52-status" role="status" aria-live="polite"></p>
 <div class="dami53-actions"><button class="dami52-route" type="button"><span class="dami53-action-icon" aria-hidden="true">➤</span><span class="dami53-action-label">Calcular ruta</span><span class="dami53-chevron" aria-hidden="true">›</span></button><button class="dami52-alt" type="button"><span class="dami53-apps-icon" aria-hidden="true"></span><span>Otros navegadores</span><span class="dami53-chevron" aria-hidden="true">›</span></button><button class="dami54-arrival" type="button" hidden><span aria-hidden="true">✓</span><span>Confirmar llegada</span><span class="dami53-chevron" aria-hidden="true">›</span></button></div>`;
 const q=x=>d.querySelector(x);
 q('.dami52-address').textContent=address;
 q('.dami53-brand-icon').innerHTML=art.dami;
 const act=q('.dami52-route'),status=q('.dami52-status'),results=q('.dami52-results'),map=q('.dami52-map'),mapScroll=q('.dami54-mapscroll'),review=q('.dami54-review');
 const actor=window.proId;let busy=false,alive=true,zoom=1,routeSteps=[],stepIndex=0,utterance=null;
 const current=()=>alive&&d.open&&window.proRole==='worker'&&window.proId===actor;
 const fmtDist=m=>m>=1000?(m/1000).toLocaleString('es-ES',{maximumFractionDigits:1})+' km':Math.round(m)+' m';
 const voice=q('.dami54-voice'),previous=q('.dami54-prev'),next=q('.dami54-next'),arrivalBtn=q('.dami54-arrival');
 const voiceAvailable=typeof window.SpeechSynthesisUtterance==='function'&&!!window.speechSynthesis;
 voice.disabled=!voiceAvailable;if(!voiceAvailable)voice.textContent='Voz no disponible';
 function stopVoice(){if(utterance){utterance.onend=null;utterance.onerror=null;window.speechSynthesis.cancel();utterance=null;voice.textContent='Escuchar'}}
 function setZoom(z){const old=zoom;zoom=Math.max(1,Math.min(3,z));const cx=(mapScroll.scrollLeft+mapScroll.clientWidth/2)/old,cy=(mapScroll.scrollTop+mapScroll.clientHeight/2)/old;map.style.width=(zoom*100)+'%';mapScroll.dataset.zoomed=String(zoom>1);q('.dami54-plus').disabled=zoom>=3;q('.dami54-minus').disabled=zoom<=1;if(zoom===1){mapScroll.scrollLeft=0;mapScroll.scrollTop=0}else{mapScroll.scrollLeft=Math.max(0,cx*zoom-mapScroll.clientWidth/2);mapScroll.scrollTop=Math.max(0,cy*zoom-mapScroll.clientHeight/2)}}
 q('.dami54-plus').onclick=()=>setZoom(zoom+.5);q('.dami54-minus').onclick=()=>setZoom(zoom-.5);q('.dami54-fit').onclick=()=>setZoom(1);
 const maximize=q('.dami54-max');
 maximize.onclick=()=>{const expanded=d.classList.toggle('dami54-maponly');maximize.setAttribute('aria-pressed',String(expanded));maximize.setAttribute('aria-label',expanded?'Volver al resumen':'Mapa a pantalla completa');maximize.textContent=expanded?'↙':'⛶';setZoom(1);d.scrollTop=0};
 function turnIcon(t){const s=t.toLowerCase();if(/llegado|destino/.test(s))return '⚑';if(/cambio de sentido/.test(s))return '↶';if(/rotonda/.test(s))return '⟳';if(/izquierda/.test(s))return '←';if(/derecha/.test(s))return '→';return '↑'}
 function showStep(i){stopVoice();stepIndex=Math.max(0,Math.min(routeSteps.length-1,i));const s=routeSteps[stepIndex];if(!s)return;q('.dami54-counter').textContent=(stepIndex+1)+' / '+routeSteps.length;q('.dami54-turn').textContent=turnIcon(s.instruction);q('.dami54-instruction').textContent=s.instruction;q('.dami54-stepdist').textContent='Tramo: '+fmtDist(s.distance);previous.disabled=stepIndex===0;next.disabled=stepIndex===routeSteps.length-1}
 previous.onclick=()=>showStep(stepIndex-1);next.onclick=()=>showStep(stepIndex+1);
 voice.onclick=()=>{if(!current()||!voiceAvailable||!routeSteps[stepIndex])return;if(utterance){stopVoice();return}const s=routeSteps[stepIndex];const u=new window.SpeechSynthesisUtterance(s.instruction);u.lang='es-ES';utterance=u;voice.textContent='Detener';u.onend=u.onerror=()=>{if(utterance===u){utterance=null;voice.textContent='Escuchar'}};try{window.speechSynthesis.speak(u)}catch{stopVoice();status.textContent='No se pudo reproducir la indicación.'}};
 q('.gps51-cancel').onclick=()=>d.close();
 q('.dami52-alt').onclick=()=>{d.close();choose(address,source,request,arrival)};
 arrivalBtn.onclick=()=>{if(!current())return;const control=arrival?.();if(!control||!control.isConnected||control.disabled){status.textContent='La llegada no está disponible. Actualiza el servicio.';return}if(!window.confirm('¿Ya estás en el domicilio del cliente? Se registrará la llegada.'))return;d.close();control.click()};
 d.addEventListener('close',()=>{alive=false;stopVoice();map.removeAttribute('src');d.remove();if(active===d)active=null;if(source?.isConnected)source.focus({preventScroll:true})},{once:true});
 act.onclick=async()=>{
  if(busy||!current())return;
  if(typeof request!=='function'){status.textContent='DaMi no está disponible para este servicio.';return}
  if(!navigator.geolocation){status.textContent='Este navegador no permite utilizar el GPS.';return}
  stopVoice();busy=true;act.disabled=true;act.setAttribute('aria-busy','true');results.hidden=true;arrivalBtn.hidden=true;map.removeAttribute('src');status.textContent='Obteniendo tu ubicación…';
  try{
   const position=await new Promise((resolve,reject)=>navigator.geolocation.getCurrentPosition(resolve,reject,{enableHighAccuracy:true,maximumAge:0,timeout:12000}));
   if(!current())return;
   status.textContent='Calculando el recorrido…';
   const {data,error}=await request([position.coords.longitude,position.coords.latitude]);
   if(!current())return;
   if(error){let message='No se pudo consultar DaMi. Puedes utilizar otro navegador.';try{const body=await error.context?.json();if(typeof body?.error==='string')message=body.error.slice(0,250)}catch{}throw Error(message)}
   if(!data||!Number.isFinite(data.distance)||data.distance<0||!Number.isFinite(data.duration)||data.duration<0||!['image/png','image/jpeg'].includes(data.map?.type)||typeof data.map?.data!=='string')throw Error('La respuesta de DaMi no contiene una ruta válida.');
   q('[data-metric="distance"]').textContent=fmtDist(data.distance);
   q('[data-metric="duration"]').textContent=Math.max(1,Math.ceil(data.duration/60))+' min';
   q('[data-metric="eta"]').textContent=new Date(Date.now()+data.duration*1000).toLocaleTimeString('es-ES',{hour:'2-digit',minute:'2-digit',timeZone:'Europe/Madrid'});
   q('.dami52-resolved').textContent=(data.destination||address)+(data.precise?'':' · Destino aproximado: confirma calle y número antes de salir.');
   q('.dami52-resolved').dataset.approximate=String(!data.precise);
   map.src='data:'+data.map.type+';base64,'+data.map.data;
   routeSteps=(Array.isArray(data.steps)?data.steps:[]).filter(s=>s&&typeof s.instruction==='string'&&Number.isFinite(s.distance)&&s.distance>=0).slice(0,150);
   const steps=q('ol');steps.replaceChildren();
   for(const step of routeSteps){const li=document.createElement('li');li.textContent=step.instruction+' · '+fmtDist(step.distance);steps.append(li)}
   review.hidden=!routeSteps.length;showStep(0);q('details').open=false;
   q('.dami52-quota').textContent='Consultas piloto restantes: '+data.remaining;
   results.hidden=false;d.classList.add('dami54-expanded');setZoom(1);d.scrollTop=0;
   const control=arrival?.();arrivalBtn.hidden=!control||!control.isConnected||control.disabled;
   status.textContent='';act.querySelector('.dami53-action-label').textContent='Recalcular ruta';
  }catch(e){if(current())status.textContent=e?.code===1?'Permiso de ubicación denegado. Actívalo en tu navegador o elige otro GPS.':e?.code===2?'No se ha podido obtener la ubicación.':e?.code===3?'El GPS tarda demasiado. Inténtalo otra vez.':e instanceof Error?e.message:'No se pudo calcular la ruta.'}
  finally{if(current()){busy=false;act.disabled=false;act.setAttribute('aria-busy','false')}}
 };
 document.body.append(d);active=d;d.showModal();
}

function bind(b,getAddress,request,arrival){let timer=null,from=null,suppressUntil=0;
 const stop=()=>{if(timer!==null)clearTimeout(timer);timer=null;from=null};
 const show=()=>{const a=getAddress();if(a)choose(a,b,request,arrival)};
 b.setAttribute('aria-label','GPS / mapa. Pulsa para navegar; mantén pulsado o usa Mayús F10 para elegir otro navegador');
 b.classList.add('gps51-control');
 b.addEventListener('pointerdown',e=>{stop();if(e.button!==0||!e.isPrimary)return;suppressUntil=0;from={x:e.clientX,y:e.clientY};timer=setTimeout(()=>{timer=null;from=null;suppressUntil=Date.now()+1000;show()},550)});
 b.addEventListener('pointermove',e=>{if(from&&Math.hypot(e.clientX-from.x,e.clientY-from.y)>12)stop()});
 for(const type of ['pointerup','pointercancel','pointerleave','lostpointercapture'])b.addEventListener(type,stop);
 b.addEventListener('contextmenu',e=>{e.preventDefault();stop();if(Date.now()<suppressUntil)return;suppressUntil=Date.now()+1000;show()});
 b.addEventListener('keydown',e=>{if((e.shiftKey&&e.key==='F10')||e.key==='ContextMenu'){e.preventDefault();show()}});
 b.addEventListener('click',e=>{if(Date.now()<suppressUntil){e.preventDefault();e.stopPropagation();return}const a=getAddress();if(!a)return;const p=pref()||'dami';open(p,a,b,request,arrival)});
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
const polish53=document.createElement('style');polish53.textContent=`
/* V53 – strong primary action, compact app choices, generous mobile targets. */
.liluc-gps51.gps53-selector,.liluc-gps51.dami53{
 background:#142231;color:#eaf3fb;border-color:#435b70;
 padding:17px;border-radius:20px;bottom:max(10px,env(safe-area-inset-bottom));box-shadow:0 18px 56px #050e1ac9
}
.gps53-selector .gps51-head,.dami53 .gps51-head{margin-bottom:10px}
.gps53-selector .gps51-head h3,.dami53 .gps51-head h3{font-size:20px;letter-spacing:-.4px;font-weight:780}
.gps53-selector .gps51-cancel,.dami53 .gps51-cancel{width:44px;height:44px;min-width:44px;min-height:44px;background:#23384b;border:1px solid #3c5267;color:#dceaf5;font-size:26px;box-shadow:none}
.gps53-selector .gps51-destination{align-items:center;margin:0 0 15px;padding:8px 11px;background:#101e2b;border:1px solid #31495f;border-radius:10px}
.gps53-selector .gps51-address{font-size:14px;color:#d5e4f0;font-weight:600;min-width:0}
.gps53-selector .gps51-list{grid-template-columns:repeat(3,minmax(0,1fr));gap:7px;margin:0 0 10px}
.gps53-selector .gps51-option{min-height:83px;padding:9px 3px 8px;gap:6px;border-radius:12px;background:#203246;border:1px solid #3e566c;box-shadow:none}
.gps53-selector .gps51-option[data-favorite="true"]{border:1px solid #8bc6f4;background:#203e58}
.gps53-selector .gps51-option[data-provider="dami"]{grid-column:1/-1;flex-direction:row;align-items:center;justify-content:flex-start;gap:11px;text-align:left;min-height:75px;padding:11px 12px;border:1px solid #6ab5ee;background:linear-gradient(115deg,#154d7c,#1c4268);border-radius:13px}
.gps53-selector .gps51-option[data-provider="dami"][data-favorite="true"]{border:2px solid #9ed5ff;padding:10px 11px}
.gps53-selector .gps51-option:active{transform:scale(.985);filter:brightness(1.13)}
.gps53-selector .gps53-copy{display:grid;gap:3px;min-width:0;text-align:center}
.gps53-selector .gps51-option[data-provider="dami"] .gps53-copy{flex:1;text-align:left}
.gps53-selector .gps51-name{font-size:12px;line-height:1.15;font-weight:730}
.gps53-selector [data-provider="dami"] .gps51-name{font-size:17px;letter-spacing:-.15px;color:white}
.gps53-selector .gps53-desc{font-size:12px;color:#c0d9eb;font-weight:520;line-height:1.2}
.gps53-selector .gps51-icon{width:36px;height:36px;border-radius:9px;background:#14283a}
.gps53-selector .gps51-icon svg{width:30px;height:30px}
.gps53-selector [data-provider="dami"] .gps51-icon{width:46px;height:46px;border-radius:12px;background:#123654}
.gps53-selector [data-provider="dami"] .gps51-icon svg{width:36px;height:36px}
.gps53-selector .gps51-mark{width:17px;height:17px;right:4px;top:4px;font-size:11px;background:#9bd7ff;color:#13314a;box-shadow:0 0 0 1px #0e324f}
.gps53-selector [data-provider="dami"] .gps51-mark{position:static;flex:none;width:21px;height:21px;font-size:13px}
.gps53-selector .gps53-arrow{font-size:27px;color:#c9e6ff;line-height:1;flex:none}
.gps53-selector .gps53-external-label{grid-column:1/-1;font-size:12px;font-weight:650;color:#b5c6d6;padding:6px 1px 1px}
.gps53-selector .gps51-remember{border-top:1px solid #304658;padding:10px 0 0;margin-top:12px;font-size:13px;min-height:43px}
.dami53 .dami53-brand{display:flex;align-items:center;gap:10px;min-width:0}
.dami53 .dami53-brand-icon{width:41px;height:41px;flex:none;background:#1d466c;border:1px solid #467aab;border-radius:11px;display:grid;place-items:center}
.dami53 .dami53-brand-icon svg{width:29px;height:29px;display:block}
.dami53 .dami53-destination{display:flex;align-items:center;gap:12px;padding:11px;margin:12px 0 10px;border:1px solid #405a70;background:#101e2c;border-radius:12px}
.dami53 .dami53-destination>div{min-width:0}
.dami53 .dami53-pin{color:#8cd0ff;font-size:27px;line-height:1;flex:none}
.dami53 .dami52-sub{margin:0 0 3px;font-size:11px;color:#a6bed1;font-weight:650}
.dami53 .dami52-address{margin:0;font-size:16px;line-height:1.3;letter-spacing:-.1px;font-weight:740}
.dami53 .dami52-note{font-size:12px;line-height:1.45;margin:10px 1px 13px;color:#bacbdb}
.dami53 .dami52-status:empty{display:none}
.dami53 .dami52-status{border-left:3px solid #81b9e8;padding:8px 10px;background:#1c3143;border-radius:6px;margin:10px 0;color:#e1effa}
.dami53 .dami53-actions{display:grid;gap:8px;margin-top:11px}
.dami53 .dami53-actions button{display:grid;grid-template-columns:25px minmax(0,1fr) 16px;align-items:center;gap:9px;text-align:left;margin:0;padding:13px 15px;min-height:54px;border-radius:11px;font-size:15px;line-height:1.3;font-weight:740;box-shadow:none}
.dami53 .dami52-route{background:#1b6cae;border:1px solid #71baf3;color:#fff}
.dami53 .dami52-alt{background:#1f3345;border:1px solid #506b80;color:#dae9f5}
.dami53 .dami53-action-icon{display:block;color:#e6f4ff;font-size:22px;transform:rotate(-35deg);text-align:center;line-height:1}
.dami53 .dami53-chevron{font-size:24px;color:#b9daf5;line-height:1;text-align:right}
.dami53 .dami53-apps-icon{display:block;width:19px;height:19px;position:relative;margin:0 auto}
.dami53 .dami53-apps-icon:before{content:'';position:absolute;left:1px;top:1px;width:7px;height:7px;border-radius:2px;background:#b9d8ee;box-shadow:10px 0 #b9d8ee,0 10px #b9d8ee,10px 10px #b9d8ee}
.dami53 .dami53-actions button:active{filter:brightness(1.15)}
.dami53 .dami52-route[aria-busy="true"] .dami53-action-icon{transform:none;font-size:0;width:18px;height:18px;border:2px solid #b5d7ee;border-right-color:transparent;border-radius:50%;animation:dami53-spin 1s linear infinite}
@keyframes dami53-spin{to{transform:rotate(360deg)}}
@media(prefers-reduced-motion:reduce){.dami53 .dami52-route[aria-busy="true"] .dami53-action-icon{animation:none}}
@media(max-width:350px){.liluc-gps51.gps53-selector,.liluc-gps51.dami53{padding:12px}.gps53-selector .gps51-list{gap:5px}.gps53-selector .gps51-name{font-size:11px}.gps53-selector .gps51-option{min-height:78px}.gps53-selector [data-provider="dami"] .gps51-name{font-size:16px}.dami53 .dami53-actions button{padding:11px;font-size:14px}}
`;document.head.append(polish53);
const dami54Style=document.createElement('style');dami54Style.textContent=`
.dami54 [hidden]{display:none!important}
.liluc-gps51.dami54-expanded{inset:0;margin:0;width:100%;max-width:none;height:100dvh;max-height:100dvh;box-sizing:border-box;border:0;border-radius:0;padding: max(12px,env(safe-area-inset-top)) max(12px,env(safe-area-inset-right)) max(20px,env(safe-area-inset-bottom)) max(12px,env(safe-area-inset-left));overflow:auto;overscroll-behavior:contain}
.dami54-expanded .gps51-head{margin-bottom:8px}
.dami54-expanded .dami53-destination{margin:0;padding:8px 10px}
.dami54-expanded .dami52-note{margin:7px 0 10px}
.dami54 .dami54-maparea{position:relative;border:1px solid #526c81;border-radius:13px;overflow:hidden;background:#e6e9e9}
.dami54 .dami54-mapscroll{width:100%;height:auto;max-height:48dvh;overflow:auto;overscroll-behavior:contain;touch-action:pan-x pan-y;scrollbar-width:thin}
.dami54 .dami52-map{display:block;width:100%;height:auto;max-width:none!important;max-height:none!important;margin:0!important;border:0!important;border-radius:0!important}
.dami54 .dami54-mapscroll:not([data-zoomed="true"]) .dami52-map{max-height:48dvh!important;object-fit:contain}
.dami54.dami54-maponly .dami54-mapscroll{height:calc(100dvh - 112px);max-height:none}
.dami54.dami54-maponly .dami54-mapscroll:not([data-zoomed="true"]) .dami52-map{height:100%;max-height:none!important;object-fit:contain}
.dami54.dami54-maponly .dami52-results>:not(.dami54-maparea):not(.dami54-credits),.dami54.dami54-maponly>.dami53-destination,.dami54.dami54-maponly>.dami52-note,.dami54.dami54-maponly>.dami53-actions,.dami54.dami54-maponly>.dami52-status{display:none!important}
.dami54 .dami54-mapbuttons{position:absolute;top:8px;right:8px;display:grid;gap:6px}
.dami54 .dami54-mapbuttons button{background:#142c41;color:#f2faff;min-width:42px;width:42px;height:42px;min-height:42px;padding:0;border-radius:10px;border:1px solid #6889a1;font-size:23px;line-height:1;box-shadow:0 2px 6px #0004}
.dami54 button:disabled{opacity:.55}
.dami54 .dami54-credits{display:flex;justify-content:space-between;margin:5px 1px 9px;color:#b9cddd;font-size:10px;gap:5px}
.dami54 .dami52-metrics{margin:8px 0;gap:6px}
.dami54 .dami52-metrics span{padding:9px 5px;text-align:center;border-radius:11px;background:#1e3448}
.dami54 .dami52-metrics strong{font-size:clamp(16px,5vw,24px);white-space:nowrap;line-height:1.15;font-variant-numeric:tabular-nums}
.dami54 .dami52-metrics small{font-size:11px;white-space:nowrap}
.dami54 .dami52-resolved{margin:7px 0;font-size:12px;color:#bfcddd}
.dami54 .dami52-resolved[data-approximate="true"]{border:1px solid #997a42;border-radius:9px;background:#42361f;color:#ffe0a6;padding:8px 10px}
.dami54 .dami54-review{border:1px solid #4a6780;background:#1b3043;border-radius:13px;padding:11px;margin:9px 0}
.dami54 .dami54-stephead{display:flex;justify-content:space-between;align-items:center;color:#e3effa;font-size:13px}
.dami54 .dami54-stephead small{color:#b4cfe4}
.dami54 .dami54-step{display:flex;align-items:center;gap:12px;padding:12px 0;min-height:60px}
.dami54 .dami54-turn{width:54px;height:54px;display:grid;place-items:center;flex:none;border-radius:12px;background:#134c79;color:#e9f8ff;font-size:36px;font-weight:700}
.dami54 .dami54-instruction{display:block;font-size:15px;line-height:1.3;overflow-wrap:anywhere}
.dami54 .dami54-stepdist{display:block;color:#a8c6df;margin-top:4px;font-size:12px}
.dami54 .dami54-stepbuttons{display:grid;grid-template-columns:48px 1fr 48px;gap:7px}
.dami54 .dami54-stepbuttons button{min-height:44px;background:#253e53;border:1px solid #54738b;border-radius:9px;font-weight:700}
.dami54 .dami54-prev,.dami54 .dami54-next{font-size:24px}
.dami54 .dami52-quota{font-size:11px;color:#a5bdd0;margin:8px 0}
.dami54 .dami54-arrival{background:#164f42;border:1px solid #67bf9c;color:#e6fff6}
@media(min-width:650px){.dami54-expanded>*{max-width:760px;margin-left:auto!important;margin-right:auto!important}.dami54 .dami54-mapscroll{max-height:52dvh}}
`;document.head.append(dami54Style);
window.lilucGPS51=Object.freeze({bind});
})();
