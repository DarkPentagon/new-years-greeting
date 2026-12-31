import { useState,type FormEvent } from "react";
import { Copy, Heart, Share2, Shuffle, Sparkles, WandSparkles } from "lucide-react";
import { ToneSelector } from "./components/ToneSelector";
import { GreetingCard } from "./components/GreetingCard";
import { VisitorStats } from "./components/VisitorStats";
import { useGreeting } from "./hooks/useGreeting";
import type { GreetingTone } from "./types";

const generalWishes = [
  { category: "Everyone", wishes: [
    "May the New Year bring fresh beginnings, meaningful moments, and countless reasons to smile. Wishing you a bright and beautiful 2027!",
    "Here’s to new opportunities, peaceful days, good health, and memories worth keeping. Happy New Year!",
    "May 2027 be kind to you, full of little victories, warm connections, and dreams moving one step closer."
  ]},
  { category: "Family", wishes: [
    "Wishing you and your family a year filled with good health, laughter around the table, and love in every little moment. Happy 2027!",
    "May our home always be filled with understanding, joy, and reasons to be grateful. Wishing the whole family a wonderful New Year!"
  ]},
  { category: "Friends", wishes: [
    "Cheers to another year of stories, laughter, unexpected adventures, and friendship. May 2027 be an amazing one for you!",
    "May this year bring you good people, great memories, and plenty of moments that make you say, ‘That was worth it.’ Happy New Year!"
  ]},
  { category: "Love", wishes: [
    "May the year ahead give us more reasons to choose each other, grow together, and appreciate the little things. Happy New Year!",
    "Wishing you a year as wonderful as the happiness you bring into the lives around you. Here’s to more beautiful moments."
  ]},
  { category: "Health", wishes: [
    "May 2027 bring you strength, peace of mind, restful days, and good health. Take things one day at a time—you deserve a gentle year.",
    "Wishing you wellness, renewed energy, and the time to care for yourself while enjoying all that life has to offer."
  ]},
  { category: "Success", wishes: [
    "May your hard work open new doors, your courage take you further, and your efforts turn into achievements you can be proud of. Happy 2027!",
    "Here’s to fresh goals, brave decisions, and progress in every step. May this be a rewarding year for you!"
  ]},
  { category: "Gratitude", wishes: [
    "As a new year begins, may we carry the lessons, cherish the people, and appreciate the moments that made the last one meaningful. Happy New Year!",
    "Wishing you a year filled with gratitude for what is, hope for what’s ahead, and joy in the moments in between."
  ]},
  { category: "New Beginnings", wishes: [
    "A new year is a fresh page. May you fill it with brave starts, kind choices, and possibilities you haven’t imagined yet. Happy 2027!",
    "May you welcome every new beginning with hope and meet every challenge with courage. Your next chapter starts now."
  ]}
];

