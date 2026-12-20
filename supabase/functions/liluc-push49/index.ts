import { createClient } from "npm:@supabase/supabase-js@2.120.1";
import webpush from "npm:web-push@3.6.7";
import { timingSafeEqual, createHmac } from "node:crypto";
import { Buffer } from "node:buffer";

const origin="https://djeducyr-tech.github.io";
const appUrl=origin+"/liluc-stock/pruebas-v49/";
const expectedProject="https://kwwnoitssrlmwftovunc.supabase.co";
const url=Deno.env.get("SUPABASE_URL")||"";
const serviceKey=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")||(()=>{try{return Object.values(JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS")||"{}"))[0] as string||""}catch{return ""}})();
const db=createClient(url,serviceKey,{auth:{persistSession:false,autoRefreshToken:false}});
const cors={"Access-Control-Allow-Origin":origin,"Access-Control-Allow-Headers":"authorization, apikey, x-client-info, content-type","Access-Control-Allow-Methods":"POST, OPTIONS","Vary":"Origin"};
function respond(data:unknown,status=200){return new Response(JSON.stringify(data),{status,headers:{...cors,"Content-Type":"application/json","Cache-Control":"no-store"}})}
const uuid=(s:unknown):s is string=>typeof s==="string"&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s);
function endpointOK(endpoint:unknown):endpoint is string {
  if(typeof endpoint!=="string"||endpoint.length>2048)return false;
  try{
    const u=new URL(endpoint);const host=u.hostname.toLowerCase();
    return u.protocol==="https:"&&!u.port&&!u.username&&!u.password&&!u.hash&&u.pathname.length>1&&
      (host==="web.push.apple.com"||host.endsWith(".push.apple.com")||host==="fcm.googleapis.com"||host==="updates.push.services.mozilla.com");
  }catch{return false}
}
function keyOK(s:unknown,bytes:number){try{return typeof s==="string"&&/^[A-Za-z0-9_-]+$/.test(s)&&Buffer.from(s,"base64url").length===bytes}catch{return false}}
function urgent(tasks:unknown){return /^Gremio: [^\n]+ · Prioridad: Urgente\r?\n\r?\n/.test(String(tasks||""))||/^\s*(?:🚨\s*)?(?:\[URGENTE\]\s*|URGENTE\s*[:–-]\s*)/i.test(String(tasks||""))}
function closed(status:unknown){return ["Finalizado","Finalizado con observaciones","Validado y cerrado"].includes(String(status))}
const configTable="liluc_push_config49",deviceTable="liluc_push_devices49",eventTable="liluc_push_events49";
async function getConfig(){
  const {data,error}=await db.from(configTable).select("vapid_public,vapid_private,dispatch_secret").eq("id",1).single();
  if(error||!data)throw Error("config");
  return data;
}
async function vapid(){
  let c=await getConfig();
  if(!c.vapid_public){
    const keys=webpush.generateVAPIDKeys();
    const u=await db.from(configTable).update({vapid_public:keys.publicKey,vapid_private:keys.privateKey}).eq("id",1).is("vapid_public",null);
    if(u.error)throw Error("key_init");c=await getConfig();
  }
  if(!keyOK(c.vapid_public,65)||!keyOK(c.vapid_private,32))throw Error("key_invalid");
  return {subject:appUrl,publicKey:c.vapid_public,privateKey:c.vapid_private};
}
function sessionId(token:string):string|null{
  // Only called after Supabase Auth validates the exact bearer token.
  try{const id=JSON.parse(Buffer.from(token.split(".")[1],"base64url").toString("utf8")).session_id;return uuid(id)?id:null}catch{return null}
}
function equal(a:string,b:string){const x=Buffer.from(a),y=Buffer.from(b);return x.length===y.length&&timingSafeEqual(x,y)}
async function workerAuth(req:Request){
  const token=(req.headers.get("authorization")||"").match(/^Bearer (\S+)$/i)?.[1];
  if(!token||token.length>12000)return null;
  const {data,error}=await db.auth.getUser(token);if(error||!data.user)return null;
  const session=sessionId(token);if(!session)return null;
  const p=await db.from("profiles").select("role").eq("id",data.user.id).single();
  if(p.error||!["admin","worker"].includes(p.data?.role))return null;
  return {id:data.user.id,role:p.data.role,session};
}
async function sendDevice(device:any,event:any,keys:any){
  if(!endpointOK(device.endpoint)||!keyOK(device.p256dh,65)||!keyOK(device.auth_secret,16))return {ok:false,expired:true};
  try{
    const payload=JSON.stringify(event.chat_message_id?
      {kind:"chat",messageId:event.chat_message_id,peerId:event.sender_id,urgent:event.urgent}:
      {jobId:event.job_id,eventId:event.id,urgent:event.urgent});
    const details=webpush.generateRequestDetails({endpoint:device.endpoint,keys:{p256dh:device.p256dh,auth:device.auth_secret}},payload,{
      vapidDetails:keys,TTL:event.urgent?3600:7200,urgency:event.urgent?"high":"normal",
      topic:(event.chat_message_id||event.job_id).replace(/-/g,""),contentEncoding:"aes128gcm"
    });
    const headers=new Headers(details.headers as Record<string,string>);headers.delete("content-length");
    // Prevent redirects to untrusted hosts; never include customer data or credentials in logs.
    const response=await fetch(device.endpoint,{method:"POST",headers,body:details.body,redirect:"error",signal:AbortSignal.timeout(8000)});
    await response.body?.cancel();
    return {ok:response.ok,expired:response.status===404||response.status===410,transient:response.status===429||response.status>=500};
  }catch{return {ok:false,expired:false,transient:true}}
}
async function processEvent(event:any) {
  const claimed=await db.from(eventTable).update({state:"sending",attempts:event.attempts+1,next_attempt_at:new Date(Date.now()+90000).toISOString()})
    .eq("id",event.id).eq("state",event.state).eq("attempts",event.attempts).select("id").maybeSingle();
  if(claimed.error||!claimed.data)return;
  const attempt=event.attempts+1;
  const finish=async(values:any)=>{
    const u=await db.from(eventTable).update(values).eq("id",event.id).eq("state","sending").eq("attempts",attempt);if(u.error)throw Error("finish");
  };
  const retry=async()=>finish({state:attempt>=4?"failed":"pending",next_attempt_at:new Date(Date.now()+60000*attempt).toISOString()});
  try{
    if(event.chat_message_id){
      const m=await db.from("liluc_chat_messages49").select("sender_id,recipient_id,urgent,read_at").eq("id",event.chat_message_id).maybeSingle();
      if(m.error)throw Error("message");
      if(!m.data||m.data.recipient_id!==event.worker_id||m.data.urgent!==event.urgent||m.data.read_at){await finish({state:"cancelled"});return}
      const pair=await db.from("profiles").select("id,role").in("id",[m.data.sender_id,m.data.recipient_id]);
      if(pair.error)throw Error("pair");
      if(pair.data?.length!==2||!pair.data.some(x=>x.role==="admin")||!pair.data.some(x=>x.role==="worker")){await finish({state:"cancelled"});return}
      event.sender_id=m.data.sender_id;
    }else{
      const j=await db.from("jobs").select("id,assigned_worker_id,status,tasks").eq("id",event.job_id).maybeSingle();
      if(j.error)throw Error("job");
      if(!j.data||j.data.assigned_worker_id!==event.worker_id||closed(j.data.status)||urgent(j.data.tasks)!==event.urgent||event.ack_at){await finish({state:"cancelled"});return}
      const p=await db.from("profiles").select("role").eq("id",event.worker_id).maybeSingle();
      if(p.error)throw Error("profile");
      if(p.data?.role!=="worker"){await finish({state:"cancelled"});return}
    }
    const d=await db.from(deviceTable).select("endpoint,p256dh,auth_secret").eq("worker_id",event.worker_id).order("updated_at",{ascending:false}).limit(5);
    if(d.error)throw Error("devices");
    if(!d.data?.length){await finish({state:"no_device"});return}
    const keys=await vapid();
    const results=await Promise.all(d.data.map(async(device:any)=>{
      const result=await sendDevice(device,event,keys);
      if(result.expired)await db.from(deviceTable).delete().eq("endpoint",device.endpoint).eq("worker_id",event.worker_id);
      return result
    }));
    const good=results.filter(r=>r.ok).length,bad=results.length-good;
    if(good){await finish({state:"sent",sent_count:good,failed_count:bad,sent_at:new Date().toISOString()});return}
    if(results.some(r=>r.transient)){await retry();return}
    await finish({state:results.every(r=>r.expired)?"no_device":"failed",failed_count:bad});
  }catch{await retry().catch(()=>{});}
}
async function dispatch(){
  const now=new Date().toISOString();
  const due=await db.from(eventTable).select("id,job_id,chat_message_id,worker_id,urgent,state,attempts,ack_at").in("state",["pending","sending"]).lt("attempts",4).lte("next_attempt_at",now)
    .gte("created_at",new Date(Date.now()-86400000).toISOString()).order("urgent",{ascending:false}).order("created_at").limit(10);
  if(due.error)throw Error("queue");
  // Each event obtains an atomic claim, even with overlapping cron/trigger invocations.
  for(let i=0;i<(due.data||[]).length;i+=3)await Promise.all(due.data.slice(i,i+3).map(processEvent));
  return respond({ok:true,processed:due.data?.length||0});
}
// Chat access is brokered by the authenticated Edge Function. Each query is
// explicitly scoped to both participants; private tables have no client grants.
const messages="liluc_chat_messages49";
async function chat(user:{id:string,role:string,session:string},b:any){
  const peerRole=user.role==="admin"?"worker":"admin";
  if(b.action==="chat_peers"){
    const {data,error}=await db.from("profiles").select("id,full_name").eq("role",peerRole).order("full_name").limit(100);
    if(error)throw Error("peers");
    const peers=data||[];
    const unread=await db.from(messages).select("sender_id").eq("recipient_id",user.id).is("read_at",null).limit(1000);
    if(unread.error)throw Error("unread");
    const counts=new Map<string,number>();
    for(const row of unread.data||[])counts.set(row.sender_id,(counts.get(row.sender_id)||0)+1);
    return respond({peers:peers.map(p=>({id:p.id,name:p.full_name,unread:counts.get(p.id)||0}))});
  }
  if(!uuid(b.peerId)||b.peerId===user.id)return respond({error:"Destinatario inválido"},400);
  const peer=await db.from("profiles").select("role").eq("id",b.peerId).maybeSingle();
  if(peer.error)throw Error("peer");
  if(peer.data?.role!==peerRole)return respond({error:"Conversación no disponible"},403);
  const pairFilter=`and(sender_id.eq.${user.id},recipient_id.eq.${b.peerId}),and(sender_id.eq.${b.peerId},recipient_id.eq.${user.id})`;
  if(b.action==="chat_list"){
    let q=db.from(messages).select("id,sender_id,recipient_id,body,urgent,created_at,read_at,liluc_push_events49(state,sent_count,failed_count)").or(pairFilter);
    if(b.before!==undefined){
      if(typeof b.before!=="string"||!Number.isFinite(Date.parse(b.before)))return respond({error:"Fecha inválida"},400);
      q=q.lt("created_at",new Date(b.before).toISOString());
    }
    const {data,error}=await q.order("created_at",{ascending:false}).order("id",{ascending:false}).limit(100);
    if(error)throw Error("history");
    return respond({messages:(data||[]).map((m:any)=>{
      const e=Array.isArray(m.liluc_push_events49)?m.liluc_push_events49[0]:m.liluc_push_events49;
      const {liluc_push_events49:_,...row}=m;
      return {...row,push:row.sender_id===user.id?(e||null):null};
    }),hasMore:(data||[]).length===100});
  }
  if(b.action==="chat_send"){
    if(!uuid(b.messageId)||typeof b.body!=="string"||typeof b.urgent!=="boolean")return respond({error:"Mensaje inválido"},400);
    const body=b.body.trim();if(!body||body.length>2000)return respond({error:"Escribe entre 1 y 2000 caracteres"},400);
    // Client-generated id allows safe retry after a network interruption.
    const existing=await db.from(messages).select("id,sender_id,recipient_id,body,urgent").eq("id",b.messageId).maybeSingle();
    if(existing.error)throw Error("lookup");
    if(existing.data){
      const m=existing.data;
      if(m.sender_id!==user.id||m.recipient_id!==b.peerId||m.body!==body||m.urgent!==b.urgent)return respond({error:"Identificador de mensaje ya utilizado"},409);
      return respond({ok:true,id:m.id});
    }
    const insert=await db.from(messages).insert({id:b.messageId,sender_id:user.id,recipient_id:b.peerId,body,urgent:b.urgent});
    if(insert.error){
      if(insert.error.message?.includes("chat rate limit"))return respond({error:"Demasiados mensajes. Espera un minuto."},429);
      throw Error("send");
    }
    return respond({ok:true,id:b.messageId});
  }
  if(b.action==="chat_read"){
    if(!Array.isArray(b.messageIds)||!b.messageIds.length||b.messageIds.length>100||!b.messageIds.every(uuid))return respond({error:"Mensajes inválidos"},400);
    const read=await db.from(messages).update({read_at:new Date().toISOString()}).eq("recipient_id",user.id).eq("sender_id",b.peerId).in("id",b.messageIds).is("read_at",null);
    if(read.error)throw Error("read");
    return respond({ok:true});
  }
  return respond({error:"Acción desconocida"},400);
}
Deno.serve(async(req:Request)=>{
  if(url.replace(/\/$/,"")!==expectedProject)return respond({error:"Entorno incorrecto"},503);
  const requestOrigin=req.headers.get("origin");if(requestOrigin&&requestOrigin!==origin)return respond({error:"Origen no autorizado"},403);
  if(req.method==="OPTIONS")return new Response(null,{status:204,headers:cors});
  if(req.method!=="POST")return respond({error:"Método no permitido"},405);
  try{
    const raw=await req.text();if(raw.length>16000)return respond({error:"Solicitud demasiado grande"},413);
    let b:any;try{b=JSON.parse(raw)}catch{return respond({error:"Solicitud inválida"},400)}
    if(!b||typeof b!=="object")return respond({error:"Solicitud inválida"},400);
    if(b.action==="dispatch"||b.action==="bootstrap"){
      const timestamp=req.headers.get("x-liluc-time")||"",nonce=req.headers.get("x-liluc-nonce")||"",sig=req.headers.get("x-liluc-signature")||"";
      if(requestOrigin||!/^\d{10}$/.test(timestamp)||!uuid(nonce)||!/^\w{64}$/.test(sig)||Math.abs(Date.now()/1000-Number(timestamp))>90)return respond({error:"No autorizado"},401);
      const c=await getConfig();
      const expected=createHmac("sha256",c.dispatch_secret).update(b.action+"|"+timestamp+"|"+nonce).digest("hex");
      if(!equal(sig,expected))return respond({error:"No autorizado"},401);
      // One-time request; a captured signature can neither be altered nor replayed.
      const claim=await db.from("liluc_push_dispatch_nonces49").insert({nonce});
      if(claim.error)return respond({error:"Solicitud ya utilizada o no disponible"},409);
      if(b.action==="bootstrap"){await vapid();return respond({ok:true,initialized:true})}
      return await dispatch();
    }
    const user=await workerAuth(req);if(!user)return respond({error:"Sesión no autorizada"},401);
    if(b.action==="admin_status"&&user.role==="admin"){
      if(!Array.isArray(b.jobIds)||b.jobIds.length>100||!b.jobIds.every(uuid))return respond({error:"Servicios inválidos"},400);
      if(!b.jobIds.length)return respond({events:[]});
      const {data,error}=await db.from(eventTable).select("job_id,worker_id,urgent,state,created_at,sent_at,ack_at,sent_count,failed_count").in("job_id",b.jobIds).order("created_at",{ascending:false}).limit(500);
      if(error)throw Error("status");
      const seen=new Set<string>();return respond({events:(data||[]).filter((e:any)=>{if(seen.has(e.job_id))return false;seen.add(e.job_id);return true})});
    }
    if(typeof b.action==="string"&&b.action.startsWith("chat_"))return await chat(user,b);

    if(b.action==="config"){const keys=await vapid();return respond({publicKey:keys.publicKey})}
    if(b.action==="register"){
      const s=b.subscription;
      if(!s||!endpointOK(s.endpoint)||!keyOK(s.keys?.p256dh,65)||!keyOK(s.keys?.auth,16))return respond({error:"Suscripción inválida"},400);
      const existing=await db.from(deviceTable).select("worker_id").eq("endpoint",s.endpoint).maybeSingle();
      if(existing.error)throw Error("device");
      if(existing.data&&existing.data.worker_id!==user.id)return respond({error:"Este dispositivo debe desactivarse antes de cambiar de operario"},409);
      const device={worker_id:user.id,session_id:user.session,p256dh:s.keys.p256dh,auth_secret:s.keys.auth,updated_at:new Date().toISOString()};
      if(existing.data){
        const {error}=await db.from(deviceTable).update(device).eq("endpoint",s.endpoint).eq("worker_id",user.id);if(error)throw Error("update");
      }else{
        const n=await db.from(deviceTable).select("endpoint",{head:true,count:"exact"}).eq("worker_id",user.id);
        if(n.error)throw Error("count");if((n.count||0)>=5)return respond({error:"Máximo de cinco dispositivos registrados"},409);
        const {error}=await db.from(deviceTable).insert({endpoint:s.endpoint,...device});if(error)throw Error("insert");
      }
      return respond({ok:true});
    }
    if(b.action==="status"){
      if(!endpointOK(b.endpoint))return respond({registered:false});
      const d=await db.from(deviceTable).select("session_id").eq("endpoint",b.endpoint).eq("worker_id",user.id).maybeSingle();if(d.error)throw Error("status");
      return respond({registered:d.data?.session_id===user.session});
    }
    if(b.action==="unregister"){
      if(!endpointOK(b.endpoint))return respond({error:"Suscripción inválida"},400);
      const d=await db.from(deviceTable).delete().eq("endpoint",b.endpoint).eq("worker_id",user.id);if(d.error)throw Error("unregister");
      return respond({ok:true});
    }
    if(b.action==="ack"&&user.role==="worker"){
      if(!uuid(b.jobId)||typeof b.urgent!=="boolean")return respond({error:"Servicio inválido"},400);
      const j=await db.from("jobs").select("assigned_worker_id,status,tasks").eq("id",b.jobId).maybeSingle();
      if(j.error||!j.data||j.data.assigned_worker_id!==user.id||urgent(j.data.tasks)!==b.urgent)return respond({error:"Servicio no disponible"},403);
      const a=await db.from(eventTable).update({ack_at:new Date().toISOString()}).eq("job_id",b.jobId).eq("worker_id",user.id).eq("urgent",b.urgent).is("ack_at",null);
      if(a.error)throw Error("ack");return respond({ok:true})
    }
    return respond({error:"Acción desconocida"},400);
  }catch{
    // Do not leak Supabase, device endpoints, push keys or private data through errors.
    return respond({error:"No se ha podido completar el aviso. Inténtalo de nuevo."},503);
  }
});
