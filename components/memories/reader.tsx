import {useEffect, useRef, useState} from "react";
import {ArrowLeft, ArrowRight, X} from "lucide-react";
import {artwork, months, type Frame} from "./art";
import s from "./studio.module.css";

type Props = {
  frames: Frame[];
  title: string;
  color: string;
  year?: number;
  close: () => void;
};

export default function Reader({frames, title, color, year, close}: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const touch = useRef<{x:number; y:number} | null>(null);
  const [page,setPage] = useState(0);
  const last = frames.length - 1;
  const product = year ? "Calendar" : "Photobook";
  const label = year ? months[page]+" "+year : page ? "Page "+(page+1) : "Cover";
  const frame = frames[page];

  useEffect(()=>{
    const el = dialog.current!;
    el.showModal();
    return ()=>el.close();
  },[]);

  useEffect(()=>{
    artwork(canvas.current!,frame,product,year || !page ? title : frame.caption,color,year,page);
  },[frame,product,title,color,year,page]);

  function move(delta:number){
    dialog.current?.focus({preventScroll:true});
    setPage(current=>Math.max(0,Math.min(last,current+delta)));
  }

  return <dialog ref={dialog} className={s.reader} aria-label={product+" reader"}
    onCancel={event=>{event.preventDefault();close()}}
    onKeyDown={event=>{
      if(event.altKey || event.metaKey || event.ctrlKey)return;
      switch(event.key){
        case "ArrowLeft": move(-1); break;
        case "ArrowRight": move(1); break;
        case "Home": move(-last); break;
        case "End": move(last); break;
        default: return;
      }
      event.preventDefault();
    }}>
    <div className={s.readerHead}>
      <strong>{product}</strong>
      <button onClick={close} aria-label="Close reader"><X/></button>
    </div>
    <div className={s.sheet} data-calendar={!!year}
      onTouchStart={event=>{
        const point=event.touches[0];
        touch.current=event.touches.length===1?{x:point.clientX,y:point.clientY}:null;
      }}
      onTouchCancel={()=>{touch.current=null}}
      onTouchEnd={event=>{
        const start=touch.current;
        touch.current=null;
        if(!start)return;
        const point=event.changedTouches[0];
        const dx=point.clientX-start.x;
        if(Math.abs(dx)>42 && Math.abs(dx)>Math.abs(point.clientY-start.y))move(dx<0?1:-1);
      }}>
      <canvas ref={canvas} key={page} aria-label={label+" · "+(year || !page ? title : frame.caption)}/>
    </div>
    <div className={s.pager}>
      <button aria-label="Previous page" disabled={!page} onClick={()=>move(-1)}><ArrowLeft/></button>
      <span aria-live="polite" aria-atomic="true">{label}<small>{page+1} of {frames.length}</small></span>
      <button aria-label="Next page" disabled={page===last} onClick={()=>move(1)}><ArrowRight/></button>
    </div>
  </dialog>;
}
