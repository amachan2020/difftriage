import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import type { Rule, RuleContext, RuleFinding } from "../types.js";
import { makeFinding } from "./helpers.js";
import { addedDependencies, findManifest } from "./dependencyUtil.js";

/**
 * Diffs any dependency-section change (not only additions). Returns true if
 * the resolved dependency set differs between previous and current content.
 */
function dependencySectionChanged(manifest: {
  content?: string;
  previousContent?: string;
}): boolean {
  const sectionKeys = [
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
      for (const key of sectionKeys) out[key] = obj[key] ?? {};
      return out;
    } catch {
      return {};
    }
  };
  return (
    JSON.stringify(parse(manifest.content)) !==
    JSON.stringify(parse(manifest.previousContent))
  );
}

export const lockfileMissingRule: Rule = {
  id: "lockfile_missing",
  category: "dependencies",

  isEnabled(config) {
    return config.rules.lockfile_missing.enabled;
  },

  evaluate(context: RuleContext): RuleFinding[] {
    const { config } = context;
    const manifest = findManifest(context.changedFiles, config);
    if (!manifest || manifest.status === "deleted") {
      return [];
    }

    // Only relevant if the dependency sections actually changed.
    const changed =
      addedDependencies(manifest).length > 0 ||
      dependencySectionChanged(manifest);
    if (!changed) {
      return [];
    }

    const lockfiles = config.dependency_files.npm.lockfiles;
    const manifestDir = dirname(manifest.path);

    const lockfileChanged = context.changedFiles.some((file) =>
      lockfiles.some(
        (lock) => file.path === lock || file.path.endsWith(`/${lock}`)
      )
    );
    if (lockfileChanged) {
      return [];
    }

    // Only warn if a lockfile already exists in the repo; otherwise the
    // project may simply not use one.
    const lockfileExists = lockfiles.some((lock) => {
      const candidate =
        manifestDir === "."
          ? join(context.repoPath, lock)
          : join(context.repoPath, manifestDir, lock);
      return existsSync(candidate);
    });
    if (!lockfileExists) {
      return [];
    }

    return [
      makeFinding({
        ruleId: this.id,
        title: "Lockfile not updated",
        severity: "medium",
        category: this.category,
        message:
          "Dependencies changed in the manifest but the lockfile was " +
          "not updated.",
        recommendation:
          "Update and commit the lockfile so reviewers can inspect the " +
          "actual resolved dependency tree.",
        file: manifest.path
      })
    ];
  }
};
