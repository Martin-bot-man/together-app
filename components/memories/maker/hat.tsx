import {useRef,type PointerEvent,type ReactNode} from "react";
import type {Spec} from "./catalog";
import type {Page} from "./model";

// Centre, nominal width, seam angle and printable bounds in the product photo.
const panels:Record<string,[number,number,number,number,number,number]>={
  "dad-front":[50,42,35,0,56,28],"dad-back":[50,43,23,0,40,17],
  "cap-front":[50,42,35,0,58,32],"cap-side":[66,50,24,7,37,24],"cap-back":[50,43,22,0,40,17],
  "trucker-front":[50,40,34,0,52,32],"trucker-side":[65,48,20,8,31,21],
  "bucket-front":[50,38,35,0,56,24],"bucket-back":[50,40,32,0,55,23],
  "beanie-front":[50,69,36,0,64,21],"visor-front":[50,39,37,0,62,16]
};
const clamp=(x:number,n:number)=>Math.max(-n,Math.min(n,x));
function placement(spec:Spec,index:number,p:Page){
  const shot=spec.typeId+"-"+spec.allowedZones[index].toLowerCase();
  const [cx,cy,base,slope,bw,bh]=panels[shot];
  const angle=p.patchAngle??0, radians=angle*Math.PI/180;
  const c=Math.abs(Math.cos(radians)),s=Math.abs(Math.sin(radians)),aspect=spec.height/1000;
  const wide=c+s*aspect,high=s+c*aspect;
  const width=Math.min(base*(p.patchSize??100)/100,bw/wide,bh/high);
  const dx=clamp(p.patchX??0,Math.max(0,(bw-width*wide)/2));
  const dy=clamp(p.patchY??0,Math.max(0,(bh-width*high)/2));
  const a=slope*Math.PI/180;
  return {shot,base,dx,dy,x:cx+dx*Math.cos(a)-dy*Math.sin(a),y:cy+dy*Math.cos(a)+dx*Math.sin(a),
    width,tilt:slope+angle,src:"/hats/"+shot+".webp"};
}

// Curve the artwork along the crown. Preserve transparency for direct prints.
export function fabric(art:HTMLCanvasElement,p:Page){
  const {width:w,height:h}=art;
  const flat=document.createElement("canvas");
  flat.width=w;flat.height=h;
  flat.getContext("2d")!.drawImage(art,0,0);
  const ctx=art.getContext("2d")!;
  ctx.save();ctx.resetTransform();ctx.clearRect(0,0,w,h);
  ctx.beginPath();
  if(p.finish==="oval")ctx.ellipse(w/2,h/2,w/2,h/2,0,0,2*Math.PI);
  else ctx.roundRect(0,0,w,h,p.finish==="print"?0:w*.065);
  ctx.clip();
  for(let x=0;x<w;x+=2){
    const t=x/w*2-1,source=(Math.asin(t*.65)/Math.asin(.65)+1)*w/2;
    const end=(Math.asin(Math.min(1,t+4/w)*.65)/Math.asin(.65)+1)*w/2;
    ctx.drawImage(flat,source,0,end-source,h,x,(t*t-.5)*h*.055,2,h*1.04);
  }
  ctx.globalCompositeOperation="source-atop";
  const shade=ctx.createLinearGradient(0,0,w,0);
  shade.addColorStop(0,"#27140040");shade.addColorStop(.42,"#ffffff10");shade.addColorStop(1,"#23160836");
  ctx.fillStyle=shade;ctx.fillRect(0,0,w,h);
  ctx.fillStyle="#ffffff17";
  for(let y=0;y<h;y+=4)ctx.fillRect(0,y,w,1);
  ctx.restore();
}

