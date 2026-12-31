import {ShirtOptions} from "./shirt";
import {HatView} from "./hat";
import {useEffect,useMemo,useRef} from "react";
import {bookSizes,bookPrice,maxPages,catalog,categories,lookup} from "./catalog";
import {samples,slot,trayNotice} from "./model";
import {useMaker} from "./project";
import {useVisible} from "./media";
import {render} from "./artwork";

export function ProductSwitcher(){
  const m=useMaker(),t=m.spec;
  const nav=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    for(const active of nav.current!.querySelectorAll<HTMLElement>('[aria-pressed="true"]')){
      const row=active.parentElement!;
      row.scrollLeft+=active.getBoundingClientRect().left-row.getBoundingClientRect().left-(row.clientWidth-active.clientWidth)/2;
    }
  },[t]);
  return <div ref={nav} className="mm-catalog">
    <nav className="mm-products flex items-center" aria-label="Product categories">
      {categories.map(category=>{
        const first=catalog.find(s=>s.category===category)!;
        const current=category===t.category;
        return <button key={category} aria-pressed={current}
          onClick={()=>m.switchTo(current?t:lookup(m.project.designs[first.product].typeId))}>{category}</button>;
      })}
    </nav>
    <div className="mm-type-row">
    {m.product==="book"&&<label className="mm-length">Book length
      <select aria-label="Book length" value={m.price.units} onChange={e=>m.setLength(Number(e.target.value))}>
        {!bookSizes.includes(m.price.units)&&<option value={m.price.units}>{m.price.units} pages</option>}
        {bookSizes.map(n=><option key={n} value={n}>{n} pages · {m.money(bookPrice(t,n)+(m.design.upgraded?t.delta:0))}</option>)}
      </select>
    </label>}
    <nav className="mm-types" aria-label="Product types">
      {catalog.filter(s=>s.category===t.category).map(s=>
        <button key={s.typeId} aria-pressed={s===t} onClick={()=>m.switchTo(s)}>
          {s.product==="hat"&&<span className="mm-swatch" style={{backgroundImage:"url(/hats/"+s.typeId+"-front.webp)"}}/>}
          {s.label}<small>{m.stock.sold.includes(s.typeId)?"Out of stock":"from "+m.money(s.basePrice)}</small>
        </button>)}
    </nav>
    </div>
    {t.product==="shirt"&&<ShirtOptions/>}
  </div>;
}

const styles=[
  ["Gallery","#ffffff","#292524","Inset","Modern",1],
  ["Archive","#efe9dd","#3f352a","Double","Editorial",2],
  ["After dark","#292524","#fafaf9","Inset","Modern",4],
  ["Panorama","#fafaf9","#292524","None","Editorial",1],
  ["Postcard","#e7e5e4","#292524","Inset","Typewriter",2],
  ["Keepsake","#fffaf1","#51423a","Double","Script",1],
  ["Contact sheet","#ffffff","#292524","Inset","Modern",4],
  ["Diptych","#292524","#fafaf9","None","Modern",2]
] as const;

function DesignCard({index}:{index:number}){
  const {spec,current,design,ensure,active,update,notify}=useMaker();
  const {ref,visible}=useVisible<HTMLCanvasElement>();
  const [label,bg,color,border,font,count]=styles[index];
  const offset=catalog.indexOf(spec)+index;
  const preview=useMemo(()=>{
    const photos=current.slots.filter(s=>s.id&&!s.placeholder);
    return {...current,bg,color,border,font,slots:Array.from({length:count},(_,n)=>
      photos[n]??{...current.slots[0],id:samples[(offset+n)%samples.length],placeholder:true,x:50,y:50,zoom:1})};
  },[current,bg,color,border,font,count,offset]);
  useEffect(()=>{
    if(!visible)return;
    let live=true;
    void ensure([preview]).then(loaded=>{
      if(live&&ref.current)render(ref.current,preview,spec.typeId,loaded,design.year,active,.24);
    });
    return ()=>{live=false};
  },[visible,ref,preview,spec,ensure,design.year,active]);
  function apply(){
    const next={...preview,slots:preview.slots.map(s=>s.placeholder?{...slot(s.id),placeholder:true}:s)};
    update(next);
    notify(trayNotice(design,{...design,pages:design.pages.map((p,i)=>i===active?next:p)}));
    if(innerWidth<=700)document.querySelector(".mm-body")?.scrollTo({top:0});
  }
  return <button onClick={apply}><HatView page={preview} spec={spec} index={active}><canvas ref={ref}/></HatView>{label}</button>;
}

export function Gallery(){
  const m=useMaker(),t=m.spec;
  const unit=m.product==="book"?"pages":"months";
  const monthly=t.editorMode==="calendar_flip";
  return <>
    <h3>{t.label} · {m.money(m.price.price)}</h3>
    <label>Finish<select value={m.design.upgraded?"upgrade":"standard"}
      onChange={e=>m.configure({...m.design,upgraded:e.target.value==="upgrade"})}>
      <option value="standard">Standard</option>
      <option value="upgrade">{t.upgrade} +{m.money(t.delta)}</option>
    </select></label>
    {!!t.extraUnitPrice&&<>
      <p>{m.price.units} {unit} · {t.includedUnits} included · {m.money(t.extraUnitPrice)} per extra {monthly?"month":"page"}
        {m.price.extras>0&&" (+"+m.money(m.price.surcharge)+")"}</p>
      {m.product==="book"&&<button className="mm-outline" disabled={m.price.units>=maxPages} onClick={m.addPages}>{m.price.units===maxPages-1?"Add one page":"Add two pages"}</button>}
      {monthly&&<div className="flex">
        <button className="mm-outline" disabled={m.design.pages.length>=24} onClick={m.addPages}>Add month</button>
        <button disabled={m.design.pages.length<=12} onClick={()=>{
          const pages=m.design.pages.slice(0,-1);
          m.pages(pages);m.select(Math.min(m.active,pages.length-1));
          m.notify(trayNotice(m.design,{...m.design,pages}));
        }}>Remove last</button>
      </div>}
    </>}
    <p>Choose a design for {monthly?"this month":m.product==="book"?m.active?"page "+m.active:"the cover":t.allowedZones[m.active].toLowerCase()+" artwork"}.</p>
    <div className="mm-gallery" aria-label={t.label+" designs"}>
      {styles.map((_,i)=><DesignCard key={i} index={(i+catalog.indexOf(t))%styles.length}/>)}
    </div>
  </>;
}
