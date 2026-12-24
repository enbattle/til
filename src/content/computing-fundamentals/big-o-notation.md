---
title: Big-O Notation
summary: Big-O says how an algorithm's work grows with its input, which is how code that feels instant on 1,000 items can take over an hour on a million.
date: 2026-10-07
---

## The essentials

You need to know if any user ID appears twice in a list. Comparing every ID with every other takes 5 milliseconds for 1,000 IDs, so it looks fine. On 1,000,000 IDs, the same code takes over an hour.

What matters is how the work grows. Here, 10 times as many IDs means about 100 times as many comparisons.

**Big-O notation** is shorthand for that growth, with n for the size of the input. It keeps only the part that dominates when n is large and ignores constant factors. Comparing every pair is **O(n²)**, said "order n squared".

**Rule of thumb.** Before you write the code, estimate the work at the largest n you expect. Then pick the simplest approach you can afford at that size.

## A simple example

Assume a computer does 100 million simple steps a second. Here are three ways to find a duplicate:

```text
                              n = 1,000               n = 1,000,000
compare every pair  O(n²)       500,000 steps,  5 ms    5 × 10¹¹ steps, 83 minutes
sort, then scan     O(n log n)   10,000 steps,  0.1 ms  20 million,     0.2 s
remember in a set   O(n)          1,000 steps,  0.01 ms 1 million,      0.01 s
```

Each pair is compared once, so the first row is n × (n − 1) ÷ 2, or about half of n². Big-O ignores the half.

After sorting, duplicates sit next to each other, so one pass finds them. The log is how many times you can halve n before reaching 1: about 10 for a thousand (1,000 × 10 = 10,000 steps) and 20 for a million.

The set answers "have I seen this ID?" in about the same time however many it holds. That is **O(1)**, or constant time.

## A harder example

So always use the set? Two things can change that.

**Small inputs.** Big-O ignores constant factors, and they decide the winner when n is small. Putting an ID in a set costs more than comparing two numbers. For a list of 10 IDs, comparing the 10 × 9 ÷ 2 = 45 pairs can be just as fast, with less code.

**Memory.** The set holds a copy of every ID, so its memory grows as O(n) too. With 2 billion IDs of 8 bytes, that's at least 16 GB. If the machine has 8 GB, sorting the IDs in pieces on disk is slower by the count of steps, but it finishes.

Big-O tells you which approach wins as n grows. It doesn't tell you which wins at your n, on your machine.

## Watch out for

- **Loops hidden in a call.** Checking `id in list` scans the whole list, so doing it inside a loop is O(n²) even though you wrote one loop. Use a set.
- **Testing on small data.** Slow growth and fast growth look the same at 100 items. Test at the size you expect in production.
- **Average vs. worst case.** A set lookup is O(1) on average, but badly spread or hostile keys can make it O(n). Ask which one a quoted figure means.
- **Treating the same class as the same speed.** Two O(n) approaches can differ many times over, often because of [how they use memory](/computing-fundamentals/cpu-caches). Measure them.
