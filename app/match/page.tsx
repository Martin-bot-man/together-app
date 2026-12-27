"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import { ArrowLeft, Copy, Heart, RotateCcw, Share2, X } from "lucide-react";
import { Brand } from "../../components/ui";
import { guides } from "../../lib/guides";
import { anywhere, failure } from "../../lib/anywhere";
import s from "./match.module.css";

type Picks = Record<string,boolean>;
type Game = {
  host:boolean; cards:string[]; seats:number; count:number; done:boolean;
  id?:string; invite?:string; matches?:string[]; likes?:number; expires?:string;
};
type State = Game | {member:boolean};
const deck = guides.map(g => g.place);

function Cards({cards, busy, finish}: {cards:string[]; busy:boolean; finish:(p:Picks)=>void}) {
  const [votes,setVotes] = useState<boolean[]>([]);
  const [dx,setDx] = useState(0);
  const start = useRef<number|null>(null);
  const city = cards[votes.length];
  const guide = guides.find(g=>g.place===city);
  function choose(like:boolean) {
    if (!busy && guide) setVotes([...votes,like]);
    setDx(0);
  }
  function release(e:PointerEvent) {
    if (start.current===null) return;
    const distance = e.clientX-start.current;
    start.current = null;
    setDx(0);
    if (Math.abs(distance)>62) choose(distance>0);
  }
  return <div className={s.deck}>
    <div className={s.row}>
      <span aria-live="polite">{guide ? "Card "+(votes.length+1)+" of "+cards.length : "Ready to reveal?"}</span>
      <button disabled={!votes.length || busy} onClick={()=>setVotes(votes.slice(0,-1))}><RotateCcw size={15}/> Undo</button>
    </div>
    <progress value={votes.length} max={cards.length} aria-label="Cards decided"/>
    {guide ? <>
      <div className={s.stack}>
        <div key={city} className={s.card} style={{transform:"translateX("+dx+"px) rotate("+dx/14+"deg)"}}
          onPointerDown={e=>{
            if (!e.isPrimary || e.button!==0) return;
            start.current=e.clientX;
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={e=>{if(e.isPrimary && start.current!==null) setDx(Math.max(-124, Math.min(124,e.clientX-start.current)));}}
          onPointerCancel={()=>{start.current=null;setDx(0);}}
          onPointerUp={e=>{if(e.isPrimary) release(e);}}>
          <Image src={"/trips/"+guide.photo} alt="" fill sizes="(max-width:560px) 92vw, 440px" draggable={false} preload/>
          {Math.abs(dx)>30 && <strong>{dx>0 ? "LIKE" : "SKIP"}</strong>}
          <div aria-live="polite"><small>{city.endsWith("KE") ? "Kenya" : "Spain"}</small>
            <h2>{city.split(",")[0]}</h2><p>{guide.ideas[0]}</p></div>
        </div>
      </div>
      <div className={s.controls}>
        <button onClick={()=>choose(false)}><X/> Skip</button>
        <button className={s.primary} onClick={()=>choose(true)}><Heart/> Like</button>
      </div>
      {city==="Nairobi, KE" && <Credit/>}
    </> : <div className={s.review}>
      <h2>Check your picks</h2>
      {cards.map((place,i)=><div className={s.row} key={place}>{place.split(",")[0]}<button disabled={busy}
        aria-label={"Change "+place} onClick={()=>setVotes(votes.map((v,j)=>i===j?!v:v))}>{votes[i]?"Liked ♥":"Skipped"}</button></div>)}
      <button className={s.primary} disabled={busy} onClick={()=>finish(Object.fromEntries(cards.map((place,i)=>[place,votes[i]])))}>
        {busy ? "Saving…" : "Lock in picks"}
      </button>
    </div>}
  </div>;
}

function Credit() {
  return <small>Photo · <a href="https://commons.wikimedia.org/wiki/File:Nairobi_skyline_from_Gem_Hotel.jpg" target="_blank" rel="noreferrer">Daniel Case</a> · <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noreferrer">CC BY-SA 4.0</a> · cropped</small>;
}

function Invite({token}:{token:string}) {
  const [note,setNote] = useState("");
  const url = location.origin+"/match#invite="+encodeURIComponent(token);
  const local = !location.origin.startsWith("https://") || ["localhost","127.0.0.1","[::1]"].includes(location.hostname);
  return <div className={s.invite}>
    <h2>Bring your friends</h2>
    <p>{local ? "Local test only. Open this link in another browser profile on this computer." :
      "Send this link privately. Anyone with it can take a seat."}</p>
    <input aria-label="Round invitation" readOnly value={url} onFocus={e=>e.currentTarget.select()}/>
    <div className={s.controls}>
      <button onClick={async()=>{
        try {await navigator.clipboard.writeText(url);setNote("Link copied.");}
        catch {setNote("Select the link above and copy it manually.");}
      }}><Copy size={16}/> Copy link</button>
      {!local && !!navigator.share && <button onClick={async()=>{
        try {await navigator.share({title:"Trip Match",text:"Where should we go? Pick your favorites.",url});}
        catch {setNote("Sharing cancelled. You can still copy the link.");}
      }}><Share2 size={16}/> Share</button>}
    </div>
    <span role="status">{note}</span>
  </div>;
}

export default function Match() {
  const [state,setState] = useState<State>();
  const [seats,setSeats] = useState(3);
  const [solo,setSolo] = useState(false);
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState("");
  const invite = useRef("");
  const game = state && "cards" in state ? state : null;

  useEffect(()=>{
    if (location.hash) {
      invite.current = new URLSearchParams(location.hash.slice(1)).get("invite") || "";
      history.replaceState(history.state,"",location.pathname);
    }
    let live = true;
    anywhere<State>("swipes",invite.current ? {action:"read",invite:invite.current} : {action:"home"})
      .then(result=>{if(live)setState(result);})
      .catch(err=>{
        if (!live) return;
        if (!invite.current) setState({member:false});
        setError(failure(err));
      });
    return ()=>{live=false;};
  },[]);

  useEffect(()=>{
    if (!game?.done || game.matches || busy || error) return;
    let live = true;
    const timer = window.setInterval(()=>{
      if (document.hidden) return;
      anywhere<Game>("swipes",{action:"read",...(game.host ? {id:game.id} : {invite:invite.current})})
        .then(result=>{if(live)setState(result);})
        .catch(err=>{if(live)setError(failure(err));});
    },8000);
    return ()=>{live=false;clearInterval(timer);};
  },[game,busy,error]);

  async function act(action:string,picks?:Picks) {
    if (busy) return;
    setBusy(true);setError("");
    try {
      const key = game?.host ? {id:game.id} : invite.current ? {invite:invite.current} : {};
      const next = await anywhere<State>("swipes",{action,...key,seats,picks});
      if (action==="close") invite.current="";
      setState(next);
    } catch(err) {setError(failure(err));}
    finally {setBusy(false);}
  }

  function finish(picks:Picks) {
    if (solo && game) setState({...game,done:true,count:1,matches:deck.filter(city=>picks[city])});
    else void act("vote",picks);
  }

  return <main className={s.page}>
    <nav><Link href="/"><Brand/></Link><Link href="/account"><ArrowLeft size={16}/> Account</Link></nav>
    <div className={s.layout}>
      <section>
        <small>Gather · Trip Match</small>
        <h1>{game?.matches ? "The reveal" : <>One crew.<br/><em>Where to?</em></>}</h1>
        {!game && !error && !state && <p role="status">Opening Trip Match…</p>}
        {state && "member" in state && <>
          <p>Five places. Swipe right to like, left to skip. Find your shared favorites once everyone has played.</p>
          {state.member ? <>
            <label>Players including you<select disabled={busy} value={seats} onChange={e=>setSeats(+e.target.value)}>
              {[2,3,4,5,6,7,8].map(n=><option key={n}>{n}</option>)}</select></label>
            <button className={s.primary} disabled={busy} onClick={()=>act("create")}>Start group round</button>
          </> : <Link className={s.primary} href="/account">Sign in to host</Link>}
          <button disabled={busy} onClick={()=>{setError("");setSolo(true);setState({host:false,cards:deck,count:0,seats:1,done:false});}}>Try solo</button>
          <p>Friends join without accounts. Each round lasts 48 hours.</p>
        </>}
        {game && <>
          <p>{solo ? "Solo practice · Your picks stay on this page." :
            game.count+" of "+game.seats+" players finished · "+(game.host ? "You’re hosting" : "Guest round")}</p>
          {!game.done && <p>Swipe right to like or left to skip. You can also use the buttons. Review before submitting.</p>}
          {game.host && game.invite && !game.matches && <Invite token={game.invite}/>}
          {!solo && !game.host && !game.matches && <p>One entry per browser session. Keep your invite to return to this round.</p>}
          {game.host && <button disabled={busy} onClick={()=>{if(confirm("End this round and revoke the link for everyone?")) void act("close");}}>End round</button>}
          {solo && <button onClick={()=>location.reload()}>Exit practice</button>}
        </>}
        {error && <div role="alert"><p>{error}</p><button onClick={()=>location.reload()}>Back to Trip Match</button></div>}
      </section>
      {!game ? <div className={s.cover}><Image src="/trips/sailing.webp" fill sizes="(max-width:760px) 90vw,440px" alt="Friends together on a sailing trip" preload/></div> :
        !game.done ? <Cards cards={game.cards} busy={busy} finish={finish}/> :
        !game.matches ? <div className={s.review}>
          <Heart size={36}/><h2>Picks locked in</h2>
          <p>Waiting for the rest of your group. Matches appear here automatically.</p>
          <button disabled={busy} onClick={()=>act("read")}>Refresh results</button>
        </div> : <div className={s.review} aria-live="polite">
          <h2>{solo ? "Your shortlist" : game.likes===game.seats ? "Everyone agrees!" : game.matches.length ? "Best matches" : "No shared favorites"}</h2>
          {!game.matches.length && <p>{solo ? "You skipped every card." : "No place got two likes. Try a new round after comparing travel styles."}</p>}
          {game.matches.map(city=>{
            const item=guides.find(g=>g.place===city);
            return item && <div key={city} className={s.result}>
              <Image src={"/trips/"+item.photo} width={100} height={85} alt=""/>
              <div><b>{city.split(",")[0]}</b>{!solo && <p>{game.likes} of {game.seats} liked this</p>}
                <Link href={"/account#city="+encodeURIComponent(city)}>Explore destination →</Link></div>
            </div>;
          })}
          {game.matches.includes("Nairobi, KE") && <Credit/>}
          {!solo && <p>Only places with the most likes appear. At least two players must agree.</p>}
        </div>}
    </div>
  </main>;
}
