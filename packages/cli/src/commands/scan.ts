import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  ConfigError,
  GitError,
  meetsThreshold,
  renderJsonReport,
  renderMarkdownReport,
  scanRepo,
  type PullRequestMetadata,
  type RiskLevel
} from "@amachan2020/difftriage-core";

export interface ScanCommandOptions {
  base: string;
  head: string;
  format: "json" | "markdown";
  output?: string;
  config?: string;
  failOn: RiskLevel | "never";
  prTitle?: string;
  prBody?: string;
  debug?: boolean;
}

const VALID_FORMATS = new Set(["json", "markdown"]);
const VALID_FAIL_ON = new Set(["low", "medium", "high", "critical", "never"]);

/**
 * Exit codes:
 *   0 - scan succeeded, risk below fail-on threshold
 *   1 - scan succeeded, risk met/exceeded fail-on threshold
 *   2 - scan failed (invalid config or runtime error)
 */
export function runScanCommand(
  repoArg: string | undefined,
  options: ScanCommandOptions
): number {
  const repoPath = resolve(repoArg ?? ".");

  if (!VALID_FORMATS.has(options.format)) {
    process.stderr.write(
      `Invalid --format "${options.format}". Use json or markdown.\n`
    );
    return 2;
  }
  if (!VALID_FAIL_ON.has(options.failOn)) {
    process.stderr.write(
      `Invalid --fail-on "${options.failOn}". Use low, medium, high, ` +
        "critical, or never.\n"
    );
    return 2;
  }

  const pr = buildPrMetadata(options);

  try {
    const result = scanRepo({
      repoPath,
      base: options.base,
      head: options.head,
      configPath: options.config,
      pr
    });

    const rendered =
      options.format === "json"
        ? renderJsonReport(result)
        : renderMarkdownReport(result);

    if (options.output) {
      const outPath = resolve(options.output);
      writeFileSync(outPath, rendered + "\n", "utf8");
      process.stderr.write(`Report written to ${outPath}\n`);
    } else {
      process.stdout.write(rendered + "\n");
    }

    if (options.debug) {
      process.stderr.write(
        `[debug] risk=${result.risk} score=${result.score} ` +
          `findings=${result.findings.length} ` +
          `files=${result.changedFiles.length}\n`
      );
    }

    if (
      options.failOn !== "never" &&
      meetsThreshold(result.risk, options.failOn)
    ) {
      process.stderr.write(
        `DiffTriage risk "${result.risk}" meets or exceeds fail-on ` +
          `threshold "${options.failOn}".\n`
      );
      return 1;
    }

    return 0;
  } catch (error) {
    if (error instanceof ConfigError || error instanceof GitError) {
      process.stderr.write(`Error: ${error.message}\n`);
      return 2;
    }
    process.stderr.write(`Unexpected error: ${(error as Error).message}\n`);
    if (options.debug && error instanceof Error && error.stack) {
      process.stderr.write(error.stack + "\n");
    }
    return 2;
  }
}

function buildPrMetadata(
  options: ScanCommandOptions
): PullRequestMetadata | undefined {
  if (options.prTitle === undefined && options.prBody === undefined) {
    return undefined;
  }
  return {
    title: options.prTitle,
    body: options.prBody
  };
}
