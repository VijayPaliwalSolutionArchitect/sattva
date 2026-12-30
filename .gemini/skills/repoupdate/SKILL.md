---
name: repoupdate
description: >-
  Commit and push updates to an existing GitHub repository with rich, expressive,
  exaggerated commit messages and verified checks. Triggered by /repoupdate or when
  updating, committing, and pushing changes on an existing repo.
---

# `/repoupdate` — Existing Repository Update & Expressive Push

Use this workflow whenever updating an existing repository and committing/pushing changes to GitHub with bold, detailed, high-impact commit commentary.

---

## Step 1: Inspect Workspace State
1. Run `git status`, `git diff --stat`, and `git log -n 5 --oneline` to understand the current branch, remote, and all modified/untracked files.
2. Ensure no `.env`, credentials, API keys, or `node_modules` are about to be staged.

## Step 2: Sync Docs & Run Verification
1. If new features, modules, routes, or config options were added, update `README.md` or `docs/` to stay accurate.
2. Run available checks (`typecheck`, `lint`, `build`, `test`) and fix any errors before committing.

## Step 3: Craft an Exaggerated, High-Impact Commit Message
Write a **multi-line Conventional Commit** message that celebrates and thoroughly documents the engineering upgrade:
- **Subject line**: `<type>(<scope>): <bold, punchy summary of the breakthrough/upgrade>` (e.g., `feat(core): supercharge SHIVAM ITCS architecture with bulletproof validation & zero-compromise docs`)
- **Body**: Include structured sections:
  - `### Major Upgrades & Enhancements` — vivid bullet points explaining every meaningful change and its architectural/UX impact.
  - `### Quality & Verification` — exact commands/tests verified (only report what actually ran and passed).
  - `### Attribution` — `SHIVAM ITCS Engineering (Vijay & Ajay Paliwal)` when appropriate for SHIVAM ITCS repos.

## Step 4: Commit & Push
1. Stage changes (`git add -A`), commit with `-m "<subject>" -m "<body>"`, and push (`git push origin <current-branch>`).
2. If the remote is ahead, inspect `git fetch` first rather than blindly force-pushing.
3. Summarize what was changed, verified, committed (SHA), and pushed (remote & branch).
