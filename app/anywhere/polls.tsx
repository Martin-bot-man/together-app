import { useEffect, useState } from "react";
import { anywhere, failure, type Poll } from "../../lib/anywhere";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { convertPoll } from "../../lib/trips";
import s from "./travel.module.css";

function winner(poll: Poll) {
  const highest = Math.max(...Object.values(poll.votes));
  const leaders = poll.choices.filter(name => poll.votes[name] === highest);
  return highest && leaders.length === 1 ? leaders[0] : "";
}

export function PollManager({initial}: {initial?: Poll}) {
  const router = useRouter();
  const [polls, setPolls] = useState<Poll[]>(initial ? [initial] : []);
  const [link, setLink] = useState({id:"", url:""});
  const [busy, setBusy] = useState(!initial);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (initial) return;
    let active = true;
    anywhere<Poll[]>("polls").then(rows => { if (active) setPolls(rows); })
      .catch(err => { if (active) setError(failure(err)); })
      .finally(() => { if (active) setBusy(false); });
    return () => { active = false; };
  }, [initial]);

  async function convert(poll: Poll) {
    const name = winner(poll);
    if (!name || busy || !confirm("Create a private trip to " + name + " and close voting? Guests will not be added.")) return;
    setBusy(true);
    setError("");
    try {
      await convertPoll(poll.id, name);
      setLink({id:"",url:""});
      setPolls(rows => rows.filter(row => row.id !== poll.id));
      setBusy(false);
      router.push("/my-trips");
    } catch (err) {
      setBusy(false);
      setError(failure(err));
    }
  }

  async function act(id: string, action: "refresh" | "close" | "invite") {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      if (action === "invite") {
        const {token} = await anywhere<{token:string}>(`polls/${id}`, {action});
        setLink({id, url:location.origin + "/ballot#token=" + token});
        setCopied(false);
      } else {
        const updated = await anywhere<Poll>(`polls/${id}`, {action});
        setPolls(polls.map(p => p.id === id ? updated : p));
        if (updated.closed) setLink({id:"",url:""});
      }
    } catch (err) { setError(failure(err)); }
    finally { setBusy(false); }
  }

  return <>
    <h1>Destination polls</h1>
    <Link href="/my-trips" className="text-btn">My private trips</Link>
    <p>Up to ten recent open polls. Make one private link per guest. Each link permits one vote without an account. Anyone with the link can use it.</p>
    {error && <p role="alert">{error}</p>}
    {busy && <p role="status">Updating…</p>}
    {!busy && !error && !polls.length && <p>No open polls. Compare destinations to start one.</p>}
    {polls.map(p => <section key={p.id}>
      <h2>{p.start} – {p.end}</h2>
      <p>{p.closed ? "Poll closed" : "Expires "+new Date(p.expires).toLocaleString()}</p>
      {p.choices.map(choice => <div className={s.person} key={choice}>
        <strong>{choice}</strong><span>{p.votes[choice]} {p.votes[choice] === 1 ? "vote" : "votes"}</span>
      </div>)}
      {!p.closed && <fieldset disabled={busy}>
        <div className={s.row}>
          <button className="primary" onClick={() => act(p.id,"invite")}>New guest link</button>
          <button className="secondary" onClick={() => act(p.id,"refresh")}>Refresh votes</button>
          <button className="text-btn" onClick={() => {
            if (confirm("Close this poll and disable all its links?")) void act(p.id,"close");
          }}>Close poll</button>
        </div>
        {winner(p) ? <button className="secondary" onClick={() => convert(p)}>Create trip to {winner(p)}</button>
          : <p>One destination must lead before you can create a trip.</p>}
        {link.id === p.id && <>
          <label>Private voting link<input readOnly value={link.url} onFocus={e => e.target.select()}/></label>
          <p>Copy before leaving or creating another link. It cannot be retrieved later.</p>
          <button className="secondary" onClick={async () => {
            try { await navigator.clipboard.writeText(link.url); setCopied(true); }
            catch { setError("Select the private link and copy it manually."); }
          }}>{copied ? "Copied" : "Copy guest link"}</button>
        </>}
      </fieldset>}
    </section>)}
  </>;
}
