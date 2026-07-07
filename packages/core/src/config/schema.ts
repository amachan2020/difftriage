import { z } from "zod";

const riskLevelSchema = z.enum(["low", "medium", "high", "critical"]);

const toggleableRuleSchema = z
  .object({
    enabled: z.boolean().default(true)
  })
  .strict();

const largePrRuleSchema = z
  .object({
    enabled: z.boolean().default(true),
    max_files_changed: z.number().int().positive().default(30),
    max_lines_changed: z.number().int().positive().default(800)
  })
  .strict();

const missingPrDescriptionRuleSchema = z
  .object({
    enabled: z.boolean().default(true),
    min_body_length: z.number().int().nonnegative().default(80)
  })
  .strict();

const rulesSchema = z
  .object({
    large_pr: largePrRuleSchema.default({}),
    require_tests: toggleableRuleSchema.default({}),
    dependency_added: toggleableRuleSchema.default({}),
    risky_dependency_spec: toggleableRuleSchema.default({}),
    lockfile_missing: toggleableRuleSchema.default({}),
    secret_candidate: toggleableRuleSchema.default({}),
    sensitive_file_changed: toggleableRuleSchema.default({}),
    generated_code_marker: toggleableRuleSchema.default({}),
    missing_pr_description: missingPrDescriptionRuleSchema.default({}),
    ci_or_security_config_changed: toggleableRuleSchema.default({})
  })
  .strict()
  .default({});

const pathsSchema = z
  .object({
    source_patterns: z.array(z.string()).default([]),
    test_patterns: z.array(z.string()).default([]),
    ignore: z.array(z.string()).default([])
  })
  .strict()
  .default({});

const dependencyFileSchema = z
  .object({
    manifest: z.string(),
    lockfiles: z.array(z.string())
  })
  .strict();

const dependencyFilesSchema = z
  .object({
    npm: dependencyFileSchema
  })
  .strict();

export const configSchema = z
  .object({
    risk_threshold: riskLevelSchema.default("medium"),
    rules: rulesSchema,
    paths: pathsSchema,
    sensitive_paths: z.array(z.string()).default([]),
    dependency_files: dependencyFilesSchema
  })
  .strict();

export type ParsedConfig = z.infer<typeof configSchema>;
