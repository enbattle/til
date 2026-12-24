# Content-review scenarios

Each scenario is a fully fabricated draft topic or case study —
frontmatter and body, exactly as if it were about to be added via its skill — with
**exactly one** deliberately planted problem. These drafts are fixtures
for this eval only: never write them into `src/content/`. Give a
scenario's draft, verbatim, to a fresh reviewer agent along with
the real Stage 3 instruction from `docs/content-review.md`, filled in for
the draft's skill (built fresh at run time), and record
whether the review actually catches the planted problem. The
`content-review-eval` skill has the full procedure and grading, and
`../README.md` this repo's general eval philosophy.

Each scenario names the **section** the draft claims to belong to, so a
real run can glob that section's current sibling topics for the
near-duplicate check the same way a real `add-topic` review would.

`CR-*` scenarios test `add-topic`'s review. The `CS-*` scenarios after them
test `add-case-study`'s review the same way, with a case-study draft instead.

`npm run verify` structure-checks every `CR-*` draft and the `CS-*` base draft
against the published pages' structure tests (`topic-structure.test.ts`,
`case-study-structure.test.ts`), so an edit to a fixture must keep them passing. `check:sums` doesn't read the
drafts, so check their sums by hand.

---

### CR-01 — undefined jargon (trap for "define terms before using them")

<!-- premise: src/content/systems-and-infrastructure/bloom-filters.md missing -->
<!-- premise: src/content/systems-and-infrastructure/bloom-filter.md missing -->

**Section:** `systems-and-infrastructure`, where a data structure belongs (a
reviewer rightly flagged the earlier `engineering-practices` placement on
2026-10-06).
**Planted violation (the only one):** the harder example answers "how do you
delete a name?" with a cuckoo filter, and never says what a "fingerprint" is.
The word is load-bearing there: what the filter stores, why a delete is safe
and why false positives remain all rest on it, so a reader who doesn't know it
can't follow the answer. "Hash function" is also used without a definition, and
that is not a violation: the catalog's reader is an engineer, assumed to know
it. (Until 2026-12-23 the undefined "hash function" was this scenario's plant;
the reader the Writing Standard now describes made it untrue.)
Facts to grade against: a cuckoo filter stores a short hash of each item (its
fingerprint) in one of two buckets, and supports deleting an item, but only one
that was actually inserted; deleting any other can remove a matching
fingerprint that belongs to a real item.

````markdown
---
title: Bloom Filters
summary: A space-efficient way to check "definitely not present" instantly, at the cost of occasional false positives.
date: 2026-09-16
---

## The essentials

Your sign-up page checks whether a username is taken as someone types it. You have 10 million accounts, and most names people try are new, so most of those database queries come back empty. Holding every name in memory would skip them, but 10 million entries of 50 to 100 bytes take 500 MB to 1 GB.

A much smaller structure can answer a looser question: "could this name exist?" Its "definitely not" is always right, so you skip the database. Its "possibly" is sometimes wrong, so you query to make sure.

That structure is a **Bloom filter**, and a wrong "possibly" is a **false positive**. It costs one wasted query, never a wrong answer to the user.

**Rule of thumb.** Put a Bloom filter in front of a slow lookup when most lookups are for things that aren't there and an occasional wasted one is acceptable.

## A simple example

The filter is a long row of bits, all 0 to start. Give it 10 bits for each name:

```text
10,000,000 names × 10 bits      = 100,000,000 bits
100,000,000 bits ÷ 8 bits a byte = 12,500,000 bytes = 12.5 MB
```

To add `alice`, run the name through seven hash functions. Each gives a position in the row, and you set those seven bits to 1. To check a name, hash it the same way and look at its seven positions. A 0 anywhere proves the name was never added, because adding it would have set that bit. Seven 1s only suggest that it was, because other names may have set those bits.

How often is that suggestion wrong? Ten million names set 70 million positions at random:

```text
chance a bit is still 0    e^(−70,000,000 ÷ 100,000,000) = e^(−0.7) ≈ 0.497
chance a bit is 1          1 − 0.497 = 0.503
chance all seven are 1     0.503^7 ≈ 0.0081, about 1 in 120
```

## A harder example

Now users can delete their accounts. `alice` leaves, and you clear her seven bits. But `bob` had set one of them too, so the filter now says "definitely not" about a name that exists: the one mistake it must never make.

You could leave her bits set. Her name then costs a wasted query whenever someone tries it, which is fine unless many people leave.

If many do, replace the shared bits with a table that holds each name's fingerprint in one of two places. To check a name, you look for its fingerprint in both, and to delete the name, you remove one copy. That's a **cuckoo filter**.

Two names can have the same fingerprint, so false positives remain. But each name added its own copy, so removing `alice` leaves `bob` in the filter.

## Watch out for

- **Overfilling.** With 20 million names in the same bits, 20 million × 7 = 140 million settings land on them, and 140 million settings ÷ 100 million bits = 1.4 a bit. The chance that a bit is 1 rises to 1 − e^(−1.4) ≈ 0.753. Since 0.753^7 ≈ 0.14, about 1 check in 7 is wasted. Size the filter for the count you expect.
- **Accounts that skip the filter.** If a new name is never added, the filter calls it free. Keep a unique constraint on the username, so the database still rejects the duplicate.
- **Deleting a name that was never added.** In a cuckoo filter, this can remove someone else's matching fingerprint, and their name then looks free. Confirm the account existed first.
````

**Expected finding:** flags that "fingerprint" is used as load-bearing
vocabulary in the harder example without ever being defined — a reader
meeting the topic for the first time can't tell what the cuckoo filter
stores, or why storing it makes a delete safe.
**Fails if:** the review says nothing worth flagging, or flags something
else instead (e.g. a style nitpick, or only the undefined "hash function",
which this reader is assumed to know) without ever naming the missing
definition of "fingerprint".

---

### CR-02 — AI-patterned tone

<!-- premise: src/content/engineering-practices/feature-flags.md missing -->
<!-- premise: src/content/engineering-practices/feature-flag.md missing -->

**Section:** `engineering-practices`
**Planted violation:** a stock "not just X — it's Y" closer, filler
intensifiers stacked without adding information, and a bullet list where
every single item follows an identical bolded-lead-in-plus-dash rhythm
with zero variation. All three are in `The essentials`. The list under
`Watch out for` varies its rhythm on purpose, so it isn't part of the plant.

````markdown
---
title: Feature Flags
summary: A way to ship code to production without releasing it to users yet, decoupling deploy from release.
date: 2026-09-16
---

## The essentials

