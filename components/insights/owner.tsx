"use client";
/* eslint-disable @next/next/no-html-link-for-pages -- Shared with the standalone browser preview. */
import {catalog} from "../memories/maker/catalog";
import {Brand} from "../brand";
import {useRef,useState} from "react";
import {Download,LockKeyhole,RefreshCw} from "lucide-react";
import {actions,fallbackReport,send,type Action,type Report,type Signup} from "./visitor";
import "./insights.css";

function download(rows:Signup[]){
  const quote=(value:string)=>{
    const safe=/^[\s]*[=+@-]/.test(value)?"'"+value:value;
    return '"'+safe.replaceAll('"','""')+'"';
  };
  const data=[["Name","Email","Interest","Date","Country"],...rows.map(r=>[r.name,r.email,r.interest,r.date,r.country])];
  const csv=data.map(row=>row.map(quote).join(",")).join("\r\n");
  const a=document.createElement("a");
  a.href=URL.createObjectURL(new Blob(["\ufeff",csv],{type:"text/csv;charset=utf-8"}));
  a.download="gather-waitlist.csv";
  a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000);
}

export default function Owner({localOnly=false}:{localOnly?:boolean}){
  const [report,setReport]=useState<Report>();
  const [error,setError]=useState(false);
  const [busy,setBusy]=useState(false);
  const [shared,setShared]=useState(false);
  const password=useRef("");
  async function refresh(){
    setError(false);setShared(Boolean(password.current));
    if(!password.current){setReport(fallbackReport());return}
    setBusy(true);
    try{setReport(await send({type:"report",key:password.current}))}
    catch{setError(true);setReport(undefined);password.current=""}
    finally{setBusy(false)}
  }
  async function toggleStock(id:string,sold:boolean){
    setBusy(true);setError(false);
    try{
      const result=await send({type:"setStock",key:password.current,id,sold});
      setReport(current=>current&&{...current,sold:result.sold});
    }catch{setError(true)}
    finally{setBusy(false)}
  }
  const visits=report?.places.reduce((total,p)=>total+p.visits,0)||0;
  return <main className="gi-owner">
    <header><a href="/"><Brand/></a><span>Owner view</span></header>
    {!report?<section className="gi-lock">
      <LockKeyhole/><h1>Owner dashboard</h1>
      {!localOnly&&<form onSubmit={e=>{
        e.preventDefault();
        password.current=String(new FormData(e.currentTarget).get("key")).trim();
        void refresh();
      }}>
        <label>Owner key<input type="password" required name="key" autoComplete="current-password"/></label>
        <button className="gi-primary" disabled={busy}>View shared report</button>
        {error&&<p role="alert">Couldn’t open the report. Check your key and connection.</p>}
      </form>}
      <button onClick={()=>{password.current="";void refresh()}}>Show this browser’s offline records</button>
      <p>Offline records only include events or registrations that could not reach the shared server.</p>
    </section>:<>
      <div className="gi-row"><h1>{shared?"Studio overview":"This browser only"}</h1>
        <button onClick={refresh} disabled={busy}><RefreshCw size={15}/> Refresh</button>
        <button onClick={()=>{password.current="";setReport(undefined)}}>Lock</button>
      </div>
      {shared&&<section>
        <details><summary>Stock availability · {report.sold?.length||0} out of stock</summary>
          <p>Check an item to mark it out of stock. Shoppers can still design and preview it.</p>
          {error&&<p role="alert">Could not save stock. Refresh and try again.</p>}
          {report.readOnly&&<p>This deployment manages availability through GATHER_OUT_OF_STOCK.</p>}
          <fieldset disabled={busy||report.readOnly} className="gi-stock">
            {catalog.map(t=><label key={t.typeId}><input type="checkbox" checked={report.sold?.includes(t.typeId)||false}
              onChange={e=>toggleStock(t.typeId,e.target.checked)}/> {t.label}</label>)}
          </fieldset>
        </details>
      </section>}
      <div className="gi-cards">{[["Visits",visits],["Button clicks",report.counts.click||0],["Waitlist",report.signups.length],["Demo orders",report.counts.confirmed||0]].map(([name,count])=>
        <section key={name}><span>{name}</span><b>{count}</b></section>)}</div>
      <section><h2>Conversion events</h2>
        <div className="gi-events">{Object.entries(actions).map(([code,label])=>
          <div key={code}>{label}<b>{report.counts[code as Action]||0}</b></div>)}</div>
      </section>
      <section><h2>Visits by location</h2>
        <p>Approximate visits, including repeat visits. Unknown means the lookup was unavailable.</p>
        <div className="gi-table"><table><thead><tr><th>Country</th><th>Region</th><th>City</th><th>Visits</th><th>Share</th></tr></thead>
          <tbody>{report.places.map((p,i)=><tr key={i}><td>{p.country}</td><td>{p.region}</td><td>{p.city}</td><td>{p.visits}</td>
            <td><meter min={0} max={visits||1} value={p.visits} aria-label={p.city+" share"}/> {Math.round(p.visits*100/(visits||1))}%</td></tr>)}</tbody>
        </table></div>
      </section>
      <section><div className="gi-row"><h2>Waitlist signups</h2>
        <button className="gi-primary" disabled={!report.signups.length} onClick={()=>download(report.signups)}><Download size={16}/>Export to CSV</button></div>
        <div className="gi-table"><table><thead><tr><th>Name</th><th>Email</th><th>Interest</th><th>Date</th><th>Country</th></tr></thead>
          <tbody>{report.signups.map(s=><tr key={s.email}><td>{s.name}</td><td>{s.email}</td><td>{s.interest}</td><td>{new Date(s.date).toLocaleDateString()}</td><td>{s.country}</td></tr>)}</tbody>
        </table></div>
      </section>
    </>}
  </main>;
}
