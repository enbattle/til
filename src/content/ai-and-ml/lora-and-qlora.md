---
title: LoRA and QLoRA
summary: Leave a large model's weights frozen and train a small add-on beside them, so adapting it to a task fits on a single graphics card.
date: 2026-09-15
---

## The essentials

You want a model with 7 billion **weights**, the numbers that decide what it writes, to answer support tickets in your company's voice. You have one graphics card. Continuing a model's training on your own examples is **fine-tuning**, and the usual way adjusts every weight.

That needs far more memory than the model itself, because training keeps several extra numbers for each weight it changes.

But a new writing style is a small change compared with everything the model already knows. So freeze all the original weights, and train a small set of extra numbers that adjusts their output. This is **LoRA** (low-rank adaptation), and the small set is an **adapter**.

If the frozen model still takes up too much of the card, store it in less precise numbers that take a quarter of the space, and train the adapter on top. That's **QLoRA**, with Q for "quantized".

**Rule of thumb.** Use LoRA when you want to change a model's style or its handling of a narrow task. Use QLoRA when the frozen model would leave too little memory to train in.

## A simple example

Most of a model's weights sit in large grids. Take one of 4,096 × 4,096. Instead of training a change to every number in it, LoRA trains two thin grids and multiplies them to get a change of the full size:

```text
train the whole grid   4,096 × 4,096               = 16,777,216 numbers
LoRA, 8 wide           4,096 × 8  +  8 × 4,096     =     65,536 numbers
                                                     256 times fewer
```

The 8 is the **rank**, and you choose it. A higher rank can learn a bigger change, using more memory.

The adapter is a small separate file. You can keep one copy of the model and switch adapters: one for support replies, another for legal summaries.

## A harder example

Will it fit on a card with 16 GB? At 2 bytes a weight:

```text
train everything   7 billion × 16 bytes = 112 GB
                   (2 for the weight, 14 of training extras)
LoRA               7 billion × 2 bytes  =  14 GB frozen, plus the adapter
QLoRA              7 billion × ½ byte   = 3.5 GB frozen, plus the adapter
```

LoRA removes nearly all of the training extras, but 14 GB leaves only 2 GB for the adapter and the working memory of each training step. That's likely to run out.

QLoRA leaves about 12 GB free, so it fits. The price is slower training, since the weights are converted back to higher precision as they're used, and possibly slightly worse answers.

## Watch out for

- **Expecting it to teach facts.** An adapter has the same limits as any fine-tuning. For facts that change, [look them up instead](/ai-and-ml/when-to-finetune).
- **Too low a rank for a big change.** If the task is far from what the model already does, results stall. Raise the rank and compare on test cases.
- **Using an adapter with another model.** It only works with the exact model it was trained on, so record which one that was.
- **Skipping the quality check.** Rounding the weights can cost some accuracy. Test the QLoRA result on your own task, not only on the training examples.
