const MILLISECONDS_PER_HOUR = 3600000;

export function hoursSince(createdAt, nowText) {
  const createdDate = new Date(createdAt);
  const referenceDate = new Date(nowText);

  if (Number.isNaN(createdDate.getTime()) || Number.isNaN(referenceDate.getTime())) {
    return Number.NaN;
  }

  const elapsedMilliseconds = referenceDate.getTime() - createdDate.getTime();
  return Math.max(0, Math.floor(elapsedMilliseconds / MILLISECONDS_PER_HOUR));
}

export function formatAge(hours) {
  return `${hours}h`;
}
