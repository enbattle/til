---
title: CAP Theorem
summary: When the network splits a database's copies from each other, each side must either refuse some requests or risk giving wrong answers.
date: 2026-09-14
---

## The essentials

Your shop keeps its stock count on two servers, one in the East and one in the West, so that it survives losing either. One pair of sneakers is left. Then the link between the servers breaks. Both are still running, but neither can reach the other. That's a **network partition**.

A customer in the East buys the pair. A minute later, a customer in the West wants it too. West can't find out what East did, so it has two options:

- **Answer anyway.** The shop stays **available**, but may sell the same pair twice.
- **Refuse.** The data stays **consistent**, meaning nobody is given an out-of-date answer. But a customer is turned away.

There's no third option, because the only cure is to ask East. That's the **CAP theorem**: during a partition, you can have consistency (C) or availability (A), but not both.

**Rule of thumb.** Decide for each kind of data, before it happens. Refuse when a wrong answer is expensive to undo. Answer when it's cheap.

## A simple example

For the sneakers, compare what each option costs:

```text
answer    perhaps one pair sold twice: an apology and a refund
refuse    every customer in the West turned away until the link is back
```

Most shops would answer, and sort out the double sale afterwards. A design that chooses this way is called **AP**: available during a partition.

The product page is easier still. Showing a slightly old description hurts nobody, so always answer.

## A harder example

The shop now offers store credit. A customer has $50, and the link breaks again. They spend it in the East, and then spend the same $50 in the West.

This time, answering hands out money, and people will do it on purpose once they notice. So the choice flips, and West should refuse to spend credit it can't confirm. This is **CP**: consistent during a partition.

You could let East always decide, and have only West refuse. But if East is the one that goes down, nobody can spend credit anywhere. So keep a third copy, in the North, and require two of the three to agree on every change:

```text
East + North   2 of 3 agree   can still accept spending
West           1 of 3         refuses until it can reach another
```

Now a break that cuts off one server stops only that server. The same shop is AP for sneakers and CP for credit.

## Watch out for

- **"Pick two of three."** The P in CAP is for tolerating partitions, and it's often described as one of three things to choose from. Networks break whether you like it or not, so the only choice is between C and A.
- **Thinking it matters only when something breaks.** On a normal day, a write that waits for the other coast takes about 60 ms longer. If you don't wait, a read there can be briefly out of date. That everyday trade is what **PACELC** adds to CAP.
- **Answering with no plan to repair.** Two sides that both accepted changes have to be reconciled later. Decide who wins, and who gets the apology.
- **Labeling a whole product.** Many databases let you choose for each request. Check what yours does by default.
