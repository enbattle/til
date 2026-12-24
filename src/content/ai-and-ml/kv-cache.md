---
title: KV Cache
summary: A model keeps notes on every token it has read so it never redoes that work, and those notes often limit how many chats one machine can serve.
date: 2026-09-14
---

## The essentials

You're 4,000 [tokens](/ai-and-ml/tokenization) into a chat with a model, a token being a word or a piece of one. The model writes its reply one token at a time, and to choose each one it looks back over everything so far. Rereading 4,000 tokens for every new one would be painfully slow.

It doesn't have to. For each token it reads, the model works out two lists of numbers: a **key**, which says what the token is about, and a **value**, which holds what it contributes. Neither changes when more text is added after it.

So the model works them out once and keeps them. That store is the **KV cache**.

The price is memory. Every token of every live chat has to stay in it.

**Rule of thumb.** The KV cache swaps repeated work for memory, and that memory grows with tokens per chat times the number of chats. When you serve a model yourself, budget for it, and keep shared text at the start of the prompt so its cache can be reused.

## A simple example

The model writes a 500-token reply to your 4,000-token chat:

```text
without the cache   500 steps × at least 4,000 tokens = at least 2,000,000 tokens processed
with the cache      4,000 once, then 500 new ones     = 4,500 tokens processed
```

The first pass over the chat is called **prefill**, and writing the reply is **decode**. Each new token is still compared with all the stored keys, but that costs far less than working them out again.

## A harder example

Now you run the model for many people. How many chats fit on one graphics card? Take a model whose keys and values come to 128 KiB a token, on a card with 24 GiB left after loading the model:

```text
one 4,000-token chat    4,000 × 128 KiB   ≈ 500 MiB
chats that fit          24 GiB ÷ 500 MiB  ≈ 49
```

Then someone pastes in a 128,000-token document:

```text
128,000 × 128 KiB ≈ 15.6 GiB
```

That one chat takes the space of 32 others, so only about 17 ordinary chats fit beside it. The card may have plenty of computing power left, but its memory is full. This is why long contexts are expensive to serve.

One saving is sharing. If every chat opens with the same 1,000 tokens of instructions, the server can keep one copy of that part and reuse it. Providers sell this as **prompt caching**, usually at a lower price for the repeated text.

## Watch out for

- **Sizing a server by the model alone.** The model's own weights, the numbers it learned in training, are loaded once, but each chat adds its own cache. Work out the memory for your longest chats too.
- **Changing the start of the prompt.** Reuse works only up to the first difference. A timestamp on the first line means nothing after it can be reused, so put anything that varies at the end.
- **Mistaking it for an answer cache.** It saves work on the text the model has read. The reply is still generated fresh each time.
