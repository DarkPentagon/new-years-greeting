import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import {createClient} from "npm:@supabase/supabase-js@2";
import {personalize} from "./_shared/personalize.ts";
import {cleanName,jsonResponse,VALID_TONES} from "./_shared/validation.ts";
const cors={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type","Access-Control-Allow-Methods":"POST, OPTIONS"};
Deno.serve(async(req:Request)=>{
 if(req.method==="OPTIONS")return new Response("ok",{headers:cors});
 if(req.method!=="POST")return jsonResponse({error:"Method not allowed."},405,cors);
 try{
  const input=await req.json();const code=String(input?.code??"").trim().toUpperCase();const name=cleanName(input?.name);const tone=String(input?.tone??"surprise").trim().toLowerCase();
  if(code!=="NY2027")return jsonResponse({error:"That access code is not valid."},400,cors);
  if(!name)return jsonResponse({error:"Please enter the recipient's name."},400,cors);
  if(!VALID_TONES.includes(tone as typeof VALID_TONES[number]))return jsonResponse({error:"Please choose a valid greeting tone."},400,cors);
  const url=Deno.env.get("SUPABASE_URL");const keys=JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS")??"{}");const secret=keys.default;
  if(!url||!secret)throw new Error("The New Year greeting service is not configured.");
  const supabase=createClient(url,secret,{auth:{persistSession:false,autoRefreshToken:false}});
  const {data,error}=await supabase.from("preview_new_year_greetings").select("id,tone,category,title,body").eq("is_active",true).eq("tone",tone);
  if(error){console.error("Greeting query failed",error);throw new Error("The New Year greeting library is temporarily unavailable.");}
  if(!data?.length)return jsonResponse({error:"No greetings are available for this tone yet."},503,cors);
  const item=data[Math.floor(Math.random()*data.length)];
  return jsonResponse({name,title:item.title,category:item.category,body:personalize(item.body,tone,name),tone,greeting_id:item.id},200,{...cors,"Cache-Control":"no-store"});
 }catch(error){console.error("Personal New Year greeting failed",error);return jsonResponse({error:"Something went wrong while preparing your New Year wish. Please try again."},500,cors);}
});