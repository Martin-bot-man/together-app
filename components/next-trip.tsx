"use client";

import {useEffect, useState} from "react";
import Link from "next/link";
import {currentMember} from "../lib/accounts";
import {ArrowUpRight} from "lucide-react";
import {countdown, listTrips, tasks, type Trip} from "../lib/trips";
import s from "./match/match.module.css";

export default function NextTrip(){
  const [name,setName]=useState("");
  const [next,setNext]=useState<Trip|null>();
  useEffect(()=>{
    let active=true;
    const controller=new AbortController();
    Promise.all([listTrips(1,true),currentMember(controller.signal)]).then(([data,user])=>{
      if(active&&user)setName(user.first_name);
      if(active)setNext(data.results[0]??null);
    }).catch(()=>{/* Guests can still explore. */});
    return ()=>{active=false;controller.abort()};
  },[]);
  if(next===undefined)return null;
  const pending=Object.entries(tasks).find(([key])=>!next?.completed.includes(key as keyof typeof tasks));
  return <section className={s.dashboard}>
    <h2>Welcome back{name?", "+name:""}</h2>
    <Link href="/my-trips" className={s.nextTrip}>
      <span>{next?countdown(next):"My plans"}</span>
      <strong>{next?.destination||"Start your next trip"}</strong>
      {next&&<span>{pending?"Next up · "+pending[1]:"Ready to go"}</span>}
      <span>My trips <ArrowUpRight/></span>
    </Link>
    <div className={s.actions}>
      <a href="?saved">Saved places</a>
      <a href="?discover">Browse destinations</a>
      <a href="?memories">My photo project</a>
      <Link href="/anywhere">Compare dates and budgets</Link>
    </div>
  </section>;
}
