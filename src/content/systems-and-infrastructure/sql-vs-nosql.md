---
title: SQL vs. NoSQL
summary: SQL databases keep connected data correct and answer new questions easily, and NoSQL databases give up some of that to do one job at great scale.
date: 2026-09-14
---

## The essentials

You're building an online store with customers, orders and products. Which kind of database should hold them?

A **relational** database, also called a SQL database, keeps each kind of thing in a table with fixed columns. An order points to its customer, and a query can combine tables in any way you like. Several changes can be made together, so that all of them happen or none do.

**NoSQL** is a name for the rest, and they differ a lot:

- **Document stores** keep each record whole, often as JSON.
- **Key-value stores** look up one value by its key, very fast.
- **Wide-column stores** spread huge tables over many machines, grouped by a key.

Most of them are quickest when you know in advance exactly how you'll read the data.

**Rule of thumb.** Start with a relational database. Add a NoSQL one for data that has outgrown a single server or doesn't fit fixed columns, once you know how it'll be read. Using both is normal.

## A simple example

The same order, stored both ways:

```text
relational                         document
customers   c1, Alex               { "id": "o1", "total": 42,
orders      o1, customer c1, 42      "customer": { "id": "c1",
                                                   "name": "Alex" } }
```

The document needs one read and no combining. But Alex's name is copied into every order. When Alex changes it, the relational version updates one row, and the document version has to update them all, or show the old name.

For the store, relational wins. Checkout has to create the order and reduce the stock together, or not at all. And when someone asks "who bought a mug in March and a teapot since?", you can just write the query.

## A harder example

The store now runs its own deliveries, and 200,000 vans report their position every 4 seconds:

```text
200,000 vans ÷ 4 seconds = 50,000 writes a second
```

That's more than one ordinary relational server is likely to handle. You could split the table across servers yourself, but then combining tables and changing them together gets hard. Those are the things you chose it for.

And this data needs neither. The reads are always the same: "where has van 812 been in the last hour?" Nothing else has to change along with it.

So the choice flips. A wide-column store such as Cassandra keeps each van's positions together, and spreads the vans over many machines. Add machines, and it takes more writes. Orders and customers stay where they are.

## Watch out for

- **Choosing NoSQL "for scale" too early.** One well-run relational server goes a long way. Work out your real writes per second first.
- **Questions you didn't plan for.** A store laid out by van can't easily tell you which vans were near the airport at noon. You'd need a second copy, arranged for that question.
- **"No schema" means no work.** The shape of the data still matters. Your code now has to check it, and cope with records in last year's shape.
- **Assuming reads are up to date.** Many of these stores can return a slightly old value unless you ask otherwise. Check your product's default (see [CAP Theorem](/systems-and-infrastructure/cap-theorem)).
