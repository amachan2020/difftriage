import { describe, expect, it } from "vitest";
import {
  mergeDiffEntries,
  parseNameStatus,
  parseNumstat
} from "./diffParser.js";

describe("parseNameStatus", () => {
  it("parses added, modified, and deleted entries", () => {
    const raw = "A\tsrc/new.ts\nM\tsrc/old.ts\nD\tsrc/gone.ts";
    const entries = parseNameStatus(raw);
    expect(entries).toEqual([
      { status: "added", path: "src/new.ts" },
      { status: "modified", path: "src/old.ts" },
      { status: "deleted", path: "src/gone.ts" }
    ]);
  });

  it("parses renames with old and new paths", () => {
    const raw = "R100\tsrc/old.ts\tsrc/new.ts";
    const entries = parseNameStatus(raw);
    expect(entries[0]).toEqual({
      status: "renamed",
      path: "src/new.ts",
      oldPath: "src/old.ts"
    });
  });

  it("ignores blank lines", () => {
    expect(parseNameStatus("\n\n")).toHaveLength(0);
  });
});

describe("parseNumstat", () => {
  it("parses additions and deletions", () => {
    const raw = "10\t5\tsrc/a.ts";
    expect(parseNumstat(raw)[0]).toEqual({
      additions: 10,
      deletions: 5,
      path: "src/a.ts",
      oldPath: undefined
    });
  });

  it("normalizes binary markers to zero", () => {
    const raw = "-\t-\timage.png";
    expect(parseNumstat(raw)[0]).toMatchObject({
      additions: 0,
      deletions: 0,
      path: "image.png"
    });
  });

  it("parses brace-style renames", () => {
    const raw = "2\t1\tsrc/{old => new}/file.ts";
    const entry = parseNumstat(raw)[0];
    expect(entry.path).toBe("src/new/file.ts");
    expect(entry.oldPath).toBe("src/old/file.ts");
  });
});

describe("mergeDiffEntries", () => {
  it("combines name-status and numstat by path", () => {
    const nameStatus = parseNameStatus("M\tsrc/a.ts");
    const numstat = parseNumstat("3\t2\tsrc/a.ts");
    const merged = mergeDiffEntries(nameStatus, numstat);
    expect(merged[0]).toMatchObject({
      path: "src/a.ts",
      status: "modified",
      additions: 3,
      deletions: 2
    });
  });

  it("defaults counts to zero when numstat is missing", () => {
    const nameStatus = parseNameStatus("A\tsrc/b.ts");
    const merged = mergeDiffEntries(nameStatus, []);
    expect(merged[0]).toMatchObject({ additions: 0, deletions: 0 });
  });
});
