import type {Material} from "./maker/catalog";
import type {Frame,Product,Story} from "./art";

type Project = {
  items: (Omit<Frame,"image"> & {image:string})[];
  assigned: number[];
  stories?:Record<number,Story>;
  product:Product;material?:Material;
  title:string;
  year:number;
  month:number;
  color:string;
  turn:number;
  selected:number;
};

export function draft(action:"read"|"delete"|"save", project?:Project) {
  return new Promise<Project|undefined>((resolve,reject)=>{
    const open=indexedDB.open("gather-memories",1);
    open.onupgradeneeded=()=>open.result.createObjectStore("projects");
    open.onerror=()=>reject(open.error);
    open.onsuccess=()=>{
      const db=open.result;
      const tx=db.transaction("projects",action==="read"?"readonly":"readwrite");
      const store=tx.objectStore("projects");
      const request=action==="read"?store.get(1):action==="delete"?store.delete(1):store.put(project,1);
      tx.oncomplete=()=>resolve(action==="read"?request.result:undefined);
      tx.onabort=()=>reject(tx.error);
      db.close();
    };
  });
}
