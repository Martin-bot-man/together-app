import {useEffect,useRef} from "react";
import {defaultSpec,type Product} from "./maker/catalog";
import {page} from "./maker/model";
import {render} from "./maker/artwork";
import {hatPreview} from "./maker/hat";
import s from "./shop.module.css";

export const occasions={
  "Birthday":["Another year of you","Heri ya kuzaliwa"],
  "Family":["Our family","Familia yetu"],
  "Weddings":["Our wedding day","Siku yetu ya harusi"],
  "Graduation":["You did it","Umefaulu"],
  "New baby":["Welcome, little one","Karibu, mwanetu"],
  "For Mum":["With love, Mum","Kwa upendo, Mama"],
  "For Dad":["With love, Dad","Kwa upendo, Baba"],
  "Couples":["The two of us","Sisi wawili"],
  "Remembrance":["Always in our hearts","Daima mioyoni mwetu"]
};
export function starter(product:Product,id:string,title:string){
  const p=page([id],title);
  p.slots[0].placeholder=false;
  if(product==="book")p.border="Inset";
  return p;
}
export function Idea({product,image,title}:{product:Product;image:HTMLImageElement;title:string}){
  const ref=useRef<HTMLCanvasElement>(null);
  useEffect(()=>{
    const spec=defaultSpec(product),p=starter(product,"idea",title);
    const canvas=ref.current!;
    render(canvas,p,spec.typeId,{idea:image},new Date().getFullYear()+1,0,.48);
    let active=true;
    if(product==="hat")void hatPreview(spec,0,p,canvas,false).then(result=>{
      if(active){
        canvas.width=canvas.height=480;
        canvas.getContext("2d")!.drawImage(result,0,0,480,480);
      }
    }).catch(()=>{});
    return ()=>{active=false};
  },[product,image,title]);
  return <div className={s.idea} data-kind={product}><canvas ref={ref}/></div>;
}
