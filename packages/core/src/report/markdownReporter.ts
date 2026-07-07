import type {
  Finding,
  FindingSeverity,
  RiskLevel,
  ScanResult
} from "../types.js";
import { buildReviewerFocus } from "./reviewerSummary.js";

export const COMMENT_MARKER = "<!-- difftriage-report -->";

// In Markdown, cap findings per rule so a single noisy rule cannot dominate.
const MAX_FINDINGS_PER_RULE = 3;

const RISK_LABEL: Record<RiskLevel, string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
  critical: "Critical"
};

const SEVERITY_LABEL: Record<FindingSeverity, string> = {
  info: "Info",
  low: "Low",
  medium: "Medium",
  high: "High",
  critical: "Critical"
};

const SEVERITY_RANK: Record<FindingSeverity, number> = {
  critical: 4,
  high: 3,
  medium: 2,
  low: 1,
  info: 0
};

function escapeCell(value: string): string {
  return value.replace(/\|/g, "\\|").replace(/\n/g, " ");
}

/** Applies the per-rule display cap, keeping highest severity first. */
function capFindingsPerRule(findings: Finding[]): Finding[] {
  const byRule = new Map<string, Finding[]>();
  for (const finding of findings) {
    const list = byRule.get(finding.ruleId) ?? [];
    list.push(finding);
    byRule.set(finding.ruleId, list);
  }

  const kept: Finding[] = [];
  for (const list of byRule.values()) {
    const sorted = [...list].sort(
      (a, b) => SEVERITY_RANK[b.severity] - SEVERITY_RANK[a.severity]
    );
    kept.push(...sorted.slice(0, MAX_FINDINGS_PER_RULE));
  }
  return kept;
}

/** Renders the PR comment / Markdown report body for a scan result. */
export function renderMarkdownReport(result: ScanResult): string {
  const lines: string[] = [];
  lines.push(COMMENT_MARKER);
  lines.push("");
  lines.push(`## DiffTriage PR Risk: ${RISK_LABEL[result.risk]}`);
  lines.push("");
  lines.push(result.summary);
  lines.push("");

  if (result.findings.length === 0) {
    lines.push(
      "No notable risk signals were detected. Standard review still applies."
    );
    lines.push("");
    lines.push(
      "_DiffTriage does not replace human review. It helps reviewers focus first._"
    );
    return lines.join("\n");
  }

  const focus = buildReviewerFocus(result.findings);
  if (focus.length > 0) {
    lines.push("### Main reviewer focus");
    lines.push("");
    focus.forEach((item, index) => {
      lines.push(`${index + 1}. ${item}`);
    });
    lines.push("");
  }

  const display = capFindingsPerRule(result.findings).sort(
    (a, b) => SEVERITY_RANK[b.severity] - SEVERITY_RANK[a.severity]
  );

  lines.push("### Findings");
  lines.push("");
  lines.push("| Severity | Rule | File | Finding |");
  lines.push("| --- | --- | --- | --- |");
  for (const finding of display) {
    const file = finding.file ? escapeCell(finding.file) : "-";
    const detail = finding.evidence
      ? `${finding.message} (${finding.evidence})`
      : finding.message;
    lines.push(
      `| ${SEVERITY_LABEL[finding.severity]} | ${finding.ruleId} | ` +
        `${file} | ${escapeCell(detail)} |`
    );
  }
  lines.push("");

  const hidden = result.findings.length - display.length;
  if (hidden > 0) {
    lines.push(
      `_${hidden} additional finding(s) omitted from this table. ` +
        "See the JSON report for the full list._"
    );
    lines.push("");
  }

  lines.push("### Suggested next steps");
  lines.push("");
  lines.push("- Ask the contributor to explain the risky changes.");
  lines.push("- Request tests or manual verification evidence.");
  lines.push("- Review dependency and CI changes before code style details.");
  lines.push("");
  lines.push(
    "_DiffTriage does not replace human review. It helps reviewers focus first._"
  );

  return lines.join("\n");
}
