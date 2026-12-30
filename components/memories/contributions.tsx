import {Brand} from "../brand";
import {useState} from "react";
import {localPhoto} from "./art";
import {useMaker} from "./maker/project";

async function request(action:string,data:object={}){
  const response=await fetch("/api/collection",{method:"POST",headers:{"Content-Type":"application/json","X-Gather-Collection":"1"},body:JSON.stringify({action,...data})});
  if(!response.ok)throw Error(response.status===429?"Collection capacity reached. Try later.":"Collection unavailable or expired.");
  return response.json();
}

export function Guest({invite,close}:{invite:string;close:()=>void}){
  const [status,setStatus]=useState("");
  const [busy,setBusy]=useState(false);
  async function send(file:File){
    setBusy(true);setStatus("Sending…");
    try{
      const {image}=await localPhoto(file);
      const c=document.createElement("canvas"),ratio=Math.min(1,1200/Math.max(image.width,image.height));
      c.width=Math.max(1,Math.round(image.width*ratio));c.height=Math.max(1,Math.round(image.height*ratio));
      c.getContext("2d")!.drawImage(image,0,0,c.width,c.height);
      await request("send",{key:invite,photo:c.toDataURL("image/jpeg",.78)});
      setStatus("Sent to the organiser. You can add another.");
    }catch{setStatus("Could not send. Check your invite or try a smaller JPEG, PNG or WebP.")}
    finally{setBusy(false)}
  }
  return <section><Brand/><h2>Share a memory</h2>
    <p>Choosing a photo sends a resized copy to the organiser. They can save and print it. The temporary inbox expires after an hour or a server restart.</p>
    <input type="file" aria-label="Send a photo" accept="image/png,image/jpeg,image/webp" disabled={busy} onChange={e=>{const file=e.target.files?.[0];if(file)void send(file);e.target.value=""}}/>
    <p role="status">{status}</p><button onClick={close}>Visit Gather</button></section>;
}

type Invite={key:string;owner:string};
export function Contributions(){
  const m=useMaker();
  const [invite,setInvite]=useState<Invite|undefined>(()=>{
    try{return JSON.parse(sessionStorage.getItem("gather-inbox")||"null")}catch{return undefined}
  });
  const [status,setStatus]=useState("");
  const [pending,setPending]=useState(false);
  const link=invite?location.origin+"/#give="+invite.key:"";
  async function run(action:"create"|"close"|"list"){
    setPending(true);setStatus("");
    try{
      const result=await request(action,invite);
      if(action==="list"){
        const photos:[string,string][]=result.photos;
        const files:File[]=[];
        const keys:string[]=[];
        for(const [id,url] of photos){
          if(sessionStorage.getItem(id)||files.length>=101-m.project.uploads.length)continue;
          const blob=Uint8Array.from(atob(url.split(",")[1]),c=>c.charCodeAt(0));
          files.push(new File([blob],"memory.jpg",{type:"image/jpeg"}));keys.push(id);
        }
        if(files.length){
          const saved=await m.upload(files);
          if(saved===files.length)keys.forEach(id=>sessionStorage.setItem(id,"1"));
          setStatus("Imported "+(saved||0)+" photos.");
        }else setStatus(m.project.uploads.length>=101?"Your tray is full.":"No new photos yet.");
      }else{
        const next=action==="create"?result:null;
        sessionStorage.setItem("gather-inbox",JSON.stringify(next));setInvite(next);
      }
    }catch{
      setStatus("Inbox unavailable or expired. Try a new invite.");
      if(action==="close"){sessionStorage.removeItem("gather-inbox");setInvite(undefined)}
    }finally{setPending(false)}
  }
  return <details className="mm-extra"><summary>Gather together</summary>
    <p>Anyone with this link can send photos for one hour. Only this tab can collect them. Import before the server restarts. Use a shared HTTPS address for remote guests.</p>
    <fieldset disabled={pending}>{invite?<>
      <input readOnly aria-label="Contribution link" value={link} onFocus={e=>e.target.select()}/>
      <a href={"https://wa.me/?text="+encodeURIComponent("Add a photo to our Gather gift "+link)} target="_blank" rel="noreferrer">Invite via WhatsApp</a>
      <button onClick={()=>run("list")}>Import new photos</button>
      <button onClick={()=>run("close")}>Close inbox</button>
    </>:<button onClick={()=>run("create")}>Create invite link</button>}</fieldset>
    <p role="status">{status}</p>
  </details>;
}
