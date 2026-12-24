# Verifying a change

What each check proves and how to run it. [CLAUDE.md](../CLAUDE.md) has the
one command that matters; read this when a check fails, when you add or change
a check, or when a size budget moves.

`npm run verify` is exactly what CI runs (`ci.yml` calls it), and
is the final gate of every skill that changes the repo (the eval and audit
skills run only the checks they name). The deploy workflow runs it too, so a
commit that fails any check never goes live. The chain itself, in order, is
the `verify` script in `package.json`; each step runs on its own as
`npm run <name>`.

`npm run lint` runs oxlint with `--deny-warnings`, so a warning fails it like an
error: a warning that prints on every run stops being read. Fix it, or silence
one line with an `oxlint-disable-next-line` comment that says why.

`npm run check:claude-md` fails if `CLAUDE.md` passes 150 lines or links to a
file that doesn't exist. `CLAUDE.md` is loaded into every session and
subagent on every turn, so it stays a router and detail lives in the docs it
links; raise the limit only deliberately, like a size budget.

Every script that walks the tree, except `check:test-lock` (which runs its own
`git ls-files` to see ignored files too), lists files with `listFiles` in `scripts/lib.mjs` (`git ls-files -co
--exclude-standard`), so an ignored file is never listed and there's no
per-script skip list; `ROOT` and `escapeRegExp` live there too. Three of them
also read paths they're given rather than listed: `check:eval-premises` reads
each premise's target and runs `git apply --check` against the working tree,
`links:inbound` checks its topic argument against the working tree, and
`check:bundle` reads the git-ignored `dist/assets` build output, so those
reads don't go through the ignore rules.
`check:colors` scans `.ts`, `.tsx`, `.mjs` and `.css`; `.mjs` counts because
`src/lib/markdown.mjs` ships to the browser.
`check:raw-html` proves no shipped source file under `src/` names an HTML sink
(`dangerouslySetInnerHTML` only in `src/components/CodeBlock.tsx`) and no
raw-HTML markdown package is a dependency. It matches names, comments and
strings included, so reword a comment that names one; what it scans, the sink
list and what gets past it are in `scripts/check-raw-html.mjs`'s header.
It decodes escapes first, so `\u0069nnerHTML` fails too.

`npm run check:sums` recalculates every sum with an `=` or `≈` in a topic or case
study, in prose, a table or a plain code block, and fails on one that is wrong,
whose units don't work out to the result's, or that it can't read. It converts
every time, amount of data, sum of money and rate to one base unit first, so
`2 days × 24 hours a day = 48 hours` passes and `= 48 days` doesn't. How it reads a sum, how much rounding it allows and what
it misses are in `scripts/check-sums.mjs`'s header. When it fails, correct the
sum, write in the missing units, or rewrite it so it can be read. Only if it isn't arithmetic, or the check
misreads it, add it to `EXCEPTIONS` there, with the file, the text as a reader
sees it and the reason. An entry that is no longer needed fails too.

`verify` runs the build before the tests because
`scripts/check-bundle.test.mjs` reads `dist/`: with the tests first, an old
build failed them on correct work. If `npm run test:run` alone fails there, run
`npm run build` first.

