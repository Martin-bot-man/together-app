import {guides} from "../../lib/guides";
import {anywhere} from "../../lib/anywhere";

export const names = guides.map(g=>g.place.split(",")[0]);
export const deck = guides.map(g=>g.place);
export const tags = [["Ocean","Slow days"],["Wildlife","City life"],["Hiking","Coffee"],["Culture","Food"],["History","Sailing"]];
export const others = ["sailing.webp","karura.webp","coffee.webp","mosaic.webp","oldtown.webp"];
export function photo(hosted:boolean,index:number,second=false){
  if(index>=5)return "/escapes/"+(index-5)+".webp?v=2";
  if(hosted) return "/photo"+(second?index+4:index)+".webp";
  return "/trips/"+(second?others[index]:guides[index].photo);
}
export type Game = {
  host:boolean; seats:number; count:number; done:boolean; id?:string; invite?:string;
  matches?:number[]; likes?:number; starTie?:boolean;
};
export type State = Game | {member:boolean};
export type Action = "home"|"create"|"read"|"vote"|"close";
export type Choice = "skip"|"like"|"star";
export const storage = {
  read(key:string){try{return localStorage.getItem("gather-"+key)}catch{return null}},
  save(key:string,value:string){try{localStorage.setItem("gather-"+key,value);return true}catch{return false}},
};
export async function play(hosted:boolean,action:Action,game:Game|null,invite:string,seats=3,choices:Choice[]=[]):Promise<State>{
  const picks=choices.map(v=>v!=="skip");
  const star=choices.indexOf("star");
  if(!hosted){
    const key=game?.host?{id:game.id}:invite?{invite}:{};
    const result=await anywhere<{member:boolean}|(Omit<Game,"matches">&{matches?:string[]})>("swipes",{
      action,...key,seats,star:deck[star],picks:Object.fromEntries(deck.map((city,i)=>[city,picks[i]]))
    });
    return "member" in result?result:{...result,matches:result.matches?.map(place=>deck.indexOf(place))};
  }
  if(action==="home") return {member:true};
  const player=storage.read("player")||crypto.randomUUID();
  if(!storage.save("player",player)) throw Error("Allow site storage to join a group, or try solo.");
  const id=game?.id||invite;
  const response=await fetch("/game",{
    method:"POST",headers:{"Content-Type":"application/json","X-Trip-Match":"1"},
    body:JSON.stringify({action,id,player,seats,picks,star:star<0?null:star}),signal:AbortSignal.timeout(15000)
  });
  if([404,410].includes(response.status)){
    if(storage.read("recent")===id)storage.save("recent","");
    throw Error("That round is full, closed or expired.");
  }
  if(!response.ok) throw Error("Couldn’t update this round. Please try again.");
  if(action==="close"){storage.save("recent","");return {member:true};}
  const result=await response.json();
  storage.save("recent",result.id);
  return {...result,invite:result.host?result.id:undefined};
}
