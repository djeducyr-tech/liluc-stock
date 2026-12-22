import { createClient } from "npm:@supabase/supabase-js@2.120.1";
const PROJECT = "https://kwwnoitssrlmwftovunc.supabase.co";
const ORIGIN = "https://djeducyr-tech.github.io";
const CAP = 20;
const cors = {"Access-Control-Allow-Origin":ORIGIN,"Access-Control-Allow-Headers":"authorization, apikey, x-client-info, content-type","Access-Control-Allow-Methods":"POST, OPTIONS","Vary":"Origin","Cache-Control":"no-store"};
function json(data:unknown,status=200){return new Response(JSON.stringify(data),{status,headers:{...cors,"Content-Type":"application/json"}})}
const validUUID=(s:unknown):s is string=>typeof s==="string"&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s);
const coordinate=(p:unknown):p is [number,number]=>Array.isArray(p)&&p.length===2&&typeof p[0]==="number"&&typeof p[1]==="number"&&Number.isFinite(p[0])&&Number.isFinite(p[1])&&Math.abs(p[0])<=180&&Math.abs(p[1])<=90;
function firstKey(name:string){try{return Object.values(JSON.parse(Deno.env.get(name)||"{}"))[0] as string||""}catch{return ""}}
function encodePath(coords:number[][]){
 let lastLat=0,lastLng=0,encoded="";
 function component(delta:number){let n=delta<0?~(delta<<1):delta<<1;while(n>=32){encoded+=String.fromCharCode((32|(n&31))+63);n>>=5}encoded+=String.fromCharCode(n+63)}
 for(const [lng,lat] of coords){const x=Math.round(lng*1e5),y=Math.round(lat*1e5);component(y-lastLat);component(x-lastLng);lastLat=y;lastLng=x}return encoded;
}
function simplifyPath(coords:number[][]){
 // Use Douglas-Peucker to retain bends rather than dropping every nth point.
 const sqdist=(p:number[],a:number[],b:number[])=>{const x=b[0]-a[0],y=b[1]-a[1];const t=x||y?Math.max(0,Math.min(1,((p[0]-a[0])*x+(p[1]-a[1])*y)/(x*x+y*y))):0;return (p[0]-a[0]-t*x)**2+(p[1]-a[1]-t*y)**2};
 let tol=0.000015;
 for(let pass=0;pass<14;pass++,tol*=1.7){const keep=new Uint8Array(coords.length);keep[0]=keep[coords.length-1]=1;const stack=[[0,coords.length-1]];
 while(stack.length){const [a,b]=stack.pop()!;let max=tol*tol,idx=-1;for(let i=a+1;i<b;i++){const d=sqdist(coords[i],coords[a],coords[b]);if(d>max){max=d;idx=i}}if(idx>=0){keep[idx]=1;stack.push([a,idx],[idx,b])}}
 const result=encodeURIComponent(encodePath(coords.filter((_,i)=>keep[i])));if(result.length<5500)return result}
 throw Error("map-too-long");
}
function base64(bytes:Uint8Array){let out="";for(let i=0;i<bytes.length;i+=8192)out+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(out)}
async function mapbox(path:string,params:Record<string,string>,token:string){const url=new URL("https://api.mapbox.com"+path);for(const [k,v] of Object.entries(params))url.searchParams.set(k,v);url.searchParams.set("access_token",token);
 const r=await fetch(url,{signal:AbortSignal.timeout(14000),redirect:"error",cache:"no-store"});
 if(!r.ok)throw Error(r.status===401||r.status===403?"mapbox-auth":r.status===429?"mapbox-limit":"mapbox-error");return r}
