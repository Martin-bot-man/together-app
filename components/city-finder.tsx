"use client";

import { useRef, useState } from "react";
import CityGuide from "./city-guide";
import { LocateFixed } from "lucide-react";
import s from "./city-finder.module.css";

type City = [string, string, number, number];
let catalog: Promise<City[]> | undefined;

function cities(): Promise<City[]> {
  return catalog ??= fetch("/cities.json").then(response => {
    if (!response.ok) throw Error();
    return response.json().then((rows: City[]) => [["Diani Beach", "KE", -4.3, 39.58] as City, ...rows]);
  }).catch(error => {
    catalog = undefined;
    throw error;
  });
}

function fold(value: string) {
  return value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
}

function closest(rows: City[], {latitude, longitude}: GeolocationCoordinates) {
  const rad = Math.PI / 180;
  // Rank by haversine distance without sorting the shared directory.
  function distance([,, lat, lon]: City) {
    return Math.sin((lat-latitude)*rad/2)**2 +
      Math.cos(lat*rad)*Math.cos(latitude*rad)*Math.sin((lon-longitude)*rad/2)**2;
  }
  return rows.map(city => ({city, score: distance(city)}))
    .sort((a,b) => a.score-b.score).slice(0,4).map(row => row.city);
}

export default function CityFinder({destination, onChoose}: {destination?: string; onChoose?: (place:string) => void}) {
  const [selected, setSelected] = useState("");
  const trip = destination !== undefined;
  const [value, setValue] = useState(destination ?? "");
  const [status, setStatus] = useState("");
  const [matches, setMatches] = useState<City[]>([]);
  const request = useRef(0);

  async function search(query?: string) {
    setSelected("");
    const id = ++request.current;
    setMatches([]);
    const nearby = query === undefined;
    const prefix = fold(query?.trim() ?? "");
    if (!nearby && prefix.length < 2) return setStatus("");
    setStatus(nearby ? "Finding nearby cities…" : "Searching…");
    try {
      const position = nearby ? await new Promise<GeolocationPosition>((resolve, reject) =>
        navigator.geolocation.getCurrentPosition(resolve, reject, {timeout: 10000})
      ) : null;
      const rows = await cities();
      if (id !== request.current) return;
      const found = position ? closest(rows, position.coords) :
        rows.filter(([name]) => fold(name).startsWith(prefix)).slice(0,5);
      setMatches(found);
      setStatus(found.length ? nearby ? "Nearest listed cities" : "Matching cities" :
        trip ? "No match. You can still save this destination." : "No match. Try another spelling.");
    } catch {
      if (id === request.current) setStatus(nearby ?
        "Location unavailable. Search by city name instead." : "City directory unavailable. Try again later.");
    }
  }

  return <><div className={s.finder}>
    <label>{trip ? "Destination" : "City name"}
      <input name={trip ? "destination" : undefined} maxLength={120} required={trip}
        autoComplete="off" value={value} placeholder="Try Nairobi"
        onChange={event => {setValue(event.target.value); void search(event.target.value);}}/>
    </label>
    <button type="button" onClick={() => search()}><LocateFixed size={17}/> Use my location</button>
    <div role="status">{status}</div>
    {matches.map(([name, code, lat, lon], index) => {
      const place = name + ", " + code;
      return <button type="button" key={index} onClick={() => {
        setValue(place);
        if (!trip) {setSelected(place); onChoose?.(place);}
        setMatches([]);
        setStatus(trip ? "" : place + " · " + lat + "°, " + lon + "° (city centre)");
      }}>{place}</button>;
    })}
    <div className={s.credit}>City data © <a href="https://www.geonames.org/">GeoNames</a> · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a></div>
  </div>
    {!trip && !onChoose && selected && <CityGuide place={selected}/>}
  </>;
}
