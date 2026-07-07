import { getOctokit } from "@actions/github";

export interface IssueComment {
  id: number;
  body?: string;
}

/**
 * Minimal GitHub client surface DiffTriage needs: listing and mutating issue
 * comments. Pull requests share the issue comments API, so PR comments are
 * created and updated through the issues endpoints.
 */
export interface GithubClient {
  listComments(
    owner: string,
    repo: string,
    issueNumber: number
  ): Promise<IssueComment[]>;
  createComment(
    owner: string,
    repo: string,
    issueNumber: number,
    body: string
  ): Promise<void>;
  updateComment(
    owner: string,
    repo: string,
    commentId: number,
    body: string
  ): Promise<void>;
}

/** Builds a GithubClient backed by Octokit and the provided token. */
export function createGithubClient(token: string): GithubClient {
  const octokit = getOctokit(token);

  return {
    async listComments(owner, repo, issueNumber) {
      const comments = await octokit.paginate(
        octokit.rest.issues.listComments,
        { owner, repo, issue_number: issueNumber, per_page: 100 }
      );
      return comments.map((comment) => ({
        id: comment.id,
        body: comment.body ?? undefined
      }));
    },

    async createComment(owner, repo, issueNumber, body) {
      await octokit.rest.issues.createComment({
        owner,
        repo,
        issue_number: issueNumber,
        body
      });
    },

    async updateComment(owner, repo, commentId, body) {
      await octokit.rest.issues.updateComment({
        owner,
        repo,
        comment_id: commentId,
        body
      });
    }
  };
}