Each check script named here exports its logic as a function that takes the root it
checks (default: the repository, `ROOT`) and returns its problems as strings
(`check-pipeline-log.mjs` takes the log's text instead), and runs its
command-line part only under `if (isMain(import.meta.url))` (`scripts/lib.mjs`).
Its tests call the function in-process on throwaway fixtures
(`src/test/guard-helpers.mjs`), with one spawned run of the script on the real
repository. A new check follows the same shape, with one test file per script;
no environment variable or argument points one of these at another root.
Older checks keep their spawned tests: `check:claude-md` (pointed at a
planted root through `CHECK_CLAUDE_MD_ROOT`), `check:contrast` and
`check:tokens`.

`check:tokens` proves `docs/DESIGN.md`'s token table matches the `--color-*`
tokens in `src/index.css`, in both directions and by value; `check:contrast`
proves text clears WCAG AA (4.5:1) on the surfaces it sits on, in both themes;
`check:npm-refs` proves every `npm run <name>` a markdown file names is a
script in `package.json`, skipping the records (every file under `docs/specs/`
but its `README.md`, and the table rows of `docs/pipeline-log.md`), which may
name a script since removed; `check:pipeline-log` proves every row of
`docs/pipeline-log.md` has its header's eight columns in their format and
follows the retro rules listed in `scripts/check-pipeline-log.mjs`'s header.

`src/lib/text-encoding.test.ts` (part of `test:run`) fails on any tracked text
file holding double-encoded UTF-8 (a UTF-8 file read as Windows-1252 and
written back, as Windows PowerShell 5.1's `Get-Content`/`Set-Content` do) or
U+FFFD; its header says what it scans. A topic that needs to show mojibake as
an example would need an exemption there. It stays the real gate;
`.claude/hooks/block-powershell-writes.js` only saves the redo, denying a
PowerShell command or inline script that writes a file (what it matches and
its known gaps are in its header; `scripts/block-powershell-writes.test.mjs`
holds its vectors).

`npm run check:eval-premises` proves the eval scenarios still rest on true
facts: every premise comment holds and every feature-review `diff` still
applies ([evals/README.md](../evals/README.md#running-any-eval); details in
`scripts/check-eval-premises.mjs`'s header). The structure tests
(`src/content/topic-structure.test.ts`,
`src/system-design/case-study-structure.test.ts`, both in `test:run`) also run
their rules on every `CR-*` draft and the `CS-*` base draft in
`evals/content-review/scenarios.md` (extracted by `src/test/eval-fixtures.ts`),
so a template or rule change that a fixture no longer meets fails here rather
than in a later eval run.

`npm run links:inbound -- <section>/<slug>` is a tool, not a check: it lists
every link to a topic from topics and case studies (old paths in
`REDIRECTS` included), with the anchor and the sentence around each.
`add-topic`'s rewrite mode runs it before drafting.

`npm run check:test-lock` and `npm run review:diff` are not part of `verify`
or CI: `/feature` uses them inside a run (`-- --snapshot`, then
`-- --verify`, then `-- --clear`). `review:diff` prints the reviewer's diff,
including new untracked files. `check:test-lock` proves none of these changed
after Stage 2 (a config part the snapshot lacks counts as `added`): every
test file, vitest snapshot and everything under `src/test/`, the test runners' config and
scripts, the gate itself (including the whole `verify` script string, so a new
`verify` step belongs to the Stage 2 test-writer), every ignore rule, and the
fixture paths given to `--snapshot`. The exact list, and why each is there, is
the header of `scripts/check-test-lock.mjs`.

The lock guards against a stage's slip, not a deliberate evasion: it doesn't
read global ignore files or `core.excludesFile`, and it doesn't look inside
nested git repositories. Agent worktrees under `.claude/worktrees/` are
ignored by `.gitignore` (vitest excludes them too). Claude Code's runtime can append entries to
`.git/info/exclude` itself (a permission grant can add one), which trips
`--verify` with nothing weakened; surface that failure to the user like any
other.

`npx knip --no-progress` is an on-demand dead-code check (unused files,
exports and dependencies), not part of `verify` or CI and not a dependency
(npx fetches it); run it after removing or moving code, and expect no output.
`knip.json` holds its verified false positives: `.claude/hooks/*.js` are entry
points (Claude Code runs them from `.claude/settings.json`, which knip doesn't
read), `src/lib/markdown.d.mts` is used by tsc rather than imported, and
`d2` is an external binary, not an npm package. An export read only by
dynamic import carries a `@public` tag instead (`REDIRECTS` in
`src/content/redirects.ts`). Why it isn't a CI gate is in
[DEFERRED_PRACTICES.md](DEFERRED_PRACTICES.md).

`npm run check:diagrams` needs no d2: it proves the committed SVGs and
`public/diagrams/manifest.json` still match their `.d2` sources and the
`--color-*` tokens, that diagrams stay within `MAX_WIDTH` (why, in
[case-studies.md](case-studies.md)) and keep text at 4.5:1, that no `.d2`
names a color or imports a file, that every file sits where the naming rule
puts it, that every SVG passes a safety allowlist, and that every diagram a
case study references exists. The full list is in `scripts/check-diagrams.mjs`'s
header; the allowlist (`svgProblems`) and the manifest format are in
`scripts/diagram-manifest.mjs`, and the token reader all three token checks
share, with the shapes it rejects, is `readThemeTokens` in
`scripts/css-tokens.mjs`. References are found with the site's own markdown
stack (`diagramReferences` in `src/lib/markdown.mjs`), so an example inside
code doesn't count. `npm run diagrams` is the one command that needs d2 on PATH; it checks the
version (`D2_VERSION` in `scripts/render-diagrams.mjs`) and prints install
commands when d2 is missing or the wrong version. Run it after adding or editing a `.d2` file and commit what it writes. It is
not part of `verify`, and CI never runs it.

`npm run dev` for manual checking: click through the home page, a section,
and a topic; open the System Design tab and a case study, follow an "On this
page" link and open a diagram full size, and check that a topic the case study links
(e.g. `/systems-and-infrastructure/caching`) shows its "Used in these case
studies:" back-link; toggle the theme and check the diagrams switch with it; open search
(`Ctrl`/`Cmd`+K) and confirm a topic and a case study are each findable by
title and by a body phrase.

`npm run size` checks the built JS chunks against the budgets in
`package.json`'s `size-limit` field — a change that pulls in a heavy new
dependency should fail this rather than silently regressing page-load
size. If a change legitimately needs more room, raise the specific
chunk's limit deliberately rather than letting it drift unnoticed. The limits
live in `package.json`, and the commit history records each raise with its
measured numbers.

The main chunk carries no content bodies: each topic and case-study body is
its own chunk, loaded on demand, and `npm run size` prints the main chunk's
current size against its limit. Adding content barely touches it: what reaches
it is small build-time data, not text: a case study's topic links (the
`?links` query) and one word count per topic and case study (`?words`, for
the "N min read" label).
What still grows it is app code.
`npm run check:bundle` guards the split itself: after a build it fails if a
topic's or case study's body text is in the main chunk, or in no
chunk at all. The markdown chunk's entry points at `MarkdownRenderer-*.js`
because `TopicPage` and `CaseStudyPage` share it; the pages' shared header and
prev/next nav are in it too.
Rollup would name that shared chunk after whichever of its modules runs last,
so `vite.config.ts` (`chunkFileNames`) names it after `MarkdownRenderer`.
