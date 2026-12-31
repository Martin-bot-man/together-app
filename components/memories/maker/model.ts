import { localPhoto } from "../art";

import {maxPages,lookup,type Spec,defaultSpec,productIds,type Product,type TypeId} from "./catalog";
export type {Product} from "./catalog";
export const tools = ["Photos","Layouts","Backgrounds","Text","Embellishments","Designs"] as const;
export type Tool = typeof tools[number];
export function uid(){
  return Array.from(crypto.getRandomValues(new Uint32Array(4))).join("-");
}
export const stamps=["♥","●","◆","♫","☾","❀","♧","◯","∞"];
export type Slot = {slotId:string;frameSize?:number;contain?:boolean;brightness?:number;contrast?:number;saturation?:number;rotation?:number;mirror?:boolean;placeholder?:boolean;id:string; x:number; y:number; zoom:number};
export const slot = (id=""):Slot=>({slotId:uid(),id,x:50,y:50,zoom:1});
export const fonts={Editorial:"Georgia, serif",Modern:'Inter, Arial, sans-serif',Typewriter:"monospace",Script:"cursive"};
export type Page = {
  pageId:string;memoryLink?:string;curve?:number;
  patchX?:number;patchY?:number;patchSize?:number;patchAngle?:number;
  finish?:"patch"|"print"|"oval";
  slots:Slot[]; text:string; font:keyof typeof fonts; size:number; color:string;
  align:"left"|"center"|"right"; bg:string; border:"None"|"Inset"|"Double"; mark:string;
};
export type Design = {shirtColor?:import("./shirt").Color;shirtSize?:import("./shirt").Size;savedPages?:Page[];fixedLength?:boolean;typeId:TypeId;upgraded?:boolean;pages:Page[];year:number};
export type Item = {itemId:string;unitPrice:number;design:Design;product:Product;title:string;quantity:number};
type Workspace={title:string;product:Product;designs:Record<Product,Design>;drafts:Partial<Record<TypeId,Design>>};
export type Project=Workspace & {
  editing?:{itemId:string;original:Workspace};
  texts:string[];uploads:string[];cart:Item[];
};
export type Images = Record<string,HTMLImageElement>;
export const samples=["0","4","3","2","5","6","7","8"];
export const money=(amount:number)=>"$"+(amount/100).toFixed(2);
export function page(ids=[""],text=""):Page{
  return {pageId:uid(),slots:ids.map(id=>({...slot(id),placeholder:samples.includes(id)})),text,font:"Editorial",size:62,color:"#183b36",align:"center",bg:"#fffbf1",border:"None",mark:""};
}
export function initial():Project{
  const year=new Date().getFullYear()+1;
  return {drafts:{},texts:[],title:"Our Best Moments 2026",product:"book",cart:[],uploads:[],designs:{
    book:{typeId:"hardcover",year,pages:[
      {...page(["0"],"Our Best Moments 2026"),border:"Inset"},
      page(["4","8"],"Family & Friends"),page(["3"],"Together"),
      page(["2","5","6","7"]),page([""],"The little things")
    ]},
    calendar:{typeId:"wall",year,pages:Array.from({length:12},(_,i)=>page([samples[i%8]]))},
    mug:{typeId:"classic",year,pages:[page(["4","0"],"A little joy"),page(["3"])]},
    hat:{typeId:"dad",year,pages:[page(["3"]),page()]},
    bedding:{typeId:"duvet",year,pages:[page(["5"]),page()]},
    decor:{typeId:"framed",year,pages:[page(["8"])]},
    mat:{typeId:"neoprene",year,pages:[page(["0"])]},
    shirt:{typeId:"crew",year,pages:[page(["2"]),page()]},
    tote:{typeId:"gusset",year,pages:[page(["2"],"Everyday favorites"),page([""])]}
  }};
}
export function groups(product:Product,pages:Page[]){
  if(product!=="book")return pages.map((_,i)=>[i]);
  const result=[[0]];
  for(let i=1;i<pages.length;i+=2)result.push(i+1<pages.length?[i,i+1]:[i]);
  return result;
}
// The cover is always index zero. Keep removed interiors in their original order.
export function resizeBook(design:Design,count:number):Design{
  if(!Number.isInteger(count)||count<1||count>maxPages)return design;
  const all=[...design.pages,...(design.savedPages??[])];
  while(all.length<count+1)all.push(page());
  return {...design,fixedLength:true,pages:all.slice(0,count+1),savedPages:all.slice(count+1)};
}
export function autoFill(design:Design,product:Product,ids:string[]){
  const used=new Set(design.pages.flatMap(p=>p.slots.map(s=>s.id)));
  const waiting=ids.filter(id=>!used.has(id));
  const pages=design.pages.map(p=>({...p,slots:p.slots.slice()}));
  for(const starter of [false,true]){
    for(const p of pages)for(const [i,s] of p.slots.entries()){
      if(!waiting.length)break;
      if(starter?s.placeholder&&!samples.includes(waiting[0]):!s.id)p.slots[i]={...slot(waiting.shift()),slotId:s.slotId};
    }
  }
  if(product==="book"&&!design.fixedLength)while(waiting.length && pages.length<maxPages+1){
    pages.push(page([waiting.shift()!]),page([waiting.shift()||""]));
  }
  return {pages,remaining:waiting.length,changed:pages.some((p,i)=>p.slots.some((s,j)=>s.id!==design.pages[i]?.slots[j].id))};
}
export function copyDesign(design:Design):Design{
  const copy=(p:Page)=>({...p,pageId:uid(),slots:p.slots.map(s=>({...s,slotId:uid()}))});
  return {...design,pages:design.pages.map(copy),savedPages:design.savedPages?.map(copy)};
}
export function signature(design:Design){
  return JSON.stringify(design,(key,value)=>key==="pageId"||key==="slotId"?undefined:value);
}
export const key="gather-maker-v1";
export function load():Project{
  const json=localStorage.getItem(key);
  if(!json)return initial();
  const data:Project=JSON.parse(json);
  data.drafts??={};
  data.texts??=[];
  const defaults=initial();
  for(const id of productIds){
    data.designs[id]??=defaults.designs[id];
    if(data.editing)data.editing.original.designs[id]??=copyDesign(defaults.designs[id]);
    data.designs[id].typeId??=defaultSpec(id).typeId;
  }
  for(const item of data.cart)item.design.typeId??=defaultSpec(item.product).typeId;
  if(!productIds.includes(data.product)||!Array.isArray(data.uploads)||!Array.isArray(data.cart)||
    productIds.some(id=>!data.designs[id].pages.length))throw Error("Invalid project");
  const seen=new Set<string>();
  function unique(id:string){
    const value=id&&!seen.has(id)?id:uid();
    seen.add(value);
    return value;
  }
  for(const design of [...Object.values(data.designs),...Object.values(data.drafts),...data.cart.map(item=>item.design)]){
    for(const p of [...design.pages,...(design.savedPages??[])]){
      p.pageId=unique(p.pageId);
      if(!stamps.includes(p.mark))p.mark="";
      for(const s of p.slots)s.slotId=unique(s.slotId);
    }
  }
  for(const item of data.cart){
    item.itemId=unique(item.itemId);
    item.unitPrice??=defaultSpec(item.product).basePrice;
  }
  return data;
}

