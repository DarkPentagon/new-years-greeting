import { useState } from "react";
import { generateGreeting } from "../services/greetingService";
import type { GreetingRequest,GreetingResponse } from "../types";
export function useGreeting(){
 const [greeting,setGreeting]=useState<GreetingResponse|null>(null);const [loading,setLoading]=useState(false);const [error,setError]=useState("");
 async function createGreeting(request:GreetingRequest){setLoading(true);setError("");try{const result=await generateGreeting(request);setGreeting(result);return result}catch(cause){setError(cause instanceof Error?cause.message:"Something went wrong.");return null}finally{setLoading(false)}}
 return {greeting,loading,error,createGreeting};
}