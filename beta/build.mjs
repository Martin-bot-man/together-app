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
const hats=await readdir(new URL("../public/hats/",import.meta.url));
const products=await readdir(new URL("../public/products/",import.meta.url));
const paths=[...products.filter(n=>n.endsWith(".webp")).map(n=>"/products/"+n),"/trips/family.webp",...hats.filter(n=>n.endsWith(".webp")).map(n=>"/hats/"+n)];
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
  external:["/icon.svg","/products/shirts.webp"], outdir:"build", write:false, define:{"process.env.NODE_ENV":'"production"'},
});
const page = (await read("page.html")).replace("<head>","<head><!-- "+(await read("../public/inter-license.txt")).replaceAll("--","—")+" -->").replace("__STYLE__",()=>outputFiles.find(f=>f.path.endsWith(".css")).text);
const script = outputFiles.find(f=>f.path.endsWith(".js")).text;
const assets={};
for(const name of ["manifest.webmanifest","gather-sw.js","gather-sun-apple.png","gather-sun-192.png","gather-sun-512.png","gather-sun-maskable.png"]){
  assets["/"+name]=(await readFile(new URL("../public/"+name,import.meta.url))).toString("base64");
}
const source = "const assets="+JSON.stringify(assets)+";\n"+"const icon="+JSON.stringify(await read("../app/icon.svg"))+";\n"+await read("server.mjs") + "\nconst page=" + JSON.stringify(page) +
  ";\nconst photos="+JSON.stringify(photos)+";\nconst images=" + JSON.stringify(images) + ";\nconst script="+JSON.stringify(script)+";\n";
await mkdir(new URL("../build/", import.meta.url), {recursive:true});
await writeFile(new URL("../build/trip-match.mjs", import.meta.url), source);
await build({entryPoints:["lib/insights-server.ts"],bundle:true,external:["@libsql/client"],platform:"node",format:"esm",outfile:"build/insights-server.mjs"});
await build({entryPoints:["lib/collection.ts"],platform:"node",format:"esm",outfile:"build/collection.mjs"});
