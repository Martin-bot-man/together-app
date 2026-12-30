import {lookup,type Material} from "./maker/catalog";
export const months=["January","February","March","April","May","June","July","August","September","October","November","December"];
export const products=["Photobook","Calendar","Mug","Towel","Mat"] as const;
export type Product=typeof products[number];
export const fonts={Classic:"Georgia, serif",Modern:"Arial, sans-serif",Typewriter:"monospace",Handwritten:"cursive"};
export type Story={text:string;font:keyof typeof fonts;ink:string;size:number};
export const defaults:Story={text:"",font:"Classic",ink:"#173f38",size:43};

function layout(ctx:CanvasRenderingContext2D,story:Story,maxHeight:number){
  let size=story.size;
  let lines:string[]=[];
  for(;size>=12;size--){
    ctx.font=size+"px "+fonts[story.font];
    lines=[];
    for(const paragraph of story.text.split("\n")){
      let line="";
      for(const part of paragraph.split(/(\s+)/)){
        if(line && ctx.measureText(line+part).width>850){
          lines.push(line.trimEnd());
          line="";
        }
        for(const char of part){
          if(ctx.measureText(line+char).width>850){lines.push(line);line=""}
          line+=char;
        }
      }
      lines.push(line.trimEnd());
    }
    if(lines.length*size*1.22<=maxHeight)break;
  }
  const step=Math.min(size*1.22,maxHeight/lines.length);
  return {lines,step,height:Math.ceil(step*lines.length)+40};
}
export type Frame={story?:Story;image:HTMLImageElement; caption:string; zoom:number; x:number; y:number};
export function frame(image:HTMLImageElement):Frame{
  return {image,caption:"",zoom:1,x:50,y:50};
}
export async function localPhoto(file:File){
  if(!["image/jpeg","image/png","image/webp"].includes(file.type)||file.size>12*1024*1024)throw Error();
  const url=URL.createObjectURL(file);
  try{
    const source=new Image();
    source.src=url;
    await source.decode();
    if(source.naturalHeight*source.naturalWidth>50000000)throw Error();
    // Re-encode pixels only. Keep metadata and original filenames out of the project.
    const ratio=Math.min(1,1600/Math.max(source.naturalWidth,source.naturalHeight));
    const c=document.createElement("canvas");
    c.width=Math.max(1,Math.round(source.naturalWidth*ratio));
    c.height=Math.max(1,Math.round(source.naturalHeight*ratio));
    const ctx=c.getContext("2d")!;

    ctx.drawImage(source,0,0,c.width,c.height);
    const image=new Image();
    image.src=c.toDataURL(file.type==="image/jpeg"?"image/jpeg":"image/webp",.92);
    await image.decode();
    return frame(image);
  }finally{URL.revokeObjectURL(url)}
}

export function artwork(c:HTMLCanvasElement,item:Frame,product:Product,text:string,color:string,year=2027,month=0,material:Material="coir"){
  const {image,zoom,x,y}=item;
  const [w,h]={Photobook:[1000,1200],Calendar:[1000,1200],Mug:[1000,880],Towel:[800,1440],Mat:[1440,Math.round(1.44*lookup(material).height)]}[product];
  c.width=w;c.height=h;
  const ctx=c.getContext("2d")!;
  ctx.fillStyle=color;ctx.fillRect(0,0,w,h);
  const pad=product==="Mug"?0:Math.round(w*.04);
  const story=(product==="Photobook"||product==="Calendar")?item.story:undefined;
  const block=story?.text.trim()?layout(ctx,story,product==="Calendar"?245:510):undefined;
  const cw=w-2*pad,ch=(product==="Calendar"?495:h-pad*2-(text?Math.round(h*.14):0))-(block?.height||0);
  const scale=Math.max(cw/image.naturalWidth,ch/image.naturalHeight)*zoom;
  const sw=cw/scale,sh=ch/scale;
  ctx.drawImage(image,(image.naturalWidth-sw)*x/100,(image.naturalHeight-sh)*y/100,sw,sh,pad,pad,cw,ch);
  if(block&&story){
    const top=pad+ch;
    const rgb=parseInt(story.ink.slice(1),16);
    const brightness=((rgb>>16)*299+((rgb>>8)&255)*587+(rgb&255)*114)/1000;
    ctx.fillStyle=brightness>145?"#132622":"#fffcf3";
    ctx.fillRect(pad,top,cw,block.height);
    ctx.fillStyle=story.ink;
    ctx.textBaseline="middle";
    block.lines.forEach((line,i)=>ctx.fillText(line,74,top+20+(i+.5)*block.step,850));
    ctx.textBaseline="alphabetic";
  }
  if(product==="Calendar"){
    ctx.fillStyle="#fffcf3";
    ctx.fillRect(0,575,w,h-575);
    ctx.fillStyle=color;
    ctx.font="58px Georgia";
    ctx.fillText(months[month]+" "+year,52,651);
    ctx.font="italic 32px Georgia";
    ctx.textAlign="right";
    ctx.fillText(text,948,648,355);
    ctx.textAlign="center";ctx.font="bold 24px Arial";
    ["MON","TUE","WED","THU","FRI","SAT","SUN"].forEach((day,i)=>ctx.fillText(day,107+131*i,725));
    ctx.fillRect(52,748,896,2);
    const offset=(new Date(Date.UTC(year,month,1)).getUTCDay()+6)%7;
    const days=new Date(Date.UTC(year,month+1,0)).getUTCDate();
    ctx.font="36px Georgia";
    for(let day=1;day<=days;day++){
      const cell=offset+day-1;
      ctx.fillStyle=cell%7<5?color:"#a54529";
      ctx.fillText(String(day),107+131*(cell%7),803+69*Math.floor(cell/7));
    }
    return;
  }
  ctx.fillStyle="#fffdf3";ctx.font="italic "+Math.min(w*.09,h*.085)+"px Georgia";
  ctx.textAlign="center";ctx.textBaseline="middle";
  if(text)ctx.fillText(text,w/2,(pad+ch+(block?.height||0)+h)/2,w*.9);
}
export function jpeg(c:HTMLCanvasElement){
  return new Promise<Blob>((resolve,reject)=>c.toBlob(b=>b?resolve(b):reject(Error()),"image/jpeg",.92));
}

