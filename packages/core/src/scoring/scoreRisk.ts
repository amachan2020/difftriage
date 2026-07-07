import type { Finding, FindingSeverity, RiskLevel } from "../types.js";

const SEVERITY_WEIGHTS: Record<FindingSeverity, number> = {
  info: 0,
  low: 1,
  medium: 3,
  high: 7,
  critical: 12
};

const RISK_ORDER: RiskLevel[] = ["low", "medium", "high", "critical"];

/** Numeric ordering helper so thresholds can be compared. */
export function riskRank(level: RiskLevel): number {
  return RISK_ORDER.indexOf(level);
}

/** True if `level` meets or exceeds `threshold`. */
export function meetsThreshold(
  level: RiskLevel,
  threshold: RiskLevel
): boolean {
  return riskRank(level) >= riskRank(threshold);
}

export interface ScoreResult {
  score: number;
  risk: RiskLevel;
}

/**
 * Deterministic risk scoring. Sums severity weights, then maps the score and
 * highest single severity to an overall risk level.
 */
export function scoreRisk(findings: Finding[]): ScoreResult {
  const score = findings.reduce(
    (sum, finding) => sum + SEVERITY_WEIGHTS[finding.severity],
    0
  );

  const hasCritical = findings.some((f) => f.severity === "critical");
  const hasHigh = findings.some((f) => f.severity === "high");

  let risk: RiskLevel;
  if (hasCritical || score >= 18) {
    risk = "critical";
  } else if (hasHigh || score >= 9) {
    risk = "high";
  } else if (score >= 4) {
    risk = "medium";
  } else {
    risk = "low";
  }

  return { score, risk };
}

export { SEVERITY_WEIGHTS };
