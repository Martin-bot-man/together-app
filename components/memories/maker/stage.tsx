import {fabric as shirtFabric} from "./shirt";
import {maxPages} from "./catalog";
import {dimensions,type Material} from "./catalog";
import {Brand} from "../../brand";
import {fabric,hatPreview,HatView} from "./hat";
import {useLayoutEffect,useEffect,useRef,useState,type CSSProperties} from "react";
import {ChevronLeft,ChevronRight,Download,ImagePlus,Minus,Pencil,Plus,RotateCw,X} from "lucide-react";
import {jpeg,months,pagePDF} from "../art";
import {usePageTurn} from "../story";
import {layout,render} from "./artwork";
import {fonts,type Page} from "./model";
import {useMaker} from "./project";
import {useBookFlip} from "./flip";
import {useVisible} from "./media";
import {CropBar} from "./panels";

function boxStyle(box:{x:number;y:number;width:number;height:number},h:number){
  return {left:box.x/10+"%",top:box.y/h*100+"%",width:box.width/10+"%",height:box.height/h*100+"%"};
}

function Sheet({index,preview}:{index:number;preview:boolean}){
  const m=useMaker();
  const p=m.design.pages[index],product=m.product;
  const ref=useRef<HTMLCanvasElement>(null);
  const {boxes,text}=layout(p,m.spec.typeId),h=m.spec.height;
  const drag=useRef<{start:number;size:number;width:number}|null>(null);
  const selected=index===m.active;
  const writing=m.inline&&selected&&!preview;
  useLayoutEffect(()=>{
    const canvas=ref.current;
    if(!canvas)return;
    render(canvas,p,m.spec.typeId,m.images,m.design.year,index);
    if(product==="hat")fabric(canvas,p);
    if(product!=="mug")return;
    // Join both print faces into a continuous wrap before projecting it around the cup.
    const wrap=document.createElement("canvas");
    wrap.width=2000;wrap.height=h;
    const other=document.createElement("canvas");
    render(other,m.design.pages[1-index],m.spec.typeId,m.images,m.design.year,1-index);
    const flat=wrap.getContext("2d")!;
    flat.drawImage(canvas,0,0);flat.drawImage(other,1000,0);
    const ctx=canvas.getContext("2d")!;
    for(let x=0;x<1000;x++){
      const theta=Math.asin((x+.5)/500-1);
      const column=(Math.floor(500+theta*1000/Math.PI+m.angle*1000/180)+2000)%2000;
      ctx.drawImage(wrap,column,0,1,h,x,0,1,h);
    }
  },[p,h,m.spec.typeId,product,index,m.design,m.images,m.angle]);
  const label=product==="calendar"?m.spec.typeId==="poster"?"Year":months[index%12]:product==="book"?index?"Page "+index:"Cover":m.spec.allowedZones[index];
  function editText(){
    m.select(index);m.setTool("Text");m.setInline(true);
  }

  return <HatView spec={m.spec} index={index} large page={p} change={preview?undefined:patch=>m.update(patch,index,"placement")}>
    <div className="mm-sheet relative" data-page-id={p.pageId} data-active={!preview&&selected} style={{aspectRatio:"1000/"+h}}>
    <canvas ref={ref} aria-label={label+" artwork"}/>
    {!preview&&boxes.map((box,n)=>{
      const empty=!p.slots[n].id;
      return <button key={p.slots[n].slotId} data-slot-id={p.slots[n].slotId} aria-label={label+" frame "+(n+1)} className="mm-frame absolute"
        data-selected={selected&&n===m.selected} data-empty={empty} style={boxStyle(box,h)}
        onClick={()=>{m.select(index,n);m.setTool("Photos")}}
        onDragOver={e=>{e.preventDefault();e.currentTarget.dataset.over="true"}}
        onDragLeave={e=>delete e.currentTarget.dataset.over}
        onDrop={e=>{
          e.preventDefault();delete e.currentTarget.dataset.over;
          m.place(e.dataTransfer.getData("application/x-gather-photo"),index,n);
        }}>{empty&&<><ImagePlus/>Add photo</>}
          {!empty&&selected&&n===m.selected&&product!=="hat"&&<span className="mm-resize" title="Drag to resize photo"
            onPointerDown={e=>{
              e.stopPropagation();e.currentTarget.setPointerCapture(e.pointerId);
              const size=p.slots[n].frameSize??100;
              drag.current={start:e.clientX,size,width:e.currentTarget.parentElement!.getBoundingClientRect().width};
            }}
            onPointerMove={e=>{
              const d=drag.current;
              if(!d)return;
              e.stopPropagation();
              m.crop({frameSize:Math.min(100,Math.max(20,Math.round(d.size*(1+2*(e.clientX-d.start)/d.width))))});
            }}
            onLostPointerCapture={()=>drag.current=null}>↘</span>}
        </button>;
    })}
    {!preview&&p.text&&!writing&&<button aria-label={"Edit "+label+" caption"} className="mm-caption absolute"
      style={boxStyle(text,h)} onClick={editText}><Pencil/></button>}
    {writing&&<textarea autoFocus aria-label="Edit caption on page" className="mm-write absolute"
      style={{...boxStyle(text.height?text:{x:20,y:product==="calendar"?80:h-230,width:960,height:210},h),
        fontFamily:fonts[p.font],textAlign:p.align,color:p.color,background:p.bg.split("/")[0]}}
      value={p.text} placeholder="Your story…" maxLength={320}
      onChange={e=>m.update({text:e.target.value},index,"caption")}
      onKeyDown={e=>{if(e.key==="Escape"){e.preventDefault();e.stopPropagation();m.setInline(false)}}}
      onBlur={()=>m.setInline(false)}/>}
    {product==="book"&&<div className="mm-binding"/>}
    </div>
  </HatView>;
}

