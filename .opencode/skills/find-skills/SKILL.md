---
name: find-skills
description: Use ONLY when the user asks to discover, evaluate, recommend, or install external skills from skills.sh or via `npx skills`.
---

# Find Skills

Use this skill when the task is to discover, vet, and install external ecosystem skills for OpenCode.

## Workflow

1. Search candidate skills with `npx skills find [query]`.
2. If the repository is known but the exact skill slug is unclear, inspect its published skills before installing.
3. Install approved skills with `npx skills add <owner/repo@skill> -g -y`.
4. Prefer global installs unless the user explicitly asks for project-only scope.

## Quality Gate

Only recommend or install a skill when it clears the strongest available quality signals:

- Prefer skills with `1000+` installs.
- Prefer repositories with `100+` GitHub stars.
- Prioritize official, well-known, or otherwise reputable sources.
- If a candidate is borderline, explain the tradeoff before installing.

## Do Not Install Weak Matches

If no trustworthy skill exists for the requested need:

- Do not install a weak substitute.
- Report the gap clearly.
- Suggest the closest credible alternatives.
- Leave the item pending for manual review.

## Evaluation Notes

When resolving conceptual names into real slugs:

- Confirm the actual repository and skill slug.
- Prefer the closest match that still meets the quality gate.
- Record why the selected skill was chosen over nearby alternatives.
