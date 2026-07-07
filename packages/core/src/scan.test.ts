import { describe, expect, it } from "vitest";
import { runScan } from "./scan.js";
import { defaultConfig } from "./config/defaultConfig.js";
import { file } from "./rules/testUtil.js";

const fixedNow = () => new Date("2026-01-01T00:00:00.000Z");

describe("runScan", () => {
  it("returns low risk for a safe PR with tests", () => {
    const result = runScan({
      repoPath: "/tmp/repo",
      config: defaultConfig,
      now: fixedNow,
      changedFiles: [
        file({ path: "src/add.ts", additions: 10 }),
        file({ path: "src/add.test.ts", additions: 12 })
      ]
    });
    expect(result.risk).toBe("low");
    expect(result.findings).toHaveLength(0);
  });

  it("returns elevated risk for a risky PR", () => {
    const result = runScan({
      repoPath: "/tmp/repo",
      config: defaultConfig,
      now: fixedNow,
      changedFiles: [
        file({ path: "src/auth/login.ts", additions: 40 }),
        file({
          path: ".github/workflows/release.yml",
          additions: 10
        })
      ]
    });
    expect(["medium", "high", "critical"]).toContain(result.risk);
    expect(result.findings.length).toBeGreaterThan(0);
  });

  it("assigns deterministic finding ids and stable timestamp", () => {
    const result = runScan({
      repoPath: "/tmp/repo",
      config: defaultConfig,
      now: fixedNow,
      changedFiles: [file({ path: "src/auth/x.ts", additions: 50 })]
    });
    expect(result.findings[0].id).toMatch(/^finding_\d{3}$/);
    expect(result.metadata.scannedAt).toBe("2026-01-01T00:00:00.000Z");
  });

  it("sorts findings by severity descending", () => {
    const result = runScan({
      repoPath: "/tmp/repo",
      config: defaultConfig,
      now: fixedNow,
      changedFiles: [
        file({
          path: "src/config.ts",
          content: 'const t = "ghp_' + "a".repeat(36) + '";',
          additions: 5
        }),
        file({ path: "src/math.ts", additions: 20 })
      ]
    });
    // First finding should be the critical secret.
    expect(result.findings[0].severity).toBe("critical");
  });
});
