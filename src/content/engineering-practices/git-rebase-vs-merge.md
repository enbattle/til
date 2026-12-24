---
title: Git Rebase vs. Merge
summary: Merge records that two lines of work joined, and rebase rewrites yours into a straight line, which is safe only while nobody else has built on it.
date: 2026-09-14
---

## The essentials

You make three commits on a branch called `feature`. Meanwhile, a teammate adds a commit to `main`. The two lines of work have split, and git has two ways to bring them together:

- **Merge** adds a new commit that joins both lines. Nothing existing changes, and the history shows what really happened, forks included.
- **Rebase** copies your commits, one at a time, on top of the latest `main`. The history becomes a straight line, as if you had started today. But the copies are new commits, and the originals are left behind.

That last part causes trouble if anyone else has the originals.

**Rule of thumb.** Rebase commits that only you have. Merge anything that others may have built on.

## A simple example

`D` is your teammate's commit:

```text
before        A - B - D            main
                   \
                    C1 - C2 - C3   feature

merge         A - B - D - - - - M
                   \           /
                    C1 - C2 - C3

rebase        A - B - D - C1' - C2' - C3'
```

Your branch is private, so either is safe. Many teams rebase here (`git rebase main`) to keep the log easy to read.

If the commits are "Add login form", "Fix typo" and "Fix the fix", you can also tidy them first. `git rebase -i main` lets you fold the last two into the first. Or let the pull request put the whole branch on `main` as a single commit, which is called a **squash merge**.

## A harder example

Now you've pushed `feature`, and a teammate has added a commit on top of your `C3`. You rebase and try to push. Git refuses, because the shared copy has commits that yours no longer has.

If you force the push, the shared branch gets `C1'`, `C2'` and `C3'`, and your teammate's commit disappears from it. Their own copy still has the old `C1`, `C2` and `C3`. When they pull and merge, both sets end up in the history, and they may have to resolve conflicts between two versions of the same work.

So here, merge `main` into `feature` instead. You get an extra merge commit, and nobody's work is disturbed.

## Watch out for

- **Forcing a push over someone's work.** After rebasing your own pushed branch, you have to force the push. Plain `--force` replaces whatever is there. `--force-with-lease` refuses if the shared branch has commits you haven't fetched.
- **Solving the same conflict repeatedly.** Rebase replays each commit, so three commits that touch the same lines can stop you three times. A merge stops once. To avoid it, fold your commits into one where they are (`git rebase -i HEAD~3`), and only then rebase onto `main`.
- **Swapped names in a conflict.** During a rebase, "ours" is `main` and "theirs" is your own commit, the reverse of merging `main` into your branch.
- **Panic after a bad rebase.** `git rebase --abort` cancels one in progress. If it has finished, `git reflog` still lists the old commits, so you can go back.
