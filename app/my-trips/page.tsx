"use client";

import ShareTrip from "../../components/share-trip";
import CityFinder from "../../components/city-finder";
import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowLeft, Plus } from "lucide-react";
import { countdown, tasks, updateProgress, type Task, listTrips, saveTrip, type Draft, type Trip } from "../../lib/trips";
import { SessionExpired } from "../../lib/accounts";
import { failure } from "../../lib/anywhere";
import s from "../anywhere/travel.module.css";

export default function PrivateTrips() {
  const [prefill, setPrefill] = useState(new URLSearchParams());
  const [saving,setSaving] = useState(false);
  async function toggle(trip:Trip, task:Task) {
    setSaving(true);
    setError("");
    try {
      const done = trip.completed;
      const completed = done.includes(task)?done.filter(t=>t!==task):[...done,task];
      setRows(rows.map(t=>t.id===trip.id?{...t,completed}:t));
      const saved = await updateProgress(trip.id,completed);
      setRows(rows.map(t=>t.id===saved.id?saved:t));
    } catch (err) {
      setRows(rows);
      if(err instanceof SessionExpired){setReady(false);setRows([])}
      setError(failure(err));
    } finally {setSaving(false)}
  }
  const [page, setPage] = useState(1);
  const [rows, setRows] = useState<Trip[]>([]);
  const [more, setMore] = useState(false);
  const [busy, setBusy] = useState(true);
  const [editing, setEditing] = useState<Trip | "new" | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [refresh, setRefresh] = useState(0);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    listTrips(page).then(data => {
      if (!active) return;
      setRows(data.results);
      setMore(Boolean(data.next));
      setReady(true);
      const params = new URLSearchParams(location.hash.slice(1));
      if (params.get("plan")) {
        setPrefill(params);
        setEditing("new");
        history.replaceState(history.state,"",location.pathname);
      }
    }).catch(err => {
      if (!active) return;
      setPrefill(new URLSearchParams(location.hash.slice(1)));
      setRows([]);
      setReady(false);
      setError(err instanceof SessionExpired ? err.message : failure(err));
    }).finally(() => { if (active) setBusy(false); });
    return () => { active = false; };
  }, [page, refresh]);

  function reload(number: number) {
    setBusy(true);
    setError("");
    setPage(number);
    setRefresh(value => value + 1);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editing || busy) return;
    const draft = Object.fromEntries(new FormData(event.currentTarget)) as Draft;
    setBusy(true);
    setError("");
    try {
      const saved = await saveTrip(draft, editing === "new" ? undefined : editing.id);
      setEditing(null);
      setNotice("Saved " + saved.destination + ".");
      reload(1);
    } catch (err) {
      if (err instanceof SessionExpired) {
        setRows([]);
        setEditing(null);
        setReady(false);
        setError(err.message);
      } else setError(failure(err));
      setBusy(false);
    }
  }

  const current = editing && editing !== "new" ? editing : undefined;
  return <main className={s.page}>
    <nav>
      <Link href="/account"><ArrowLeft size={16}/> Account</Link>
      <Link href="/anywhere">Gather Anywhere</Link>
    </nav>
    <h1>My private trips</h1>
    <p>Plans stay private unless you share a city listing. Private notes are never shared.</p>
    {error && <p role="alert">{error}</p>}
    {notice && <p role="status">{notice}</p>}
    {editing ? <form onSubmit={submit}>
      <fieldset className="stack-form" disabled={busy}>
        <h2>{current ? "Edit trip" : "New trip"}</h2>
        <CityFinder destination={current?.destination ?? prefill.get("plan")?.slice(0,120) ?? ""}/>
        <label>Travelers<select name="mode" defaultValue={current?.mode || (prefill.has("group")?"group":"solo")}>
          <option value="solo">Solo</option><option value="group">Group</option>
        </select></label>
        <div className={s.row}>
          <label>Start date<input type="date" required name="start" defaultValue={current?.start ?? prefill.get("start") ?? ""}/></label>
          <label>Return date<input type="date" required name="end" defaultValue={current?.end ?? prefill.get("end") ?? ""}/></label>
        </div>
        <label>Private notes<textarea name="notes" maxLength={2000} defaultValue={current?.notes ?? (prefill.has("people") ? prefill.get("people")+" travellers" : "")}/></label>
        <div className={s.row}>
          <button className="primary">{busy ? "Saving…" : "Save trip"}</button>
          <button type="button" className="secondary" onClick={() => {setEditing(null);setError("");}}>Cancel</button>
        </div>
      </fieldset>
    </form> : busy ? <p role="status">Loading trips…</p> : !ready ?
      <div className={s.row}><Link href={prefill.has("plan")?"/account#"+prefill.toString():"/account"} className="primary">Open account</Link>
        <button className="secondary" onClick={() => reload(page)}>Retry</button></div> : <>
        <button disabled={saving} className="primary" onClick={() => {setNotice("");setPrefill(new URLSearchParams());setEditing("new");}}><Plus size={17}/> New trip</button>
        {!rows.length && <p>No trips yet. Start a new plan or use the winner of a destination poll.</p>}
        {rows.map(trip => <section key={trip.id}>
          <div className={s.row}><h2>{trip.destination}</h2>
            <button disabled={saving} className="secondary" onClick={() => {setNotice("");setEditing(trip);}}>Edit trip</button>
          </div>
          <p>{trip.mode === "solo" ? "Solo" : "Group"} · {trip.start} – {trip.end}</p>
          {trip.notes && <p style={{whiteSpace:"pre-wrap"}}>{trip.notes}</p>}
          {countdown(trip)!=="Completed" && <div className={s.progress}>
            <strong>{countdown(trip)} · {trip.completed.length} of 4 ready</strong>
            <progress aria-label="Trip readiness" value={trip.completed.length} max={4}/>
            <div className={s.row}>{(Object.keys(tasks) as Task[]).map(key=>
              <label key={key}><input type="checkbox" disabled={saving} checked={trip.completed.includes(key)}
                onChange={()=>toggle(trip,key)}/> {tasks[key]}</label>)}</div>
          </div>}
          <ShareTrip trip={trip}/>
        </section>)}
        <div className={s.row}>
          {page > 1 && <button className="secondary" disabled={saving} onClick={() => reload(page - 1)}>Previous</button>}
          {more && <button className="secondary" disabled={saving} onClick={() => reload(page + 1)}>Next</button>}
        </div>
    </>}
  </main>;
}
