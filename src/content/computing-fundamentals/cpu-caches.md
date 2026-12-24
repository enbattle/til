---
title: CPU Caches
summary: Reading main memory is about 100 times slower than reading the CPU's own small caches, so data that is stored together and read in order is much faster.
date: 2026-10-07
---

## The essentials

You add up ten million prices, once from an array and once from a linked list, where each item points to the next. Both do the same number of additions. The array can finish many times faster.

The difference is in fetching the prices. Main memory (RAM) is slow compared with the CPU, so the CPU keeps recently used data in small, fast memories on its own chip. Those are its **caches**. When data isn't in them, the CPU mostly waits.

It never fetches just one value from RAM. It brings in a whole block, usually 64 bytes, called a **cache line**. So reading one array item brings its neighbors along for free. The next item in a linked list could be anywhere.

**Rule of thumb.** Store data that is used together side by side, and read it in order. Use an array unless you have measured a reason not to.

## A simple example

Reading from the fastest cache takes about 1 ns, and reading from RAM about 100 ns. Each price is 8 bytes:

```text
64 bytes a line ÷ 8 bytes a price = 8 prices for each trip to RAM

array        10,000,000 ÷ 8 × 100 ns  ≈ 0.125 s
linked list  10,000,000 × 100 ns      = 1 s      (each item somewhere new)
```

The real gap is often bigger. The CPU notices that you're reading in order and starts fetching the next lines before you ask, which is called **prefetching**. In a list it can't, because it learns where the next item is only by reading the current one.

## A harder example

So an array is enough? Now each price is part of a 64-byte product record, with a name, a stock count and more, and you have an array of ten million records. You still want only the sum of prices.

```text
array of records   one price in each 64-byte line   10,000,000 lines, 640 MB read
array of prices    eight prices in each line         1,250,000 lines,  80 MB read
```

It's an array read in order, yet 7 of every 8 bytes fetched are wasted. Keeping the prices in an array of their own fixes that. Databases built for reports store each column separately for the same reason.

But if you usually need one whole product at a time, the choice flips. The record keeps everything about it in a single line, while separate arrays would need a trip for each field.

## Watch out for

- **Walking a grid the wrong way.** In most languages, a two-dimensional array stores each row in one piece. Looping down the columns jumps to a new line at every step, so loop along the rows.
- **Trusting Big-O alone.** [Big-O](/computing-fundamentals/big-o-notation) describes how work grows with the number of items, and it's the same for the array and the list. It ignores what each step costs.
- **Threads sharing a line.** Two threads updating different counters in the same 64 bytes keep taking the line from each other. Have each thread add into a local variable, and combine the results once at the end.
- **Optimizing code that waits.** If the program spends its time on the network or a disk, none of this shows. Measure first.
