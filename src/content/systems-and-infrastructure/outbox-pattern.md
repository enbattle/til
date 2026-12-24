---
title: Outbox Pattern
summary: Save the message in the same transaction as the data, and let a separate program send it, so that a crash can't leave one without the other.
date: 2026-09-15
---

## The essentials

A customer places an order. Your service saves it in the database, then sends an "order created" message, so that the warehouse can ship it. If the service crashes between the two, the order exists and the warehouse never hears. Send the message first, and a crash can announce an order that was never saved.

The database and the messaging system are separate, so nothing makes them change together. This is the **dual-write problem**.

The fix is to write to only one of them. Save the message as a row in the same database, in the same transaction as the order. Either both are saved or neither is. A separate small program, called a **relay**, reads the waiting rows and sends them. The table of waiting messages is the **outbox**.

**Rule of thumb.** If a change must be announced, save the announcement in the same transaction as the change. Expect a message to be sent twice now and then, and make every receiver able to handle that.

## A simple example

```sql
BEGIN;
INSERT INTO orders (id, customer_id, total) VALUES ('o1', 'c1', 42.00);
INSERT INTO outbox (id, type, body, sent)
  VALUES ('e1', 'order created', '{"order": "o1"}', false);
COMMIT;
```

Every second, the relay looks for rows that haven't been sent, sends each one to the [message queue](/systems-and-infrastructure/message-queues) and marks it as sent.

If the service crashes before `COMMIT`, there's no order and no message. If it crashes afterwards, both rows are there, and the relay sends the message up to a second later.

## A harder example

Now the relay itself crashes, right after sending `e1` and before marking it:

```text
relay sends e1        the warehouse packs a box
relay crashes         e1 still says "not sent"
relay restarts        sends e1 again
```

The gap between two systems is back, one step along. It can't be closed completely, but this side of it is safer: a message may arrive twice, and is never lost.

So the warehouse has to notice repeats. It stores the ID of each message it has handled, in the same transaction as the work. When `e1` comes a second time, it's already there, and no second box is packed (see [Idempotency](/systems-and-infrastructure/idempotency)).

As traffic grows, asking the database every second may become too slow or too much work. Then a tool such as Debezium can read the database's own log of changes, and pass on new outbox rows almost at once. This is **change data capture**. It's one more system to run, so start with the simple version.

## Watch out for

- **A table that only grows.** Delete sent rows regularly, or looking for unsent ones gets slower and slower.
- **Two relays sending the same row.** If you run several, each must claim its rows first. In PostgreSQL, `FOR UPDATE SKIP LOCKED` does this.
- **A relay that stops quietly.** Orders still work, so nobody notices. Set an alert on the age of the oldest unsent row.
- **Using it when a lost message is harmless.** For a page-view count, just send the message after saving.
