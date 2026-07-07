import type { Rule, RuleContext, RuleFinding } from "../types.js";
import { makeFinding } from "./helpers.js";
import {
  addedDependencies,
  classifyRiskySpec,
  findManifest
} from "./dependencyUtil.js";

export const dependencyAddedRule: Rule = {
  id: "dependency_added",
  category: "dependencies",

  isEnabled(config) {
    return config.rules.dependency_added.enabled;
  },

  evaluate(context: RuleContext): RuleFinding[] {
    const { config } = context;
    const manifest = findManifest(context.changedFiles, config);
    if (!manifest || manifest.status === "deleted") {
      return [];
    }

    const added = addedDependencies(manifest);
    if (added.length === 0) {
      return [];
    }

    return added.map((entry) => {
      const risky = classifyRiskySpec(entry.spec);
      const severity = risky ? "high" : "medium";
      return makeFinding({
        ruleId: this.id,
        title: "New dependency added",
        severity,
        category: this.category,
        message:
          `New dependency added to ${entry.section}: ` +
          `${entry.name}@${entry.spec}`,
        recommendation:
          "Verify why this dependency is needed, whether it is " +
          "maintained, and whether the lockfile was updated.",
        file: manifest.path,
        evidence: `${entry.name}@${entry.spec}`
      });
    });
  }
};
