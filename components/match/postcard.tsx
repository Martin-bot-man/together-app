/* eslint-disable @next/next/no-img-element */
import {useEffect,useState} from "react";
import {Download,Share2} from "lucide-react";
import {names,photo,type Game} from "./data";
import s from "./match.module.css";

async function makeCard(hosted:boolean,i:number,caption:string) {
  const image=new Image();
  image.src=photo(hosted,i);
  await image.decode();
  const canvas=document.createElement("canvas");
  canvas.width=1080;canvas.height=1350;
  const ctx=canvas.getContext("2d")!;
  const scale=Math.max(1080/image.width,1350/image.height);
  const w=image.width*scale,h=image.height*scale;
  ctx.drawImage(image,(1080-w)/2,(1350-h)/2,w,h);
  const gradient=ctx.createLinearGradient(0,0,0,1350);
  gradient.addColorStop(0,"#06282391");gradient.addColorStop(.38,"#06282300");
  gradient.addColorStop(.9,"#062823ed");gradient.addColorStop(1,"#062823");
  ctx.fillStyle=gradient;ctx.fillRect(0,0,1080,1350);
  ctx.fillStyle="white";ctx.font="bold 68px Arial";ctx.fillText("gather.",64,110);
  ctx.font="bold 32px Arial";ctx.fillText("TRIP MATCH",790,98);
  ctx.font="bold 38px Arial";ctx.fillStyle="#f3cf88";ctx.fillText(caption,64,925);
  ctx.fillStyle="white";ctx.font="140px Georgia";ctx.fillText(names[i],60,1080,960);
  ctx.font="38px Arial";ctx.fillText(i===3?"Spain":"Kenya",66,1150);
  ctx.font="26px Arial";ctx.fillText(location.host,66,1240);
  if(i===1){
    ctx.font="20px Arial";
    ctx.fillText("Daniel Case · Nairobi skyline from Gem Hotel · cropped · CC BY-SA 4.0",66,1282);
    ctx.fillText("commons.wikimedia.org/wiki/File:Nairobi_skyline_from_Gem_Hotel.jpg",66,1310);
  }
  const blob=await new Promise<Blob|null>(resolve=>canvas.toBlob(resolve,"image/jpeg",.93));
  if(!blob)throw Error();
  return new File([blob],"Gather-"+names[i]+".jpg",{type:blob.type});
}

export function Postcard({hosted,game,solo,index}:{hosted:boolean;game:Game;solo:boolean;index:number}){
  const [file,setFile]=useState<File>();
  const [url,setUrl]=useState("");
  const [note,setNote]=useState("");
  const caption=solo?"ON MY WISHLIST":game.likes+" OF "+game.seats+" LIKED THIS";
  useEffect(()=>{
    let active=true, src="";
    makeCard(hosted,index,caption).then(result=>{
      if(active){src=URL.createObjectURL(result);setFile(result);setUrl(src)}
    }).catch(()=>{if(active)setNote("Couldn’t prepare the postcard. Try reopening it.")});
    return ()=>{active=false; if(src)URL.revokeObjectURL(src)};
  },[hosted,index,caption]);
  return <div className={s.pad}>
    <h2>Your postcard</h2>
    {url && <img src={url} className={s.postcard} alt={names[index]+" · "+caption}/>}
    {file ? <div className={s.actions}>
      <a className={s.primary} href={url} download={file.name}><Download/> Download</a>
      {navigator.canShare?.({files:[file]}) && <button onClick={async()=>{
        try{await navigator.share({files:[file],title:"Gather · Trip Match"})}catch{setNote("Sharing cancelled. You can still download the card.")}
      }}><Share2/> Share</button>}
    </div>:!note && <p>Creating your postcard…</p>}
    <p role="status" className={s.note}>{note || "Share this image anywhere. It contains no invitation or player names."}</p>
  </div>;
}
