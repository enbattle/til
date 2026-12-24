---
title: LLM Evals
summary: Model output varies too much for exact-match tests, so score a fixed set of real cases before and after each change and compare.
date: 2026-09-14
---

## The essentials

You rewrote your support bot's prompt to make it friendlier. Did that help, or did it quietly break something?

With ordinary code you'd run unit tests that compare the output with an exact expected value. A language model can word the same correct answer in many ways, so an exact match fails good answers. And reading a few replies yourself will miss a problem that shows up in one case out of ten.

Instead, collect a fixed set of real cases, decide how to score each answer, and run the whole set before and after every change. That's an **eval**.

**Rule of thumb.** Before changing a prompt, model or search step, write down the cases that would show it went wrong. Start with a few dozen, add every failure you see in production, and judge a change by which cases it fixes and which it breaks.

## A simple example

The shop's refund window is 30 days. One case might be:

```text
question      "Can I return a jacket I bought three weeks ago?"
must contain  "30 days"
must not      promise a refund on a sale item
```

You have 40 cases like it. A program checks each answer where it can, such as for the right number of days:

```text
              old prompt    new prompt
passed        36 of 40      31 of 40
```

The friendlier prompt made the bot vague about dates. The replies looked fine one at a time.

## A harder example

Now you want to score the friendliness itself, and no program can check that. People can, but not after every edit. So you ask a second model to grade each answer against written criteria, which is called a **model as judge**.

It reports that the new prompt went from 70% to 75% friendly. Is that real? Two checks come first:

- **Does the judge agree with people?** Have someone grade a sample of the same answers. Judges tend to have biases, such as preferring longer answers.
- **Is it more than luck?** Run the old prompt three times with nothing changed. If its score moves between 68% and 73% by itself, then 75% proves very little. With 40 cases, 5 points is only 2 answers.

Do the same check for the dates. A drop of 5 answers is worth trusting only if repeat runs move less than that. For tone, you need more cases, or a bigger difference.

## Watch out for

- **Tuning to the test.** Adjust the prompt until every case passes, and you may have fitted it to those cases only. Keep some aside that you check but never tune on.
- **Reading only the average.** A steady score can hide five cases fixed and five broken. Read the failures.
- **A set too slow to run.** If it takes a day, people skip it. Keep a small fast set for every edit and a larger one for releases.
- **Scoring only the words.** If the bot takes actions, check the result too: was the right order refunded, once?
