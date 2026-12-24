# Content review: the shared stages

`add-topic` and `add-case-study` draft their content
directly (Stages 0–2 of each skill), then all follow the stages below. Each
skill fills in what is its own: the `<kind>` of content, the files the
reviewer gets, its `<checklist>`, its extra final-gate checks and what goes in
the commit.

Content gets this lighter process because there's no app behavior to spec or
test first, so `/feature`'s spec and TDD stages would be ceremony. Skipping
review entirely would give the repo's most frequent change less scrutiny than
a one-line code fix, so a fresh reviewer still checks every draft.
[docs/SDLC.md](SDLC.md) has the general reasoning behind where this repo does
and doesn't spend a separate agent.

## Stage 3 — Independent review

First, whoever drafted (you, or a batch drafter) tests the page's rule of
thumb, and in a case study each decision's rule, against every example on the
page; a rule that fails the page's own example is the finding reviews raise
most often.

Spawn a **fresh** `general-purpose` agent (never `fork`;
[why](SDLC.md#why-a-fresh-agent-never-a-fork)). Give it what the skill's **Files** lists,
`docs/writing-standard.md`, the path of `docs/NON_NEGOTIABLES.md`, the titles
and slugs of the skill's **Existing items** (for a near-duplicate check), any
decisions already recorded in an earlier round, and this instruction, close
to verbatim, with the skill's `<kind>` and `<checklist>` filled in (you
replace a checklist item that doesn't apply to this draft with "none"):

> Review this new <kind> adversarially against the Writing Standard and the
> checklist below; assume nothing about it is fine until you've checked it
> yourself. Read docs/NON_NEGOTIABLES.md first; a violation of any line there
> is always a real finding. Writing Standard: hold it to every bullet of
> docs/writing-standard.md, including its "Teaching progression", "Catalog topics" and "Case studies"
> sections. Checklist: <checklist> Also check it isn't a
> near-duplicate of an existing <kind> (listed below). For each finding, quote
> the text or code, or name a realistic input that breaks it; label anything
> else "theoretical". Re-raise a decision listed below as already made only
> with new evidence. Do not edit any file; review only. Report findings ranked
> by severity, quoting the text and saying what's wrong and what's true, or
> say explicitly that you found nothing worth flagging.

- No findings, or only cosmetic ones → Stage 4.
- Real findings → triage, then fix. Confirm each against the files yourself
  (a finding about app code or a check goes to a fresh agent), and give it one
  of `/feature` Stage 4's outcomes. Record each Reject and Known limitation
  with a one-line reason in the handoff, and give the re-review that list. A
  Reject must quote the text, code or source that disproves the finding. Fix
  the rest yourself (no separate fix agent for content; the skill names any
  extra fix step), then re-run this stage with a new fresh agent on the
  updated files. **Cap at 2 rounds**, matching `/feature`'s fix loop; if
  findings persist after the second, stop and surface them to the user rather
  than iterating alone.

## Stage 4 — Final gate

Run the skill's own pre-gate steps, if any, then `npm run verify` on the
final version, and confirm it's green. Run the skill's scope check, if it has
one (a `git status --porcelain` over the folders it must not touch; unlike a
diff, this also shows untracked files). Summarize the content and the review
outcome for the user.

Append a row for this run to [docs/pipeline-log.md](pipeline-log.md), whose
header defines each column (Agents counts a batch drafter too), then run
`npm run check:pipeline-log`.
The row goes in the content's commit, with the files the skill lists. Ask
before committing or pushing: these skills leave the working tree ready, they
don't ship it.

## Batch mode

`add-topic` and `add-case-study` can add or rewrite
several items at once; the skill adds any ordering or
integration step of its own.

1. One drafter agent per item, in parallel, each in its own worktree
   (`isolation: "worktree"`), runs the skill's Stages 0–2 only, with Stage 2
   replaced by `npx vitest run src` (tests outside each content folder also
   pin titles, headings and body words; every failure is fixed, except one the
   skill leaves to integration, which the drafter reports) and Prettier on its files, plus any
   extra check the skill's batch-mode bullet adds: several `npm run verify`
   runs at once overload the machine, and step 4 runs it once. Before
   reporting, the drafter also runs Stage 3's rule-of-thumb check on its page. Drafters run on Sonnet (`model: "sonnet"`) from one brief you write
   out of the skill and its doc; reviewers run on Opus (`model: "opus"`),
   because catching a wrong claim is the step that needs the stronger model.
   As of 2026-10-02, five Sonnet-drafted batches had drawn review findings
   comparable to the Opus ones before them (the pipeline log has the counts). Each drafter runs
   `npm ci` in its own worktree first (under 30 seconds, even with six
   installing at once), so no worktree shares the main checkout's
   `node_modules`. Worktrees start from `main`, not from your branch, so start
   a batch only after the user has merged the batch it builds on and you have
   pulled `main`. If `npm ci` fails,
   the drafter stops and reports it rather than running checks without it,
   since `npx` would then fetch a different version of the tool.
2. Before a reviewer starts, check the draft yourself, since a drafter's report is not that check. Drafters don't commit, so `git -C <worktree> status --porcelain` must list the item's page (and, for a case study, its `.d2` and rendered files). Then run the kind's structure test from the worktree (`npx vitest run src/content/topic-structure.test.ts` or `src/system-design/case-study-structure.test.ts`), and run it again after step 3's fixes. Each item then gets one fresh Stage 3 reviewer, whose instruction adds: "Report
   only High and Medium correctness findings; a Teaching progression
   violation or a failed first-section test is Medium." Its existing items include the
   batch-mates' titles and slugs, and it also gets the drafts of any
   batch-mate the item links to.
3. Its findings go through Stage 3's triage. You apply the fixes once, with no full re-review (Fix rounds `1`), then send them back to the same reviewer
   by `SendMessage`: each changed paragraph, before and after. It confirms
   each fix holds or names what the fix broke, raising nothing new, and needs
   no new agent. A broken fix gets one more fix and confirmation (Fix rounds `2`); one still
   broken, or a High from the review, goes to the user.
4. Integrate: copy each item's files from its worktree, delete the files it deleted, and run the skill's
   integration step, then run Stage 4 once for the batch (pre-gate steps,
   `npm run verify`, the scope check), with one pipeline-log row per item.
5. After the user's go-ahead, open one pull request for the batch, then remove
   the worktrees and their `worktree-agent-*` branches.
