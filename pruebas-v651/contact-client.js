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
#syncPanel40 .contact50-text{display:block}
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
  if(!el){el=add(title,'span',undefined,'contact50-timer');const text=add(el,'span',undefined,'contact50-text');add(text,'span','Tiempo para contactar','contact50-label');const track=add(el,'span',undefined,'contact50-track');track.setAttribute('role','progressbar');track.setAttribute('aria-label','Tiempo disponible para contactar');track.setAttribute('aria-valuemin','0');track.setAttribute('aria-valuemax','100');add(track,'span',undefined,'contact50-fill');}
  el.hidden=false;const label=el.querySelector('.contact50-label'),track=el.querySelector('.contact50-track'),fill=el.querySelector('.contact50-fill'),r=byJob.get(card.dataset.job);
  if(!r){el.dataset.tone='neutral';label.textContent=!lastSync?'Consultando plazo…':'Sin plazo de contacto V50';track.hidden=true;delete card.dataset.contact50Overdue;continue}
  const left=remaining(r),s=stage(r);el.dataset.tone=s>=2?'danger':s===1?'warning':'ok';label.textContent=s===3?'Plazo vencido':'Tiempo para contactar';
  const total=r.urgent?1800000:3600000,ratio=Math.max(0,Math.min(1,left/total)),first=r.urgent?600000:900000,second=300000;
  // This indicator depletes continuously; the warning thresholds stay tied
  // to the server's real reminder stages, not to animation or device uptime.
  const hue=left>first?48+97*Math.min(1,(left-first)/(total-first)):left>second?9+39*(left-second)/(first-second):9*Math.max(0,left/second);
  track.hidden=false;fill.style.width=(ratio*100)+'%';fill.style.backgroundColor='hsl('+Math.round(hue)+', 75%, 53%)';
  track.setAttribute('aria-valuenow',String(Math.round(ratio*100)));track.setAttribute('aria-valuetext',s===3?'Plazo vencido':s===2?'Tiempo crítico':s===1?'Tiempo próximo a vencer':'Tiempo disponible');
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
