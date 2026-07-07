import type { Finding, FindingCategory } from "../types.js";

const CATEGORY_FOCUS: Record<FindingCategory, string> = {
  secrets: "Remove and rotate any leaked secrets before merge.",
  dependencies: "Review dependency changes before merge.",
  tests: "Ask for test evidence for changed source files.",
  ci: "Inspect CI/security-related files carefully.",
  size: "Expect a longer review; the diff is large.",
  maintainability: "Check maintainability of the changed code.",
  ownership: "Confirm the right owners reviewed these paths.",
  documentation: "Ask for a clearer PR description.",
  "generated-code": "Confirm generated files match their source."
};

// Order categories by importance for the reviewer focus list.
const CATEGORY_PRIORITY: FindingCategory[] = [
  "secrets",
  "dependencies",
  "tests",
  "ci",
  "size",
  "generated-code",
  "maintainability",
  "ownership",
  "documentation"
];

/** Builds an ordered, de-duplicated list of reviewer focus items. */
export function buildReviewerFocus(findings: Finding[]): string[] {
  const present = new Set<FindingCategory>(
    findings.map((finding) => finding.category)
  );
  const focus: string[] = [];
  for (const category of CATEGORY_PRIORITY) {
    if (present.has(category)) {
      focus.push(CATEGORY_FOCUS[category]);
    }
  }
  return focus;
}

/** One-line summary sentence for the top of a report. */
export function buildSummary(findings: Finding[]): string {
  const count = findings.length;
  if (count === 0) {
    return "DiffTriage found no notable review signals in this pull request.";
  }
  const noun = count === 1 ? "review signal" : "review signals";
  return `DiffTriage found ${count} ${noun} in this pull request.`;
}
