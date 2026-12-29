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

// Mouse dragging, edge taps and horizontal swipes work on both sized previews.
export function usePageTurn(turn:(step:number)=>void){
  const lastTouch=useRef(0);
  const start=useRef<{x:number;y:number}|null>(null);
  function finish(x:number,y:number,box:DOMRect){
    const from=start.current;
    start.current=null;
    if(!from)return;
    const dx=x-from.x, dy=y-from.y;
    if(Math.abs(dx)>32 && Math.abs(dx)>Math.abs(dy))turn(dx<0?1:-1);
    else if(Math.abs(dx)<8 && Math.abs(dy)<8)turn(x<box.left+box.width/2?-1:1);
  }
  return {
    onMouseDown(e:React.MouseEvent){if(e.button===0 && Date.now()-lastTouch.current>700)start.current={x:e.clientX,y:e.clientY}},
    onMouseUp(e:React.MouseEvent){finish(e.clientX,e.clientY,e.currentTarget.getBoundingClientRect())},
    onMouseLeave(){start.current=null},
    onTouchStart(e:React.TouchEvent){
      const point=e.touches[0];
      start.current=e.touches.length===1?{x:point.clientX,y:point.clientY}:null;
    },
    onTouchCancel(){start.current=null},
    onTouchEnd(e:React.TouchEvent){
      const point=e.changedTouches[0];
      lastTouch.current=Date.now();
      finish(point.clientX,point.clientY,e.currentTarget.getBoundingClientRect());
    }
  };
}
