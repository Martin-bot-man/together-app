// A bounded, single-process inbox. Only the organiser gets a read token.
type Inbox={owner:string;photos:Map<string,string>};
const boxes=new Map<string,Inbox>();
const limit=1100000;
function reply(data:object,status=200){
  return Response.json(data,{status,headers:{"Cache-Control":"no-store"}});
}
export async function collection(req:Request){
  if(req.method!=="POST"||req.headers.get("x-gather-collection")!=="1")return reply({},403);
  const length=Number(req.headers.get("content-length"));
  if(!length||length>limit)return reply({},413);
  const body=await req.json().catch(()=>null);
  if(!body)return reply({},400);
  if(body.action==="create"){
    if(boxes.size>=40)return reply({},429);
    const key=crypto.randomUUID(),owner=crypto.randomUUID();
    boxes.set(key,{owner,photos:new Map()});
    setTimeout(()=>boxes.delete(key),3600000).unref();
    return reply({key,owner});
  }
  const box=boxes.get(body.key);
  if(!box)return reply({},404);
  if(body.action==="send"){
    if(box.photos.size>=12||Array.from(boxes.values()).reduce((n,b)=>n+b.photos.size,0)>=48)return reply({},429);
    if(typeof body.photo!=="string"||!/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/=]+$/.test(body.photo))return reply({},400);
    box.photos.set(crypto.randomUUID(),body.photo);
    return reply({ok:true});
  }
  if(body.owner!==box.owner)return reply({},403);
  if(body.action==="close"){boxes.delete(body.key);return reply({ok:true})}
  if(body.action==="list")return reply({photos:Array.from(box.photos)});
  return reply({},400);
}