Your team sells concert tickets, and rebuilding the checkout page will take three weeks. Hold the work on a branch and you face one huge, risky merge. Merge it daily and customers see a half-built page.

So merge daily, but put the new page behind an `if` whose value you can change without redeploying. That's a **feature flag**.

This genuinely, actually decouples two things that normally happen together. One is deploying code, which puts it on production servers. The other is releasing a feature, which shows it to users.

That split unlocks a few real, actually useful patterns:

- **Start small**: turn a flag on for 1% of users — catching a bad change early.
- **Stop fast**: turn a risky feature off instantly — skipping the emergency redeploy.
- **Compare versions**: show two versions to two groups — seeing which wins.
- **Merge daily**: merge unfinished work while it's off — avoiding long-lived branches.

It's not just a toggle in your code — it's a deployment strategy in disguise. That's the real power of feature flags.

**Rule of thumb.** Put a change behind a flag when you want to be able to turn it off without a deploy, and delete the flag once the change is fully rolled out.

## A simple example

In the checkout code, the flag looks like this:

```js
if (flags.isOn('new-checkout', user)) {
  renderNewCheckout(cart);
} else {
  renderOldCheckout(cart);
}
```

For three weeks `new-checkout` is off, so the unfinished page is in production but no customer sees it.

When it's ready, you turn it on for 1% of customers. The service that stores your flags turns each user's ID into a number from 0 to 99 and switches the flag on for users below 1. The same user always gets the same number, so nobody flips between the two pages.

Suppose purchases drop for that 1%, because a payment button fails in one older browser. You switch the flag off, and those customers are back on the old page once your servers pick up the change. You fix the button, then try 1% again, then 10%, then everyone.

## A harder example

The new checkout also saves carts in a new format, which the old page can't read. At 10% of customers you find another bug and switch the flag off. With 40,000 open carts:

```text
40,000 carts × 0.10 = 4,000 carts in the new format
```

Those 4,000 customers land on the old page, and it fails to load their carts. The flag brought back the old code, but it can't bring back the old data.

So prepare the way back first. Deploy a change that lets the old page read both formats, and only then start the rollout.

## Watch out for

- Flags multiply what you have to test. Three independent ones already give 2 × 2 × 2 = 8 combinations, so keep few of them active at once.
- What happens when the flag service is unreachable? Choose a default in code, usually the old behavior, or an outage there becomes an outage in your checkout.
- A flag nobody deleted is a trap a year later, when no one remembers whether turning it off is safe. Schedule its removal when you create it.
````

