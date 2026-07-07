import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { parse as parseYaml } from "yaml";
import { defaultConfig } from "./defaultConfig.js";
import { configSchema } from "./schema.js";
import type { DiffTriageConfig } from "../types.js";

export class ConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ConfigError";
  }
}

type Plain = Record<string, unknown>;

function isPlainObject(value: unknown): value is Plain {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * Deep-merge a partial user config on top of the defaults. Arrays are
 * replaced wholesale (not concatenated) so users can fully control lists
 * like ignore/test patterns.
 */
function deepMerge<T>(base: T, override: unknown): T {
  if (!isPlainObject(override)) {
    return base;
  }
  if (!isPlainObject(base)) {
    return override as T;
  }

  const result: Plain = { ...(base as Plain) };
  for (const [key, value] of Object.entries(override)) {
    const baseValue = (base as Plain)[key];
    if (isPlainObject(value) && isPlainObject(baseValue)) {
      result[key] = deepMerge(baseValue, value);
    } else {
      result[key] = value;
    }
  }
  return result as T;
}

/**
 * Loads and validates a DiffTriage config file, merging it over the defaults.
 * When no path is provided and the default file is absent, returns defaults.
 */
export function loadConfig(
  configPath?: string,
  repoPath = process.cwd()
): DiffTriageConfig {
  const explicit = Boolean(configPath);
  const targetPath = resolve(repoPath, configPath ?? "difftriage.config.yml");

  if (!existsSync(targetPath)) {
    if (explicit) {
      throw new ConfigError(`Config file not found: ${targetPath}`);
    }
    return defaultConfig;
  }

  let raw: string;
  try {
    raw = readFileSync(targetPath, "utf8");
  } catch (error) {
    throw new ConfigError(
      `Unable to read config file ${targetPath}: ${(error as Error).message}`
    );
  }

  let parsed: unknown;
  try {
    parsed = parseYaml(raw) ?? {};
  } catch (error) {
    throw new ConfigError(
      `Invalid YAML in ${targetPath}: ${(error as Error).message}`
    );
  }

  const merged = deepMerge(defaultConfig, parsed);

  const result = configSchema.safeParse(merged);
  if (!result.success) {
    const issues = result.error.issues
      .map((issue) => `  - ${issue.path.join(".")}: ${issue.message}`)
      .join("\n");
    throw new ConfigError(
      `Invalid DiffTriage config in ${targetPath}:\n${issues}`
    );
  }

  return result.data as DiffTriageConfig;
}
