---
title: Monolith vs. Microservices
summary: One program is simpler to build and run, and splitting it into services lets teams and features go their own way, at the price of a network between them.
date: 2026-09-14
---

## The essentials

You're building an online shop with a catalog, a cart, a checkout and order emails. Is that one program, or four?

As one program, it's a **monolith**. The parts call each other's functions, share a database and are released together. Split up, they're **microservices**: small programs that each own their data, are released separately and talk over a network.

One program is easier to write, test and fix. Its trouble comes with growth. Everyone's changes go out together, so one team's mistake can hold up the rest, and if only the catalog is busy, you still have to run more copies of the whole thing.

Services solve that. In return, every call between them can be slow, fail or happen twice.

**Rule of thumb.** Start with one program, divided inside into clear parts. Split a part out when you can name the problem it solves, and that problem costs more than the network will.

## A simple example

In a monolith, checkout can do everything in one database transaction:

```text
save the order
reduce the stock       if any step fails, all of them are undone
record the payment
```

A team of five can build, release and debug this easily. Now suppose orders, stock and payments were three services, each with its own database. If the payment fails, nothing undoes the order for you. You have to write that yourself, and find out which service failed.

Five people would pay those costs and gain almost nothing.

## A harder example

Three years later the shop has 60 engineers in eight teams. A release goes out once a week, because everyone's changes have to be tested together. And during sales, catalog searches need ten times the servers, while checkout doesn't.

Now the choice flips, but only for one part. The catalog is a good one to split out:

- It has a clear problem of its own, since it needs different scaling.
- It only shows products. The stock count stays with checkout, so the transaction still covers it.
- If it's down, orders already in progress can still finish.

Its team can release every day, and only the catalog gets ten times the servers. Checkout stays in the monolith, where its transaction still works. If it's ever split too, it'll need something like a [saga](/systems-and-infrastructure/saga-pattern) to undo half-finished orders.

## Watch out for

- **Services that can't be released alone.** If changing one means changing three others on the same day, you have the costs of both designs. The dividing lines are in the wrong place.
- **Sharing one database between services.** Then nobody can change a table safely. Each service should own its data, and others should ask it.
- **Splitting before you can see inside.** "Checkout is slow" now has several suspects. Set up [observability](/systems-and-infrastructure/observability) that follows one request across services first.
- **Treating a network call like a function call.** It needs a timeout, careful [retries](/systems-and-infrastructure/exponential-backoff) and a plan for when the other side is down.
