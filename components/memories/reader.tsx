import {useEffect, useRef, useState} from "react";
import {ArrowLeft, ArrowRight, X} from "lucide-react";
import {artwork, months, type Story, type Frame} from "./art";
import {Writing,usePageTurn} from "./story";
import s from "./studio.module.css";

type Props = {
  frames: Frame[];
  title: string;
  color: string;
  year?: number;
  change: (page:number,story:Story)=>void;
  close: () => void;
};

export default function Reader({frames, title, color, year, change, close}: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [writing,setWriting]=useState(false);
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

  const gestures=usePageTurn(move,!!year);
  return <dialog ref={dialog} className={s.reader} data-writing={writing} aria-label={product+" reader"}
    onCancel={event=>{event.preventDefault();close()}}
    onKeyDown={event=>{
      if(event.target instanceof HTMLElement && event.target.closest("input,textarea,select"))return;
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
      <button className={s.write} onClick={()=>setWriting(!writing)}>{writing?"Done":"Write"}</button>
      <button onClick={close} aria-label="Close reader"><X/></button>
    </div>
    <div className={s.sheet} data-calendar={!!year}
      {...gestures}>
      <canvas ref={canvas} key={page} aria-label={label+" · "+(year || !page ? title : frame.caption)}/>
    </div>
    <div className={s.pager}>
      <button aria-label="Previous page" disabled={!page} onClick={()=>move(-1)}><ArrowLeft/></button>
      <span aria-live="polite" aria-atomic="true">{label}<small>{page+1} of {frames.length}</small></span>
      <button aria-label="Next page" disabled={page===last} onClick={()=>move(1)}><ArrowRight/></button>
    </div>
    {writing&&<Writing story={frame.story} change={story=>change(page,story)}/>}
  </dialog>;
}
