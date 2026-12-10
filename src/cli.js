import fs from "node:fs/promises";
import path from "node:path";
import { buildMaintenanceReport } from "./report.js";

function argument(name, fallback) {
  const index = process.argv.indexOf(name);
  if (index === -1) {
    return fallback;
  }
  return process.argv[index + 1];
}

const inputPath = argument("--input", "data/requests.json");
const nowText = argument("--now", "2026-11-24T12:00:00Z");
const source = await fs.readFile(path.resolve(process.cwd(), inputPath), "utf8");
const requests = JSON.parse(source);

console.log(buildMaintenanceReport(requests, nowText));
