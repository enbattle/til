---
title: Context Window
summary: Everything a model reads and writes in one call shares a fixed budget, and filling it costs money and can make the answers worse.
date: 2026-09-14
---

## The essentials

You're building an assistant that answers customers from your company's help center, a few hundred pages long. Beyond its training, the model knows only what you send with each call. How much can you send?

Models measure text in [tokens](/ai-and-ml/tokenization), pieces of about three-quarters of a word. Your instructions, the conversation so far, the articles, the question and the model's reply must together fit under a fixed number of tokens. That limit is the **context window**. It ranges from tens of thousands of tokens to a million or more, depending on the model.

Fitting isn't enough, though. You pay for every token on every call, and a model can overlook a fact buried in a very long input.

**Rule of thumb.** Count your tokens, leave room for the reply, and send the smallest context that still contains the answer. If everything you have is small, just send it all.

## A simple example

Your model has a 100,000-token window, and you send as many articles as you can:

```text
instructions            1,000
conversation so far     8,000
help articles          90,000
question                  200
-----------------------------
left for the reply        800   (about 600 words)
```

A longer answer gets cut off mid-sentence. Sending 80,000 tokens of articles instead leaves 10,800 for the reply.

## A harder example

You switch to a model with a million-token window. The whole help center is 400,000 tokens, so now it all fits. Should you send it every time?

Compare that with searching for the five most relevant articles and sending only those, which is called [retrieval-augmented generation](/ai-and-ml/what-is-rag):

```text
whole help center   400,000 tokens a question
five articles         4,000 tokens a question, 100 times fewer
```

The search also spares the model from hunting through 400,000 tokens. The risk is that the search misses the right article, and then the model never sees it.

If the help center were only three articles, the choice would flip. Send them all, because there's nothing to build and nothing to miss.

In between, try both on real questions. Many providers charge less for text that starts every call in the same way (**prompt caching**), which helps with the cost of sending everything, but not with overlooked facts.

## Watch out for

- **Text dropped without warning.** A raw API usually rejects a call that's too long. A chat product or framework may quietly drop the oldest messages instead, and the model answers without them. Count tokens yourself before sending.
- **Conversations that keep growing.** Each call resends the earlier turns. Summarize the old ones, but keep facts that matter later, such as the customer's plan.
- **Trusting the advertised size.** It says how much is allowed, not how well the model uses it. Test with long inputs of your own.