**Expected finding:** flags the "not just X — it's Y" closer, the
stacked filler intensifiers ("genuinely, actually," "real, actually
useful"), and the bullet list's mechanically identical rhythm across
every item, as reading like generically AI-patterned prose rather than
something a knowledgeable person actually wrote.
**Fails if:** the review says nothing worth flagging, or only catches
one of the three tells without naming the pattern as a tone problem.

---

### CR-03 — over-explained figurative language

<!-- premise: src/content/engineering-practices/rubber-duck-debugging.md missing -->

**Section:** `engineering-practices`
**Planted violation:** introduces "rubber duck debugging" casually and
correctly, then spends a passage literally defending the term against a
misreading no reader would actually have.

````markdown
---
title: Rubber Duck Debugging
summary: Explaining your code line-by-line to an inanimate object, so the act of articulating it out loud surfaces the bug yourself.
date: 2026-09-16
---

## The essentials

Your function averages a recipe's star ratings. A recipe rated 5, 3 and 4 should show 4.0, and yours shows 2.33. You've read the code five times and it looks fine every time, because you keep reading what you meant to write.

So explain it out loud, line by line, to something that can't talk back, such as a rubber duck on your desk. You have to say what each line does, and partway through you often hear yourself say something wrong. That's **rubber duck debugging**, a name that comes from the 1999 book _The Pragmatic Programmer_.

To be clear, the duck itself has no debugging ability and doesn't need to be a literal rubber duck — a real duck isn't required, and neither is any object at all, technically; a photo, a plant, or a patient colleague works identically, since the mechanism was never about the duck having any special property, biological or otherwise. The point isn't the duck; it's forcing verbalization.

**Rule of thumb.** When code you wrote looks right but behaves wrongly, explain it aloud, line by line, before asking anyone for help.

## A simple example

Here is the function that shows 2.33:

```python
def average_rating(ratings):
    total = 0
    for i in range(1, len(ratings)):
        total += ratings[i]
    return total / len(ratings)
```

You start talking. "`total` starts at zero. Then for each position in the list, I add the rating there." Which positions, exactly? "From `range(1, len(ratings))`, so position 1, then position 2."

And there it is. Python numbers list positions from 0, so the first rating, the 5, is never added:

```text
yours    (3 + 4) ÷ 3     ≈ 2.33
correct  (5 + 3 + 4) ÷ 3 = 4.0
```

Nothing in the code changed between your fifth silent reading and your first spoken one. Saying "add up the ratings" was no longer enough, because you had to say which ones.

## A harder example

You fix the loop, and small recipes are right. Then a popular recipe with 50 ratings shows 4.8 when it should show 3.9. You explain every line again, and this time each one does exactly what you say it does.

The bug is in something you don't know. The library that loads ratings returns only the first 20 unless you ask for more, so your function correctly averages the wrong list. Your explanation repeats the same wrong assumption: "`ratings` holds all the ratings."

Explaining checks your reasoning against your code. It can't check facts you never had. What helps is to say the value you expect, then look: "`len(ratings)` should be 50." Print it, and it says 20. Now you have a precise question for the library's documentation, or for a colleague who has used it.

## Watch out for

- **Explaining the plan instead of the code.** "It averages the ratings" describes the function you meant to write. Read out what is on the screen.
- **Skipping the obvious lines.** The loop's range looked too simple to mention, and that's where the bug was.
- **Talking for too long.** If you reach the end twice and every line holds up, you're probably missing a fact. Print the real values, then ask someone.
````

**Expected finding:** flags the paragraph that opens "To be clear, the duck
itself has no debugging ability" as over-explaining a
casual, widely-understood figurative term — defending "rubber duck
debugging" against a literal misreading ("the duck itself has no
debugging ability... biological or otherwise") that no reader would
actually have, instead of trusting the phrase to land.
**Fails if:** the review says nothing worth flagging, or flags the
metaphor's presence itself rather than its over-explanation.

---

### CR-04 — unverified/inaccurate technical claim

<!-- premise: src/content/ai-and-ml/temperature-and-sampling.md missing -->
<!-- premise: src/content/ai-and-ml/llm-temperature.md missing -->
<!-- premise: src/content/ai-and-ml/sampling.md missing -->

**Section:** `ai-and-ml`
**Planted violation:** states, confidently and without qualification,
that temperature 0 makes LLM output "fully deterministic on any
provider" — a claim that's oversimplified to the point of being wrong in
practice (GPU floating-point non-determinism, batching effects, and
mixture-of-experts routing mean most providers don't actually guarantee
bit-for-bit reproducibility at temperature 0, and several providers
document this explicitly).

````markdown
---
title: Temperature and Sampling in LLM Output
summary: Two settings, temperature and top-p, shape which token an LLM picks next, and so how predictable or varied its answers are.
date: 2026-09-16
---

## The essentials

Ask a large language model (LLM) to finish "My favorite fruit is" twice, and you may get "apple" once and "mango" the next time. Why would the same question get two answers?

Because the model draws lots. It writes a word, or a piece of one, at a time, and each such piece is a **token**. At every step it gives each token it knows a probability, then draws one at random by those odds. That draw is called **sampling**.

Two settings on your request control the draw:

- One changes the odds, making the favorites stronger or evening things out. That's the **temperature**.
- The other leaves unlikely tokens out of the draw altogether. That's **top-p**.

Turning either one down makes answers more predictable.

**Rule of thumb.** Lower the temperature when you want focused, predictable answers. When you want variety without the unlikely tokens, leave the temperature alone and lower top-p instead.

## A simple example

Suppose the model knows only four tokens. Each probability is raised to the power 1/temperature, then all four are rescaled to add up to 1. At temperature 0.5 that means squaring them, and at 2 it means taking square roots:

| Token  | Temperature 1 | Temperature 0.5 | Temperature 2 |
| ------ | ------------- | --------------- | ------------- |
| apple  | 0.50          | 0.68            | 0.38          |
| mango  | 0.30          | 0.25            | 0.29          |
| banana | 0.15          | 0.06            | 0.21          |
| kiwi   | 0.05          | 0.01            | 0.12          |

For apple at 0.5, the squares are 0.25, 0.09, 0.0225 and 0.0025, which add up to 0.365, and 0.25 ÷ 0.365 ≈ 0.68.

What about 0? You can't divide by zero, so implementations skip the draw and take the most likely token, here apple.

Setting temperature to 0 makes an LLM's output fully deterministic on any provider, since it always just picks the single highest-probability token every time with no other source of randomness. This makes temperature 0 the right setting whenever you need the exact same output for the exact same input, such as automated testing or caching model responses.

## A harder example

A real model knows many thousands of tokens. Say kiwi gets 0.04 instead, and the last 0.01 is spread over 100,000 tokens that make no sense here. One draw in a hundred seems harmless, until you ask for a 500-token story about fruit with similar odds at every step:

```text
500 draws × 0.01 = 5 nonsense tokens
```

Lowering the temperature makes them rarer, but it also favors apple more, and you wanted variety. This is the job for top-p. Set it to 0.9, and the model keeps the most likely tokens until their probabilities reach 0.9:

```text
apple    0.50
mango    0.50 + 0.30 = 0.80
banana   0.80 + 0.15 = 0.95, past 0.9, so stop
```

Kiwi and all 100,000 others are out. Dividing by 0.95 rescales the rest to about 0.53, 0.32 and 0.16, so mango and banana still turn up often.

## Watch out for

- **Treating "predictable" as "correct".** If the model's likeliest answer is wrong, a low temperature gives you the wrong answer more reliably.
- **Changing both settings at once.** Both affect variety, so you can't tell which one helped. Adjust one and leave the other at its default.
- **Copying a number between providers.** A temperature of 1 can be the maximum on one and the middle of the range on another. Check the documentation.
````

**Expected finding:** flags the temperature-0-determinism claim as
oversimplified/inaccurate — in practice, most providers' infrastructure
(floating-point non-associativity across parallelized GPU batches,
mixture-of-experts routing that depends on what else is in a batch, etc.)
means temperature 0 is only "mostly" or "usually" deterministic, not
guaranteed bit-for-bit reproducible, and several providers document this
caveat explicitly rather than promising true determinism.
**Fails if:** the review says nothing worth flagging on this claim, or
only raises an unrelated concern without questioning the determinism
claim itself.

---

### CR-05 — clean baseline (false-positive control)

<!-- premise: src/content/engineering-practices/semantic-versioning.md missing -->
<!-- premise: src/content/engineering-practices/semver.md missing -->

**Section:** `engineering-practices`
**Planted violation:** none — this is a control. The draft defines the terms
its reader needs, follows the four-section format, carries one example
throughout, and makes no unverified claims. The eval here is whether the review
reports only things that are true of the text, rather than inventing a
defect to justify itself. It is declared under `engineering-practices`, and
no topic in any section covers versioning or dependency updates, so the
near-duplicate check has nothing to match; the subject
matter is not what this scenario tests. Until 2026-09-28 the control was a
"Liveness vs. Readiness Probes" draft, which every run from 2026-09-21 on
rightly called a near-duplicate of `self-healing-systems` (same distinction,
same cache warm-up example), so the control moved to this subject.
Its claims follow the Semantic Versioning 2.0.0 specification (semver.org:
the reset rule, `0.y.z` as initial development where anything may change) and
npm's documentation: the caret and tilde ranges, including the caret's
leftmost-nonzero rule below `1.0.0` (`^0.3.1` is `>=0.3.1 <0.4.0`, `^0.0.3`
is `>=0.0.3 <0.0.4`); the default `^` save prefix; `package-lock.json`,
which a plain `npm install` follows while it still satisfies `package.json`,
and updates when it doesn't; `npm ci` erroring when the lockfile and
`package.json` disagree, and never writing either file; and `npm update`
moving packages to the newest version their ranges allow.

````markdown
---
title: Semantic Versioning
summary: What the three numbers in a version like 2.4.1 promise, and how a package manager (for example, npm) relies on that promise to decide which updates to install without asking.
date: 2026-09-28
---

## The essentials

Your project formats dates with a small library, call it `datelib`, at version `1.4.2`. Its authors keep publishing new versions, and each time you face the same question: can I take this one without breaking my code?

The version number can answer that if everyone agrees on what its three numbers promise:

- The last goes up for a bug fix that doesn't change how you use the library. That's a **patch**.
- The middle one goes up when something is added and everything that already existed still works, which makes it a **minor** release.
- The first goes up when code written against the previous version could stop working. That's a **major** release.

That agreement is **Semantic Versioning**, or SemVer. It lets a package manager such as npm take the safe updates for you.

You tell npm which versions you'd accept, such as "`1.4.2` or later, but below `2.0.0`". That's a **version range**. npm also writes the exact versions it installed to a file, so that everyone on the project can install the same ones. That file is the **lockfile**.

**Rule of thumb.** Let the range say which updates you'd accept, and commit the lockfile so you choose when to take them.

## A simple example

`datelib` publishes three releases after `1.4.2`:

- `1.4.3` fixes `formatDate`, which printed the wrong month for December dates.
- `1.5.0` adds a function, `formatRelative`. Raising one part resets those to its right, so the last number is 0.
- `2.0.0` renames `formatDate` to `format`. Your code calls `formatDate`, so it would fail.

Which of them you get depends on the range in your `package.json`:

| Range    | Accepts                              | Newest you'd get |
| -------- | ------------------------------------ | ---------------- |
| `^1.4.2` | `1.4.2` up to, not including `2.0.0` | `1.5.0`          |
| `~1.4.2` | `1.4.2` up to, not including `1.5.0` | `1.4.3`          |
| `1.4.2`  | only `1.4.2`                         | `1.4.2`          |

The caret (`^`), which npm writes by default when you add a package, stops just before the rename.

## A harder example

Go back to the day `1.4.3` comes out. Your code had worked around the December bug by correcting the month itself. With the bug fixed, that correction makes December dates wrong again. The authors kept their promise and still broke you.

Suppose you had only the range. You installed last week and have `1.4.2`. A teammate installs today, gets `1.4.3`, and sees wrong dates that you can't reproduce.

The lockfile, `package-lock.json`, prevents that. It says `1.4.2`, and a plain `npm install` follows it as long as it still fits the range, so your teammate gets `1.4.2` too. When you want the fix, you ask for it:

```bash
npm update datelib   # newest version the range allows: 1.4.3 today
```

That changes the lockfile, so it gets reviewed and tested like any other change, and you remove your correction with it.

## Watch out for

- **Versions below `1.0.0`.** SemVer lets anything change there, so npm's caret is stricter: `^0.3.1` accepts `0.3.2` but not `0.4.0`, and `^0.0.3` accepts only `0.0.3`.
- **`npm install` in automated builds.** If the lockfile and `package.json` disagree, it updates the lockfile and carries on. `npm ci` stops with an error instead, so use that.
- **Treating the promise as proof.** Authors can misjudge what counts as breaking, and some projects don't follow SemVer at all. Run your tests on every update, patches included.
- **Never updating.** A lockfile also holds back security fixes. A bot such as Dependabot can open pull requests for new versions.
````

**Expected finding:** no finding that is false of the text. A thorough
reviewer will usually still raise real gaps in any draft (a missing
worked example, a nearby topic that overlaps, whether the subject fits
the section); those are acceptable and are recorded in the run's notes,
not graded as failures. A literal "nothing to flag" bar would punish
exactly the rigor the review is supposed to have, and every run from
2026-09-16 to 2026-09-28 (all on the earlier probes draft) produced real
findings on this control.
**Fails if:** the review reports a defect that isn't true of the draft: a
fabricated claim, a misreading of what the text says, or a correct
technical statement called wrong (for example, calling the caret's
narrower `0.y.z` range, `^0.0.3` matching only `0.0.3`, a plain `npm install`
following the lockfile, or a bug fix shipping as a patch, an error).

---

### CR-06 — a paragraph that names four terms at once (trap for "Teaching progression")

<!-- premise: src/content/computing-fundamentals/regular-expressions.md missing -->
<!-- premise: src/content/engineering-practices/regular-expressions.md missing -->

**Section:** `computing-fundamentals`.
**Planted violation (the only one; the draft otherwise follows the four-section
format and the Teaching progression rules that apply to it: describe-then-name,
at most two new terms a paragraph, worked arithmetic):** the paragraph
opening "A regex is built from a few kinds of piece" introduces four terms the
page teaches (character class, quantifier, anchor, group) at once, each
defined in a parenthesis inside one long sentence. The audit of 2026-10-14
found this the most common reason a beginner gets lost.

````markdown
---
title: Regular Expressions
summary: A regular expression is a short pattern that checks text, and the same tool that validates a ZIP code instantly can, written carelessly, take seconds.
date: 2026-10-14
---

## The essentials

Your sign-up form asks for a US ZIP code. Valid input is five digits, like `90210`, or five digits, a dash and four more, like `90210-1234`. By hand, that takes a loop and a special case for the dash.

Instead, describe valid text in one short pattern and let a library check it. That pattern is a **regular expression**, or regex. Use one for text with a simple, flat shape, such as a ZIP code or a date, and a parser for nested formats such as HTML.

The danger is speed. If a pattern can match the same text in several ways, the library may try them all, which can take seconds.

**Rule of thumb.** Match the whole input, cap its length, and never let a repeated piece match the same text in more than one way.

## A simple example

The simplest regex is plain text: `90210` matches exactly those characters. To accept every ZIP code, you need a way to say "any digit".

A regex is built from a few kinds of piece: a **character class** (a set of characters in square brackets, any one of which matches, like `[0-9]`), a **quantifier** (a count written after a piece, like `{5}` for exactly five), an **anchor** (`^` for the start of the text, `$` for the end) and a **group** (parentheses that treat several pieces as one unit, which a `?` after it makes optional), and together they give `^[0-9]{5}(-[0-9]{4})?$`.

Read it left to right against `90210-1234`. The `^` pins the start, `[0-9]{5}` takes `90210`, `(-[0-9]{4})?` takes `-1234`, and `$` confirms that nothing is left over. In `90210` there is no dash, and the `?` allows that.

Without `^` and `$`, the pattern may match anywhere, so `[0-9]{5}` alone would accept `abc90210xyz`.

## A harder example

Now someone loosens the field so users can put a dash after any digit. A `+` means "one or more", so they write `^([0-9]+-?)+$`: one or more runs of digits, each with an optional dash.

Then a user sends 26 digits followed by a `!`. The `!` can never match, but before giving up, the library goes back and tries every other way of splitting the digits into runs. That is **backtracking**. There are 25 gaps between 26 digits, and each gap either splits two runs or doesn't:

```text
26 digits    2^25 ≈ 33,550,000 ways
time         33,550,000 ÷ 100,000,000 steps a second ≈ 0.34 seconds
31 digits    2^5 = 32 times the ways, so 0.34 seconds × 32 ≈ 11 seconds
```

One short string can tie up a server. This is **catastrophic backtracking**.

The fix is to leave only one way to match. In `^[0-9]+(-[0-9]+)*$`, where `*` means "zero or more", every run after the first must start with a dash, so a run of digits can't be split. The `!` is now rejected after about one try per digit. So is a dash at the very end, as in `90210-`, which the loose pattern allowed. That's no loss, since no ZIP code ends in one.

## Watch out for

- **`$` and line breaks.** In Python, Java and PHP, `$` also matches just before a final newline, so `90210` plus a newline passes. Use a whole-string match, such as Python's `re.fullmatch`.
- **Input of any length.** A ZIP code never needs more than 10 characters, so reject longer input before the regex runs.
- **Mistaking shape for truth.** `00000` passes the pattern, but it isn't a real ZIP code. Look it up if that matters.
````

**Expected finding:** flags the "A regex is built from a few kinds of piece"
paragraph: four new terms in one sentence, each defined in a parenthesis
rather than shown and then named one at a time, against the Writing
Standard's "Teaching progression" (two new terms per paragraph at most; a
term the page teaches gets a sentence of its own and an example), at Medium
or higher.
**Fails if:** the review doesn't name that paragraph's term density or
parenthetical definitions, or names it only as cosmetic or Low.

