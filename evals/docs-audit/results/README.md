# Docs audit results

One row per run, newest last. Add a row for your run and replace the
"Latest run" section below with its full log (trigger, files audited, findings, fixed, left open); git history keeps
older logs, including the dated files this folder held until 2026-09-29.

| Date       | Trigger                                                     | Note                                                                                            |
| ---------- | ----------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| 2026-09-24 | Process-hardening batch before merge                        | 14 inaccurate claims, 11 hand-copied facts; text fixes applied.                                 |
| 2026-09-24 | Pre-merge audit of PR #11                                   | 24 inaccurate claims, 15 copied facts; text fixes applied.                                      |
| 2026-09-29 | After PRs #19 to #22                                        | 9 inaccurate claims, 7 copied facts; text fixes applied.                                        |
| 2026-10-01 | After PRs #27 to #38                                        | Text fixes applied; full log in git history.                                                    |
| 2026-10-02 | After PRs #39 to #48 (DSA tab complete)                     | Text fixes applied; full log in git history.                                                    |
| 2026-10-04 | After PRs #52 to #65                                        | Text fixes applied; full log in git history.                                                    |
| 2026-10-06 | After PRs #67 to #82 (five-minute migration)                | Text fixes applied; full log in git history.                                                    |
| 2026-10-07 | After PRs #83 to #97 (catalog rewrite)                      | Text fixes applied; full log in git history.                                                    |
| 2026-10-07 | After PRs #99 to #107 (Computing Fundamentals)              | Text fixes applied; full log in git history.                                                    |
| 2026-10-13 | After PRs #108 to #130 (cleanup, DSA rewrite)               | Text fixes applied; full log in git history.                                                    |
| 2026-10-13 | After PRs #132 to #134 (DSA removal, cleanup)               | Text fixes applied; the full log is in git history.                                             |
| 2026-10-15 | After PRs #135 to #148, with the template-switch retirement | 10 inaccurate claims (6 fixed), 5 code-owned and 6 hand-copied facts; Stage 2b ran on 288 rows. |
| 2026-12-24 | On the `arithmetic-check` branch, after PRs #149 to #169    | 10 inaccurate or incomplete claims (9 fixed, 1 for the user); Stage 2b ran on 366 rows.         |

Last friction aggregation (docs-audit Stage 2b): 2026-12-24, 366 data rows; of its proposals (latest run, below), 1 is applied and 4 is half applied (the sentence is cut, the loaders and registry aren't named); 2 and 3 are left for later. Before that 2026-10-15, 288 data rows; proposals 1 to 5 in the 2026-10-15 run's log. Applied on the user's go-ahead: 1(a) Fix rounds `2` for a second fix, 2 as a doc change (two to five architecture paragraphs, matching the pages), 3 the pre-review worktree and structure-test check, 4 the Escaped defect cells. Declined: 1(b), gating drafts on the 600–900 aim, since that is an aim and published pages run to 999 under the cap. Deferred: 5, structure checks on the eval fixtures in `verify`, a new check that needs its own `/feature`. Before that 2026-10-13, 236 data rows; proposals 1 to 5 in the #108-#130 run's log (git history). Proposal 1 applied in #134: /feature Stage 2's mutation proof now covers removed, merged or narrowed tests and narrowed guards; Stage 1's guard clause was shortened, not deleted, because it holds the user-approved "Dropped at spec" record (used by docs/specs/remove-dsa-tab.md) and the NON_NEGOTIABLES-vector rule. Declined: 2 to 5 (moot: DSA removed, docs/specs/remove-dsa-tab.md). Before that 2026-10-07, 203 data rows; the user approved proposals 1 to 4, applied in chore/friction-fixes-203 after a process-edit read narrowed them. Declined: 5 (drop the timing assertion), since #106's looser bound already stopped the flake and the test still catches a runaway parse. Before that 2026-10-07, 183 rows, all five approved and applied (#99, and as new guards in #100). Before that 2026-10-06, 119 rows, whose four proposals were applied in #86. Earlier: 2026-10-04, 73 rows, all applied. Declined: none.

## Latest run: 2026-12-24, with the arithmetic check

**Trigger.** The user asked for it after the catalog rewrite and PR #169. It ran on the branch that adds `check:sums`, against that branch's working tree.

**Files audited.** 36: CLAUDE.md, README.md, every doc under docs/ except specs/ and pipeline-log.md, plus docs/specs/README.md, every file under evals/ and .claude/skills/, the hooks' reminder text, and the comments in .github/.

**Fixed.**

- **`check:sums` missing where authors work:** add-topic's Stage 1, add-case-study's Stage 1 and checklist item 2, and content-review.md's Batch mode now run it.
- **The Writing Standard** says that a step's result is the number after its sign, since the check rejects a restated step.
- **/feature's "Before every snapshot"** says that an expected type error also fails `build`, which now runs before the tests.
- **SDLC.md** no longer says that NON_NEGOTIABLES.md lists the stages.
- **case-studies.md** gives the content column as at least 720 px.
- **The eval drafts:** two lines rewritten, and a note that `check:sums` doesn't read them.
- **This file:** two pointers to logs that are now in git history.

**For the user to decide.**

1. CS-01 plants a wrong sum, which `check:sums` now catches on a published page. Rotate it to a fault the script can't see, such as a wrong input, or keep it as a deliberate exception. `evals/README.md`'s last table row says to rotate, but names only feature-review.
2. How to write a sum is in the Writing Standard, content.md and case-studies.md. The last two could be a pointer.
3. The "Last friction aggregation" paragraph holds six runs' history, which git keeps.
4. The retired DS-\* section in content-review's scenarios could be one line.

**Stage 2b's proposals.**

1. **Trigger skill-routing-eval less often:** only for CLAUDE.md, a skill's description or scope text, or an added or removed skill. It has 224 passes and no failure since 2026-09-28.
2. **Print a page's earlier pipeline-log rows in `links:inbound`,** since rewrites brought back seven faults that an earlier rewrite had fixed. It pays off only at the next round of rewrites.
3. **Drop the drafter's rule-of-thumb self-check.** Twelve later rows show it missing what the reviewer then caught.
4. **Name the app's loaders and registry in /feature Stage 1's guard bullet,** and cut "List the ones known at the start."
