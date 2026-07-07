import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { loadConfig, ConfigError } from "./loadConfig.js";
import { defaultConfig } from "./defaultConfig.js";

describe("loadConfig", () => {
  let dir: string;

  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), "difftriage-cfg-"));
  });

  afterEach(() => {
    rmSync(dir, { recursive: true, force: true });
  });

  it("returns defaults when no config file exists", () => {
    const config = loadConfig(undefined, dir);
    expect(config.risk_threshold).toBe(defaultConfig.risk_threshold);
  });

  it("throws when an explicit config path is missing", () => {
    expect(() => loadConfig("missing.yml", dir)).toThrow(ConfigError);
  });

  it("merges a partial config over defaults", () => {
    writeFileSync(
      join(dir, "difftriage.config.yml"),
      "risk_threshold: high\nrules:\n  large_pr:\n    max_files_changed: 5\n"
    );
    const config = loadConfig(undefined, dir);
    expect(config.risk_threshold).toBe("high");
    expect(config.rules.large_pr.max_files_changed).toBe(5);
    // Untouched defaults remain.
    expect(config.rules.large_pr.max_lines_changed).toBe(800);
    expect(config.rules.secret_candidate.enabled).toBe(true);
  });

  it("replaces arrays wholesale rather than merging", () => {
    writeFileSync(
      join(dir, "difftriage.config.yml"),
      "paths:\n  ignore:\n    - only-this/**\n"
    );
    const config = loadConfig(undefined, dir);
    expect(config.paths.ignore).toEqual(["only-this/**"]);
  });

  it("throws on invalid YAML", () => {
    writeFileSync(join(dir, "difftriage.config.yml"), "risk_threshold: : :");
    expect(() => loadConfig(undefined, dir)).toThrow(ConfigError);
  });

  it("throws on schema violations", () => {
    writeFileSync(
      join(dir, "difftriage.config.yml"),
      "risk_threshold: extreme\n"
    );
    expect(() => loadConfig(undefined, dir)).toThrow(ConfigError);
  });
});
