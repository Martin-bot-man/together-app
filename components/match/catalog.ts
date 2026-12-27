import extra from "../../lib/escapes.json";
import {guides as originals} from "../../lib/guides";

export const labels:Record<string,string>={C:"Coast",N:"Wildlife",F:"Food",H:"Culture",A:"Adventure"};
export const moods=["C","N","A","HF","HC",...extra.map(x=>x.moods)];
export const countries=["Kenya","Kenya","Kenya","Spain","Kenya",...extra.map(x=>x.country)];
export const names=[...originals.map(g=>g.place.split(",")[0]),...extra.map(x=>x.name)];
export const guides=[...originals,...extra.map(x=>({...x,title:x.ideas[0]}))];
export const credits=extra;
export const tags=[["Ocean","Slow days"],["Wildlife","City life"],["Hiking","Coffee"],["Culture","Food"],["History","Sailing"],...extra.map(x=>[...x.moods].map(m=>labels[m]))];
export const ids=names.map((_,i)=>i);

export function readSaved(value:string|null){
  // Old ballots stored single-digit bookmarks as a contiguous string.
  if(!value)return [];
  if(!value.startsWith("v2:"))return ids.slice(0,5).filter(i=>value.includes(String(i)));
  return [...new Set(value.slice(3).split(",").filter(v=>/^\d+$/.test(v)).map(Number).filter(i=>ids.includes(i)))];
}
