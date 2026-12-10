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

function getStatusLabel(status) {
  return STATUS_LABELS[status] ?? STATUS_LABELS[STATUS.OPEN];
}

function calculateRequestAgeHours(request, nowText) {
  const ageHours = hoursSince(request.createdAt, nowText);
  if (Number.isNaN(ageHours)) {
    throw new Error(`Invalid date in request ${request.id}`);
  }
  return ageHours;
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

export function countRequests(requests, nowText) {
  const statusCounts = createInitialStatusCounts();
  let totalRequests = 0;
  let overdue = 0;

  for (const request of requests) {
    const ageHours = calculateRequestAgeHours(request, nowText);
    totalRequests += 1;

    if (Object.hasOwn(statusCounts, request.status)) {
      statusCounts[request.status] += 1;
    }

    if (isOverdueAge(ageHours, request.status)) {
      overdue += 1;
    }
  }

  return { totalRequests, statusCounts, overdue };
}

export function isHighPriorityRequest(request, ageHours) {
  return (
    request.impact === IMPACT.HIGH || ageHours >= HIGH_PRIORITY_AGE_HOURS
  );
}

export function isMediumPriorityRequest(request, ageHours) {
  return (
    request.impact === IMPACT.MEDIUM || ageHours >= MEDIUM_PRIORITY_AGE_HOURS
  );
}

export function determinePriority(request, ageHours) {
  if (isHighPriorityRequest(request, ageHours)) {
    return PRIORITY_LABELS.HIGH;
  }
  if (isMediumPriorityRequest(request, ageHours)) {
    return PRIORITY_LABELS.MEDIUM;
  }
  return PRIORITY_LABELS.LOW;
}

function toPrioritizedEntry(request, nowText) {
  const ageHours = calculateRequestAgeHours(request, nowText);
  const priority = determinePriority(request, ageHours);

  return {
    id: request.id,
    priority,
    priorityRank: PRIORITY_RANK[priority],
    ageHours,
    status: request.status,
    title: request.title,
  };
}

export function assignRequestPriorities(requests, nowText) {
  return requests.map((request) => toPrioritizedEntry(request, nowText));
}

function compareEntries(left, right) {
  if (left.priorityRank !== right.priorityRank) {
    return right.priorityRank - left.priorityRank;
  }
  if (left.ageHours !== right.ageHours) {
    return right.ageHours - left.ageHours;
  }
  return STATUS_RANK[left.status] - STATUS_RANK[right.status];
}

export function sortRequestsByPriority(entries) {
  return [...entries].sort(compareEntries);
}

function formatSummaryLines(counts) {
  const { totalRequests, statusCounts, overdue } = counts;
  return [
    "MAINTENANCE REPORT",
    `Total: ${totalRequests}`,
    `${STATUS_LABELS[STATUS.OPEN]}: ${statusCounts[STATUS.OPEN]}`,
    `${STATUS_LABELS[STATUS.IN_PROGRESS]}: ${statusCounts[STATUS.IN_PROGRESS]}`,
    `${STATUS_LABELS[STATUS.BLOCKED]}: ${statusCounts[STATUS.BLOCKED]}`,
    `${STATUS_LABELS[STATUS.REVIEW]}: ${statusCounts[STATUS.REVIEW]}`,
    `${STATUS_LABELS[STATUS.DONE]}: ${statusCounts[STATUS.DONE]}`,
    `Overdue: ${overdue}`,
    "--",
  ];
}

function formatRequestLine(requestEntry) {
  return [
    requestEntry.id,
    requestEntry.priority,
    getStatusLabel(requestEntry.status),
    formatAge(requestEntry.ageHours),
    requestEntry.title,
  ].join(" | ");
}

export function formatMaintenanceReport(counts, sortedEntries) {
  const summaryLines = formatSummaryLines(counts);
  const requestLines = sortedEntries.map(formatRequestLine);
  return [...summaryLines, ...requestLines].join("\n").trimEnd();
}

export function buildMaintenanceReport(requests, nowText) {
  if (!Array.isArray(requests)) {
    throw new TypeError("requests must be an array");
  }

  const counts = countRequests(requests, nowText);
  const prioritizedRequests = assignRequestPriorities(requests, nowText);
  const sortedEntries = sortRequestsByPriority(prioritizedRequests);
  return formatMaintenanceReport(counts, sortedEntries);
}
