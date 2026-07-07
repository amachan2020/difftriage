export type RiskLevel = "low" | "medium" | "high" | "critical";

export type FindingSeverity = "info" | "low" | "medium" | "high" | "critical";

export type FindingCategory =
  | "size"
  | "tests"
  | "dependencies"
  | "secrets"
  | "maintainability"
  | "ownership"
  | "ci"
  | "documentation"
  | "generated-code";

export interface ChangedFile {
  path: string;
  status: "added" | "modified" | "deleted" | "renamed";
  additions: number;
  deletions: number;
  oldPath?: string;
  content?: string;
  previousContent?: string;
}

export interface PullRequestMetadata {
  title?: string;
  body?: string;
  author?: string;
  baseRef?: string;
  headRef?: string;
  baseSha?: string;
  headSha?: string;
  number?: number;
}

export interface RuleContext {
  repoPath: string;
  changedFiles: ChangedFile[];
  pr?: PullRequestMetadata;
  config: DiffTriageConfig;
}

export interface Finding {
  id: string;
  ruleId: string;
  title: string;
  severity: FindingSeverity;
  category: FindingCategory;
  message: string;
  recommendation: string;
  file?: string;
  line?: number;
  evidence?: string;
}

export interface ScanResult {
  risk: RiskLevel;
  score: number;
  findings: Finding[];
  summary: string;
  changedFiles: ChangedFile[];
  metadata: {
    tool: "difftriage";
    version: string;
    scannedAt: string;
  };
}

/** A finding before the scan orchestrator assigns it a stable id. */
export type RuleFinding = Omit<Finding, "id">;

export interface Rule {
  id: string;
  category: FindingCategory;
  /** Returns findings produced by this rule for the given context. */
  evaluate(context: RuleContext): RuleFinding[];
  /** Whether this rule is enabled for the given config. */
  isEnabled(config: DiffTriageConfig): boolean;
}

/* -------------------------------------------------------------------------- */
/* Configuration types                                                        */
/* -------------------------------------------------------------------------- */

export interface LargePrRuleConfig {
  enabled: boolean;
  max_files_changed: number;
  max_lines_changed: number;
}

export interface ToggleableRuleConfig {
  enabled: boolean;
}

export interface MissingPrDescriptionRuleConfig {
  enabled: boolean;
  min_body_length: number;
}

export interface RulesConfig {
  large_pr: LargePrRuleConfig;
  require_tests: ToggleableRuleConfig;
  dependency_added: ToggleableRuleConfig;
  risky_dependency_spec: ToggleableRuleConfig;
  lockfile_missing: ToggleableRuleConfig;
  secret_candidate: ToggleableRuleConfig;
  sensitive_file_changed: ToggleableRuleConfig;
  generated_code_marker: ToggleableRuleConfig;
  missing_pr_description: MissingPrDescriptionRuleConfig;
  ci_or_security_config_changed: ToggleableRuleConfig;
}

export interface PathsConfig {
  source_patterns: string[];
  test_patterns: string[];
  ignore: string[];
}

export interface DependencyFileConfig {
  manifest: string;
  lockfiles: string[];
}

export interface DependencyFilesConfig {
  npm: DependencyFileConfig;
}

export interface DiffTriageConfig {
  risk_threshold: RiskLevel;
  rules: RulesConfig;
  paths: PathsConfig;
  sensitive_paths: string[];
  dependency_files: DependencyFilesConfig;
}
