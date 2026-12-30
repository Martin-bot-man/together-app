const json=(data,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"no-store"}});
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
async function game(req,db){
  if(req.method!=="POST" || !req.headers.get("content-type")?.startsWith("application/json") ||
     req.headers.get("x-trip-match")!=="1" || Number(req.headers.get("content-length"))>1024) return json({},403);
  const body=await req.json().catch(()=>null);
  if(!body || typeof body.player!=="string" || !uuid.test(body.player)) return json({},400);
  const {action,seats,picks}=body;
  const id=action==="create"?crypto.randomUUID():body.id;
  if(typeof id!=="string" || !uuid.test(id)) return json({},400);
  const player=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(id+body.player)))).join(".");
  if(action==="create"){
    if(!Number.isInteger(seats)||seats<2||seats>8) return json({},400);
    await db.prepare("DELETE FROM rounds WHERE ends < ?").bind(Date.now()).run();
    await db.prepare("INSERT INTO rounds (id,host,seats,ends) VALUES (?,?,?,?)").bind(id,player,seats,Date.now()+172800000).run();
  }
  if(action==="close"){
    const result=await db.prepare("DELETE FROM rounds WHERE id=? AND host=?").bind(id,player).run();
    return result.meta.changes ? json({closed:true}):json({},403);
  }
  if(!["read","vote","create"].includes(action)) return json({},400);
  for(let retry=0;retry<5;retry++){
    const row=await db.prepare("SELECT * FROM rounds WHERE id=? AND ends>?").bind(id,Date.now()).first();
    if(!row)return json({},404);
    const votes=JSON.parse(row.ballots),host=row.host===player;
    if(!host && !votes[player] && Object.keys(votes).filter(p=>p!==row.host).length>=row.seats-1)return json({},410);
    if(action==="vote"){
      if(!Array.isArray(picks)||picks.length!==5||!picks.every(x=>typeof x==="boolean"))return json({},400);
      if(!votes[player]){
        const star=body.star??null;
        if(star!==null&&(!Number.isInteger(star)||picks[star]!==true))return json({},400);
        votes[player]=star===null?picks:[...picks,star];
        const updated=await db.prepare("UPDATE rounds SET ballots=?,revision=revision+1 WHERE id=? AND revision=? AND ends>?").bind(JSON.stringify(votes),id,row.revision,Date.now()).run();
        if(!updated.meta.changes)continue;
      }
    }
    const count=Object.keys(votes).length;
    const out={id,host,count,seats:row.seats,done:!!votes[player]};
    if(count===row.seats && out.done){
      const totals=[0,1,2,3,4].map(i=>Object.values(votes).filter(b=>b[i]).length);
      const high=Math.max(...totals);
      out.likes=high>=2?high:0;
      out.matches=totals.flatMap((x,i)=>x>=2&&x===high?[i]:[]);
      const stars=totals.map((_,i)=>Object.values(votes).filter(b=>b[5]===i).length);
      const best=Math.max(0,...out.matches.map(i=>stars[i]));
      out.starTie=out.matches.some(i=>stars[i]<best);
      out.matches=out.matches.filter(i=>stars[i]===best);
    }
    return json(out);
  }
  return json({},409);
}
// Hosted beta uses its own D1 database. Only aggregates can be read publicly.
async function publicInsights(req,db){
  if(req.method!=="POST"||req.headers.get("x-gather-insights")!=="1")return json({},403);
  if(Number(req.headers.get("content-length"))>4096)return json({},413);
  const raw=await req.text();
  if(raw.length>4096)return json({},413);
  let data;
  try{data=JSON.parse(raw)}catch{return json({},400)}
  if(data?.type==="totals"){
    return json(await db.prepare("SELECT (SELECT COUNT(*) FROM waitlist) AS waitlist, COALESCE((SELECT visits FROM site_visits WHERE id=1),0) AS visits").first());
  }
  if(data?.type==="visit"){
    await db.prepare("INSERT INTO site_visits VALUES (1,1) ON CONFLICT(id) DO UPDATE SET visits=visits+1").run();
  }else if(data?.type==="signup"){
    const clean=(value,max)=>typeof value==="string"?value.trim().slice(0,max):"";
    const name=clean(data.name,100),email=clean(data.email,254).toLowerCase();
    if(!name||!/^\S+@\S+\.\S+$/.test(email)||!["Photo Books","Mugs","Calendars","Gifts"].includes(data.interest))return json({},400);
    await db.prepare("INSERT OR IGNORE INTO waitlist(email,name,interest,country) VALUES (?,?,?,?)")
      .bind(email,name,data.interest,clean(data.country,80)||"Unknown").run();
  }else return json({},403);
  return json({ok:true});
}
const worker={async fetch(req,env){
  const path=new URL(req.url).pathname;
  if(path==="/api/insights"){
    try{return await publicInsights(req,env.DB)}catch{return json({},503)}
  }
  if(path==="/game"){
    try{return await game(req,env.DB)}catch{return json({},503)}
  }
  if(path==="/match.js")return new Response(script,{headers:{"Content-Type":"text/javascript; charset=utf-8","Cache-Control":"no-cache"}});
  const photo=/^\/photo([0-8])\.webp$/.exec(path);
  const escape=/^\/escapes\/([0-9]{1,2})\.webp$/.exec(path);
  if(path==="/trips/together.webp"||photo||(escape&&Number(escape[1])<95)){
    const data=Uint8Array.from(atob(images[photo?Number(photo[1]):escape?9+Number(escape[1]):images.length-1]),c=>c.charCodeAt(0));
    return new Response(data,{headers:{"Content-Type":"image/webp","Cache-Control":"public,max-age=86400"}});
  }
  if(path!=="/")return new Response("Not found",{status:404});
  return new Response(page,{headers:{"Content-Type":"text/html; charset=utf-8","Referrer-Policy":"no-referrer","X-Content-Type-Options":"nosniff","Content-Security-Policy":"default-src 'self'; connect-src 'self' https://ipapi.co; img-src 'self' blob: data:; font-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"}});
}};
export default worker;
