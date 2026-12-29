import {useState, useEffect, useRef} from "react";
import {Bookmark,Heart,Images,RotateCcw,Star,X} from "lucide-react";
import {guides} from "../../lib/guides";
import {names as destinations} from "./catalog";
import {names,tags,photo,type Choice,type Game} from "./data";
import s from "./match.module.css";

export function Picture({hosted,index,second=false}:{hosted:boolean;index:number;second?:boolean}){
  // Same-origin assets work both in Next and in the standalone Worker.
  // eslint-disable-next-line @next/next/no-img-element
  return <img className={s.picture} draggable={false} src={photo(hosted,index,second)} alt=""/>;
}

type Props={hosted:boolean; index:number; saved:boolean; toggle:()=>void};
export function Save({index,saved,toggle}:Omit<Props,"hosted">){
  return <button className={s.bookmark} aria-pressed={saved} onClick={toggle}
    aria-label={(saved?"Unsave ":"Save ")+destinations[index]}><Bookmark fill={saved?"currentColor":"none"}/></button>;
}

export function Deck({hosted,busy,saved,toggle,show,submit,blocked}:{
  hosted:boolean;busy:boolean;saved:number[];toggle:(i:number)=>void;show:(i:number)=>void;
  submit:(votes:Choice[])=>void;blocked:boolean
}){
  const [picks,setPicks]=useState<Choice[]>([]);
  const [second,setSecond]=useState(false);
  const [dx,setDx]=useState(0);
  const start=useRef<number|null>(null);
  const i=picks.length;
  const star=picks.indexOf("star");
  function choose(v:Choice){
    if(busy||i>=names.length||blocked||(star!==-1&&v==="star"))return;
    setPicks([...picks,v]);setDx(0);setSecond(false);
  }
  useEffect(()=>{
    const key=(event:KeyboardEvent)=>{
      if(blocked||busy||event.repeat||event.target instanceof HTMLInputElement)return;
      if(event.key==="ArrowLeft")choose("skip");
      if(event.key==="ArrowRight")choose("like");
    };
    document.addEventListener("keydown",key);
    return ()=>document.removeEventListener("keydown",key);
  });
  return <div className={s.deck}>
    <div className={s.row}>
      <b aria-live="polite">{i<names.length?"Card "+(i+1)+" of 5":"All five decided"}</b>
      <button disabled={!i||busy} onClick={()=>{setPicks(picks.slice(0,-1));setSecond(false);setDx(0)}}><RotateCcw/> Undo</button>
    </div>
    <progress max={5} value={i} aria-label="Cards decided"/>
    {i<names.length ? <>
      <div className={s.stack}>
        <div id="card" key={i} className={s.card} style={{transform:"translateX("+dx+"px) rotate("+dx/14+"deg)"}}
          onPointerDown={e=>{
            if(!e.isPrimary||e.button!==0||(e.target as Element).closest("button"))return;
            start.current=e.clientX;e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={e=>{if(e.isPrimary&&start.current!==null)setDx(Math.max(-120,Math.min(120,e.clientX-start.current)))}}
          onPointerCancel={()=>{start.current=null;setDx(0)}}
          onPointerUp={e=>{
            if(!e.isPrimary||start.current===null)return;
            const distance=e.clientX-start.current;start.current=null;setDx(0);
            if(Math.abs(distance)>62)choose(distance>0?"like":"skip");
          }}
          onDoubleClick={e=>{if(!(e.target as Element).closest("button"))toggle(i)}}>
          <Picture hosted={hosted} index={i} second={second}/>
          <Save index={i} saved={saved.includes(i)} toggle={()=>toggle(i)}/>
          <button className={s.photos} onClick={()=>setSecond(!second)} aria-label="Switch photo"><Images/></button>
          {Math.abs(dx)>32&&<strong className={s.signal}>{dx>0?"LIKE":"SKIP"}</strong>}
          <div className={s.caption} aria-live="polite">
            <small>{i===3?"Spain":"Kenya"} · {tags[i].join(" & ")}</small>
            <h2>{names[i]}</h2><p>{guides[i].ideas[second?1:0]}</p>
            <button onClick={()=>show(i)}>Explore destination</button>
          </div>
        </div>
      </div>
      <div className={s.decisions}>
        <button data-do="skip" onClick={()=>choose("skip")}><X/> Skip</button>
        <button data-do="star" disabled={star!==-1} onClick={()=>choose("star")}><Star fill="currentColor"/> Must go</button>
        <button data-do="like" onClick={()=>choose("like")}><Heart fill="currentColor"/> Like</button>
      </div>
      <p className={s.note}>{star<0?"One Must go per round. It counts as a like and breaks ties.":"Must go · "+names[star]+". Change it during review."}</p>
    </> : <div className={s.review}>
      <h2>Check your picks</h2>
      {names.map((name,j)=><div key={name} className={s.row}>
        <span>{name}</span>
        <button disabled={busy} aria-label={"Must go "+name} aria-pressed={star===j} onClick={()=>{
          setPicks(picks.map((v,k)=>k===j?(v==="star"?"like":"star"):(v==="star"?"like":v)));
        }}><Star fill={star===j?"currentColor":"none"}/></button>
        <button disabled={busy} onClick={()=>setPicks(picks.map((v,k)=>j===k?(v==="skip"?"like":"skip"):v))}>
          {picks[j]==="skip"?"Skipped":picks[j]==="star"?"Must go":"Liked"}</button>
      </div>)}
      <button className={s.primary} disabled={busy} onClick={()=>submit(picks)}>{busy?"Saving…":"Lock in picks"}</button>
    </div>}
  </div>;
}

export function Reveal({game,solo,hosted,show,share}:{game:Game;solo:boolean;hosted:boolean;show:(i:number)=>void;share:(i:number)=>void}){
  const matches=game.matches||[];
  const [page,setPage]=useState(0);
  const i=matches[page];
  return <div className={s.reveal} aria-live="polite">
    <h2>{solo?"Your shortlist":!matches.length?"No shared favorites":game.likes===game.seats?"Everyone agrees!":"Best matches"}</h2>
    {matches.length ? <>
      <div className={s.winner} key={i}>
        <Picture hosted={hosted} index={i}/>
        {!solo && <div className={s.confetti} aria-hidden="true">{Array.from({length:26},(_,n)=>
          <i key={n} style={{left:(n*37)%100+"%",animationDelay:(n*13)%60/100+"s"}}/>)}</div>}
        <div className={s.caption}>
          <small>{solo?guides[i].title:"Your group’s match"}</small>
          <h3>{names[i]}</h3>
          {!solo&&<p>{game.likes} of {game.seats} liked this</p>}
        </div>
      </div>
      {matches.length>1&&<div className={s.tabs}>{matches.map((n,j)=>
        <button key={n} aria-pressed={j===page} onClick={()=>setPage(j)}>{"Pick "+(j+1)+" · "+names[n]}</button>)}</div>}
      {!!game.starTie&&<p>Must go stars broke a tie on likes.</p>}
      <div className={s.actions}>
        <button className={s.primary} onClick={()=>share(i)}>Share postcard</button>
        <button onClick={()=>show(i)}>Explore destination</button>
      </div>
      {!hosted&&<a href={"/my-trips#plan="+encodeURIComponent(guides[i].place)+(solo?"":"&group=1")}>Create trip to {names[i]}</a>}
    </>:<p>{solo?"You skipped every card. Try exploring the guides first.":"No place reached two likes. Try a new round after comparing travel styles."}</p>}
  </div>;
}
