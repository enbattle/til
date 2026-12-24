---
title: Instructions for Coding Agents
summary: Every rule a coding agent reads costs space and attention, so keep standing facts in one short file and move procedures and hard rules elsewhere.
date: 2026-09-30
---

## The essentials

Your team uses an AI coding agent on a web shop's code. Each time it makes a mistake, someone adds a line to the file it reads at the start of every session. Six months later the file has 40 rules, and the agent misses the ones that matter.

Everything the agent reads takes room in its [context window](/ai-and-ml/context-window), the limited text it can consider at once, and every rule competes for its attention. So decide where each piece of guidance belongs:

- **True for every task:** the always-loaded file.
- **Steps for one kind of task:** a separate file the agent loads only when that task comes up, called a **skill**.
- **Must happen every time:** a script. One that runs automatically when the agent acts, such as before each edit, is a **hook**.

**Rule of thumb.** Put facts in the always-loaded file, procedures in skills, and hard rules in scripts or settings. Before adding a rule, check whether a script or a setting can enforce it instead.

## A simple example

The team has three pieces of guidance:

| Guidance                                 | Where it goes      | Why                                                 |
| ---------------------------------------- | ------------------ | --------------------------------------------------- |
| "We use pnpm, not npm"                   | Always-loaded file | It applies to every task                            |
| Eight steps for shipping a release       | Skill              | Most tasks never need it                            |
| "Never edit a merged database migration" | Hook               | One lapse does damage, and a sentence can be missed |

The hook checks each edit and refuses if the file is a merged migration. Nobody has to remember the rule.

## A harder example

Now back to the 40-rule file. Models read text in [tokens](/ai-and-ml/tokenization), each about three-quarters of a word. The agent can also hand parts of a job to helper agents, and each helper loads the file again:

```text
40 rules × 60 words        = 2,400 words, about 3,200 tokens
with 3 helper agents       = 4 copies, about 12,800 tokens
```

That's loaded before any work starts. Most of the rules belong to a few kinds of task, such as payments or releases. Each group becomes one skill, and the file keeps a single line pointing to it.

One rule seems to belong in the file: "Always run the tests before committing." It's true for every task. But the shop's pull requests already run the tests and block a failing change. The only gap is an agent pushing straight to the main branch, and a repository setting can forbid that. So the rule can go, and nothing is left to remember.

## Watch out for

- **Hooks with gaps.** One that watches the agent's edit tool misses a file changed from the shell. Cover every way the agent can do the thing.
- **Hooks for judgment calls.** A script can't weigh an exception, so it blocks the good cases too. Keep those rules in writing.
- **Rules that have gone false.** Rename a folder, and the agent still follows the old path (see [Keeping Agent Docs Current](/coding-agents/keeping-ai-native-docs-from-going-stale)).
- **Only ever adding.** Schedule a review every few months and delete what no longer earns its place. Keep the checks that have caught real mistakes.
