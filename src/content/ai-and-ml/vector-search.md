---
title: Vector Search
summary: Turn text into lists of numbers that sit close together when the meanings are close, then find the nearest ones without checking them all.
date: 2026-09-14
---

## The essentials

A customer types "my card keeps getting declined." The old support ticket that solves it is titled "Payment failed at checkout." They share no words, so a keyword search misses it.

A model trained for the job can turn each piece of text into a list of numbers, placed so that texts with similar meanings get lists that are close together. That list is an **embedding**. Embed every ticket ahead of time, embed the question when it arrives, and return the nearest tickets. That's **vector search**, since such a list is also called a vector.

Comparing the question with every ticket gets slow as they pile up. So large systems use an index that skips most of them and sometimes misses a close match.

**Rule of thumb.** Use vector search when people describe the same thing in different words. Start by comparing against everything, in the database you already run, and add an index when that gets too slow.

## A simple example

You have 10,000 tickets, each with a typical embedding of 768 numbers:

```text
10,000 tickets × 768 numbers = about 7.7 million multiplications a question
```

A computer does that in a few milliseconds. You get the exact nearest tickets, and there's nothing to tune:

```text
"my card keeps getting declined"
  0.86   Payment failed at checkout
  0.81   Bank rejected my payment
  0.34   How to print a gift card
```

The score here is **cosine similarity**, which is higher when two vectors point in nearly the same direction.

## A harder example

Now there are 100 million tickets, which is 10,000 times the work per question. So group them ahead of time into 10,000 piles of similar tickets, about 10,000 in each, and note each pile's center:

```text
compare with 10,000 centers, then the 10,000 tickets in the nearest pile
= 20,000 comparisons instead of 100,000,000
```

The catch is a question near the border between two piles, because its best match may be in the pile you skipped. Checking the 10 nearest piles misses far less, and costs 10,000 centers + 10 × 10,000 tickets = 110,000 comparisons.

This is an **approximate nearest neighbor (ANN)** index. The share of the true best matches that it finds is its **recall**. Other designs link each ticket to its neighbors instead of using piles, but all of them trade a little recall for a lot of speed.

## Watch out for

- **Changing the embedding model.** Numbers from two models can't be compared, so switching means embedding every ticket again.
- **Filtering after the search.** If you fetch the top 10 and then keep only open tickets, you may be left with none. Use a database that applies the filter during the search.
- **Exact strings.** An error code or product ID has little meaning to an embedding. [Combine it with keyword search](/ai-and-ml/hybrid-search-and-reranking).
- **Expecting "no match".** Something is always nearest, even when nothing is relevant. Test on real questions, and decide what score is too low to show.
