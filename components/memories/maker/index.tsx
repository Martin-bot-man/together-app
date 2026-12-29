import {useEffect,useRef,useState} from "react";
import Classic from "../studio";
import {photo} from "../../match/data";
import {Maker,useProject} from "./project";
import {TopBar,ProductSwitcher,ToolRail,AssetPanel} from "./panels";
import {CanvasStage,PreviewModal} from "./stage";
import {CartDrawer} from "./cart";
import "./utilities.css";
import "./maker.css";

export default function MemoryMaker({hosted,close}:{hosted:boolean;close:()=>void}){
  const [classic,setClassic]=useState(false);
  if(classic)return <Classic sample={photo(hosted,0)} close={close}/>;
  return <Workspace hosted={hosted} close={close} classic={()=>setClassic(true)}/>;
}

function Workspace({hosted,close,classic}:{hosted:boolean;close:()=>void;classic:()=>void}){
  const m=useProject(hosted);
  const ref=useRef<HTMLDialogElement>(null);
  useEffect(()=>{
    const el=ref.current!,old=document.body.style.overflow;
    el.showModal();
    document.body.style.overflow="hidden";
    return ()=>{el.close();document.body.style.overflow=old};
  },[]);
  return <Maker.Provider value={m}>
    <dialog ref={ref} className="mm" aria-label="Gather MemoryMaker"
      onCancel={e=>{e.preventDefault();if(!m.busy&&!m.modal)close()}}
      onKeyDown={e=>{
        if(m.modal||m.busy||e.target instanceof HTMLInputElement||e.target instanceof HTMLTextAreaElement||e.target instanceof HTMLSelectElement)return;
        if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="z"){e.preventDefault();m.history(e.shiftKey)}
        if(e.key==="ArrowLeft")m.turn(-1);
        if(e.key==="ArrowRight")m.turn(1);
      }}>
      {m.ready?<fieldset disabled={m.busy} className="mm-work">
        <TopBar close={close}/>
        <ProductSwitcher/>
        <div className="mm-body">
          <ToolRail/><AssetPanel classic={classic}/><CanvasStage/>
        </div>
      </fieldset>:<div className="mm-load">Opening your studio… <button onClick={close}>Close</button></div>}
      {m.message&&<div role="status" className="mm-tip">{m.message}</div>}
      {m.modal==="preview"&&<PreviewModal/>}
      {m.modal==="cart"&&<CartDrawer/>}
    </dialog>
  </Maker.Provider>;
}
