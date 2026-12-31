import { useEffect,useRef,useState,type FormEvent } from "react";
import { Copy, Heart, Lock, Share2, Shuffle, Sparkles, WandSparkles } from "lucide-react";
import { FireworksBackground } from "../../components/FireworksBackground";
import { BackgroundMusic } from "../../components/BackgroundMusic";
import { Countdown2027, getNewYearCountdown } from "../../components/Countdown2027";
import { ToneSelector } from "./components/ToneSelector";
import { GreetingCard } from "./components/GreetingCard";
import { VisitorStats } from "./components/VisitorStats";
import { useGreeting } from "./hooks/useGreeting";
import type { GreetingTone } from "./types";

const generalWishes = [
  "May the New Year bring fresh beginnings, meaningful moments, and countless reasons to smile. Wishing you a bright and beautiful 2027!",
  "Here’s to new opportunities, peaceful days, good health, and memories worth keeping. Happy New Year!",
  "May 2027 be kind to you, full of little victories, warm connections, and dreams moving one step closer.",
  "Wishing you and your family a year filled with good health, laughter around the table, and love in every little moment. Happy 2027!",
  "May our homes always be filled with understanding, joy, and reasons to be grateful. Wishing everyone a wonderful New Year!",
  "Cheers to another year of stories, laughter, unexpected adventures, and friendship. May 2027 be an amazing one!",
  "May this year bring good people, great memories, and plenty of moments that make you say, ‘That was worth it.’ Happy New Year!",
  "May the year ahead give us more reasons to choose each other, grow together, and appreciate the little things. Happy New Year!",
  "Wishing you a year as wonderful as the happiness you bring into the lives around you. Here’s to more beautiful moments.",
  "May 2027 bring strength, peace of mind, restful days, and good health. Take things one day at a time—you deserve a gentle year.",
  "Wishing you wellness, renewed energy, and time to care for yourself while enjoying all that life has to offer.",
  "May hard work open new doors, courage take you further, and effort turn into achievements worth celebrating. Happy 2027!",
  "Here’s to fresh goals, brave decisions, and progress in every step. May this be a rewarding year!",
  "As a new year begins, may we carry the lessons, cherish the people, and appreciate the moments that made the last one meaningful. Happy New Year!",
  "Wishing you a year filled with gratitude for what is, hope for what’s ahead, and joy in the moments in between.",
  "A new year is a fresh page. May it be filled with brave starts, kind choices, and possibilities you haven’t imagined yet. Happy 2027!",
  "May every new beginning be welcomed with hope and every challenge met with courage. Your next chapter starts now."
];

