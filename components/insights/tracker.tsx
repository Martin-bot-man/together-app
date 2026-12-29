"use client";
import {useEffect} from "react";
import {track} from "./visitor";
export default function Tracker(){
  useEffect(()=>{track()},[]);
  return null;
}
