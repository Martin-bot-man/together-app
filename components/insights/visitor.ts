export const interests=["Photo Books","Mugs","Calendars","Gifts"];
export const actions={start:"Start creating",preview:"Preview",add:"Add to cart",checkout:"Checkout",confirmed:"Order confirmations",waitlist:"Open waitlist",signup:"Waitlist signups"};
export type Action=keyof typeof actions|"click";
type LocationInfo={country:string;region:string;city:string};
export type Signup={name:string;email:string;interest:string;date:string;country:string};
export type Report={readOnly?:boolean;sold?:string[];counts:Partial<Record<Action,number>>;places:(LocationInfo&{visits:number})[];signups:Signup[]};
export const blank=():Report=>({counts:{},places:[],signups:[]});
const storageKey="gather-insights-v1";
const unknown={country:"Unknown",region:"Unknown",city:"Unknown"};
let place=Promise.resolve(unknown);
let batch:Report["counts"]={};
let timer:ReturnType<typeof setTimeout>|undefined;
let initialized=false;
let optedOut=false;
export function fallbackReport():Report{
  try{return JSON.parse(localStorage.getItem(storageKey)||"null")||blank()}catch{return blank()}
}

export async function send(payload:object){
  const response=await fetch("/api/insights",{
    method:"POST",headers:{"Content-Type":"application/json","X-Gather-Insights":"1"},
    credentials:"omit",referrerPolicy:"no-referrer",redirect:"error",keepalive:true,
    body:JSON.stringify(payload),signal:AbortSignal.timeout(5500)
  });
  if(!response.ok)throw new Error(String(response.status));
  return response.json();
}

function fallback(mutate:(report:Report)=>void){
  const report=fallbackReport();
  mutate(report);
  localStorage.setItem(storageKey,JSON.stringify(report));
}

async function locate():Promise<LocationInfo>{
  try{
    const response=await fetch("https://ipapi.co/json/",{credentials:"omit",referrerPolicy:"no-referrer",signal:AbortSignal.timeout(2800)});
    if(!response.ok)return unknown;
    const data=await response.json();
    const label=(s:unknown)=>typeof s==="string"&&s.trim()?s.trim().slice(0,80):"Unknown";
    return {country:label(data.country_name),city:label(data.city),region:label(data.region)};
  }catch{return unknown}
}

function flush(){
  clearTimeout(timer);
  if(!Object.keys(batch).length)return;
  const counts=batch;
  batch={};
  void send({type:"events",counts}).catch(()=>{
    try{fallback(report=>{
      for(const key of Object.keys(counts) as Action[])report.counts[key]=(report.counts[key]||0)+(counts[key]||0);
    })}catch{/* Browser data disabled. */}
  });
}
export function eventCount(action:Action){
  if(optedOut)return;
  batch[action]=(batch[action]||0)+1;
  clearTimeout(timer);timer=setTimeout(flush,500);
}
export function track(){
  if(location.pathname==="/admin"||location.search==="?owner")return;
  optedOut=navigator.doNotTrack==="1"||("globalPrivacyControl" in navigator&&!!navigator.globalPrivacyControl);
  if(initialized||optedOut)return;
  initialized=true;
  place=locate();
  void place.then(async geo=>{
    try{await send({type:"visit",...geo});window.dispatchEvent(new Event("gather-totals"))}
    catch{
      try{fallback(report=>{
        const row=report.places.find(p=>p.country===geo.country&&p.city===geo.city&&p.region===geo.region);
        if(row)row.visits++;else report.places.push({...geo,visits:1});
      })}catch{/* Browser data disabled. */}
    }
  });
  if(location.search==="?memories")eventCount("start");
  document.addEventListener("click",e=>{
    if(!(e.target instanceof Element))return;
    const button=e.target.closest("button");
    if(!button||button.disabled||location.pathname==="/admin")return;
    eventCount("click");
    const action=button.dataset.event;
    if(action&&Object.hasOwn(actions,action))eventCount(action as Action);
  },true);
  window.addEventListener("pagehide",flush);
  document.addEventListener("visibilitychange",()=>{if(document.hidden)flush()});
}

export async function register(name:string,email:string,interest:string){
  const {country}=await place;
  const row={name:name.trim(),email:email.trim().toLowerCase(),interest,country,date:new Date().toISOString()};
  try{
    const result=await send({type:"signup",...row});
    if(!result.ok)throw Error();
    try{
      const report=fallbackReport();
      if(report.signups.some(s=>s.email===row.email)){
        report.signups=report.signups.filter(s=>s.email!==row.email);
        report.counts.signup=report.signups.length;
        localStorage.setItem(storageKey,JSON.stringify(report));
      }
    }catch{/* The server already confirmed this registration. */}
    window.dispatchEvent(new Event("gather-totals"));
    return true;
  }catch(error){
    if(error instanceof Error&&error.message==="400")throw error;
    fallback(report=>{
      if(!report.signups.some(s=>s.email===row.email)){
        report.signups.unshift(row);
        report.counts.signup=report.signups.length;
      }
    });
    return false;
  }
}
