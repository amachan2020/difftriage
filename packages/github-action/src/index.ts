import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import * as core from "@actions/core";
import { context } from "@actions/github";
import {
  meetsThreshold,
  renderJsonReport,
  renderMarkdownReport,
  scanRepo,
  type PullRequestMetadata,
  type RiskLevel
} from "@amachan2020/difftriage-core";
import { createGithubClient } from "./githubClient.js";
import { upsertComment } from "./upsertComment.js";

const REPORT_FILENAME = "difftriage-report.json";

function isRiskLevel(value: string): value is RiskLevel {
  return ["low", "medium", "high", "critical"].includes(value);
}

async function run(): Promise<void> {
  // Only run on pull_request events; other triggers have no PR to review.
  if (context.eventName !== "pull_request") {
    core.info(
      `DiffTriage skips event "${context.eventName}"; it only runs on ` +
        "pull_request events."
    );
    return;
  }

  const pr = context.payload.pull_request;
  if (!pr) {
    core.setFailed("No pull_request payload found on this event.");
    return;
  }

  const configInput = core.getInput("config") || "difftriage.config.yml";
  const thresholdInput = (
    core.getInput("risk-threshold") || "high"
  ).toLowerCase();
  const shouldComment =
    (core.getInput("comment") || "true").toLowerCase() !== "false";
  const token = core.getInput("github-token");

  if (!isRiskLevel(thresholdInput)) {
    core.setFailed(
      `Invalid risk-threshold "${thresholdInput}". ` +
        "Use low, medium, high, or critical."
    );
    return;
  }

  const repoPath = process.env.GITHUB_WORKSPACE ?? process.cwd();

  const prMeta: PullRequestMetadata = {
    title: pr.title ?? undefined,
    body: pr.body ?? undefined,
    author: pr.user?.login ?? undefined,
    baseRef: pr.base?.ref ?? undefined,
    headRef: pr.head?.ref ?? undefined,
    baseSha: pr.base?.sha ?? undefined,
    headSha: pr.head?.sha ?? undefined,
    number: pr.number
  };

  const base = prMeta.baseSha ?? prMeta.baseRef ?? "origin/main";
  const head = prMeta.headSha ?? "HEAD";

  core.info(`Scanning PR #${prMeta.number} (${base}...${head})`);

  const result = scanRepo({
    repoPath,
    base,
    head,
    configPath: configInput,
    pr: prMeta
  });

  const reportPath = resolve(repoPath, REPORT_FILENAME);
  writeFileSync(reportPath, renderJsonReport(result) + "\n", "utf8");

  core.setOutput("risk", result.risk);
  core.setOutput("score", String(result.score));
  core.setOutput("report-path", reportPath);

  core.info(
    `DiffTriage risk: ${result.risk} (score ${result.score}, ` +
      `${result.findings.length} findings)`
  );

  if (shouldComment) {
    if (!token) {
      core.warning(
        "comment is enabled but no github-token was provided; " +
          "skipping PR comment."
      );
    } else if (prMeta.number === undefined) {
      core.warning("No PR number available; skipping PR comment.");
    } else {
      try {
        const client = createGithubClient(token);
        const action = await upsertComment({
          client,
          owner: context.repo.owner,
          repo: context.repo.repo,
          issueNumber: prMeta.number,
          body: renderMarkdownReport(result)
        });
        core.info(`DiffTriage comment ${action}.`);
      } catch (error) {
        core.warning(
          `Failed to upsert PR comment: ${(error as Error).message}`
        );
      }
    }
  }

  if (meetsThreshold(result.risk, thresholdInput)) {
    core.setFailed(
      `DiffTriage risk "${result.risk}" meets or exceeds threshold ` +
        `"${thresholdInput}".`
    );
  }
}

run().catch((error) => {
  core.setFailed(`DiffTriage action failed: ${(error as Error).message}`);
});
