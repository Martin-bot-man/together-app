"use client";
/* eslint-disable @next/next/no-img-element, @next/next/no-html-link-for-pages -- Static assets and navigation are shared with the standalone preview. */
import {useEffect,useState} from "react";
import {ArrowRight} from "lucide-react";
import Studio from "./maker";
import {catalog,productIds,type Product} from "./maker/catalog";
import {money} from "./maker/model";
import PublicTotals from "../insights/public-totals";
import Waitlist from "../insights/waitlist";
import s from "./shop.module.css";

const items:Record<Product,string>={
  book:"Photo books",hat:"Caps & hats",calendar:"Calendars",mug:"Mugs",
  tote:"Bags",bedding:"Bedding & blankets",decor:"Wall art"
};
export default function Shop({hosted=false}:{hosted?:boolean}){
  const [open,setOpen]=useState<Product|"resume">();
  useEffect(()=>{
    const id=new URLSearchParams(location.search).get("product") as Product;
    if(productIds.includes(id))queueMicrotask(()=>setOpen(id));
    else if(location.search==="?memories")queueMicrotask(()=>setOpen("resume"));
  },[]);
  function close(){
    setOpen(undefined);
    history.replaceState(history.state,"",location.pathname+location.hash);
  }
  return <>
  <main className={s.shop} inert={!!open} aria-hidden={!!open}>
    <header>
      <a href="#top" className={s.brand}>gather<span>.</span></a>
      <nav aria-label="Products">
        <a href="#products">All products</a>
        <button onClick={()=>setOpen("book")}>Photo books</button>
        <button onClick={()=>setOpen("hat")}>Caps & hats</button>
      </nav>
      {!hosted&&<a href="/account">Account</a>}
      <button className={s.dark} data-event="start" onClick={()=>setOpen("resume")}>Open studio</button>
    </header>
    <section className={s.hero} id="top">
      <div>
        <h1>Your photos.<br/><em>Made to keep.</em></h1>
        <p>Make a photo book, put a favourite face on a cap or turn family snapshots into a calendar.</p>
        <button className={s.dark} data-event="start" onClick={()=>setOpen("book")}>Create a photo book <ArrowRight/></button>
        <button className={s.link} data-event="start" onClick={()=>setOpen("hat")}>Design a cap <ArrowRight/></button>
      </div>
      <img src="/trips/family.webp" alt="Three generations enjoying a family photo book" fetchPriority="high"/>
    </section>
    <section id="products">
      <h2>What will you make?</h2>
      <div className={s.grid}>
        {(Object.keys(items) as Product[]).map(id=>{
          const types=catalog.filter(t=>t.product===id);
          return <button key={id} data-event="start" aria-label={items[id]} onClick={()=>setOpen(id)}>
            <img src={id==="hat"?"/hats/collection.webp":"/products/"+id+".webp"} loading="lazy" alt=""/>
            <strong>{items[id]} <ArrowRight/></strong>
            <span>{types.length} styles · from {money(Math.min(...types.map(t=>t.basePrice)))}</span>
          </button>;
        })}
      </div>
    </section>
    <section className={s.help}>
      <div><h2>From camera roll to keepsake</h2>
        <p>Choose a product, add your photos and adjust the design. Preview and download it for free.</p>
        <button className={s.dark} data-event="start" onClick={()=>setOpen("resume")}>Create a keepsake <ArrowRight/></button>
      </div>
      <div><h2>Prints are coming</h2>
        <p>Join for early access to printing and gifts. Prices are examples in USD and checkout is a demo.</p>
        <div className={s.join}><Waitlist/>{!open&&<PublicTotals/>}</div>
      </div>
    </section>
    <footer>Projects and photos are saved in this browser. Anyone using this browser profile can reopen them.
      <details><summary>Privacy & image credits</summary>
        Gather counts visits and button clicks. IPAPI estimates location unless Do Not Track or Global Privacy Control is enabled. Gather stores aggregate locations. The waitlist stores your contact details, interest and approximate country.
        Product and family scenes are generated mockups. Nairobi skyline by <a href="https://commons.wikimedia.org/wiki/File:Nairobi_skyline_from_Gem_Hotel.jpg">Daniel Case</a>, cropped under <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>.
      </details>
    </footer>
  </main>
    {open&&<Studio hosted={hosted} product={open==="resume"?undefined:open} close={close}/>}
  </>;
}
