export const OVERDUE_AGE_HOURS = 24;
export const HIGH_PRIORITY_AGE_HOURS = 72;
export const MEDIUM_PRIORITY_AGE_HOURS = 24;

export const STATUS = {
  OPEN: "open",
  IN_PROGRESS: "in-progress",
  BLOCKED: "blocked",
  REVIEW: "review",
  DONE: "done",
};

export const IMPACT = {
  HIGH: "high",
  MEDIUM: "medium",
  LOW: "low",
};

export const PRIORITY_LABELS = {
  HIGH: "HIGH",
  MEDIUM: "MEDIUM",
  LOW: "LOW",
};

export const STATUS_LABELS = {
  [STATUS.OPEN]: "Open",
  [STATUS.IN_PROGRESS]: "In progress",
  [STATUS.BLOCKED]: "Blocked",
  [STATUS.REVIEW]: "Review",
  [STATUS.DONE]: "Done",
};

export const STATUS_RANK = {
  [STATUS.OPEN]: 1,
  [STATUS.IN_PROGRESS]: 2,
  [STATUS.BLOCKED]: 3,
  [STATUS.REVIEW]: 4,
  [STATUS.DONE]: 5,
};

export const PRIORITY_RANK = {
  [PRIORITY_LABELS.HIGH]: 3,
  [PRIORITY_LABELS.MEDIUM]: 2,
  [PRIORITY_LABELS.LOW]: 1,
};
