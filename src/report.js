import { formatAge, hoursSince } from "./format.js";
import {
  HIGH_PRIORITY_AGE_HOURS,
  IMPACT,
  MEDIUM_PRIORITY_AGE_HOURS,
  PRIORITY_LABELS,
  PRIORITY_RANK,
  STATUS,
  STATUS_LABELS,
  STATUS_RANK,
} from "./policy.js";
import { isOverdueAge } from "./week.js";

function statusLabel(st) {
  return STATUS_LABELS[st] ?? STATUS_LABELS[STATUS.OPEN];
}

function calculateRequestAgeHours(item, nowText) {
  const age = hoursSince(item.createdAt, nowText);
  if (Number.isNaN(age)) {
    throw new Error(`Invalid date in request ${item.id}`);
  }
  return age;
}

function createInitialStatusCounts() {
  return {
    [STATUS.OPEN]: 0,
    [STATUS.IN_PROGRESS]: 0,
    [STATUS.BLOCKED]: 0,
    [STATUS.REVIEW]: 0,
    [STATUS.DONE]: 0,
  };
}

function countRequests(requests, nowText) {
  const statusCounts = createInitialStatusCounts();
  let n = 0;
  let overdue = 0;

  for (const item of requests) {
    const age = calculateRequestAgeHours(item, nowText);
    n += 1;

    if (Object.hasOwn(statusCounts, item.status)) {
      statusCounts[item.status] += 1;
    }

    if (isOverdueAge(age, item.status)) {
      overdue += 1;
    }
  }

  return { n, statusCounts, overdue };
}

function determinePriority(item, age) {
  let x;
  if (item.impact === IMPACT.HIGH) {
    x = PRIORITY_LABELS.HIGH;
  } else if (age >= HIGH_PRIORITY_AGE_HOURS) {
    x = PRIORITY_LABELS.HIGH;
  } else if (item.impact === IMPACT.MEDIUM || age >= MEDIUM_PRIORITY_AGE_HOURS) {
    x = PRIORITY_LABELS.MEDIUM;
  } else {
    x = PRIORITY_LABELS.LOW;
  }
  return x;
}

function toPrioritizedEntry(item, nowText) {
  const age = calculateRequestAgeHours(item, nowText);
  const x = determinePriority(item, age);

  return {
    id: item.id,
    priority: x,
    priorityRank: PRIORITY_RANK[x],
    age,
    status: item.status,
    title: item.title,
  };
}

function assignRequestPriorities(requests, nowText) {
  return requests.map((item) => toPrioritizedEntry(item, nowText));
}

function compareEntries(left, right) {
  if (left.priorityRank !== right.priorityRank) {
    return right.priorityRank - left.priorityRank;
  }
  if (left.age !== right.age) {
    return right.age - left.age;
  }
  return STATUS_RANK[left.status] - STATUS_RANK[right.status];
}

function sortRequestsByPriority(entries) {
  return [...entries].sort(compareEntries);
}

function formatSummaryLines(counts) {
  const { n, statusCounts, overdue } = counts;
  return [
    "MAINTENANCE REPORT",
    `Total: ${n}`,
    `${STATUS_LABELS[STATUS.OPEN]}: ${statusCounts[STATUS.OPEN]}`,
    `${STATUS_LABELS[STATUS.IN_PROGRESS]}: ${statusCounts[STATUS.IN_PROGRESS]}`,
    `${STATUS_LABELS[STATUS.BLOCKED]}: ${statusCounts[STATUS.BLOCKED]}`,
    `${STATUS_LABELS[STATUS.REVIEW]}: ${statusCounts[STATUS.REVIEW]}`,
    `${STATUS_LABELS[STATUS.DONE]}: ${statusCounts[STATUS.DONE]}`,
    `Overdue: ${overdue}`,
    "--",
  ];
}

function formatRequestLine(item) {
  return [
    item.id,
    item.priority,
    statusLabel(item.status),
    formatAge(item.age),
    item.title,
  ].join(" | ");
}

function formatMaintenanceReport(counts, sortedEntries) {
  const summaryLines = formatSummaryLines(counts);
  const requestLines = sortedEntries.map(formatRequestLine);
  return [...summaryLines, ...requestLines].join("\n").trimEnd();
}

export function buildMaintenanceReport(requests, nowText) {
  if (!Array.isArray(requests)) {
    throw new TypeError("requests must be an array");
  }

  const counts = countRequests(requests, nowText);
  const d = assignRequestPriorities(requests, nowText);
  const sortedEntries = sortRequestsByPriority(d);
  return formatMaintenanceReport(counts, sortedEntries);
}
