---
title: Keeping Agent Docs Current
summary: A coding agent follows outdated instructions without question, so keep each fact in one place and let checks notice the changes that people forget.
date: 2026-09-14
---

## The essentials

Your coding agent reads an instructions file at the start of every session. One line says: "Run `make test` before every commit." Last month the team switched tools, and the command is now `npm test`. Nobody changed the line.

A person would shrug and ask someone. The agent usually won't. It may improvise, or report success for a check that never ran. Its instructions steer the work, so a wrong line produces wrong work.

"Remember to update the docs" doesn't fix this. The person who made the change is the least likely to notice the gap, because they already know the new way. So don't depend on memory. Remove the second copy of a fact where you can, and have something else check the rest.

**Rule of thumb.** Keep each fact in one place. Let a test check whatever a program can, have someone other than the author read what it can't, and read through everything now and then.

## A simple example

There are two ways to deal with the `make test` line for good.

**Remove the copy.** Write "Run the project's test script" and let the agent find the command in the project's own settings. When the tool changes, the line is still true.

**Test the copy.** If the command has to be written out, add a check to the build that every command named in the file really exists:

```text
Instructions file, line 12: "make test" is not a command in this project.
```

The build now fails on the day the tool changes, and nobody had to remember.

## A harder example

Then a line goes stale that no program can check: "Ask the database team before changing a table." The team was split up, and each group now owns its own tables. The line still looks fine.

This needs a reader. When a change is reviewed, ask one more question: "Which instructions does this make wrong?" Someone who didn't write the change, or a separate agent that hasn't seen the work, will often notice more than the author.

But splitting up a team never goes through a code review at all. For changes like that, schedule a full read of the instructions, say once a quarter, comparing each claim with how things are now.

## Watch out for

- **Too many instructions.** Every line can go stale, so fewer lines mean less to check (see [Instructions for Coding Agents](/coding-agents/context-is-a-budget)).
- **Checking only the main file.** Task-specific instructions and scripts that run automatically go stale in the same way. Include them.
- **"Keep these in sync" comments.** They rely on the memory that has already failed. Use a test, or keep one copy.
- **Doing everything at once.** Each check takes effort to maintain. Start by removing copies, then add tests, and stop when stale lines no longer cause trouble.