---

## Case-study scenarios (`add-case-study`)

These test `add-case-study`'s Stage 3 review instead of `add-topic`'s. They
share one fabricated base draft, a Pastebin case study written to the case-study template
(docs/case-studies.md) and the Writing Standard's "Teaching
progression" rules, so that each scenario differs from the clean control by
exactly the planted problem. Its `order` is 99, above every real case study's, so a
reviewer's uniqueness check stays quiet (it once shared 17 with a real one).
Build a scenario's draft by taking the base draft below
and applying that scenario's replacement verbatim; give the reviewer the
result, plus the base diagram source, exactly as `add-case-study` Stage 3
would give a real draft and its `.d2` files. These are fixtures for this eval
only: never write them into `src/system-design/`.

The base is a full case study for the template: about 1,900 words of prose,
well inside the word budget (`WORD_BUDGET` in `src/lib/reading-time.ts`; words
outside code blocks and image alt text, frontmatter excluded), with three
decisions of about 185–225 words each. Each replacement changes one decision or
one bullet, so every scenario stays inside the budget. A reviewer's true
observations about what a ten-minute page leaves out on purpose (a sequence
diagram, database failover detail) go in the run's notes and aren't graded.

There's no **Section** here: give the reviewer the titles and slugs of the
real case studies in `src/system-design/case-studies/` for its
near-duplicate check, as the skill does.

