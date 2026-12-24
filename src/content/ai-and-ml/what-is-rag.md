---
title: Retrieval-Augmented Generation (RAG)
summary: Look up the passages that answer a question and put them in the prompt, so the model answers from text in front of it instead of from memory.
date: 2026-09-14
---

## The essentials

A customer asks your support chatbot, "Why does my export fail with error 4012?" The model has never seen your help docs, so it may invent a fluent, confident and wrong explanation. That's called **hallucination**.

So look the answer up first. Search your docs for the passages closest to the question, paste the best few into the prompt, and ask the model to answer from them. This is **retrieval-augmented generation (RAG)**.

The model isn't changed, only what it reads. To update its knowledge, you edit a document and add it to the search again. And each answer can point to the passage it came from.

**Rule of thumb.** Use RAG when the answer is written down somewhere, in documents that change or are too many to send every time. Put most of your effort into the search, because the model can only answer as well as what it's handed.

## A simple example

Ahead of time, split each help page into passages of a few hundred words, called **chunks**, and index them for search. When the question arrives, build a prompt like this:

```text
Answer only from the passages below, and cite the one you used.
If they don't cover the question, say so.

[1] Error 4012: export permission denied. Your role isn't allowed
    to export this project.
[2] Export file formats...

Question: Why does my export fail with error 4012?
```

The model replies, "Your role isn't allowed to export this project [1]."

Searching by meaning ([vector search](/ai-and-ml/vector-search)) finds passages worded differently from the question. It can be weak on exact strings such as "4012", so many systems [add keyword search](/ai-and-ml/hybrid-search-and-reranking).

## A harder example

The next customer writes, "I can't download my report." The cause is the same, but the search returns passages about browser downloads. The model answers from those, confidently and wrongly. No prompt can fix that, because the right passage never arrived. When an answer is bad, look at what was retrieved before you blame the model.

Then your manager asks the bot, "How many customers hit error 4012 last month?" No passage says so, however good the search is. That needs a database query. "Summarize everything we know about exports" fails too, because the top few passages aren't everything.

RAG finds answers that somebody has written down. It doesn't count, and it doesn't read the whole collection.

## Watch out for

- **Using it for a tiny collection.** If your docs are a few short pages, put them all in the prompt. There's no search to build or to get wrong.
- **Trusting the passages.** Anyone who can write a page or ticket you index can plant instructions in it (see [Prompt Injection](/ai-and-ml/prompt-injection)).
- **Assuming it ends hallucination.** The model can still misread a passage or go beyond it. [Test the search and the answers separately](/ai-and-ml/rag-evaluation).
- **Teaching facts by training instead.** [Fine-tuning](/ai-and-ml/when-to-finetune) shapes how a model writes. It's unreliable for facts, and goes out of date with them.
