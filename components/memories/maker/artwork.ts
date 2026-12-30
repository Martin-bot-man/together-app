import {months} from "../art";
import {fonts,type Images,type Page} from "./model";

import {lookup,type TypeId} from "./catalog";
export function layout(p:Page,id:TypeId){
  const {height:h,product}=lookup(id), calendar=product==="calendar";
  const margin=p.border==="None"?0:45;
  const gap=12;
  const textHeight=p.text?Math.min((calendar?bannerHeight(id):h-2*margin)*.6,calendar?220:390,Math.max(120,Math.ceil(p.text.length/(1540/p.size)+p.text.split("\n").length-1)*p.size*1.25+40)):0;
  const bottom=calendar?bannerHeight(id):h-margin;
  const rows=p.slots.length===4?2:1,cols=p.slots.length>1?2:1;
  const width=(1000-2*margin-gap*(cols-1))/cols;
  const size=(bottom-margin-textHeight-gap*(rows-1))/rows;
  const boxes=p.slots.map((_,i)=>({x:margin+i%cols*(width+gap),y:margin+Math.floor(i/cols)*(size+gap),width,height:size}));
  return {boxes,text:{x:margin,y:bottom-textHeight,width:1000-margin*2,height:textHeight}};
}
export function render(canvas:HTMLCanvasElement,p:Page,id:TypeId,images:Images,year:number,monthIndex:number,scale=1){
  const {height:h,product}=lookup(id);
  canvas.width=Math.round(1000*scale);canvas.height=Math.round(h*scale);
  const ctx=canvas.getContext("2d")!;
  ctx.scale(scale,scale);
  const [first,second]=p.bg.split("/");
  const gradient=ctx.createLinearGradient(0,0,1000,h);
  gradient.addColorStop(0,first);gradient.addColorStop(1,second||first);
  if(product!=="hat"||p.finish!=="print"){ctx.fillStyle=gradient;ctx.fillRect(0,0,1000,h)}
  const {boxes,text}=layout(p,id);
  boxes.forEach((box,i)=>{
    const slot=p.slots[i], img=images[slot.id];
    if(!img?.naturalWidth)return;
    const angle=(slot.rotation||0)*Math.PI/180;
    const cos=Math.abs(Math.cos(angle)),sin=Math.abs(Math.sin(angle));
    const width=box.width*cos+box.height*sin,height=box.width*sin+box.height*cos;
    const fit=Math.max(width/img.naturalWidth,height/img.naturalHeight)*slot.zoom;
    const w=img.naturalWidth*fit,h=img.naturalHeight*fit;
    ctx.save();
    ctx.beginPath();ctx.rect(box.x,box.y,box.width,box.height);ctx.clip();
    ctx.translate(box.x+box.width/2,box.y+box.height/2);
    ctx.rotate(angle);
    if(slot.mirror)ctx.scale(-1,1);
    ctx.filter="brightness("+(slot.brightness??100)+"%) contrast("+(slot.contrast??100)+"%) saturate("+(slot.saturation??100)+"%)";
    ctx.drawImage(img,-width/2-(w-width)*slot.x/100,-height/2-(h-height)*slot.y/100,w,h);
    ctx.restore();
  });
  ctx.fillStyle=p.color;
  if(p.text){
    let lines:string[]=[],size=p.size;
    for(;size>8;size-=2){
      ctx.font=size+"px "+fonts[p.font];
      lines=[];
      for(const para of p.text.split("\n")){
        let line="";
        for(const word of para.split(/(\s+)/)){
          if(line&&ctx.measureText(line+word).width>text.width-52){lines.push(line.trimEnd());line=""}
          for(const char of word){
            if(ctx.measureText(line+char).width>text.width-52){lines.push(line);line=""}
            line+=char;
          }
        }
        lines.push(line.trimEnd());
      }
      if(lines.length*size*1.18<text.height-12)break;
    }
    ctx.textAlign=p.align;ctx.textBaseline="middle";
    const x=p.align==="left"?text.x+26:p.align==="right"?974-text.x:500;
    lines.forEach((line,i)=>ctx.fillText(line,x,text.y+text.height/2+(i-(lines.length-1)/2)*size*1.18,text.width-52));
  }
  if(product==="calendar"){
    const top=bannerHeight(id);
    const poster=id==="poster";
    for(let n=0;n<(poster?12:1);n++){
      const index=poster?n:monthIndex;
      ctx.save();
      ctx.translate(poster?n%3*320+20:0,top+(poster?Math.floor(n/3)*(h-top)/4:0));
      ctx.scale(poster ? .32 : 1,(h-top)/(poster?2440:610));
      ctx.translate(0,-590);
      ctx.textAlign="center";ctx.textBaseline="middle";
      ctx.font="52px Georgia";ctx.fillText(months[index%12]+" "+(year+Math.floor(index/12)),500,651);
      ctx.font="bold 24px Arial";
      ["MON","TUE","WED","THU","FRI","SAT","SUN"].forEach((day,i)=>ctx.fillText(day,110+130*i,722));
      const offset=(new Date(Date.UTC(year,index,1)).getUTCDay()+6)%7;
      const days=new Date(Date.UTC(year,index+1,0)).getUTCDate();
      ctx.font="36px Georgia";
      for(let d=1;d<=days;d++){
        const cell=offset+d-1;
        ctx.fillText(String(d),110+130*(cell%7),795+65*Math.floor(cell/7));
      }
      ctx.restore();
    }
  }
  if(p.border==="Double"){
    ctx.strokeStyle=p.color;ctx.lineWidth=3;
    for(const margin of [16,28])ctx.strokeRect(margin,margin,1000-2*margin,h-2*margin);
  }
  if(p.mark){
    ctx.fillStyle=gradient;ctx.beginPath();ctx.arc(853,142,68,0,Math.PI*2);ctx.fill();
    ctx.fillStyle=p.color;ctx.font="76px Georgia";ctx.textBaseline="middle";ctx.textAlign="center";
    ctx.fillText(p.mark,853,145);
  }
}

function bannerHeight(id:TypeId){return id==="desk"?330:id==="poster"?480:id==="fridge"?800:590}
