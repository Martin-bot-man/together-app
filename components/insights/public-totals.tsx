import {useEffect,useState} from "react";
import {send} from "./visitor";
import "./insights.css";

type Totals={waitlist:number;checked:number};
const cacheKey="gather-public-waitlist-v1";
function cached():Totals|undefined{
  try{
    const value=JSON.parse(localStorage.getItem(cacheKey)||"null");
    if(Number.isSafeInteger(value?.waitlist)&&value.waitlist>=0&&Number.isSafeInteger(value.checked)
      &&value.checked<=Date.now()&&Date.now()-value.checked<86400000)return value;
  }catch{/* Storage can be disabled. */}
}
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
          const currentTotal={waitlist:data.waitlist,checked:Date.now()};
          setTotals(currentTotal);
          try{localStorage.setItem(cacheKey,JSON.stringify(currentTotal))}catch{/* Keep the in-memory count. */}
        }
      }catch{
        if(current!==sequence)return;
        const previous=cached(),now=Date.now();
        setTotals(last=>previous??(last&&now-last.checked<86400000?last:undefined));
        setFailed(true);
      }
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
    {totals?<span><b>{format.format(totals.waitlist)}</b> on the waitlist{failed?" · last known ("+new Date(totals.checked).toLocaleString()+")":""}</span>
      :failed?"Waitlist count unavailable":"Checking waitlist…"}
  </div>;
}