export function PersonalGreetingsPage(){
 const [name,setName]=useState("");const [code,setCode]=useState("");const [tone,setTone]=useState<GreetingTone>("surprise");const [notice,setNotice]=useState("");
 const [category,setCategory]=useState("Everyone");const [wishIndex,setWishIndex]=useState(0);const [generalNotice,setGeneralNotice]=useState("");
 const {greeting,loading,error,createGreeting}=useGreeting();
 const activeGroup=generalWishes.find(group=>group.category===category)??generalWishes[0];
 const generalWish=activeGroup.wishes[wishIndex%activeGroup.wishes.length];
 function changeCategory(next:string){setCategory(next);setWishIndex(0);setGeneralNotice("");}
 function anotherGeneral(){setWishIndex(index=>(index+1)%activeGroup.wishes.length);setGeneralNotice("");}
 async function copyText(value:string){try{await navigator.clipboard.writeText(value);setGeneralNotice("Wish copied!")}catch{setGeneralNotice("Copy is unavailable here. Please select the wish text.")}}
 async function shareText(value:string){try{if(navigator.share)await navigator.share({title:"New Year Wishes 2027",text:value});else await copyText(value)}catch(cause){if(cause instanceof Error&&cause.name!=="AbortError")setGeneralNotice("Sharing was unavailable. Please use Copy instead.")}}
 async function submit(event:FormEvent<HTMLFormElement>){event.preventDefault();setNotice("");await createGreeting({name:name.trim(),code:code.trim(),tone})}
 async function copyGreeting(){if(!greeting)return;try{await navigator.clipboard.writeText(greeting.body);setNotice("Your greeting has been copied.")}catch{setNotice("Copy is unavailable here. Please select the greeting text.")}}
 async function shareGreeting(){if(!greeting)return;try{if(navigator.share)await navigator.share({title:greeting.title,text:greeting.body});else await copyGreeting()}catch(cause){if(cause instanceof Error&&cause.name!=="AbortError")setNotice("Sharing was unavailable. Please use Copy instead.")}}
 const another=()=>{setNotice("");void createGreeting({name:name.trim(),code:code.trim(),tone})};
 return <main className="page-shell"><div className="ambient ambient-one"/><div className="ambient ambient-two"/>
  <header className="site-header"><div className="brand-mark">2027</div><span>NEW YEAR WISHES</span><span className="header-tagline">MIDNIGHT BLUE · CHAMPAGNE GOLD</span></header>
  <section className="hero"><p className="eyebrow"><Sparkles size={14}/> A FRESH CHAPTER BEGINS</p><h1>Welcome to <em>2027.</em></h1><p className="hero-copy">A New Year wish, thoughtfully created for you.</p></section>
  <section className="general-section" aria-labelledby="general-title"><div className="section-heading"><div><span className="eyebrow">READY TO SHARE</span><h2 id="general-title">General Wishes</h2><p>Thoughtful greetings for everyone.</p></div><span className="section-icon"><Heart size={19}/></span></div>
   <div className="category-list" role="group" aria-label="Wish categories">{generalWishes.map(group=><button key={group.category} type="button" className={category===group.category?"category-chip active":"category-chip"} aria-pressed={category===group.category} onClick={()=>changeCategory(group.category)}>{group.category}</button>)}</div>
   <div className="general-wish-card"><p>{generalWish}</p><div className="general-actions"><button className="button secondary compact-button" type="button" onClick={()=>void copyText(generalWish)}><Copy size={15}/> Copy</button><button className="button secondary compact-button" type="button" onClick={()=>void shareText(generalWish)}><Share2 size={15}/> Share</button><button className="button primary compact-button" type="button" onClick={anotherGeneral}><Shuffle size={15}/> Another wish</button></div></div>
   {generalNotice&&<p className="notice-message general-notice" role="status">{generalNotice}</p>}
   <VisitorStats/>
  </section>
  <section className="generator-panel" aria-labelledby="personal-title"><div className="panel-heading"><div><span className="eyebrow">MADE JUST FOR THEM</span><h2 id="personal-title">Personal Wishes</h2><p>Create a greeting with a name and a feeling.</p></div><WandSparkles className="gold-icon"/></div>
   <form onSubmit={submit}><label htmlFor="recipient">Who is this wish for?</label><input id="recipient" value={name} onChange={e=>setName(e.target.value)} maxLength={40} placeholder="Enter their name" autoComplete="name" required/><label htmlFor="access-code">Personal greeting access code</label><input id="access-code" value={code} onChange={e=>setCode(e.target.value)} placeholder="Enter access code" autoComplete="off" required/><label>Choose the feeling</label><ToneSelector value={tone} onChange={setTone}/><button className="button primary generate-button" type="submit" disabled={loading}><Sparkles size={17}/>{loading?"Creating your wish…":"Create my greeting"}</button>{error&&<p className="error-message" role="alert">{error}</p>}{notice&&<p className="notice-message" role="status">{notice}</p>}</form>
  </section>
  {greeting&&<GreetingCard greeting={greeting} loading={loading} onAnother={another} onCopy={()=>void copyGreeting()} onShare={()=>void shareGreeting()}/>}
  <footer className="site-footer"><p>Made with care.</p><span>A small creation to make someone’s New Year a little more special.</span><strong>CREATED BY</strong><b>Hanz Theo Loriega</b><span>Creator &amp; Developer · New Year Wishes 2027</span><small>© 2027 Hanz Theo Loriega</small></footer>
 </main>
}