export function PersonalGreetingsPage(){
 const [name,setName]=useState("");const [code,setCode]=useState("");const [tone,setTone]=useState<GreetingTone>("surprise");const [notice,setNotice]=useState("");
 const [wishIndex,setWishIndex]=useState(0);const [generalNotice,setGeneralNotice]=useState("");const [showGeneralWish,setShowGeneralWish]=useState(false);
 const [fireworksEnabled,setFireworksEnabled]=useState(()=>typeof window==="undefined"||!window.matchMedia("(prefers-reduced-motion: reduce)").matches);
 const [burstKey,setBurstKey]=useState(0);
 const [countdown,setCountdown]=useState(()=>getNewYearCountdown());
 const wasLockedRef=useRef(!countdown.unlocked);
 const unlocked=countdown.unlocked;
 const {greeting,loading,error,createGreeting}=useGreeting();
 const generalWish=generalWishes[wishIndex%generalWishes.length];
 useEffect(()=>{
  if(unlocked){
   if(wasLockedRef.current){
    wasLockedRef.current=false;
    setBurstKey(key=>key+1);
    const t1=window.setTimeout(()=>setBurstKey(key=>key+1),450);
    const t2=window.setTimeout(()=>setBurstKey(key=>key+1),950);
    return()=>{window.clearTimeout(t1);window.clearTimeout(t2)};
   }
   return;
  }
  const tick=()=>{setCountdown(getNewYearCountdown())};
  const interval=window.setInterval(tick,1000);
  const onVisible=()=>{if(!document.hidden)tick()};
  document.addEventListener("visibilitychange",onVisible);
  return()=>{window.clearInterval(interval);document.removeEventListener("visibilitychange",onVisible)};
 },[unlocked]);
 function anotherGeneral(){setWishIndex(index=>(index+1)%generalWishes.length);setGeneralNotice("");}
 async function copyText(value:string){try{await navigator.clipboard.writeText(value);setGeneralNotice("Wish copied!")}catch{setGeneralNotice("Copy is unavailable here. Please select the wish text.")}}
 async function shareText(value:string){try{if(navigator.share)await navigator.share({title:"New Year Wishes 2027",text:value});else await copyText(value)}catch(cause){if(cause instanceof Error&&cause.name!=="AbortError")setGeneralNotice("Sharing was unavailable. Please use Copy instead.")}}
 async function submit(event:FormEvent<HTMLFormElement>){event.preventDefault();if(!unlocked)return;setNotice("");const result=await createGreeting({name:name.trim(),code:code.trim(),tone});if(result)setBurstKey(key=>key+1)}
 async function copyGreeting(){if(!greeting)return;try{await navigator.clipboard.writeText(greeting.body);setNotice("Your greeting has been copied.")}catch{setNotice("Copy is unavailable here. Please select the greeting text.")}}
 async function shareGreeting(){if(!greeting)return;try{if(navigator.share)await navigator.share({title:greeting.title,text:greeting.body});else await copyGreeting()}catch(cause){if(cause instanceof Error&&cause.name!=="AbortError")setNotice("Sharing was unavailable. Please use Copy instead.")}}
 const another=()=>{if(!unlocked)return;setNotice("");void createGreeting({name:name.trim(),code:code.trim(),tone}).then(result=>{if(result)setBurstKey(key=>key+1)})};
 return <main className="page-shell"><FireworksBackground enabled={fireworksEnabled} burstKey={burstKey}/><div className="ambient ambient-one"/><div className="ambient ambient-two"/>
  <header className="site-header"><div className="brand-mark">2027</div><span>NEW YEAR WISHES</span><span className="header-tagline">MIDNIGHT BLUE · CHAMPAGNE GOLD</span><div className="header-controls"><BackgroundMusic/><button type="button" className={fireworksEnabled?"effect-toggle fireworks-toggle":"effect-toggle fireworks-toggle off"} aria-pressed={fireworksEnabled} aria-label={fireworksEnabled?"Pause fireworks animation":"Play fireworks animation"} onClick={()=>setFireworksEnabled(value=>!value)}><Sparkles size={12}/><span>{fireworksEnabled?"Fireworks on":"Fireworks off"}</span></button></div></header>
  <section className="hero"><p className="eyebrow"><Sparkles size={14}/> {unlocked?"A FRESH CHAPTER BEGINS":"COUNTING DOWN TOGETHER"}</p><h1>{unlocked?<>Happy New Year, <em>2027!</em></>:<>Counting down to <em>2027.</em></>}</h1><p className="hero-copy">{unlocked?"A New Year wish, thoughtfully created for you.":"Your New Year wishes are sealed until the clock strikes midnight."}</p><Countdown2027 remaining={countdown}/></section>
  <section className={unlocked?"general-section":"general-section is-locked"} aria-labelledby="general-title"><div className="section-heading"><div><span className="eyebrow">READY TO SHARE</span><h2 id="general-title">General Wishes</h2><p>Thoughtful greetings for everyone.</p></div><span className="section-icon">{unlocked?<Heart size={19}/>:<Lock size={17}/>}</span></div>
   {!unlocked?<div className="lock-banner" role="status"><Lock size={15} aria-hidden="true"/><span>General wishes unlock automatically at midnight (PHT).</span></div>:!showGeneralWish?<button className="button primary generate-button" type="button" onClick={()=>setShowGeneralWish(true)}><Sparkles size={17}/> Show me a wish</button>:<div className="general-wish-card"><p>{generalWish}</p><div className="general-actions"><button className="button secondary compact-button" type="button" onClick={()=>void copyText(generalWish)}><Copy size={15}/> Copy</button><button className="button secondary compact-button" type="button" onClick={()=>void shareText(generalWish)}><Share2 size={15}/> Share</button><button className="button primary compact-button" type="button" onClick={anotherGeneral}><Shuffle size={15}/> Another wish</button></div></div>}
   {unlocked&&generalNotice&&<p className="notice-message general-notice" role="status">{generalNotice}</p>}
   <VisitorStats/>
  </section>
  <section className={unlocked?"generator-panel":"generator-panel is-locked"} aria-labelledby="personal-title"><div className="panel-heading"><div><span className="eyebrow">MADE JUST FOR THEM</span><h2 id="personal-title">Personal Wishes</h2><p>Create a greeting with a name and a feeling.</p></div>{unlocked?<WandSparkles className="gold-icon"/>:<Lock className="gold-icon" size={19}/>}</div>
   {!unlocked&&<div className="lock-banner" role="status" style={{marginBottom:"12px"}}><Lock size={15} aria-hidden="true"/><span>Personal wishes unlock automatically at midnight (PHT).</span></div>}
   <form onSubmit={submit} className={unlocked?undefined:"locked-form"} aria-disabled={!unlocked}><label htmlFor="recipient">Who is this wish for?</label><input id="recipient" value={name} onChange={e=>setName(e.target.value)} maxLength={40} placeholder="Enter their name" autoComplete="name" required disabled={!unlocked}/><label htmlFor="access-code">Personal greeting access code</label><input id="access-code" value={code} onChange={e=>setCode(e.target.value)} placeholder="Enter access code" autoComplete="off" required disabled={!unlocked}/><label>Choose the feeling</label><ToneSelector value={tone} onChange={setTone}/><button className="button primary generate-button" type="submit" disabled={!unlocked||loading}>{unlocked?<Sparkles size={17}/>:<Lock size={16}/>}{!unlocked?"Unlocks at midnight":loading?"Creating your wish…":"Create my greeting"}</button>{unlocked&&error&&<p className="error-message" role="alert">{error}</p>}{unlocked&&notice&&<p className="notice-message" role="status">{notice}</p>}</form>
  </section>
  {unlocked&&greeting&&<GreetingCard greeting={greeting} loading={loading} onAnother={another} onCopy={()=>void copyGreeting()} onShare={()=>void shareGreeting()}/>}
  <footer className="site-footer"><p>Made with care.</p><span>A small creation to make someone’s New Year a little more special.</span><strong>CREATED BY</strong><b>Hanz Theo Loriega</b><span>Creator &amp; Developer · New Year Wishes 2027</span><small>© 2027 Hanz Theo Loriega</small></footer>
 </main>
}
