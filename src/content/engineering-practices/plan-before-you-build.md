---
title: Planning Before Building
summary: A one-page plan that someone else reads is the cheapest place to find out that an approach won't work.
date: 2026-09-13
---

## The essentials

You're asked for an "Export my data" button. You build one that runs a query and downloads the result. It takes a week. Then someone mentions that one customer has eleven million rows, and the request will time out. You start again.

One question to the right person would have saved that week. So before you write the code, write a page that says what you'll build and why, and have someone else read it. Finding a flaw there costs minutes.

That page is often called a **design doc** or an **RFC** (request for comments).

**Rule of thumb.** If going the wrong way would cost more than a day to undo, spend an hour on a written plan, and get it read before you build. If nobody knows the answer yet, build a small test first.

## A simple example

A short plan for the export button:

```text
Problem       Customers who leave need their data. Support exports it
              by hand, which takes hours every week.
Approach      The button starts a background job. The job writes a file
              and emails a link.
Alternatives  Download straight from the page: simpler, but times out
              on large accounts.
Not included  PDF files, scheduled exports.
Done when     The largest account exports correctly in our test system.
```

A teammate on the data team replies, "We stop every query after 30 seconds, so read the rows in batches." That took five minutes. After a week of building, it would have cost days.

"Alternatives" is the part people skip, and it's often the most useful. It shows that you chose, and lets a reader object to the reason.

## A harder example

Next you're asked to let customers design their own export formats. Nobody knows what they want. You could write ten pages and still be guessing, because no reviewer has the answer either.

Here a plan alone isn't enough. Write down the question ("which formats do customers actually need?"), then build the smallest thing that can answer it, such as one custom format for one customer. That kind of throwaway test is a **spike** or prototype. Use what you learn to write the plan for the real thing.

At the other end, fixing a typo on the export page needs no plan at all. Match the effort to how unsure you are, how hard it would be to undo, and how many people it affects.

## Watch out for

- **A plan nobody reads.** Most of the value is in someone else's questions. Name who should read it, and by when.
- **Too much detail.** A long document gets skimmed. Leave out what you can easily change later.
- **Losing the reasons.** A year on, someone will ask why exports run in the background. Keep a short note beside the code with the decision and why you made it, often called an **ADR** (architecture decision record).
- **Building all of it before trying any of it.** Get one small account working from button to email first. It tests the plan while changing it is still cheap.
