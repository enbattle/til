---
title: Hybrid Search and Reranking
summary: Keyword search and vector search miss different things, so run both, merge their lists, and let a slower model put the best few in order.
date: 2026-10-07
---

## The essentials

A customer asks, "My colleague can export this project, so why do I get error 4012?" Two help passages would answer it. One is titled "Error 4012: export permission denied". The other, "Resolving permission problems when downloading a report", never mentions the code.

**Keyword search** finds the first, because "4012" is a rare word that matches exactly. It misses the second, which shares almost no words with the question. [Vector search](/ai-and-ml/vector-search), which compares meanings, does the opposite. It finds the second easily, but may rank the first low, because a code has little meaning.

Running both and merging the results is **hybrid search**. If the right passage is then on the list but too far down, a slower and more accurate model can re-sort the top of it. That model is a **reranker**.

**Rule of thumb.** Use keyword search for exact strings, vector search for meaning, and both when your questions mix them. Add a reranker when the right passage is usually found but not placed near the top.

## A simple example

You can't add the two searches' scores, because they use different scales. Use positions instead. Each passage earns 1 ÷ (60 + its position) from each list it appears in:

| Passage                        | Keyword | Vector | Score                |
| ------------------------------ | ------- | ------ | -------------------- |
| Error 4012: permission denied  | 1st     | 6th    | 1/61 + 1/66 = 0.0315 |
| Export size limits             | 2nd     | 15th   | 1/62 + 1/75 = 0.0295 |
| Resolving permission problems… | absent  | 1st    | 1/61 = 0.0164        |

This is **reciprocal rank fusion (RRF)**. The 60 is a conventional number that stops the top position from counting for too much. Both useful passages are now on one list.

## A harder example

But "Export size limits" is in second place, and it has nothing to do with error 4012. It just repeats "export" and "project" often. If you pass only the top two passages to a chatbot, one of them is noise and the permissions article is left out.

A reranker reads the question and one passage together and scores how well that passage answers it. A colleague can export the same project, so its size can't be the reason, and a good reranker can pick that up. It moves the permissions article to second.

Why not use it for the whole search? Because it can't prepare anything ahead of time:

```text
2,000 passages: 2,000 model runs for every question
top 50 only:       50 model runs for every question
```

So the two cheap searches cast a wide net, and the reranker sorts the catch.

## Watch out for

- **Adding all three by default.** Each one adds delay and something to run. If your questions never contain codes or names, vector search alone may do. [Measure](/ai-and-ml/rag-evaluation) before adding a step.
- **Reranking a list that lacks the answer.** A reranker only reorders. If the right passage isn't in the top 50, fix the search first.
- **Splitting codes into pieces.** Keyword search breaks text into words, and some settings split "ERR-4012" or drop the digits. Check how yours treats your real codes.
