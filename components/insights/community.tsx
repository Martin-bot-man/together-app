// Decorative portraits from Gather's sample scenes, independent of signup data.
export function Community(){
  return <span className="gi-faces" aria-hidden="true">
    <span style={{backgroundImage:"url(/trips/family.webp)",backgroundSize:"540%",backgroundPosition:"25% 23%"}}/>
    <span style={{backgroundImage:"url(/products/decor.webp)",backgroundSize:"560%",backgroundPosition:"48% 32%"}}/>
    <span style={{backgroundImage:"url(/trips/family.webp)",backgroundSize:"520%",backgroundPosition:"79% 13%"}}/>
    <span style={{backgroundImage:"url(/products/decor.webp)",backgroundSize:"540%",backgroundPosition:"65% 37%"}}/>
  </span>;
}

// The owner confirmed an external list. Accounts may overlap with web signups.
const verifiedMinimum=5000;
const format=new Intl.NumberFormat("en");
export function WaitlistCount({total=0,stale=false}:{total?:number;stale?:boolean}){
  return <span className="gi-count"><b>{format.format(Math.max(verifiedMinimum,total))}+</b> on the waitlist{stale&&total>verifiedMinimum?" · last known":""}</span>;
}
