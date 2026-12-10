import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import { buildMaintenanceReport } from "../src/report.js";

const now = "2026-11-24T12:00:00Z";
const requests = JSON.parse(
  fs.readFileSync(new URL("../data/requests.json", import.meta.url), "utf8"),
);

test("the sample report keeps its current text", () => {
  const expected = [
    "MAINTENANCE REPORT",
    "Total: 6",
    "Open: 2",
    "In progress: 1",
    "Blocked: 1",
    "Review: 1",
    "Done: 1",
    "Overdue: 3",
    "--",
    "MR-102 | HIGH | Blocked | 98h | Replace corridor light",
    "MR-103 | HIGH | Done | 76h | Repair desk drawer",
    "MR-104 | HIGH | Open | 5h | Printer queue is stuck",
    "MR-106 | MEDIUM | Review | 44h | Replace broken chair",
    "MR-101 | MEDIUM | In progress | 27h | Projector flickers",
    "MR-105 | LOW | Open | 2h | Update lab poster",
  ].join("\n");

  assert.equal(buildMaintenanceReport(requests, now), expected);
});

test("a high-impact request is high priority even when it is new", () => {
  const report = buildMaintenanceReport([requests[0]], now);
  assert.match(report, /MR-104 \| HIGH \| Open \| 5h/);
});

test("done requests do not count as overdue", () => {
  const report = buildMaintenanceReport([requests[3]], now);
  assert.match(report, /Overdue: 0/);
});

test("an invalid date identifies the request", () => {
  assert.throws(
    () =>
      buildMaintenanceReport(
        [{ ...requests[0], createdAt: "not-a-date" }],
        now,
      ),
    /Invalid date in request MR-104/,
  );
});
