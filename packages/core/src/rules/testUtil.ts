import { defaultConfig } from "../config/defaultConfig.js";
import type {
  ChangedFile,
  DiffTriageConfig,
  PullRequestMetadata,
  RuleContext
} from "../types.js";

/** Builds a ChangedFile with sensible defaults for tests. */
export function file(
  partial: Partial<ChangedFile> & { path: string }
): ChangedFile {
  return {
    status: "modified",
    additions: 0,
    deletions: 0,
    ...partial
  };
}

/** Builds a RuleContext for tests, defaulting to the standard config. */
export function ctx(
  changedFiles: ChangedFile[],
  overrides: Partial<RuleContext> = {}
): RuleContext {
  return {
    repoPath: "/tmp/repo",
    changedFiles,
    config: (overrides.config ?? defaultConfig) as DiffTriageConfig,
    pr: overrides.pr,
    ...overrides
  };
}

/** Builds PR metadata for tests. */
export function pr(
  partial: Partial<PullRequestMetadata> = {}
): PullRequestMetadata {
  return { number: 1, ...partial };
}
