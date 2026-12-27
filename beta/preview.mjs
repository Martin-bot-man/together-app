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

const origin = "http://127.0.0.1:3286";
http.createServer(async (req,res) => {
  try {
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
}).listen(3286, "127.0.0.1", () => console.log("Trip Match preview", origin));
