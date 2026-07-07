import { minimatch } from "minimatch";
import type { ChangedFile, DiffTriageConfig } from "../types.js";

const MATCH_OPTS = { dot: true, nocase: false } as const;

/** True if the path matches any of the provided glob patterns. */
export function matchesAny(path: string, patterns: string[]): boolean {
  return patterns.some((pattern) => minimatch(path, pattern, MATCH_OPTS));
}

/** True if the file is ignored per config.paths.ignore. */
export function isIgnored(
  file: ChangedFile,
  config: DiffTriageConfig
): boolean {
  return matchesAny(file.path, config.paths.ignore);
}

/** True if the file counts as a source file per config.paths.source_patterns. */
export function isSourceFile(
  file: ChangedFile,
  config: DiffTriageConfig
): boolean {
  return (
    !isIgnored(file, config) &&
    matchesAny(file.path, config.paths.source_patterns)
  );
}

/** True if the file counts as a test file per config.paths.test_patterns. */
export function isTestFile(
  file: ChangedFile,
  config: DiffTriageConfig
): boolean {
  return matchesAny(file.path, config.paths.test_patterns);
}

/** True if the file matches config.sensitive_paths. */
export function isSensitiveFile(
  file: ChangedFile,
  config: DiffTriageConfig
): boolean {
  return matchesAny(file.path, config.sensitive_paths);
}

/** Files excluding deletions and ignored paths. */
export function activeFiles(
  files: ChangedFile[],
  config: DiffTriageConfig
): ChangedFile[] {
  return files.filter(
    (file) => file.status !== "deleted" && !isIgnored(file, config)
  );
}
