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

// An explicit LAN address serves only the bundled preview and its artwork.
const host = process.env.GATHER_PREVIEW_HOST || "127.0.0.1";
const origin = "http://" + host + ":3286";
http.createServer(async (req,res) => {
  try {
    if (host !== "127.0.0.1" && (req.method !== "GET" || req.headers.host !== host + ":3286")) {
      res.writeHead(403).end();
      return;
    }
    const body = [];
    for await (const chunk of req) body.push(chunk);
    const request = new Request(origin + req.url, {
      method:req.method, headers:req.headers,
      body:req.method === "POST" ? Buffer.concat(body) : undefined,
    });
    const response = await worker.fetch(request, {DB});
    res.writeHead(response.status, Object.fromEntries(response.headers));
    res.end(Buffer.from(await response.arrayBuffer()));
  } catch {
    res.writeHead(500).end();
  }
}).listen(3286, host, () => console.log("Trip Match preview", origin));
