import {useEffect,useState} from "react";
import {send} from "./visitor";
import "./insights.css";

type Totals={waitlist:number;visits:number};
const format=new Intl.NumberFormat("en");

export default function PublicTotals(){
  const [totals,setTotals]=useState<Totals>();
  const [failed,setFailed]=useState(false);
  useEffect(()=>{
    let sequence=0;
    async function refresh(){
      if(document.hidden)return;
      const current=++sequence;
      try{
        const data=await send({type:"totals"});
        if(!Number.isSafeInteger(data.waitlist)||data.waitlist<0)throw Error();
        if(current===sequence){
          setFailed(false);
          setTotals({waitlist:data.waitlist,visits:data.visits});
        }
      }catch{if(current===sequence)setFailed(true)}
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
    {totals?<span><b>{format.format(totals.waitlist)}</b> on the waitlist{failed?" · last known":""}</span>
      :failed?"Waitlist count unavailable":"Checking waitlist…"}
  </div>;
}
