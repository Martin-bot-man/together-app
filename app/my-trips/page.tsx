"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowLeft, Plus } from "lucide-react";
import { listTrips, saveTrip, type Draft, type Trip } from "../../lib/trips";
import { SessionExpired } from "../../lib/accounts";
import { failure } from "../../lib/anywhere";
import s from "../anywhere/travel.module.css";

export default function PrivateTrips() {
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
    }).catch(err => {
      if (!active) return;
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
    <p>Only you can see these plans. Choosing a group trip doesn’t invite anyone.</p>
    {error && <p role="alert">{error}</p>}
    {notice && <p role="status">{notice}</p>}
    {editing ? <form onSubmit={submit}>
      <fieldset className="stack-form" disabled={busy}>
        <h2>{current ? "Edit trip" : "New trip"}</h2>
        <label>Destination<input name="destination" maxLength={120} required defaultValue={current?.destination}/></label>
        <label>Travelers<select name="mode" defaultValue={current?.mode || "solo"}>
          <option value="solo">Solo</option><option value="group">Group</option>
        </select></label>
        <div className={s.row}>
          <label>Start date<input type="date" required name="start" defaultValue={current?.start}/></label>
          <label>Return date<input type="date" required name="end" defaultValue={current?.end}/></label>
        </div>
        <label>Private notes<textarea name="notes" maxLength={2000} defaultValue={current?.notes}/></label>
        <div className={s.row}>
          <button className="primary">{busy ? "Saving…" : "Save trip"}</button>
          <button type="button" className="secondary" onClick={() => {setEditing(null);setError("");}}>Cancel</button>
        </div>
      </fieldset>
    </form> : busy ? <p role="status">Loading trips…</p> : !ready ?
      <div className={s.row}><Link href="/account" className="primary">Open account</Link>
        <button className="secondary" onClick={() => reload(page)}>Retry</button></div> : <>
        <button className="primary" onClick={() => {setNotice("");setEditing("new");}}><Plus size={17}/> New trip</button>
        {!rows.length && <p>No trips yet. Start a new plan or use the winner of a destination poll.</p>}
        {rows.map(trip => <section key={trip.id}>
          <div className={s.row}><h2>{trip.destination}</h2>
            <button className="secondary" onClick={() => {setNotice("");setEditing(trip);}}>Edit trip</button>
          </div>
          <p>{trip.mode === "solo" ? "Solo" : "Group"} · {trip.start} – {trip.end}</p>
          {trip.notes && <p style={{whiteSpace:"pre-wrap"}}>{trip.notes}</p>}
        </section>)}
        <div className={s.row}>
          {page > 1 && <button className="secondary" onClick={() => reload(page - 1)}>Previous</button>}
          {more && <button className="secondary" onClick={() => reload(page + 1)}>Next</button>}
        </div>
    </>}
  </main>;
}
