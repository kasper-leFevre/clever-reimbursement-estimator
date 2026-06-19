import type { ConfidenceLevel } from "./types.js";

export function confidenceFromActualShare(actualHours: number, totalHours: number): ConfidenceLevel {
  if (totalHours === 0) {
    return "low";
  }

  const actualShare = actualHours / totalHours;

  if (actualShare >= 0.75) {
    return "high";
  }

  if (actualShare >= 0.35) {
    return "medium";
  }

  return "low";
}
