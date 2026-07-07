import type { Rule, RuleContext, RuleFinding } from "../types.js";
import {
  activeFiles,
  isSensitiveFile,
  isSourceFile,
  isTestFile,
  matchesAny
} from "../util/paths.js";
import { makeFinding } from "./helpers.js";

const CI_PATTERNS = [".github/workflows/**", ".github/actions/**"];

export const sensitiveFileChangedRule: Rule = {
  id: "sensitive_file_changed",
  category: "ci",

  isEnabled(config) {
    return config.rules.sensitive_file_changed.enabled;
  },

  evaluate(context: RuleContext): RuleFinding[] {
    const { config } = context;
    const files = activeFiles(context.changedFiles, config);

    const sensitive = files.filter((file) => isSensitiveFile(file, config));
    if (sensitive.length === 0) {
      return [];
    }

    // Escalate if there are no test changes anywhere, or CI files changed.
    const anyTests = files.some((file) => isTestFile(file, config));
    const anySource = files.some(
      (file) => isSourceFile(file, config) && !isTestFile(file, config)
    );
    const ciTouched = files.some((file) => matchesAny(file.path, CI_PATTERNS));
    const escalate = ciTouched || (anySource && !anyTests);

    return sensitive.map((file) =>
      makeFinding({
        ruleId: this.id,
        title: "Sensitive file changed",
        severity: escalate ? "high" : "medium",
        category: this.category,
        message: `Sensitive path changed: ${file.path}`,
        recommendation:
          "Prioritize review of security, auth, deployment, and " +
          "workflow changes.",
        file: file.path
      })
    );
  }
};
