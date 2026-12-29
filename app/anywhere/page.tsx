"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, Plus, X, ArrowRight } from "lucide-react";
import { anywhere, failure, type Result, type Traveler, type Poll } from "../../lib/anywhere";
import { PollManager } from "./polls";
import s from "./travel.module.css";

const origins = ["Nairobi", "London", "Dubai"];
const currencies = ["USD", "GBP", "AED", "KES", "EUR"];
const modes = {
  budget: "Best individual budget fit", total: "Lowest group cost",
  maximum: "Lowest cost for the most expensive trip", time: "Fewest total hours",
  balance: "Smallest difference in travel time",
};
const photos: Record<string, string> = { Barcelona: "barcelona", Nyeri: "forest", Diani: "coast" };

function traveler(index: number): Traveler {
  const day = (offset: number) => new Date(Date.now() + offset * 86400000).toISOString().slice(0,10);
  return { origin: origins[index % 3], currency: currencies[index % 3],
    budget: ["1200", "800", "4000"][index % 3], start: day(60), end: day(67),
    hours: "18", stops: "1" };
}

export default function Anywhere() {
  const [people, setPeople] = useState<Traveler[]>([]);
  const [mode, setMode] = useState<keyof typeof modes>("budget");
  const [nights, setNights] = useState("3");
  const first = people.map(p=>p.start).sort().at(-1);
  const last = people.map(p=>p.end).sort()[0];
  const windows = first && last ? (Date.parse(last)-Date.parse(first))/86400000-Number(nights)+1 : 0;
  const [rooms, setRooms] = useState("share");
  const [result, setResult] = useState<Result>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [poll, setPoll] = useState<Poll>();
  const [manage, setManage] = useState(false);
  const query = { travelers: people, nights, rooms, mode };

  function update(i: number, key: keyof Traveler, value: string) {
    setPeople(people.map((p, j) => i === j ? {...p, [key]:value} : p));
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      if (result) {
        const created = await anywhere<Poll>("polls", query);
        setPoll(created);
        setManage(true);
      } else {
        setResult(await anywhere<Result>("compare", query));
      }
      window.scrollTo(0, 0);
    } catch (err) { setError(failure(err)); }
    finally { setBusy(false); }
  }

  return <main className={s.page}>
    <nav><Link href="/"><ArrowLeft size={17}/> Home</Link>
      <button className="text-btn" onClick={() => { setManage(!manage); setPoll(undefined); setError(""); }} disabled={busy}>
        {manage ? "Back to search" : "My polls"}
      </button>
      <a href="/account" target="_blank" rel="noopener noreferrer">Account ↗</a>
    </nav>
    {manage ? <PollManager initial={poll}/> : <>
      <h1>Gather <em>Anywhere</em></h1>
      <p>Where could you meet within budget?</p>
      <p className={s.notice}>Demo estimates for three destinations. All travel costs, times and exchange rates are fictional. No live fares or availability.</p>
      {!people.length ? <>
        <div className={s.gallery}>
          {Object.entries(photos).map(([name, file]) => <figure key={name}>
            <Image src={"/trips/"+file+".webp"} alt="" width={560} height={400} sizes="(max-width: 720px) 30vw, 310px" />
            <figcaption>{name}</figcaption>
          </figure>)}
        </div>
        <h2>Who’s traveling?</h2>
        <div className={s.row}>
          <button className="primary" onClick={() => setPeople([traveler(0), traveler(1)])}>Plan together <ArrowRight size={17}/></button>
          <button className="secondary" onClick={() => setPeople([traveler(0)])}>Just me</button>
        </div>
      </> : <form onSubmit={submit}>
        <fieldset disabled={busy}>
          {!result ? <>
            <p>Adjust the example budgets and dates. Each row represents one traveler. Search details stay out of shared polls.</p>
            {people.map((person,i) => <section key={i}>
              <div className={s.row}>
                <h2>Traveler {i+1}</h2>
                {people.length > 1 && <button className="text-btn" type="button" aria-label={"Remove traveler "+(i+1)}
                  onClick={() => setPeople(people.filter((_,j) => j !== i))}><X size={18}/> Remove</button>}
              </div>
              <div className={s.fields}>
                <label>From<select value={person.origin} onChange={e => update(i,"origin",e.target.value)}>{origins.map(o => <option key={o}>{o}</option>)}</select></label>
                <label>Budget<input type="number" min="0.01" max="99999999.99" step=".01" value={person.budget} required onChange={e => update(i,"budget",e.target.value)}/></label>
                <label>Currency<select value={person.currency} onChange={e => update(i,"currency",e.target.value)}>{currencies.map(o => <option key={o}>{o}</option>)}</select></label>
                <label>Earliest departure<input type="date" required value={person.start} onChange={e => update(i,"start",e.target.value)}/></label>
                <label>Return by<input type="date" required value={person.end} onChange={e => update(i,"end",e.target.value)}/></label>
              </div>
              <details><summary>Journey limits · {person.hours}h each way · {person.stops} {person.stops === "1" ? "stop" : "stops"} max</summary>
                <div className={s.row}>
                  <label>Max hours<input required type="number" min="1" max="48" value={person.hours} onChange={e => update(i,"hours",e.target.value)}/></label>
                  <label>Max stops<input required type="number" min="0" max="2" value={person.stops} onChange={e => update(i,"stops",e.target.value)}/></label>
                </div>
              </details>
            </section>)}
            {people.length < 8 && <button type="button" className="text-btn" onClick={() => setPeople([...people, traveler(people.length)])}><Plus size={18}/> Add traveler</button>}
            <div className={s.settings}>
              <label>Nights<input type="number" min="1" max="21" required value={nights} onChange={e => setNights(e.target.value)}/></label>
              <label>Rooms<select value={rooms} onChange={e => setRooms(e.target.value)}><option value="share">Share in pairs</option><option value="private">One per person</option></select></label>
              <label>Rank by<select value={mode} onChange={e => setMode(e.target.value as keyof typeof modes)}>{Object.entries(modes).map(([id,title]) => <option key={id} value={id}>{title}</option>)}</select></label>
            </div>
            {people.length>1 && people.every(p=>p.start&&p.end) && Number(nights)>0 &&
              <p role="status" className={s.notice}>{windows>0
                ? "Shared window · "+first+" to "+last+" · "+windows+(windows===1?" possible departure":" possible departures")
                : "No shared dates for this stay. Shorten the trip or widen the travel dates."}</p>}
            <button className="primary">{busy ? "Comparing…" : "Compare destinations"}</button>
          </> : <>
            <div className={s.row}>
              <h2>{result.matches.length ? "Your shortlist" : "No destinations fit"}</h2>
              <button className="secondary" type="button" onClick={() => { setResult(undefined); setError(""); }}>Edit search</button>
            </div>
            <p>{result.start} – {result.end} · {modes[mode]}</p>
            {result.explanation && <p role="status" className={s.reason}>{result.explanation}</p>}
            {result.matches.map((match,i) => <section key={match.name}>
              <div className={s.row}>
                <h2>{i+1}. {match.name}</h2><strong>USD {match.total} total</strong>
              </div>
              <p>Within every budget · {match.longest}h longest journey · {match.spread}h difference · {match.journey}h combined one way</p>
              {match.people.map((p,j) => <div key={j} className={s.person}>
                <strong>{j+1}. {p.origin}</strong><span>{p.hours}h · {p.stops} {p.stops === 1 ? "stop" : "stops"}</span>
                <span>{p.currency} {p.cost}</span><span>{p.currency} {p.left} left</span>
              </div>)}
              <Link href={"/my-trips#plan="+encodeURIComponent(match.name)+"&start="+result.start+"&end="+result.end+(people.length>1?"&group=1":"")}>Plan this trip with these dates →</Link>
              <details><summary>Cost breakdown in USD</summary>
                <p>Per person for the trip · Stay {match.stay}, local transport {match.local}, meals {match.food}, activities {match.activities}.</p>
                {match.people.map((p,j) => <p key={j}>{p.origin} · Return transport {p.transport} + 10% trip reserve {p.reserve}. Total {p.usd}.</p>)}
              </details>
            </section>)}
            {result.excluded.map(item => <p key={item.name}><strong>{item.name} excluded</strong> · {item.reasons.join("; ")}</p>)}
            <p>{result.source} · Static, no live timestamp. USD 1 = {Object.entries(result.rates).filter(([c]) => c !== "USD").map(([c,v]) => c+" "+v).join(" / ")}. Excludes insurance, visas and baggage fees.</p>
            {result.matches.length > 1 && <>
              <p>Share only destination names and dates. Polls require a signed-in organizer and expire after 48 hours.</p>
              <button className="primary">{busy ? "Creating…" : "Create a private poll"}</button>
            </>}
          </>}
        </fieldset>
        {error && <p role="alert">{error}</p>}
      </form>}
    </>}
  </main>;
}
