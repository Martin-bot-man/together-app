import { mkdir, readFile, writeFile } from "node:fs/promises";
import sharp from "sharp";
import { guides } from "../build/guides.js";

const read = (path) => readFile(new URL(path, import.meta.url), "utf8");
if (guides.length !== 5) throw Error("Update the worker ballot length before changing the deck.");
const cities = guides.map(g => ({
  name: g.place.split(",")[0],
  country: g.place.endsWith("KE") ? "Kenya" : "Spain",
  idea: g.ideas[0],
}));
const images = await Promise.all(guides.map(async g => {
  const bytes = await readFile(new URL("../public/trips/" + g.photo, import.meta.url));
  return (await sharp(bytes).resize(920).webp({quality:81}).toBuffer()).toString("base64");
}));
const client = (await read("client.js")).replace("__CITIES__", () => JSON.stringify(cities));
const page = (await read("page.html"))
  .replace("__STYLE__", await read("../app/match/match.module.css"))
  .replace("__CLIENT__", () => client);
const source = await read("server.mjs") + "\nconst page=" + JSON.stringify(page) +
  ";\nconst images=" + JSON.stringify(images) + ";\n";
await mkdir(new URL("../build/", import.meta.url), {recursive:true});
await writeFile(new URL("../build/trip-match.mjs", import.meta.url), source);
