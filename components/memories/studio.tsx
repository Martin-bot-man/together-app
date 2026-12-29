/* eslint-disable @next/next/no-img-element -- Thumbnails are locally decoded user images. */
import {useEffect,useRef,useState} from "react";
import {ArrowLeft,ArrowRight,Download,ImagePlus,ShoppingBag,X} from "lucide-react";
import {artwork,book,months,frame,jpeg,localPhoto,mugPreview,products,type Frame,type Product} from "./art";
import {draft} from "./draft";
import Reader from "./reader";
import s from "./studio.module.css";

type Draft={product:Product;title:string;data:Blob;thumbnail:string};
function download(data:Blob,product:Product){
  const a=document.createElement("a");
  a.href=URL.createObjectURL(data);
  a.download="Gather-"+product+(product==="Photobook"||product==="Calendar"?".pdf":".jpg");
  a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),30000);
}
export default function Studio({sample,close}:{sample:string;close:()=>void}){
  const dialog=useRef<HTMLDialogElement>(null);
  const canvas=useRef<HTMLCanvasElement>(null);
  const input=useRef<HTMLInputElement>(null);
  const [product,setProduct]=useState<Product>("Photobook");
  const [items,setItems]=useState<Frame[]>([]);
  const [example,setExample]=useState<Frame>();
  const [selected,setIndex]=useState(0);
  const [month,setMonth]=useState(0);
  const [year,setYear]=useState(()=>new Date().getFullYear()+1);
  const [assigned,setAssigned]=useState<Record<number,HTMLImageElement>>({});
  const calendar=product==="Calendar";
  const pages=months.map((_,m)=>items.find(item=>item.image===assigned[m])||items[m%items.length]);
  const index=calendar&&items.length?items.indexOf(pages[month]):selected;
  function remove(){
    setAssigned(Object.fromEntries(Object.entries(assigned).filter(([,image])=>image!==items[index].image)));
    setItems(items.filter((_,i)=>i!==index));setIndex(Math.max(0,index-1));
  }
  const [title,setTitle]=useState("Our getaway");
  const [color,setColor]=useState("#104f48");
  const [turn,setTurn]=useState(-12);
  const [busy,setBusy]=useState(false);
  const [reading,setReading]=useState(false);
  const [note,setNote]=useState("");
  const [cart,setCart]=useState<Draft[]>([]);
  const [view,setView]=useState<"edit"|"bag"|"done">("edit");
  const current=items[index]||example;
  const isBook=product==="Photobook";
  const caption=isBook&&index>0;
  const label=caption?current?.caption||"":title;
  useEffect(()=>{
    const el=dialog.current!;
    el.showModal();
    const img=new Image();img.onload=()=>setExample(frame(img));img.src=sample;
    const old=document.body.style.overflow;document.body.style.overflow="hidden";
    return ()=>{img.onload=null;el.close();document.body.style.overflow=old};
  },[sample]);
  useEffect(()=>{
    if(!canvas.current||!current)return;
    if(product==="Mug"){
      const flat=document.createElement("canvas");
      artwork(flat,current,product,label,color);
      mugPreview(canvas.current,flat,turn);
    }else artwork(canvas.current,current,product,label,color,year,month);
  },[product,current,label,color,view,turn,year,month]);
  async function manage(action:"save"|"read"|"delete"){
    if(action==="save"&&!confirm("Save photos and settings in this browser, replacing any previous draft? Anyone using this browser profile can open it."))return;
    if(action==="delete"&&!confirm("Delete the saved draft from this browser?"))return;
    if(action==="read"&&items.length&&!confirm("Replace the current design with your saved draft?"))return;
    setBusy(true);
    try {
      if(action==="save"){
        await draft(action,{product,title,year,month,color,turn,selected,
          items:items.map(f=>({...f,image:f.image.src})),
          assigned:months.map((_,i)=>items.findIndex(f=>f.image===assigned[i]))});
        setNote("Draft saved in this browser.");
      }else if(action==="delete"){
        await draft(action);
        setNote("Saved draft cleared.");
      }else{
        const saved=await draft(action);
        if(!saved){setNote("No draft saved in this browser.");return}
        const photos=await Promise.all(saved.items.map(async f=>{
          if(!f.image.startsWith("data:image/jpeg;base64,"))throw Error();
          const image=new Image();
          image.src=f.image;
          await image.decode();
          return {...f,image};
        }));
        setItems(photos);
        setAssigned(Object.fromEntries(saved.assigned.flatMap((i,m)=>photos[i]?[[m,photos[i].image]]:[])));
        setProduct(saved.product);setTitle(saved.title);setYear(saved.year);setMonth(saved.month);
        setColor(saved.color);setTurn(saved.turn);setIndex(saved.selected);
        setNote("Draft restored.");
      }
    }catch{setNote("Could not access the draft. Check browser storage and available space.")}
    finally{setBusy(false)}
  }
  function leave(){
    if(busy)return;
    if((items.length||cart.length)&&!confirm("Close and discard unsaved changes and the demo bag? Saved drafts will stay in this browser."))return;
    close();
  }
  async function add(files:File[]){
    if(!files.length)return;
    setBusy(true);
    const next:Frame[]=[];
    for(const file of files.slice(0,12-items.length)){
      try{next.push(await localPhoto(file))}catch{/* Report all skipped files together below. */}
    }
    setItems([...items,...next]);
    if(next.length)setIndex(items.length);
    setNote(next.length===files.length?"":"Some files were skipped. Use up to 12 JPEG, PNG or WebP photos, each under 12 MB and 50 megapixels.");
    setBusy(false);
  }
  function update(change:Partial<Frame>){
    setItems(items.map((it,i)=>i===index?{...it,...change}:it));
  }
  function shift(by:number){
    const next=items.slice();
    [next[index],next[index+by]]=[next[index+by],next[index]];
    setItems(next);setIndex(index+by);
  }
  async function exportDesign(bag:boolean){
    if(!canvas.current||!items.length||busy)return;
    setBusy(true);setNote("");
    try{
      const thumbnail=canvas.current.toDataURL("image/jpeg",.55);
      const flat=document.createElement("canvas");
      if(!isBook&&!calendar)artwork(flat,items[index],product,title,color);
      const data=calendar?await book(pages,title,color,year):isBook?await book(items,title,color):await jpeg(flat);
      if(bag){setCart([...cart,{product,title:calendar?title+" · "+year:title,thumbnail,data}]);setView("bag")}
      else download(data,product);
    }catch{setNote("Couldn’t export this design. Try fewer photos.")}
    finally{setBusy(false)}
  }
  return <dialog ref={dialog} className={s.studio} aria-label="Gather Memories" onCancel={e=>{e.preventDefault();leave()}}>
    <div className={s.top}>
      <strong>gather. <i>Memories</i></strong>
      <button disabled={busy} onClick={()=>setView(view==="edit"?"bag":"edit")}>{view==="edit"?<><ShoppingBag/> Bag ({cart.length})</>:"Edit"}</button>
      <button aria-label="Close studio" disabled={busy} onClick={leave}><X/></button>
    </div>
    {reading&&<Reader frames={calendar?pages:items} title={title} color={color} year={calendar?year:undefined} close={()=>setReading(false)}/>}
    {view==="edit"?<fieldset disabled={busy} className={s.grid}>
      <div className={s.visual}>
        <div className={s.stage}>
          <div className={s.object} data-product={product} style={{transform:"rotateX("+(product==="Mat"?38:0)+"deg) rotateY("+(product==="Mug"||calendar?0:turn)+"deg)"}}>
            <canvas key={product+"-"+index+"-"+month} aria-label={(calendar?months[month]+" "+year+" ":"")+product+" preview" + (items.length?"":" with sample photo")} ref={canvas}/>
          </div>
        </div>
        {(isBook||calendar)&&<button className={s.openReader} disabled={!items.length} onClick={()=>setReading(true)}>{calendar?"Open calendar":"Open photobook"}</button>}
        {calendar?<div className={s.dates}>
          <select aria-label="Preview month" value={month} onChange={e=>setMonth(+e.target.value)}>
            {months.map((name,m)=><option value={m} key={name}>{name}</option>)}
          </select>
          <select aria-label="Calendar year" value={year} onChange={e=>setYear(+e.target.value)}>
            {Array.from({length:21},(_,i)=>new Date().getFullYear()-5+i).map(y=><option key={y}>{y}</option>)}
          </select>
        </div>:<label className={s.turn}>Rotate preview<input type="range" min="-55" max="55" value={turn} onChange={e=>setTurn(+e.target.value)}/></label>}
        {items.length>0?<div className={s.strip}>{items.map((f,i)=>
          <button key={i} aria-label={"Select photo "+(i+1)} aria-pressed={i===index} onClick={()=>calendar?setAssigned({...assigned,[month]:f.image}):setIndex(i)}><img src={f.image.src} alt=""/></button>)}</div>:<p>Sample design · Add a trip photo to begin.</p>}
      </div>
      <div className={s.controls}>
        <h2>Make it yours.</h2>
        <div className={s.products}>{products.map(p=><button key={p} aria-pressed={p===product} onClick={()=>{setProduct(p);setNote("")}}>{p}</button>)}</div>
        <p>{calendar?"Pick a month, then tap its photo below the preview. Unassigned months cycle through your photos. Export all 12 months as a PDF.":isBook?"The first photo is the cover. Each following photo gets its own page.":"A photo print using the selected picture. Download the flat design as a JPEG."}</p>
        <input ref={input} type="file" hidden multiple accept="image/jpeg,image/png,image/webp" aria-label="Trip photos" onChange={e=>{void add(Array.from(e.target.files||[]));e.target.value=""}}/>
        <button className={s.add} disabled={items.length>=12} onClick={()=>input.current?.click()}><ImagePlus/> Add photos</button>
        <p>Up to 12 photos, 12 MB each. Unsaved edits disappear on reload. One draft can be saved on this browser, visible to anyone using this profile.</p>
        <div className={s.row}>
          <button disabled={!items.length} onClick={()=>manage("save")}>Save draft</button>
          <button onClick={()=>manage("read")}>Restore draft</button>
          <button onClick={()=>manage("delete")}>Delete draft</button>
        </div>
        {items.length>0&&<div className={s.row}>
          <button disabled={!index} onClick={()=>shift(-1)}><ArrowLeft/> Earlier</button>
          <button disabled={index===items.length-1} onClick={()=>shift(1)}>Later <ArrowRight/></button>
          <button onClick={remove}>Remove</button>
        </div>}
        <label>{caption?"Page caption":"Trip title"}<input type="text" maxLength={52} value={label} onChange={e=>caption?update({caption:e.target.value}):setTitle(e.target.value)}/></label>
        <label>Frame colour<select value={color} onChange={e=>setColor(e.target.value)}><option value="#104f48">Deep teal</option><option value="#943f32">Terracotta</option><option value="#2f3347">Midnight</option></select></label>
        {!!items.length&&current&&<details><summary>Adjust crop</summary>
          {(["zoom","x","y"] as const).map(k=><label key={k}>{k==="zoom"?"Zoom":k==="x"?"Horizontal":"Vertical"}<input type="range" min={k==="zoom"?1:0} max={k==="zoom"?3:100} step={k==="zoom" ? 0.05 : 1} value={current[k]} onChange={e=>update({[k]:+e.target.value})}/></label>)}
        </details>}
        <div className={s.row}>
          <button disabled={!items.length} onClick={()=>exportDesign(false)}><Download/> {isBook||calendar?"PDF":"JPEG"}</button>
          <button className={s.primary} disabled={!items.length||cart.length>=8} onClick={()=>exportDesign(true)}>Add to demo bag</button>
        </div>
        <p role="status">{busy?"Preparing your design…":note||"Preview only. No payments, printing or shipping."}</p>
      </div>
    </fieldset>:<div className={s.controls}>
      <h2>{view==="done"?"Simulation complete":"Your demo bag"}</h2>
      <p>{view==="done"?"No order was submitted. Nothing will be charged or shipped.":"Review your designs. This checkout is a simulation."}</p>
      {!cart.length&&<p>Your bag is empty.</p>}
      {cart.map((item,i)=><div className={s.line} key={i}><img alt="" src={item.thumbnail}/><span>{item.product} · {item.title}</span>
        <button onClick={()=>download(item.data,item.product)}>Download</button>
        <button onClick={()=>setCart(cart.filter((_,j)=>i!==j))}>Remove</button></div>)}
      <div className={s.row}><button onClick={()=>setView("edit")}>Keep creating</button>
      {view==="bag"&&<button className={s.primary} disabled={!cart.length} onClick={()=>setView("done")}>Simulate checkout</button>}</div>
    </div>}
  </dialog>;
}
