#!/usr/bin/env node
import { Command } from "commander";
import { VERSION } from "@amachan2020/difftriage-core";
import { runScanCommand, type ScanCommandOptions } from "./commands/scan.js";

const program = new Command();

program
  .name("difftriage")
  .description("PR risk checker for maintainers working in the AI coding era")
  .version(VERSION);

program
  .command("scan")
  .description("Scan a repository's PR diff and produce a risk report")
  .argument("[repo]", "Path to the repository to scan", ".")
  .option("--base <ref>", "Base ref to diff against", "origin/main")
  .option("--head <ref>", "Head ref to diff", "HEAD")
  .option("--format <format>", "Output format: json or markdown", "markdown")
  .option("--output <path>", "Write the report to a file instead of stdout")
  .option("--config <path>", "Path to difftriage.config.yml")
  .option(
    "--fail-on <level>",
    "Fail when risk >= level: low|medium|high|critical|never",
    "never"
  )
  .option("--pr-title <title>", "Optional local PR title")
  .option("--pr-body <body>", "Optional local PR body")
  .option("--debug", "Verbose logs", false)
  .action((repo: string, opts: Record<string, unknown>) => {
    const options: ScanCommandOptions = {
      base: opts.base as string,
      head: opts.head as string,
      format: opts.format as ScanCommandOptions["format"],
      output: opts.output as string | undefined,
      config: opts.config as string | undefined,
      failOn: opts.failOn as ScanCommandOptions["failOn"],
      prTitle: opts.prTitle as string | undefined,
      prBody: opts.prBody as string | undefined,
      debug: opts.debug as boolean | undefined
    };
    const code = runScanCommand(repo, options);
    process.exit(code);
  });

program.parseAsync(process.argv).catch((error) => {
  process.stderr.write(`Fatal: ${(error as Error).message}\n`);
  process.exit(2);
});
