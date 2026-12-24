---
title: Tokenization
summary: A language model reads chunks of text called tokens, not letters or words, which decides what you pay and why it slips on digits and spelling.
date: 2026-09-14
---

## The essentials

A customer writes to your support assistant: "My order 1234567 hasn't arrived." You see words and digits. The model sees neither.

First, a program cuts the text into chunks and swaps each one for a number. The chunks are **tokens**, and the program is a **tokenizer**. The model reads and writes only those numbers.

Why chunks? Single letters would make every message very long, and whole words would leave no entry for a typo or a new product name. So the tokenizer is built from a huge sample of text, by repeatedly joining the pieces that most often appear together. Common words end up as one token, and rare ones are split into several.

Tokens are also how you're billed, and how a model's [context window](/ai-and-ml/context-window), the most text it can take in at once, is measured.

**Rule of thumb.** Count cost in tokens, using the tokenizer of the model you call. When a task depends on what's inside a token, such as letters or digits, let code do it.

## A simple example

A tokenizer might cut the customer's message like this (each one cuts differently):

```text
My | order | 123 | 456 | 7 | hasn | 't | arrived | .
```

That's 5 words but 9 tokens, because the number became three, "hasn't" became two and the full stop is one of its own.

For ordinary English, a token averages about three-quarters of a word, so a 750-word help article is about 1,000 tokens. That's good enough for a first estimate.

## A harder example

You add a feature: the assistant reads the order number back digit by digit, to confirm it. Sometimes it gets one wrong. The model was never shown seven digits. It saw `123`, `456` and `7`, and has to recall which digits each chunk stands for. The same thing makes models miscount the letters in a word.

Your code already has the number as text, so have the code format it and let the model write only the sentence around it.

Then you launch in Thailand, and your cost estimate breaks too. The tokenizer saw far less Thai than English, so Thai is cut into smaller pieces. Suppose the same messages take three times as many tokens:

```text
              tokens a message   10,000 messages a day
English       100                1,000,000
Thai          300                3,000,000
```

Those customers cost three times as much to read, and a third as much conversation fits in the window. Measure each language before setting a budget.

## Watch out for

- **Counting with the wrong tokenizer.** Models use different ones, so counts don't carry over. Most providers offer a counting tool.
- **Arithmetic on long numbers.** The chunks don't line up by place value, so sums go wrong. Give the model a calculator [tool](/ai-and-ml/what-are-ai-agents).
- **Invisible differences.** A tab and four spaces can look the same but become different tokens, so models sometimes mix them up when editing code. Run a formatter afterwards.
