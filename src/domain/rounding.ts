export function roundCurrency(value: number): number {
  return Math.round(value * 10000) / 10000;
}

export function roundRatio(value: number): number {
  return Math.round(value * 1000) / 1000;
}
