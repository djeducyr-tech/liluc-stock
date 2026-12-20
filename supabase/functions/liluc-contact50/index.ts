import { createClient } from "npm:@supabase/supabase-js@2.120.1";
import webpush from "npm:web-push@3.6.7";
import { timingSafeEqual, createHmac } from "node:crypto";
import { Buffer } from "node:buffer";

const origin="https://djeducyr-tech.github.io";
const appUrl=origin+"/liluc-stock/pruebas-v50/";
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
const deadlines="liluc_contact_deadlines50",events="liluc_contact_events50",devices="liluc_contact_devices50";
const pending=["Pendiente de contactar","Cliente no localizado"];
async function list(user:any){
 const r=await db.from(deadlines).select("id,job_id,worker_id,urgent,starts_at,deadline_at").eq("worker_id",user.id).order("deadline_at").limit(500);
 if(r.error)throw Error("deadlines");
 const rows=r.data||[];
 if(!rows.length)return respond({serverNow:new Date().toISOString(),deadlines:[]});
 const j=await db.from("jobs").select("id,client_name,phone,status").in("id",rows.map(x=>x.job_id)).eq("assigned_worker_id",user.id).in("status",pending);
 if(j.error)throw Error("jobs");
 const jobs=new Map((j.data||[]).map(x=>[x.id,x]));
 return respond({serverNow:new Date().toISOString(),deadlines:rows.filter(x=>jobs.has(x.job_id)).map(x=>({...x,client_name:jobs.get(x.job_id)?.client_name,phone:jobs.get(x.job_id)?.phone,status:jobs.get(x.job_id)?.status}))});
}
async function attach(user:any,endpoint:string){
 if(!endpointOK(endpoint))return respond({error:"Suscripción inválida"},400);
 const d=await db.from("liluc_push_devices49").select("worker_id,session_id").eq("endpoint",endpoint).eq("worker_id",user.id).maybeSingle();
 if(d.error)throw Error("device");
 if(d.data?.session_id!==user.session)return respond({error:"Activa las notificaciones para este dispositivo"},403);
 const r=await db.from(devices).upsert({endpoint,registered_at:new Date().toISOString()},{onConflict:"endpoint"});
 if(r.error)throw Error("attach");
 return respond({ok:true});
}
async function keys(){
 const r=await db.from("liluc_push_config49").select("vapid_public,vapid_private").eq("id",1).single();
 if(r.error||!keyOK(r.data?.vapid_public,65)||!keyOK(r.data?.vapid_private,32))throw Error("vapid");
 // Match the subscription's original V49 VAPID identity.
 return {subject:origin+"/liluc-stock/pruebas-v49/",publicKey:r.data.vapid_public,privateKey:r.data.vapid_private};
}
async function sendDevice(d:any,event:any,deadline:any,vapid:any){
 if(!endpointOK(d.endpoint)||!keyOK(d.p256dh,65)||!keyOK(d.auth_secret,16))return {ok:false,expired:true,transient:false};
 try{
  const ttl=Math.max(0,Math.min(7200,Math.floor((Date.parse(event.expires_at)-Date.now())/1000)));
  if(ttl<=0)return {ok:false,expired:false,transient:false};
  const payload=JSON.stringify({kind:"contact",eventId:event.id,deadlineId:deadline.id,jobId:deadline.job_id,stage:event.stage,urgent:deadline.urgent,deadlineAt:deadline.deadline_at});
  const details=webpush.generateRequestDetails({endpoint:d.endpoint,keys:{p256dh:d.p256dh,auth:d.auth_secret}},payload,{
    vapidDetails:vapid,TTL:ttl,urgency:"high",topic:event.id.replace(/-/g,""),contentEncoding:"aes128gcm"
  });
  const headers=new Headers(details.headers as Record<string,string>);headers.delete("content-length");
  const response=await fetch(d.endpoint,{method:"POST",headers,body:details.body,redirect:"error",signal:AbortSignal.timeout(8000)});
  await response.body?.cancel();
  return {ok:response.ok,expired:response.status===404||response.status===410,transient:response.status===429||response.status>=500};
 }catch{return {ok:false,expired:false,transient:true}}
}
async function processEvent(e:any){
 const claim=await db.from(events).update({state:"sending",attempts:e.attempts+1,next_attempt_at:new Date(Date.now()+90000).toISOString()})
   .eq("id",e.id).eq("state",e.state).eq("attempts",e.attempts).select("id").maybeSingle();
 if(claim.error||!claim.data)return;
 const attempt=e.attempts+1;
 const finish=async(v:any)=>{const u=await db.from(events).update(v).eq("id",e.id).eq("state","sending").eq("attempts",attempt);if(u.error)throw Error("finish")};
 const retry=async()=>finish({state:attempt>=4?"failed":"pending",next_attempt_at:new Date(Date.now()+30000*attempt).toISOString()});
 try{
  if(Date.parse(e.expires_at)<=Date.now()){await finish({state:"skipped"});return}
  const d=await db.from(deadlines).select("id,job_id,worker_id,urgent,deadline_at").eq("id",e.deadline_id).maybeSingle();
  if(d.error)throw Error("deadline");if(!d.data){await finish({state:"skipped"});return}
  const j=await db.from("jobs").select("assigned_worker_id,status").eq("id",d.data.job_id).maybeSingle();
  if(j.error)throw Error("job");if(!j.data||j.data.assigned_worker_id!==d.data.worker_id||!pending.includes(j.data.status)){await finish({state:"skipped"});return}
  const p=await db.from("profiles").select("role").eq("id",d.data.worker_id).maybeSingle();
  if(p.error)throw Error("role");if(p.data?.role!=="worker"){await finish({state:"skipped"});return}
  const all=await db.from("liluc_push_devices49").select("endpoint,p256dh,auth_secret").eq("worker_id",d.data.worker_id).limit(5);
  if(all.error)throw Error("devices");if(!all.data?.length){await finish({state:"no_device"});return}
  const allowed=await db.from(devices).select("endpoint").in("endpoint",all.data.map(x=>x.endpoint));
  if(allowed.error)throw Error("mapped");
  const endpoints=new Set((allowed.data||[]).map(x=>x.endpoint));
  const recipients=all.data.filter(x=>endpoints.has(x.endpoint));
  if(!recipients.length){await finish({state:"no_device"});return}
  const vapid=await keys();
  // Recheck the deadline immediately before sending. A confirmed/reassigned job
  // removes its deadline and queued events; an unavoidable in-flight push may already be accepted.
  const still=await db.from(deadlines).select("id").eq("id",d.data.id).maybeSingle();
  if(still.error)throw Error("recheck");if(!still.data)return;
  const results=await Promise.all(recipients.map(async x=>{
    const v=await sendDevice(x,e,d.data,vapid);
    if(v.expired)await db.from(devices).delete().eq("endpoint",x.endpoint);
    return v;
  }));
  const good=results.filter(v=>v.ok).length,bad=results.length-good;
  if(good){await finish({state:"sent",sent_count:good,failed_count:bad,sent_at:new Date().toISOString()});return}
  if(results.some(v=>v.transient)){await retry();return}
  await finish({state:results.every(v=>v.expired)?"no_device":"failed",failed_count:bad});
 }catch{await retry().catch(()=>{})}
}
async function dispatch(){
 const now=new Date().toISOString();
 const r=await db.from(events).select("id,deadline_id,stage,expires_at,attempts,state").in("state",["pending","sending"]).lt("attempts",4)
  .lte("due_at",now).lte("next_attempt_at",now).gt("expires_at",now).order("due_at").limit(12);
 if(r.error)throw Error("queue");
 for(let i=0;i<(r.data||[]).length;i+=3)await Promise.all(r.data!.slice(i,i+3).map(processEvent));
 return respond({ok:true,processed:r.data?.length||0});
}
Deno.serve(async(req:Request)=>{
 if(url.replace(/\/$/,"")!==expectedProject)return respond({error:"Entorno incorrecto"},503);
 const requestOrigin=req.headers.get("origin");if(requestOrigin&&requestOrigin!==origin)return respond({error:"Origen no autorizado"},403);
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers:cors});
 if(req.method!=="POST")return respond({error:"Método no permitido"},405);
 try{
  const raw=await req.text();if(raw.length>16000)return respond({error:"Solicitud demasiado grande"},413);
  let b:any;try{b=JSON.parse(raw)}catch{return respond({error:"Solicitud inválida"},400)}if(!b||typeof b!=="object")return respond({error:"Solicitud inválida"},400);
  if(b.action==="dispatch"){
   const stamp=req.headers.get("x-liluc-time")||"",nonce=req.headers.get("x-liluc-nonce")||"",signature=req.headers.get("x-liluc-signature")||"";
   if(requestOrigin||!/^\d{10}$/.test(stamp)||!uuid(nonce)||!/^\w{64}$/.test(signature)||Math.abs(Date.now()/1000-Number(stamp))>90)return respond({error:"No autorizado"},401);
   const config=await db.from("liluc_contact_config50").select("dispatch_secret").eq("id",1).single();
   if(config.error||!config.data)throw Error("config");
   const expected=createHmac("sha256",config.data.dispatch_secret).update("dispatch|"+stamp+"|"+nonce).digest("hex");
   if(!equal(signature,expected))return respond({error:"No autorizado"},401);
   const claim=await db.from("liluc_contact_nonces50").insert({nonce});if(claim.error)return respond({error:"Solicitud ya utilizada"},409);
   return await dispatch();
  }
  const user=await workerAuth(req);if(!user||user.role!=="worker")return respond({error:"Operario autenticado requerido"},401);
  if(b.action==="list")return await list(user);
  if(b.action==="attach")return await attach(user,b.endpoint);
  return respond({error:"Acción desconocida"},400);
 }catch{return respond({error:"No se pudo completar el aviso de contacto."},503)}
});
