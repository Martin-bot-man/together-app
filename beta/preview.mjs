import {insights} from "../build/insights-server.mjs";
import http from "node:http";
import {DatabaseSync} from "node:sqlite";
import {readFileSync} from "node:fs";
import worker from "../build/trip-match.mjs";

const db = new DatabaseSync(":memory:");
db.exec(readFileSync(new URL("drizzle/0000_rounds.sql", import.meta.url), "utf8"));
const DB = {
  prepare(query) {
    const statement = db.prepare(query);
    return {bind(...args) {
      return {
        first: () => statement.get(...args),
        run: () => ({meta:statement.run(...args)}),
      };
    }};
  },
};

// LAN clients may read the preview and submit events, never read shared records.
const host = process.env.GATHER_PREVIEW_HOST || "127.0.0.1";
const origin = "http://" + host + ":3286";
http.createServer(async (req,res) => {
  try {
    const stats=req.url==="/api/insights" && req.method==="POST";
    if (host !== "127.0.0.1" && ((!stats && req.method !== "GET") || req.headers.host !== host + ":3286")) {
      res.writeHead(403).end();
      return;
    }
    const body = [];
    let bytes=0;
    for await (const chunk of req) {
      bytes+=chunk.length;
      if(bytes>8192){res.writeHead(413).end();return}
      body.push(chunk);
    }
    const request = new Request(origin + req.url, {
      method:req.method, headers:req.headers,
      body:req.method === "POST" ? Buffer.concat(body) : undefined,
    });
    const response = stats ? await insights(request) : await worker.fetch(request, {DB});
    res.writeHead(response.status, Object.fromEntries(response.headers));
    res.end(Buffer.from(await response.arrayBuffer()));
  } catch {
    res.writeHead(500).end();
  }
}).listen(3286, host, () => console.log("Trip Match preview", origin));
