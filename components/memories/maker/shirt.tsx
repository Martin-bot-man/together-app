import {useState,type CSSProperties} from "react";
import {useMaker} from "./project";
import type {Design} from "./model";

const colors={White:"#ffffff",Black:"#29292e",Navy:"#344767",Pine:"#326458",Clay:"#c85b45",Rose:"#f4bfc9",Sky:"#9bcff7",Sand:"#e4d2b0"};
const measurements={XS:[44,64],S:[47,67],M:[50,70],L:[53,73],XL:[56,76],"2XL":[60,79],"3XL":[64,82]};
export type Color=keyof typeof colors;
export type Size=keyof typeof measurements;
const sizes=Object.keys(measurements) as Size[];

export function fabric(design:Design,back=false){
  return {"--fabric":colors[design.shirtColor??"White"],"--face":back?"100%":"0%","--sleeve":design.typeId==="crew"?"0%":"100%"} as CSSProperties;
}

export function Variants({design,onChange}:{design:Design;onChange:(next:Design)=>void}){
  const color=design.shirtColor??"White";
  return <>
    <label>Colour <select value={color} onChange={e=>onChange({...design,shirtColor:e.target.value as Color})}>
      {Object.keys(colors).map(c=><option key={c}>{c}</option>)}
    </select></label>
    <label>Size <select value={design.shirtSize??"M"} onChange={e=>onChange({...design,shirtSize:e.target.value as Size})}>
      {sizes.map(s=><option key={s}>{s}</option>)}
    </select></label>
  </>;
}

export function ShirtOptions(){
  const {design,configure}=useMaker();
  const [width,setWidth]=useState(""),[length,setLength]=useState("");
  const [inches,setInches]=useState(false);
  const unit=inches?2.54:1;
  const display=(cm:number)=>+(cm/unit).toFixed(1);
  const distance=(s:Size)=>Math.hypot(measurements[s][0]-Number(width)*unit,measurements[s][1]-Number(length)*unit);
  const best=sizes.reduce((a,b)=>distance(a)<=distance(b)?a:b);
  return <div className="mm-shirts">
    <div className="mm-options">
      <Variants design={design} onChange={configure}/>
      {(Object.keys(colors) as Color[]).map(c=><button key={c} style={{background:colors[c]}} title={c} aria-label={c}
        aria-pressed={c===(design.shirtColor??"White")} onClick={()=>configure({...design,shirtColor:c})}/>)}
    </div>
    <details>
      <summary>Find my size · demo measurements</summary>
      <p>Lay a favourite tee flat. Measure armpit to armpit and shoulder to hem. Sample dimensions only, pending supplier confirmation.</p>
      <div className="mm-options">
        <select aria-label="Measurement unit" value={inches?"in":"cm"} onChange={e=>{setInches(e.target.value==="in");setWidth("");setLength("")}}><option>cm</option><option>in</option></select>
        <label>Width <input type="number" min="1" step="any" value={width} onChange={e=>setWidth(e.target.value)}/></label>
        <label>Length <input type="number" min="1" step="any" value={length} onChange={e=>setLength(e.target.value)}/></label>
        {+width>0&&+length>0&&(distance(best)>6?<span>No close match</span>:<button onClick={()=>configure({...design,shirtSize:best})}>Use closest size · {best}</button>)}
      </div>
      <div className="mm-options">{sizes.map(s=><button key={s} aria-pressed={s===(design.shirtSize??"M")} onClick={()=>configure({...design,shirtSize:s})}>{s} · {measurements[s].map(display).join(" × ")}</button>)}</div>
    </details>
  </div>;
}
