import type { RuleFinding } from "../types.js";

/**
 * Identity helper that gives call sites type-checking for finding shape while
 * keeping rule code terse. IDs are assigned centrally by the scan orchestrator.
 */
export function makeFinding(finding: RuleFinding): RuleFinding {
  return finding;
}
