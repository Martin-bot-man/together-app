// Start the sibling Django project when needed. Never stop an existing server.
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { setTimeout as delay } from "node:timers/promises";

const root = resolve("../gather-backend");
const python = resolve(root, ".venv/bin/python");
const port = process.env.GATHER_DJANGO_PORT || "8000";
if (!/^\d{1,5}$/.test(port) || +port < 1 || +port > 65535) throw Error("Invalid Django port");
const service = "http://127.0.0.1:" + port;
let backend, frontend, planner;
let stopping = false;

async function ready() {
  try {
    const response = await fetch(service, { redirect: "error", signal: AbortSignal.timeout(1500) });
    if (response.ok && (await response.json()).service === "Gather API") return true;
  } catch (error) {
    if (error.cause?.code === "ECONNREFUSED") return false;
  }
  throw Error("Expected Gather API on port " + port + ". Check the local Django service.");
}

function stop(code) {
  if (stopping) return;
  stopping = true;
  process.exitCode = code;
  frontend?.kill();
  planner?.kill();
  backend?.kill();
}
process.on("SIGINT", () => stop(0));
process.on("SIGTERM", () => stop(0));

function run(command, args, cwd) {
  const child = spawn(command, args, { cwd, stdio: "inherit" });
  child.on("error", error => { console.error(error.message); stop(1); });
  child.on("exit", code => stop(code ?? 1));
  return child;
}

try {
  if (!(await ready()) && !stopping) {
    if (!existsSync(python)) throw Error("Django environment missing. Use npm run dev:ui for frontend-only work.");
    backend = run(python, ["manage.py", "runserver", "127.0.0.1:" + port, "--noreload"], root);
    for (let i = 0; !stopping && !(await ready()); i++) {
      if (i >= 75) throw Error("Gather API startup timed out.");
      await delay(200);
    }
  }
  if (!stopping) {
    if (existsSync(".local-ai/chat.gguf")) {
      const running = await fetch("http://127.0.0.1:18086/health", {
        redirect:"error", signal:AbortSignal.timeout(1000)
      }).catch(() => null);
      if (!running && !stopping) {
        planner = spawn(process.execPath, ["scripts/planner.mjs"], {stdio:"inherit"});
        planner.on("exit", () => {if (!stopping) console.warn("Local planner unavailable. Guides remain usable.");});
      }
    }
    if (stopping) process.exit(0);
    console.log("Gather API ready at", service);
    frontend = run(process.execPath, ["node_modules/next/dist/bin/next", "dev", ...process.argv.slice(2)], process.cwd());
  }
} catch (error) {
  console.error(error.message);
  stop(1);
}
