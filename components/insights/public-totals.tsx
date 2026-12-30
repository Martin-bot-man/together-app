import {useEffect,useState} from "react";
import {send} from "./visitor";
import "./insights.css";

type Totals={waitlist:number;visits:number};
const format=new Intl.NumberFormat("en");

export default function PublicTotals(){
  const [totals,setTotals]=useState<Totals>();
  useEffect(()=>{
    let sequence=0;
    async function refresh(){
      if(document.hidden)return;
      const current=++sequence;
      try{
        const data=await send({type:"totals"});
        if(current===sequence&&[data.waitlist,data.visits].every(n=>Number.isSafeInteger(n)&&n>=0)){
          setTotals({waitlist:data.waitlist,visits:data.visits});
        }
      }catch{/* Never substitute a private browser count for a shared total. */}
    }
    void refresh();
    const timer=setInterval(refresh,30000);
    document.addEventListener("visibilitychange",refresh);
    window.addEventListener("gather-totals",refresh);
    return ()=>{
      sequence++;
      clearInterval(timer);
      document.removeEventListener("visibilitychange",refresh);
      window.removeEventListener("gather-totals",refresh);
    };
  },[]);
  return <div className="gi-public" aria-live="polite" aria-atomic="true">
    {totals&&<>
      <span><b>{format.format(totals.waitlist)}</b> on the waitlist</span>
      <span><b>{format.format(totals.visits)}</b> {totals.visits===1?"visit":"visits"}</span>
    </>}
  </div>;
}
