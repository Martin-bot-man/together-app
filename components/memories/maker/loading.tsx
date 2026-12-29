"use client";
import {useEffect,useState} from "react";
import "./loading.css";

const messages=["Preparing your studio canvas…","Almost ready. Setting up your pages…","Tip: Drag any photo to swap it instantly."];
export function StudioLoading(){
  const [step,setStep]=useState(0);
  useEffect(()=>{
    const timer=setInterval(()=>setStep(i=>(i+1)%messages.length),1900);
    return ()=>clearInterval(timer);
  },[]);
  return <div role="status" className="gather-loading">
    <strong>gather<span>.</span></strong>
    <div aria-hidden="true"><i/><i/></div>
    <p>{messages[step]}</p>
  </div>;
}
