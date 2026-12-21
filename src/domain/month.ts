export interface MonthRange {
  month: string;
  from: string;
  to: string;
}

export const CLEVER_TIME_ZONE = "Europe/Copenhagen";

export function monthRangeUtc(month: string): MonthRange {
  if (!/^\d{4}-\d{2}$/.test(month)) {
    throw new Error("month must use YYYY-MM format.");
  }

  const [yearText, monthText] = month.split("-");
  const year = Number(yearText);
  const monthNumber = Number(monthText);

  if (!Number.isInteger(year) || !Number.isInteger(monthNumber) || monthNumber < 1 || monthNumber > 12) {
    throw new Error("month must use a valid YYYY-MM value.");
  }

  const from = zonedTimeToUtc(year, monthNumber, 1, 0, CLEVER_TIME_ZONE);
  const to = zonedTimeToUtc(year, monthNumber + 1, 1, 0, CLEVER_TIME_ZONE);

  return {
    month,
    from: from.toISOString(),
    to: to.toISOString()
  };
}

export function currentCleverMonth(date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: CLEVER_TIME_ZONE,
    year: "numeric",
    month: "2-digit"
  }).formatToParts(date);
  return `${requiredPart(parts, "year")}-${requiredPart(parts, "month")}`;
}

export function getCleverLocalParts(date: Date): { month: number; hour: number } {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: CLEVER_TIME_ZONE,
    month: "2-digit",
    hour: "2-digit",
    hourCycle: "h23"
  }).formatToParts(date);

  return {
    month: Number(requiredPart(parts, "month")),
    hour: Number(requiredPart(parts, "hour"))
  };
}

function zonedTimeToUtc(year: number, month: number, day: number, hour: number, timeZone: string): Date {
  const utcGuess = new Date(Date.UTC(year, month - 1, day, hour, 0, 0, 0));
  const offset = getTimeZoneOffsetMs(utcGuess, timeZone);
  return new Date(utcGuess.getTime() - offset);
}

function getTimeZoneOffsetMs(date: Date, timeZone: string): number {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23"
  }).formatToParts(date);

  const asUtc = Date.UTC(
    Number(requiredPart(parts, "year")),
    Number(requiredPart(parts, "month")) - 1,
    Number(requiredPart(parts, "day")),
    Number(requiredPart(parts, "hour")),
    Number(requiredPart(parts, "minute")),
    Number(requiredPart(parts, "second"))
  );

  return asUtc - date.getTime();
}

function requiredPart(parts: Intl.DateTimeFormatPart[], type: Intl.DateTimeFormatPartTypes): string {
  const part = parts.find((candidate) => candidate.type === type);

  if (!part) {
    throw new Error(`Unable to read ${type} from ${CLEVER_TIME_ZONE} date.`);
  }

  return part.value;
}