export function PhotoBookSpread({preview=false}:{preview?:boolean}){
  const m=useMaker();
  const pair=m.position[m.group];
  const gestures=usePageTurn(m.turn,m.product==="calendar",true);
  const scale=preview?1:m.zoom/100;
  const root=useBookFlip(m.product==="book",m.group);
  return <div ref={root} onClickCapture={e=>{
    if((e.target as Element).closest(".mm-resize")||m.product!=="book"||preview||!e.detail||e.target instanceof HTMLTextAreaElement)return;
    const box=e.currentTarget.getBoundingClientRect();
    const edge=Math.min(32,box.width*.09);
    const step=e.clientX<box.left+edge?-1:e.clientX>box.right-edge?1:0;
    if(step&&m.position[m.group+step]){e.stopPropagation();m.turn(step)}
  }} className="mm-document" data-raised={!!m.design.upgraded} data-type={m.spec.typeId} data-product={m.product} data-double={pair.length===2}
    style={{...shirtFabric(m.design,m.active===1),"--scale":scale,"--fit":(pair.length===2?180000:90000)/m.spec.height+"cqh"} as CSSProperties}
    {...(preview||m.product==="hat"?{}:gestures)}>
    {pair.map(i=><Sheet key={m.design.pages[i].pageId} index={i} preview={preview}/>)}
  </div>;
}

function Navigation(){
  const m=useMaker(),book=m.product==="book",calendar=m.product==="calendar";
  const pair=m.position[m.group];
  const label=book?m.group?"Pages "+pair.join(" – "):"Front cover":calendar?m.spec.typeId==="poster"?"Year "+m.design.year:months[m.active%12]+" "+(m.design.year+Math.floor(m.active/12)):m.spec.allowedZones[m.active];
  return <div className="mm-nav flex items-center justify-center">
    {m.position.length>1&&<button aria-label="Previous page" disabled={!m.group} onClick={()=>m.turn(-1)}><ChevronLeft/></button>}
    {book&&m.price.units>=25?<select aria-label="Go to page" value={m.active} onChange={e=>m.select(Number(e.target.value))}>
      {m.design.pages.map((p,i)=><option key={p.pageId} value={i}>{i?"Page "+i+" of "+m.price.units:"Cover + "+m.price.units+" pages"}</option>)}
    </select>:<strong aria-live="polite">{label}</strong>}
    {m.position.length>1&&<button aria-label="Next page" disabled={m.group===m.position.length-1} onClick={()=>m.turn(1)}><ChevronRight/></button>}
    {!book&&!calendar&&m.position.length===2&&<button onClick={()=>m.select(1-m.active)}><RotateCw/>Rotate</button>}
  </div>;
}

function Navigator(){
  const m=useMaker();
  const strip=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    const rail=strip.current;
    const active=rail?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if(rail && active && rail.scrollWidth>rail.clientWidth){
      rail.scrollLeft+=active.getBoundingClientRect().left-rail.getBoundingClientRect().left-(rail.clientWidth-active.clientWidth)/2;
    }
  },[m.group,m.product]);
  return <div ref={strip} className="mm-film flex items-center">
    {m.position.map((pair,i)=><button key={i} aria-label={"View "+(i+1)} aria-pressed={m.group===i} onClick={()=>m.select(pair[0])}>
      {pair.map(n=><Mini key={n} page={m.design.pages[n]} index={n}/>)}
      <small>{m.product==="book"?i?pair.join("–"):"Cover":m.product==="calendar"?m.spec.typeId==="poster"?"Year":months[i%12].slice(0,3):m.spec.allowedZones[i]}</small>
    </button>)}
    {m.product==="book"&&<button disabled={m.price.units>=maxPages} aria-label="Add spread" onClick={m.addPages}><Plus/><small>Add</small></button>}
  </div>;
}

function Mini({page,index}:{page:Page;index:number}){
  const {images,spec,design,ensure}=useMaker();
  const {ref,visible}=useVisible<HTMLCanvasElement>();
  useEffect(()=>{if(visible)void ensure([page])},[visible,ensure,page]);
  useEffect(()=>{
    if(!visible)return;
    render(ref.current!,page,spec.typeId,images,design.year,index,.08);
  },[page,index,images,spec.typeId,design.year,visible,ref]);
  return <HatView spec={spec} index={index} page={page}><canvas ref={ref} width="80" height="96"/></HatView>;
}

