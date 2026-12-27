import { useState } from "react";
import { publish, type Trip } from "../lib/trips";

export default function ShareTrip({trip}: {trip:Trip}) {
  const [shared, setShared] = useState(trip.published);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const today = new Date().toISOString().slice(0,10);
  const past = trip.end < today;
  if (!shared && !past && (trip.mode !== "group" || trip.start < today)) return null;
  return <details>
    <summary>{shared ? "Manage city listing" : past ? "Review this trip" : "Share a group listing"}</summary>
    <p>{shared ? "Editing the destination, dates or mode also removes this listing." :
      "Other members will see only the city, highlight and " + (past ? "your rating." : "departure month.")}</p>
    <form className="stack-form" onSubmit={async event => {
      event.preventDefault();
      const fields = new FormData(event.currentTarget);
      setBusy(true);
      try {
        await publish(trip.id, String(fields.get("theme")), Number(fields.get("rating")), shared);
        setShared(!shared);
        setStatus(shared ? "Removed from city results." : "Shared with Gather members.");
      } catch { setStatus("Couldn’t update this listing. Check your session and trip dates."); }
      finally { setBusy(false); }
    }}>
      {!shared && <>
        <label>Highlight<select name="theme">{["Food","Wildlife","Beaches","Culture","Hiking"].map(label =>
          <option key={label}>{label}</option>)}</select></label>
        {past && <>
          <label>Rating<select name="rating">{[5,4,3,2,1].map(n =>
            <option key={n} value={n}>{n} / 5</option>)}</select></label>
          <label><input type="checkbox" required/> I visited this destination.</label>
        </>}
      </>}
      <button disabled={busy} className="secondary">{shared ? "Remove listing" : past ? "Publish review" : "Publish group listing"}</button>
      <div role="status">{status}</div>
    </form>
  </details>;
}
