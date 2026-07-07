import { describe, expect, it } from "vitest";
import { renderMarkdownReport, COMMENT_MARKER } from "./markdownReporter.js";
import type { Finding, ScanResult } from "../types.js";

function result(findings: Finding[], risk: ScanResult["risk"]): ScanResult {
  return {
    risk,
    score: 6,
    findings,
    summary: `DiffTriage found ${findings.length} review signals in this pull request.`,
    changedFiles: [],
    metadata: {
      tool: "difftriage",
      version: "0.1.0",
      scannedAt: "2026-01-01T00:00:00.000Z"
    }
  };
}

const sampleFindings: Finding[] = [
  {
    id: "finding_001",
    ruleId: "secret_candidate",
    title: "Possible secret detected",
    severity: "high",
    category: "secrets",
    message: "Possible secret-like value found",
    recommendation: "Rotate it",
    file: ".env.example",
    evidence: "API_KEY=sk-****abcd"
  },
  {
    id: "finding_002",
    ruleId: "dependency_added",
    title: "New dependency added",
    severity: "medium",
    category: "dependencies",
    message: "New dependency added: axios",
    recommendation: "Verify need",
    file: "package.json"
  }
];

describe("renderMarkdownReport", () => {
  it("includes the hidden comment marker", () => {
    const md = renderMarkdownReport(result(sampleFindings, "medium"));
    expect(md.startsWith(COMMENT_MARKER)).toBe(true);
  });

  it("produces a stable snapshot for findings", () => {
    const md = renderMarkdownReport(result(sampleFindings, "medium"));
    expect(md).toMatchSnapshot();
  });

  it("produces a stable snapshot for a clean PR", () => {
    const md = renderMarkdownReport(result([], "low"));
    expect(md).toMatchSnapshot();
  });

  it("caps findings per rule but notes the omission", () => {
    const many: Finding[] = Array.from({ length: 5 }, (_, i) => ({
      id: `finding_${i}`,
      ruleId: "secret_candidate",
      title: "Possible secret detected",
      severity: "high",
      category: "secrets",
      message: `secret ${i}`,
      recommendation: "rotate"
    }));
    const md = renderMarkdownReport(result(many, "high"));
    expect(md).toContain("additional finding(s) omitted");
  });
});
