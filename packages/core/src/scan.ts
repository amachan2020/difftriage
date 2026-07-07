import type {
  ChangedFile,
  Finding,
  DiffTriageConfig,
  PullRequestMetadata,
  RuleContext,
  ScanResult
} from "./types.js";
import { allRules } from "./rules/index.js";
import { scoreRisk } from "./scoring/scoreRisk.js";
import { buildSummary } from "./report/reviewerSummary.js";
import { collectChangedFiles } from "./git/collectChangedFiles.js";
import { loadConfig } from "./config/loadConfig.js";

export const VERSION = "0.1.0";

const SEVERITY_RANK: Record<Finding["severity"], number> = {
  critical: 4,
  high: 3,
  medium: 2,
  low: 1,
  info: 0
};

export interface ScanInput {
  repoPath: string;
  changedFiles: ChangedFile[];
  config: DiffTriageConfig;
  pr?: PullRequestMetadata;
  /** Injectable clock for deterministic timestamps in tests. */
  now?: () => Date;
}

/**
 * Runs all enabled rules over a pre-collected change set and returns a scored
 * result. This is the pure core: no git access, no I/O beyond what rules do.
 */
export function runScan(input: ScanInput): ScanResult {
  const { repoPath, changedFiles, config, pr } = input;

  const context: RuleContext = { repoPath, changedFiles, pr, config };

  const raw: Omit<Finding, "id">[] = [];
  for (const rule of allRules) {
    if (!rule.isEnabled(config)) continue;
    raw.push(...rule.evaluate(context));
  }

  // Assign stable ids in deterministic (rule) order.
  const findings: Finding[] = raw.map((finding, index) => ({
    id: `finding_${String(index + 1).padStart(3, "0")}`,
    ...finding
  }));

  // Sort a copy for scoring stability; keep original order for ids.
  const { score, risk } = scoreRisk(findings);

  const sortedFindings = [...findings].sort(
    (a, b) => SEVERITY_RANK[b.severity] - SEVERITY_RANK[a.severity]
  );

  const now = input.now ? input.now() : new Date();

  return {
    risk,
    score,
    findings: sortedFindings,
    summary: buildSummary(findings),
    changedFiles,
    metadata: {
      tool: "difftriage",
      version: VERSION,
      scannedAt: now.toISOString()
    }
  };
}

export interface ScanRepoOptions {
  repoPath: string;
  base: string;
  head: string;
  configPath?: string;
  pr?: PullRequestMetadata;
  now?: () => Date;
}

/**
 * High-level entry: loads config, collects changed files from git (metadata
 * and content only), and runs the scan.
 */
export function scanRepo(options: ScanRepoOptions): ScanResult {
  const config = loadConfig(options.configPath, options.repoPath);
  const changedFiles = collectChangedFiles(options.repoPath, {
    base: options.base,
    head: options.head,
    loadContent: true
  });

  return runScan({
    repoPath: options.repoPath,
    changedFiles,
    config,
    pr: options.pr,
    now: options.now
  });
}