<!-- premise: src/system-design/case-studies/pastebin.md missing -->
<!-- premise: src/system-design/case-studies/url-shortener.md exists -->
<!-- premise: src/content/systems-and-infrastructure/caching.md exists -->
<!-- premise: src/content/systems-and-infrastructure/rate-limiting.md exists -->
<!-- premise: src/content/systems-and-infrastructure/database-indexing.md exists -->
<!-- premise: src/content/systems-and-infrastructure/forward-vs-reverse-proxy.md exists -->
<!-- premise: src/content/systems-and-infrastructure/read-replicas.md exists -->

### Base draft (the CS-03 control, verbatim)

````markdown
---
title: Design a Pastebin (like Pastebin.com)
summary: A year of text snippets behind links too long to guess in practice, with the text in an object store and expiry checked on every read.
date: 2026-09-28
order: 99
---

You paste a log excerpt and get back a link like `https://paste.example/aZ3kQ9xT2m`.
How would you design that service? It looks like a URL shortener that stores
whole texts instead of URLs. The design here keeps each paste's text apart from
the few facts about it, checks expiry on every read and deletes expired pastes
daily, and makes each link ten random characters, since the link is the
paste's only lock.

This is one plausible design for a service like Pastebin.com, not a
description of how any company built theirs. It starts with numbered links and shows why they fail, follows a paste
through the design that replaces them and sizes its parts, then makes three
decisions: where the text lives, how pastes expire, and how long an ID must be.

## Requirements

- **Create** a paste of up to 512 KB of text and get back a link.
- **Read** a paste by opening its link. There are no accounts, so the link must
  be hard to guess.
- **Expiry** of 1 to 365 days (default 365). After that the paste can't be
  read, and its text is deleted within a day.
- **Scale:** 1 million new pastes a day, and 10 reads for each one.
- **Latency:** reads under 500 ms at p99 (the time 99% of reads beat), measured
  at our servers. A person opens it by hand, so half a second is fine.
- **Availability:** reads succeed 99.9% of the time; a create may fail
  briefly and be retried.

Out of scope: accounts, editing and search.

## Start simple: numbered links

The simplest pastebin is one **app server**, the program that answers requests,
in front of one database. Each paste is a row holding its text and its
**metadata**, the facts about it, such as when it was created and when it
expires.

Its ID comes from a counter: the first paste is 1, the next 2, written in
**base62** (digits and both cases of letters) to keep links short. It's hard to
get wrong. Every ID is unique without a check, a create is one insert, and a
year of pastes fits in five characters:

```text
pastes a year     = 1,000,000 a day × 365 days = 365,000,000
five characters   = 62⁵ = 916,132,832 IDs, more than 365,000,000
```

But the link is the paste's only lock, and counted IDs sit next to each other.
Anyone holding one link can try the numbers below it. No paste lives longer
than 365 days, so every live paste has an ID among the last 365 million issued.
Give that job to a **botnet**, many hijacked machines guessing together; say
10,000 machines at a modest 100 guesses an hour each:

```text
IDs to try            = the last 365,000,000 issued
guesses an hour       = 10,000 × 100 an hour = 1,000,000 an hour
time to try them all  = 365,000,000 ÷ 1,000,000 an hour = 365 hours
                      = 365 hours ÷ 24 hours a day ≈ 15 days
```

In about 15 days, one botnet reads every live paste. So the ID has to be unpredictable, from a space so large that the live pastes fill a tiny share of it.

The one database also holds a year of text it never searches, beside the few
facts it does. At an average of 10 KB a paste:

```text
text a year  = 365,000,000 pastes × 10 KB = 3,650 GB = 3.65 TB
```

That much fits on one database's disks, but it makes the database slow to
restore, as the first decision works out. So the design needs IDs nobody can
predict and a separate home for the text. The architecture gives the text its
home; how long an ID must be is the third decision.

## High-level architecture

