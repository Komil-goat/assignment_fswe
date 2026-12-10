import { formatAge, hoursSince } from "./format.js";
import { isOverdueAge } from "./week.js";

const statusRank = {
  open: 1,
  "in-progress": 2,
  blocked: 3,
  review: 4,
  done: 5,
};

function statusLabel(st) {
  if (st === "in-progress") {
    return "In progress";
  }
  if (st === "blocked") {
    return "Blocked";
  }
  if (st === "review") {
    return "Review";
  }
  if (st === "done") {
    return "Done";
  }
  return "Open";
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
    open: 0,
    "in-progress": 0,
    blocked: 0,
    review: 0,
    done: 0,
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
  if (item.impact === "high") {
    x = "HIGH";
  } else if (age >= 72) {
    x = "HIGH";
  } else if (item.impact === "medium" || age >= 24) {
    x = "MEDIUM";
  } else {
    x = "LOW";
  }
  return x;
}

function toPrioritizedEntry(item, nowText) {
  const age = calculateRequestAgeHours(item, nowText);
  const x = determinePriority(item, age);

  return {
    id: item.id,
    priority: x,
    priorityRank: x === "HIGH" ? 3 : x === "MEDIUM" ? 2 : 1,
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
  return statusRank[left.status] - statusRank[right.status];
}

function sortRequestsByPriority(entries) {
  return [...entries].sort(compareEntries);
}

function formatSummaryLines(counts) {
  const { n, statusCounts, overdue } = counts;
  return [
    "MAINTENANCE REPORT",
    `Total: ${n}`,
    `Open: ${statusCounts.open}`,
    `In progress: ${statusCounts["in-progress"]}`,
    `Blocked: ${statusCounts.blocked}`,
    `Review: ${statusCounts.review}`,
    `Done: ${statusCounts.done}`,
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
