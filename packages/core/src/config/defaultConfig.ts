import type { DiffTriageConfig } from "../types.js";

export const defaultConfig: DiffTriageConfig = {
  risk_threshold: "medium",
  rules: {
    large_pr: {
      enabled: true,
      max_files_changed: 30,
      max_lines_changed: 800
    },
    require_tests: { enabled: true },
    dependency_added: { enabled: true },
    risky_dependency_spec: { enabled: true },
    lockfile_missing: { enabled: true },
    secret_candidate: { enabled: true },
    sensitive_file_changed: { enabled: true },
    generated_code_marker: { enabled: true },
    missing_pr_description: { enabled: true, min_body_length: 80 },
    ci_or_security_config_changed: { enabled: true }
  },
  paths: {
    source_patterns: ["src/**", "lib/**", "app/**", "packages/**/src/**"],
    test_patterns: [
      "**/*.test.ts",
      "**/*.spec.ts",
      "**/*.test.tsx",
      "**/*.spec.tsx",
      "**/__tests__/**",
      "test/**",
      "tests/**"
    ],
    ignore: ["docs/**", "*.md", "CHANGELOG.md", "LICENSE"]
  },
  sensitive_paths: [
    ".github/workflows/**",
    ".github/actions/**",
    "Dockerfile",
    "docker-compose.yml",
    "infra/**",
    "terraform/**",
    "**/auth/**",
    "**/security/**",
    "**/*secret*",
    "**/*token*",
    "**/*credential*"
  ],
  dependency_files: {
    npm: {
      manifest: "package.json",
      lockfiles: ["package-lock.json", "npm-shrinkwrap.json"]
    }
  }
};
