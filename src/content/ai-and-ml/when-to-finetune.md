---
title: Fine-Tuning vs. Prompting and RAG
summary: Training a model on your own examples changes how it writes, not what it reliably knows, so try the prompt and retrieval first.
date: 2026-09-14
---

## The essentials

You want a model to draft replies to 5,000 support tickets a day, and its drafts aren't good enough. The tempting fix is to train it on your help center so it "knows the product". Training a finished model further on your own examples is **fine-tuning**.

But fine-tuning mostly changes how a model responds, such as its tone and format. It's unreliable for teaching facts, and when your refund policy changes, the model keeps stating the old one.

So ask what's wrong with the drafts:

- **It misunderstands the task:** improve the prompt. That takes minutes.
- **It lacks facts:** look them up and put them in the prompt, which is [retrieval-augmented generation](/ai-and-ml/what-is-rag). That takes days.
- **It knows what to say but won't say it the right way, even with a good prompt:** consider fine-tuning. That takes weeks.

**Rule of thumb.** Put instructions in the prompt and changing facts in retrieval. Fine-tune only when tests show that the prompt can't hold a behavior, or holds it at a cost you can't afford.

## A simple example

One draft in fifty comes back in a broken format, so your ticket system rejects it:

```text
5,000 tickets a day ÷ 50 = 100 broken drafts a day
```

This is about behavior, so it looks like a job for fine-tuning. But many providers can force the output to match a format you define. That needs no training, and it brings the broken drafts to about zero.

The drafts also don't sound like your team. Three good replies in the prompt as examples fix most of that (see [Prompt Engineering](/ai-and-ml/prompt-engineering)).

## A harder example

A year later the prompt has grown to 6,000 [tokens](/ai-and-ml/tokenization) (words or pieces of words) of style rules and examples, sent with every ticket:

```text
5,000 tickets a day × 6,000 tokens = 30 million tokens a day, before any ticket text
```

The replies are good, but the bill isn't. Now fine-tuning may pay off. You have thousands of approved replies to train on, and a small, cheap model trained on this one task may match the large one with no style rules in the prompt.

Compare it honestly first. Many providers discount text that's repeated at the start of every call, which cuts that bill without any training. If the gap is still large, run your [evals](/ai-and-ml/what-are-evals), a fixed set of test tickets with scores, on both and see whether the small model really keeps up.

Policies still come from retrieval either way, because they change.

## Watch out for

- **Underestimating the examples.** You need hundreds or thousands, checked by someone who knows your policies. The model copies the mistakes in them too.
- **Counting only the training run.** Expect several rounds, and a tuned model you host yourself costs money even when idle.
- **Assuming you must retrain everything.** Methods such as [LoRA](/ai-and-ml/lora-and-qlora) train a small add-on for far less.
- **Fine-tuning for privacy.** Privacy depends on where the model runs and where your data goes, not on whether you trained it.
