(()=>{'use strict';let active=null;const node=(p,t,v,c)=>{const n=document.createElement(t);if(v!==undefined)n.textContent=v;if(c)n.className=c;p.append(n);return n};
window.lilucConfirm64=({title='Confirmar',message='',detail='',confirmLabel='Confirmar',icon='check',service=''}={})=>{
 if(active)return Promise.resolve(false);
 return new Promise(resolve=>{
  const previous=document.activeElement,d=document.createElement('dialog');active=d;d.className='liluc-arrival64-dialog';d.setAttribute('aria-labelledby','lilucModal64Title');
  const head=node(d,'div',undefined,'liluc-arrival64-head');const mark=node(head,'span','', 'liluc-arrival64-mark');mark.dataset.icon=icon;mark.style.setProperty('display','grid');mark.setAttribute('aria-hidden','true');
  const copy=node(head,'div');const h=node(copy,'h2',title);h.id='lilucModal64Title';if(service)node(copy,'small','Servicio n.º '+service);
  node(d,'p',message,'liluc-arrival64-question');if(detail)node(d,'p',detail,'liluc-arrival64-note');
  const row=node(d,'div',undefined,'liluc-arrival64-actions'),cancel=node(row,'button','Cancelar','liluc-arrival64-cancel'),ok=node(row,'button',confirmLabel,'liluc-arrival64-accept');cancel.type=ok.type='button';
  let ended=false;function finish(v){if(ended)return;ended=true;active=null;if(d.open)d.close();d.remove();if(previous?.isConnected)previous.focus();resolve(v);}
  cancel.onclick=()=>finish(false);ok.onclick=()=>finish(true);d.addEventListener('cancel',e=>{e.preventDefault();finish(false)});d.addEventListener('close',()=>finish(false));document.body.append(d);
  try{d.showModal();cancel.focus();}catch{finish(false);}
 });
};
const css=document.createElement('style');css.textContent='.liluc-arrival64-mark:before{content:"";width:24px;height:24px;background:currentColor;mask:var(--liluc-icon645) center/contain no-repeat;-webkit-mask:var(--liluc-icon645) center/contain no-repeat}.liluc-arrival64-dialog{max-height:calc(100dvh - 40px);overflow:auto}.liluc-arrival64-dialog button:focus-visible{outline:2px solid #9accff;outline-offset:3px}';document.head.append(css);
})();