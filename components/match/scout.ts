import {guides} from "../../lib/guides";
import {names,tags} from "./data";

// Local nearest-neighbour retrieval. Each example represents an activity,
// not a user. Only the five editorial guides can be recommended.
const examples = [
  ["quiet peaceful break relax relaxation unwind slow romantic honeymoon seaside ocean beach swim sand waves sunshine", "seafood lunch sailing barefoot walk coast sea water snorkel palm trees"],
  ["wildlife animals safari city nightlife urban adventure cycling bikes bike ride", "museum forest trails parks culture city lights art"],
  ["hiking hike hills trek trekking mountains adventure woods forest walking camping nature outdoors", "quiet peaceful cabin escape countryside coffee farm cool highlands weekend"],
  ["architecture art mosaics museums Europe Spain city sightseeing culture", "food tapas restaurants dinner nightlife markets friends Spain city waterfront"],
  ["history historic fort culture heritage architecture walking old town streets", "sailing boat swahili food spices coast beach sea ocean island"]
];
function tokens(text:string){
  return new Set(text.toLowerCase().match(/[a-z]+/g) || []);
}
const samples=examples.flatMap((rows,i)=>rows.map((row,j)=>({
  i,words:tokens(row+" "+tags[i][j]+" "+guides[i].ideas[j])
})));
const weights=new Map<string,number>();
for(const {words} of samples)for(const word of words){
  const count=samples.filter(s=>s.words.has(word)).length;
  if(count<6 && word.length>2 && !["the","for","and","with","from","near","your","before","after","try","start","plan","take","spend","meet","share","leave","along","follow","together"].includes(word))
    weights.set(word,Math.log((1+samples.length)/(1+count))+1);
}
function norm(words:Set<string>){
  return Math.sqrt([...words].reduce((sum,w)=>sum+(weights.get(w)||0)**2,0))||1;
}
export function recommend(value:string,order:number[]){
  const q=value.trim().toLowerCase();
  const direct=order.filter(i=>[names[i],i===3?"Spain":"Kenya",...tags[i],...guides[i].ideas].some(t=>t.toLowerCase().includes(q)));
  if(!q||direct.length)return direct;
  const words=tokens(q);
  const scores=guides.map(()=>0);
  for(const sample of samples){
    let overlap=0;
    for(const w of sample.words)if(words.has(w))overlap+=(weights.get(w)||0)**2;
    scores[sample.i]+=overlap/(norm(words)*norm(sample.words));
  }
  return order.filter(i=>scores[i]>0).sort((a,b)=>scores[b]-scores[a]);
}
