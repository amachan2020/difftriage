import type { ChangedFile, Rule, RuleContext, RuleFinding } from "../types.js";
import { activeFiles, matchesAny } from "../util/paths.js";
import { makeFinding } from "./helpers.js";

const CI_SECURITY_PATTERNS = [
  ".github/workflows/**",
  ".github/actions/**",
  "**/CODEOWNERS",
  "CODEOWNERS",
  "SECURITY.md",
  "Dockerfile",
  "**/Dockerfile",
  "docker-compose.yml",
  "docker-compose.yaml"
];

const WORKFLOW_PATTERNS = [".github/workflows/**", ".github/actions/**"];

function scriptsChanged(file: ChangedFile): boolean {
  if (!file.path.endsWith("package.json")) return false;
  const parse = (raw: string | undefined) => {
    if (!raw) return {};
    try {
      const obj = JSON.parse(raw) as Record<string, unknown>;
      return (obj.scripts as Record<string, string>) ?? {};
    } catch {
      return {};
    }
  };
  return (
    JSON.stringify(parse(file.content)) !==
    JSON.stringify(parse(file.previousContent))
  );
}

function dependenciesChanged(file: ChangedFile): boolean {
  if (!file.path.endsWith("package.json")) return false;
  const sections = [
    "dependencies",
    "devDependencies",
    "peerDependencies",
    "optionalDependencies"
  ];
  const parse = (raw: string | undefined) => {
    if (!raw) return {};
    try {
      const obj = JSON.parse(raw) as Record<string, unknown>;
      const out: Record<string, unknown> = {};
      for (const key of sections) out[key] = obj[key] ?? {};
      return out;
    } catch {
      return {};
    }
  };
  return (
    JSON.stringify(parse(file.content)) !==
    JSON.stringify(parse(file.previousContent))
  );
}

export const ciOrSecurityConfigChangedRule: Rule = {
  id: "ci_or_security_config_changed",
  category: "ci",

  isEnabled(config) {
    return config.rules.ci_or_security_config_changed.enabled;
  },

  evaluate(context: RuleContext): RuleFinding[] {
    const { config } = context;
    const files = activeFiles(context.changedFiles, config);

    const matched = files.filter((file) =>
      matchesAny(file.path, CI_SECURITY_PATTERNS)
    );
    const scriptOrDepChange = files.some(
      (file) => scriptsChanged(file) || dependenciesChanged(file)
    );

    // package.json scripts changing also counts even without a match above.
    const packageScriptChanges = files.filter((file) => scriptsChanged(file));

    const relevant = [...matched];
    for (const file of packageScriptChanges) {
      if (!relevant.includes(file)) relevant.push(file);
    }

    if (relevant.length === 0) {
      return [];
    }

    const workflowChanged = files.some((file) =>
      matchesAny(file.path, WORKFLOW_PATTERNS)
    );
    const escalate = workflowChanged && scriptOrDepChange;

    return relevant.map((file) =>
      makeFinding({
        ruleId: this.id,
        title: "CI or security config changed",
        severity: escalate ? "high" : "medium",
        category: this.category,
        message: `CI/security-related file changed: ${file.path}`,
        recommendation:
          "Review CI/security changes carefully because they may affect " +
          "build, release, permissions, or repository automation.",
        file: file.path
      })
    );
  }
};
