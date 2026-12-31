import {useEffect,useLayoutEffect,useRef,useState} from "react";
import {layout,photoGeometry,render} from "./artwork";
import type {Slot} from "./model";
import {useMaker} from "./project";

const center={x:50,y:50};
const whole={...center,zoom:1,contain:true};
const clamp=(n:number)=>Math.max(0,Math.min(100,n));

export function PhotoEditor({slot}:{slot:Slot}){
  const m=useMaker();
  const [open,setOpen]=useState(false);
  const img=m.images[slot.id];
  const box=layout(m.current,m.spec.typeId).boxes[m.selected];
  const soft=img&&photoGeometry(box,slot,img).fit>1.01;
  return <>
    <button className="mm-position" onClick={()=>setOpen(true)} disabled={!img}>
      Position photo{soft&&<span title="Enlarged beyond source resolution"> · Check quality</span>}
    </button>
    {open&&img&&<Editor initial={slot} img={img} close={()=>setOpen(false)}/>}
  </>;
}

function Editor({initial,img,close}:{initial:Slot;img:HTMLImageElement;close:()=>void}){
  const m=useMaker();
  const [draft,setDraft]=useState(initial);
  const [fitAll,setFitAll]=useState(false);
  const [toneAll,setToneAll]=useState(false);
  const dialog=useRef<HTMLDialogElement>(null);
  const canvas=useRef<HTMLCanvasElement>(null);
  const drag=useRef<{id:number;x:number;y:number;start:Slot}|null>(null);
  const box=layout(m.current,m.spec.typeId).boxes[m.selected];
  const {angle,width,height,w,h,fit}=photoGeometry(box,draft,img);
  const hidden=Math.max(0,100*(1-Math.min(width/w,1)*Math.min(height/h,1)));
  const count=m.design.pages.flatMap(p=>p.slots).filter(s=>s.id).length;
  function change(patch:Partial<Slot>){setDraft(old=>({...old,...patch}))}
  useEffect(()=>{
    const el=dialog.current!;
    el.showModal();
    return ()=>el.close();
  },[]);
  useLayoutEffect(()=>{
    const page={...m.current,slots:m.current.slots.map(s=>s===initial?draft:s)};
    const full=document.createElement("canvas");
    render(full,page,m.spec.typeId,m.images,m.design.year,m.active);
    const out=canvas.current!;
    out.width=Math.round(box.width);out.height=Math.round(box.height);
    out.getContext("2d")!.drawImage(full,box.x,box.y,box.width,box.height,0,0,out.width,out.height);
  },[m,initial,draft,box.x,box.y,box.width,box.height]);
  function save(){
    const tone={brightness:draft.brightness,contrast:draft.contrast,saturation:draft.saturation};
    const pages=m.design.pages.map(page=>({...page,slots:page.slots.map(s=>{
      if(!s.id)return s;
      if(s===initial)return {...draft,placeholder:false};
      if(!fitAll&&!toneAll)return s;
      return {...s,...(fitAll?whole:{}),...(toneAll?tone:{})};
    })}));
    m.pages(pages);
    close();
  }
  return <dialog ref={dialog} className="mm-photo-editor" aria-label="Position photo" onCancel={close}>
    <div className="mm-photo-head"><strong>Position photo</strong><button onClick={close}>Cancel</button></div>
    <p>Drag inside the frame to reposition. Zoom in for more room to move.</p>
    <div className="mm-proof">
      <canvas ref={canvas} aria-label="Photo crop preview"
        onPointerDown={e=>{
          if(!e.isPrimary||e.button!==0)return;
          e.currentTarget.setPointerCapture(e.pointerId);
          drag.current={id:e.pointerId,x:e.clientX,y:e.clientY,start:draft};
        }}
        onLostPointerCapture={()=>drag.current=null}
        onPointerMove={e=>{
          const d=drag.current;
          if(!d||d.id!==e.pointerId)return;
          const rect=e.currentTarget.getBoundingClientRect();
          const dx=(e.clientX-d.x)*box.width/rect.width,dy=(e.clientY-d.y)*box.height/rect.height;
          const u=(dx*Math.cos(angle)+dy*Math.sin(angle))*(draft.mirror?-1:1);
          const v=dy*Math.cos(angle)-dx*Math.sin(angle);
          change({x:Math.abs(w-width)<.01?50:clamp(d.start.x-100*u/(w-width)),
            y:Math.abs(h-height)<.01?50:clamp(d.start.y-100*v/(h-height))});
        }}/>
    </div>
    <p aria-live="polite">{hidden>0.001?(hidden<1?"<1":Math.round(hidden))+"% cropped":"Whole photo visible"} · {img.naturalWidth} × {img.naturalHeight} px</p>
    {fit>1.01&&<p className="mm-warning">Enlarged {fit.toFixed(2)}× for this design. It may look soft. Zoom out, reduce the frame or use a larger original.</p>}
    <div className="mm-photo-actions">
      <button onClick={()=>change(whole)}>Fit whole photo</button>
      <button onClick={()=>change({...whole,contain:false})}>Fill frame</button>
      <button onClick={()=>change(center)}>Centre</button>
      <button onClick={()=>change({rotation:((draft.rotation??0)+90)%360,...center})}>Rotate 90°</button>
      <button onClick={()=>change({mirror:!draft.mirror})} aria-pressed={!!draft.mirror}>Mirror</button>
    </div>
    <label>Zoom <input type="range" min="1" max="4" step=".01" value={draft.zoom} onChange={e=>change({zoom:+e.target.value})}/> {Math.round(100*draft.zoom)}%</label>
    <div className="mm-photo-actions">
      <button onClick={()=>change({brightness:100,contrast:100,saturation:100})}>Natural</button>
      <button onClick={()=>change({brightness:110,contrast:108,saturation:115})}>Vivid</button>
      <button onClick={()=>change({brightness:105,contrast:115,saturation:0})}>Black &amp; white</button>
    </div>
    {count>1&&<>
      <label><input type="checkbox" checked={fitAll} onChange={e=>setFitAll(e.target.checked)}/> Fit all other photos in this design (resets their crops)</label>
      <label><input type="checkbox" checked={toneAll} onChange={e=>setToneAll(e.target.checked)}/> Copy brightness, contrast and saturation to all other photos</label>
    </>}
    <div className="mm-photo-head"><button onClick={()=>{setDraft(initial);setFitAll(false);setToneAll(false)}}>Reset changes</button>
      <button className="mm-action" onClick={save}>{fitAll||toneAll?"Apply to "+count+" photos":"Apply changes"}</button></div>
  </dialog>;
}
