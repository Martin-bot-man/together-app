import {useContext,useState} from "react";
import {bookSizes,bookPrice,catalog,lookup,type TypeId} from "./maker/catalog";
import {Stock} from "./maker/stock";
import {PriceFormat,shillings} from "./maker/currency";
import s from "./shop.module.css";

export function Business({design}:{design:(id:TypeId,pages?:number)=>void}){
  const [id,choose]=useState<TypeId>("neoprene");
  const [pages,setPages]=useState(25);
  const [qty,quantity]=useState("50");
  const [company,name]=useState("");
  const [date,deadline]=useState("");
  const {sold}=useContext(Stock);
  const money=useContext(PriceFormat);
  const spec=lookup(id),count=Number(qty);
  const valid=Number.isInteger(count)&&count>=1&&count<=10000;
  const unavailable=sold.includes(id);
  const book=spec.product==="book";
  const unit=book?bookPrice(spec,pages):spec.basePrice;
  const total=money(count*unit);
  function download(){
    const lines=["Gather · Corporate gift estimate",company.trim(),new Date().toLocaleDateString(),
      spec.label+(book?" · Cover + "+pages+" pages":""),count+" × "+money(unit),"Estimated subtotal "+total,
      date?"Requested delivery "+date:"Delivery date to be confirmed",
      money===shillings?"Illustrative conversion at KSh 130 per USD":"USD",
      "Demo pricing only. Excludes upgrades, shipping and tax. Availability and delivery require confirmation."];
    const a=document.createElement("a");
    a.href=URL.createObjectURL(new Blob([lines.join("\n")],{type:"text/plain;charset=utf-8"}));
    a.download="Gather-team-estimate.txt";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000);
  }
  return <section className={s.help} id="business">
    <div>
      <h2>Gifts for teams & clients</h2>
      <p>Put your logo on desk mats for new starters, caps for a team event or mugs for clients. Download a cost estimate for approval.</p>
      <button className={s.dark} onClick={()=>design(id,book?pages:undefined)}>Design with your logo</button>
      <p>Upload a transparent PNG in Photos. Your logo fits inside the selected starter frame.</p>
    </div>
    <div className={s.estimate}>
      <label>Company<input maxLength={100} value={company} placeholder="Optional" onChange={e=>name(e.target.value)}/></label>
      <label>Product<select value={id} onChange={e=>choose(e.target.value as TypeId)}>{catalog.map(t=>
        <option key={t.typeId} value={t.typeId}>{t.label}{sold.includes(t.typeId)?" · Out of stock":""}</option>)}</select></label>
      {book&&<label>Interior pages<select value={pages} onChange={e=>setPages(+e.target.value)}>
        {bookSizes.map(n=><option key={n} value={n}>{n} pages + cover</option>)}
      </select></label>}
      <label>Quantity<input type="number" min={1} max={10000} value={qty} onChange={e=>quantity(e.target.value)}/></label>
      <label>Requested delivery<input type="date" value={date} onChange={e=>deadline(e.target.value)}/></label>
      <strong aria-live="polite">{unavailable?"Out of stock":valid?count+" × "+money(unit)+" = "+total:"Enter 1–10,000 units"}</strong>
      <button className={s.dark} disabled={!valid||unavailable} onClick={download}>Download estimate</button>
      <small>Demo estimate only. Excludes upgrades, shipping and tax. Delivery dates require confirmation.</small>
    </div>
  </section>;
}
