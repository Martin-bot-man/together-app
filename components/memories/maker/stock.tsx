import {createContext,useCallback,useEffect,useState} from "react";
import {send} from "../../insights/visitor";
import type {TypeId} from "./catalog";

export const Stock=createContext<{sold:TypeId[];refresh:()=>Promise<TypeId[]>}>({sold:[],refresh:async()=>[]});

export function useInventory(){
  const [sold,setSold]=useState<TypeId[]>([]);
  const refresh=useCallback(async()=>{
    const result=await send({type:"stock"});
    const list:TypeId[]=Array.isArray(result.sold)?result.sold:[];
    setSold(list);
    return list;
  },[]);
  useEffect(()=>{
    const update=()=>{if(!document.hidden)void refresh().catch(()=>{})};
    update();
    const timer=setInterval(update,30000);
    window.addEventListener("focus",update);
    document.addEventListener("visibilitychange",update);
    return ()=>{
      clearInterval(timer);
      window.removeEventListener("focus",update);
      document.removeEventListener("visibilitychange",update);
    };
  },[refresh]);
  return {sold,refresh};
}