export async function hatPreview(spec:Spec,index:number,page:Page,art:HTMLCanvasElement,raised:boolean){
  const {src,x,y,width,tilt}=placement(spec,index,page);
  const photo=new Image();photo.src=src;await photo.decode();
  const result=document.createElement("canvas");
  result.width=result.height=1000;
  const ctx=result.getContext("2d")!;
  ctx.drawImage(photo,0,0,1000,1000);
  if(!page.text&&!page.mark&&!page.slots.some(s=>s.id))return result;
  const w=width*10,h=w*art.height/art.width;
  ctx.translate(x*10,y*10);ctx.rotate(tilt*Math.PI/180);
  fabric(art,page);
  ctx.beginPath();
  if(page.finish==="oval")ctx.ellipse(0,0,w/2,h/2,0,0,2*Math.PI);
  else ctx.roundRect(-w/2,-h/2,w,h,w*.065);
  if(page.finish!=="print"){
    ctx.shadowColor="#21160899";ctx.shadowBlur=raised?9:4;ctx.shadowOffsetY=raised?6:2;
    ctx.fill();ctx.shadowColor="transparent";ctx.clip();
  }
  ctx.drawImage(art,-w/2,-h/2,w,h);
  if(page.finish!=="print"){
    ctx.strokeStyle="#f3e6ce";ctx.lineWidth=w*(raised ? .07 : .035);ctx.stroke();
  }
  return result;
}

type Props={spec:Spec;index:number;page:Page;children:ReactNode;large?:boolean;
  change?:(patch:Partial<Page>)=>void};
export function HatView({spec,index,children,page,large,change}:Props){
  const drag=useRef<{id:number;x:number;y:number;dx:number;dy:number;size:number;unit:number;resize:boolean}|null>(null);
  const moved=useRef(false);
  if(spec.product!=="hat")return children;
  const {shot,x,y,width,base,dx,dy,tilt,src}=placement(spec,index,page);
  const blank=!change&&!page.text&&!page.mark&&!page.slots.some(s=>s.id);
  function down(e:PointerEvent<HTMLDivElement>){
    if(!change||!e.isPrimary||e.button!==0||e.target instanceof HTMLTextAreaElement)return;
    const el=e.currentTarget;
    const resize=(e.target as Element).closest(".mm-handle")!==null;
    moved.current=false;
    drag.current={id:e.pointerId,x:e.clientX,y:e.clientY,dx,dy,size:width,unit:el.parentElement!.getBoundingClientRect().width/100,resize};
    (e.target as Element).setPointerCapture(e.pointerId);
  }
  function move(e:PointerEvent<HTMLDivElement>){
    const d=drag.current;
    if(!change||!d||d.id!==e.pointerId)return;
    const mx=e.clientX-d.x,my=e.clientY-d.y;
    if(!moved.current&&Math.hypot(mx,my)<3)return;
    moved.current=true;
    if(d.resize)change({patchSize:Math.max(45,Math.min(155,Math.round((d.size+2*mx/d.unit)*100/base)))});
    else{
      const pos=placement(spec,index,{...page,patchX:d.dx+mx/d.unit,patchY:d.dy+my/d.unit});
      change({patchX:pos.dx,patchY:pos.dy});
    }
  }
  return <div className="mm-hat" data-shot={shot}>
    {/* eslint-disable-next-line @next/next/no-img-element -- Static product assets also serve the standalone app. */}
    <img alt={spec.label+" · "+spec.allowedZones[index]} src={src} loading={large?"eager":"lazy"} draggable={false}/>
    <div className="mm-patch" hidden={blank} data-finish={page.finish||"patch"} data-edit={!!change}
      onPointerDown={down} onPointerMove={move} onLostPointerCapture={()=>drag.current=null}
      onClickCapture={e=>{if(moved.current&&e.detail){e.stopPropagation();moved.current=false}}}
      style={{left:x+"%",top:y+"%",width:width+"%",transform:"translate(-50%,-50%) rotate("+tilt+"deg)"}}>
      {children}
      {change&&<span className="mm-handle" aria-hidden="true">↘</span>}
    </div>
  </div>;
}
