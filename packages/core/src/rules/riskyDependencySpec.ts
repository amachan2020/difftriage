import type { Rule, RuleContext, RuleFinding } from "../types.js";
import { makeFinding } from "./helpers.js";
import {
  changedDependencies,
  classifyRiskySpec,
  findManifest
} from "./dependencyUtil.js";

export const riskyDependencySpecRule: Rule = {
  id: "risky_dependency_spec",
  category: "dependencies",

  isEnabled(config) {
    return config.rules.risky_dependency_spec.enabled;
  },

  evaluate(context: RuleContext): RuleFinding[] {
    const { config } = context;
    const manifest = findManifest(context.changedFiles, config);
    if (!manifest || manifest.status === "deleted") {
      return [];
    }

    const findings: RuleFinding[] = [];
    for (const entry of changedDependencies(manifest)) {
      const kind = classifyRiskySpec(entry.spec);
      if (!kind) continue;

      const severity = kind === "remote" ? "high" : "medium";
      const detail =
        kind === "remote"
          ? "resolves from a remote or local source instead of the registry"
          : "uses an unpinned range";

      findings.push(
        makeFinding({
          ruleId: this.id,
          title: "Risky dependency version spec",
          severity,
          category: this.category,
          message: `${formatDependencyChange(entry)} ${detail}.`,
          recommendation:
            "Use a registry version range and avoid direct remote code " +
            "sources unless explicitly justified.",
          file: manifest.path,
          evidence: `${entry.name}@${entry.spec}`
        })
      );
    }

    return findings;
  }
};

function formatDependencyChange(
  entry: ReturnType<typeof changedDependencies>[number]
): string {
  if (entry.changeType === "changed" && entry.previousSpec) {
    return (
      `Dependency ${entry.name} changed from ${entry.previousSpec} ` +
      `to ${entry.spec}`
    );
  }
  return `Dependency ${entry.name}@${entry.spec}`;
}