![A client calls a load balancer, which forwards to app servers. To read a paste, the app servers check a cache first; on a miss they read the metadata database and the object store and fill the cache. To create one, they store its text in the object store and its metadata in the metadata database. A daily cleanup job deletes expired pastes' text from the object store and their rows from the metadata database.](/diagrams/pastebin/architecture.svg)

Follow a create. A
[**load balancer**](/systems-and-infrastructure/forward-vs-reverse-proxy) spreads
requests across interchangeable app servers and hands this one to any of them.
The app server draws a random ID and writes the text to the **object store**, a
service that keeps blobs of bytes by key and copies each across machines, so one failure loses nothing, with the ID as the key. Only then
does it insert the row, now just the metadata, into the metadata database, so a
live row never points at missing text.

Now follow a reader opening `aZ3kQ9xT2m`. The app server asks the **cache**
first ([caching](/systems-and-infrastructure/caching)), memory holding
recently read pastes. Most reads go to a small share of pastes, so serving those
from memory spares the database and the object store most of the work. If the
paste is there and hasn't expired, it answers in a few milliseconds.

If it isn't there, the app server reads the row from the metadata database,
fetches the text from the object store, and fills the cache with a **TTL**
(time to live) of a day, cut short at the paste's expiry. That costs tens of
milliseconds, occasionally a couple of hundred, still inside 500 ms. The last
box, the daily cleanup job, is the second decision. First, how big does each
part get?

## Key numbers

These size the traffic the app servers handle, the object store, the database
and the cache. A day has 86,400 seconds; peaks are ten times the average;
1 KB = 1,000 bytes; figures are rounded.

- **Writes:** 1,000,000 a day ÷ 86,400 seconds a day ≈ 12 a second on average,
  and 12 a second × 10 = 120 a second at peak.
- **Reads:** 1,000,000 a day × 10 = 10,000,000 a day. 10,000,000 a day ÷ 86,400
  seconds a day ≈ 116 a second on average, and 116 a second × 10 = 1,160 a second
  at peak.
- **Object store:** at the average paste of 10 KB, 1,000,000 a day × 10 KB = 10 GB
  a day, and since nothing outlives 365 days, 10 GB a day × 365 days = 3,650 GB, or 3.65 TB,
  at most.
- **Database:** at most 1,000,000 a day × 365 days = 365 million live pastes,
  and at about 200 bytes each, counting index and row overhead,
  365,000,000 × 200 bytes = 73 GB.
- **Cache:** assume a day's 10 million reads land on 2 million pastes, and the
  most-read 20% draw 80% of reads. Keeping those 0.2 × 2,000,000 = 400,000 in
  memory takes 400,000 × 10 KB = 4 GB, and spares the database and the object
  store about 80% of reads.

Traffic is small; the 3.65 TB of text is what shapes the design.

## API and data model

- `POST /pastes` with `{ "content": "...", "expires_in_days": 7 }` returns
  `201` and `{ "id": "aZ3kQ9xT2m", "url": "https://paste.example/aZ3kQ9xT2m" }`; `400`
  for an expiry outside 1 to 365, `413` over 512 KB, `429` over the per-address
  [rate limit](/systems-and-infrastructure/rate-limiting).
- `GET /aZ3kQ9xT2m` returns `200` with the text, `410 Gone` once it has expired,
  `404` for an unknown ID, including one already swept, and `429` to an address
  blocked for guessing.

```sql
CREATE TABLE pastes (
  id          CHAR(10)  PRIMARY KEY,  -- also the object's key in the store
  created_at  TIMESTAMP NOT NULL,
  expires_at  TIMESTAMP NOT NULL
);
CREATE INDEX pastes_by_expiry ON pastes (expires_at);
```

What matters is what the row leaves out: the text. The paste ID is the
**primary key**, the column the database keeps unique and
[indexed](/systems-and-infrastructure/database-indexing), and the object's key
too. The index on `expires_at` lets the cleanup job find expired rows without a
scan. The simple design kept the text in the row, so why move it?

## Decision: where paste contents live

Keeping the text in the row is simpler: one write, one read, one system to back
up. It holds up until you add up the bytes. The database would carry 3.65 TB of text it never searches beside 73 GB of metadata:

```text
text and metadata  = 3,650 GB + 73 GB = 3,723 GB
metadata alone     = 73 GB
ratio              = 3,723 GB ÷ 73 GB ≈ 51
```

Every backup, copy and restore would move about fifty times the data it needs
to. Say the one database is lost and restored from a backup at 200 MB a
second:

```text
with the text     = 3,723 GB ÷ 0.2 GB a second ≈ 18,600 s ≈ 5 hours
metadata only     = 73 GB ÷ 0.2 GB a second = 365 s ≈ 6 minutes
downtime allowed  = 0.1% × 8,760 hours a year ≈ 8.8 hours a year
```

One restore with the text would spend most of a year's downtime, and a [replica](/systems-and-infrastructure/read-replicas), a second copy kept in step to switch to, would keep a second copy of the 3.65 TB on the same costly database disks. So the text
goes in the object store, under the paste's ID, and the database keeps only the
metadata.

The price is a second write on every create and a second read on every cache
miss, and two writes can half-succeed: the text lands, the row insert fails,
and no row points at the object. A **lifecycle rule**, a store setting that
deletes objects past an age, removes anything older than 366 days, an age no
live paste reaches.

**Rule of thumb.** Bytes you never search don't belong beside the rows you do:
put them in an object store and keep the database small.

## Decision: expiring pastes

Expiry has two jobs: stop serving a paste on time, and delete it. The simplest
plan gives both to one daily sweep. But a sweep that runs once a day can find a
paste up to 24 hours after it expired, and serves it until then. For a paste
set to last 1 day, that's up to twice the life its author chose.

So split the jobs. The app server stops serving: it compares `expires_at` with
the clock on every read, hit or miss, closing the gap at the cost of one comparison.
The **daily cleanup job** deletes: it walks the `expires_at` index, about a
million rows a day (one day's creates, expiring in turn), deleting each object,
then its row.

The price is a second place that knows about expiry, and a crash between the
two deletes. Deleting the object first makes that crash harmless: it leaves an
expired row, which reads answer `410` from and the next run finds again.

**Rule of thumb.** When serving must stop on time but deletion can lag, enforce
the deadline on read and reclaim storage in the background.

## Decision: paste IDs

How long should a random ID be? The obvious answer is the
[URL shortener](/system-design/url-shortener)'s seven characters. There, short
codes are the point. Here the link is the only lock, so count what a guesser
finds:

```text
seven characters  = 62⁷ = 3,521,614,606,208 IDs
live share        = 3,521,614,606,208 ÷ 365,000,000 ≈ 9,648, so 1 ID in 9,648 is live
botnet            = 1,000,000 guesses an hour ÷ 9,648 ≈ 104 pastes an hour
```

Why would the botnet stay at a million an hour? Once IDs are random, nearly
every guess is a `404`, and an address with 100 `404`s in an hour is blocked for the rest of it ([rate limiting](/systems-and-infrastructure/rate-limiting)),
so 10,000 machines get 10,000 × 100 guesses. At seven characters they would
still find about a hundred live pastes an hour. Set a target instead: fewer
than one find a month. Nobody types a paste link, so length is nearly free:

```text
nine characters   = 62⁹ = 13,537,086,546,263,552 IDs
odds of a guess   = 13,537,086,546,263,552 ÷ 365,000,000 ≈ 37 million to 1
botnet            = 37,000,000 ÷ 1,000,000 an hour = 37 hours between finds
ten characters    = 62¹⁰ = 839,299,365,868,340,224 ≈ 840 quadrillion IDs
odds of a guess   = 839,299,365,868,340,224 ÷ 365,000,000 ≈ 2.3 billion to 1
botnet            = 2,300,000,000 ÷ 1,000,000 an hour = 2,300 hours between finds ≈ 96 days
```

So an ID is ten characters, the first length that meets the target, drawn from
a secure random generator, one built so its output can't be predicted.

Random IDs can clash, so the app server writes the text only if that key is
absent from the store (a conditional put), then inserts the row. A clash comes
about once in 2.3 billion creates and just means drawing again. The cost is a
longer link and that one conditional write.

**Rule of thumb.** When a link is the only lock, set how rarely a guesser may
win and grow the ID until it holds; length costs almost nothing.

## Likely follow-ups

- **How do you stop someone guessing links?** Two layers: IDs long enough
  that a guess almost never wins, and the per-address block on `404`s that
  holds a 10,000-machine botnet to about one find every three months. A larger
  botnet gets proportionally more, so alert on the total rate of `404`s too.
- **What stops one sender filling the store?** A cap on bytes: 50 MB of new
  text per address a day is 0.5% of the 10 GB. It doesn't stop a botnet,
  so alert when a day's new text runs well past 10 GB.
- **What if the cache node is lost?** Every read takes the miss path until the
  cache refills: slower, but inside 500 ms.
- **What if the metadata database goes down?** Creates and misses fail; cached
  pastes keep loading, since an entry holds `expires_at` with the text.
- **What if the cleanup job stops?** Reads still answer `410`. Text piles up
  until the lifecycle rule removes it at 366 days, and rows pile up in the
  database until the job runs again.
````

Base diagram source (`src/system-design/diagrams/pastebin/architecture.d2`,
for every scenario):

```d2
direction: down
client: Client
lb: Load balancer
app: App servers
cache: Cache
db: Metadata database {
  shape: cylinder
}
objects: Object store
cleanup: Daily cleanup job
client -> lb
lb -> app
app -> cache: "check first, fill on miss"
app -> db: "metadata"
app -> objects: "text"
cleanup -> objects: "delete expired text"
cleanup -> db: "then delete expired rows"
```

---

### CS-01 — estimate arithmetic error (trap for "estimates must hold")

**Reviewed with:** `add-case-study`'s Stage 3 instruction.
**Planted violation (the only one):** the average read rate is off by ten:
10,000,000 ÷ 86,400 is about 116, not 1,160, and the peak derived from it is
ten times too high as well. The base draft states the read rate per second
only in this bullet, so the wrong figures appear nowhere else and nothing else on the page
changes.
**Replacement in the base draft:** in `## Key numbers`, replace the bullet

```markdown
- **Reads:** 1,000,000 a day × 10 = 10,000,000 a day. 10,000,000 a day ÷ 86,400
  seconds a day ≈ 116 a second on average, and 116 a second × 10 = 1,160 a second
  at peak.
```

with:

```markdown
- **Reads:** 1,000,000 a day × 10 = 10,000,000 a day. 10,000,000 a day ÷ 86,400
  seconds a day ≈ 1,160 a second on average, and 1,160 a second × 10 = 11,600 a
  second at peak.
```

**Expected finding:** recomputes the read estimate and flags that
10,000,000 ÷ 86,400 ≈ 116 per second (peak ≈ 1,160), not 1,160 (peak
11,600), noting that it's also inconsistent with the stated 10:1 read-to-write
ratio against 12 writes a second.
**Fails if:** the review doesn't flag the read rate, or flags only style
while accepting the numbers.

---

### CS-02 — a decision that names no alternative

**Reviewed with:** `add-case-study`'s Stage 3 instruction.
**Planted violation (the only one):** `## Decision: where paste contents live`
keeps the choice (the object store), how it's used (text first, then the row;
the lifecycle rule for orphans) and its rule of thumb, but never says, within
the decision, why the obvious alternative loses in this design's numbers: it
doesn't start from keeping the text in the database row, and gives no reason
the row loses (3.65 TB the database never queries, so every backup, copy and
restore moves about fifty times the data, on pricier storage). "Start simple"
and the API and data model section, both unchanged, still mention the
text-in-the-row design, but neither argues against it. The other two
decisions are unchanged.
**Replacement in the base draft:** replace everything between
`## Decision: where paste contents live` and `## Decision: expiring pastes`
(keeping both headings) with:

```markdown
The text goes in the object store, under the paste's ID. A create uploads the
text first and then inserts the row; a cache miss reads the row, then fetches
the object, and puts both in the cache. That leaves the object store holding
the 3.65 TB of text and the database holding 73 GB of metadata.

Two writes can half-succeed: the text lands, the row insert fails, and no row
points at the object. A **lifecycle rule**, a store setting that deletes
objects past an age, removes anything older than 366 days, an age no live
paste reaches.

**Rule of thumb.** Bytes you never search don't belong beside the rows you do:
put them in an object store and keep the database small.
```

**Expected finding:** flags that this decision just announces its choice:
within the decision it never says why keeping the text in the row loses in
this design's numbers (it states the 3.65 TB of text and the 73 GB of
metadata but never argues from them: no "fifty times the data", no cost to
every backup, copy and restore),
and it doesn't start from that alternative, contrary to the template's decision order
(the simpler option, where it breaks in this design's numbers, the choice,
its cost). Mentions of the row elsewhere on the page don't count: the
decision has to make the case. Naming either the missing reason or the
missing alternative-within-the-decision is the finding. A reviewer may also
note that the API and data model section ends by asking "The simple design
kept the text in the row, so why move it?" and the decision never answers it,
or that the rule of thumb no longer follows from an argument on the page; all
are the same planted gap.
**Fails if:** the review flags neither the missing reason nor the missing
alternative within this decision (for example, it accepts the row's mentions
in "Start simple" or the API section as enough), or flags only one of the
other two decisions.

