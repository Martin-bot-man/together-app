"use client";

import {useEffect, useState} from "react";
import Link from "next/link";
import {ArrowUpRight} from "lucide-react";
import {countdown, listTrips, tasks, type Trip} from "../lib/trips";
import s from "./match/match.module.css";

export default function NextTrip(){
  const [next,setNext]=useState<Trip|null>();
  useEffect(()=>{
    let active=true;
    listTrips(1,true).then(data=>{
      if(active)setNext(data.results[0]??null);
    }).catch(()=>{/* Guests can still explore. */});
    return ()=>{active=false};
  },[]);
  if(next===undefined)return null;
  const pending=Object.entries(tasks).find(([key])=>!next?.completed.includes(key as keyof typeof tasks));
  return <Link href="/my-trips" className={s.nextTrip}>
    <span>{next?countdown(next):"Welcome back"}</span>
    <strong>{next?.destination||"Start your next trip"}</strong>
    {next&&<span>{pending?"Next up · "+pending[1]:"Ready to go"}</span>}
    <span>My trips <ArrowUpRight/></span>
  </Link>;
}
