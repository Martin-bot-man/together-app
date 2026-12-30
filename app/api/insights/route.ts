import {insights} from "../../../lib/insights-server";

export async function POST(request:Request){
  try{return await insights(request,true)}
  catch{
    console.error("Gather insights storage request failed. Check database access and schema permissions.");
    return Response.json({available:false},{status:503});
  }
}
