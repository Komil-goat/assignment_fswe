import { hoursSince } from "./format.js";
import { OVERDUE_AGE_HOURS, STATUS } from "./policy.js";

export function isOverdueAge(ageHours, status) {
  if (status === STATUS.DONE || Number.isNaN(ageHours)) {
    return false;
  }

  return ageHours >= OVERDUE_AGE_HOURS;
}

export function isOverdueFor(createdAt, nowText, status) {
  return isOverdueAge(hoursSince(createdAt, nowText), status);
}
