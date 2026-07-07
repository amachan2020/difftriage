import type { Rule, RuleContext, RuleFinding } from "../types.js";
import {
  activeFiles,
  isSensitiveFile,
  isSourceFile,
  isTestFile
} from "../util/paths.js";
import { makeFinding } from "./helpers.js";

export const noTestsChangedRule: Rule = {
  id: "no_tests_changed",
  category: "tests",

  isEnabled(config) {
    return config.rules.require_tests.enabled;
  },

  evaluate(context: RuleContext): RuleFinding[] {
    const { config } = context;
    const files = activeFiles(context.changedFiles, config);

    const sourceFiles = files.filter(
      (file) => isSourceFile(file, config) && !isTestFile(file, config)
    );
    const testFilesChanged = files.some((file) => isTestFile(file, config));

    if (sourceFiles.length === 0 || testFilesChanged) {
      return [];
    }

    const sensitiveTouched = sourceFiles.some((file) =>
      isSensitiveFile(file, config)
    );
    const severity = sensitiveTouched ? "high" : "medium";

    const example = sourceFiles[0]?.path;

    return [
      makeFinding({
        ruleId: this.id,
        title: "Source changed without tests",
        severity,
        category: this.category,
        message:
          `${sourceFiles.length} source file(s) changed with no ` +
          "matching test changes.",
        recommendation:
          "Add or update tests that cover the changed behavior, or " +
          "explain why tests are not needed.",
        file: example
      })
    ];
  }
};
