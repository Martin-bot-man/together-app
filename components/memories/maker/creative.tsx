import {useState} from "react";
import {resizeBook,page,slot} from "./model";
import {useMaker} from "./project";
import {Contributions} from "../contributions";

// Remove only the background connected to the edges, preserving enclosed whites.
function clearBackdrop(data:Uint8ClampedArray,w:number,h:number){
  const visited=new Uint8Array(w*h),queue=new Uint32Array(w*h);
  let head=0,tail=0;
  const [r,g,b]=data;
  function visit(n:number){
    if(visited[n])return;
    visited[n]=1;
    const i=n*4;
    const diff=Math.max(Math.abs(data[i]-r),Math.abs(data[i+1]-g),Math.abs(data[i+2]-b));
    if(diff>62)return;
    data[i+3]*=Math.max(0,(diff-32)/30);
    queue[tail++]=n;
  }
  for(let x=0;x<w;x++){visit(x);visit((h-1)*w+x)}
  for(let y=0;y<h;y++){visit(y*w);visit((y+1)*w-1)}
  while(head<tail){
    const n=queue[head++];
    if(n%w)visit(n-1);
    if(n%w<w-1)visit(n+1);
    if(n>=w)visit(n-w);
    if(n+w<w*h)visit(n+w);
  }
}

function effect(image:HTMLImageElement,mode:string){
  const canvas=document.createElement("canvas");
  const w=canvas.width=image.naturalWidth,h=canvas.height=image.naturalHeight;
  const ctx=canvas.getContext("2d")!;
  ctx.drawImage(image,0,0);
  const pixels=ctx.getImageData(0,0,w,h),d=pixels.data;
  const gray=(i:number)=>(d[i]*3+d[i+1]*6+d[i+2])/10;
  if(mode==="Remove backdrop")clearBackdrop(d,w,h);
  else for(let i=0;i<d.length;i+=4){
    const tone=gray(i);
    if(mode==="Ink"){
      d[i+3]*=Math.min(1,Math.max(0,(225-tone)/110));
      d[i]=d[i+1]=d[i+2]=32;
    }else if(mode==="Outline"){
      const edge=Math.abs(tone-gray(Math.min(i+4,d.length-4)))+Math.abs(tone-gray(Math.min(i+w*4,d.length-4)));
      d[i+3]*=Math.min(1,edge/38);d[i]=d[i+1]=d[i+2]=28;
    }else if(mode==="Cut out white"){
      d[i+3]*=Math.min(1,Math.max(0,(248-Math.min(d[i],d[i+1],d[i+2]))/40));
    }else{
      const thread=1+.16*Math.sin((i/4%w+Math.floor(i/4/w))*1.2);
      for(let j=i;j<i+3;j++)d[j]=Math.round(d[j]/40)*40*thread;
    }
  }
  ctx.putImageData(pixels,0,0);
  return new Promise<File>((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(new File([blob],"effect.png",{type:"image/png"})):reject(),"image/png"));
}

export function Creative(){
  const m=useMaker();
  const image=m.images[m.current.slots[m.selected].id];
  const ids=m.project.uploads.length?m.project.uploads:m.ids;
  const [url,setUrl]=useState("");
  function qr(){
    try{
      const link=new URL(url);
      if(link.protocol!=="https:"||link.href.length>240||link.username||link.password)throw Error();
      m.update({memoryLink:link.href});setUrl("");
    }catch{m.notify("Use an HTTPS media link up to 240 characters.")}
  }
  function compose(count:number){
    const pages=[page([ids[0]],m.project.title)];
    for(let i=1;i<ids.length;i+=count){
      const group=ids.slice(i,i+count);
      if(group.length===3)group.push("");
      pages.push(page(group));
    }
    if(m.design.fixedLength){
      if(pages.length>m.design.pages.length){m.notify("Choose more pages or a denser layout to fit your photos.");return}
      m.configure({...resizeBook({...m.design,pages,savedPages:[]},m.price.units),savedPages:m.design.savedPages});
    }else{
      if(pages.length%2===0)pages.push(page());
      m.pages(pages);
    }
    m.select(0);m.notify("New book ready. Undo restores your previous pages.");
  }
  return <>
    <details className="mm-extra"><summary>Creative tools</summary>
      {m.product==="book"&&<>
        <p>Build a new book from your tray. Replaces all pages. Undo to restore.</p>
        {["One per page","Pairs","Collage"].map((name,i)=><button key={name} disabled={ids.length<2} onClick={()=>compose(2**i)}>{name}</button>)}
        <p>Living memories · Anyone scanning this QR can open the link. Check your audio or video sharing settings.</p>
        <input aria-label="Memory link" placeholder="https://…" type="url" value={url} onChange={e=>setUrl(e.target.value)}/>
        <button onClick={qr}>Add QR to page</button>
        {m.current.memoryLink&&<button onClick={()=>m.update({memoryLink:undefined})}>Remove QR</button>}
      </>}
      <p>Use the first two photos in your tray for a side-by-side story.</p>
      <button disabled={ids.length<2} onClick={()=>m.update({slots:ids.slice(0,2).map(id=>slot(id)),text:"Then & Now"})}>Then & Now</button>
      <button onClick={()=>{
        const options=[["#fffaf1","#412c20","Inset"],["#222222","#ffffff","Double"],["#e5ede7","#163a30","None"]] as const;
        const [bg,color,border]=options[(options.findIndex(o=>o[0]===m.current.bg)+1)%3];
        m.update({bg,color,border});
      }}>Surprise me</button>
      {image&&<>
        <p>Use Ink on handwriting photographed on white paper. Remove backdrop works best on a plain background. Effects create a copy. Try direct print for transparent caps.</p>
        <button onClick={()=>m.crop({brightness:110,saturation:65,contrast:85})}>Vintage</button>
        {["Ink","Outline","Remove backdrop","Cut out white","Thread texture"].map(name=><button key={name} onClick={async()=>{
          try{await m.upload([await effect(image,name)],true)}
          catch{m.notify("Could not create this effect. Try another photo.")}
        }}>{name}</button>)}
      </>}
    </details>
    <Contributions/>
  </>;
}
