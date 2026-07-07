import type { Rule, RuleContext, RuleFinding } from "../types.js";
import { activeFiles } from "../util/paths.js";
import { makeFinding } from "./helpers.js";

export const missingPrDescriptionRule: Rule = {
  id: "missing_pr_description",
  category: "documentation",

  isEnabled(config) {
    return config.rules.missing_pr_description.enabled;
  },

  evaluate(context: RuleContext): RuleFinding[] {
    const { config, pr } = context;

    // Only active when PR metadata is available (GitHub Action mode).
    if (!pr) {
      return [];
    }

    const cfg = config.rules.missing_pr_description;
    const body = (pr.body ?? "").trim();

    if (body.length >= cfg.min_body_length) {
      return [];
    }

    const empty = body.length === 0;

    // Escalate an empty body on a medium/large PR.
    const files = activeFiles(context.changedFiles, config);
    const lines = files.reduce(
      (sum, file) => sum + file.additions + file.deletions,
      0
    );
    const largeChange = files.length > 10 || lines > 200;
    const severity = empty && largeChange ? "medium" : "low";

    const message = empty
      ? "This pull request has no description."
      : `PR description is very short (${body.length} chars, ` +
        `minimum ${cfg.min_body_length}).`;

    return [
      makeFinding({
        ruleId: this.id,
        title: "Missing or short PR description",
        severity,
        category: this.category,
        message,
        recommendation:
          "Ask the contributor to explain intent, test evidence, and " +
          "reviewer focus areas."
      })
    ];
  }
};
