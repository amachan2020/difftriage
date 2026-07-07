import { COMMENT_MARKER } from "@amachan2020/difftriage-core";
import type { GithubClient } from "./githubClient.js";

export interface UpsertParams {
  client: GithubClient;
  owner: string;
  repo: string;
  issueNumber: number;
  body: string;
}

export type UpsertAction = "created" | "updated";

/**
 * Creates or updates the single DiffTriage-managed PR comment, identified by
 * the hidden marker. This keeps the action idempotent: repeated runs update
 * the same comment instead of spamming new ones.
 */
export async function upsertComment(
  params: UpsertParams
): Promise<UpsertAction> {
  const { client, owner, repo, issueNumber, body } = params;

  const comments = await client.listComments(owner, repo, issueNumber);
  const existing = comments.find((comment) =>
    (comment.body ?? "").includes(COMMENT_MARKER)
  );

  if (existing) {
    await client.updateComment(owner, repo, existing.id, body);
    return "updated";
  }

  await client.createComment(owner, repo, issueNumber, body);
  return "created";
}
