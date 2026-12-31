import {maxPages} from "./catalog";
import {Brand} from "../../brand";
import {PhotoEditor} from "./photo-editor";
import {Creative} from "./creative";
import PublicTotals from "../../insights/public-totals";
import {Gallery} from "./gallery";
import Waitlist from "../../insights/waitlist";
/* eslint-disable @next/next/no-img-element -- Locally decoded uploads and bundled artwork. */
import {useRef,useState} from "react";
import {AlignCenter,AlignLeft,AlignRight,Check,CloudCheck,Eye,Grid2X2,ImagePlus,Images,Layers,PaintBucket,Pencil,Redo2,ShoppingCart,LayoutTemplate,Sticker,Type,Undo2,UploadCloud,X} from "lucide-react";
import {fonts,slot,stamps,tools,type Page} from "./model";
import {useThumbnail} from "./media";
import {useMaker} from "./project";

export function TopBar({close}:{close:()=>void}){
  const m=useMaker();
  const count=m.project.cart.reduce((sum,c)=>sum+c.quantity,0);
  return <header className="mm-bar flex items-center">
    <button aria-label="Close studio" onClick={close}><X/></button>
    <strong className="mm-brand"><Brand/></strong>
    <label className="mm-title flex items-center min-w-0">
      <input aria-label="Project title" value={m.project.title} maxLength={60} placeholder="Untitled project"
        onChange={e=>m.edit({title:e.target.value},"title")}/><Pencil size={14}/>
    </label>
    <div className="flex items-center mm-history">
      <button aria-label="Undo" title="Undo" disabled={!m.canUndo} onClick={()=>m.history()}><Undo2/></button>
      <button aria-label="Redo" title="Redo" disabled={!m.canRedo} onClick={()=>m.history(true)}><Redo2/></button>
    </div>
    <span className="mm-save flex items-center"><CloudCheck size={17}/>{m.saved}</span>
    <button className="mm-outline" data-event="preview" aria-label="Preview" onClick={()=>{m.setInline(false);m.setModal("preview")}}><Eye/><span>Preview</span></button>
    {m.stock.sold.includes(m.spec.typeId)?<button className="mm-action" disabled>Out of stock</button>:<button className="mm-action" data-event="add" aria-label={m.editing?"Update cart":"Add to cart"} onClick={m.addCart}>{m.editing?"Update cart":"Add to cart"} <span>{m.money(m.price.price)}</span></button>}
    <button className="mm-bag relative" aria-label={"Cart, "+count+" items"} onClick={()=>m.setModal("cart")}><ShoppingCart/><b>{count}</b></button>
  </header>;
}

export function ToolRail(){
  const m=useMaker();
  return <nav className="mm-rail flex flex-col" aria-label="Design tools">
    {tools.map((tool,i)=>{
      const Icon=[Images,Grid2X2,PaintBucket,Type,Sticker,LayoutTemplate][i];
      return <button key={tool} aria-label={tool} aria-pressed={m.tool===tool}
        onClick={()=>{
          m.setTool(tool);m.setInline(false);
          if(innerWidth<=700)requestAnimationFrame(()=>document.querySelector(".mm-assets")?.scrollIntoView({block:"start"}));
        }}><Icon/><span>{i===4?"Decor":tool}</span></button>;
    })}
  </nav>;
}

function Thumbnail({id,label,used,selected}:{id:string;label:string;used:boolean;selected:boolean}){
  const m=useMaker();
  const {ref,src}=useThumbnail(id,m.hosted);
  return <button ref={ref} className="relative overflow-hidden" draggable aria-label={label}
    aria-pressed={selected} onDragStart={e=>{e.dataTransfer.setData("application/x-gather-photo",id);e.dataTransfer.effectAllowed="copy"}}
    onClick={()=>m.place(id)}>
    {src&&<img loading="lazy" decoding="async" src={src} draggable={false} alt=""/>}{used&&<Check/>}
  </button>;
}

