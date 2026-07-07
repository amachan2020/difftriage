import { describe, expect, it, vi } from "vitest";
import { COMMENT_MARKER } from "@amachan2020/difftriage-core";
import { upsertComment } from "./upsertComment.js";
import type { GithubClient, IssueComment } from "./githubClient.js";

function makeClient(existing: IssueComment[]): {
  client: GithubClient;
  created: string[];
  updated: Array<{ id: number; body: string }>;
} {
  const created: string[] = [];
  const updated: Array<{ id: number; body: string }> = [];

  const client: GithubClient = {
    listComments: vi.fn(async () => existing),
    createComment: vi.fn(async (_o, _r, _n, body) => {
      created.push(body);
    }),
    updateComment: vi.fn(async (_o, _r, id, body) => {
      updated.push({ id, body });
    })
  };

  return { client, created, updated };
}

describe("upsertComment", () => {
  const base = {
    owner: "acme",
    repo: "widgets",
    issueNumber: 42,
    body: `${COMMENT_MARKER}\n\nnew report`
  };

  it("creates a comment when none exists", async () => {
    const { client, created, updated } = makeClient([]);
    const action = await upsertComment({ client, ...base });
    expect(action).toBe("created");
    expect(created).toHaveLength(1);
    expect(updated).toHaveLength(0);
  });

  it("updates the existing DiffTriage comment", async () => {
    const { client, created, updated } = makeClient([
      { id: 7, body: "unrelated comment" },
      { id: 99, body: `${COMMENT_MARKER}\n\nold report` }
    ]);
    const action = await upsertComment({ client, ...base });
    expect(action).toBe("updated");
    expect(updated).toEqual([{ id: 99, body: base.body }]);
    expect(created).toHaveLength(0);
  });

  it("ignores comments without the marker", async () => {
    const { client, created } = makeClient([
      { id: 1, body: "just a normal review comment" }
    ]);
    const action = await upsertComment({ client, ...base });
    expect(action).toBe("created");
    expect(created).toHaveLength(1);
  });
});
