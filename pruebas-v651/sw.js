// LiLuc V49: only handles notification events. No customer data or sessions cached.
const root=self.registration.scope;
const validId=s=>typeof s==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s);
self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()));
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
self.addEventListener('push',event=>{
  let payload={};try{payload=event.data?.json()||{}}catch{}
  const urgent=payload.urgent===true,jobId=validId(payload.jobId)?payload.jobId:null;
  if(payload.kind==='cancellation6514'&&validId(payload.eventId)&&validId(payload.requestId)&&['requested','approved','rejected'].includes(payload.decision)){
    const titles={requested:'Solicitud de anulación',approved:'Anulación aprobada',rejected:'Anulación rechazada'};
    const n=typeof payload.serviceNumber==='string'&&/^\d{1,15}$/.test(payload.serviceNumber)?payload.serviceNumber.padStart(6,'0'):'';
    const admin=payload.decision==='requested',body=(n?'Servicio '+n+' · ':'')+(admin?'Pendiente de revisión por el Centro de Control.':'Consulta la decisión de oficina en LiLuc.');
    const data={kind:'cancellation6514',requestId:payload.requestId,decision:payload.decision};
    const show=self.registration.showNotification('LiLuc · '+titles[payload.decision],{body,icon:new URL('icon-192.png?v=logo-oficial2',root).href,badge:new URL('icon-192.png?v=logo-oficial2',root).href,tag:'liluc-cancel-'+payload.eventId,renotify:false,silent:false,requireInteraction:admin,vibrate:[250,120,250],data});
    event.waitUntil(Promise.all([show,self.clients.matchAll({type:'window',includeUncontrolled:true}).then(clients=>clients.filter(c=>c.url.startsWith(root)).forEach(c=>c.postMessage({type:'liluc-cancel-refresh6514',requestId:payload.requestId,decision:payload.decision})))]));return;
  }
  if(payload.kind==='assignment63'&&validId(payload.eventId)&&['accepted','rejected','started','arrival','near','confirmed','modified','no_contact','finished','finished_notes'].includes(payload.decision)){
    const states={accepted:['Servicio aceptado','ha aceptado el servicio'],rejected:['Servicio rechazado','ha rechazado el servicio'],started:['Trabajo iniciado','ha iniciado el servicio'],arrival:['Llegada confirmada','ha confirmado la llegada al servicio'],near:['Cercanía al domicilio','está cerca de la dirección del servicio (pendiente de confirmar)'],confirmed:['Cita confirmada','ha confirmado la cita del servicio'],modified:['Cita modificada','ha modificado la cita del servicio'],no_contact:['Cliente no localizado','no ha localizado al cliente del servicio'],finished:['Servicio finalizado','ha finalizado el servicio'],finished_notes:['Finalizado con observaciones','ha finalizado con observaciones el servicio']},state=states[payload.decision],n=typeof payload.serviceNumber==='string'&&/^\d{1,15}$/.test(payload.serviceNumber)?payload.serviceNumber.padStart(6,'0'):'',name=typeof payload.workerName==='string'?payload.workerName.slice(0,80):'Operario';
    const options={body:name+' '+state[1]+(n?' '+n:'')+'.',icon:new URL('icon-192.png?v=logo-oficial2',root).href,badge:new URL('icon-192.png?v=logo-oficial2',root).href,tag:'liluc-assignment63-'+payload.eventId,renotify:false,silent:false,vibrate:[180,100,180],data:{kind:'assignment63',serviceNumber:n}};
    event.waitUntil(Promise.all([self.registration.showNotification('LiLuc · '+state[0],options),self.clients.matchAll({type:'window',includeUncontrolled:true}).then(clients=>clients.filter(c=>c.url.startsWith(root)).forEach(c=>c.postMessage({type:'liluc-assignment63-refresh'})))]));return;
  }
  if(payload.kind==='contact'&&jobId&&validId(payload.deadlineId)&&validId(payload.eventId)&&[1,2,3].includes(payload.stage)){
    const stage=payload.stage,deadline=Date.parse(payload.deadlineAt);
    const title=stage===3?'🚨 LiLuc · CONTACTO VENCIDO':stage===2?'🚨 LiLuc · Contacta ahora':'⚠️ LiLuc · Contacto pendiente';
    const minutes=Math.max(0,Math.ceil((deadline-Date.now())/60000));
    const body=stage===3||minutes===0?'El plazo de contacto ha vencido. Abre LiLuc para llamar al cliente.':'Quedan '+minutes+' min para contactar al cliente. Abre LiLuc.';
    event.waitUntil(self.registration.showNotification(title,{
      body,icon:new URL('icon-192.png?v=logo-oficial2',root).href,badge:new URL('icon-192.png?v=logo-oficial2',root).href,
      tag:'liluc-contact-'+payload.deadlineId,renotify:true,silent:false,
      vibrate:[600,200,600,200,600,200,600,200,600,200,600],
      data:{kind:'contact',jobId,deadlineId:payload.deadlineId,stage}
    }));return;
  }
  if(payload.kind==='chat'&&validId(payload.peerId)&&validId(payload.messageId)){
    const admin=payload.toAdmin===true;
    const show=self.registration.showNotification(admin?(urgent?'🚨 LiLuc · Respuesta urgente del operario':'LiLuc · Nuevo mensaje del operario'):(urgent?'🚨 LiLuc · Mensaje urgente':'LiLuc · Nuevo mensaje'),{
      body:admin?'Tienes una respuesta en comunicación interna.':urgent?'Tienes un mensaje urgente. Abre LiLuc para responder.':'Tienes un nuevo mensaje en el chat de LiLuc.',
      icon:new URL('icon-192.png?v=logo-oficial2',root).href,badge:new URL('icon-192.png?v=logo-oficial2',root).href,
      tag:'liluc-chat-'+payload.messageId,renotify:urgent||admin,silent:false,requireInteraction:admin,vibrate:urgent||admin?[250,120,250,120,250]:[200,120,200],
      data:{kind:'chat',peerId:payload.peerId,messageId:payload.messageId},
      ...(admin&&Number(self.Notification?.maxActions)>0?{actions:[{action:'open-chat',title:'Ver chat'},{action:'open-app',title:'Abrir LiLuc'}].slice(0,self.Notification.maxActions)}:{})
    });
    event.waitUntil(Promise.all([show,self.clients.matchAll({type:'window',includeUncontrolled:true}).then(clients=>clients.filter(c=>c.url.startsWith(root)).forEach(c=>c.postMessage({type:'liluc-chat-refresh64',peerId:payload.peerId,messageId:payload.messageId})))]));return;
  }
  // Generic lock-screen message; personal customer details only inside authenticated app.
  const title=urgent?'🚨 LiLuc STOCK · Urgencia':'LiLuc STOCK · Nuevo servicio';
  const options={body:urgent?'Tienes una asistencia urgente asignada. Abre LiLuc para consultarla.':'Tienes una nueva asistencia asignada.',icon:new URL('icon-192.png?v=logo-oficial2',root).href,badge:new URL('icon-192.png?v=logo-oficial2',root).href,silent:false,data:{jobId,urgent},tag:jobId?'liluc-'+jobId:'liluc-asignacion',renotify:urgent};
  // Compatible browsers may vibrate; iOS uses the phone's configured haptics.
  if(urgent)options.vibrate=[250,120,250];
  event.waitUntil(self.registration.showNotification(title,options));
});
self.addEventListener('notificationclick',event=>{
  event.notification.close();
  const data=event.notification.data||{},jobId=validId(data.jobId)?data.jobId:null;
  event.waitUntil((async()=>{
    const clients=await self.clients.matchAll({type:'window',includeUncontrolled:true});
    const scoped=clients.filter(c=>c.url.startsWith(root)&&new URL(c.url).origin===new URL(root).origin);
    if(data.kind==='cancellation6514'&&validId(data.requestId)){
      const client=scoped.find(c=>new URL(c.url).searchParams.get('desktop-companion')!=='1'&&new URL(c.url).searchParams.get('control')!=='1')||scoped[0];
      if(client){await client.focus();client.postMessage({type:'liluc-cancel-open6514',requestId:data.requestId});return;}
      const target=new URL(root);target.searchParams.set('anulacion',data.requestId);target.searchParams.set('v','6514');await self.clients.openWindow(target.href);return;
    }
    if(data.kind==='assignment63'){
      const client=scoped.find(c=>new URL(c.url).searchParams.get('control')!=='1')||scoped[0];
      if(client){await client.focus();client.postMessage({type:'liluc-assignment63-open',serviceNumber:data.serviceNumber});return;}
      const target=new URL(root);if(typeof data.serviceNumber==='string'&&/^\d{1,15}$/.test(data.serviceNumber))target.searchParams.set('respuesta',data.serviceNumber);await self.clients.openWindow(target.href);return;
    }
    const client=scoped[0];
    // Browsers that expose notification actions may open the app without opening the chat.
    if(data.kind==='chat'&&event.action==='open-app'){
      if(client){await client.focus();client.postMessage({type:'liluc-chat-refresh64',peerId:data.peerId,messageId:data.messageId});return;}
      await self.clients.openWindow(root);return;
    }
    if(client){await client.focus();if(data.kind==='contact'&&validId(data.deadlineId)){client.postMessage({type:'liluc-contact-open50',deadlineId:data.deadlineId,jobId});return;}if(data.kind==='chat'&&validId(data.peerId)){client.postMessage({type:'liluc-chat-open49',peerId:data.peerId});return;}if(jobId)client.postMessage({type:'liluc-push-open49',jobId,urgent:data.urgent===true});return;}
    const target=new URL(root);
    if(data.kind==='contact'&&validId(data.deadlineId)){target.searchParams.set('contact',data.deadlineId);await self.clients.openWindow(target.href);return;}
    if(data.kind==='chat'&&validId(data.peerId))target.searchParams.set('chat',data.peerId);
    if(jobId){target.searchParams.set('aviso',jobId);target.searchParams.set('urgente',data.urgent===true?'1':'0')}
    await self.clients.openWindow(target.href);
  })());
});
