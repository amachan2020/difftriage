import type { Rule, RuleContext, RuleFinding } from "../types.js";
import { activeFiles } from "../util/paths.js";
import { makeFinding } from "./helpers.js";

interface SecretPattern {
  name: string;
  regex: RegExp;
  severity: "critical" | "high";
  /** Capture group index that holds the raw secret value to mask. */
  valueGroup: number;
}

const PATTERNS: SecretPattern[] = [
  {
    name: "GitHub personal access token",
    regex: /(ghp_[A-Za-z0-9_]{30,})/g,
    severity: "critical",
    valueGroup: 1
  },
  {
    name: "GitHub fine-grained token",
    regex: /(github_pat_[A-Za-z0-9_]{30,})/g,
    severity: "critical",
    valueGroup: 1
  },
  {
    name: "OpenAI-style API key",
    regex: /(sk-[A-Za-z0-9]{20,})/g,
    severity: "critical",
    valueGroup: 1
  },
  {
    name: "AWS access key id",
    regex: /((?:AKIA|ASIA)[0-9A-Z]{16})/g,
    severity: "critical",
    valueGroup: 1
  },
  {
    name: "Generic credential assignment",
    regex:
      /(api[_-]?key|secret|token|password)\s*[:=]\s*['"]?([A-Za-z0-9_\-]{16,})['"]?/gi,
    severity: "high",
    valueGroup: 2
  }
];

/**
 * Masks a secret so evidence never leaks the full value. Keeps a short prefix
 * and the last few characters: `sk-****abcd`.
 */
export function maskSecret(value: string): string {
  if (value.length <= 8) {
    return "****";
  }
  const prefixMatch = value.match(/^([A-Za-z]+[_-]?)/);
  const prefix = prefixMatch ? prefixMatch[1] : value.slice(0, 3);
  const suffix = value.slice(-4);
  return `${prefix}****${suffix}`;
}

function lineNumberOf(content: string, index: number): number {
  let line = 1;
  for (let i = 0; i < index && i < content.length; i++) {
    if (content[i] === "\n") line++;
  }
  return line;
}

export const secretCandidateRule: Rule = {
  id: "secret_candidate",
  category: "secrets",

  isEnabled(config) {
    return config.rules.secret_candidate.enabled;
  },

  evaluate(context: RuleContext): RuleFinding[] {
    const { config } = context;
    const files = activeFiles(context.changedFiles, config);
    const findings: RuleFinding[] = [];

    for (const file of files) {
      if (!file.content) continue;
      const content = file.content;

      for (const pattern of PATTERNS) {
        pattern.regex.lastIndex = 0;
        let match: RegExpExecArray | null;
        while ((match = pattern.regex.exec(content)) !== null) {
          const rawValue = match[pattern.valueGroup];
          if (!rawValue) continue;

          const label = pattern.valueGroup === 2 ? match[1] : pattern.name;

          findings.push(
            makeFinding({
              ruleId: this.id,
              title: "Possible secret detected",
              severity: pattern.severity,
              category: this.category,
              message: `Possible ${pattern.name} found in ${file.path}.`,
              recommendation:
                "Remove the secret, rotate it if it was real, and load " +
                "credentials from a secret manager or environment.",
              file: file.path,
              line: lineNumberOf(content, match.index),
              evidence: `${label}=${maskSecret(rawValue)}`
            })
          );
        }
      }
    }

    return findings;
  }
};
