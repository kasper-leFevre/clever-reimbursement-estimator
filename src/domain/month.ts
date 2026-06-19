export interface MonthRange {
  month: string;
  from: string;
  to: string;
}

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

  const from = new Date(Date.UTC(year, monthNumber - 1, 1, 0, 0, 0, 0));
  const to = new Date(Date.UTC(year, monthNumber, 1, 0, 0, 0, 0));

  return {
    month,
    from: from.toISOString(),
    to: to.toISOString()
  };
}
