/* eslint-disable @next/next/no-img-element -- Shared assets also served by the standalone beta. */
import {useEffect,useState} from "react";
import {ArrowRight} from "lucide-react";
import {catalog,type Product} from "../memories/maker/catalog";
import {money} from "../memories/maker/model";
import {names,countries} from "./catalog";
import {photo,storage} from "./data";
import s from "./match.module.css";

export function TravelStory({book}:{book:()=>void}){
  const [album,setAlbum]=useState(false);
  return <section className={s.lead}>
    <div>
      <h1>Plan trips together.<br/><em>Turn them into<br/> memories.</em></h1>
      <p aria-live="polite">{album?"Collect favourite photos, add your stories and design a book to share with family and friends.":"Find places to go, vote with friends and turn your favourite photos into a book."}</p>
      <button className={s.textLink} data-event="start" onClick={book}>Create a photo book <ArrowRight/></button>
    </div>
    <figure>
      <img src={album?"/trips/family.webp":"/trips/together.webp"} alt={album?"Three generations sharing a photo book":"Three friends watching elephants together on safari"} fetchPriority="high"/>
      <figcaption role="group" aria-label="Explore Gather">
        <button aria-pressed={!album} onClick={()=>setAlbum(false)}>The trip</button>
        <button aria-pressed={album} onClick={()=>setAlbum(true)}>The memories</button>
      </figcaption>
    </figure>
  </section>;
}

type Plan={destination:string;start:string;end:string;people:number};
const blank:Plan={destination:"",start:"",end:"",people:2};
export function Planner({hosted,select,group}:{hosted:boolean;select:(value:string)=>void;group:(size:number)=>void}){
  const [trip,setTrip]=useState(blank);
  const [ready,setReady]=useState(false);
  const [saved,setSaved]=useState(false);
  useEffect(()=>{
    try{
      const plan=JSON.parse(storage.read("trip-draft")||"null");
      if(plan&&typeof plan.destination==="string"&&Number.isInteger(plan.people)){
        queueMicrotask(()=>{setTrip(plan);setReady(true);setSaved(true)});
      }
    }catch{/* An unreadable browser draft should not block planning. */}
  },[]);
  function change(patch:Partial<Plan>){
    setTrip({...trip,...patch});setReady(false);
  }
  const params=new URLSearchParams({plan:trip.destination,start:trip.start,end:trip.end,people:String(trip.people)});
  if(trip.people>1)params.set("group","1");
  return <div className={s.planner}>
    <form onSubmit={e=>{
      e.preventDefault();
      const destination=trip.destination.trim();
      if(!destination){document.getElementById("destination")?.focus();return}
      const plan={...trip,destination};
      setTrip(plan);setSaved(storage.save("trip-draft",JSON.stringify(plan)));setReady(true);
    }}>
      <label>Where to?<input id="destination" list="trip-places" value={trip.destination} maxLength={100} required pattern=".*\S.*" placeholder="City or destination" onChange={e=>change({destination:e.target.value})}/></label>
      <datalist id="trip-places">{names.map((name,i)=><option key={i} value={name}>{countries[i]}</option>)}</datalist>
      <label>Departure<input type="date" value={trip.start} onChange={e=>change({start:e.target.value})}/></label>
      <label>Return<input type="date" min={trip.start} value={trip.end} onChange={e=>change({end:e.target.value})}/></label>
      <label>Travellers<input type="number" min={1} max={99} required value={trip.people||""} onChange={e=>change({people:+e.target.value})}/></label>
      <button className={s.primary}>Plan a trip <ArrowRight/></button>
    </form>
    {ready&&<div className={s.draft}>
      <strong>{trip.destination} · {trip.people} {trip.people===1?"traveller":"travellers"}</strong>
      <span>{saved?"Draft saved on this browser":"Temporary draft"}</span>
      {!hosted&&<a href={"/my-trips#"+params}>Continue in My Trips →</a>}
      <button onClick={()=>select(trip.destination)}>Find guides</button>
      {trip.people>=2&&trip.people<=8&&<button onClick={()=>group(trip.people)}>Vote with friends</button>}
      <button onClick={()=>{storage.save("trip-draft","");setTrip(blank);setReady(false)}}>Clear draft</button>
    </div>}
  </div>;
}

const stock:Product[]=["book","calendar","mug","tote","hat","bedding","decor"];
const labels=["Photo books","Calendars","Mugs","Bags","Hats","Bedding","Wall art"];
export function Store({hosted,full,start}:{hosted:boolean;full:boolean;start:(product?:Product)=>void}){
  return <section className={s.store}>
    <div className={s.row}>
      {full?<h1>Gather Memories</h1>:<h2>Bring your trip home</h2>}
      {full?<button data-event="start" onClick={()=>start()}>Open photo studio →</button>:<a href="?shop">All products →</a>}
    </div>
    <p>Use your photos to design a keepsake. Preview and download it for free.</p>
    <div className={s.shelves}>{stock.slice(0,full?7:3).map((product,i)=>{
      const prices=catalog.filter(t=>t.product===product);
      return <button key={product} data-event="start" onClick={()=>start(product)}>
        <span data-shape={product}><img loading="lazy" src={product==="hat"?"/hats/collection.webp":photo(hosted,[2,0,4,3,1,2,4][i])} alt=""/></span>
        <b>{labels[i]}</b><small>{prices.length} styles · from {money(Math.min(...prices.map(t=>t.basePrice)))}</small>
      </button>;
    })}</div>
    <p>Sample prices in USD. Printing and delivery are in preview.</p>
    <button className={s.primary} data-event="start" onClick={()=>start()}>Create a keepsake <ArrowRight/></button>
  </section>;
}
