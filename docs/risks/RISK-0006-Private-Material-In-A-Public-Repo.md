---
type: "[[risk]]"
id: RISK-0006
title: "Publishing the repository may expose private material from the owner's machine"
status: open
owner: user:edwin
created: 2026-12-10
updated: 2027-01-01
source: ["Chat, 2026-12-10, on what publishing needs", "Chat, 2026-12-10, on the five-step publishing plan"]
likelihood: medium
impact: medium
mitigation: ["[[TASK-0035-Clean-History-For-Publishing]]"]
related: ["[[FEAT-0005-First-Public-Release]]", "[[TASK-0036-Publish-On-GitHub]]", "[[RISK-0007-Rewriting-The-Git-History]]"]
---

# Publishing the repository may expose private material from the owner's machine

## Description
Once the repository is public, anyone can read every file in every commit, and copies made before a fix cannot be recalled. The first commit holds `.cockpit/`, which the owner's cockpit app writes: session prompts and local paths. Notes in `docs/` cite pictures under `/private/tmp/…/scratchpad/` and hold words from private chats. A token or key committed by mistake would be the worst case. A search on 2026-12-10 found none.

## Mitigation
- Remove `.cockpit/` from every commit and ignore it before the first push ([[TASK-0035-Clean-History-For-Publishing]]).
- Search the tree and the history for paths, transcripts, tokens and keys, and record each finding ([[TASK-0035-Clean-History-For-Publishing]]).
- Ask the owner whether `docs/` is published as it is ([[FEAT-0005-First-Public-Release]], open question 1).
- Push only after the owner's explicit go ([[TASK-0036-Publish-On-GitHub]]).

## Triggers
- `git log --all -- .cockpit` prints anything before the push.
- GitHub's secret scanning emails the owner about the repository.
- A file the cockpit or Claude Code writes shows up in `git status` as a new file to commit.

## Decision record

> [!note] Answered in the bar, asked by agent:claude — 2027-01-01 (user:edwin)
> Whether the notes without quotes go on `main` and to GitHub.
> Decided: yes, both. Older commits keep the old texts, because the history is not rewritten.
