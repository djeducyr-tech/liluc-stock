import { createClient } from "npm:@supabase/supabase-js@2.120.1";
import webpush from "npm:web-push@3.6.7";
import { timingSafeEqual, createHmac } from "node:crypto";
import { Buffer } from "node:buffer";

const origin="https://djeducyr-tech.github.io";
const appUrl=origin+"/liluc-stock/pruebas-v63/";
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

const offers="liluc_assignment_offers63", stages="liluc_stage_events63", bindings="liluc_assignment_devices63";
const labels="id,job_id,worker_id,decision,decided_at,offered_at,active";
async function deliver(id:string,table:string=offers){
 const due=await db.from(table).select("*").eq("id",id).in("push_state",["pending","sending"]).lt("attempts",4).lte("next_attempt_at",new Date().toISOString()).maybeSingle();
 if(due.error||!due.data)return;
 const e=due.data, attempt=e.attempts+1;
 const claim=await db.from(table).update({push_state:"sending",attempts:attempt,next_attempt_at:new Date(Date.now()+90000).toISOString()}).eq("id",id).eq("push_state",e.push_state).eq("attempts",e.attempts).select("id").maybeSingle();
 if(claim.error||!claim.data)return;
 const finish=(values:any)=>db.from(table).update(values).eq("id",id).eq("push_state","sending").eq("attempts",attempt);
 const retry=()=>finish({push_state:attempt>=4?"failed":"pending",next_attempt_at:new Date(Date.now()+60000*attempt).toISOString()});
 try{
   const d=await db.rpc("liluc_assignment_admin_devices63");
   if(d.error)throw Error("devices");
   if(!d.data?.length){await finish({push_state:"no_device"});return}
   const keys=await vapid();
   const payload=JSON.stringify({kind:"assignment63",eventId:e.id,decision:e.decision,workerName:String(e.worker_name||"Operario").slice(0,80),serviceNumber:e.service_number==null?null:String(e.service_number)});
   let sent=0,transient=false,expired=0;
   for(let i=0;i<d.data.length;i+=5){
     const result=await Promise.all(d.data.slice(i,i+5).map(async (device:any)=>{
       if(!endpointOK(device.endpoint)||!keyOK(device.p256dh,65)||!keyOK(device.auth_secret,16))return {ok:false,expired:true,transient:false};
       try{
         const req=webpush.generateRequestDetails({endpoint:device.endpoint,keys:{p256dh:device.p256dh,auth:device.auth_secret}},payload,{vapidDetails:keys,TTL:3600,urgency:"high",topic:e.id.replace(/-/g,""),contentEncoding:"aes128gcm"});
         const headers=new Headers(req.headers as Record<string,string>);headers.delete("content-length");
         const r=await fetch(device.endpoint,{method:"POST",headers,body:req.body,redirect:"error",signal:AbortSignal.timeout(8000)});
         await r.body?.cancel();
         if(r.status===404||r.status===410)await db.from(bindings).delete().eq("endpoint",device.endpoint);
         return {ok:r.ok,expired:r.status===404||r.status===410,transient:r.status===429||r.status>=500};
       }catch{return {ok:false,expired:false,transient:true}}
     }));
     sent+=result.filter(x=>x.ok).length;expired+=result.filter(x=>x.expired).length;transient ||= result.some(x=>x.transient);
   }
   if(sent){await finish({push_state:"sent",sent_count:sent,sent_at:new Date().toISOString()});return}
   if(transient){await retry();return}
   await finish({push_state:expired===d.data.length?"no_device":"failed"});
 }catch{await retry().catch(()=>{})}
}
async function dispatchQueue(table:string,workerId?:string){
 let query=db.from(table).select("id").in("push_state",["pending","sending"]).lt("attempts",4).lte("next_attempt_at",new Date().toISOString()).gte("decided_at",new Date(Date.now()-86400000).toISOString()).order("decided_at").limit(6);
 if(workerId)query=query.eq("worker_id",workerId);
 const due=await query;
 if(due.error)throw Error("queue");
 for(let i=0;i<(due.data||[]).length;i+=2)await Promise.all(due.data.slice(i,i+2).map((e:any)=>deliver(e.id,table)));
 return due.data?.length||0;
}
async function dispatch(){
 const [assignments,serviceStages]=await Promise.all([dispatchQueue(offers),dispatchQueue(stages)]);
 return respond({ok:true,processed:assignments+serviceStages});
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
  if(b.action==="dispatch"){
   const timestamp=req.headers.get("x-liluc-time")||"",nonce=req.headers.get("x-liluc-nonce")||"",sig=req.headers.get("x-liluc-signature")||"";
   if(requestOrigin||!/^\d{10}$/.test(timestamp)||!uuid(nonce)||!/^\w{64}$/.test(sig)||Math.abs(Date.now()/1000-Number(timestamp))>90)return respond({error:"No autorizado"},401);
   const c=await getConfig(),expected=createHmac("sha256",c.dispatch_secret).update("assignment63|"+timestamp+"|"+nonce).digest("hex");
   if(!equal(sig,expected))return respond({error:"No autorizado"},401);
   const claim=await db.from("liluc_push_dispatch_nonces49").insert({nonce});
   if(claim.error)return respond({error:"Solicitud ya utilizada o no disponible"},409);
   return await dispatch();
  }
  const user=await workerAuth(req);if(!user)return respond({error:"Sesión no autorizada"},401);
  if(b.action==="attach"&&user.role==="admin"){
   if(!endpointOK(b.endpoint))return respond({error:"Suscripción inválida"},400);
   const d=await db.from(deviceTable).select("endpoint,session_id").eq("endpoint",b.endpoint).eq("worker_id",user.id).maybeSingle();
   if(d.error)throw Error("device");
   if(!d.data||d.data.session_id!==user.session)return respond({error:"Suscripción no vinculada"},403);
   const attach=await db.from(bindings).upsert({endpoint:b.endpoint,attached_at:new Date().toISOString()},{onConflict:"endpoint"});
   if(attach.error)throw Error("attach");return respond({ok:true});
  }
  if(b.action==="list"){
   if(!Array.isArray(b.jobIds)||b.jobIds.length>100||!b.jobIds.every(uuid))return respond({error:"Servicios inválidos"},400);
   if(!b.jobIds.length)return respond({offers:[]});
   let q=db.from(offers).select(labels).in("job_id",b.jobIds).eq("active",true);
   if(user.role==="worker")q=q.eq("worker_id",user.id);
   const r=await q;if(r.error)throw Error("list");return respond({offers:r.data||[]});
  }
  if(b.action==="recent"&&user.role==="admin"){
   const columns="id,job_id,worker_id,worker_name,service_number,decision,decided_at,push_state";
   const [r,t]=await Promise.all([db.from(offers).select(columns).not("decided_at","is",null).order("decided_at",{ascending:false}).order("id",{ascending:false}).limit(100),db.from(stages).select(columns).order("decided_at",{ascending:false}).order("id",{ascending:false}).limit(100)]);
   if(r.error||t.error)throw Error("recent");return respond({events:[...(r.data||[]),...(t.data||[])].sort((a,b)=>Date.parse(b.decided_at)-Date.parse(a.decided_at)).slice(0,100)});
  }
  if(b.action==="stage_dispatch"&&user.role==="worker"){
   const task=dispatchQueue(stages,user.id).catch(()=>0);
   const runtime=(globalThis as any).EdgeRuntime;
   if(runtime?.waitUntil)runtime.waitUntil(task);else await task;
   return respond({ok:true});
  }
  if(b.action==="decide"&&user.role==="worker"){
   if(!uuid(b.offerId)||!["accepted","rejected"].includes(b.decision))return respond({error:"Respuesta inválida"},400);
   const r=await db.rpc("liluc_assignment_decide63",{p_offer:b.offerId,p_worker:user.id,p_decision:b.decision});
   if(r.error)throw Error("decision");
   if(r.data?.error)return respond({error:r.data.error},409);
   if(!r.data?.id)throw Error("decision");
   const work=deliver(r.data.id).catch(()=>{});
   const runtime=(globalThis as any).EdgeRuntime;
   if(runtime?.waitUntil)runtime.waitUntil(work);else await work;
   return respond({ok:true,...r.data});
  }
  return respond({error:"Acción desconocida"},400);
 }catch{return respond({error:"No se ha podido completar la respuesta. Inténtalo de nuevo."},503)}
});
