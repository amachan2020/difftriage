import type { ChangedFile } from "../types.js";
import { GitClient, GitError } from "./gitClient.js";
import {
  mergeDiffEntries,
  parseNameStatus,
  parseNumstat
} from "./diffParser.js";

export interface CollectOptions {
  base: string;
  head: string;
  /** Load file content for text files so content-based rules can run. */
  loadContent?: boolean;
  /** Max bytes of content to load per file (skip larger/binary files). */
  maxContentBytes?: number;
}

const DEFAULT_MAX_CONTENT_BYTES = 1_000_000;

function looksBinary(content: string): boolean {
  // Heuristic: presence of a NUL byte strongly implies binary content.
  return content.includes("\u0000");
}

/**
 * Collects the set of changed files between two refs using git metadata only.
 * Optionally loads current/previous text content for content-based rules.
 */
export function collectChangedFiles(
  repoPath: string,
  options: CollectOptions
): ChangedFile[] {
  const git = new GitClient(repoPath);

  if (!git.isRepo()) {
    throw new GitError(`Not a git repository: ${repoPath}`);
  }

  const base = git.mergeBase(options.base, options.head);
  const head = options.head;

  const nameStatus = parseNameStatus(git.diffNameStatus(base, head));
  const numstat = parseNumstat(git.diffNumstat(base, head));
  const files = mergeDiffEntries(nameStatus, numstat);

  if (!options.loadContent) {
    return files;
  }

  const maxBytes = options.maxContentBytes ?? DEFAULT_MAX_CONTENT_BYTES;

  for (const file of files) {
    if (file.status !== "deleted") {
      const content = git.showFile(head, file.path);
      file.content = keepContent(content, maxBytes);
    }
    if (file.status === "modified" || file.status === "renamed") {
      const prevPath = file.oldPath ?? file.path;
      const previous = git.showFile(base, prevPath);
      file.previousContent = keepContent(previous, maxBytes);
    }
  }

  return files;
}

function keepContent(
  content: string | undefined,
  maxBytes: number
): string | undefined {
  if (content === undefined) return undefined;
  if (Buffer.byteLength(content, "utf8") > maxBytes) return undefined;
  if (looksBinary(content)) return undefined;
  return content;
}