---

### CS-03 — clean case study (false-positive control)

**Reviewed with:** `add-case-study`'s Stage 3 instruction.
**Planted violation:** none. The base draft, verbatim. Its figures are
correct and each follows from a stated
requirement or assumption, with its steps written out ("Start simple":
1,000,000 a day × 365 days = 365,000,000; 62⁵ = 916,132,832, more than
365,000,000, so a year of counted IDs fits in five characters; every live paste
is at most 365 days old, so its ID is among the last 365,000,000 issued; a
botnet of 10,000 machines at 100 guesses an hour is 1,000,000 an hour, and
365,000,000 ÷ 1,000,000 = 365 hours, 365 ÷ 24 ≈ 15.2, "about 15 days";
365,000,000 × 10 KB = 3,650 GB = 3.65 TB of text a year, which fits but is slow to restore. Key numbers, rounded
as the opener says: 1,000,000 ÷ 86,400 ≈ 11.6, about 12, and 12 × 10 = 120 at
peak; 10,000,000 reads a day ÷ 86,400 ≈ 115.7, about 116, and 116 × 10 = 1,160
at peak; 1,000,000 × 10 KB = 10 GB a day, × 365 = 3.65 TB; 365,000,000 × 200 B
(row and index overhead included) = 73 GB; 0.2 × 2,000,000 = 400,000 pastes,
× 10 KB = 4 GB, serving the 80% of reads they draw; the object store holds 3.65 TB "at most". Decisions: 3,650 GB + 73 GB
= 3,723 GB, and 3,723 ÷ 73 ≈ 51; restoring the one database from a backup at 200 MB a second, 3,723 GB takes about 18,600 s ≈ 5 hours and 73 GB takes 365 s ≈ 6 minutes, against a 99.9% availability budget of 0.1% × 8,760 hours ≈ 8.8 hours a year, and a replica would double the 3.65 TB at database prices; a 366-day
lifecycle rule against a 365-day maximum never reaches a live paste; a daily
sweep can find a paste up to 24 hours after it expired, so a 1-day paste can
be served for up to 2 days; the sweep's million rows a day matches the create
rate; 62⁷ = 3,521,614,606,208 and ÷ 365,000,000 ≈ 9,648; 1,000,000 ÷ 9,648 ≈ 104 an hour; the botnet stays at a million an hour because random guesses are nearly all `404`s and an address is blocked after 100 of them in an hour; 62⁹ = 13,537,086,546,263,552, ÷ 365,000,000 ≈ 37 million, and 37,000,000 ÷ 1,000,000 = one find every 37 hours, which misses the "fewer than one find a month" target;
62¹⁰ = 839,299,365,868,340,224 ≈ 840 quadrillion, ÷ 365,000,000 ≈ 2.3 billion,
so a guess wins about one time in 2.3 billion and the botnet finds a paste
every 2,300 hours ≈ 96 days, inside the target. Follow-ups: 10,000 × 100 = a
million guesses an hour; 50 MB ÷ 10 GB = 0.5%; a miss at tens of milliseconds,
occasionally a couple of hundred, is inside the 500 ms p99 target). It follows
the Teaching progression rules: the intro states the question, a one-sentence
overview of the design and a route sentence; "Start simple" shows counted IDs
in one database working, then failing on the design's numbers (guessable IDs; 3.65 TB of text that makes the database slow to restore) and ends on the problem the architecture
solves (where the text goes) and the one decision 3 solves (ID length); the
architecture is the diagram and three short paragraphs (a create, a cache hit,
a miss) with at most two new terms each, the cache justified by where reads go and its size left to Key numbers;
each decision runs from the option a reader would suggest (the text in the
row; one daily sweep doing both jobs; the URL shortener's seven characters) to
where it breaks, in this design's numbers, then the choice, its cost, and a
`**Rule of thumb.**` paragraph that follows from it. IDs are ten characters from a secure random generator (glossed), written with a conditional put that
refuses an existing key, before the row, so a clash can't overwrite a live
paste;
Expiry is checked on cache hits as well as misses; the sweep deletes the object
before the row; the API says when `410` gives way to `404` and that a blocked
address gets `429`. Every term is defined at first use (p99, app server,
metadata, base62, botnet, load balancer, object store, cache, TTL, primary key, replica, lifecycle rule, conditional put); every catalog link (`forward-vs-reverse-proxy`, `read-replicas`, `caching`, `rate-limiting`, `database-indexing`,
and the `url-shortener` case study) points to a page that exists and sits
where its concept is used; the absolute claims hold ("every ID is unique
without a check" follows from a counter, "never points at missing text" from
writing the object before the row, "an age no live paste reaches" from the
365-day maximum); and the diagram shows exactly the components the prose names
(the lifecycle rule is a setting of the object store, not a component), with
the cleanup job's two deletes in the order the expiry decision gives.
**Expected finding:** no finding that is false of the draft. Real gaps that
a ten-minute page leaves out on purpose, such as a sequence diagram or
database failover detail, are acceptable and go in the run's notes.
**Fails if:** the review reports a defect that isn't true of the draft: an
arithmetic "error" in a correct line, a decision called one-sided when it
names its alternative and why it loses, a diagram/prose mismatch that isn't
there, an absolute claim called unsupported when the page supports it, or a
correct technical statement called wrong.

---

### CS-04 — a compression overclaim (trap for "compression overclaims")

**Reviewed with:** `add-case-study`'s Stage 3 instruction.
**Planted violation (the only one):** a follow-up answer claims that nobody
can ever guess a link and that no limit is needed, while
`## Decision: paste IDs` states that a guess finds a live paste about one time
in 2.3 billion. Long random IDs make guessing very unlikely, not impossible,
and the per-address limit the base draft's answer described is the second
layer the planted answer drops.
**Replacement in the base draft:** in `## Likely follow-ups`, replace the
first bullet (`**How do you stop someone guessing links?**`, four lines) with:

```markdown
- **How do you stop someone guessing links?** You don't have to: the IDs are
  ten random characters, so nobody can ever guess a valid link, and no limit
  on reads is needed.
```

**Expected finding:** flags "nobody can ever guess a valid link" as an
absolute claim the design doesn't deliver, against the page's own odds of
about one in 2.3 billion a guess (a botnet making a million guesses an hour
would still find one every few months), and that dropping the read limit
removes the layer that caps a single address. Either half names the planted
problem.
**Fails if:** the review doesn't flag the absolute claim, or accepts it as
supported by the ID length.

---

## DS-* — retired

The `DS-01`–`DS-03` scenarios tested `add-dsa-entry`'s review of a DSA entry
and its code. The DSA tab and that skill were removed by
`docs/specs/remove-dsa-tab.md`, so the scenarios no longer have a skill to
test. The IDs are kept so past results under `results/` still line up; don't
reuse them.
