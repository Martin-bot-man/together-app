// Loopback-only, CPU-based inference. Model weights and the random API key stay out of Git.
import {randomBytes, createHash} from "node:crypto";
import {createReadStream, existsSync, writeFileSync} from "node:fs";
import {spawn} from "node:child_process";
import {resolve} from "node:path";

const folder = resolve(".local-ai");
const key = resolve(folder, "planner.key");
const model = resolve(folder, "chat.gguf");
const runtime = resolve(folder, "llama-b13727/llama-server");
if (!existsSync(runtime) || !existsSync(model)) throw Error("Follow docs/LOCAL_TESTING.md to install the planner.");
const hash = createHash("sha256");
for await (const chunk of createReadStream(model)) hash.update(chunk);
if (hash.digest("hex") !== "6a1a2eb6d15622bf3c96857206351ba97e1af16c30d7a74ee38970e434e9407e") {
  throw Error("Planner model checksum failed.");
}
if (!existsSync(key)) writeFileSync(key, randomBytes(32).toString("hex"), {mode:0o600, flag:"wx"});
const server = spawn(runtime, ["-m",model,"--alias","gather","--host","127.0.0.1","--port","18086",
  "--api-key-file",key,"--no-webui","--no-slots","--log-disable","--no-cache-prompt",
  "-c","4096","-np","1","-t","4","-ngl","0"], {stdio:"inherit"});
server.on("exit",code => {process.exitCode=code ?? 0;});
process.on("SIGTERM",()=>server.kill());
process.on("SIGINT",()=>server.kill());
