import { describe, expect, it } from "vitest";
import { meetsThreshold, riskRank, scoreRisk } from "./scoreRisk.js";
import type { Finding, FindingSeverity } from "../types.js";

function finding(severity: FindingSeverity): Finding {
  return {
    id: "x",
    ruleId: "test",
    title: "t",
    severity,
    category: "size",
    message: "m",
    recommendation: "r"
  };
}

describe("scoreRisk", () => {
  it("returns low for no findings", () => {
    const { risk, score } = scoreRisk([]);
    expect(score).toBe(0);
    expect(risk).toBe("low");
  });

  it("sums severity weights", () => {
    const { score } = scoreRisk([
      finding("medium"), // 3
      finding("high") // 7
    ]);
    expect(score).toBe(10);
  });

  it("marks critical when any finding is critical", () => {
    expect(scoreRisk([finding("critical")]).risk).toBe("critical");
  });

  it("marks high when any finding is high", () => {
    expect(scoreRisk([finding("high")]).risk).toBe("high");
  });

  it("uses cumulative thresholds", () => {
    // two mediums = 6 -> medium
    expect(scoreRisk([finding("medium"), finding("medium")]).risk).toBe(
      "medium"
    );
    // one low = 1 -> low
    expect(scoreRisk([finding("low")]).risk).toBe("low");
  });

  it("escalates to critical at score >= 18", () => {
    // three highs = 21 -> critical even without a critical finding
    const { risk } = scoreRisk([
      finding("high"),
      finding("high"),
      finding("high")
    ]);
    expect(risk).toBe("critical");
  });
});

describe("meetsThreshold", () => {
  it("orders risk levels correctly", () => {
    expect(riskRank("low")).toBeLessThan(riskRank("critical"));
    expect(meetsThreshold("high", "medium")).toBe(true);
    expect(meetsThreshold("low", "medium")).toBe(false);
    expect(meetsThreshold("critical", "critical")).toBe(true);
  });
});
