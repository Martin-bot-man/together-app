import {Stock} from "./stock";
import {PriceFormat} from "./currency";
import {starter} from "../inspiration";
import {maxPages,lookup,quote,type Product,type Spec,type TypeId} from "./catalog";
import {createContext,useContext,useEffect,useState,useRef,useCallback} from "react";
import {useMedia} from "./media";
import {resizeBook,autoFill,copyDesign,signature,adapt,trayNotice,uid,groups,initial,key,library,load,page,samples,slot,type Project,type Tool,type Item,type Design,type Page,type Slot} from "./model";

export function useProject(hosted:boolean,requested?:Product,seed?:{id:string;title:string},variant?:TypeId,bookLength?:number){
  const stock=useContext(Stock);
  const money=useContext(PriceFormat);
  const [project,setProject]=useState(initial);
  const {images,ensure,reset}=useMedia(hosted);
  const editing=project.editing?.itemId;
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
  const spec=lookup(design.typeId);
  const price=quote(design);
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
      if(requested&&!data.editing)data.product=requested;
      let viewIndex=0;
      try{
        const view=JSON.parse(localStorage.getItem(key+"-view")||"null");
        if(view?.product===data.product&&Number.isInteger(view.index)&&data.designs[data.product].pages[view.index])viewIndex=view.index;
      }catch{/* Default to cover. */}
      if(variant&&!data.editing){
        viewIndex=0;
        const old=data.designs[data.product];
        if(old.typeId!==variant){
          data.drafts[old.typeId]=old;
          data.designs[data.product]=data.drafts[variant]??adapt(old,lookup(variant));
          delete data.drafts[variant];
        }
      }
      if(bookLength&&data.product==="book"&&!data.editing){
        data.designs.book=resizeBook(data.designs.book,bookLength);
      }
      if(seed&&!data.editing){
        viewIndex=0;
        const previous=data.designs[data.product];
        const first=starter(data.product,seed.id,seed.title);
        const uploads=samples.includes(seed.id)?data.uploads:[seed.id,...data.uploads.filter(id=>id!==seed.id)];
        setPast([{...data,uploads}]);
        data={...data,uploads,title:seed.title||data.title,designs:{...data.designs,[data.product]:{
          ...previous,pages:[first,...previous.pages.slice(1)]
        }}};
      }
      const design=data.designs[data.product];
      const pair=groups(data.product,design.pages).find(g=>g.includes(viewIndex))!;
      await ensure(data.product==="mug"?design.pages:pair.map(i=>design.pages[i]));
      if(!alive)return;
      setProject(data);setIndex(viewIndex);setReady(true);
    }
    void open();
    return ()=>{alive=false};
  },[ensure,requested,seed,variant,bookLength]);
  useEffect(()=>{
    if(!ready)return;
    const visible=groups(product,design.pages)[group];
    void ensure(product==="mug"?design.pages:visible.map(i=>design.pages[i]));
  },[ready,design,group,product,ensure]);

  const pendingSave=useRef<(()=>void)|null>(null);
  useEffect(()=>{
    if(!ready)return;
    const save=()=>{
      if(pendingSave.current!==save)return;
      pendingSave.current=null;
      try{
        localStorage.setItem(key,JSON.stringify(project));
        localStorage.setItem(key+"-view",JSON.stringify({product,index:active}));
        setSaved("Saved locally");
      }catch{setSaved("Not saved");notify("Storage unavailable. Download before leaving.")}
    };
    pendingSave.current=save;
    const timer=setTimeout(save,220);
    return ()=>clearTimeout(timer);
  },[project,ready,product,active]);
  useEffect(()=>{
    const flush=()=>pendingSave.current?.();
    window.addEventListener("pagehide",flush);
    return ()=>{window.removeEventListener("pagehide",flush);flush()};
  },[]);
  useEffect(()=>{
    if(!message)return;
    const timer=setTimeout(()=>notify(""),4500);
    return ()=>clearTimeout(timer);
  },[message]);

  function edit(patch:Partial<Project>,field=""){
    const now=Date.now();
    if(patch.designs&&!field.endsWith("caption")){
      const captions=design.pages.map(p=>p.text).filter(t=>t.trim());
      patch.texts=Array.from(new Set([...project.texts,...captions]));
    }
    if(project.editing&&patch.cart&&!patch.cart.some(item=>item.itemId===editing)){
      patch={...patch,...project.editing.original,editing:undefined};
    }
    if(!field||field!==last.current.field||now-last.current.at>750)setPast([...past.slice(-39),project]);
    last.current={field,at:now};
    setSaved("Saving…");setFuture([]);setProject({...project,...patch});
  }
  function select(i:number,slotIndex=0){
    setIndex(i);setCell(slotIndex);setInline(false);setAngle(0);
  }
  function turn(delta:number){
    const next=position[group+delta];
    if(next)select(next[0]);
  }
  function switchTo(target:Spec){
    setTool("Designs");setInline(false);
    if(target.typeId===spec.typeId)return;
    select(0);setZoom(100);
    const previous=project.designs[target.product];
    const drafts={...project.drafts,[previous.typeId]:previous};
    const next=drafts[target.typeId]??adapt(previous,target);
    delete drafts[target.typeId];
    edit({product:target.product,drafts,designs:{...project.designs,[target.product]:next}});
    const hasPhotos=design.pages.some(p=>p.slots.some(s=>s.id&&!s.placeholder));
    notify(trayNotice(design,next)||(hasPhotos&&spec.height!==target.height?
      "Check the crop for this shape. Originals are in Photos.":""));
  }
  function configure(next:Design,field=""){
    edit({designs:{...project.designs,[product]:next}},field);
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
    configure({...design,pages:next,year},field);
  }
  function update(patch:Partial<Page>,i=active,field=""){
    const target=design.pages[i].pageId;
    pages(design.pages.map(p=>p.pageId===target?{...p,...patch}:p),field?target+field:"");
  }
  function crop(patch:Partial<Slot>){
    const target=current.slots[selected].slotId;
    update({slots:current.slots.map(s=>s.slotId===target?{...s,...patch,slotId:target,placeholder:false}:s)},active,"crop"+target);
  }
  function place(id:string,i=active,n=selected){
    if(!ids.includes(id))return;
    const target=design.pages[i].slots[n].slotId;
    update({slots:design.pages[i].slots.map(s=>s.slotId===target?{...slot(id),slotId:target}:s)},i);
    select(i,n);setTool("Photos");
    if(innerWidth<=700)document.querySelector(".mm-body")?.scrollTo({top:0});
  }
  function fill(){
    const result=autoFill(design,product,project.uploads.length?project.uploads:samples);
    if(!project.uploads.length){
      let sample=0;
      for(const p of result.pages)for(const [i,s] of p.slots.entries()){
        if(!s.id){p.slots[i]={...slot(samples[sample++%samples.length]),slotId:s.slotId};result.changed=true}
      }
    }
    if(result.changed)pages(result.pages);
    notify(result.remaining?result.remaining+" photos left. Choose a layout with more slots.":result.changed?"Empty slots filled.":"All available photos are already placed.");
  }
  function setLength(count:number){
    if(product!=="book"||count===price.units)return;
    configure(resizeBook(design,count));
    select(Math.min(active,count));
    if(count<price.units)notify("Extra pages are saved. Increase the page count to restore them.");
  }
  function addPages(){
    if(product==="book"){
      if(price.units>=maxPages)return;
      setLength(Math.min(maxPages,price.units+2));
    }else pages([...design.pages,page()]);
    select(design.pages.length);
  }
  async function upload(files:File[],replace=false){
    if(!files.length||busy)return;
    setBusy(true);
    const uploaded:string[]=[];
    try{
      const db=await library();
      try{
        for(const file of files.slice(0,Math.max(0,101-project.uploads.length))){
          try{uploaded.push(await db.add(file))}catch{/* Show one message after processing. */}
        }
      }finally{db.close()}

      if(uploaded.length){
        const uploads=[...uploaded,...project.uploads];
        const frame=current.slots[selected];
        if(replace||(variant||product==="mat"||product==="hat")&&(!frame.id||frame.placeholder)){
          const slots=current.slots.map(s=>s.slotId===frame.slotId?{...slot(uploaded[0]),contain:!!variant,slotId:s.slotId}:s);
          const pages=design.pages.map(p=>p===current?{...p,slots}:p);
          edit({uploads,designs:{...project.designs,[product]:{...design,pages}}});
          document.querySelector(".mm-body")?.scrollTo({top:0});
        }else edit({uploads});
      }
      if(uploaded.length<files.length)notify("Some photos were skipped. Use up to 101 JPEG, PNG or WebP files under 12 MB each.");
      return uploaded.length;
    }catch{notify("Enable browser storage to add photos.")}
    finally{setBusy(false)}
  }
  function editItem(item:Item){
    const {title,product,designs,drafts}=project;
    const original=project.editing?.original??{title,product,designs,drafts};
    edit({title:item.title,product:item.product,drafts:{},editing:{itemId:item.itemId,original},
      designs:{...initial().designs,[item.product]:copyDesign(item.design)}});
    setModal(null);select(0);setTool("Photos");setZoom(100);
  }
  function addCart(){
    if(stock.sold.includes(spec.typeId))return;
    const item={itemId:uid(),title:project.title.trim()||"Untitled project",design:copyDesign(design),product,quantity:1,unitPrice:price.price};
    const match=project.cart.findIndex(c=>editing?c.itemId===editing:
      c.title===item.title&&c.product===product&&signature(c.design)===signature(design));
    const cart=match<0?[...project.cart,item]:project.cart.map((c,i)=>i!==match?c:editing?
      {...item,itemId:c.itemId,quantity:c.quantity}:{...c,quantity:c.quantity+1});
    if(project.editing){
      edit({cart,...project.editing.original,editing:undefined});
      select(0);setTool("Photos");
    }else edit({cart});
    setModal("cart");
  }
  function completeOrder(){
    setPast([]);setFuture([]);setProject({...project,...project.editing?.original,editing:undefined,cart:[]});
  }
  const clear=useCallback(async()=>{
    if(!confirm("Clear this studio project, uploaded photos and demo cart on this browser?"))return;
    try{
      pendingSave.current=null;localStorage.removeItem(key);
      await new Promise<void>((resolve,reject)=>{
        const request=indexedDB.deleteDatabase("gather-maker-photos");
        request.onsuccess=()=>resolve();request.onerror=()=>reject(request.error);request.onblocked=()=>reject();
      });
      setProject(initial());setIndex(0);setCell(0);setTool("Photos");setInline(false);setPast([]);setFuture([]);
      reset();
    }catch{notify("Could not clear storage. Close other Gather tabs and retry.")}
  },[reset]);
  return {stock,money,spec,price,configure,hosted,ensure,editing,editItem,completeOrder,project,product,design,active,current,selected,group,position,ids,images,ready,saved,busy,tool,setTool,
    message,notify,inline,setInline,zoom,setZoom,angle,setAngle,modal,setModal,edit,select,turn,switchTo,
    history,canUndo:!!past.length,canRedo:!!future.length,pages,update,crop,place,fill,setLength,addPages,upload,addCart,clear};
}

export const Maker=createContext<ReturnType<typeof useProject>|null>(null);
export function useMaker(){return useContext(Maker)!}
