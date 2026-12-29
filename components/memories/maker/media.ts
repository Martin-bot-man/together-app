import {useEffect,useRef,useState,useCallback} from "react";
import {photo} from "../../match/data";
import {library,samples,type Images,type Page} from "./model";

export function useVisible<T extends HTMLElement>(){
  const ref=useRef<T>(null);
  const [visible,show]=useState(false);
  useEffect(()=>{
    const node=ref.current;
    if(!node)return;
    const observer=new IntersectionObserver(entries=>{
      if(entries.some(entry=>entry.isIntersecting)){show(true);observer.disconnect()}
    },{rootMargin:"100px"});
    observer.observe(node);
    return ()=>observer.disconnect();
  },[]);
  return {ref,visible};
}

export function useMedia(hosted:boolean){
  const cache=useRef<Images>({});
  const pending=useRef(new Map<string,Promise<void>>());
  const [images,setImages]=useState<Images>({});
  const decode=useCallback((id:string)=>{
    if(!id||cache.current[id])return Promise.resolve();
    const existing=pending.current.get(id);
    if(existing)return existing;
    const task=(async()=>{
      const img=new Image();
      if(samples.includes(id))img.src=photo(hosted,+id>=5?+id-4:+id,+id>=5);
      else{
        const db=await library();
        try{img.src=await db.get(id)}finally{db.close()}
      }
      await img.decode();
      cache.current[id]=img;
    })().finally(()=>pending.current.delete(id));
    pending.current.set(id,task);
    return task;
  },[hosted]);
  const ensure=useCallback(async(pages:Page[])=>{
    const ids=[...new Set(pages.flatMap(p=>p.slots.map(s=>s.id)).filter(Boolean))];
    const missing=ids.filter(id=>!cache.current[id]);
    if(missing.length){
      await Promise.allSettled(missing.map(decode));
      setImages({...cache.current});
    }
    return cache.current;
  },[decode]);
  const reset=useCallback(()=>{
    cache.current=Object.fromEntries(Object.entries(cache.current).filter(([id])=>samples.includes(id)));
    setImages({...cache.current});
  },[]);
  return {images,ensure,reset,hosted};
}

export function useThumbnail(id:string,hosted:boolean){
  const {ref,visible}=useVisible<HTMLButtonElement>();
  const [src,setSrc]=useState("");
  useEffect(()=>{
    if(!visible||samples.includes(id))return;
    let active=true;
    library().then(async db=>{
      try{const url=await db.thumb(id);if(active)setSrc(url)}
      finally{db.close()}
    }).catch(()=>{});
    return ()=>{active=false};
  },[id,visible]);
  return {ref,src:samples.includes(id)?photo(hosted,+id>=5?+id-4:+id,+id>=5):src};
}
