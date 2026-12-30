import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import {build} from "esbuild";
import {compile} from "tailwindcss";
import sharp from "sharp";
import { guides } from "../build/guides.js";

const read = (path) => readFile(new URL(path, import.meta.url), "utf8");
if (guides.length !== 5) throw Error("Update the worker ballot length before changing the deck.");
const files = [...guides.map(g=>g.photo),"karura.webp","coffee.webp","mosaic.webp","oldtown.webp"];
const images = await Promise.all(files.map(async file => {
  const bytes = await readFile(new URL("../public/trips/" + file, import.meta.url));
  return (await sharp(bytes).resize({width:1024,withoutEnlargement:true}).webp({quality:77}).toBuffer()).toString("base64");
}));
const escapes = await Promise.all(Array.from({length:95},async (_,i)=>{
  const file=new URL("../public/escapes/"+i+".webp",import.meta.url);
  if([51,6,58,76,40,84].includes(i))return (await readFile(file)).toString("base64");
  return (await sharp(await readFile(file)).resize({width:320,withoutEnlargement:true}).webp({quality:53}).toBuffer()).toString("base64");
}));
images.push(...escapes);
const hats=await readdir(new URL("../public/hats/",import.meta.url));
const paths=["/trips/together.webp","/trips/family.webp",...hats.filter(n=>n.endsWith(".webp")).map(n=>"/hats/"+n)];
const photos=Object.fromEntries(await Promise.all(paths.map(async path=>[
  path,(await readFile(new URL("../public"+path,import.meta.url))).toString("base64")
])));
const {outputFiles} = await build({
  plugins:[{name:"studio-tailwind",setup(builder){
    builder.onLoad({filter:/maker\/utilities\.css$/},async ({path})=>{
      const css=await compile(await readFile(path,"utf8"));
      return {contents:css.build([]),loader:"css"};
    });
  }}],
  entryPoints:["beta/client.js"], loader:{".js":"jsx",".woff2":"dataurl"}, bundle:true, minify:true, jsx:"automatic",
  outdir:"build", write:false, define:{"process.env.NODE_ENV":'"production"'},
});
const page = (await read("page.html")).replace("<head>","<head><!-- "+(await read("../public/inter-license.txt")).replaceAll("--","—")+" -->").replace("__STYLE__",()=>outputFiles.find(f=>f.path.endsWith(".css")).text);
const script = outputFiles.find(f=>f.path.endsWith(".js")).text;
const source = await read("server.mjs") + "\nconst page=" + JSON.stringify(page) +
  ";\nconst photos="+JSON.stringify(photos)+";\nconst images=" + JSON.stringify(images) + ";\nconst script="+JSON.stringify(script)+";\n";
await mkdir(new URL("../build/", import.meta.url), {recursive:true});
await writeFile(new URL("../build/trip-match.mjs", import.meta.url), source);
await build({entryPoints:["lib/insights-server.ts"],platform:"node",format:"esm",outfile:"build/insights-server.mjs"});
