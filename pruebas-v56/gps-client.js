/* DaMi GPS V56: vector street map, local GPS tracking and shared protected quota. */
(()=>{
'use strict';
const normalizeAddress=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const invalidAddress=s=>/\b(?:fictici[oa]s?|no acudir|no visitar|sin direccion|direccion de prueba|pendiente|por determinar|dummy|test)\b/.test(normalizeAddress(s));
let sdkPromise=null;
function loadStreetSDK(){
 if(window.mapboxgl)return Promise.resolve(window.mapboxgl);
 if(sdkPromise)return sdkPromise;
 sdkPromise=new Promise((resolve,reject)=>{
  const css=document.createElement('link');css.rel='stylesheet';css.href='https://api.mapbox.com/mapbox-gl-js/v3.37.0/mapbox-gl.css';document.head.append(css);
  const script=document.createElement('script');script.src='https://api.mapbox.com/mapbox-gl-js/v3.37.0/mapbox-gl.js';script.async=true;
  const timer=setTimeout(()=>reject(Error('Tiempo agotado al cargar Mapbox GL')),12000);
  script.onload=()=>{clearTimeout(timer);window.mapboxgl?resolve(window.mapboxgl):reject(Error('Motor de calles no disponible'))};
  script.onerror=()=>{clearTimeout(timer);reject(Error('No se pudo cargar el mapa de calles'))};
  document.head.append(script);
 });return sdkPromise
}
const key='liluc-gps-preference51';
const providers={
 dami:{label:'DaMi GPS',desc:'Vista previa integrada'},
 google:{label:'Google Maps',desc:'Navegación por carretera',url:a=>'https://www.google.com/maps/dir/?api=1&destination='+encodeURIComponent(a)+'&travelmode=driving&dir_action=navigate'},
 waze:{label:'Waze',desc:'Navegación por carretera y tráfico',url:a=>'https://waze.com/ul?q='+encodeURIComponent(a)+'&navigate=yes&utm_source=liluc'},
 apple:{label:'Apple Maps',desc:'En iPhone o web compatible',url:a=>'https://maps.apple.com/?daddr='+encodeURIComponent(a)+'&dirflg=d'}
};
function pref(){try{const p=localStorage.getItem(key);return Object.hasOwn(providers,p)?p:null}catch{return null}}
function save(p){try{if(p)localStorage.setItem(key,p);else localStorage.removeItem(key)}catch{}}
function open(p,a,source,request,arrival){if(!Object.hasOwn(providers,p)||!a)return;if(invalidAddress(a)){preview(a,source,request,arrival);return}if(p==='dami'){preview(a,source,request,arrival);return;}const link=document.createElement('a');link.href=providers[p].url(a);link.target='_blank';link.rel='noopener noreferrer';document.body.append(link);link.click();link.remove()}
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
 const d=document.createElement('dialog');d.className='liluc-gps51 dami52 dami53 dami55 dami56';d.setAttribute('aria-labelledby','dami52-title');
 d.innerHTML=`<div class="gps51-head"><div class="dami53-brand"><span class="dami53-brand-icon"></span><div><h3 id="dami52-title">DaMi GPS</h3><span class="d55-subtitle">Piloto · usa otro GPS al conducir</span></div></div><button class="gps51-cancel" type="button" aria-label="Cerrar DaMi GPS">×</button></div>
 <div class="dami53-destination"><span class="dami53-pin" aria-hidden="true">⌖</span><div><p class="dami52-sub">Destino</p><p class="dami52-address"></p></div></div>
 <p class="dami52-note">Consulta la ruta antes de salir. Para conducir, utiliza otro navegador.</p>
 <div class="dami52-results" hidden>
  <div class="d55-maneuver"><span class="dami54-turn" aria-hidden="true">↑</span><div class="d55-stepcopy"><small class="dami54-counter"></small><strong class="dami54-instruction"></strong><small class="dami54-stepdist"></small></div><button class="dami54-voice d55-square" type="button" aria-label="Escuchar indicación"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 9h4l5-4v14l-5-4H3z"/><path d="M16 9a4 4 0 0 1 0 6M19 6a8 8 0 0 1 0 12"/></svg></button></div>
  <div class="d55-maparea"><div class="d56-vector" hidden aria-label="Mapa interactivo de calles"></div><div class="d55-mapscroll" tabindex="0" aria-label="Mapa de ruta. Desliza para explorar."><div class="d55-mapstage"><img class="dami52-map" alt="Mapa de la ruta calculada" draggable="false"><span class="d55-marker" hidden aria-label="Tu posición GPS"><svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 3 28 28 16 22 4 28Z" fill="#2496f1" stroke="#fff" stroke-width="2.5" stroke-linejoin="round"/></svg></span></div></div>
   <div class="d55-mapcontrols"><button type="button" class="d56-tilt d55-square" hidden aria-label="Cambiar a vista 2D">2D</button><button type="button" class="dami54-plus d55-square" aria-label="Ampliar mapa">+</button><button type="button" class="dami54-minus d55-square" aria-label="Reducir mapa">−</button><button type="button" class="dami54-fit d55-square" aria-label="Ver ruta completa">⛶</button><button type="button" class="d55-center d55-square" aria-label="Centrar mi ubicación">⌖</button></div>
   <div class="d55-mapbadge" role="status">Vista previa</div>
  </div>
  <div class="d55-credits"><span>© Mapbox · © OpenStreetMap</span><span><span class="d56-mapmode">Vista previa</span> <span class="d55-accuracy"></span></span></div>
  <div class="d55-footer"><div class="dami52-metrics"><span><small>Llegada est.</small><strong data-metric="eta"></strong></span><span><small>Tiempo</small><strong data-metric="duration"></strong></span><span><small>Distancia</small><strong data-metric="distance"></strong></span></div>
   <p class="dami52-resolved"></p>
   <div class="d55-mainactions"><button type="button" class="d55-track">Seguir mi posición</button><button type="button" class="d55-more" aria-label="Opciones de ruta" aria-expanded="false"><svg width="26" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg></button></div>
  </div>
 </div>
 <p class="dami52-status" role="status" aria-live="polite"></p>
 <div class="dami53-actions"><button class="dami52-route" type="button"><span class="dami53-action-icon" aria-hidden="true">➤</span><span class="dami53-action-label">Calcular ruta</span><span class="dami53-chevron" aria-hidden="true">›</span></button><button class="dami52-alt" type="button"><span class="dami53-apps-icon" aria-hidden="true"></span><span>Otros navegadores</span><span class="dami53-chevron" aria-hidden="true">›</span></button></div>
 <section class="d55-menu" hidden aria-label="Opciones de ruta"><div class="d55-menuhead"><strong>Opciones de ruta</strong><button class="d55-menuclose d55-square" type="button" aria-label="Cerrar opciones">×</button></div>
 <div class="d55-review"><button class="dami54-prev" type="button" aria-label="Indicación anterior">‹</button><span>Revisar indicaciones</span><button class="dami54-next" type="button" aria-label="Siguiente indicación">›</button></div>
 <details><summary>Ver todo el recorrido</summary><ol></ol></details>
 <label class="d55-setting"><span>Voz en seguimiento <small>Experimental · solo con DaMi abierto</small></span><input type="checkbox" class="d55-autovoice"></label>
 <label class="d55-setting"><span>Recalcular si me desvío <small>Máximo 1 consulta adicional por sesión</small></span><input type="checkbox" class="d55-autoreroute"></label>
 <p class="dami52-quota"></p>
 <button type="button" class="d55-recalc">Recalcular ruta</button>
 <button type="button" class="d55-other">Otros navegadores</button>
 <button type="button" class="dami54-arrival" hidden>Confirmar llegada</button>
 <p class="d55-legal">Piloto: posición y progreso estimados; no es navegación en marcha. Para conducir usa otro GPS.</p></section>`;
 const q=x=>d.querySelector(x);
 q('.dami52-address').textContent=address;q('.dami53-brand-icon').innerHTML=art.dami;
 const act=q('.dami52-route'),status=q('.dami52-status'),results=q('.dami52-results'),map=q('.dami52-map'),scroll=q('.d55-mapscroll'),stage=q('.d55-mapstage'),marker=q('.d55-marker'),badge=q('.d55-mapbadge'),track=q('.d55-track'),menu=q('.d55-menu'),more=q('.d55-more'),voice=q('.dami54-voice'),previous=q('.dami54-prev'),next=q('.dami54-next'),arrivalBtn=q('.dami54-arrival'),recalc=q('.d55-recalc'),auto=q('.d55-autoreroute'),autoVoice=q('.d55-autovoice');
 const actor=window.proId;let alive=true,busy=false,route=null,routeSteps=[],segments=[],totalLength=0,stepIndex=0,utterance=null,zoom=1,last=null,watch=null,watchEpoch=0,tracking=false,follow=false,remaining=0,offSince=0,offCount=0,autoUsed=false,lastCalc=0,progress=0;
 const current=()=>alive&&d.open&&window.proRole==='worker'&&window.proId===actor;
 const fmtDist=m=>m>=1000?(m/1000).toLocaleString('es-ES',{maximumFractionDigits:1})+' km':Math.round(m)+' m';
 const coord=p=>Array.isArray(p)&&p.length===2&&Number.isFinite(p[0])&&Number.isFinite(p[1])&&Math.abs(p[0])<=180&&Math.abs(p[1])<=85.051129;
 const project=p=>{const a=p[1]*Math.PI/180;return[(p[0]+180)/360,(1-Math.asinh(Math.tan(a))/Math.PI)/2]};
 const speakerIcon='<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 9h4l5-4v14l-5-4H3z"/><path d="M16 9a4 4 0 0 1 0 6M19 6a8 8 0 0 1 0 12"/></svg>';
 const voiceAvailable=typeof window.SpeechSynthesisUtterance==='function'&&!!window.speechSynthesis;
 voice.disabled=!voiceAvailable;autoVoice.disabled=!voiceAvailable;
 function stopVoice(){if(utterance){utterance.onend=null;utterance.onerror=null;window.speechSynthesis.cancel();utterance=null;voice.innerHTML=speakerIcon;voice.setAttribute('aria-label','Escuchar indicación')}}
 function speak(){if(!current()||!voiceAvailable||!routeSteps[stepIndex])return;stopVoice();const u=new window.SpeechSynthesisUtterance(routeSteps[stepIndex].instruction);u.lang='es-ES';utterance=u;voice.textContent='■';voice.setAttribute('aria-label','Detener voz');u.onend=u.onerror=()=>{if(utterance===u){utterance=null;voice.innerHTML=speakerIcon;voice.setAttribute('aria-label','Escuchar indicación')}};try{window.speechSynthesis.speak(u)}catch{stopVoice();status.textContent='No se pudo reproducir la indicación.'}}
 voice.onclick=()=>utterance?stopVoice():speak();
 function turnIcon(s){const type=s.type||'',mod=s.modifier||'',instruction=s.instruction.toLowerCase();if(type==='arrive'||/ha llegado/.test(instruction))return '⚑';if(/roundabout|rotary/.test(type)||/rotonda/.test(instruction))return s.exit?'⟳ '+s.exit:'⟳';if(mod==='uturn'||/cambio de sentido/.test(instruction))return '↶';if(mod.includes('left')||/izquierda/.test(instruction))return '←';if(mod.includes('right')||/derecha/.test(instruction))return '→';return '↑'}
 function showStep(i,dist){if(!routeSteps.length){q('.dami54-instruction').textContent='Ruta calculada';q('.dami54-stepdist').textContent='Sin indicaciones disponibles';previous.disabled=true;next.disabled=true;voice.disabled=true;return}voice.disabled=!voiceAvailable;stepIndex=Math.max(0,Math.min(routeSteps.length-1,i));const s=routeSteps[stepIndex];q('.dami54-counter').textContent=(tracking?'Seguimiento · ':'Paso ')+(stepIndex+1)+'/'+routeSteps.length;q('.dami54-turn').textContent=turnIcon(s);q('.dami54-instruction').textContent=s.instruction;q('.dami54-stepdist').textContent=fmtDist(Number.isFinite(dist)?dist:s.distance);previous.disabled=tracking||stepIndex===0;next.disabled=tracking||stepIndex===routeSteps.length-1;}
 previous.onclick=()=>{if(!tracking){stopVoice();showStep(stepIndex-1)}};next.onclick=()=>{if(!tracking){stopVoice();showStep(stepIndex+1)}};
 function metrics(distance,duration){q('[data-metric="distance"]').textContent=fmtDist(Math.max(0,distance));const minutes=Math.ceil(Math.max(0,duration)/60);q('[data-metric="duration"]').textContent=minutes>=60?Math.floor(minutes/60)+' h '+(minutes%60)+' m':minutes+' min';q('[data-metric="eta"]').textContent=new Date(Date.now()+Math.max(0,duration)*1000).toLocaleTimeString('es-ES',{hour:'2-digit',minute:'2-digit',timeZone:'Europe/Madrid'})}
 function toggleMenu(on){menu.hidden=!on;more.setAttribute('aria-expanded',String(on));if(on)q('.d55-menuclose').focus();else more.focus({preventScroll:true})}
 more.onclick=()=>toggleMenu(menu.hidden);q('.d55-menuclose').onclick=()=>toggleMenu(false);
 // Mapbox GL is loaded only after an authorized route returns the dedicated public viewing token.
 const vectorBox=q('.d56-vector'),modeBtn=q('.d56-tilt'),followBtn=q('.d55-center');
 let vector=null,vectorLoaded=false,vectorFailed=false,vectorTimer=null,vehicle=null,destinationMarker=null,tilted=true,vectorGeneration=0;
 function setMapMode(label){q('.d56-mapmode').textContent=label}
 function removeVector(){vectorGeneration++;clearTimeout(vectorTimer);vectorTimer=null;try{vehicle?.remove();destinationMarker?.remove();vector?.remove()}catch{}vehicle=null;destinationMarker=null;vector=null;vectorLoaded=false;vectorBox.hidden=true;scroll.hidden=false;modeBtn.hidden=true}
 function fallbackMap(){if(!alive)return;removeVector();vectorFailed=true;badge.textContent='Mapa estático · sin detalle de calles';setMapMode('Vista previa');setZoom(1);if(tracking){follow=true;setZoom(2)}status.textContent='El mapa de calles no está disponible. Conservamos la ruta de respaldo; usa otro GPS para conducir.'}
 const lineData=()=>({type:'Feature',properties:{},geometry:{type:'LineString',coordinates:route.geometry}});
 function moveVector(localPos,force=false){if(!vectorLoaded||!localPos||!current())return;const p=[localPos.coords.longitude,localPos.coords.latitude];if(!coord(p))return;const c=localPos.coords,h=Number.isFinite(c.heading)&&c.speed>.8?c.heading:null;vehicle?.setLngLat(p);vehicle?.setRotation(h??0);
  if((follow||force)&&(force||!Number.isFinite(c.accuracy)||c.accuracy<=45)){const bearing=h??(force?0:vector.getBearing());vector.easeTo({center:p,zoom:force?16.8:Math.max(14.5,vector.getZoom()),pitch:tilted?48:0,bearing,offset:[0,Math.min(105,vectorBox.clientHeight*.16)],duration:force?650:400,essential:false})}
 }
 function focusVector(){if(!vectorLoaded||!route)return;follow=true;if(last)moveVector(last,true);else moveVector({coords:{longitude:route.origin[0],latitude:route.origin[1]}},true)}
 function overviewVector(){if(!vectorLoaded||!route)return;follow=false;const bounds=new window.mapboxgl.LngLatBounds();for(const p of route.geometry)bounds.extend(p);bounds.extend(route.origin);bounds.extend(route.endpoint);vector.fitBounds(bounds,{padding:{top:55,right:62,bottom:40,left:30},pitch:0,bearing:0,maxZoom:16,duration:600})}
 function updateVector(){if(!vectorLoaded||!route)return;vector.getSource('dami-route')?.setData(lineData());destinationMarker?.setLngLat(route.endpoint);focusVector()}
 async function mountVector(publicToken){
  if(vectorLoaded){updateVector();return}
  if(vector||vectorFailed)return;const generation=++vectorGeneration;
  badge.textContent='Cargando mapa de calles…';
  try{
   const gl=await loadStreetSDK();if(!current()||generation!==vectorGeneration)return;
   if(!gl?.supported?.())throw Error('WebGL no disponible');
   if(typeof publicToken!=='string'||!/^pk\.[A-Za-z0-9._-]{20,1000}$/.test(publicToken))throw Error('Token público no disponible');
   vectorBox.hidden=false;scroll.hidden=true;
   const map=new gl.Map({container:vectorBox,accessToken:publicToken,style:'mapbox://styles/mapbox/navigation-night-v1',center:route.origin,zoom:16.8,pitch:48,bearing:0,projection:'mercator',attributionControl:true,logoPosition:'bottom-left',maxPitch:55,minZoom:3,maxZoom:19,renderWorldCopies:false,cooperativeGestures:false});
   vector=map;
   vectorTimer=setTimeout(()=>{if(current()&&vector===map&&!vectorLoaded)fallbackMap()},15000);
   map.on('error',()=>{if(current()&&vector===map&&!vectorLoaded)fallbackMap()});
   map.on('load',()=>{
    if(!current()||vector!==map)return;clearTimeout(vectorTimer);vectorTimer=null;
    try{
     map.addSource('dami-route',{type:'geojson',data:lineData()});
     map.addLayer({id:'dami-route-edge',type:'line',source:'dami-route',layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':'#112b48','line-width':12,'line-opacity':.95}});
     map.addLayer({id:'dami-route-blue',type:'line',source:'dami-route',layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':'#61bfff','line-width':7,'line-opacity':1}});
     const car=document.createElement('div');car.className='d56-car';car.innerHTML=art.dami;car.setAttribute('aria-label','Posición del operario');
     vehicle=new gl.Marker({element:car,rotationAlignment:'map',pitchAlignment:'viewport'}).setLngLat(route.origin).addTo(map);
     const pin=document.createElement('div');pin.className='d56-end';pin.textContent='●';pin.setAttribute('aria-label','Destino');
     destinationMarker=new gl.Marker({element:pin}).setLngLat(route.endpoint).addTo(map);
     vectorLoaded=true;modeBtn.hidden=false;badge.textContent=tracking?'Posición en directo · piloto':'Mapa de calles · vista previa';setMapMode('Calles');status.textContent='';
     map.on('dragstart',()=>{follow=false});
     map.on('zoomstart',e=>{if(e.originalEvent)follow=false});
     map.on('rotatestart',e=>{if(e.originalEvent)follow=false});
     map.resize();focusVector();q('.dami54-plus').disabled=false;q('.dami54-minus').disabled=false;
    }catch{fallbackMap()}
   });
  }catch{if(current()&&generation===vectorGeneration)fallbackMap()}
 }
 modeBtn.onclick=()=>{if(!vectorLoaded)return;tilted=!tilted;modeBtn.textContent=tilted?'2D':'3D';modeBtn.setAttribute('aria-label',tilted?'Cambiar a vista 2D':'Cambiar a vista 3D');vector.easeTo({pitch:tilted?48:0,duration:350});};
 function locate(p){const c=route?.camera;if(!c||!coord(p))return null;const a=project(p),b=project(c.center),scale=512*2**c.zoom;return[(a[0]-b[0])*scale/c.width+.5,(a[1]-b[1])*scale/c.height+.5]}
 function renderMarker(){if(vectorLoaded){if(last)moveVector(last);return}const p=last&&locate([last.coords.longitude,last.coords.latitude]);const visible=!!p&&p.every(v=>v>=0&&v<=1);marker.hidden=!visible;if(!visible)return;marker.style.left=(p[0]*100)+'%';marker.style.top=(p[1]*100)+'%';const h=last.coords.heading;marker.style.setProperty('--heading',Number.isFinite(h)&&last.coords.speed>0.8?h+'deg':'0deg');if(follow&&zoom>1){scroll.scrollLeft=Math.max(0,p[0]*stage.offsetWidth-scroll.clientWidth/2);scroll.scrollTop=Math.max(0,p[1]*stage.offsetHeight-scroll.clientHeight/2)}}
 function setZoom(z){if(!route)return;zoom=Math.max(1,Math.min(4,z));const w=scroll.clientWidth,h=scroll.clientHeight;if(!w||!h)return;const ratio=route.camera.width/route.camera.height,fit=Math.min(w/ratio,h);stage.style.width=(fit*ratio*zoom)+'px';stage.style.height=(fit*zoom)+'px';stage.style.marginLeft=Math.max(0,(w-fit*ratio*zoom)/2)+'px';stage.style.marginTop=Math.max(0,(h-fit*zoom)/2)+'px';q('.dami54-plus').disabled=zoom>=4;q('.dami54-minus').disabled=zoom<=1;if(zoom===1){scroll.scrollLeft=0;scroll.scrollTop=0}renderMarker()}
 q('.dami54-plus').onclick=()=>{follow=false;if(vectorLoaded)vector.zoomIn();else setZoom(zoom+.5)};q('.dami54-minus').onclick=()=>{follow=false;if(vectorLoaded)vector.zoomOut();else setZoom(zoom-.5)};q('.dami54-fit').onclick=()=>{follow=false;if(vectorLoaded)overviewVector();else setZoom(1)};q('.d55-center').onclick=()=>{follow=true;if(vectorLoaded)focusVector();else setZoom(Math.max(2,zoom))};
 scroll.addEventListener('pointerdown',()=>{follow=false});
 const resize=()=>{if(current()){if(vectorLoaded)vector.resize();else setZoom(zoom)}};window.addEventListener('resize',resize);
 // Project locally into metres and use the closest segment. No location upload during tracking.
 function prepareGeometry(coords){const base=coords[0],lat=base[1]*Math.PI/180,scale=111195*Math.cos(lat);const local=p=>[(p[0]-base[0])*scale,(p[1]-base[1])*111195];let sum=0;segments=[];for(let i=1;i<coords.length;i++){const a=local(coords[i-1]),b=local(coords[i]),dx=b[0]-a[0],dy=b[1]-a[1],length=Math.hypot(dx,dy);if(length>0){segments.push({a,dx,dy,length,start:sum});sum+=length}}totalLength=sum;return local}
 let localPoint=null;
 function closest(p){if(!localPoint||!segments.length)return null;const [x,y]=localPoint(p);let best=null;for(const s of segments){const t=Math.max(0,Math.min(1,((x-s.a[0])*s.dx+(y-s.a[1])*s.dy)/s.length**2)),off=Math.hypot(x-s.a[0]-t*s.dx,y-s.a[1]-t*s.dy),along=s.start+t*s.length;if(!best||off<best.off)best={off,along}}return best}
 function stopTracking(message='Vista previa'){tracking=false;watchEpoch++;if(watch!==null){navigator.geolocation?.clearWatch(watch);watch=null}follow=false;offSince=0;offCount=0;stopVoice();track.textContent='Seguir mi posición';badge.textContent=message==='Vista previa'?(vectorLoaded?'Mapa de calles · vista previa':vectorFailed?'Mapa estático · sin detalle de calles':message):message;q('.d55-accuracy').textContent='';marker.hidden=true;last=null;if(route){metrics(route.distance,route.duration);showStep(0)}}
 function onPosition(pos,epoch){if(epoch!==watchEpoch)return;if(!current()||!tracking||document.hidden){stopTracking();return}if(!route||!coord([pos.coords.longitude,pos.coords.latitude]))return;last=pos;const acc=pos.coords.accuracy;renderMarker();q('.d55-accuracy').textContent=Number.isFinite(acc)?'GPS ±'+Math.round(acc)+' m':'GPS';if(!Number.isFinite(acc)||acc>45){badge.textContent='GPS impreciso';offSince=0;offCount=0;return}const match=closest([pos.coords.longitude,pos.coords.latitude]);if(!match)return;
  if(match.off>Math.max(90,acc*2)){badge.textContent='Fuera de la ruta';if(!offSince)offSince=Date.now();offCount++;if(auto.checked&&!autoUsed&&!busy&&remaining>0&&offCount>=3&&Date.now()-offSince>=15000&&Date.now()-lastCalc>=60000){autoUsed=true;auto.checked=false;auto.disabled=true;calculate(pos,true)}return}
  offSince=0;offCount=0;badge.textContent=vectorFailed?'Posición en directo · mapa estático':'Posición en directo · piloto';progress=Math.max(0,Math.min(route.distance,match.along/Math.max(1,totalLength)*route.distance));let rem=Math.max(0,route.distance-progress);metrics(rem,route.duration*(route.distance?rem/route.distance:0));let sum=0,i=0;for(;i<routeSteps.length-1;i++){sum+=routeSteps[i].distance;if(progress<sum-8)break}const previousIndex=stepIndex;showStep(i,Math.max(0,sum-progress));if(i!==previousIndex&&autoVoice.checked&&i>previousIndex&&i<routeSteps.length-1)speak()
 }
 function startTracking(){if(!current()||!route||!navigator.geolocation?.watchPosition)return;tracking=true;const epoch=++watchEpoch;track.textContent='Detener seguimiento';badge.textContent='Buscando señal GPS';previous.disabled=true;next.disabled=true;follow=true;if(vectorLoaded)focusVector();else if(vectorFailed)setZoom(2);try{watch=navigator.geolocation.watchPosition(p=>onPosition(p,epoch),()=>{if(epoch===watchEpoch){stopTracking('GPS no disponible');status.textContent='No se pudo continuar el seguimiento. Usa otro navegador.'}},{enableHighAccuracy:true,maximumAge:3000,timeout:15000})}catch{stopTracking('GPS no disponible')}}
 track.onclick=()=>{if(tracking)stopTracking();else startTracking()};
 const onVisibility=()=>{if(document.hidden&&tracking)stopTracking('Seguimiento pausado')};const onPageHide=()=>{if(tracking)stopTracking('Seguimiento pausado')};document.addEventListener('visibilitychange',onVisibility);window.addEventListener('pagehide',onPageHide);
 function other(){d.close();choose(address,source,request,arrival)}q('.dami52-alt').onclick=other;q('.d55-other').onclick=other;
 q('.gps51-cancel').onclick=()=>d.close();
 arrivalBtn.onclick=async()=>{if(!current())return;const control=arrival?.();if(!control||!control.isConnected||control.disabled){status.textContent='La llegada no está disponible. Actualiza el servicio.';return}toggleMenu(false);if(!route?.precise||!coord(route.endpoint)){status.textContent='No se puede verificar la llegada: falta una dirección exacta del domicilio.';return}
 arrivalBtn.disabled=true;status.textContent='Comprobando proximidad al domicilio…';
 try{const pos=await new Promise((resolve,reject)=>navigator.geolocation.getCurrentPosition(resolve,reject,{enableHighAccuracy:true,maximumAge:0,timeout:12000}));if(!current())return;const c=pos.coords,p=route.endpoint;const meters=Math.hypot((c.longitude-p[0])*111195*Math.cos(p[1]*Math.PI/180),(c.latitude-p[1])*111195);if(!Number.isFinite(meters)||!Number.isFinite(c.accuracy)||c.accuracy>50||meters>100){status.textContent='Llegada no verificada: necesitas estar a menos de 100 m del domicilio con una buena señal GPS.';return}if(!control.isConnected||control.disabled)return;status.textContent='Cerca del domicilio';if(!window.confirm('¿Ya estás en el domicilio del cliente? Se registrará la llegada.'))return;d.close();control.click()}catch{if(current())status.textContent='No se pudo comprobar la ubicación. Acércate al domicilio e inténtalo de nuevo.'}finally{arrivalBtn.disabled=false}};
 d.addEventListener('close',()=>{alive=false;stopTracking();removeVector();window.removeEventListener('resize',resize);window.removeEventListener('pagehide',onPageHide);document.removeEventListener('visibilitychange',onVisibility);map.removeAttribute('src');d.remove();if(active===d)active=null;if(source?.isConnected)source.focus({preventScroll:true})},{once:true});
 async function calculate(position,automatic=false){
  if(busy||!current())return;if(invalidAddress(address)){status.textContent='Dirección ficticia o pendiente. No se puede iniciar una ruta.';return}if(typeof request!=='function'||!navigator.geolocation){status.textContent='DaMi no está disponible para este servicio.';return}
  busy=true;act.disabled=true;recalc.disabled=true;act.setAttribute('aria-busy','true');status.textContent=position?'Recalculando…':'Obteniendo tu ubicación…';stopVoice();if(!automatic&&tracking)stopTracking();
  try{
   if(!route){status.textContent='Comprobando mapa de calles…';const config=await request(null,null,'config');if(!current())return;if(config.error){let msg='No se pudo comprobar el mapa de calles.';try{const e=await config.error.context?.json();if(typeof e?.error==='string')msg=e.error.slice(0,250)}catch{}throw Error(msg)}if(!config.data?.ready)throw Error('Falta activar la clave pública de visualización de Mapbox. No se ha gastado ninguna consulta.');const gl=await loadStreetSDK();if(!current())return;if(!gl?.supported?.())throw Error('Este dispositivo no admite el mapa de calles. Usa V55 u otro navegador; no se ha gastado ninguna consulta.')}
   const pos=position||await new Promise((resolve,reject)=>navigator.geolocation.getCurrentPosition(resolve,reject,{enableHighAccuracy:true,maximumAge:0,timeout:12000}));if(!current())return;status.textContent='Calculando el recorrido…';
   const aspect=Math.max(.5,Math.min(1.65,(window.innerWidth-24)/Math.max(240,window.innerHeight-300)));
   const {data,error}=await request([pos.coords.longitude,pos.coords.latitude],aspect);if(!current())return;
   if(error){let message='No se pudo consultar DaMi. Usa otro navegador.';try{const body=await error.context?.json();if(typeof body?.error==='string')message=body.error.slice(0,250)}catch{}throw Error(message)}
   if(!data||!Number.isFinite(data.distance)||data.distance<0||!Number.isFinite(data.duration)||data.duration<0||!['image/png','image/jpeg'].includes(data.map?.type)||typeof data.map?.data!=='string'||!Array.isArray(data.geometry)||data.geometry.length<2||data.geometry.length>100000||!data.geometry.every(coord)||!coord(data.origin)||!coord(data.endpoint)||!coord(data.camera?.center)||!Number.isFinite(data.camera.zoom)||!Number.isFinite(data.camera.width)||!Number.isFinite(data.camera.height)||data.camera.width<=0||data.camera.height<=0)throw Error('DaMi devolvió una ruta inválida.');
   lastCalc=Date.now();remaining=Number.isInteger(data.remaining)?Math.max(0,data.remaining):0;route={...data,mapToken:undefined};localPoint=prepareGeometry(data.geometry);progress=0;last=pos;
   routeSteps=(Array.isArray(data.steps)?data.steps:[]).filter(s=>s&&typeof s.instruction==='string'&&Number.isFinite(s.distance)&&s.distance>=0).slice(0,150);
   q('.dami52-resolved').textContent=data.precise?(data.destination||address):'Destino aproximado · '+(data.destination||address)+' · verifica calle y número';q('.dami52-resolved').dataset.approximate=String(!data.precise);
   map.src='data:'+data.map.type+';base64,'+data.map.data;const steps=q('ol');steps.replaceChildren();for(const step of routeSteps){const li=document.createElement('li');li.textContent=step.instruction+' · '+fmtDist(step.distance);steps.append(li)}q('details').open=false;
   q('.dami52-quota').textContent='Consultas piloto restantes: '+remaining;auto.disabled=autoUsed||remaining===0;if(auto.disabled)auto.checked=false;
   results.hidden=false;d.classList.add('dami55-expanded');toggleMenu(false);metrics(data.distance,data.duration);showStep(0);setZoom(1);const control=arrival?.();arrivalBtn.hidden=!control||!control.isConnected||control.disabled;
   badge.textContent=tracking?'Posición en directo · piloto':'Vista previa';status.textContent='';if(!tracking)marker.hidden=true;else renderMarker();mountVector(data.mapToken);
  }catch(e){if(current()){status.textContent=e?.code===1?'Permiso de ubicación denegado. Actívalo en tu navegador o elige otro GPS.':e?.code===2?'No se ha podido obtener la ubicación.':e?.code===3?'El GPS tarda demasiado. Inténtalo otra vez.':e instanceof Error?e.message:'No se pudo calcular la ruta.';if(automatic)stopTracking('Recálculo no disponible')}}
  finally{if(current()){busy=false;act.disabled=false;recalc.disabled=false;act.setAttribute('aria-busy','false')}}
 }
 if(invalidAddress(address)){act.disabled=true;q('.dami52-alt').hidden=true;status.textContent='Dirección ficticia o pendiente. No se puede iniciar una ruta.'}act.onclick=()=>calculate();recalc.onclick=()=>{toggleMenu(false);calculate()};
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
const compact=document.createElement('style');compact.textContent=`
.dami55 [hidden]{display:none!important}
.dami55 .d55-subtitle{display:block;color:#9bb4c9;font-size:11px;margin-top:3px}
.liluc-gps51.dami55-expanded{inset:0;margin:0;width:100%;max-width:none;height:100dvh;max-height:100dvh;border:0;border-radius:0;padding:max(8px,env(safe-area-inset-top)) max(12px,env(safe-area-inset-right)) max(9px,env(safe-area-inset-bottom)) max(12px,env(safe-area-inset-left));overflow:auto;display:flex;flex-direction:column;gap:7px;background:#102234;box-shadow:none}
.dami55-expanded .gps51-head{margin:0;flex:none}
.dami55-expanded .dami53-brand-icon{width:34px;height:34px;border-radius:9px}
.dami55-expanded .dami53-brand-icon svg{width:25px;height:25px}
.dami55-expanded .gps51-head h3{font-size:17px}
.dami55-expanded>.dami53-destination{margin:0;padding:5px 9px;border:0;background:transparent;gap:7px}
.dami55-expanded .dami52-sub{display:none}
.dami55-expanded .dami52-address{font-size:14px;line-height:1.2}
.dami55-expanded .dami53-pin{font-size:21px}
.dami55-expanded>.dami52-note,.dami55-expanded>.dami53-actions{display:none}
.dami55-expanded .dami52-results{display:flex;flex:1;min-height:0;flex-direction:column;gap:6px}
.dami55 .d55-maneuver{display:flex;align-items:center;gap:9px;min-height:68px;flex:none;border:1px solid #385877;background:#1a3e5b;border-radius:13px;padding:8px 9px}
.dami55 .dami54-turn{width:43px;height:43px;flex:none;display:grid;place-items:center;font-size:26px;font-weight:800;line-height:1;color:#c5edff;background:#0f2d47;border-radius:10px}
.dami55 .d55-stepcopy{min-width:0;flex:1;display:grid;gap:3px}
.dami55 .dami54-counter{font-size:10px;font-weight:650;color:#bed9ef}
.dami55 .dami54-instruction{font-size:14px;font-weight:750;line-height:1.22;color:#f5fbff;overflow-wrap:anywhere;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
.dami55 .dami54-stepdist{font-size:12px;color:#b8d9ef}
.dami55 .d55-square{width:44px;height:44px;min-width:44px;min-height:44px;background:#16364e;border:1px solid #6487a3;border-radius:11px;font-size:23px;line-height:1;padding:0;display:grid;place-items:center;font-weight:650}
.dami55 .d55-square:disabled{opacity:.5}
.dami55 .d55-maparea{position:relative;flex:1;min-height:160px;background:#1d3447;border:1px solid #49667e;border-radius:14px;overflow:hidden}
.dami55 .d55-mapscroll{position:absolute;inset:0;overflow:auto;overscroll-behavior:contain;touch-action:pan-x pan-y;scrollbar-width:none}
.dami55 .d55-mapstage{position:relative;flex:none}
.dami55 .dami52-map{width:100%!important;height:100%!important;max-width:none!important;max-height:none!important;margin:0!important;border:0!important;border-radius:0!important;display:block}
.dami55 .d55-marker{position:absolute;transform:translate(-50%,-50%);width:38px;height:38px;background:#269cf12e;border:1px solid #42aaff88;border-radius:50%;display:grid;place-items:center;pointer-events:none}
.dami55 .d55-marker svg{width:30px;height:30px;transform:rotate(var(--heading,0deg));filter:drop-shadow(0 1px 3px #18394a)}
.dami55 .d55-mapcontrols{position:absolute;top:8px;right:8px;display:grid;gap:5px}
.dami55 .d55-mapbadge{position:absolute;top:8px;left:8px;max-width:calc(100% - 65px);padding:6px 9px;background:#102b40e8;color:#f4faff;border-radius:8px;font-size:11px;font-weight:650;pointer-events:none}
.dami55 .d55-credits{display:flex;justify-content:space-between;font-size:10px;color:#bacbdb;gap:6px;flex:none}
.dami55 .d55-footer{flex:none;padding:9px 10px 10px;border:1px solid #41617b;border-radius:14px;background:#183247}
.dami55 .dami52-metrics{margin:0;gap:5px}
.dami55 .dami52-metrics span{padding:0 2px;border:0;background:transparent;text-align:center;gap:2px;min-width:0}
.dami55 .dami52-metrics span+span{border-left:1px solid #38566f;border-radius:0}
.dami55 .dami52-metrics small{font-size:10px;white-space:nowrap}
.dami55 .dami52-metrics strong{font-size:clamp(16px,5vw,24px);line-height:1.18;white-space:nowrap;font-variant-numeric:tabular-nums}
.dami55 .dami52-resolved{font-size:11px;line-height:1.3;margin:7px 0;padding:3px 0;color:#b9d1e4}
.dami55 .dami52-resolved[data-approximate="true"]{color:#ffdc91;border-top:1px solid #5b573d;padding-top:6px}
.dami55 .d55-mainactions{display:grid;grid-template-columns:1fr 48px;gap:8px}
.dami55 .d55-mainactions button,.dami55 .d55-menu>button{min-height:45px;padding:9px;border-radius:10px;font-weight:750;border:1px solid #6ab5ef;background:#1a65a7;color:white;font-size:14px}
.dami55 .d55-mainactions .d55-more{background:#29465e;border-color:#58758b;font-size:20px;letter-spacing:1px}
.dami55 .d55-menu{position:absolute;inset:auto 10px max(10px,env(safe-area-inset-bottom)) 10px;z-index:5;max-height:82dvh;overflow:auto;overscroll-behavior:contain;background:#142b40;border:1px solid #56748d;border-radius:17px;padding:12px;box-shadow:0 0 0 100vmax #07101999;display:grid;gap:8px}
.dami55 .d55-menuhead{display:flex;align-items:center;justify-content:space-between;font-size:17px;gap:8px}
.dami55 .d55-review{display:grid;grid-template-columns:44px 1fr 44px;align-items:center;text-align:center;gap:5px;font-size:13px}
.dami55 .d55-review button{min-height:44px;border:1px solid #55748b;background:#203d55;border-radius:10px;font-size:24px;padding:4px}
.dami55 .d55-setting{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:7px 0;border-bottom:1px solid #3b5267;font-size:14px;font-weight:650}
.dami55 .d55-setting small{display:block;font-weight:400;font-size:11px;color:#b4cbe0;margin-top:4px}
.dami55 .d55-setting input{width:22px;height:22px;accent-color:#58aafa;flex:none}
.dami55 .d55-menu .d55-other{background:#213d54;border-color:#5b7891}
.dami55 .d55-menu .dami54-arrival{background:#165745;border-color:#66c6a2}
.dami55 .d55-legal,.dami55 .dami52-quota{margin:0;font-size:11px;color:#b3c9da}
.dami55-expanded .dami52-status:not(:empty){margin:0;padding:5px 8px;font-size:12px;flex:none}
@media(min-width:650px){.dami55-expanded>*{width:100%;max-width:800px;margin-inline:auto!important}.dami55 .d55-menu{left:50%;transform:translateX(-50%);width:min(540px,95vw)}}
@media(max-height:550px){.dami55-expanded .dami52-results{min-height:460px}}
`;document.head.append(compact);
const streetStyle=document.createElement('style');streetStyle.textContent=`
.dami56 .d56-vector{position:absolute;inset:0;background:#172b3b;overflow:hidden}
.dami56 .d56-vector .mapboxgl-canvas{outline:none}
.dami56 .d56-vector .mapboxgl-ctrl-bottom-left{bottom:4px;left:5px}
.dami56 .d56-vector .mapboxgl-ctrl-bottom-right{bottom:4px;right:4px}
.dami56 .d56-vector .mapboxgl-ctrl-attrib{font-size:10px}
.dami56 .d56-car{width:44px;height:44px;border-radius:50%;background:#092b4eaf;border:2px solid #8cc9ff;display:grid;place-items:center;box-shadow:0 2px 8px #000b}
.dami56 .d56-car svg{width:32px;height:32px;filter:drop-shadow(0 1px 3px #102f4f)}
.dami56 .d56-end{width:25px;height:25px;display:grid;place-items:center;border:2px solid #d5f8e7;border-radius:50% 50% 50% 5px;background:#1a9466;color:white;box-shadow:0 2px 6px #0008;font-size:12px}
.dami56 .dami54-stepdist{grid-row:1;font-size:24px;line-height:1;font-weight:800;color:#e0f3ff;font-variant-numeric:tabular-nums}
.dami56 .dami54-counter{grid-row:3;font-size:10px}
.dami56 .dami54-instruction{font-size:14px;-webkit-line-clamp:2}
.dami56 .d55-maneuver{padding:7px 9px;min-height:84px;gap:9px}
.dami56 .d55-maparea{min-height:180px;background:#172b3b}
.dami56 .d55-mapcontrols{top:9px;right:8px;gap:5px}
.dami56 .d55-mapcontrols .d55-square{width:44px;height:44px;min-width:44px;min-height:44px;font-size:21px;background:#142e44ec}
.dami56 .d55-mapcontrols .d56-tilt{font-size:14px;font-weight:800}
.dami56 .d55-mapbadge{font-size:10px;max-width:calc(100% - 60px);padding:5px 7px;background:#10293ce6}
.dami56 .d55-mainactions .d55-more{display:flex;align-items:center;justify-content:center;letter-spacing:0;padding:0;white-space:nowrap}
.dami56 .d55-setting input{appearance:none;-webkit-appearance:none;width:44px;height:26px;min-width:44px;border:1px solid #6489a3;border-radius:99px;background:#304b60;position:relative;padding:0}
.dami56 .d55-setting input::before{content:'';position:absolute;top:3px;left:3px;width:18px;height:18px;border-radius:50%;background:#f1f9ff;transition:transform .15s}
.dami56 .d55-setting input:checked{background:#237abb;border-color:#95d4ff}
.dami56 .d55-setting input:checked::before{transform:translateX(18px)}
.dami56 .d55-setting input:disabled{opacity:.5}
.dami56 .d55-footer{padding:8px 9px}
.dami56 .dami52-resolved{font-size:11px;margin:5px 0}
.dami56 .dami52-metrics strong{font-size:clamp(15px,4.7vw,23px)}
.dami56 .d55-mainactions button{min-height:44px}
.dami56 .gps51-head h3{letter-spacing:-.3px}
`;document.head.append(streetStyle);
window.lilucGPS51=Object.freeze({bind});
})();
