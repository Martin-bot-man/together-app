import {createContext,useContext,useEffect,useState,useRef,useCallback} from "react";
import {photo} from "../../match/data";
import {autoFill,groups,initial,key,library,load,page,samples,slot,type Project,type Tool,type Images,type Product,type Page,type Slot} from "./model";

export function useProject(hosted:boolean){
  const [project,setProject]=useState(initial);
  const [images,setImages]=useState<Images>({});
  const [ready,setReady]=useState(false);
  const [saved,setSaved]=useState("Opening…");
  const [message,notify]=useState("");
  const [busy,setBusy]=useState(false);
  const [tool,setTool]=useState<Tool>("Photos");
  const [index,setIndex]=useState(0);
  const [cell,setCell]=useState(0);
  const [inline,setInline]=useState(false);
  const [zoom,setZoom]=useState(100);
  const [angle,setAngle]=useState(0);
  const [modal,setModal]=useState<"preview"|"cart"|null>(null);
  const [past,setPast]=useState<Project[]>([]);
  const [future,setFuture]=useState<Project[]>([]);
  const last=useRef({field:"",at:0});
  const product=project.product;
  const design=project.designs[product];
  const active=Math.min(index,design.pages.length-1);
  const current=design.pages[active];
  const selected=Math.min(cell,current.slots.length-1);
  const position=groups(product,design.pages);
  const group=position.findIndex(pair=>pair.includes(active));
  const ids=[...project.uploads,...samples];

  useEffect(()=>{
    let alive=true;
    async function open(){
      let data:Project;
      try{data=load()}catch{data=initial();if(alive)notify("Saved project unavailable. Check browser storage.")}
      const photos:Images={};
      const db=data.uploads.length?await library().catch(()=>null):null;
      await Promise.all([...samples,...data.uploads].map(async id=>{
        try{
          const img=new Image();
          const src=samples.includes(id)?photo(hosted,+id>=5?+id-4:+id,+id>=5):await db?.get(id);
          if(!src)return;
          img.src=src;
          await img.decode();
          photos[id]=img;
        }catch{/* A missing photo should not block the rest of the project. */}
      }));
      db?.close();
      if(!alive)return;
      if(data.uploads.some(id=>!photos[id]))notify("Some saved photos could not be loaded on this device.");
      setImages(photos);setProject(data);
      try{
        const view=JSON.parse(localStorage.getItem(key+"-view")||"null");
        if(view?.product===data.product&&data.designs[data.product].pages[view.index])setIndex(Number(view.index));
      }catch{/* Default to cover. */}
      setReady(true);
    }
    void open();
    return ()=>{alive=false};
  },[hosted]);
  useEffect(()=>{
    if(!ready)return;
    try{
      localStorage.setItem(key,JSON.stringify(project));
      queueMicrotask(()=>setSaved("Saved locally"));
    }catch{
      queueMicrotask(()=>{setSaved("Not saved");notify("Storage unavailable. Download before leaving.")});
    }
  },[project,ready]);
  useEffect(()=>{
    if(ready)try{localStorage.setItem(key+"-view",JSON.stringify({product,index:active}))}catch{/* Project storage reports failures. */}
  },[ready,product,active]);
  useEffect(()=>{
    if(!message)return;
    const timer=setTimeout(()=>notify(""),4500);
    return ()=>clearTimeout(timer);
  },[message]);

  function edit(patch:Partial<Project>,field=""){
    const now=Date.now();
    if(!field||field!==last.current.field||now-last.current.at>750)setPast([...past.slice(-39),project]);
    last.current={field,at:now};
    setFuture([]);setProject({...project,...patch});
  }
  function select(i:number,slotIndex=0){
    setIndex(i);setCell(slotIndex);setInline(false);setAngle(0);
  }
  function turn(delta:number){
    const next=position[group+delta];
    if(next)select(next[0]);
  }
  function switchTo(next:Product){
    edit({product:next});select(0);setZoom(100);
  }
  function history(redo=false){
    const stack=redo?future:past;
    const next=stack.at(-1);
    if(!next)return;
    if(redo){setFuture(stack.slice(0,-1));setPast([...past,project])}
    else{setPast(past.slice(0,-1));setFuture([...future,project])}
    last.current.field="";
    setProject(next);
    select(next.product===product?Math.min(active,next.designs[next.product].pages.length-1):0);
  }
  function pages(next:Page[],field="",year=design.year){
    edit({designs:{...project.designs,[product]:{pages:next,year}}},field);
  }
  function update(patch:Partial<Page>,i=active,field=""){
    pages(design.pages.map((p,n)=>n===i?{...p,...patch}:p),field?product+i+field:"");
  }
  function crop(patch:Partial<Slot>){
    update({slots:current.slots.map((s,n)=>selected===n?{...s,...patch}:s)},active,"crop"+selected);
  }
  function place(id:string,i=active,n=selected){
    if(!ids.includes(id)||!images[id])return;
    update({slots:design.pages[i].slots.map((s,j)=>n===j?slot(id):s)},i);
    select(i,n);setTool("Photos");
    if(innerWidth<=700)document.querySelector(".mm-body")?.scrollTo({top:0});
  }
  function fill(){
    const result=autoFill(design,product,project.uploads.length?project.uploads:samples);
    if(!project.uploads.length){
      let sample=0;
      for(const p of result.pages)for(const [i,s] of p.slots.entries()){
        if(!s.id){p.slots[i]=slot(samples[sample++%samples.length]);result.changed=true}
      }
    }
    if(result.changed)pages(result.pages);
    notify(result.remaining?result.remaining+" photos left. Choose a layout with more slots.":result.changed?"Empty slots filled.":"All available photos are already placed.");
  }
  function addPages(){
    pages([...design.pages,page(),page()]);
    select(design.pages.length);
  }
  async function upload(files:File[]){
    if(!files.length||busy)return;
    setBusy(true);
    const added:Images={};
    try{
      const db=await library();
      try{
        for(const file of files.slice(0,Math.max(0,48-project.uploads.length))){
          try{const {id,image}=await db.add(file);added[id]=image}catch{/* Show one message after processing. */}
        }
      }finally{db.close()}
      const uploaded=Object.keys(added);
      if(uploaded.length){
        setImages(old=>({...old,...added}));
        edit({uploads:[...uploaded,...project.uploads]});
      }
      if(uploaded.length<files.length)notify("Some photos were skipped. Use up to 48 JPEG, PNG or WebP files under 12 MB each.");
    }catch{notify("Enable browser storage to add photos.")}
    finally{setBusy(false)}
  }
  function addCart(){
    const item={title:project.title,design,product,quantity:1};
    const match=project.cart.findIndex(c=>c.title===item.title&&c.product===product&&JSON.stringify(c.design)===JSON.stringify(design));
    const cart=match<0?[...project.cart,item]:project.cart.map((c,i)=>i===match?{...c,quantity:c.quantity+1}:c);
    edit({cart});setModal("cart");
  }
  const clear=useCallback(async()=>{
    if(!confirm("Clear this studio project, uploaded photos and demo cart on this browser?"))return;
    try{
      localStorage.removeItem(key);
      await new Promise<void>((resolve,reject)=>{
        const request=indexedDB.deleteDatabase("gather-maker-photos");
        request.onsuccess=()=>resolve();request.onerror=()=>reject(request.error);request.onblocked=()=>reject();
      });
      setProject(initial());setIndex(0);setCell(0);setTool("Photos");setInline(false);setPast([]);setFuture([]);
      setImages(old=>Object.fromEntries(samples.map(id=>[id,old[id]])));
    }catch{notify("Could not clear storage. Close other Gather tabs and retry.")}
  },[]);
  return {project,product,design,active,current,selected,group,position,ids,images,ready,saved,busy,tool,setTool,
    message,notify,inline,setInline,zoom,setZoom,angle,setAngle,modal,setModal,edit,select,turn,switchTo,
    history,canUndo:!!past.length,canRedo:!!future.length,pages,update,crop,place,fill,addPages,upload,addCart,clear};
}

export const Maker=createContext<ReturnType<typeof useProject>|null>(null);
export function useMaker(){return useContext(Maker)!}
