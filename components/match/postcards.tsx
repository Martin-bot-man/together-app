import {useRef} from "react";
import {Picture} from "./deck";
import {names} from "./catalog";
import s from "./postcards.module.css";

export default function Postcards({hosted,feature,show,move}:{
  hosted:boolean;feature:number;show:()=>void;move:(by:number)=>void
}){
  const drag=useRef<number|null>(null);
  const moved=useRef(false);
  return <figure className={s.stage} aria-label="Destination postcards"
    onPointerMove={e=>{
      if(e.pointerType!=="mouse"||matchMedia("(prefers-reduced-motion: reduce)").matches)return;
      const r=e.currentTarget.getBoundingClientRect();
      e.currentTarget.style.setProperty("--yaw",((e.clientX-r.left)/r.width-.5)*22+"deg");
      e.currentTarget.style.setProperty("--pitch",(.5-(e.clientY-r.top)/r.height)*16+"deg");
    }}
    onPointerLeave={e=>{
      e.currentTarget.style.removeProperty("--yaw");
      e.currentTarget.style.removeProperty("--pitch");
    }}>
    <div className={s.stack}>
      <div className={s.back}><Picture hosted={hosted} index={(feature+3)%5}/></div>
      <div className={s.middle}><Picture hosted={hosted} index={(feature+2)%5}/></div>
      <button className={s.front} aria-label={"Open "+names[feature]+" guide"}
        onPointerDown={e=>{
          drag.current=e.clientX;moved.current=false;
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerCancel={()=>{drag.current=null}}
        onPointerUp={e=>{
          if(drag.current===null)return;
          const dx=e.clientX-drag.current;
          drag.current=null;
          if(Math.abs(dx)>42){moved.current=true;move(dx<0?1:-1)}
        }}
        onClick={e=>{if(!moved.current||!e.detail)show()}}>
        <Picture hosted={hosted} index={feature}/>
        <span>{names[feature]}</span>
      </button>
    </div>
  </figure>
}
