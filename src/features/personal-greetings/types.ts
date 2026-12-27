export const GREETING_TONES=["surprise","heartfelt","cheerful","inspirational","reflective"] as const;
export type GreetingTone=(typeof GREETING_TONES)[number];
export interface GreetingRequest{code:string;name:string;tone:GreetingTone}
export interface GreetingResponse{name:string;title:string;category:string;body:string;tone:GreetingTone;greeting_id:number}