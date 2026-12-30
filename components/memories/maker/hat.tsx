import type {ReactNode} from "react";
import type {Spec} from "./catalog";

// Centre and width of the printable patch as percentages of each studio shot.
const patches:Record<string,[number,number,number,number]>={
  "dad-front":[50,42,35,0],"dad-back":[50,44,23,0],
  "cap-front":[50,42,35,0],"cap-side":[66,50,24,7],"cap-back":[50,43,22,0],
  "trucker-front":[50,40,34,0],"trucker-side":[65,48,20,8],
  "bucket-front":[50,38,35,0],"bucket-back":[50,40,32,0],
  "beanie-front":[50,69,36,0],"visor-front":[50,39,37,0]
};

function placement(spec:Spec,index:number){
  const shot=spec.typeId+"-"+spec.allowedZones[index].toLowerCase();
  const [x,y,width,tilt]=patches[shot];
  return {shot,x,y,width,tilt,src:"/hats/"+shot+".webp"};
}

// Use the same panel coordinates for the downloadable product preview.
export async function hatPreview(spec:Spec,index:number,artwork:HTMLCanvasElement,blank:boolean,raised:boolean){
  const {src,x,y,width,tilt}=placement(spec,index);
  const photo=new Image();
  photo.src=src;
  await photo.decode();
  const result=document.createElement("canvas");
  result.width=result.height=1000;
  const ctx=result.getContext("2d")!;
  ctx.drawImage(photo,0,0,1000,1000);
  if(blank)return result;
  const w=width*10,h=w*artwork.height/artwork.width;
  ctx.translate(x*10,y*10);
  ctx.rotate(tilt*Math.PI/180);
  ctx.beginPath();
  ctx.roundRect(-w/2,-h/2,w,h,w*.065);
  ctx.shadowColor="#21160899";ctx.shadowBlur=raised?9:4;ctx.shadowOffsetY=raised?6:2;
  ctx.fill();
  ctx.shadowColor="transparent";
  ctx.clip();
  ctx.drawImage(artwork,-w/2,-h/2,w,h);
  ctx.strokeStyle="#f3e6ce";ctx.lineWidth=w*(raised ? .07 : .035);
  ctx.stroke();
  return result;
}

export function HatView({spec,index,children,blank=false,large=false}:{
  spec:Spec;index:number;children:ReactNode;blank?:boolean;large?:boolean
}){
  if(spec.product!=="hat")return children;
  const {shot,x,y,width,tilt,src}=placement(spec,index);
  return <div className="mm-hat" data-shot={shot}>
    {/* eslint-disable-next-line @next/next/no-img-element -- The same static shots serve the standalone studio. */}
    <img alt={spec.label+" · "+spec.allowedZones[index]} src={src} loading={large?"eager":"lazy"} draggable={false}/>
    {!blank&&<div className="mm-patch" style={{left:x+"%",top:y+"%",width:width+"%",transform:"translate(-50%,-50%) rotate("+tilt+"deg)"}}>
      {children}
    </div>}
  </div>;
}