Deno.serve(async(req:Request)=>{
 if(Deno.env.get("SUPABASE_URL")!==PROJECT)return json({error:"Entorno de pruebas incorrecto"},503);
 if(req.headers.get("origin")&&req.headers.get("origin")!==ORIGIN)return json({error:"Origen no admitido"},403);
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers:cors});
 if(req.method!=="POST")return json({error:"Método no permitido"},405);
 const jwt=req.headers.get("authorization")?.match(/^Bearer (\S+)$/i)?.[1];
 if(!jwt||jwt.length>12000)return json({error:"Inicia sesión como operario"},401);
 try{
 const anon=Deno.env.get("SUPABASE_ANON_KEY")||firstKey("SUPABASE_PUBLISHABLE_KEYS");
 if(!anon)return json({error:"No se ha configurado la autenticación"},503);
 const client=createClient(PROJECT,anon,{global:{headers:{Authorization:"Bearer "+jwt}},auth:{persistSession:false,autoRefreshToken:false}});
 const {data:auth,error:authError}=await client.auth.getUser(jwt);
 if(authError||!auth.user)return json({error:"Sesión no válida"},401);
 const {data:profile,error:profileError}=await client.from("profiles").select("role").eq("id",auth.user.id).single();
 if(profileError||profile?.role!=="worker")return json({error:"Acceso reservado a operarios"},403);
 const raw=await req.text();if(raw.length>4096)return json({error:"Solicitud inválida"},400);
 let body;try{body=JSON.parse(raw)}catch{return json({error:"Solicitud inválida"},400)}
 if(!body||typeof body!=="object"||!validUUID(body.jobId)||!coordinate(body.origin))return json({error:"Servicio o posición inválidos"},400);
 const {data:job,error:jobError}=await client.from("jobs").select("id,address,status,assigned_worker_id").eq("id",body.jobId).eq("assigned_worker_id",auth.user.id).maybeSingle();
 if(jobError||!job||["Finalizado","Finalizado con observaciones","Validado y cerrado"].includes(job.status))return json({error:"Servicio no disponible para este operario"},403);
 const address=String(job.address||"").trim();
 if(!address||address.length>240||address.includes(";")||address.split(/\s+/).length>20)return json({error:"Revisa la dirección del servicio"},422);
 const token=Deno.env.get("LILUC_MAPBOX_ROUTING_TOKEN");
 if(!token)return json({error:"Falta la configuración protegida de Mapbox"},503);
 // Reserve a single global trial from a durable quota before any Mapbox request.
 const service=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")||firstKey("SUPABASE_SECRET_KEYS");
 if(!service)return json({error:"No se pudo comprobar el límite de pruebas"},503);
 const db=createClient(PROJECT,service,{auth:{persistSession:false,autoRefreshToken:false}});
 let reserved=false,remaining=0;
 for(let i=0;i<3;i++){const read=await db.from("liluc_dami52_budget").select("used").eq("id",1).single();
 if(read.error||!read.data||!Number.isInteger(read.data.used))return json({error:"No se pudo comprobar el límite de pruebas"},503);
 if(read.data.used>=CAP)return json({error:"Límite piloto de DaMi alcanzado. Contacta con administración."},429);
 const next=read.data.used+1;const update=await db.from("liluc_dami52_budget").update({used:next}).eq("id",1).eq("used",read.data.used).select("used").maybeSingle();
 if(update.error)return json({error:"No se pudo reservar la prueba"},503);if(update.data){reserved=true;remaining=CAP-next;break}}
 if(!reserved)return json({error:"Hay otra consulta en curso. Inténtalo más tarde."},409);
 const geo=await (await mapbox("/search/geocode/v6/forward",{q:address,country:"ES",language:"es",limit:"1",autocomplete:"false",permanent:"false"},token)).json();
 const feature=geo?.features?.[0],dest=feature?.geometry?.coordinates;
 if(!coordinate(dest))return json({error:"No se encontró la dirección. Añade calle, número y municipio."},422);
 const start=body.origin as [number,number];
 const path="/directions/v5/mapbox/driving/"+[start,dest].map(p=>p.map(x=>Number(x.toFixed(5))).join(",")).join(";");
 const data=await (await mapbox(path,{overview:"full",geometries:"geojson",steps:"true",language:"es",alternatives:"false"},token)).json();
 const route=data?.routes?.[0];const coords=route?.geometry?.coordinates;
 if(data?.code!=="Ok"||!Array.isArray(coords)||coords.length<2||coords.length>100000||!coords.every(coordinate)||!Number.isFinite(route.distance)||!Number.isFinite(route.duration))return json({error:"No se encontró una ruta por carretera"},422);
 const points=(p:number[])=>p.map(x=>Number(x.toFixed(5))).join(",");
 const overlay="pin-s-a+2C9FEF("+points(start)+"),pin-s-b+199E65("+points(dest)+"),path-5+2788E8-0.9("+simplifyPath(coords)+")";
 const resp=await mapbox("/styles/v1/mapbox/streets-v12/static/"+overlay+"/auto/600x440@2x",{padding:"38"},token);
 const type=resp.headers.get("content-type")?.split(";")[0];if(type!=="image/png"&&type!=="image/jpeg")throw Error("mapbox-image");
 const bytes=new Uint8Array(await resp.arrayBuffer());if(bytes.length>2500000)throw Error("mapbox-image");
 const steps=(route.legs||[]).flatMap((leg:any)=>leg.steps||[]).slice(0,150).map((s:any)=>({instruction:String(s.maneuver?.instruction||"Continúa").slice(0,300),distance:Number.isFinite(s.distance)?s.distance:0}));
 return json({distance:route.distance,duration:route.duration,destination:String(feature.properties?.full_address||feature.properties?.name||address).slice(0,300),precise:["address","secondary_address"].includes(feature.properties?.feature_type),steps,map:{type,data:base64(bytes)},remaining});
 }catch(e){const code=e instanceof Error?e.message:"";return json({error:code==="mapbox-auth"?"Mapbox rechazó la clave o sus permisos. Revisa el token en la cuenta.":code==="mapbox-limit"?"Mapbox ha limitado las consultas. Inténtalo más tarde.":"No se pudo obtener el mapa y la ruta. Comprueba la conexión o utiliza otro navegador."},502)}
});
