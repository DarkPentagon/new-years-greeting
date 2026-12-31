import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
const cors={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type","Access-Control-Allow-Methods":"GET, POST, OPTIONS"};
function response(body:unknown,status=200){return new Response(JSON.stringify(body),{status,headers:{...cors,"Content-Type":"application/json","Cache-Control":"no-store"}})}
function encode(bytes:Uint8Array){let s="";bytes.forEach(b=>s+=String.fromCharCode(b));return btoa(s).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/g,"")}
async function hmac(value:string,secret:string){const e=new TextEncoder();const k=await crypto.subtle.importKey("raw",e.encode(secret),{name:"HMAC",hash:"SHA-256"},false,["sign"]);return encode(new Uint8Array(await crypto.subtle.sign("HMAC",k,e.encode(value))))}
Deno.serve(async(req:Request)=>{
 if(req.method==="OPTIONS")return new Response("ok",{headers:cors});
 if(req.method!=="GET"&&req.method!=="POST")return response({error:"Method not allowed."},405);
 try{
  const url=Deno.env.get("SUPABASE_URL");const keys=JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS")??"{}");
  if(!url||!keys.default)throw new Error("Analytics is not configured.");
  const db=createClient(url,keys.default,{auth:{persistSession:false,autoRefreshToken:false}});
  if(req.method==="POST"){
   const {visitorId}=await req.json();
   if(typeof visitorId!=="string"||!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(visitorId))return response({error:"A valid anonymous visitor ID is required."},400);
   const browserKey=await hmac("browser:"+visitorId,keys.default);
   const ip=req.headers.get("x-forwarded-for")?.split(",")[0]?.trim()||req.headers.get("cf-connecting-ip")||req.headers.get("x-real-ip");
   const ipKey=ip?await hmac("ip:"+ip,keys.default):null;
   const {data,error}=await db.rpc("record_new_year_visitor",{p_browser_key:browserKey,p_ip_key:ipKey}).single();
   if(error||!data)throw error??new Error("No visitor statistics returned.");
   return response({totalVisits:Number(data.total_visits??0),uniqueVisitors:Number(data.unique_visitors??0),visitorsToday:Number(data.visitors_today??0)});
  }
  const manilaMidnight=new Date(Date.now()+8*60*60*1000);manilaMidnight.setUTCHours(0,0,0,0);
  const today=new Date(manilaMidnight.getTime()-8*60*60*1000);
  const [{count:uniqueVisitors,error:uniqueError},{count:visitorsToday,error:todayError}]=await Promise.all([
   db.from("new_year_visitor_stats").select("*",{count:"exact",head:true}),
   db.from("new_year_visitor_stats").select("*",{count:"exact",head:true}).gte("first_seen_at",today.toISOString())
  ]);
  if(uniqueError||todayError)throw uniqueError??todayError;
  return response({totalVisits:uniqueVisitors??0,uniqueVisitors:uniqueVisitors??0,visitorsToday:visitorsToday??0});
 }catch(error){console.error("New Year visitor analytics failed:",error);return response({error:"Visitor statistics are temporarily unavailable."},500)}
});
