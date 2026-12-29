import {useLayoutEffect,useRef} from "react";

// Keep only the outgoing spread. The new page is already interactive under the leaf.
export function useBookFlip(enabled:boolean,group:number){
  const ref=useRef<HTMLDivElement>(null);
  const previous=useRef<{group:number;faces:HTMLCanvasElement[]}|null>(null);
  useLayoutEffect(()=>{
    const root=ref.current;
    if(!root||!enabled){previous.current=null;return}
    const faces=Array.from(root.querySelectorAll<HTMLCanvasElement>(".mm-sheet>canvas"));
    const old=previous.current;
    previous.current={group,faces};
    if(!old||old.group===group||matchMedia("(prefers-reduced-motion: reduce)").matches)return;
    const forward=group>old.group;
    const layer=document.createElement("div");
    layer.className="mm-leaf";
    layer.setAttribute("aria-hidden","true");
    layer.dataset.reverse=String(!forward);
    const front=old.faces[forward?old.faces.length-1:0];
    const back=faces[forward?0:faces.length-1];
    if(!front||!back)return;
    for(const face of [front,back]){
      const copy=document.createElement("canvas");
      copy.width=face.width;copy.height=face.height;
      copy.getContext("2d")!.drawImage(face,0,0);
      layer.appendChild(copy);
    }
    root.appendChild(layer);
    layer.addEventListener("animationend",e=>{if(e.target===layer)layer.remove()});
    return ()=>layer.remove();
  },[enabled,group]);
  return ref;
}
