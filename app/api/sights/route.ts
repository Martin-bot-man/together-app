import { readFile } from "node:fs/promises";
import path from "node:path";

type City = [string, string, number, number];
type Landmark = {title:string; pageid:number; description?:string};
let places: Promise<Map<string, City>> | undefined;

async function directory() {
  const raw = await readFile(path.join(process.cwd(), "public", "cities.json"), "utf8");
  const rows: City[] = JSON.parse(raw);
  const catalog = new Map<string, City>();
  for (const row of rows) {
    const label = row[0] + ", " + row[1];
    if (!catalog.has(label)) catalog.set(label,row);
  }
  return catalog;
}

export async function GET(request: Request) {
  // Send only the catalogue centre. No device coordinates or arbitrary search strings.
  const name = new URL(request.url).searchParams.get("city") ?? "";
  const city = (await (places ??= directory())).get(name);
  if (!city) return Response.json([]);
  const params = new URLSearchParams({
    action:"query", generator:"geosearch", prop:"description", ggscoord:city[2]+"|"+city[3],
    ggsradius:"10000", ggslimit:"50", format:"json",
  });
  try {
    const result = await fetch("https://en.wikipedia.org/w/api.php?"+params, {
      headers:{"User-Agent":"GatherCityGuide/1.0 (https://github.com/Martin-bot-man/together-app)"},
      signal:AbortSignal.timeout(6500), redirect:"error",
    });
    if (!result.ok) throw Error();
    const rows: Landmark[] = Object.values((await result.json()).query.pages);
    const sights = rows.filter(row => Number.isInteger(row.pageid) && row.description &&
      !/former|defunct|closed|demolished|destroyed|historic site of|disused/i.test(row.description) &&
      /museum|cathedral|park\b|palace|theat(re|er)|garden|beach|market|fort\b|castle|temple|gallery|monument|waterfall|lake\b|mosque|basilica|harbou?r|aquarium|zoo\b/i.test(row.title))
      .slice(0,5).map(({title,pageid})=>({title,pageid}));
    return Response.json(sights, {headers:{"Cache-Control":"public, max-age=86400"}});
  } catch {
    return Response.json([], {status:503});
  }
}
