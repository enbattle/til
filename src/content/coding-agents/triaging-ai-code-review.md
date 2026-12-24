---
title: Triaging AI Code Review
summary: An AI reviewer almost always finds something, so decide which findings deserve work before fixing any, or the code fills with checks nobody needs.
date: 2026-09-29
---

## The essentials

You ask an [AI agent](/ai-and-ml/what-are-ai-agents), a model that can read files and run commands, to review a small sign-up form. It reports four problems. You add code and a test for each one, and ask again. It finds three more, stranger than the last. A few rounds later, your six-line function has sixty lines, mostly guarding against things no user will ever type.

The reviewer did its job. It was told to look for problems, and there's almost always something. What's missing is a step between finding and fixing, where you decide what each finding deserves. That step is **triage**.

For each finding, ask three things. Is it true? Is there a realistic way to trigger it? How bad would it be?

**Rule of thumb.** Fix what real use can trigger, and add a test if it could come back. Fix anything that could cause serious harm, even if it's unlikely. Write down the rest with a reason, and stop after two rounds unless something serious is still open.

## A simple example

Here are the four findings after triage:

| Finding                                                 | What it deserves                                                  |
| ------------------------------------------------------- | ----------------------------------------------------------------- |
| `Sam@x.com` and `sam@x.com` can create two accounts     | Fix it and add a test. People do type capitals                    |
| The error says "invalid input" without naming the field | Fix it. A test would only repeat the wording                      |
| An email 5,000 characters long passes                   | Write it down. Nobody has one, and the database refuses it anyway |
| Passwords are never checked for length                  | Reject it. The next line does check, so quote that line           |

That's two fixes and one test, not four of each.

## A harder example

In round two, the reviewer reports: "Someone could send a sign-up request with `role=admin` added and become an administrator." The form has no such field, so no ordinary user would ever do it.

If you asked only "is it realistic?", you might set it aside. But people attack sign-up forms on purpose, and the damage would be severe. Security holes, lost data and wrong payments get fixed even when they've never happened.

It also matters who decides. The reviewer tends to overrate its findings, and whoever wrote the code tends to wave them away. So have the author try to reproduce each finding, and let the person responsible for the product settle disagreements.

## Watch out for

- **Having the same argument every round.** Give the reviewer the list of rejected findings and reasons, and ask it to raise one again only with new evidence.
- **Reviewing in the session that wrote the code.** That agent tends to see what it meant to write. Start a fresh one that sees only the change and its goal.
- **Tests that copy the code.** A test should call the real function. One that repeats its logic passes even when the real thing is broken.
- **Trusting a quiet reviewer.** Now and then, plant a known bug and see if it's found (see [LLM Evals](/ai-and-ml/what-are-evals)).