function Photos(){
  const m=useMaker(), input=useRef<HTMLInputElement>(null);
  const current=m.current.slots[m.selected];
  const [unused,setUnused]=useState(false);
  const used=new Set(m.design.pages.flatMap(p=>p.slots.map(s=>s.id)));
  return <>
    <input ref={input} type="file" multiple hidden aria-label="Upload photos" accept="image/png,image/jpeg,image/webp"
      onChange={e=>{void m.upload(Array.from(e.target.files||[]));e.target.value=""}}/>
    <button className="mm-drop flex-col" aria-label="Add photos" onClick={()=>input.current?.click()}
      onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();void m.upload(Array.from(e.dataTransfer.files))}}>
      <UploadCloud/> {m.busy?"Adding…":"Add photos"}<small>or drop images here · up to 12 MB</small>
    </button>
    <button className="mm-smart w-full" onClick={m.fill}><LayoutTemplate/>Arrange my photos</button>
    <p>Drag a photo to a frame. Auto-arrange fills empty frames, then replaces starter photos.</p>
    <Creative/>
    <label className="mm-unused"><input type="checkbox" checked={unused} onChange={e=>setUnused(e.target.checked)}/> Hide photos already used in this design</label>
    <div className="mm-library">
      {[m.project.uploads,m.ids.slice(m.project.uploads.length)].map((ids,i)=>!!ids.length&&<div key={i}>
        <h3>{i?"Sample photos":"Your uploads"} · {ids.filter(id=>!unused||!used.has(id)).length}</h3>
        <div className="mm-thumbs grid">{ids.map((id,n)=>(!unused||!used.has(id))&&
          <Thumbnail key={id} id={id} label={(i?"Sample photo ":"Uploaded photo ")+(n+1)} used={used.has(id)} selected={current.id===id}/>
          )}</div>
      </div>)}
    </div>
    <p>Autosaved on this browser. Anyone using this profile can reopen your photos.</p>
  </>;
}

function Layouts(){
  const m=useMaker();
  return <>
    <p>Apply to the selected {m.product==="calendar"?"month":"page"}. Choose a frame to replace its photo.</p>
    {[1,2,4].map((count,i)=><button className="mm-template" key={count} aria-pressed={count===m.current.slots.length}
      onClick={()=>{
        m.update({slots:Array.from({length:count},(_,n)=>m.current.slots[n]||slot()),border:count===1?"None":m.current.border});
        m.select(m.active);
      }}>
      <span className="grid" data-count={count}>{Array.from({length:count},(_,n)=><i key={n}/>)}</span>
      {["Full bleed","Split pair","Grid collage"][i]}
    </button>)}
    <button className="mm-smart" onClick={m.fill}><LayoutTemplate/>Arrange my photos</button>
    {m.product==="book"&&<button className="mm-outline" disabled={m.price.units>=maxPages} onClick={m.addPages}><Layers/>Add spread</button>}
  </>;
}

function Backgrounds(){
  const m=useMaker();
  const colors=["#ffffff","#fffbf1","#fce4d6","#e4ede8","#e1e9fa","#173e38","#24324a","#f9dab3/#ffebe8","#bbd5ec/#fdf4dd","#d7ebdd/#ecdcfa"];
  return <>
    <h3>Paper & gradients</h3>
    <div className="mm-swatches grid">{colors.map(bg=><button key={bg} aria-label={"Background "+bg}
      style={{background:bg.includes("/")?"linear-gradient(135deg,"+bg.replace("/",",")+")":bg}}
      onClick={()=>m.update({bg,color:["#173e38","#24324a"].includes(bg)?"#ffffff":"#183b36",border:m.current.border==="None"?"Inset":m.current.border})}>
      {m.current.bg===bg&&<Check/>}</button>)}</div>
    <h3>Border style</h3>
    {(["None","Inset","Double"] as const).map(border=><button className="mm-outline" aria-pressed={m.current.border===border} key={border} onClick={()=>m.update({border})}>{border}</button>)}
    <button className="mm-smart" onClick={()=>m.pages(m.design.pages.map(p=>({...p,bg:m.current.bg,border:m.current.border,color:m.current.color})))}>Apply theme to all</button>
  </>;
}

function TextPanel(){
  const m=useMaker(),p=m.current;
  return <>
    <label>Caption<textarea aria-label="Caption" rows={4} maxLength={320} value={p.text} placeholder="Write a memory…"
      onChange={e=>m.update({text:e.target.value},m.active,"caption")}/></label>
    <button className="mm-outline" onClick={()=>{m.setInline(true);document.querySelector(".mm-body")?.scrollTo({top:0})}}><Pencil/>Edit on canvas</button>
    <label>Font<select value={p.font} onChange={e=>m.update({font:e.target.value as Page["font"]})}>
      {Object.keys(fonts).map(name=><option key={name}>{name}</option>)}</select></label>
    <label>Size · {p.size}<input aria-label="Font size" type="range" min={26} max={90} value={p.size} onChange={e=>m.update({size:+e.target.value},m.active,"size")}/></label>
    {m.product==="hat"&&<label>Text curve<input type="range" min={-40} max={40} value={p.curve??0} onChange={e=>m.update({curve:+e.target.value},m.active,"curve")}/></label>}
    <label>Text color<input type="color" value={p.color} onChange={e=>m.update({color:e.target.value},m.active,"color")}/></label>
    <div className="flex">{(["left","center","right"] as const).map((align,i)=>{
      const Icon=[AlignLeft,AlignCenter,AlignRight][i];
      return <button key={align} aria-label={"Align "+align} aria-pressed={p.align===align} onClick={()=>m.update({align})}><Icon/></button>;
    })}</div>
    {m.project.texts.length>0&&<label>Saved text<select value="" onChange={e=>m.update({text:e.target.value})}>
      <option value="" disabled>Reuse a caption</option>
      {m.project.texts.map(text=><option key={text}>{text}</option>)}
    </select></label>}
    <p>Long captions shrink to fit. Choose a different page to write another story.</p>
  </>;
}

