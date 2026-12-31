const json=(data,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"no-store"}});
// Hosted beta uses its own D1 database. Only aggregates can be read publicly.
async function publicInsights(req,db,stock){
  if(req.method!=="POST"||req.headers.get("x-gather-insights")!=="1")return json({},403);
  if(Number(req.headers.get("content-length"))>4096)return json({},413);
  const raw=await req.text();
  if(raw.length>4096)return json({},413);
  let data;
  try{data=JSON.parse(raw)}catch{return json({},400)}
  if(data?.type==="stock")return json({sold:(stock||"").split(",").map(id=>id.trim()).filter(Boolean)});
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
    try{return await publicInsights(req,env.DB,env.GATHER_OUT_OF_STOCK)}catch{return json({},503)}
  }
  if(["/match","/anywhere","/my-trips","/ballot","/demo"].includes(path))return Response.redirect(new URL("/",req.url),302);
  if(path==="/match.js")return new Response(script,{headers:{"Content-Type":"text/javascript; charset=utf-8","Cache-Control":"no-cache"}});
  const photo=/^\/photo([0-8])\.webp$/.exec(path);
  if(Object.hasOwn(photos,path)||photo){
    const data=Uint8Array.from(atob(photos[path]??images[Number(photo[1])]),c=>c.charCodeAt(0));
    return new Response(data,{headers:{"Content-Type":"image/webp","Cache-Control":"public,max-age=86400"}});
  }
  if(Object.hasOwn(assets,path)){
    const type=path.endsWith(".png")?"image/png":path.endsWith(".js")?"text/javascript":"application/manifest+json";
    return new Response(Uint8Array.from(atob(assets[path]),c=>c.charCodeAt(0)),{headers:{"Content-Type":type}});
  }
  if(path==="/icon.svg")return new Response(icon,{headers:{"Content-Type":"image/svg+xml"}});
  if(path!=="/"&&path!=="/welcome")return new Response("Not found",{status:404});
  return new Response(page,{headers:{"Content-Type":"text/html; charset=utf-8","Referrer-Policy":"no-referrer","X-Content-Type-Options":"nosniff","Content-Security-Policy":"default-src 'self'; connect-src 'self' https://ipapi.co; img-src 'self' blob: data:; font-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"}});
}};
export default worker;
