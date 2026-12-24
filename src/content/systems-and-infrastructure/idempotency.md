---
title: Idempotency
summary: If repeating a request has the same effect as sending it once, you can retry safely whenever you don't know whether the first try worked.
date: 2026-09-14
---

## The essentials

You click "Place order" for $40, and the request times out. Perhaps it never arrived. Or perhaps your card was charged and only the reply was lost. From your side the two look the same. Don't retry, and you may never get your order. Retry, and you may pay twice.

The way out is to make repeating harmless. An action is **idempotent** if doing it several times leaves things as they would be after doing it once.

Some actions already are, such as "set the address to 12 Elm Street". "Charge $40" isn't. To fix that, give each purchase its own ID and send it with every try. The server remembers the IDs it has handled, and doesn't act twice on the same one. That ID is an **idempotency key**.

**Rule of thumb.** Assume that any request that can time out will be sent twice. If it changes something, either say what the end result should be, or send a key and let the database refuse the repeat.

## A simple example

```text
first try    key 7f3a, charge $40   →  charged, receipt #981 saved with 7f3a
             the reply is lost
second try   key 7f3a, charge $40   →  7f3a is known, so return receipt #981
```

The app creates the key once, when the checkout page opens, and sends it with every click and every retry of that order. A later purchase gets a new key.

For a database update, naming the end result is often enough. "Set order 123 to paid" can run twice. "Add 1 to the count" can't. Don't read 7 and write "set the count to 8", because someone else's update may land in between. Give it a key.

## A harder example

You're impatient and click again while the first request is still running. The server looks up 7f3a, finds nothing yet, and starts a second charge. Checking first and saving later leaves a gap.

So save the key before charging, in a column where the database allows no duplicates:

```text
1. Insert key 7f3a, marked "in progress".   A second insert is refused.
2. Charge the card, passing 7f3a on to the payment company.
3. Save the receipt with the key.
```

The second request fails at step 1 and is told "already in progress".

What if the server crashes between steps 2 and 3? The card is charged and there's no receipt. After a while, a retry has to be allowed to pick up a key that's stuck "in progress" and run step 2 again. That's why step 2 passes the key on. The payment company recognizes it and doesn't charge again.

## Watch out for

- **Making a new key for each retry.** The server then sees a new purchase every time.
- **The same key with different details.** If 7f3a comes back asking for $90, something is wrong in the app. Store the original details with the key, and refuse a mismatch.
- **Forgetting background work.** Most [message queues](/systems-and-infrastructure/message-queues) sometimes deliver a message twice. The code that handles it needs the same protection.
- **Deleting keys too early.** Keep them for longer than anyone will go on retrying. A day or more is common.
