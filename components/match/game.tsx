"use client";
import PublicTotals from "../insights/public-totals";
import Waitlist from "../insights/waitlist";
/* eslint-disable @next/next/no-html-link-for-pages -- Shared with the standalone Worker, which has no Next router. */
import {useEffect,useRef,useState} from "react";
import Studio from "../memories/maker";
import {Planner,Store} from "./landing";
import type {Product} from "../memories/maker/catalog";
import {recommend} from "./scout";
import {BookOpen,Search,ArrowRight,Bookmark,Compass,Copy,Share2,Users,X,Trophy,Check,Sun,Moon} from "lucide-react";
import {guides,names,tags,ids,labels,moods as codes,countries,credits,readSaved} from "./catalog";
import {failure} from "../../lib/anywhere";
import {type Action,type Choice,type State,play,storage} from "./data";
import {Quiz,profile} from "./quiz";
import {Deck,Picture,Reveal,Save} from "./deck";
import {Postcard} from "./postcard";
import s from "./match.module.css";

type Overlay="quiz"|"saved"|"detail"|"postcard"|"challenges"|"explore";
const all=ids.slice(0,5);
const tasks=[
  ["Know your style","Choose your travel preferences."],
  ["Dream list","Save three destinations."],
  ["First round","Lock in your picks with friends."],
  ["All aboard","Find a place everyone likes."],
];

function Invite({hosted,token}:{hosted:boolean;token:string}){
  const [note,setNote]=useState("");
  const url=location.origin+location.pathname+(hosted?"#round=":"#invite=")+encodeURIComponent(token);
  const local=location.protocol!=="https:"||["localhost","127.0.0.1"].includes(location.hostname);
  return <div className={s.box}>
    <h3>Bring your friends</h3>
    <p>{local?"Local test only. Open the link in another browser profile on this computer.":"Send privately. Anyone with this link can take a seat."}</p>
    <input id="invite" aria-label="Round invitation" value={url} readOnly onFocus={e=>e.target.select()}/>
    <div className={s.actions}>
      <button onClick={async()=>{try{await navigator.clipboard.writeText(url);setNote("Link copied.")}catch{setNote("Select the link above and copy it manually.")}}}><Copy/> Copy link</button>
      <button onClick={async()=>{try{await navigator.clipboard.writeText("Please finish your Gather picks so we can see our match. "+url);setNote("Reminder copied. Send it privately to invited friends.")}catch{setNote("Copy the invitation above to remind friends.")}}}>Copy reminder</button>
      {!local&&!!navigator.share&&<button onClick={async()=>{try{await navigator.share({title:"Gather · Trip Match",url})}catch{setNote("You can also copy the link.")}}}><Share2/> Share</button>}
    </div><span role="status">{note}</span>
  </div>;
}

