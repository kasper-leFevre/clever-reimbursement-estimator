import type { HourlyPrice, IncludedHour } from "./types.js";
import { getCleverLocalParts, monthRangeUtc } from "./month.js";

const WINTER_INCLUDED_HOURS = new Set([0, 1, 2, 3, 4, 5]);
const SUMMER_EXTRA_INCLUDED_HOURS = new Set([11, 12, 13, 14, 15, 16]);

export function isSummerMonth(month: number): boolean {
  return month >= 4 && month <= 9;
}

export function isIncludedCleverHour(date: Date): boolean {
  const { month, hour } = getCleverLocalParts(date);

  return (
    WINTER_INCLUDED_HOURS.has(hour) ||
    (isSummerMonth(month) && SUMMER_EXTRA_INCLUDED_HOURS.has(hour))
  );
}

export function filterIncludedHours(prices: HourlyPrice[]): IncludedHour[] {
  return prices.flatMap((price) => {
    const date = new Date(price.timestamp);

    if (Number.isNaN(date.getTime()) || !isIncludedCleverHour(date)) {
      return [];
    }
    const { month, hour } = getCleverLocalParts(date);

    return [
      {
        timestamp: price.timestamp,
        hour,
        month,
        dkkPerKwh: price.dkkPerKwh,
        kind: price.kind
      }
    ];
  });
}

export function countExpectedIncludedHoursForMonth(month: string): number {
  if (!/^\d{4}-\d{2}$/.test(month)) {
    throw new Error("month must use YYYY-MM format.");
  }

  const [yearText, monthText] = month.split("-");
  const year = Number(yearText);
  const monthNumber = Number(monthText);

  if (!Number.isInteger(year) || !Number.isInteger(monthNumber) || monthNumber < 1 || monthNumber > 12) {
    throw new Error("month must use a valid YYYY-MM value.");
  }

  const from = new Date(monthRangeUtc(month).from).getTime();
  const to = new Date(monthRangeUtc(month).to).getTime();
  let count = 0;

  for (let timestamp = from; timestamp < to; timestamp += 60 * 60 * 1000) {
    if (isIncludedCleverHour(new Date(timestamp))) {
      count += 1;
    }
  }

  return count;
}