export function AssetPanel({classic}:{classic:()=>void}){
  const m=useMaker();
  return <aside key={m.spec.typeId} className="mm-assets flex flex-col">
    <div className="mm-tools-title"><h2>{m.tool}</h2><div className="mm-join"><Waitlist/><PublicTotals/></div></div>
    {m.tool==="Designs"?<Gallery/>:m.tool==="Photos"?<Photos/>:m.tool==="Layouts"?<Layouts/>:m.tool==="Backgrounds"?<Backgrounds/>:m.tool==="Text"?<TextPanel/>:<>
      <p>Choose a stamp for the selected page.</p>
      <div className="mm-marks grid">{stamps.map(mark=><button key={mark} aria-pressed={m.current.mark===mark} onClick={()=>m.update({mark})}>{mark}</button>)}</div>
      <button className="mm-outline" onClick={()=>m.update({mark:""})}>Remove stamp</button>
    </>}
    <div className="mm-foot">
      <button onClick={classic}>Classic studio</button>
      <button onClick={m.clear}>Clear project</button>
    </div>
  </aside>;
}

export function CropBar(){
  const m=useMaker(),p=m.current.slots[m.selected];
  const [adjust,setAdjust]=useState(false);
  const hat=m.product==="hat",page=m.current;
  return <div className="mm-toolbar">
    {hat&&<div className="mm-fit">
      <span>Drag the design to move it. Pull ↘ to resize.</span>
      <label>Style<select aria-label="Style" value={page.finish||"patch"} onChange={e=>m.update({finish:e.target.value as Page["finish"]})}>
        <option value="patch">Stitched patch</option><option value="oval">Oval patch</option><option value="print">Direct print</option>
      </select></label>
      <label>Size<input aria-label="Design size" type="range" min={45} max={155} value={page.patchSize??100} onChange={e=>m.update({patchSize:+e.target.value},m.active,"placement")}/></label>
      <label>Tilt<input aria-label="Design tilt" type="range" min={-30} max={30} value={page.patchAngle??0} onChange={e=>m.update({patchAngle:+e.target.value},m.active,"placement")}/></label>
      <button onClick={()=>m.update({patchX:0,patchY:0,patchAngle:0,patchSize:100})}>Centre</button>
    </div>}
    <div className="mm-crop flex items-center justify-center flex-wrap">
    {p.id?<>
      <PhotoEditor key={p.slotId} slot={p}/>
      <label>Photo size {p.frameSize??100}%<input aria-label="Photo size" type="range" min={20} max={100} value={p.frameSize??100} onChange={e=>m.crop({frameSize:+e.target.value})}/></label>
      <button aria-pressed={!!p.contain} onClick={()=>m.crop({contain:!p.contain,zoom:1,x:50,y:50})}>{p.contain?"Fill frame":"Fit whole photo"}</button>
      {(["zoom","x","y"] as const).map((k,i)=><label key={k}>{["Scale","Pan X","Pan Y"][i]}
        <input type="range" min={i?0:1} max={i?100:4} step={i?1:.05} value={p[k]} onChange={e=>m.crop({[k]:+e.target.value})}/></label>)}
      <button aria-pressed={adjust} onClick={()=>setAdjust(!adjust)}>Adjust</button>
      <button onClick={()=>{m.setTool("Photos");m.notify("Choose another photo to swap it in.")}}><ImagePlus/>Swap</button>
      <button onClick={()=>m.crop(slot())}>Remove</button>
    </>:<button onClick={()=>m.setTool("Photos")}><ImagePlus/>Choose a photo for this frame</button>}
    </div>
    {adjust&&p.id&&<div className="mm-fit">
      {(["brightness","contrast","saturation"] as const).map((field,i)=><label key={field}>{["Brightness","Contrast","Saturation"][i]}
        <input type="range" min={i===2?0:40} max={175} value={p[field]??100} onChange={e=>m.crop({[field]:+e.target.value})}/></label>)}
      <button onClick={()=>m.crop({rotation:((p.rotation||0)+90)%360})}>Rotate 90°</button>
      <button aria-pressed={!!p.mirror} onClick={()=>m.crop({mirror:!p.mirror})}>Mirror</button>
      <button onClick={()=>m.crop({frameSize:100,contain:false,zoom:1,x:50,y:50,rotation:0,mirror:false,brightness:100,contrast:100,saturation:100})}>Reset photo</button>
    </div>}
  </div>;
}