// Keep image bytes outside the synchronous metadata store.
export async function library(){
  const db=await new Promise<IDBDatabase>((resolve,reject)=>{
    const open=indexedDB.open("gather-maker-photos",2);
    open.onupgradeneeded=()=>{
      for(const name of ["images","thumbs"])if(!open.result.objectStoreNames.contains(name))open.result.createObjectStore(name);
    };
    open.onsuccess=()=>resolve(open.result);
    open.onerror=()=>reject(open.error);
  });
  function run(id:string,value?:string,name="images"){
    return new Promise<string>((resolve,reject)=>{
      const tx=db.transaction(name,value?"readwrite":"readonly");
      const store=tx.objectStore(name);
      const request=value?store.put(value,id):store.get(id);
      tx.oncomplete=()=>resolve(request.result);
      tx.onabort=()=>reject(tx.error);
    });
  }
  async function thumbnail(id:string,image:HTMLImageElement){
    const c=document.createElement("canvas");
    const ratio=Math.min(1,280/Math.max(image.naturalWidth,image.naturalHeight));
    c.width=Math.max(1,Math.round(image.naturalWidth*ratio));
    c.height=Math.max(1,Math.round(image.naturalHeight*ratio));
    c.getContext("2d")!.drawImage(image,0,0,c.width,c.height);
    const data=c.toDataURL("image/jpeg",.8);
    await run(id,data,"thumbs");
    return data;
  }
  return {get:run,async thumb(id:string){
    const data=await run(id,undefined,"thumbs");
    if(data)return data;
    const image=new Image();image.src=await run(id);await image.decode();
    return thumbnail(id,image);
  },close:()=>db.close(),async add(file:File){
    const {image}=await localPhoto(file);
    const id=uid();
    await run(id,image.src);
    await thumbnail(id,image);
    return id;
  }};
}

// Only corresponding surfaces inherit artwork on the first visit to a type.
export function adapt(source:Design,target:Spec):Design{
  const from=lookup(source.typeId);
  const next=copyDesign(source);
  if(target.typeId==="poster")next.pages=next.pages.slice(0,1);
  else if(from.typeId==="poster")next.pages.push(...Array.from({length:11},()=>page()));
  else if(target.product!=="calendar"&&target.product!=="book"){
    next.pages=target.allowedZones.map(zone=>next.pages[from.allowedZones.indexOf(zone)]??page());
  }
  return {...next,typeId:target.typeId,upgraded:false};
}

export function trayNotice(before:Design,after:Design){
  const placed=new Set(after.pages.flatMap(p=>p.slots.filter(s=>!s.placeholder).map(s=>s.id)));
  const count=new Set(before.pages.flatMap(p=>p.slots.filter(s=>s.id&&!s.placeholder&&!placed.has(s.id)).map(s=>s.id))).size;
  return count?count+(count===1?" extra photo":" extra photos")+" kept in your tray.":"";
}
