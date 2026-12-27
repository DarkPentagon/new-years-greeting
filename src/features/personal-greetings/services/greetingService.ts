import { env } from "../../../config/env";
import type { GreetingRequest,GreetingResponse } from "../types";
export async function generateGreeting(input:GreetingRequest):Promise<GreetingResponse>{
 if(!env.greetingFunctionUrl) throw new Error("Personal Greetings is not configured yet. Please try again later.");
 const response=await fetch(env.greetingFunctionUrl,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(input)});
 const payload:unknown=await response.json().catch(()=>({}));
 if(!response.ok){const message=typeof payload==="object"&&payload!==null&&"error" in payload?String(payload.error):"We couldn't prepare your greeting. Please try again.";throw new Error(message)}
 return payload as GreetingResponse;
}