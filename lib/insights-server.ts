import {catalog} from "../components/memories/maker/catalog";
import {createClient} from "@libsql/client";
import {pathToFileURL} from "node:url";
import {mkdirSync,readFileSync,writeFileSync} from "node:fs";
import {join} from "node:path";
import {randomBytes,timingSafeEqual} from "node:crypto";

const actions=["click","start","preview","add","checkout","confirmed","waitlist"];
const types=["Photo Books","Mugs","Calendars","Gifts"];
const directory=process.env.GATHER_INSIGHTS_DIR||join(process.cwd(),".gather-data");
function ownerKey(){
  if(process.env.GATHER_OWNER_KEY)return process.env.GATHER_OWNER_KEY;
  const path=join(directory,"owner-key");
  try{writeFileSync(path,randomBytes(24).toString("hex")+"\n",{mode:0o600,flag:"wx"})}
  catch(error){if((error as NodeJS.ErrnoException).code!=="EEXIST")throw error}
  return readFileSync(path,"utf8").trim();
}

function clean(value:unknown,max=80){
  return typeof value==="string"?value.replace(/[\u0000-\u001f]/g," ").trim().slice(0,max):"";
}

export async function insights(request:Request,canRead=false){
  const reply=(value:unknown,status=200)=>Response.json(value,{status,headers:{"Cache-Control":"no-store"}});
  if(request.method!=="POST"||request.headers.get("x-gather-insights")!=="1")return reply({},403);
  const raw=await request.text();
  if(raw.length>4096)return reply({},413);
  let data;
  try{data=JSON.parse(raw)}catch{return reply({},400)}
  if(!data||typeof data!=="object")return reply({},400);
  // A deployment with no writable database can publish a read-only stock list.
  const fixed=process.env.GATHER_OUT_OF_STOCK;
  if(fixed!==undefined&&data.type==="stock"){
    const ids=fixed.split(",").map(id=>id.trim());
    return reply({sold:catalog.filter(t=>ids.includes(t.typeId)).map(t=>t.typeId)});
  }
  if(fixed!==undefined&&data.type==="setStock")return reply({},409);
  const url=process.env.TURSO_DATABASE_URL?.trim();
  const authToken=process.env.TURSO_AUTH_TOKEN?.trim();
  if(url||authToken||process.env.VERCEL){
    if(!url||!authToken||!/^((libsql)|(https)):\/\//.test(url)){
      console.error("Gather insights configuration missing or invalid",!url?"TURSO_DATABASE_URL":!authToken?"TURSO_AUTH_TOKEN":"database URL protocol");
      return reply({available:false,reason:"storage_unconfigured"},503);
    }
  }else mkdirSync(directory,{recursive:true,mode:0o700});
  const key=url?process.env.GATHER_OWNER_KEY?.trim()||"":ownerKey();
  if(data.type==="report"||data.type==="setStock"){
    const input=Buffer.from(typeof data.key==="string"?data.key:"");
    const expected=Buffer.from(key);
    if(!canRead||!key||input.length!==expected.length||!timingSafeEqual(input,expected))return reply({},403);
  }
  const db=createClient({url:url||pathToFileURL(join(directory,"insights.sqlite")).href,authToken});
  const rows=async(sql:string)=>(await db.execute(sql)).rows;
  const run=(sql:string,...args:(string|number)[])=>db.execute({sql,args});
  try{
    await db.executeMultiple(`
      CREATE TABLE IF NOT EXISTS unavailable (id TEXT PRIMARY KEY);
      CREATE TABLE IF NOT EXISTS counts (event TEXT PRIMARY KEY, total INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS places (country TEXT,region TEXT,city TEXT,visits INTEGER NOT NULL,
        PRIMARY KEY(country,region,city));
      CREATE TABLE IF NOT EXISTS signups (email TEXT PRIMARY KEY COLLATE NOCASE,name TEXT,interest TEXT,country TEXT,date TEXT);`);
    const inventory=async()=>(await rows("SELECT id FROM unavailable")).map(row=>row.id);
    if(data.type==="setStock"){
      if(!catalog.some(t=>t.typeId===data.id)||typeof data.sold!=="boolean")return reply({},400);
      await run(data.sold?"INSERT OR IGNORE INTO unavailable VALUES (?)":"DELETE FROM unavailable WHERE id=?",data.id);
      return reply({sold:await inventory()});
    }
    if(data.type==="stock")return reply({sold:await inventory()});
    if(data.type==="totals"){
      return reply((await rows("SELECT (SELECT COUNT(*) FROM signups) AS waitlist, (SELECT COALESCE(SUM(visits),0) FROM places) AS visits"))[0]);
    }
    const count="INSERT INTO counts VALUES (?,?) ON CONFLICT(event) DO UPDATE SET total=total+excluded.total";
    const country=clean(data.country)||"Unknown";
    if(data.type==="report"){
      return reply({
        sold:fixed===undefined?await inventory():fixed.split(",").map(id=>id.trim()).filter(Boolean),readOnly:fixed!==undefined,
        counts:Object.fromEntries((await rows("SELECT * FROM counts")).map(row=>[row.event,row.total])),
        places:await rows("SELECT * FROM places ORDER BY visits DESC"),
        signups:await rows("SELECT * FROM signups ORDER BY date DESC")
      });
    }
    if(data.type==="visit"){
      await run("INSERT INTO places VALUES (?,?,?,1) ON CONFLICT(country,region,city) DO UPDATE SET visits=visits+1",country,clean(data.region)||"Unknown",clean(data.city)||"Unknown");
    }else if(data.type==="events"){
      for(const action of actions){
        const n=data.counts?.[action];
        if(Number.isSafeInteger(n)&&n>0&&n<=1000)await run(count,action,n);
      }
    }else if(data.type==="signup"){
      const name=clean(data.name,100),email=clean(data.email,254).toLowerCase();
      if(!name||!/^\S+@[^\s@]+\.[^\s@]+$/.test(email)||!types.includes(data.interest))return reply({},400);
      const result=await run("INSERT OR IGNORE INTO signups VALUES (?,?,?,?,?)",email,name,data.interest,country,new Date().toISOString());
      if(result.rowsAffected)await run(count,"signup",1);
    }else return reply({},400);
    return reply({ok:true});
  }finally{db.close()}
}
