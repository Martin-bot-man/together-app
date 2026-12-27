"use client";

import Link from "next/link";
import {useEffect, useRef, useState} from "react";
import {anywhere, failure, type Ballot} from "../../lib/anywhere";
import s from "../anywhere/travel.module.css";

export default function GuestVote() {
  const token = useRef("");
  const [poll, setPoll] = useState<Ballot>();
  const [vote, setVote] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (location.hash) {
      token.current = new URLSearchParams(location.hash.slice(1)).get("token") || "";
      history.replaceState(history.state, "", location.pathname);
    }
    let active = true;
    anywhere<Ballot>("guest", {token:token.current})
      .then(data => { if (active) setPoll(data); })
      .catch(err => { if (active) setError(failure(err)); });
    return () => { active = false; };
  }, []);

  async function submit() {
    setBusy(true);
    setError("");
    try {
      setPoll(await anywhere<Ballot>("guest", {token:token.current, vote}));
      token.current = "";
    } catch (err) { setError(failure(err)); }
    finally { setBusy(false); }
  }

  return <main className={s.page}>
    <nav><Link href="/">Gather</Link></nav>
    <h1>Where should we go?</h1>
    {error && <p role="alert">{error}</p>}
    {!poll && !error && <p role="status">Opening your invitation…</p>}
    {poll && <>
      <p>Proposed dates · {poll.start} – {poll.end}</p>
      {poll.vote ? <p role="status">Vote recorded for {poll.vote}.</p> :
        <fieldset disabled={busy}>
          <legend>Choose one destination. Your vote is final.</legend>
          {poll.choices.map(name => <label key={name} className={s.choice}>
            <input type="radio" name="vote" checked={name===vote} onChange={() => setVote(name)}/>{name}
          </label>)}
          <button disabled={!vote} onClick={submit} className="primary">{busy ? "Submitting…" : "Submit vote"}</button>
        </fieldset>}
    </>}
  </main>;
}
