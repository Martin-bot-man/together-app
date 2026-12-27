import { useState } from "react";
import { checkFare } from "../lib/trips";
import s from "./discover.module.css";

const airports: Record<string,string> = {
  "Nairobi":"NBO", "Mombasa":"MBA", "Diani Beach":"UKA", "London":"LON",
  "Barcelona":"BCN", "Dubai":"DXB", "Amsterdam":"AMS", "Kisumu":"KIS",
  "Malindi":"MYD", "Johannesburg":"JNB", "Paris":"PAR", "Rome":"ROM",
  "New York City":"NYC", "Lagos":"LOS", "Bangkok":"BKK", "Cape Town":"CPT",
  "Dar es Salaam":"DAR", "Entebbe":"EBB", "Kigali":"KGL", "Zanzibar":"ZNZ",
};
function code(name:string) {
  if (/^[A-Za-z]{3}$/.test(name)) return name.toUpperCase();
  const match = Object.keys(airports).find(city => city.toLowerCase()===name.toLowerCase());
  return match ? airports[match] : "";
}

export default function FlightPrices({place,member}:{place:string;member:boolean}) {
  const [from,setFrom] = useState("");
  const [result,setResult] = useState("");
  const [busy,setBusy] = useState(false);
  const origin = code(from.trim());
  const destination = code(place.split(",")[0]);
  async function search() {
    setBusy(true);
    try {
      const fare = await checkFare(origin,destination);
      if (fare.state === "cached") {
        setResult("Aviasales · "+origin+" → "+destination+" · USD "+fare.usd+
          " one way on "+fare.departure+". Indicative fare from the last 48 hours. Checked "+
          new Date(fare.checked).toLocaleString()+". Confirm price and availability before booking.");
      } else {
        setResult(fare.state === "empty" ? "No recent fares for this route. Try Google Flights." :
          "In-app prices aren’t connected right now. Check Google Flights for this route.");
      }
    } catch { setResult("Couldn’t check this route. Try Google Flights."); }
    finally { setBusy(false); }
  }
  return <section className={s.flights}>
    <label>Flying from<input value={from} maxLength={80} disabled={busy} placeholder="City or airport code"
      onChange={e => {setFrom(e.target.value);setResult("");}}/></label>
    {member && origin && destination && origin!==destination &&
      <button disabled={busy} className="secondary" onClick={search}>
        {busy ? "Checking…" : "Check fares · "+origin+" → "+destination}
      </button>}
    <a target="_blank" rel="noreferrer" href={"https://www.google.com/travel/flights?q="+encodeURIComponent("Flights "+(from.trim() ? "from "+from.trim()+" " : "")+"to "+place)}>Google Flights ↗</a>
    <span role="status">{result || "Choose dates and see current prices on Google Flights."}</span>
  </section>;
}
