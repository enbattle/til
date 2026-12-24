---
title: The Testing Pyramid
summary: Small tests are fast and point at the bug, and big ones check that everything works together, so keep many of the first and few of the last.
date: 2026-09-14
---

## The essentials

You add coupons to your online shop. The most convincing test acts like a customer: it opens a browser, types the code and checks the total. But it takes seconds, sometimes fails for no real reason, and when it fails you don't know which part broke. With hundreds of them, people stop running the tests.

Smaller tests fix that, and each kind catches different bugs:

- Check one function by itself. This is very fast, and points straight at the mistake. It's a **unit test**.
- Check that real parts work together, such as your code and a database. That's an **integration test**.
- Drive the whole system as a user would, as in the browser test above. That's an **end-to-end test**.

Many of the first, some of the second and few of the third makes a **testing pyramid**.

**Rule of thumb.** Test each behavior at the lowest level that can catch its bug. Keep end-to-end tests for the few journeys that must never break.

## A simple example

There are 200 coupon rules to check. With rough times for each kind of test:

```text
all end-to-end     200 × 4 s                  = 800 s, about 13 minutes

as a pyramid       200 unit        × 0.005 s  =  1 s
                    20 integration × 0.5 s    = 10 s
                     2 end-to-end  × 4 s      =  8 s
                                                19 s
```

"SAVE10 takes 10% off" is a rule inside one function, so a unit test is enough. At 19 seconds, you can run everything before each commit.

## A harder example

Every unit test passes, and then customers report that typing `save10` in lowercase does nothing.

The unit tests replaced the database with a **mock**, a stand-in that returns prepared answers. The mock found the coupon either way. The real database holds `SAVE10` and treats upper and lower case as different. No number of unit tests would have found that, because the bug was in the part they faked. An integration test that types `save10` against a real database finds it.

So the pyramid isn't a law. If most of your code connects things, such as a thin service over a database, then most of its bugs are in the connections. The lowest level that can catch them is an integration test, so you'll have more of those than unit tests.

## Watch out for

- **Living with tests that fail at random.** Once people expect false alarms, they miss real ones. Fix such a **flaky** test or remove it.
- **Guessing how another team's service behaves.** Your mock can be wrong, or go out of date. Write down what you expect, and have the other team run that against their real service. This is a **contract test**.
- **Fixing a bug without a test.** When an end-to-end test or a customer finds one, add the smallest test that would have caught it.
- **Chasing a coverage number.** It shows which lines ran, not whether anything was checked.
