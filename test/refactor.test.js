import assert from "node:assert/strict";
import test from "node:test";
import { formatAge, hoursSince } from "../src/format.js";
import {
  HIGH_PRIORITY_AGE_HOURS,
  IMPACT,
  MEDIUM_PRIORITY_AGE_HOURS,
  OVERDUE_AGE_HOURS,
  PRIORITY_LABELS,
  PRIORITY_RANK,
  STATUS,
} from "../src/policy.js";
import {
  buildMaintenanceReport,
  countRequests,
  determinePriority,
  isHighPriorityRequest,
  isMediumPriorityRequest,
  sortRequestsByPriority,
} from "../src/report.js";
import { isOverdueAge, isOverdueFor } from "../src/week.js";

const REFERENCE_NOW = "2026-11-24T12:00:00Z";
const FIVE_HOURS_EARLIER = "2026-11-24T07:00:00Z";
const FRACTIONAL_EARLIER = "2026-11-24T09:15:00Z";
const FUTURE_TIMESTAMP = "2026-11-25T12:00:00Z";
const OVERDUE_TIMESTAMP = "2026-11-23T12:00:00Z";
const NOT_OVERDUE_TIMESTAMP = "2026-11-23T12:00:01Z";
const EXPECTED_FIVE_HOURS = 5;
const BELOW_OVERDUE_AGE = OVERDUE_AGE_HOURS - 1;
const BELOW_HIGH_AGE = HIGH_PRIORITY_AGE_HOURS - 1;
const TEN_HOURS = 10;
const TWENTY_HOURS = 20;

test("hoursSince floors whole hours, clamps future dates, and returns NaN on invalid input", () => {
  assert.equal(hoursSince(FIVE_HOURS_EARLIER, REFERENCE_NOW), EXPECTED_FIVE_HOURS);
  assert.equal(hoursSince(FRACTIONAL_EARLIER, REFERENCE_NOW), 2);
  assert.equal(hoursSince(FUTURE_TIMESTAMP, REFERENCE_NOW), 0);
  assert.equal(Number.isNaN(hoursSince("invalid-date", REFERENCE_NOW)), true);
  assert.equal(formatAge(EXPECTED_FIVE_HOURS), "5h");
});

test("isOverdueAge and isOverdueFor respect the 24h threshold, done status, and invalid dates", () => {
  assert.equal(isOverdueAge(BELOW_OVERDUE_AGE, STATUS.OPEN), false);
  assert.equal(isOverdueAge(OVERDUE_AGE_HOURS, STATUS.OPEN), true);
  assert.equal(isOverdueAge(OVERDUE_AGE_HOURS, STATUS.DONE), false);
  assert.equal(isOverdueAge(Number.NaN, STATUS.OPEN), false);
  assert.equal(isOverdueFor(OVERDUE_TIMESTAMP, REFERENCE_NOW, STATUS.OPEN), true);
  assert.equal(isOverdueFor(NOT_OVERDUE_TIMESTAMP, REFERENCE_NOW, STATUS.OPEN), false);
  assert.equal(isOverdueFor("bad-date", REFERENCE_NOW, STATUS.OPEN), false);
});

test("priority predicates and determinePriority classify impact and age thresholds", () => {
  const lowImpact = { impact: IMPACT.LOW };
  const mediumImpact = { impact: IMPACT.MEDIUM };
  const highImpact = { impact: IMPACT.HIGH };

  assert.equal(isHighPriorityRequest(highImpact, 0), true);
  assert.equal(isHighPriorityRequest(lowImpact, HIGH_PRIORITY_AGE_HOURS), true);
  assert.equal(isHighPriorityRequest(lowImpact, BELOW_HIGH_AGE), false);
  assert.equal(isMediumPriorityRequest(mediumImpact, 0), true);
  assert.equal(isMediumPriorityRequest(lowImpact, MEDIUM_PRIORITY_AGE_HOURS), true);
  assert.equal(isMediumPriorityRequest(lowImpact, BELOW_OVERDUE_AGE), false);

  assert.equal(determinePriority(highImpact, 0), PRIORITY_LABELS.HIGH);
  assert.equal(determinePriority(lowImpact, HIGH_PRIORITY_AGE_HOURS), PRIORITY_LABELS.HIGH);
  assert.equal(determinePriority(mediumImpact, 0), PRIORITY_LABELS.MEDIUM);
  assert.equal(determinePriority(lowImpact, MEDIUM_PRIORITY_AGE_HOURS), PRIORITY_LABELS.MEDIUM);
  assert.equal(determinePriority(lowImpact, BELOW_OVERDUE_AGE), PRIORITY_LABELS.LOW);
});

test("sortRequestsByPriority breaks ties by priorityRank, ageHours, then statusRank", () => {
  const unsorted = [
    { id: "A", priorityRank: PRIORITY_RANK.LOW, ageHours: TWENTY_HOURS, status: STATUS.OPEN },
    { id: "B", priorityRank: PRIORITY_RANK.HIGH, ageHours: TEN_HOURS, status: STATUS.DONE },
    { id: "C", priorityRank: PRIORITY_RANK.HIGH, ageHours: TEN_HOURS, status: STATUS.OPEN },
    { id: "D", priorityRank: PRIORITY_RANK.HIGH, ageHours: TWENTY_HOURS, status: STATUS.REVIEW },
  ];

  const sortedIds = sortRequestsByPriority(unsorted).map((entry) => entry.id);
  assert.deepEqual(sortedIds, ["D", "C", "B", "A"]);
});

test("countRequests and buildMaintenanceReport handle empty lists and reject non-array inputs", () => {
  const emptyCounts = countRequests([], REFERENCE_NOW);
  assert.equal(emptyCounts.totalRequests, 0);
  assert.equal(emptyCounts.overdue, 0);

  const emptyReport = buildMaintenanceReport([], REFERENCE_NOW);
  assert.equal(
    emptyReport,
    [
      "MAINTENANCE REPORT",
      "Total: 0",
      "Open: 0",
      "In progress: 0",
      "Blocked: 0",
      "Review: 0",
      "Done: 0",
      "Overdue: 0",
      "--",
    ].join("\n"),
  );

  assert.throws(() => buildMaintenanceReport(null, REFERENCE_NOW), /requests must be an array/);
});
