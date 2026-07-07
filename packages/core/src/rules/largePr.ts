import type { Rule, RuleContext, RuleFinding } from "../types.js";
import { activeFiles } from "../util/paths.js";
import { makeFinding } from "./helpers.js";

export const largePrRule: Rule = {
  id: "large_pr",
  category: "size",

  isEnabled(config) {
    return config.rules.large_pr.enabled;
  },

  evaluate(context: RuleContext): RuleFinding[] {
    const { config } = context;
    const cfg = config.rules.large_pr;
    const files = activeFiles(context.changedFiles, config);

    const fileCount = files.length;
    const lineCount = files.reduce(
      (sum, file) => sum + file.additions + file.deletions,
      0
    );

    const overFiles = fileCount > cfg.max_files_changed;
    const overLines = lineCount > cfg.max_lines_changed;

    if (!overFiles && !overLines) {
      return [];
    }

    const wayOverFiles = fileCount > cfg.max_files_changed * 2;
    const wayOverLines = lineCount > cfg.max_lines_changed * 2;
    const severity = wayOverFiles || wayOverLines ? "high" : "medium";

    const reasons: string[] = [];
    if (overFiles) {
      reasons.push(
        `${fileCount} files changed (limit ${cfg.max_files_changed})`
      );
    }
    if (overLines) {
      reasons.push(
        `${lineCount} lines changed (limit ${cfg.max_lines_changed})`
      );
    }

    return [
      makeFinding({
        ruleId: this.id,
        title: "Large pull request",
        severity,
        category: this.category,
        message: `This PR is large: ${reasons.join(", ")}.`,
        recommendation:
          "Split this PR into smaller reviewable pieces or add a " +
          "detailed review guide."
      })
    ];
  }
};