export function CanvasStage(){
  const m=useMaker();
  return <section aria-label="Design workspace" className="mm-stage">
    <CropBar/>
    <div className="mm-viewport"><PhotoBookSpread/></div>
    <div className="mm-navigation flex flex-wrap justify-center items-center">
      <Navigation/>
      {m.product==="mat"&&<span>{m.spec.label} · {dimensions[m.spec.typeId as Material]}</span>}
      {m.product==="calendar"&&<select aria-label="Calendar year" value={m.design.year} onChange={e=>m.pages(m.design.pages,"",+e.target.value)}>
        {Array.from({length:21},(_,i)=>new Date().getFullYear()-5+i).map(year=><option key={year}>{year}</option>)}</select>}
      {m.product==="mug"&&<label className="flex items-center">Wrap<input aria-label="Rotate mug" type="range" min={-180} max={180} value={m.angle} onChange={e=>m.setAngle(+e.target.value)}/></label>}
      <label className="mm-zoom flex items-center"><Minus/><input aria-label="Canvas zoom" type="range" min={55} max={180} value={m.zoom} onChange={e=>m.setZoom(+e.target.value)}/><Plus/>{m.zoom}%</label>
    </div>
    <Navigator/>
  </section>;
}

export function Overlay({children,cart=false,title}:{children:React.ReactNode;cart?:boolean;title:string}){
  const m=useMaker();
  const ref=useRef<HTMLDialogElement>(null);
  useEffect(()=>{
    const el=ref.current!;
    el.showModal();
    return ()=>el.close();
  },[]);
  return <dialog ref={ref} className={cart?"mm-cart":"mm-preview"} aria-label={title}
    onCancel={e=>{e.preventDefault();m.setModal(null)}}
    onKeyDown={e=>{
      if(cart||e.target instanceof HTMLInputElement||e.target instanceof HTMLSelectElement)return;
      if(e.key==="ArrowLeft")m.turn(-1);
      if(e.key==="ArrowRight")m.turn(1);
    }}>
    <div className="mm-modalhead flex items-center justify-between">
      <span className="mm-modal-logo"><Brand/></span><strong>{title}</strong>
      <button onClick={()=>m.setModal(null)} aria-label="Close panel"><X/></button>
    </div>
    {children}
  </dialog>;
}

export function PreviewModal(){
  const m=useMaker();
  const gestures=usePageTurn(m.turn,m.product==="calendar");
  const [working,setWorking]=useState(false);
  const [error,setError]=useState(false);
  const pdf=m.product==="calendar"||m.product==="book";
  async function download(mockup=false){
    setWorking(true);setError(false);
    try{
      const required=pdf?m.design.pages:[m.design.pages[m.active]];
      const loaded=await m.ensure(required);
      if(required.some(p=>p.slots.some(s=>s.id&&!loaded[s.id])))throw Error("Missing photo");
      const paint=(c:HTMLCanvasElement,i:number)=>render(c,m.design.pages[i],m.spec.typeId,loaded,m.design.year,i);
      const canvas=document.createElement("canvas");
      if(!pdf)paint(canvas,m.active);

      const output=mockup?await hatPreview(m.spec,m.active,m.current,canvas,!!m.design.upgraded):canvas;
      const transparent=!mockup&&m.product==="hat"&&m.current.finish==="print";
      const blob=pdf?await pagePDF(m.design.pages.length,paint):transparent?
        await new Promise<Blob>((resolve,reject)=>output.toBlob(b=>b?resolve(b):reject(Error()),"image/png")):await jpeg(output);
      const a=document.createElement("a");
      a.download=(m.project.title||"Gather")+(mockup?"-mockup":"")+(pdf?".pdf":"-"+m.spec.allowedZones[m.active].toLowerCase()+(transparent?".png":".jpg"));
      a.href=URL.createObjectURL(blob);a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
    }catch{setError(true)}finally{setWorking(false)}
  }
  return <Overlay title={m.spec.label+" preview"}>
    <div className="mm-viewport" {...gestures}><PhotoBookSpread preview/></div>
    <Navigation/>
    <div className="mm-bottom flex items-center justify-center">
      {error&&<span role="alert">Could not export.</span>}
      {m.product==="mug"&&<label className="flex items-center">Wrap<input aria-label="Rotate preview" type="range" min={-180} max={180} value={m.angle} onChange={e=>m.setAngle(+e.target.value)}/></label>}
      {m.product==="hat"&&<button className="mm-outline" disabled={working} onClick={()=>download(true)}><Download/>Download mockup</button>}
      <button className="mm-outline" disabled={working} onClick={()=>download()}><Download/>{working?"Preparing…":pdf?"Download PDF":"Download side"}</button>
      <button className="mm-action" data-event="add" onClick={m.addCart}>{m.editing?"Update cart":"Add to cart"}</button>
    </div>
  </Overlay>;
}
