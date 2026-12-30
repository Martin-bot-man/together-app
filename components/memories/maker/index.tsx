import type {Product,TypeId} from "./catalog";
import {useEffect,useRef,useState} from "react";
import {StudioLoading} from "./loading";
import Classic from "../studio";
import {photo} from "../../match/data";
import {Maker,useProject} from "./project";
import {ProductSwitcher} from "./gallery";
import {TopBar,ToolRail,AssetPanel} from "./panels";
import {CanvasStage,PreviewModal} from "./stage";
import {CartDrawer} from "./cart";
import "./utilities.css";
import "./maker.css";

export default function MemoryMaker({hosted,close,product,seed,variant,bookLength}:{bookLength?:number;variant?:TypeId;seed?:{id:string;title:string};product?:Product;hosted:boolean;close:()=>void}){
  const [classic,setClassic]=useState(false);
  if(classic)return <Classic sample={photo(hosted,0)} close={close}/>;
  return <Workspace bookLength={bookLength} variant={variant} seed={seed} product={product} hosted={hosted} close={close} classic={()=>setClassic(true)}/>;
}

function Workspace({hosted,close,classic,product,seed,variant,bookLength}:{bookLength?:number;variant?:TypeId;seed?:{id:string;title:string};product?:Product;hosted:boolean;close:()=>void;classic:()=>void}){
  const m=useProject(hosted,product,seed,variant,bookLength);
  const ref=useRef<HTMLDialogElement>(null);
  useEffect(()=>{
    const el=ref.current!,old=document.body.style.overflow;
    el.showModal();
    document.body.style.overflow="hidden";
    return ()=>{el.close();document.body.style.overflow=old};
  },[]);
  useEffect(()=>{
    function shortcut(e:KeyboardEvent){
      if(m.modal||m.busy||!m.ready||ref.current?.querySelector("dialog[open]"))return;
      if(e.target instanceof HTMLElement&&e.target.closest("input,textarea,select,[contenteditable]"))return;
      if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="z"){e.preventDefault();m.history(e.shiftKey)}
      if(e.key==="ArrowLeft"||e.key==="ArrowRight"){
        e.preventDefault();m.turn(e.key==="ArrowLeft"?-1:1);
      }
    }
    window.addEventListener("keydown",shortcut);
    return ()=>window.removeEventListener("keydown",shortcut);
  },[m]);
  return <Maker.Provider value={m}>
    <dialog ref={ref} className="mm" aria-label="Gather MemoryMaker"
      onCancel={e=>{e.preventDefault();if(!m.busy&&!m.modal)close()}}
      >
      {m.ready?<fieldset disabled={m.busy} className="mm-work">
        <TopBar close={close}/>
        <ProductSwitcher/>
        <div className="mm-body">
          <ToolRail/><AssetPanel classic={classic}/><CanvasStage/>
        </div>
      </fieldset>:<StudioLoading/>}
      {m.busy&&<div className="mm-busy" role="status">Preparing your photos…</div>}
      {m.message&&<div role="status" className="mm-tip">{m.message}</div>}
      {m.modal==="preview"&&<PreviewModal/>}
      {m.modal==="cart"&&<CartDrawer/>}
    </dialog>
  </Maker.Provider>;
}
