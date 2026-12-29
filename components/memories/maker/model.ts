import { localPhoto } from "../art";

export const products = {
  book: {name:"Photo Book",price:3499,info:"Hardcover · 10 × 12 in"},
  mug: {name:"Custom Mug",price:1699,info:"Ceramic · 11 oz"},
  calendar: {name:"Wall Calendar",price:2499,info:"12 months · 10 × 12 in"},
  tote: {name:"Tote Bag",price:2199,info:"Natural canvas · 15 × 16 in"},
};
export type Product = keyof typeof products;
export const productIds = Object.keys(products) as Product[];
export const tools = ["Photos","Layouts","Backgrounds","Text","Embellishments"] as const;
export type Tool = typeof tools[number];
export type Slot = {placeholder?:boolean;id:string; x:number; y:number; zoom:number};
export const slot = (id=""):Slot=>({id,x:50,y:50,zoom:1});
export const fonts={Editorial:"Georgia, serif",Modern:'Inter, Arial, sans-serif',Typewriter:"monospace",Script:"cursive"};
export type Page = {
  slots:Slot[]; text:string; font:keyof typeof fonts; size:number; color:string;
  align:"left"|"center"|"right"; bg:string; border:"None"|"Inset"|"Double"; mark:string;
};
export type Design = {pages:Page[];year:number};
export type Item = {design:Design;product:Product;title:string;quantity:number};
export type Project = {title:string;product:Product;uploads:string[];designs:Record<Product,Design>;cart:Item[]};
export type Images = Record<string,HTMLImageElement>;
export const samples=["0","4","3","2","5","6","7","8"];
export const money=(amount:number)=>"$"+(amount/100).toFixed(2);
export function page(ids=[""],text=""):Page{
  return {slots:ids.map(id=>({...slot(id),placeholder:samples.includes(id)})),text,font:"Editorial",size:62,color:"#183b36",align:"center",bg:"#fffbf1",border:"None",mark:""};
}
export function initial():Project{
  const year=new Date().getFullYear()+1;
  return {title:"Summer memories",product:"book",cart:[],uploads:[],designs:{
    book:{year,pages:[
      {...page(["0"],"Summer memories"),border:"Inset",mark:"✦"},
      page(["4","8"],"Along the coast"),page(["3"],"Postcards from Barcelona"),
      page(["2","5","6","7"]),page([""],"The little things")
    ]},
    calendar:{year,pages:Array.from({length:12},(_,i)=>page([samples[i%8]]))},
    mug:{year,pages:[page(["4","0"],"Sun chaser"),page(["3"])]},
    tote:{year,pages:[page(["2"],"Into the wild"),page([""])]}
  }};
}
export function groups(product:Product,pages:Page[]){
  if(product!=="book")return pages.map((_,i)=>[i]);
  const result=[[0]];
  for(let i=1;i<pages.length;i+=2)result.push(i+1<pages.length?[i,i+1]:[i]);
  return result;
}
export function autoFill(design:Design,product:Product,ids:string[]){
  const used=new Set(design.pages.flatMap(p=>p.slots.map(s=>s.id)));
  const waiting=ids.filter(id=>!used.has(id));
  const pages=design.pages.map(p=>({...p,slots:p.slots.slice()}));
  for(const starter of [false,true]){
    for(const p of pages)for(const [i,s] of p.slots.entries()){
      if(!waiting.length)break;
      if(starter?s.placeholder&&!samples.includes(waiting[0]):!s.id)p.slots[i]=slot(waiting.shift());
    }
  }
  if(product==="book")while(waiting.length && pages.length<41){
    pages.push(page([waiting.shift()!]),page([waiting.shift()||""]));
  }
  return {pages,remaining:waiting.length,changed:pages.some((p,i)=>p.slots.some((s,j)=>s.id!==design.pages[i]?.slots[j].id))};
}
export const key="gather-maker-v1";
export function load():Project{
  const json=localStorage.getItem(key);
  if(!json)return initial();
  const data:Project=JSON.parse(json);
  if(!productIds.includes(data.product)||!Array.isArray(data.uploads)||!Array.isArray(data.cart)||
    productIds.some(id=>!data.designs[id].pages.length))throw Error("Invalid project");
  return data;
}

// Keep image bytes outside the synchronous metadata store.
export async function library(){
  const db=await new Promise<IDBDatabase>((resolve,reject)=>{
    const open=indexedDB.open("gather-maker-photos",1);
    open.onupgradeneeded=()=>open.result.createObjectStore("images");
    open.onsuccess=()=>resolve(open.result);
    open.onerror=()=>reject(open.error);
  });
  function run(id:string,value?:string){
    return new Promise<string>((resolve,reject)=>{
      const tx=db.transaction("images",value?"readwrite":"readonly");
      const store=tx.objectStore("images");
      const request=value?store.put(value,id):store.get(id);
      tx.oncomplete=()=>resolve(request.result);
      tx.onabort=()=>reject(tx.error);
    });
  }
  return {get:run,close:()=>db.close(),async add(file:File){
    const {image}=await localPhoto(file);
    const id=Array.from(crypto.getRandomValues(new Uint32Array(4))).join("-");
    await run(id,image.src);
    return {image,id};
  }};
}
