---
title: AI Agents and Tool Use
summary: A model only writes text, so it asks your code to act for it, and an agent is that exchange run in a loop where the model picks each next step.
date: 2026-09-14
---

## The essentials

A customer writes to your shop's assistant: "Where is order 4417, and can I get a refund?" A language model can't answer alone. It only produces text, so it can't see your orders or move money.

So you give it a list of functions it may ask for. It replies with a request to call one, your code runs it, and your code hands back the result. Each function is a **tool**, and the exchange is **tool use**, or **function calling**. The model never runs anything itself.

Now repeat that in a loop, letting the model choose each step from what the last one returned, until it has an answer. That's an **AI agent**.

**Rule of thumb.** Use an agent when the next step depends on the last result, and have a person approve any step that's hard to undo. If the steps are always the same, write them as code. Either way, put the safety checks in your code, not in the prompt.

## A simple example

Answering "Where is order 4417?" takes one tool:

```text
You offer    lookup_order(order_id)
             "Find an order by its number. Returns status, items and total."
Model asks   lookup_order("4417")
Code returns { status: "shipped", total: 59.00 }
Model says   "Order 4417 has shipped."
```

The model chooses by reading the name, description and parameters, so say what the tool does and when not to use it. Give each tool one job, and offer only the ones the task needs. Every description takes space in the [context window](/ai-and-ml/context-window), and similar tools are easy to mix up.

## A harder example

The customer replies that the parcel never came. The agent looks up the tracking, sees it was delivered to an old address, checks when the address was changed, and decides a refund is due. You couldn't have scripted those steps, because each one depended on the last.

But `refund_order` moves money, and the model can be wrong or be tricked by text it reads ([prompt injection](/ai-and-ml/prompt-injection)). So your code has to hold the line:

- Take the customer from the logged-in session, never from the model, and refuse orders that aren't theirs.
- Refuse any amount above the order's total.
- Ask a person to approve the refund with a button the model can't press.

## Watch out for

- **Loops with no limit.** A confused agent can repeat the same call for hours, and every pass is another paid model call. Cap the number of steps and the time.
- **Errors that say only "failed".** Return something the model can act on, such as "No order 4471. Ask the customer to check the number."
- **Calls that run twice.** The model may retry after a timeout. Make refunds [idempotent](/systems-and-infrastructure/idempotency), so a repeat doesn't pay again.
- **Judging by one good run.** An agent's steps differ each time, so measure it over many tasks with [evals](/ai-and-ml/what-are-evals).
