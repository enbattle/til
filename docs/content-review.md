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

First, test the page's rule of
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
  (a finding about app code or a check is triaged as `/feature` Stage 4 says), and give it one
  of `/feature` Stage 4's outcomes. Record each Reject and Known limitation
  with a one-line reason in the handoff, and give the re-review that list. A
  Reject must quote the text, code or source that disproves the finding. Fix
  the rest yourself (the skill names any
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
header defines each column, then run
`npm run check:pipeline-log`.
The row goes in the content's commit, with the files the skill lists. Ask
before committing or pushing: these skills leave the working tree ready, they
don't ship it.

## Batch mode

`add-topic` and `add-case-study` can add or rewrite several items in one run:
up to four topics or two case studies, on one branch. Everything drafted stays
in your context and is re-read on every turn, so more than that goes in another
batch, in a fresh session, after the user has merged this one (no stacked pull
requests). If the user asks for one pull request over several batches, commit each
reviewed batch to the same branch and push once at the end. A merge is one item, logged under the surviving page; a page that only
receives moved prose isn't an item.

1. Draft every item yourself, one after another. After each, run
   `npx vitest run src`, `npm run check:sums` and Stage 3's rule-of-thumb check, and fix what they
   find, except a failure the skill says to leave until the last draft. Run the
   skill's Stage 2 once, after the last.
2. One fresh Stage 3 reviewer (`model: "opus"`, since catching a wrong claim needs
   the stronger model) gets every item's files in one brief. Its instruction adds:
   "Group findings by item, and also check the items against each other for
   duplication and contradictory claims. Report only High and Medium correctness findings; a
   Teaching progression violation or a failed first-section test is Medium."
3. Its findings go through Stage 3's triage. Apply the fixes once, with no full
   re-review (Fix rounds `1`), re-run `npx vitest run src` and `npm run check:sums`, then send the same
   reviewer (`SendMessage`) each changed paragraph, before and after, and each
   finding you rejected or called theoretical, with your evidence. One it still
   stands by goes to the user. Prose edited after this is sent back too. It confirms each
   fix holds or names what the fix broke, raising nothing new, and needs no new
   agent. A broken fix gets one more fix and confirmation (Fix rounds `2`); one
   still broken, or a High from the review, goes to the user.
4. Run Stage 4 once for the batch, with one pipeline-log row per item. The
   shared reviewer counts in each row's Agents.
5. After the user's go-ahead, open one pull request for the batch.
