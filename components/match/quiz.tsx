/* eslint-disable @next/next/no-img-element */
import {useState} from "react";
import {guides} from "../../lib/guides";
import {names,photo} from "./data";
import s from "./match.module.css";

const questions=[
  ["Where do you feel most alive?","By the ocean","In the hills","In a busy city"],
  ["Pick your perfect morning.","A swim before breakfast","A long trail walk","A local market"],
  ["How do you like to spend?","Simple stays, more adventures","One special splurge","Comfort all the way"],
  ["What’s for dinner?","Street food with friends","A long dinner by the water","A favorite familiar dish"],
  ["What pace suits you?","Make it up as I go","A few plans, room to wander","Plan every stop"],
  ["One last memory?","Live music at sunset","A wildlife encounter","A walk through history"],
];
const points=[
  [[0,4],[2],[1,3]],[[0],[2,1],[4,3]],[[2,4],[3],[0,1]],
  [[4,1],[0,3],[2]],[[0,4],[2,3],[1]],[[0,1],[2,1],[3,4]]
];
const titles=["Coastal Explorer","Urban Adventurer","Highland Wanderer","Culture Seeker","Seaside Storyteller"];
const profiles=[
  "You make space for slow mornings, salt air and long lunches.",
  "Your best trips mix city energy with a little time in the wild.",
  "You recharge on forest trails and over a good cup of coffee.",
  "You get to know a place through its art, architecture and food.",
  "You follow local stories from old streets to the water’s edge.",
];
export function profile(value:string){
  if(!/^[0-2]{6}$/.test(value))return null;
  const scores=guides.map(()=>0);
  [...value].forEach((answer,q)=>points[q][Number(answer)].forEach(i=>scores[i]+=q===0?3:1));
  const order=scores.map((_,i)=>i).sort((a,b)=>scores[b]-scores[a]);
  const best=order[0];
  return {order,best,title:titles[best],detail:profiles[best]};
}
export function Quiz({hosted,value,save,explore}:{hosted:boolean;value:string;save:(v:string)=>void;explore:(i:number)=>void}){
  const [answers,setAnswers]=useState(value);
  const dna=profile(answers), q=questions[answers.length];
  return dna ? <>
    <img className={s.banner} src={photo(hosted,dna.best)} alt=""/>
    <div className={s.pad}>
      <small>Your travel preferences</small><h2>{dna.title}</h2><p>{dna.detail}</p>
      <button className={s.primary} onClick={()=>explore(dna.best)}>Explore {names[dna.best]}</button>
      <div className={s.row}><button onClick={()=>setAnswers("")}>Retake quiz</button>
        <button onClick={()=>{save("");setAnswers("")}}>Clear my answers</button></div>
    </div>
  </> : <div className={s.pad}>
    <small>Travel preferences · {answers.length+1} / 6</small>
    <progress max="6" value={answers.length+1}/>
    <h2>{q[0]}</h2>
    {q.slice(1).map((option,i)=><button key={option} className={s.answer} onClick={()=>{
      const v=answers+i;setAnswers(v);if(v.length===6)save(v);
    }}>{option}</button>)}
    <p className={s.note}>Your answers personalize Explore on this device. They stay out of your group’s votes.</p>
    {answers && <button onClick={()=>setAnswers(answers.slice(0,-1))}>Previous question</button>}
  </div>;
}
