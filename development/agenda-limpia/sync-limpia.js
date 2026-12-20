(() => {
  'use strict';
  const g = id => document.getElementById(id);
  const roles = ['admin','worker'];
  const closed = status => ['Finalizado','Finalizado con observaciones','Validado y cerrado'].includes(status);
  const slots = ['08:00','10:00','12:00','14:00','16:00','18:00'];
  const states = ['Operario en domicilio','Pendiente de contactar','Cliente no localizado','Cita confirmada','Cita modificada','En curso','Finalizado','Finalizado con observaciones'];
  const trades = {
    'Pintura': '🎨', 'Fontanería': '🚰', 'Electricidad': '⚡',
    'Albañilería': '🧱', 'Carpintería': '🪚', 'Otros servicios': '🛠️'
  };
  const inferTrade = description => {
    const t=String(description||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
    const matches=[['Pintura',/\b(pintur\w*|pintar|pintad\w*|empapel\w*|esmalte\w*)\b/],['Fontanería',/\b(fontaner\w*|grif\w*|tuber\w*|inodoro\w*|cisterna\w*|fregadero\w*|desague\w*|fuga\w*|lavabo\w*|termo\w*)\b/],['Electricidad',/\b(electric\w*|enchuf\w*|interruptor\w*|cablead\w*|cuadro electrico|iluminacion|diferencial\w*)\b/],['Albañilería',/\b(albanil\w*|alicat\w*|azulej\w*|reboz\w*|mortero\w*|ladrill\w*|yeso|pladur|enfosc\w*)\b/],['Carpintería',/\b(carpinter\w*|mader\w*|puerta\w*|armario\w*|rodapie\w*|persiana\w*)\b/]].filter(([,re])=>re.test(t));
    return matches.length===1?matches[0][0]:'Otros servicios';
  };
  const parseTask = raw => {
    const original=String(raw||'');
    const header=original.match(/^Gremio: ([^\n]+) · Prioridad: (Normal|Urgente)\r?\n\r?\n/);
    if(header&&Object.hasOwn(trades,header[1]))return {trade:header[1],urgent:header[2]==='Urgente',description:original.slice(header[0].length)};
    // Legacy urgent labels only count when explicitly prefixed, not from casual words in the task.
    const marker=original.match(/^\s*(?:🚨\s*)?(?:\[URGENTE\]\s*|URGENTE\s*[:–-]\s*)/i);
    const description=marker?original.slice(marker[0].length):original;
    return {trade:inferTrade(description),urgent:!!marker,description};
  };
  const serializeTask = (description,trade,urgent) => `Gremio: ${Object.hasOwn(trades,trade)?trade:inferTrade(description)} · Prioridad: ${urgent?'Urgente':'Normal'}\n\n${description}`;
  const compactStatus = status => ({'Pendiente de contactar':'Por contactar','Cliente no localizado':'No localizado','Cita confirmada':'Confirmada','Cita modificada':'Modificada','Operario en domicilio':'En domicilio','Finalizado con observaciones':'Con observaciones','Validado y cerrado':'Cerrado'})[status]||status||'Sin estado';
  const today = () => new Date().toLocaleDateString('sv-SE', {timeZone:'Europe/Madrid'});
  const dateLabel = d => /^\d{4}-\d{2}-\d{2}$/.test(d || '') ? d.split('-').reverse().join('/') : 'Sin fecha';
  const hour = t => String(t || '').slice(0,5);
  const timeLabel = t => slots.includes(hour(t)) ? `${hour(t)} – ${String(Number(hour(t).slice(0,2))+2).padStart(2,'0')}:00` : hour(t) || 'Sin hora';
  const panel = document.createElement('section');
  panel.id = 'syncPanel40'; panel.hidden = true;
  g('services').before(panel);
  const el = (p,tag,v,cls) => {const n=document.createElement(tag); if(v!==undefined)n.textContent=v; if(cls)n.className=cls; p.append(n); return n;};
  const button = (p,v,cls='sync-secondary') => {const b=el(p,'button',v,cls);b.type='button';return b;};
  const feedback = (p, v='') => {const x=el(p,'p',v,'sync-feedback'); x.setAttribute('role','status');x.setAttribute('aria-live','polite');return x;};
  const tell = (node,state,message) => {node.dataset.state=state;node.textContent=message;if(node.dataset.transient==='true'&&state==='success'){const version=(Number(node.dataset.version)||0)+1;node.dataset.version=String(version);setTimeout(()=>{if(node.dataset.version===String(version)&&node.dataset.state==='success')node.textContent='';},2800);}};
  const setBusy = (b, busy, normal, working) => {b.disabled=busy;b.textContent=busy?working:normal;b.setAttribute('aria-busy',String(busy));};
  const field = (parent,name,label,type='text',required=true) => {const l=el(parent,'label',label),i=el(l,type==='textarea'?'textarea':type==='select'?'select':'input');i.name=name;if(!['textarea','select'].includes(type))i.type=type;i.required=required;return i;};
  const opt = (sel,value,label=value) => sel.add(new Option(label,value));
  const options = (sel,values) => values.forEach(v=>opt(sel,v));
  const key = () => roles.includes(window.proRole)&&window.proId ? `${window.proRole}:${window.proId}` : '';
  let epoch=0, statsEpoch=0, owner='', statsPending=null, activeMode='', viewOwner='', autoRefresh=null;
  function stats(role, rows) {
    const value={status:'ready', total:rows.length, today:rows.filter(r=>r.scheduled_date===today()&&!closed(r.status)).length, open:rows.filter(r=>!closed(r.status)).length,urgent:rows.filter(r=>!closed(r.status)&&parseTask(r.tasks).urgent).length};
    if(role==='admin')value.closed=rows.filter(r=>closed(r.status)).length;
    window.lilucSyncStats=value; window.dispatchEvent(new Event('liluc-sync-stats'));
  }
  function setStatsStatus(status) {window.lilucSyncStats={status};window.dispatchEvent(new Event('liluc-sync-stats'));}
  async function metrics() {
    const session=key();if(!session)return;
    if(statsPending===session)return;
    const req=++statsEpoch, role=window.proRole, uid=window.proId;statsPending=session;
    if(window.lilucSyncStats?.status!=='ready')setStatsStatus('loading');
    try {
      let q=lilucSupabase.from('jobs').select('id,scheduled_date,status,tasks');
      if(role==='worker')q=q.eq('assigned_worker_id',uid);
      const {data,error}=await q;
      if(key()!==session||req!==statsEpoch)return;
      if(error)throw error;
      stats(role,data||[]);
    } catch { if(key()===session&&req===statsEpoch)setStatsStatus('error'); }
    finally {if(req===statsEpoch)statsPending=null;}
  }
  window.lilucSyncMetrics=metrics;
  function close(){epoch++;activeMode='';viewOwner='';autoRefresh=null;document.body.classList.remove('sync-view');panel.hidden=true;panel.replaceChildren();}
  window.lilucSyncClose=close;
  const setActiveNav = (role,mode) => {const nav=g(role==='admin'?'proNav':'workerNav');const selected=mode==='parts'&&role==='worker'?'Partes':'Agenda';for(const b of nav.querySelectorAll('button')){const active=b.getAttribute('aria-label')===selected||b.dataset.go==='services';b.classList.toggle('active',active);b.setAttribute('aria-current',active?'page':'false');}};
  function hideOther(role){for(const id of ['workerDash','control31','services','more','chat31','ops35','navMore37','agendaSwitch37','schedule36'])g(id).hidden=true;document.querySelector('main').hidden=true;setActiveNav(role,activeMode);}
  async function open(mode='agenda') {
    close(); const role=window.proRole, uid=window.proId, session=key();if(!session)return;
    const token=epoch; const valid=()=>token===epoch&&session===key(); activeMode=mode;viewOwner=session;
    const clean=role==='worker'&&mode==='agenda';panel.dataset.clean=String(clean);
    hideOther(role);document.body.classList.add('sync-view');panel.hidden=false;
    const head=el(panel,'div',undefined,'sync-heading');el(head,'h2',clean?'Mis servicios':mode==='parts'?'Partes de trabajo':role==='worker'?'Mi agenda':'Agenda de servicios');
    if(!clean){const back=button(head,'Volver');back.onclick=()=>{close();if(role==='admin')window.proGo('home');else g('workerNav').querySelector('[aria-label="Inicio"]')?.click();};el(panel,'p','Servicios sincronizados · prueba','sync-note sync-context');}
    let rows=[],workerNames=new Map(),assigning=false,workersLoading=false,loading=false,filterDate='',filterStatus='',filterPriority='',expandedId=null,historyOpenId=null,eventsReady=false;const cardToggles=new Map();
    let assign, retryWorkers, sel, assignmentMessage;
    if(role==='admin'&&mode!=='parts') {
      const newService=el(panel,'details',undefined,'sync-disclosure sync-new');el(newService,'summary','＋ Nuevo servicio');const form=el(newService,'form',undefined,'sync-assignment');const fields=el(form,'div',undefined,'sync-fields');
      const client=field(fields,'client_name','Cliente');client.autocomplete='off';
      const phone=field(fields,'phone','Contacto (opcional)','tel',false);phone.placeholder='Teléfono de contacto';
      field(fields,'address','Dirección');field(fields,'tasks','Trabajos a realizar','textarea');const trade=field(fields,'job_trade','Gremio','select');opt(trade,'auto','Detectar automáticamente');options(trade,Object.keys(trades));const priority=field(fields,'job_priority','Prioridad','select');opt(priority,'normal','Normal');opt(priority,'urgent','🚨 Urgente');
      const date=field(fields,'scheduled_date','Fecha','date');date.value=today();
      const time=field(fields,'scheduled_time','Horario','select');opt(time,'','Seleccionar franja');slots.forEach(t=>opt(time,t,timeLabel(t)));
      sel=field(fields,'assigned_worker_id','Operario','select');
      const workerMessage=feedback(form);assignmentMessage=feedback(panel);
      const actions=el(form,'div',undefined,'sync-actions');retryWorkers=button(actions,'Actualizar operarios');assign=button(actions,'Asignar servicio','sync-primary');assign.type='submit';
      const toggleAssign=()=>{assign.disabled=assigning||workersLoading||!workerNames.has(sel.value);}; sel.onchange=toggleAssign;
      async function loadWorkers(){
        if(!valid()||workersLoading||assigning)return;workersLoading=true;const previous=sel.value;workerNames.clear();sel.disabled=true;toggleAssign();setBusy(retryWorkers,true,'Actualizar operarios','Consultando operarios…');tell(workerMessage,'loading','Consultando perfiles de operarios…');sel.replaceChildren(new Option('Cargando…',''));
        try{const {data,error}=await lilucSupabase.from('profiles').select('id,full_name').eq('role','worker').order('full_name');if(!valid())return;if(error)throw error;
          const available=(data||[]).filter(w=>w.id&&String(w.full_name||'').trim());const counts=new Map();available.forEach(w=>counts.set(w.full_name,(counts.get(w.full_name)||0)+1));sel.replaceChildren(new Option(available.length?'Seleccionar operario':'No hay operarios disponibles',''));
          for(const w of available){const name=w.full_name+(counts.get(w.full_name)>1?' · '+w.id.slice(0,8):'');workerNames.set(w.id,name);opt(sel,w.id,name);}
          if(workerNames.has(previous))sel.value=previous;sel.disabled=!available.length;render();tell(workerMessage,available.length?'success':'error',available.length===1?'1 operario disponible':available.length?`${available.length} operarios disponibles`:'No hay perfiles con rol worker disponibles.');
        }catch(e){if(valid()){sel.replaceChildren(new Option('No se pudo consultar el equipo',''));tell(workerMessage,'error','Error al actualizar operarios: '+e.message);}}finally{if(valid()){workersLoading=false;setBusy(retryWorkers,false,'Actualizar operarios','');toggleAssign();}}
      }
      retryWorkers.onclick=loadWorkers;loadWorkers();
      form.onsubmit=async e=>{e.preventDefault();if(!valid()||assigning||!workerNames.has(sel.value))return;
        const row=Object.fromEntries(new FormData(form));for(const k of ['client_name','phone','address','tasks'])row[k]=String(row[k]||'').trim();if(!row.client_name||!row.address||!row.tasks||!slots.includes(row.scheduled_time)){tell(assignmentMessage,'error','Revisa los datos obligatorios y el horario.');return;}
        const isUrgent=row.job_priority==='urgent';row.tasks=serializeTask(row.tasks,row.job_trade,isUrgent);delete row.job_priority;delete row.job_trade;row.created_by=uid;row.status='Pendiente de contactar';assigning=true;setBusy(assign,true,'Asignar servicio','Asignando servicio…');retryWorkers.disabled=true;sel.disabled=true;tell(assignmentMessage,'loading','Guardando servicio en Supabase…');
        try{const {error}=await lilucSupabase.from('jobs').insert(row);if(!valid())return;if(error)throw error;const name=workerNames.get(row.assigned_worker_id);tell(assignmentMessage,'success',`✓ Servicio${isUrgent?' urgente':''} asignado a ${name}.`);form.reset();date.value=today();newService.open=false;filterDate='';dateFilter.value='';filterStatus='';statusFilter.value='';filterPriority='';priorityFilter.value='';expandedId=null;await load();}
        catch(e){if(valid())tell(assignmentMessage,'error','No se pudo asignar el servicio: '+e.message);}finally{if(valid()){assigning=false;sel.disabled=!workerNames.size;retryWorkers.disabled=false;assign.textContent='Asignar servicio';assign.setAttribute('aria-busy','false');toggleAssign();}}};
    }
    const listHeading=el(panel,'div',undefined,'sync-heading sync-toolbar');const listTitle=el(listHeading,'h3',mode==='parts'?'Servicios y partes':'Servicios asignados');
    const refresh=button(clean?head:listHeading,clean?'↻':'Actualizar servicios',clean?'sync-icon-refresh':'sync-primary');refresh.setAttribute('aria-label','Actualizar servicios');refresh.title='Actualizar servicios';
    const msg=feedback(panel,clean?'':'Conectando…');const last=el(panel,'p','','sync-note');
    if(clean){listHeading.hidden=true;last.hidden=true;msg.className='sync-feedback sync-clean-feedback';msg.dataset.transient='true';}
    const filterBox=el(panel,'details',undefined,'sync-disclosure sync-filterbox');el(filterBox,'summary','Filtros');const filters=el(filterBox,'div',undefined,'sync-fields sync-filters');const dateFilter=field(filters,'filter_date','Fecha (todas si está vacío)','date',false);const statusFilter=field(filters,'filter_status','Estado','select',false);opt(statusFilter,'','Todos los estados');options(statusFilter,[...states,'Validado y cerrado']);const priorityFilter=field(filters,'filter_priority','Prioridad','select',false);opt(priorityFilter,'','Todas');opt(priorityFilter,'urgent','🚨 Urgentes');opt(priorityFilter,'normal','Normales');
    if(clean)filterBox.hidden=true;const list=el(panel,'div',undefined,'sync-list');
    dateFilter.onchange=()=>{filterDate=dateFilter.value;render();};statusFilter.onchange=()=>{filterStatus=statusFilter.value;render();};priorityFilter.onchange=()=>{filterPriority=priorityFilter.value;render();};
    function render(){if(!valid())return;list.replaceChildren();cardToggles.clear();const visible=rows.filter(j=>(!filterDate||j.scheduled_date===filterDate)&&(!filterStatus||j.status===filterStatus)&&(!filterPriority||(filterPriority==='urgent')===parseTask(j.tasks).urgent));const urgent=visible.filter(j=>parseTask(j.tasks).urgent&&!closed(j.status)).length;listTitle.textContent=(mode==='parts'?'Servicios y partes':'Servicios')+' · '+visible.length+(urgent?' · 🚨 '+urgent:'');if(!visible.length){el(list,'p',rows.length?'No hay servicios con estos filtros.':'No hay servicios asignados.','sync-empty');return;}let day='';for(const j of visible){if(day!==j.scheduled_date){day=j.scheduled_date;el(list,'h4',dateLabel(day),'sync-day');}makeCard(j);}}
    async function load(automatic=false){if(!valid()||loading||(automatic&&expandedId))return;loading=true;const oldRows=JSON.stringify(rows),oldEvents=eventsReady;const emptyBefore=!rows.length;
      setBusy(refresh,true,clean?'↻':'Actualizar servicios',clean?'↻':'Actualizando servicios…');if(!clean)tell(msg,'loading','Consultando servicios en Supabase…');
      try{let q=lilucSupabase.from('jobs').select('id,client_name,phone,address,tasks,scheduled_date,scheduled_time,status,assigned_worker_id').order('scheduled_date').order('scheduled_time');if(role==='worker')q=q.eq('assigned_worker_id',uid);const {data,error}=await q;if(!valid())return;if(error)throw error;const incoming=data||[];if(automatic&&expandedId)return false;
        // Read-only capability check. If the migration is absent, do not pretend
        // history or arrival can be recorded; leave the known-good agenda usable.
        try {const probe=await lilucSupabase.from('liluc_service_events').select('id').limit(1);eventsReady=!probe.error;}
        catch {eventsReady=false;}
        if(!valid())return;
        if(automatic&&expandedId){eventsReady=oldEvents;return false;} // A card opened during polling: don't replace its draft.
        rows=incoming;statsEpoch++;statsPending=null;stats(role,rows);if(!automatic||emptyBefore||oldRows!==JSON.stringify(rows)||oldEvents!==eventsReady)render();
        if(clean){if(msg.dataset.state==='error')msg.textContent='';refresh.dataset.updated='true';setTimeout(()=>{refresh.dataset.updated='false'},1200);}else tell(msg,'success',`✓ ${rows.length===1?'1 servicio actualizado':rows.length+' servicios actualizados'}.`);last.textContent='Última actualización: '+new Date().toLocaleTimeString('es-ES',{hour:'2-digit',minute:'2-digit',second:'2-digit',timeZone:'Europe/Madrid'});return true;}
      catch(e){if(valid()){tell(msg,'error','No se pudieron actualizar los servicios: '+e.message+(rows.length?' · Mostrando los datos de la última consulta.':''));if(!rows.length&&!expandedId)list.replaceChildren();}}
      finally{if(valid()){loading=false;setBusy(refresh,false,clean?'↻':'Actualizar servicios','');}}}
    refresh.onclick=()=>load(false);
    if(clean)autoRefresh=()=>{if(valid()&&!panel.hidden&&!document.hidden&&!expandedId)return load(true);};
    function makeCard(j){
      const info=parseTask(j.tasks);
      const card=el(list,'article',undefined,'sync-card');card.dataset.urgent=String(info.urgent);card.dataset.job=j.id;
      const summary=button(card,'','sync-compact');summary.setAttribute('aria-controls','sync-detail-'+j.id);
      const tradeIcon=el(summary,'span',trades[info.trade],'sync-trade-icon');tradeIcon.setAttribute('aria-hidden','true');
      const titleArea=el(summary,'span',undefined,'sync-compact-main');
      el(titleArea,'span',j.client_name||'Cliente sin nombre','sync-client');
      el(titleArea,'span',info.trade+' · '+(j.address||'Sin dirección'),'sync-subline');
      const bottom=el(titleArea,'span',undefined,'sync-compact-bottom');
      el(bottom,'span',timeLabel(j.scheduled_time),'sync-time');
      const status=el(bottom,'span',compactStatus(j.status),'sync-badge');status.title=j.status||'Sin estado';status.setAttribute('aria-label',j.status||'Sin estado');status.dataset.tone=closed(j.status)?'success':j.status==='Operario en domicilio'?'success':j.status==='En curso'?'active':['Cita confirmada','Cita modificada'].includes(j.status)?'info':'warning';
      const end=el(summary,'span',undefined,'sync-compact-end');const chevron=el(end,'span','›','sync-chevron');chevron.setAttribute('aria-hidden','true');
      if(info.urgent){const alert=el(end,'span','🚨 URGENTE','sync-urgent');alert.setAttribute('aria-label','Prioridad urgente');}
      const detail=el(card,'div',undefined,'sync-card-detail');detail.id='sync-detail-'+j.id;
      function toggle(open){detail.hidden=!open;summary.setAttribute('aria-expanded',String(open));chevron.textContent=open?'⌄':'›';card.dataset.expanded=String(open);}
      cardToggles.set(j.id,toggle);toggle(expandedId===j.id);
      summary.onclick=()=>{if(!valid())return;const was=expandedId===j.id;expandedId=was?null:j.id;for(const [id,set] of cardToggles)set(id===expandedId);};
      const facts=el(detail,'dl',undefined,'sync-facts');const item=(name,value)=>{el(facts,'dt',name);el(facts,'dd',value);};item('Dirección',j.address||'No indicada');item('Contacto',j.phone||'No indicado');item('Operario',role==='worker'?window.proName:(workerNames.get(j.assigned_worker_id)||'Operario no disponible'));item('Fecha',dateLabel(j.scheduled_date));item('Horario',timeLabel(j.scheduled_time));item('Gremio',info.trade);item('Prioridad',info.urgent?'🚨 Urgente':'Normal');item('Trabajo',info.description||'No indicado');
      if(role==='admin'){
        const priorityForm=el(detail,'form',undefined,'sync-priority-edit');const editFields=el(priorityForm,'div',undefined,'sync-fields');const editTrade=field(editFields,'edit_trade','Gremio','select');options(editTrade,Object.keys(trades));editTrade.value=info.trade;const editPriority=field(editFields,'edit_priority','Prioridad','select');opt(editPriority,'normal','Normal');opt(editPriority,'urgent','🚨 Urgente');editPriority.value=info.urgent?'urgent':'normal';const editSave=button(priorityForm,'Guardar gremio y prioridad','sync-secondary');editSave.type='submit';const editMessage=feedback(priorityForm);
        priorityForm.onsubmit=async e=>{e.preventDefault();if(!valid()||editSave.disabled)return;const next=serializeTask(info.description,editTrade.value,editPriority.value==='urgent');setBusy(editSave,true,'Guardar gremio y prioridad','Guardando prioridad…');tell(editMessage,'loading','Guardando cambios…');try{const {error}=await lilucSupabase.from('jobs').update({tasks:next}).eq('id',j.id).eq('tasks',j.tasks).select('id').single();if(error)throw error;if(!valid())return;rows=rows.map(r=>r.id===j.id?{...r,tasks:next}:r);stats(role,rows);render();tell(msg,'success','✓ Gremio y prioridad guardados correctamente.');}catch(e){if(valid())tell(editMessage,'error','No se pudo guardar la prioridad. Actualiza el servicio y comprueba los permisos: '+e.message);}finally{if(valid())setBusy(editSave,false,'Guardar gremio y prioridad','');}};
      }
      const actions=el(detail,'div',undefined,'sync-actions');if(j.phone&&/\d/.test(j.phone)&&!/^0[\s0]*$/.test(j.phone)){const a=el(actions,'a','Llamar','sync-link');a.href='tel:'+encodeURIComponent(j.phone);}if(j.address){const map=el(actions,'a','GPS / mapa','sync-link');map.href='https://www.google.com/maps/dir/?api=1&destination='+encodeURIComponent(j.address);map.target='_blank';map.rel='noopener noreferrer';}
      const actionMessage=feedback(detail);
      // A compact, explicit action. Status is never painted green until the
      // server has committed the intervention and returns the updated service.
      const visits=el(detail,'div',undefined,'sync-visit');
      const history=el(detail,'details',undefined,'sync-details sync-history');
      el(history,'summary','Historial de intervenciones');
      const timeline=el(history,'div',undefined,'sync-timeline');
      const historyStatus=feedback(history);
      const reloadHistory=button(history,'Actualizar historial');
      const visibleEvents=()=>valid()&&expandedId===j.id;
      let eventBusy=false,historyBusy=false,arrivalTimeLabel=null;
      const isArrived=j.status==='Operario en domicilio';
      async function readHistory(){
        if(!eventsReady||historyBusy||!visibleEvents())return;
        historyBusy=true;setBusy(reloadHistory,true,'Actualizar historial','Consultando…');tell(historyStatus,'loading','Consultando historial…');
        try{
          const {data,error}=await lilucSupabase.from('liluc_service_events').select('id,author_name,kind,comment,logged_at,visit_date,visit_time').eq('job_id',j.id).order('logged_at',{ascending:false}).order('id',{ascending:false}).limit(100);
          if(error)throw error;if(!visibleEvents())return;
          timeline.replaceChildren();
          const latest=(data||[]).find(record=>record.kind==='arrival'&&record.visit_date===j.scheduled_date&&hour(record.visit_time)===hour(j.scheduled_time));
          if(arrivalTimeLabel&&latest)arrivalTimeLabel.textContent=latest.author_name+' · '+new Date(latest.logged_at).toLocaleTimeString('es-ES',{timeZone:'Europe/Madrid',hour:'2-digit',minute:'2-digit'});
          const titles={arrival:'Llegada confirmada',no_contact:'Cliente no localizado',note:'Nota de intervención'};
          for(const record of data||[]){
            const entry=el(timeline,'article',undefined,'sync-event');
            entry.dataset.kind=record.kind;
            const head=el(entry,'div',undefined,'sync-event-head');
            el(head,'time',new Date(record.logged_at).toLocaleString('es-ES',{timeZone:'Europe/Madrid',dateStyle:'short',timeStyle:'short'}));
            el(head,'strong',record.author_name||'Usuario');
            el(entry,'strong',titles[record.kind]||'Intervención','sync-event-kind');
            if(record.comment)el(entry,'p',record.comment,'sync-event-comment');
          }
          tell(historyStatus,'success',data?.length?data.length===100?'Últimas 100 intervenciones.':data.length+' intervenciones registradas.':'Sin intervenciones registradas.');
        }catch(e){if(visibleEvents())tell(historyStatus,'error','No se pudo consultar el historial. '+e.message);}
        finally{historyBusy=false;if(valid())setBusy(reloadHistory,false,'Actualizar historial','');}
      }
      reloadHistory.onclick=readHistory;history.open=historyOpenId===j.id;
      history.ontoggle=()=>{if(history.open&&visibleEvents()){historyOpenId=j.id;readHistory();}else if(historyOpenId===j.id&&!history.open)historyOpenId=null;};
      async function recordEvent(kind,comment,control){
        if(!eventsReady||!visibleEvents()||eventBusy||loading)return;
        if(kind!=='arrival'&&!comment.trim()){tell(actionMessage,'error','Escribe un comentario antes de guardar.');return;}
        eventBusy=true;control.disabled=true;control.setAttribute('aria-busy','true');tell(actionMessage,'loading','Registrando intervención…');
        try {
          const {error}=await lilucSupabase.from('liluc_service_events').insert({job_id:j.id,kind,comment:comment.trim()});
          if(error)throw error;if(!valid())return;
          historyOpenId=j.id;expandedId=j.id;
          const refreshed=await load();
          if(valid()&&refreshed)tell(msg,'success',kind==='arrival'?'✓ Llegada registrada en el servidor.':kind==='no_contact'?'✓ Intento de contacto registrado.':'✓ Nota registrada en el historial.');
        }catch(e){if(visibleEvents())tell(actionMessage,'error','No se pudo registrar la intervención: '+e.message);}
        finally{eventBusy=false;if(valid()){control.disabled=false;control.setAttribute('aria-busy','false');}}
      }
      if(!eventsReady){
        el(visits,'p','Llegada e historial pendientes de activar en el servidor de pruebas.','sync-note');
        reloadHistory.disabled=true;el(timeline,'p','El historial aún no está disponible.','sync-note');
      }else{
        if((role==='worker'&&!closed(j.status))||isArrived){
          if(isArrived||j.status==='En curso'){
            const confirmed=el(visits,'div',undefined,'sync-arrival sync-arrival-confirmed');el(confirmed,'span','','sync-arrival-icon');const label=el(confirmed,'span',undefined,'sync-arrival-label');el(label,'strong',isArrived?'Operario en domicilio':'Trabajo en ejecución');arrivalTimeLabel=el(label,'small','Hora disponible en el historial');
          }else{
            const arrival=button(visits,'','sync-arrival');el(arrival,'span','','sync-arrival-icon');const label=el(arrival,'span',undefined,'sync-arrival-label');el(label,'strong','Confirmar llegada');el(label,'small','Registrar hora en la oficina');el(arrival,'span','›','sync-arrival-chevron');
            arrival.onclick=()=>recordEvent('arrival','',arrival);
          }
        }
        if(!closed(j.status)){
          const form=el(history,'form',undefined,'sync-event-form');
          const kind=field(form,'event_kind','Tipo de intervención','select');opt(kind,'note','Nota de intervención');if(role==='worker')opt(kind,'no_contact','Cliente no localizado');
          const comment=field(form,'event_comment','Comentario','textarea');comment.maxLength=2000;comment.rows=3;comment.placeholder='Describe lo sucedido o qué queda pendiente.';
          const save=button(form,'Registrar intervención','sync-primary');save.type='submit';form.onsubmit=e=>{e.preventDefault();return recordEvent(kind.value,comment.value,save);};
        }
        if(role==='worker'&&!closed(j.status)){
          const noContact=button(visits,'Cliente no localizado','sync-secondary');
          noContact.onclick=()=>{history.open=true;historyOpenId=j.id;const kind=history.querySelector('[name="event_kind"]');const comment=history.querySelector('[name="event_comment"]');if(kind)kind.value='no_contact';if(comment)comment.focus();readHistory();};
        }
        if(history.open&&visibleEvents())readHistory();
      }
      const report=el(detail,'details',undefined,'sync-details');el(report,'summary','Parte digital');report.open=mode==='parts';const reportList=el(report,'div');const read=button(report,'Consultar partes');
      read.onclick=async()=>{if(!valid()||read.disabled)return;setBusy(read,true,'Consultar partes','Consultando partes…');tell(actionMessage,'loading','Consultando partes…');try{let q=lilucSupabase.from('work_logs').select('id,started_at,ended_at,description,materials_notes,customer_rating,customer_notes,signature_path,video_path').eq('job_id',j.id);if(role==='worker')q=q.eq('worker_id',uid);const {data,error}=await q;if(!valid())return;if(error)throw error;reportList.replaceChildren();for(const x of data||[]){const p=el(reportList,'div',undefined,'sync-report-item');el(p,'strong',new Date(x.started_at).toLocaleString('es-ES')+' — '+(x.ended_at?new Date(x.ended_at).toLocaleString('es-ES'):'En curso'));for(const [label,val] of [['Trabajo',x.description],['Materiales',x.materials_notes],['Valoración',x.customer_rating],['Observaciones',x.customer_notes]])if(val)el(p,'p',label+': '+val);}tell(actionMessage,'success',data?.length?`${data.length} parte(s) consultado(s).`:'No hay partes registrados.');}catch(e){if(valid())tell(actionMessage,'error','No se pudieron consultar los partes: '+e.message);}finally{if(valid())setBusy(read,false,'Consultar partes','');}};
      if(role==='worker'&&!closed(j.status)){
        const start=button(report,'Registrar inicio','sync-primary');start.onclick=async()=>{if(!valid()||start.disabled)return;setBusy(start,true,'Registrar inicio','Registrando inicio…');tell(actionMessage,'loading','Guardando inicio…');try{let {data,error}=await lilucSupabase.from('work_logs').select('id').eq('job_id',j.id).eq('worker_id',uid).is('ended_at',null);if(!valid())return;if(error)throw error;if(!data.length){({error}=await lilucSupabase.from('work_logs').insert({job_id:j.id,worker_id:uid,started_at:new Date().toISOString()}));if(error)throw error;}if(valid())tell(actionMessage,'success',data.length?'Ya existe un parte abierto.':'✓ Inicio registrado.');}catch(e){if(valid())tell(actionMessage,'error','No se pudo registrar el inicio: '+e.message);}finally{if(valid())setBusy(start,false,'Registrar inicio','');}};
        const form=el(report,'form',undefined,'sync-report');const fields={};for(const [k,label] of [['description','Trabajos realizados'],['materials_notes','Materiales utilizados'],['customer_notes','Observaciones']])fields[k]=field(form,k,label,'textarea',false);
        const rating=field(form,'customer_rating','Valoración del cliente','select');options(rating,['Estoy satisfecho','Con observaciones','No conforme','Cliente ausente']);const dni=field(form,'customer_dni','DNI (opcional)','text',false);el(form,'p','Firma del cliente');const canvas=el(form,'canvas',undefined,'sync-signature');canvas.width=600;canvas.height=200;const ctx=canvas.getContext('2d');let drawing=false,signed=false;ctx.lineWidth=3;ctx.lineCap='round';const point=e=>{const b=canvas.getBoundingClientRect();return [(e.clientX-b.left)*canvas.width/b.width,(e.clientY-b.top)*canvas.height/b.height];};canvas.onpointerdown=e=>{drawing=true;canvas.setPointerCapture(e.pointerId);ctx.beginPath();ctx.moveTo(...point(e));};canvas.onpointermove=e=>{if(drawing){ctx.lineTo(...point(e));ctx.stroke();signed=true;}};canvas.onpointerup=canvas.onpointercancel=()=>drawing=false;
        const reportActions=el(form,'div',undefined,'sync-actions');const clear=button(reportActions,'Borrar firma');clear.onclick=()=>{ctx.clearRect(0,0,600,200);signed=false;};const save=button(reportActions,'Guardar parte','sync-primary');save.type='submit';
        form.onsubmit=async e=>{e.preventDefault();if(!valid()||save.disabled)return;if(!signed&&rating.value!=='Cliente ausente'){tell(actionMessage,'error','Falta la firma del cliente.');return;}setBusy(save,true,'Guardar parte','Guardando parte…');tell(actionMessage,'loading','Guardando parte en Supabase…');try{const {data,error}=await lilucSupabase.from('work_logs').select('id').eq('job_id',j.id).eq('worker_id',uid).is('ended_at',null).single();if(error)throw error;if(!valid())return;const row={ended_at:new Date().toISOString(),customer_rating:rating.value,customer_dni:dni.value.trim()||null};for(const k in fields)row[k]=fields[k].value;if(signed){const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));if(!blob)throw new Error('No se pudo leer la firma');if(!valid())return;const path=j.id+'/'+crypto.randomUUID()+'.png';const upload=await lilucSupabase.storage.from('job-report-media').upload(path,blob,{contentType:'image/png'});if(upload.error)throw upload.error;row.signature_path=path;}if(!valid())return;const result=await lilucSupabase.from('work_logs').update(row).eq('id',data.id).eq('worker_id',uid).select('id').single();if(result.error)throw result.error;if(valid()){tell(actionMessage,'success','✓ Parte guardado correctamente.');form.reset();clear.click();}}catch(e){if(valid())tell(actionMessage,'error','No se pudo guardar el parte: '+e.message);}finally{if(valid())setBusy(save,false,'Guardar parte','');}};
        const stateDetails=el(detail,'details',undefined,'sync-details sync-state-disclosure');el(stateDetails,'summary','Estado y cita');const statusForm=el(stateDetails,'form',undefined,'sync-state');const stateFields=el(statusForm,'div',undefined,'sync-fields');const state=field(stateFields,'status','Estado','select');const editStates=states.filter(v=>!['Operario en domicilio','Cliente no localizado'].includes(v));
        options(state,editStates);if(!editStates.includes(j.status))opt(state,j.status,j.status);state.value=j.status;
        el(statusForm,'p','Para informar llegada o cliente no localizado, utiliza la sección de intervenciones.','sync-note');const date=field(stateFields,'date','Fecha de cita','date');date.value=j.scheduled_date;const slot=field(stateFields,'time','Franja horaria','select');slots.forEach(v=>opt(slot,v,timeLabel(v)));if(!slots.includes(hour(j.scheduled_time)))opt(slot,hour(j.scheduled_time),hour(j.scheduled_time));slot.value=hour(j.scheduled_time);const saveState=button(statusForm,'Guardar estado y cita','sync-primary');saveState.type='submit';const stateMessage=feedback(statusForm);
        statusForm.onsubmit=async e=>{e.preventDefault();if(!valid()||saveState.disabled)return;const changed=date.value!==j.scheduled_date||slot.value!==hour(j.scheduled_time);const next=changed?'Cita modificada':state.value;if(!next||!date.value||!slot.value)return;
        if(['Operario en domicilio','Cliente no localizado'].includes(next)){tell(stateMessage,'error','Registra la intervención desde su apartado o selecciona otro estado.');return;}setBusy(saveState,true,'Guardar estado y cita','Guardando cambios…');tell(stateMessage,'loading','Guardando estado…');try{const {error}=await lilucSupabase.from('jobs').update({status:next,scheduled_date:date.value,scheduled_time:slot.value}).eq('id',j.id).eq('assigned_worker_id',uid).select('id').single();if(error)throw error;if(!valid())return;tell(msg,'success','✓ Estado y cita guardados.');status.textContent=compactStatus(next);status.dataset.tone=closed(next)?'success':next==='En curso'?'active':'info';rows=rows.map(r=>r.id===j.id?{...r,status:next,scheduled_date:date.value,scheduled_time:slot.value}:r);stats(role,rows);render();tell(msg,'success','✓ Estado y cita guardados correctamente.');}catch(e){if(valid())tell(stateMessage,'error','No se pudo guardar: '+e.message);}finally{if(valid())setBusy(saveState,false,'Guardar estado y cita','');}};
      }
    }
    await load();if(valid())window.scrollTo(0,0);
  }
  window.lilucSyncOpen=open;
  for(const id of ['workerNav','proNav'])g(id).addEventListener('click',e=>{const b=e.target.closest('button');if(b&&b.getAttribute('aria-label')!=='Más')close();},true);
  for(const b of g('navMore37').querySelectorAll('button'))b.addEventListener('click',close,true);
  for(const b of g('more').querySelectorAll('button'))b.addEventListener('click',close,true);
  // Keep the older test entry point but route it to the same synchronized screen.
  for(const id of ['more','navMore37']){const b=button(g(id),'Servicios sincronizados','sync-secondary');b.dataset.syncEntry='1';b.onclick=()=>open();}
  // The legacy simulation screens remain in the original backup, not in authenticated navigation.
  const previous=window.proRefresh;window.proRefresh=()=>{previous();const session=key();if(owner!==session){owner=session;statsEpoch++;statsPending=null;close();if(session){setStatsStatus('loading');metrics();}else setStatsStatus('idle');}if(viewOwner&&viewOwner===session&&!panel.hidden)hideOther(window.proRole);};
  window.addEventListener('focus',()=>{if(key()){if(autoRefresh)autoRefresh();else metrics();}});
  document.addEventListener('visibilitychange',()=>{if(key()&&!document.hidden&&autoRefresh)autoRefresh();});
  setInterval(()=>{if(key()&&!document.hidden){if(autoRefresh)autoRefresh();else if(panel.hidden)metrics();}},20000);
  window.proRefresh();
})();
