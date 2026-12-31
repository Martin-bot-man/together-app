"use client";
import OrderPolicy from "./order-policy";
/* eslint-disable @next/next/no-img-element, @next/next/no-html-link-for-pages -- Static assets and navigation are shared with the standalone preview. */
import {useEffect,useState} from "react";
import {ArrowRight,Menu,X} from "lucide-react";
import {Guest} from "./contributions";
import {Brand} from "../brand";
import {Business} from "./business";
import {Stock,useInventory} from "./maker/stock";
import Install from "../install";
import Studio from "./maker";
import {catalog,lookup,productIds,type Product,type TypeId} from "./maker/catalog";
import {PriceFormat,shillings} from "./maker/currency";
import {Idea,occasions} from "./inspiration";
import {localPhoto} from "./art";
import {photo} from "../match/data";
import {money,library,load} from "./maker/model";
import PublicTotals from "../insights/public-totals";
import Waitlist from "../insights/waitlist";
import s from "./shop.module.css";

const items:Record<Product,string>={
  book:"Photo books",hat:"Caps & hats",shirt:"Shirts",calendar:"Calendars",mug:"Mugs",
  tote:"Bags",bedding:"Bedding & blankets",decor:"Wall art",mat:"Mats"
};
export default function Shop({hosted=false}:{hosted?:boolean}){
  const [menu,setMenu]=useState(false);
  const [kes,setKes]=useState(false);
  const price=kes?shillings:money;
  const [invite,setInvite]=useState("");
  const inventory=useInventory();
  const [bookLength,setBookLength]=useState<number>();
  const [variant,setVariant]=useState<TypeId>();
  const [open,setOpen]=useState<Product|"resume">();
  const [picture,setPicture]=useState<{image:HTMLImageElement;file?:File;id?:string}>();
  const [occasion,setOccasion]=useState<keyof typeof occasions>();
  const [language,setLanguage]=useState(0);
  const [busy,setBusy]=useState(false),[error,setError]=useState("");
  const [seed,setSeed]=useState<{id:string;title:string}>();
  const title=occasion?occasions[occasion][language]:"";
  async function show(file?:File){
    setBusy(true);setError("");
    try{
      const image=file?(await localPhoto(file)).image:new Image();
      if(!file){image.src=photo(hosted,0);await image.decode()}
      setPicture({image,file,id:file?undefined:"0"});
      document.getElementById("products")?.scrollIntoView({behavior:"smooth"});
    }catch{setError("Choose a JPEG, PNG or WebP photo under 12 MB.")}
    finally{setBusy(false)}
  }
  async function start(product:Product){
    if(!picture)return setOpen(product);
    setBusy(true);setError("");
    try{
      const project=load();
      if(project.editing){setError("Finish editing your cart item in Open studio first.");return}
      let id=picture.id;
      if(!id||id!=="0"&&!project.uploads.includes(id)){
        if(project.uploads.length>=101){setError("Your studio has reached its 101 photo limit.");return}
        const db=await library();
        try{id=await db.add(picture.file!)}finally{db.close()}
        setPicture({...picture,id});
      }
      setSeed({id,title});setOpen(product);
    }catch{setError("Could not save this photo. Check browser storage.")}
    finally{setBusy(false)}
  }
  useEffect(()=>{
    try{if(localStorage.getItem("gather-kes")==="1")queueMicrotask(()=>setKes(true))}catch{}
    if(location.hash.startsWith("#give="))queueMicrotask(()=>setInvite(location.hash.slice(6)));
    const id=new URLSearchParams(location.search).get("product") as Product;
    if(productIds.includes(id))queueMicrotask(()=>setOpen(id));
    else if(location.search==="?memories")queueMicrotask(()=>setOpen("resume"));
  },[]);
  function close(){
    setBookLength(undefined);setVariant(undefined);setSeed(undefined);setOpen(undefined);
    history.replaceState(history.state,"",location.pathname+location.hash);
  }
  if(invite)return <main className={s.shop}><Guest invite={invite} close={()=>{history.replaceState(history.state,"","/");setInvite("")}}/></main>;
  return <Stock.Provider value={inventory}><PriceFormat.Provider value={price}>
  <main className={s.shop} inert={!!open} aria-hidden={!!open}>
    <header>
      <a href="/" aria-label="Gather home" className={s.brand}><Brand/></a>
      <button className={s.menu} aria-label={menu?"Close menu":"Open menu"} aria-controls="shop-nav" aria-expanded={menu} onClick={()=>setMenu(!menu)}>{menu?<X/>:<Menu/>}</button>
      <nav id="shop-nav" data-open={menu} aria-label="Products" onClick={()=>setMenu(false)}>
        <a href="/welcome" className={s.meet}>Meet Gather</a>
        <a href="#products">All products</a>
        <a href="#business">For business</a>

        <button onClick={()=>setOpen("hat")}>Caps & hats</button>
        {!hosted&&<a href="/account">Account</a>}
      </nav>
      <button className={s.dark} data-event="start" onClick={()=>{setMenu(false);setOpen("resume")}}>Open studio</button>
    </header>
    <section id="waitlist" aria-label="Print waitlist" className={s.early}>
      <span>Get early access to photo printing</span>
      <div className={s.join}><Waitlist/>{!open&&<PublicTotals/>}</div>
    </section>
    <section className={s.hero} id="top">
      <div>
        <h1>Your photos.<br/><em>Made to keep.</em></h1>
        <p>Preview your photo on nine gifts, from books to shirts. Try it free.</p>
        <button className={s.dark} data-event="start" disabled={busy} onClick={()=>document.getElementById("first-photo")?.click()}>Start with my photo <ArrowRight/></button>
        <input hidden id="first-photo" type="file" accept="image/jpeg,image/png,image/webp" aria-label="Start photo" onChange={e=>{const file=e.target.files?.[0];if(file)void show(file);e.target.value=""}}/>
        <button className={s.link} disabled={busy} onClick={()=>show()}>Try a sample</button>

      </div>
      <img src="/trips/family.webp" alt="Three generations enjoying a family photo book" fetchPriority="high"/>
    </section>
    <section id="products">
      <h2>{picture?"One photo, nine possibilities":"What will you make?"}</h2>
      {error&&<p role="alert">{error}</p>}
      {busy&&<p role="status">Preparing your photo…</p>}
      <div className={s.filters}>
        <select aria-label="Shop by occasion" value={occasion||""} onChange={e=>{
          const key=e.target.value as keyof typeof occasions;
          setOccasion(key||undefined);if(key&&!picture)void show();
        }}><option value="">Choose an occasion</option>{Object.keys(occasions).map(key=><option key={key}>{key}</option>)}</select>
        <select aria-label="Currency" value={kes?"KES":"USD"} onChange={e=>{
          const value=e.target.value==="KES";
          setKes(value);try{localStorage.setItem("gather-kes",value?"1":"0")}catch{}
        }}><option>USD</option><option value="KES">KSh · estimate</option></select>
        {occasion&&<select aria-label="Caption language" value={language} onChange={e=>setLanguage(+e.target.value)}><option value="0">English</option><option value="1">Kiswahili</option></select>}
        {picture&&<>
          <button disabled={busy} onClick={()=>document.getElementById("first-photo")?.click()}>Change photo</button>
          <button onClick={()=>{setPicture(undefined);setOccasion(undefined)}}>Clear preview</button>
        </>}
      </div>
      {kes&&<p>Demo rate · KSh 130 per US dollar</p>}
      {picture&&<p>Choose a gift to replace its first design. Undo in the studio restores it.</p>}
      <div className={s.grid}>
        {(Object.keys(items) as Product[]).map(id=>{
          const types=catalog.filter(t=>t.product===id);
          const available=types.filter(t=>!inventory.sold.includes(t.typeId));
          return <button key={id} data-event="start" aria-label={items[id]} disabled={busy} onClick={()=>start(id)}>
            {picture?<Idea product={id} image={picture.image} title={title}/>:id==="shirt"?<div className={s.idea} data-kind="shirt"><img src="/trips/family.webp" alt=""/></div>:id==="mat"?<div className={s.mat}><img src="/trips/family.webp" alt="" loading="lazy"/></div>:<img src={id==="hat"?"/hats/collection.webp":"/products/"+id+".webp"} loading="lazy" alt=""/>}
            <strong>{items[id]} <ArrowRight/></strong>
            {id==="book"&&<span>25, 50 or 100 pages + cover</span>}
            <span>{available.length?available.length+(id==="mat"?" materials":" styles")+" · from "+price(Math.min(...available.map(t=>t.basePrice))):"Out of stock"}</span>
          </button>;
        })}
      </div>
    </section>
    <Business design={(id,pages)=>{setBookLength(pages);setVariant(id);setOpen(lookup(id).product)}}/>
    <section className={s.help}>
      <div><h2>From camera roll to keepsake</h2>
        <p>Choose a product, add your photos and adjust the design. Preview and download it for free.</p>
        <button className={s.dark} data-event="start" onClick={()=>setOpen("resume")}>Create a keepsake <ArrowRight/></button>
      </div>
      <div><h2>Prints are coming</h2>
        <p>Join for early access to printing and gifts. Prices are illustrative and checkout is a demo.</p>
        <a className={s.link} href="#waitlist">Join the print waitlist ↑</a>
      </div>
    </section>
    <footer><Install/><a href="/welcome" aria-label="Meet Gather"><Brand/></a><br/>Projects and photos are saved in this browser. Anyone using this browser profile can reopen them.
      <OrderPolicy/>
      <details><summary>Privacy & image credits</summary>
        Gather counts visits and button clicks. IPAPI estimates location unless Do Not Track or Global Privacy Control is enabled. Gather stores aggregate locations. The waitlist stores your contact details, interest and approximate country.
        Product and family scenes are generated mockups. Nairobi skyline by <a href="https://commons.wikimedia.org/wiki/File:Nairobi_skyline_from_Gem_Hotel.jpg">Daniel Case</a>, cropped under <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>.
      </details>
    </footer>
  </main>
    {open&&<Studio bookLength={bookLength} variant={variant} seed={seed} hosted={hosted} product={open==="resume"?undefined:open} close={close}/>}
  </PriceFormat.Provider></Stock.Provider>;
}
