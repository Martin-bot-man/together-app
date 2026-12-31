"use client";
import {useEffect,useRef,useState} from "react";
import {BookOpen} from "lucide-react";
import s from "./install.module.css";

type InstallEvent=Event&{
  prompt:()=>Promise<void>;
  userChoice:Promise<{outcome:"accepted"|"dismissed"}>;
};
const dismissed="gather-install-dismissed";
export default function Install(){
  const native=useRef<InstallEvent|null>(null);
  const [mode,setMode]=useState<"hidden"|"ask"|"later"|"help"|"busy">("hidden");
  const [hint,setHint]=useState("");
  useEffect(()=>{
    const standalone=matchMedia("(display-mode: standalone)");
    const ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1);
    if(standalone.matches||(navigator as Navigator&{standalone?:boolean}).standalone)return;
    const setup=setTimeout(()=>{
      setHint(!window.isSecureContext?"Open Gather over HTTPS in your browser to install it.":
        ios?"Open Gather in Safari. Tap Share, choose Add to Home Screen, then tap Add.":
        "Open Gather in Chrome or Edge. In the browser menu, choose Install app or Add to Home screen. If neither appears, check whether Gather is already installed.");
      let later=false;
      try{later=localStorage.getItem(dismissed)==="yes"}catch{/* Storage is optional. */}
      setMode(later?"later":"ask");
    },0);
    function ready(event:Event){
      event.preventDefault();
      native.current=event as InstallEvent;
    }
    function installed(){
      clearTimeout(setup);
      native.current=null;
      setMode("hidden");
      try{localStorage.setItem(dismissed,"yes")}catch{}
    }
    window.addEventListener("beforeinstallprompt",ready);
    window.addEventListener("appinstalled",installed);
    if(window.isSecureContext&&"serviceWorker" in navigator)
      void navigator.serviceWorker.register("/gather-sw.js").catch(()=>{});
    return ()=>{
      clearTimeout(setup);
      window.removeEventListener("beforeinstallprompt",ready);
      window.removeEventListener("appinstalled",installed);
    };
  },[]);
  function later(){
    try{localStorage.setItem(dismissed,"yes")}catch{}
    setMode("later");
  }
  async function install(){
    const event=native.current;
    if(!event){setMode("help");return}
    native.current=null;
    setMode("busy");
    try{
      await event.prompt();
      if((await event.userChoice).outcome==="accepted")setMode("hidden");
      else later();
    }catch{setMode("help")}
  }
  if(mode==="hidden")return null;
  if(mode==="later")return <button className={s.link} onClick={()=>setMode("ask")}>Install Gather</button>;
  return <aside className={s.card} aria-label="Install Gather">
    <BookOpen size={20} aria-hidden="true"/>
    <div><strong>{mode==="help"?"Add Gather to your device":"Install Gather?"}</strong>
      <p role="status">{mode==="help"?hint:"Open your photo studio from your home screen."}</p>
    </div>
    <div className={s.actions}>
      {mode!=="help"&&<button disabled={mode==="busy"} onClick={install}>Install Gather</button>}
      <button disabled={mode==="busy"} onClick={later}>{mode==="help"?"Close":"Not now"}</button>
    </div>
  </aside>;
}
