import {useRef} from "react";
import {fonts, defaults, type Story} from "./art";
import s from "./studio.module.css";

export function Writing({story=defaults,change}:{story?:Story;change:(value:Story)=>void}){
  return <div className={s.writing}>
    <label>Page story
      <textarea rows={3} maxLength={320} placeholder="This was our trip to Zanzibar…" value={story.text}
        style={{fontFamily:fonts[story.font]}}
        onChange={e=>change({...story,text:e.target.value.split("\n").map((line,i)=>(i>10?" ":i?"\n":"")+line).join("")})}/>
    </label>
    <div>
      <label>Font<select aria-label="Font" value={story.font} onChange={e=>change({...story,font:e.target.value as Story["font"]})}>
        {Object.keys(fonts).map(name=><option key={name}>{name}</option>)}
      </select></label>
      <label>Size<select aria-label="Size" value={story.size} onChange={e=>change({...story,size:+e.target.value})}>
        <option value={32}>Small</option><option value={43}>Medium</option><option value={56}>Large</option>
      </select></label>
      <label>Text color<input type="color" value={story.ink} onChange={e=>change({...story,ink:e.target.value})}/></label>
    </div>
    <small>{story.text.length}/320 · Text shrinks to fit the page.</small>
  </div>;
}

// Keep the drag active even when the pointer crosses the page edge.
export function usePageTurn(turn:(step:number)=>void,calendar:boolean,editing=false){
  const start=useRef<{x:number;y:number}|null>(null);
  const wheel=useRef({time:0,distance:0,turned:false});
  function finish(x:number,y:number,box:DOMRect,mouse=false){
    const from=start.current;
    start.current=null;
    if(!from)return;
    const dx=x-from.x, dy=y-from.y;
    const vertical=calendar && mouse && Math.abs(dy)>Math.abs(dx);
    const distance=vertical?dy:dx;
    if(Math.abs(distance)>28 && (vertical || Math.abs(dx)>Math.abs(dy)))turn(distance<0?1:-1);
    else if(!editing && Math.abs(dx)<8 && Math.abs(dy)<8)turn(x<box.left+box.width/2?-1:1);
  }
  function clear(el:HTMLElement){
    el.style.removeProperty("--drag-angle");
    delete el.dataset.dragging;
    start.current=null;
  }
  return {
    onPointerDown(e:React.PointerEvent<HTMLElement>){
      if(e.pointerType==="touch" || !e.isPrimary || e.button!==0)return;
      if(e.target instanceof HTMLTextAreaElement)return;
      const target=editing && e.target instanceof Element ? e.target : e.currentTarget;
      target.setPointerCapture(e.pointerId);
      e.currentTarget.dataset.dragging="true";
      start.current={x:e.clientX,y:e.clientY};
    },
    onPointerMove(e:React.PointerEvent<HTMLElement>){
      if(!start.current || !(e.target as Element).hasPointerCapture(e.pointerId) || e.pointerType==="touch")return;
      const dx=e.clientX-start.current.x,dy=e.clientY-start.current.y;
      const distance=calendar && Math.abs(dy)>Math.abs(dx)?dy:dx;
      const angle=Math.max(-65,Math.min(65,distance*.18));
      e.currentTarget.style.setProperty("--drag-angle",angle+"deg");
    },
    onPointerUp(e:React.PointerEvent<HTMLElement>){
      if(e.pointerType==="touch" || !(e.target as Element).hasPointerCapture(e.pointerId))return;
      finish(e.clientX,e.clientY,e.currentTarget.getBoundingClientRect(),true);
      clear(e.currentTarget);
    },
    onLostPointerCapture(e:React.PointerEvent<HTMLElement>){
      if(e.pointerType!=="touch")clear(e.currentTarget);
    },
    onWheel(e:React.WheelEvent){
      if(e.ctrlKey || Math.abs(e.deltaX)<=Math.abs(e.deltaY))return;
      const gesture=wheel.current;
      if(e.timeStamp-gesture.time>200){gesture.distance=0;gesture.turned=false}
      gesture.time=e.timeStamp;
      gesture.distance+=e.deltaX;
      if(!gesture.turned && Math.abs(gesture.distance)>35){
        gesture.turned=true;
        turn(Math.sign(gesture.distance));
      }
    },
    onTouchStart(e:React.TouchEvent){
      if(e.target instanceof HTMLTextAreaElement)return;
      const point=e.touches[0];
      start.current=e.touches.length===1?{x:point.clientX,y:point.clientY}:null;
    },
    onTouchCancel(){start.current=null},
    onTouchEnd(e:React.TouchEvent){
      const point=e.changedTouches[0];
      finish(point.clientX,point.clientY,e.currentTarget.getBoundingClientRect());
    }
  };
}
