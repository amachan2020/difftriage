import type { ScanResult } from "../types.js";

/**
 * Serializes a scan result to a stable, machine-readable JSON string. The full
 * finding set is always included (no per-rule capping in JSON output).
 */
export function renderJsonReport(result: ScanResult): string {
  const payload = {
    risk: result.risk,
    score: result.score,
    summary: result.summary,
    findings: result.findings.map((finding) => ({
      id: finding.id,
      ruleId: finding.ruleId,
      title: finding.title,
      severity: finding.severity,
      category: finding.category,
      message: finding.message,
      recommendation: finding.recommendation,
      ...(finding.file ? { file: finding.file } : {}),
      ...(finding.line !== undefined ? { line: finding.line } : {}),
      ...(finding.evidence ? { evidence: finding.evidence } : {})
    })),
    changedFiles: result.changedFiles.map((file) => ({
      path: file.path,
      status: file.status,
      additions: file.additions,
      deletions: file.deletions,
      ...(file.oldPath ? { oldPath: file.oldPath } : {})
    })),
    metadata: result.metadata
  };

  return JSON.stringify(payload, null, 2);
}
