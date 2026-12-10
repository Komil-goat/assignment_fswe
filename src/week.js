import { hoursSince } from "./format.js";

export function isOverdueAge(ageHours, status) {
  if (status === "done" || Number.isNaN(ageHours)) {
    return false;
  }

  return ageHours >= 24;
}

export function isOverdueFor(createdAt, nowText, status) {
  return isOverdueAge(hoursSince(createdAt, nowText), status);
}