export default function Match({hosted,home=false,summary,children}:{hosted:boolean;home?:boolean;summary?:React.ReactNode;children?:React.ReactNode}){
  const [state,setState]=useState<State>();
  const [studio,setStudio]=useState(false);
  const [product,setProduct]=useState<Product>();
  const [view,setView]=useState("");
  const landing=!view;
  function start(product?:Product){setProduct(product);setStudio(true)}
  function focus(id:string){
    const target=document.getElementById(id);
    target?.focus({preventScroll:true});target?.scrollIntoView({block:"start"});
  }
  const [query,setQuery]=useState("");
  const [mood,setMood]=useState("All");
  const [limit,setLimit]=useState(10);
  const [offset,setOffset]=useState(0);
  const [seats,setSeats]=useState(3);
  const [solo,setSolo]=useState(false);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [saved,setSaved]=useState<number[]>([]);
  const [viewed,setViewed]=useState<number[]>([]);
  const [answers,setAnswers]=useState("");
  const [dark,setDark]=useState(false);
  const [recent,setRecent]=useState("");
  const [overlay,setOverlay]=useState<Overlay>();
  const [index,setIndex]=useState(0);
  const [second,setSecond]=useState(false);
  const [badges,setBadges]=useState("");
  const [notice,setNotice]=useState("");
  const dialog=useRef<HTMLDialogElement>(null);
  const invite=useRef("");
  const game=state&&"host" in state?state:null;
  const dna=profile(answers);
  const favorites=[...saved,...(dna?.order.slice(0,2)||[])];
  const affinity=(i:number)=>favorites.reduce((score,j)=>score+Number([...codes[i]].some(m=>codes[j].includes(m))),0);
  const highlights=[5,11,56,63,81];
  const ranked=[...highlights,...ids.slice(5).filter(i=>!highlights.includes(i))].sort((a,b)=>affinity(b)-affinity(a));
  const order=[...(dna?.order||all).flatMap((id,i)=>[id,ranked[i]]),...ranked.slice(5)];
  const moods:Record<string,number[]>={All:order};
  for(const [code,label] of Object.entries(labels))moods[label]=order.filter(i=>codes[i].includes(code));
  moods.Kenya=order.filter(i=>countries[i]==="Kenya");
  const results=recommend(query,moods[mood]);
  const places=results.slice(offset).concat(results.slice(0,offset));
  function generate(){
    if(results.length<2)return;
    const count=results.length;
    const next=(offset+1)%count;
    setOffset(next);
    open("detail",results[next]);
    setLimit(10);
  }

  function ask(value:string){
    setOffset(0);setLimit(10);setQuery(value);setMood("All");
  }
  const won=[!!dna,saved.length>=3,badges.includes("g"),badges.includes("w")];
  const root=hosted||home?"/":"/match";
  function open(view:Overlay,i=0){
    if(view==="detail"){
      const latest=[i,...viewed.filter(id=>id!==i)].slice(0,4);
      setViewed(latest);save("viewed","v2:"+latest.join(","));
    }
    setIndex(i);setSecond(false);setOverlay(view);
  }
  function save(key:string,value:string){
    if(!storage.save("match-"+key,value))setNotice("Browser storage is off. Changes are temporary.");
  }
  function toggle(i:number){
    const list=saved.includes(i)?saved.filter(n=>n!==i):[...saved,i];
    setSaved(list);save("saved","v2:"+list.join(","));
  }
  useEffect(()=>{
    if(overlay)dialog.current?.showModal();else dialog.current?.close();
  },[overlay]);
  useEffect(()=>{
    if(!home&&location.hash){
      const params=new URLSearchParams(location.hash.slice(1));
      invite.current=params.get(hosted?"round":"invite")||"";
      history.replaceState(history.state,"",location.pathname);
    }
    let live=true;
    const changed=()=>{if(!home&&location.hash)location.reload()};
    window.addEventListener("hashchange",changed);
    if(!home) play(hosted,invite.current?"read":"home",null,invite.current).then(data=>{
      if(live)setState(data);
    }).catch(err=>{
      if(live){setError(failure(err));if(!invite.current)setState({member:false})}
    });
    queueMicrotask(()=>{
      if(!live)return;
      const route=location.search.slice(1).split("&")[0];
      const count=Number(new URLSearchParams(location.search).get("seats"));
      if(Number.isInteger(count)&&count>=2&&count<=8)setSeats(count);
      if(["discover","plan","shop"].includes(route))setView(route);
      setViewed(readSaved(storage.read("match-viewed")));
      setSaved(readSaved(storage.read("match-saved")));
      setAnswers(storage.read("match-dna")||"");
      setDark(storage.read("match-theme")==="night");
      setBadges(storage.read("match-badges")||"");
      if(hosted)setRecent(storage.read("recent")||"");
      if(location.search==="?memories"&&!invite.current)setStudio(true);
      if(route==="saved"&&!invite.current)setOverlay("saved");
      if(location.search==="?dna"&&!invite.current)setOverlay("quiz");
    });
    return ()=>{live=false;window.removeEventListener("hashchange",changed)};
  },[hosted,home]);

  useEffect(()=>{
    if(!game?.done||solo)return;
    const mark=game.likes===game.seats?"gw":"g";
    if(!badges.includes(mark)){
      storage.save("match-badges",mark);
      queueMicrotask(()=>setBadges(mark));
    }
    if(game.matches||busy||error)return;
    let live=true;
    const timer=setInterval(()=>{
      if(document.hidden)return;
      play(hosted,"read",game,invite.current).then(data=>{if(live)setState(data)})
        .catch(err=>{if(live)setError(failure(err))});
    },9500);
    return ()=>{live=false;clearInterval(timer)};
  },[game,hosted,busy,error,solo,badges]);

  async function act(action:Action,votes?:Choice[]){
    if(busy)return;
    setBusy(true);setError("");
    try{
      const data=await play(hosted,action,game,invite.current,seats,votes);
      if(action==="close"){invite.current="";setRecent("")}
      setState(data);
      if(action!=="read")window.scrollTo(0,0);
    }catch(err){setError(failure(err))}
    finally{setBusy(false)}
  }
  function finish(votes:Choice[]){
    if(!solo){void act("vote",votes);return}
    const matches=all.filter(i=>votes[i]!=="skip").sort((a,b)=>Number(votes[b]==="star")-Number(votes[a]==="star"));
    setState({host:false,count:1,seats:1,done:true,matches});window.scrollTo(0,0);
  }
  function gallery(list:number[]){
    return <div className={s.gallery}>{list.map(i=><article key={i}>
      <button aria-label={"Explore "+names[i]} onClick={()=>open("detail",i)}>
        <Picture hosted={hosted} index={i} second={i===1||i===4}/>
        <span><small>{countries[i]}</small><b>{names[i]}</b></span>
      </button>
      <Save index={i} saved={saved.includes(i)} toggle={()=>toggle(i)}/>
    </article>)}</div>;
  }
  const Container=home?"section":"main";
  return <><Container className={s.page} data-dark={dark}>
   <div className={s.shell}>
    <header className={s.mast}>
      <a className={s.brand} href="/">gather<span>.</span></a>
      <nav aria-label="Gather">
        <a href="?discover" aria-current={view==="discover"?"page":undefined}><Compass/>Discover</a>
        <a href="?plan" aria-current={view==="plan"?"page":undefined}><Users/>Plan a trip</a>
        <a href="?shop" aria-current={view==="shop"?"page":undefined}><BookOpen/>Memories</a>
        <button onClick={()=>open("saved")}><Bookmark/>Saved{saved.length?" "+saved.length:""}</button>
      </nav>
      {!hosted&&<a href="/account">Account</a>}
      <button className={s.icon} aria-label="Dark mode" aria-pressed={dark} onClick={()=>{save("theme",dark?"day":"night");setDark(!dark)}}>{dark?<Sun/>:<Moon/>}</button>
    </header>

    {notice&&<p role="status">{notice}</p>}
    {error&&<div role="alert"><p>{error}</p><a href={root}>Back to Trip Match</a></div>}
    {!game ? <>
      {(landing||view==="plan")&&summary}
      {view!=="shop"&&<>
        {landing&&<section className={s.lead}>
          <div>
            <h1>Plan trips together.<br/><em>Turn them into<br/> memories.</em></h1>
            <p>Find places to go, vote with friends and turn your favourite photos into a book.</p>
            <button className={s.textLink} data-event="start" onClick={()=>start("book")}>Create a photo book <ArrowRight/></button>
          </div>
          <figure>
            {/* eslint-disable-next-line @next/next/no-img-element -- Shared with the standalone preview. */}
            <img src="/trips/together.webp" alt="Three friends watching elephants together on safari" fetchPriority="high"/>
          </figure>
        </section>}
        {view==="plan"&&<h1>Plan your trip</h1>}
        {view!=="discover"&&<Planner hosted={hosted} select={value=>{ask(value);requestAnimationFrame(()=>focus("ideas"))}} group={n=>{setSeats(n);focus("play")}}/>}
        {landing&&<div className={s.routes}>
          <a href="?discover">Explore destinations <ArrowRight/></a>
          <button onClick={()=>focus("play")}>Match with friends <ArrowRight/></button>
          <a href="?shop">Design a keepsake <ArrowRight/></a>
        </div>}
        {(view!=="plan"||query)&&<section className={s.explore} tabIndex={-1} id="ideas">
          <div className={s.row}>
            {view==="discover"?<h1>Discover destinations</h1>:<h2>{query?"Destination guides":favorites.length?"Recommended for you":"Popular destinations"}</h2>}
            <form role="search" className={s.find} onSubmit={e=>{
              e.preventDefault();
              if(query.trim()&&places.length===1)open("detail",places[0]);
              else focus("ideas");
            }}>
              <input maxLength={180} type="search" aria-label="Search featured destinations" placeholder="Search places or activities" value={query} onChange={e=>ask(e.target.value)}/>
              <button aria-label="Show destinations"><Search/></button>
            </form>
          </div>
          <div className={s.filters}>{Object.keys(moods).map(label=>
            <button key={label} aria-pressed={label===mood&&!query} onClick={()=>{ask("");setMood(label)}}>{label}</button>)}</div>
          {query&&<p aria-live="polite">{places.length?names[places[0]]+" · "+guides[places[0]].title:"No featured places found."} <button onClick={()=>ask("")}>Clear search</button></p>}
          {gallery(places.slice(0,landing&&!query&&mood==="All"&&limit===10?4:limit))}
          <div className={s.collection}>
            {landing&&!query&&mood==="All"&&limit===10?<a href="?discover">View all destinations →</a>:limit<places.length&&<button onClick={()=>setLimit(limit+10)}>Show me more</button>}
            <button onClick={()=>open("quiz")}>{dna?"My travel preferences":"Travel preferences"}</button>
            {places.length>1&&<button onClick={generate}>Surprise me</button>}
          </div>
          {view==="discover"&&!query&&viewed.length>0&&<><h2>Recently viewed</h2>{gallery(viewed)}</>}
        </section>}
      </>}
      {view!=="discover"&&view!=="shop"&&<section className={s.play} tabIndex={-1} id="play">
        <Picture hosted={hosted} index={2}/>
        <div>
          <small>2–8 travellers</small>
          <h2>Decide together</h2>
          <p>Share a private link, vote on five destinations and see which ones everyone likes.</p>
          {home?<div className={s.actions}><a className={s.primary} href={"/match?plan&seats="+seats}>Play Trip Match <ArrowRight/></a><a href="/register">Start planning</a></div>:<>
          <div className={s.launch}>
            {state&&"member" in state&&state.member ? <>
              <label><Users/><select aria-label="Players including you" value={seats} onChange={e=>setSeats(+e.target.value)}>
                {[2,3,4,5,6,7,8].map(n=><option key={n} value={n}>{n} players</option>)}</select></label>
              <button className={s.primary} disabled={busy} onClick={()=>act("create")}>Start group round</button>
            </>:state?<a className={s.primary} href="/account">Sign in to host</a>:<span>Opening Trip Match…</span>}
            <button disabled={busy||!state} onClick={()=>{setSolo(true);setError("");setState({host:false,count:0,seats:1,done:false});window.scrollTo(0,0)}}>Try solo</button>
          </div>
          {recent?<button className={s.resume} onClick={()=>{invite.current=recent;void act("read")}}>Resume last round</button>:<span>Guests play without an account · 48 hours to vote</span>}
          </>}
        </div>
      </section>}
      {view==="discover"&&<a className={s.primary} href="?plan">Plan a trip →</a>}
      {(landing||view==="shop")&&<Store hosted={hosted} start={start} full={!landing}/>}
    </> : <div className={s.layout}>
      <section className={s.intro}>
        <small>Trip Match · {solo?"Solo":game.host?"Host":"Guest"}</small>
        <h1>{game.matches?"The reveal":game.done?"Almost there":solo?"Your dream trip":"Your group"}</h1>
        {!solo&&<p>{game.count} of {game.seats} players finished</p>}
        {!game.done&&<p>Swipe right to like, left to skip. Double tap to save.</p>}
        {game.host&&game.invite&&!game.matches&&<Invite hosted={hosted} token={game.invite}/>}
        {!game.host&&!solo&&!game.matches&&<p className={s.note}>Use this browser to return. Keep your invite handy.</p>}
        {game.host&&<button disabled={busy} onClick={()=>{if(confirm("End the round and delete all picks for everyone?"))void act("close")}}>End round</button>}
        {(solo||game.matches)&&<a className={s.back} href={root}>{solo?"Exit practice":"Back to Trip Match"}</a>}
      </section>
      {!game.done?<Deck hosted={hosted} busy={busy} saved={saved} toggle={toggle} show={i=>open("detail",i)} submit={finish} blocked={!!overlay}/>:
       game.matches?<Reveal game={game} solo={solo} hosted={hosted} show={i=>open("detail",i)} share={i=>open("postcard",i)}/>:
       <div className={s.review} role="status">
        <h2>Picks locked in</h2><progress value={game.count} max={game.seats}/>
        <p>{game.seats-game.count} remaining. Matches appear automatically once everyone finishes.</p>
        <button disabled={busy} onClick={()=>act("read")}>Refresh results</button>
       </div>}
    </div>}
    {!game&&(landing||view==="plan")&&children}
    {!game&&<section className={s.join}>
      <div><h2>Get early access</h2><p>Be first to hear about print offers and new gifts.</p></div>
      <div><Waitlist/>{!studio&&<PublicTotals/>}</div>
    </section>}
    <footer>
      {home&&(landing||view==="plan")?<a href="#cities">Find a city ↑</a>:<span>Gather · Trip Match</span>}
      <details><summary>Privacy & photo credits</summary>
        <p>Gather counts visits and button clicks. IPAPI estimates city, region and country from your connection. Gather stores aggregate locations, without IP addresses. Do Not Track and Global Privacy Control disable analytics.</p>
        <p>Memories autosaves your designs and photos in this browser. Clear your project on shared devices. Checkout is simulated.</p>
        <p>Gather ranks guides in your browser. Searches aren’t sent to an AI service. It cannot check live prices.</p>
        <p>Saved places, quiz answers and badges stay on this browser. Shared rounds store player identifiers and choices. Access expires in 48 hours. End a round to clear the votes. Only share invites with your group.</p>
        <p>Nairobi skyline by <a href="https://commons.wikimedia.org/wiki/File:Nairobi_skyline_from_Gem_Hotel.jpg" target="_blank" rel="noreferrer">Daniel Case</a>, cropped under <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noreferrer">CC BY-SA 4.0</a>. The other original Trip Match scenes are AI illustrations. Open the additional guides for individual Wikimedia Commons credits.</p>
      </details>
    </footer>
    <dialog ref={dialog} aria-label="Trip Match details" onCancel={()=>setOverlay(undefined)}
      onClick={e=>{if(e.target===dialog.current)setOverlay(undefined)}}>
      <div className={s.inner}>
        <button className={s.close} aria-label="Close" onClick={()=>setOverlay(undefined)}><X/></button>
        {overlay==="quiz"&&<Quiz hosted={hosted} value={answers} save={v=>{setAnswers(v);save("dna",v)}} explore={i=>open("detail",i)}/>}
        {overlay==="postcard"&&game&&<Postcard hosted={hosted} game={game} solo={solo} index={index}/>}
        {(overlay==="saved"||overlay==="explore")&&<div className={s.pad}>
          <h2>{overlay==="saved"?"Saved places":"Explore"}</h2>
          {overlay==="saved"&&<div className={s.actions}>
            {home&&<a href="/my-trips">My trips</a>}
            <button onClick={()=>{setOverlay(undefined);start()}}>My photo project</button>
            <button onClick={()=>open("challenges")}>My badges</button>
          </div>}
          {overlay==="saved"&&!saved.length?<p>Use the bookmark on a card to keep it here, even if you skip it.</p>:gallery(overlay==="saved"?saved:order)}
        </div>}
        {overlay==="challenges"&&<div className={s.pad}><small>{won.filter(Boolean).length} of 4 earned</small><h2>Travel badges</h2>
          {tasks.map(([title,task],i)=><div className={s.task} key={title} data-earned={won[i]}>
            {won[i]?<Check aria-label="Earned"/>:<Trophy/>}<div><b>{title}</b><p>{task}</p></div>
          </div>)}</div>}
        {overlay==="detail"&&<>
          {index>=5?<div className={s.imageSwitch}><Picture hosted={hosted} index={index}/></div>:
          <button className={s.imageSwitch} aria-label="Next photo" onClick={()=>setSecond(!second)}>
            <Picture hosted={hosted} index={index} second={second}/><span>Switch photo</span>
          </button>}
          <div className={s.pad}><small>{countries[index]} · {tags[index].join(" · ")}</small><h2>{names[index]}</h2>
            {guides[index].ideas.map(x=><p key={x}>{x}</p>)}
            <div className={s.actions}><button className={s.primary} onClick={()=>toggle(index)}><Bookmark/>{saved.includes(index)?"Unsave":"Save place"}</button>
              <a href={"https://www.google.com/maps/search/?api=1&query="+encodeURIComponent(guides[index].place)} target="_blank" rel="noreferrer">View map</a></div>
            {index>=5&&<p className={s.credit}>Photo by <a target="_blank" rel="noreferrer" href={credits[index-5].source}>{credits[index-5].credit}</a> · resized and cropped · <a href={credits[index-5].link} target="_blank" rel="noreferrer">{credits[index-5].license}</a></p>}
          </div></>}
      </div>
    </dialog>
   </div>
  </Container>{studio&&<Studio product={product} hosted={hosted} close={()=>{setStudio(false);if(location.search==="?memories")history.replaceState(history.state,"",location.pathname)}}/>}</>;
}
