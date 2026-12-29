import FlightPrices from "./flight-prices";
import Link from "next/link";
import Image from "next/image";
import { useEffect, useState } from "react";
import { guides } from "../lib/guides";
import { cityFeed, type Feed } from "../lib/trips";
import s from "./discover.module.css";

function Sights({place}: {place:string}) {
  const [links,setLinks] = useState<{title:string; pageid:number}[]>();
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/sights?city="+encodeURIComponent(place), {signal:controller.signal})
      .then(response => response.json()).then(data => {if (!controller.signal.aborted) setLinks(data);})
      .catch(() => {if (!controller.signal.aborted) setLinks([]);});
    return () => controller.abort();
  }, [place]);
  if (!links) return <p>Looking for nearby landmarks…</p>;
  if (!links.length) return <p>Explore the map for local sights or ask Gather for a day plan.</p>;
  return <>
    <p>Local history and landmarks · Wikipedia</p>
    <div className={s.links}>{links.map(link =>
      <a key={link.pageid} href={"https://en.wikipedia.org/?curid="+link.pageid} target="_blank" rel="noreferrer">{link.title} ↗</a>)}</div>
  </>;
}

function Community({place}: {place:string}) {
  const [data, setData] = useState<Feed>();
  const [problem, setProblem] = useState("");
  useEffect(() => {
    let live = true;
    cityFeed(place).then(feed => {if (live) setData(feed);})
      .catch(() => {if (live) setProblem("Couldn’t load community activity. Refresh to try again.");});
    return () => {live = false;};
  }, [place]);
  if (!data) return <p>{problem || "Checking city activity…"}</p>;
  return <>
    <div className={s.community}>
      <div><h3>Groups planning a trip</h3>
        {!data.groups.length && <p>No shared plans here yet. Publish a group listing from My trips.</p>}
        {data.groups.map((g,i) => <p key={i}>{g.theme} · {g.month}</p>)}
      </div>
      <div><h3>Traveler reviews</h3>
        {!data.reviews.length && <p>No reviews yet. Visited before? Review a past trip from My trips.</p>}
        {data.reviews.map((r,i) => <p key={i}>Rating {r.rating}/5 · Highlight · {r.theme}</p>)}
        {!!data.reviews.length && <small>Self-reported by Gather members</small>}
      </div>
    </div>
    <h3>Group challenges · {data.badges.length}/3</h3>
    <div className={s.awards}>
      {[["Rally the crew","Get a vote in your poll"],["Group decision","Save a poll winner"],["Local tip","Share a past trip review"]].map(([badge,task]) =>
        <div key={badge} data-earned={data.badges.includes(badge)}>
          <strong>{data.badges.includes(badge) ? "Earned · " : "◇ "}{badge}</strong>
          <div>{task}</div>
        </div>)}
    </div>
    <Link href="/anywhere">Start a group poll →</Link>
  </>;
}

export default function CityGuide({place, member=false}: {place:string; member?:boolean}) {
  const guide = guides.find(item => item.place === place);
  const query = encodeURIComponent(place);
  const city = place.split(",")[0];
  return <div className={s.guide}>
    <div className={s.feature}>
      {guide && <Image src={"/trips/"+guide.photo} alt="" width={700} height={460}/>}
      <div>
        <small>{guide?.title || "Explore the city"}</small>
        <h2>{city}</h2>
        {guide ? guide.ideas.map(idea => <p key={idea}>{idea}</p>) :
          <Sights key={place} place={place}/>}
        <div className={s.links}>
          <a target="_blank" rel="noreferrer" href={"https://www.google.com/maps/search/?api=1&query="+encodeURIComponent("top sights in "+place)}>See sights & reviews ↗</a>
          <Link href={member ? "/my-trips#plan="+query : "/register"}>{member ? "Plan a trip here" : "Create account"}</Link>
        </div>
        {guide?.photo === "nairobi.jpg" && <small>Photo · <a href="https://commons.wikimedia.org/wiki/File:Nairobi_skyline_from_Gem_Hotel.jpg">Daniel Case</a> · <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a> · cropped</small>}
      </div>
    </div>
    <FlightPrices key={"flights-"+place} place={place} member={member}/>
    {member ? <Community key={place} place={place}/> : <Link href={"/account#city="+query}>Sign in for group plans and traveler reviews →</Link>}
  </div>;
}
