---
title: Command Query Responsibility Segregation (CQRS)
summary: Keep one set of data for making changes and another, shaped for each page, for reading, and accept that the second is briefly behind the first.
date: 2026-09-21
---

## The essentials

Your online shop stores each fact once: customers in one table, products in another, orders in a third. That suits changes, because there's only one place to update. But the "My orders" page needs all of it together, and orders are viewed far more often than they're placed. Every view has to gather the pieces again.

You can keep a second copy, already arranged the way the page shows it. Changes go to the original tables, the **write model**. Pages read from the copy, the **read model**.

Splitting the two this way is **CQRS**, short for command query responsibility segregation. A command is a change, and a query is a read. The copy is updated a moment after the original, so readers can briefly see old data.

**Rule of thumb.** Try an [index](/systems-and-infrastructure/database-indexing) or a [read replica](/systems-and-infrastructure/read-replicas) first. Split reads from writes only when they need very different shapes, and when slightly old data is acceptable.

## A simple example

```text
write model                          read model, one row per order
orders      o1, customer 42          o1 | customer 42 | 2 mugs, 1 teapot |
order_items o1, mug × 2                 $48 | placed
            o1, teapot × 1
products    mug $12, teapot $24
```

The page now reads one row for each order, and joins nothing. The total is 2 × $12 + $24 = $48, worked out once when the order was placed.

When an order is saved, the shop also sends out an **event**, a message saying "order o1 was placed". A small program listens for events and updates the read model. The read model can even be a different kind of database, such as a search engine.

## A harder example

A customer places an order and is sent to "My orders". It isn't there, because the event hasn't been handled yet. They think it failed, and order again.

You can't remove the delay, but you can hide it. After an order, show the details that the write side just returned, or read that one page from the original tables for a short while.

Then an order that has shipped goes back to showing "placed". Events can arrive twice or in the wrong order, and an old "placed" event came in after "shipped". So put the order's full details in every event, and number them:

```text
read model has     o1, version 2, shipped
event arrives      o1, version 1, placed     older than 2, so ignore it
```

Skipping version 1 is safe because version 2 already held everything the page shows. Repeated events become harmless too.

## Watch out for

- **Using it everywhere.** For an app that mostly saves and shows the same records, it means two copies of the data and a program to keep them in step, for nothing. Use it for the one page that needs it.
- **Losing an event.** If the order is saved and the program stops before sending the event, the copy stays wrong until that order changes again, which may be never. The [outbox pattern](/systems-and-infrastructure/outbox-pattern) prevents that.
- **No way to rebuild.** A bug in the listening program will fill the read model with wrong rows. Make sure you can recreate it from the original tables.
- **Thinking you must keep every event.** Storing the events themselves as the main record is a separate idea, called event sourcing. You can use either without the other.
