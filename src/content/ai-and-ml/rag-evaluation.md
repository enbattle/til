---
title: RAG Evaluation
summary: When a chatbot that searches your docs gives a bad answer, score the search and the answer separately, so you know which one to fix.
date: 2026-10-07
---

## The essentials

Your support chatbot uses [RAG](/ai-and-ml/what-is-rag): it searches your help docs, then a model answers from the passages it found. A customer asks, "Why does my export fail with error 4012, and how do I fix it?" The reply is wrong. Was it the search or the model?

The reply alone can't tell you, and the two need different fixes. So build a fixed set of real questions, and mark for each one which passages answer it. Then score the halves separately:

- **The search:** did it find the marked passages?
- **The answer:** is it complete, and does every claim come from the passages it was given?

**Rule of thumb.** Score search and answers separately on the same fixed questions. When a reply is wrong, check whether the right passage was found before you change the model.

## A simple example

Two passages answer the question: one says what error 4012 means, and one explains how to fix permissions. The search returns its top 5, with the first of them in 3rd place and the second missing:

```text
found 1 of the 2 that matter       1/2 = 0.5
1 of the 5 returned was relevant   1/5 = 0.2
```

The first score is **recall**, and the second is **precision**. For RAG, recall usually matters more. The model can often ignore a useless passage, but it can't use one it never got.

## A harder example

The chatbot replies: "Error 4012 means your role can't export this project. It also appears when your free trial has ended." There are two problems, and they come from different halves.

**The fix is missing.** The customer asked how to fix it, and the reply doesn't say. That passage was never found, so this is the search's fault. No change to the prompt can help.

**The free trial is invented.** None of the five passages mentions trials. The claim isn't supported by its sources, which is a failure of **faithfulness**. That's the model's fault, and better search may not cure it. Tighten the prompt or try another model.

Now suppose the permissions passage was 12th in the search results. A [reranker](/ai-and-ml/hybrid-search-and-reranking), a slower model that re-sorts them, might lift it into the top 5. Recall goes from 0.5 to 1.0, and the reply may take a tenth of a second longer. With both numbers in front of you, you can decide if that's worth it.

## Watch out for

- **Only asking questions the docs answer.** Include some they don't cover. The right reply is "the docs don't say", and a chatbot that never says it is inventing.
- **Trusting a model as the grader.** It's the practical way to check claims at scale, but compare it with a batch of human grades first (see [Evals](/ai-and-ml/what-are-evals)).
- **Letting the marks go stale.** When help pages change, update which passages count as right, or you'll be scoring against pages that no longer exist.
- **Reading one question's score.** It says little. Average over the whole set, then read the failures.
