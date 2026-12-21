/* LiLuc V51: external navigation selector. No routing engine or location collection. */
(()=>{
'use strict';
const key='liluc-gps-preference51';
const providers={
 google:{label:'Google Maps',desc:'Navegación por carretera',url:a=>'https://www.google.com/maps/dir/?api=1&destination='+encodeURIComponent(a)+'&travelmode=driving&dir_action=navigate'},
 waze:{label:'Waze',desc:'Navegación por carretera y tráfico',url:a=>'https://waze.com/ul?q='+encodeURIComponent(a)+'&navigate=yes&utm_source=liluc'},
 apple:{label:'Apple Maps',desc:'En iPhone o web compatible',url:a=>'https://maps.apple.com/?daddr='+encodeURIComponent(a)+'&dirflg=d'}
};
function pref(){try{const p=localStorage.getItem(key);return Object.hasOwn(providers,p)?p:null}catch{return null}}
function save(p){try{if(p)localStorage.setItem(key,p);else localStorage.removeItem(key)}catch{}}
function open(p,a){if(!Object.hasOwn(providers,p)||!a)return;const link=document.createElement('a');link.href=providers[p].url(a);link.target='_blank';link.rel='noopener noreferrer';document.body.append(link);link.click();link.remove()}
let active=null;
function choose(address,source){if(!address)return;active?.close();const d=document.createElement('dialog');d.className='liluc-gps51';d.setAttribute('aria-labelledby','lilucGPS51Title');d.innerHTML='<h3 id="lilucGPS51Title">Elige tu navegador</h3><p class="gps51-address"></p><div class="gps51-list"></div><label class="gps51-remember"><input type="checkbox" checked> Recordar como navegador favorito</label><p class="gps51-hint">Pulsa GPS para navegar. Mantén pulsado para cambiar tu favorito. LiLuc GPS integrado está pendiente de desarrollo.</p><button class="gps51-cancel" type="button">Cancelar</button>';
 d.querySelector('.gps51-address').textContent=address;
 const list=d.querySelector('.gps51-list'),selected=pref(),remember=d.querySelector('input');
 for(const [id,p] of Object.entries(providers)){const b=document.createElement('button');b.type='button';b.className='gps51-option';const text=document.createElement('span');text.className='gps51-name';text.textContent=p.label+(selected===id?' · Favorito':'');const caption=document.createElement('small');caption.textContent=p.desc;text.append(caption);b.append(text);const arrow=document.createElement('span');arrow.textContent='›';arrow.setAttribute('aria-hidden','true');b.append(arrow);b.onclick=()=>{if(remember.checked)save(id);else save(null);d.close();open(id,address)};list.append(b)}
 d.querySelector('.gps51-cancel').onclick=()=>d.close();
 d.addEventListener('close',()=>{if(active===d)active=null;d.remove();if(source?.isConnected)source.focus({preventScroll:true})},{once:true});
 document.body.append(d);active=d;d.showModal();
}
function bind(b,getAddress){let timer=null,from=null,suppressUntil=0;
 const stop=()=>{if(timer!==null)clearTimeout(timer);timer=null;from=null};
 const show=()=>{const a=getAddress();if(a)choose(a,b)};
 b.setAttribute('aria-label','GPS / mapa. Mantén pulsado o usa Mayús F10 para seleccionar navegador');
 b.classList.add('gps51-control');
 b.addEventListener('pointerdown',e=>{stop();if(e.button!==0||!e.isPrimary)return;suppressUntil=0;from={x:e.clientX,y:e.clientY};timer=setTimeout(()=>{timer=null;from=null;suppressUntil=Date.now()+1000;show()},550)});
 b.addEventListener('pointermove',e=>{if(from&&Math.hypot(e.clientX-from.x,e.clientY-from.y)>12)stop()});
 for(const type of ['pointerup','pointercancel','pointerleave','lostpointercapture'])b.addEventListener(type,stop);
 b.addEventListener('contextmenu',e=>{e.preventDefault();stop();if(Date.now()<suppressUntil)return;suppressUntil=Date.now()+1000;show()});
 b.addEventListener('keydown',e=>{if((e.shiftKey&&e.key==='F10')||e.key==='ContextMenu'){e.preventDefault();show()}});
 b.addEventListener('click',e=>{if(Date.now()<suppressUntil){e.preventDefault();e.stopPropagation();return}const a=getAddress();if(!a)return;const p=pref();if(p)open(p,a);else choose(a,b)});
}
const css='.gps51-control{touch-action:manipulation;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}.liluc-gps51{width:min(440px,calc(100% - 24px));max-height:85dvh;overflow:auto;box-sizing:border-box;background:#182431;color:#eef6ff;border:1px solid #536a80;border-radius:16px;padding:17px;box-shadow:0 12px 50px #0008}.liluc-gps51::backdrop{background:#071019bd}.liluc-gps51 h3{margin:0 0 6px;font-size:21px;color:#eef6ff}.liluc-gps51 p{margin:8px 0;overflow-wrap:anywhere}.liluc-gps51 .gps51-address{color:#c4d5e4}.gps51-list{display:grid;gap:8px;margin:12px 0}.liluc-gps51 button{min-height:44px;width:100%;margin:0;border:1px solid #62839d;border-radius:9px;color:#f0f7ff;background:#263a4d}.liluc-gps51 .gps51-option{display:flex;align-items:center;justify-content:space-between;text-align:left;padding:10px 12px;font-size:16px}.gps51-name{font-weight:750}.gps51-name small{display:block;color:#b9c9d6;font-weight:400;font-size:12px;margin-top:3px}.gps51-remember{display:flex;gap:8px;align-items:center;font-size:14px}.gps51-remember input{width:auto;margin:0;accent-color:#2494d1}.gps51-hint{font-size:12px;line-height:1.5;color:#b9c9d6}';
const style=document.createElement('style');style.textContent=css;document.head.append(style);
window.lilucGPS51=Object.freeze({bind});
})();