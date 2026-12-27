import {guides,names,tags,countries,moods} from "./catalog";

// Local nearest-neighbour retrieval. Each example represents an activity,
// not a user. Only the editorial guides can be recommended.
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
const themes:Record<string,string>={
  C:"coast ocean beach waves sea swim relax",N:"nature animals safari wildlife",
  A:"nature hike hiking adventure outdoors",H:"history culture art architecture",F:"food dinner taste"
};
const training=guides.map((g,i)=>examples[i]||[...moods[i]].map(m=>themes[m]+" "+g.ideas.join(" ")));
const samples=training.flatMap((rows,i)=>rows.map((row,j)=>({
  i,words:tokens(row+" "+(tags[i][j]||"")+" "+guides[i].ideas[j])
})));
const weights=new Map<string,number>();
for(const {words} of samples)for(const word of words){
  const count=samples.filter(s=>s.words.has(word)).length;
  if(count<samples.length*.65 && word.length>2 && !["the","for","and","with","from","near","your","before","after","try","start","plan","take","spend","meet","share","leave","along","follow","together"].includes(word))
    weights.set(word,Math.log((1+samples.length)/(1+count))+1);
}
function norm(words:Set<string>){
  return Math.sqrt([...words].reduce((sum,w)=>sum+(weights.get(w)||0)**2,0))||1;
}
export function recommend(value:string,order:number[]){
  const q=value.trim().toLowerCase();
  const direct=order.filter(i=>[names[i],countries[i],...tags[i],...guides[i].ideas].some(t=>t.toLowerCase().includes(q)));
  if(!q||direct.length)return direct;
  if(/\b(price|prices|cost|flights?|tickets?|fares?|weather)\b/.test(q))return [];
  const words=tokens(q);
  const scores=guides.map(()=>0);
  const matched=guides.map(()=>new Set<string>());
  for(const sample of samples){
    let overlap=0;
    for(const w of sample.words)if(words.has(w)&&weights.has(w)){matched[sample.i].add(w);overlap+=weights.get(w)!**2;}
    scores[sample.i]+=overlap/(norm(words)*norm(sample.words));
  }
  // Reward coverage across activities, even if they appear in different examples.
  scores.forEach((score,i)=>scores[i]=score*matched[i].size**2);
  const best=Math.max(...scores);
  return order.filter(i=>scores[i]>0&&scores[i]>=best*.29).sort((a,b)=>scores[b]-scores[a]);
}