// A raster-only PDF. User text is painted into each JPEG, never parsed as PDF syntax.
export async function book(frames:Frame[],title:string,color:string,year?:number){
  return pagePDF(frames.length,(canvas,i)=>{
    const item=frames[i];
    if(year)artwork(canvas,item,"Calendar",title,color,year,i);
    else artwork(canvas,item,"Photobook",i===0?title:item.caption,color);
  });
}

export async function pagePDF(count:number,paint:(canvas:HTMLCanvasElement,index:number)=>void){
  const parts:BlobPart[]=[];
  const offsets=[0];
  let size=0;
  function put(piece:string|Blob){
    parts.push(piece);size+=typeof piece==="string"?piece.length:piece.size;
  }
  function object(id:number){
    offsets[id]=size;put(id+" 0 obj\n");
  }
  put("%PDF-1.4\n");
  object(1);put("<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");
  object(2);put("<< /Type /Pages /Count "+count+" /Kids ["+Array.from({length:count}).map((_,i)=>(3+i*3)+" 0 R").join(" ")+"] >>\nendobj\n");
  const canvas=document.createElement("canvas");
  for(let i=0;i<count;i++){
    paint(canvas,i);
    const data=await jpeg(canvas);
    const id=3+i*3;
    object(id);
    put("<< /Type /Page /Parent 2 0 R /MediaBox [0 0 500 "+canvas.height/2+"] /Resources << /XObject << /Photo "+(id+1)+" 0 R >> >> /Contents "+(id+2)+" 0 R >>\nendobj\n");
    object(id+1);
    put("<< /Type /XObject /Subtype /Image /Width 1000 /Height "+canvas.height+" /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length "+data.size+" >>\nstream\n");
    put(data);put("\nendstream\nendobj\n");
    const draw="q 500 0 0 "+canvas.height/2+" 0 0 cm /Photo Do Q\n";
    object(id+2);put("<< /Length "+draw.length+" >>\nstream\n"+draw+"endstream\nendobj\n");
  }
  const start=size;
  put("xref\n0 "+offsets.length+"\n0000000000 65535 f \n");
  for(const n of offsets.slice(1))put(String(n).padStart(10,"0")+" 00000 n \n");
  put("trailer\n<< /Size "+offsets.length+" /Root 1 0 R >>\nstartxref\n"+start+"\n%%EOF");
  return new Blob(parts,{type:"application/pdf"});
}

// Map the front print onto a cylindrical surface. Keep the flat export separate.
export function mugPreview(canvas:HTMLCanvasElement,flat:HTMLCanvasElement,angle:number){
  canvas.width=500;canvas.height=440;
  const ctx=canvas.getContext("2d")!;
  ctx.fillStyle="#faf6e8";ctx.fillRect(0,0,500,440);
  for(let x=0;x<500;x++){
    const theta=Math.asin((x+.5)/250-1);
    const u=.5+(theta-angle*Math.PI/180)/Math.PI;
    if(u<0||u>=1)continue;
    const edge=1-Math.cos(theta);
    ctx.drawImage(flat,Math.floor(998*u),0,2,880,x,24-21*edge,1,410-15*edge);
  }
}
