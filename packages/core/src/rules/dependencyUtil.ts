import type { ChangedFile, DiffTriageConfig } from "../types.js";

const DEP_SECTIONS = [
  "dependencies",
  "devDependencies",
  "peerDependencies",
  "optionalDependencies"
] as const;

export interface DependencyEntry {
  name: string;
  spec: string;
  section: (typeof DEP_SECTIONS)[number];
}

export interface DependencyChange extends DependencyEntry {
  changeType: "added" | "changed";
  previousSpec?: string;
}

type DepMap = Record<string, string>;

function safeParse(content: string | undefined): Record<string, unknown> {
  if (!content) return {};
  try {
    const parsed = JSON.parse(content);
    return typeof parsed === "object" && parsed !== null
      ? (parsed as Record<string, unknown>)
      : {};
  } catch {
    return {};
  }
}

function collectDeps(pkg: Record<string, unknown>): DependencyEntry[] {
  const entries: DependencyEntry[] = [];
  for (const section of DEP_SECTIONS) {
    const map = pkg[section];
    if (typeof map !== "object" || map === null) continue;
    for (const [name, spec] of Object.entries(map as DepMap)) {
      if (typeof spec === "string") {
        entries.push({ name, spec, section });
      }
    }
  }
  return entries;
}

function depKey(entry: DependencyEntry): string {
  return `${entry.section}:${entry.name}`;
}

/** The manifest ChangedFile (package.json) if present in the change set. */
export function findManifest(
  files: ChangedFile[],
  config: DiffTriageConfig
): ChangedFile | undefined {
  const manifest = config.dependency_files.npm.manifest;
  return files.find(
    (file) => file.path === manifest || file.path.endsWith(`/${manifest}`)
  );
}

/**
 * Diffs the dependency sections of a manifest to find newly added packages
 * (present in head content but not in previous content).
 */
export function addedDependencies(manifest: ChangedFile): DependencyEntry[] {
  return changedDependencies(manifest)
    .filter((entry) => entry.changeType === "added")
    .map(
      ({ changeType: _changeType, previousSpec: _previousSpec, ...entry }) =>
        entry
    );
}

/**
 * Diffs dependency sections to find packages added or whose version/source
 * spec changed in the same dependency section.
 */
export function changedDependencies(manifest: ChangedFile): DependencyChange[] {
  const current = collectDeps(safeParse(manifest.content));
  const previous = collectDeps(safeParse(manifest.previousContent));
  const previousByKey = new Map(
    previous.map((entry) => [depKey(entry), entry])
  );

  const changes: DependencyChange[] = [];
  for (const entry of current) {
    const previousEntry = previousByKey.get(depKey(entry));
    if (!previousEntry) {
      changes.push({ ...entry, changeType: "added" });
    } else if (previousEntry.spec !== entry.spec) {
      changes.push({
        ...entry,
        changeType: "changed",
        previousSpec: previousEntry.spec
      });
    }
  }
  return changes;
}

const RISKY_PREFIXES = ["http://", "https://", "git+", "github:", "file:"];
const RISKY_EXACT = ["*", "latest"];

export type RiskySpecKind = "remote" | "loose" | null;

/** Classifies a dependency spec as remote (worst), loose, or safe. */
export function classifyRiskySpec(spec: string): RiskySpecKind {
  const value = spec.trim();
  if (RISKY_EXACT.includes(value)) return "loose";
  if (value.startsWith("git://")) return "remote";
  for (const prefix of RISKY_PREFIXES) {
    if (value.startsWith(prefix)) return "remote";
  }
  return null;
}
