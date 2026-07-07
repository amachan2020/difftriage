import type { ChangedFile } from "../types.js";

type Status = ChangedFile["status"];

function mapStatus(code: string): Status {
  const letter = code[0];
  switch (letter) {
    case "A":
      return "added";
    case "D":
      return "deleted";
    case "R":
      return "renamed";
    case "M":
    case "C":
    case "T":
    default:
      return "modified";
  }
}

interface NameStatusEntry {
  status: Status;
  path: string;
  oldPath?: string;
}

/**
 * Parses `git diff --name-status --find-renames` output into structured
 * entries. Rename lines look like: `R100\told\tnew`.
 */
export function parseNameStatus(raw: string): NameStatusEntry[] {
  const entries: NameStatusEntry[] = [];
  for (const line of raw.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed) continue;

    const parts = trimmed.split("\t");
    const code = parts[0];
    const status = mapStatus(code);

    if (status === "renamed" && parts.length >= 3) {
      entries.push({ status, path: parts[2], oldPath: parts[1] });
    } else {
      entries.push({ status, path: parts[1] });
    }
  }
  return entries;
}

interface NumstatEntry {
  additions: number;
  deletions: number;
  path: string;
  oldPath?: string;
}

/**
 * Parses `git diff --numstat` output. Binary files report `-` for counts,
 * which we normalize to 0. Renames appear as `add\tdel\told\tnew` or with
 * brace syntax like `add\tdel\tdir/{old => new}/file`.
 */
export function parseNumstat(raw: string): NumstatEntry[] {
  const entries: NumstatEntry[] = [];
  for (const line of raw.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed) continue;

    const parts = trimmed.split("\t");
    if (parts.length < 3) continue;

    const additions = parts[0] === "-" ? 0 : Number.parseInt(parts[0], 10);
    const deletions = parts[1] === "-" ? 0 : Number.parseInt(parts[1], 10);
    const pathField = parts.slice(2).join("\t");

    const { path, oldPath } = resolveRenamePath(pathField, parts);
    entries.push({
      additions: Number.isNaN(additions) ? 0 : additions,
      deletions: Number.isNaN(deletions) ? 0 : deletions,
      path,
      oldPath
    });
  }
  return entries;
}

function resolveRenamePath(
  pathField: string,
  parts: string[]
): { path: string; oldPath?: string } {
  // Tab-separated rename: additions, deletions, old, new
  if (parts.length >= 4) {
    return { path: parts[3], oldPath: parts[2] };
  }

  // Brace-style rename: prefix{old => new}suffix
  const braceMatch = pathField.match(/^(.*)\{(.*) => (.*)\}(.*)$/);
  if (braceMatch) {
    const [, prefix, oldMid, newMid, suffix] = braceMatch;
    const normalize = (mid: string) =>
      `${prefix}${mid}${suffix}`.replace(/\/{2,}/g, "/");
    return {
      path: normalize(newMid),
      oldPath: normalize(oldMid)
    };
  }

  return { path: pathField };
}

/**
 * Combines name-status and numstat entries into a single list keyed by path.
 */
export function mergeDiffEntries(
  nameStatus: NameStatusEntry[],
  numstat: NumstatEntry[]
): ChangedFile[] {
  const numstatByPath = new Map<string, NumstatEntry>();
  for (const entry of numstat) {
    numstatByPath.set(entry.path, entry);
  }

  return nameStatus.map((entry) => {
    const counts = numstatByPath.get(entry.path);
    const file: ChangedFile = {
      path: entry.path,
      status: entry.status,
      additions: counts?.additions ?? 0,
      deletions: counts?.deletions ?? 0
    };
    if (entry.oldPath) {
      file.oldPath = entry.oldPath;
    }
    return file;
  });
}
