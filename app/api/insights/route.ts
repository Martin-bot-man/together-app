import {insights} from "../../../lib/insights-server";

export async function POST(request:Request){
  try{return await insights(request,true)}
  catch{return Response.json({available:false},{status:503})}
}
