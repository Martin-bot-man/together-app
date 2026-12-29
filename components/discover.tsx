import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowUp, MessageCircle } from "lucide-react";
import { Brand } from "./ui";
import CityFinder from "./city-finder";
import CityGuide from "./city-guide";
import type { Member } from "../lib/accounts";
import { recommendations } from "../lib/guides";
import { askPlanner } from "../lib/trips";
import s from "./discover.module.css";

function Planner({place}: {place:string}) {
  const [turns,setTurns] = useState<string[]>([]);
  const [draft,setDraft] = useState("");
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState("");
  async function send(question:string) {
    if (busy || !question.trim()) return;
    setBusy(true);
    setError("");
    setDraft("");
    try {
      const {reply} = await askPlanner(place, question.trim(), turns.slice(-4));
      setTurns([...turns,question,reply].slice(-8));
    } catch (err) {
      setDraft(question);
      setError(err instanceof Error ? err.message : "Try asking again.");
    } finally {setBusy(false);}
  }
  return <section className={s.chat} aria-label="AI trip planner">
    <h2><MessageCircle size={20}/> Ask Gather</h2>
    <p>Let’s plan {place.split(",")[0]}. What would make this trip special?</p>
    <div role="log" aria-live="polite">
      {turns.map((line,i) => <p key={i}><b>{i%2 ? "Gather" : "You"}</b> {line}</p>)}
      {busy && <p>Putting ideas together…</p>}
    </div>
    {error && <p role="alert">{error}</p>}
    <form onSubmit={e=>{e.preventDefault(); void send(draft);}}>
      <input aria-label="Ask Gather" placeholder="A weekend for four under $500…" maxLength={500}
        value={draft} disabled={busy} onChange={e=>setDraft(e.target.value)}/>
      <button disabled={busy || !draft.trim()} aria-label="Send message"><ArrowUp size={22}/></button>
    </form>
    <div className={s.prompts}>
      {["Plan two days","Suggest a group activity","Where else should we go?"].map(q =>
        <button key={q} disabled={busy} onClick={()=>send(q)}>{q}</button>)}
    </div>
    <small>Local AI · Check details before traveling. Changing city clears the chat.</small>
  </section>;
}

export default function Discover({user, edit, logout, message, requested}: {
  user: Member; edit:()=>void; logout:()=>void; message:string; requested:string;
}) {
  const picks = recommendations(user.bio);
  const [place,setPlace] = useState(requested || picks[0].place);
  return <main className={s.page}>
    <nav>
      <Link href="/"><Brand/></Link>
      <Link href="/match">Play Trip Match</Link>
      <Link href="/my-trips">My trips</Link>
      <button onClick={edit}>{user.avatar && <Image alt="" unoptimized width={32} height={32} src={"data:image/jpeg;base64,"+user.avatar}/>}Edit profile</button>
      <button onClick={logout}>Sign out</button>
    </nav>
    {message && <p role="status">{message}</p>}
    <h1>Where next, <em>{user.first_name}?</em></h1>
    <div className={s.columns}>
      <Planner key={place} place={place}/>
      <section className={s.picks}>
        <h2>{picks[0].tags.test(user.bio) ? "Inspired by your bio" : "Weekend inspiration"}</h2>
        <div>{picks.slice(0,3).map(item=>
          <button key={item.place} aria-pressed={place===item.place} onClick={()=>setPlace(item.place)}>
            <Image src={"/trips/"+item.photo} width={320} height={260} alt=""/>
            {item.place.split(",")[0]}
          </button>)}</div>
        <CityFinder key={place} onChoose={setPlace}/>
      </section>
    </div>
    <CityGuide place={place} member/>
  </main>;
}
