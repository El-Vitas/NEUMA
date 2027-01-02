---
name: independent-review
description: Review a finished change before its pull request, from a session or agent that did not write it. Checks the acceptance criteria, permissions, duplicates and failures, and writes the Review section of the pull request. Use when a task is ready for review, before opening a pull request, or when asked to review a branch.
---

# Independent review

Run this in a new session, or in an agent that did not write the change. Ask which model to use before starting one.

Do not believe the summary of whoever wrote it. The evidence is the files and what runs.

## 1. Collect

- The task or story, with its acceptance criteria.
- The real list of changed files, from `git diff --name-only <base>...HEAD`.
- The level of the change, from "Review Levels" in `AGENTS.md`. If the files touch something of a higher level than announced, use the higher one.

## 2. Read every changed file in full

For each file, look for:

| Look for | Question |
| --- | --- |
| Criteria | Is each one met, and is there a test that fails without the change? |
| Permissions | Can someone see or change what is not theirs? Is every entry point checked, portal and MCP? |
| Data | Can two users, a retry or a cut lose or repeat something? Is there a way back for migrations? |
| Duplicates | Does it repeat a helper, type or constant that already exists? |
| Failures | What happens with empty, too long, missing or wrong input? |
| Scope | Did anything change that the task did not ask for? |

On level A, also run a security review of the diff.

## 3. Run it

Run the check and the tests. If a person or an agent can see the change, go through the flow in the running app (`verify`), including the error and the permission cases.

## 4. Report

List each finding with its file and line, the input that fails and what happens. Findings go back to whoever wrote the code; review again after the fix. If the checks fail three times, stop and hand it to a person.

With no findings left, write the Review section of the pull request as `git-flow` defines it.
