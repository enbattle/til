---
title: Database Connection Pooling
summary: Opening a database connection can cost more than the query, so keep a few open and share them, within what the database can handle in total.
date: 2026-09-15
---

## The essentials

Each request to your storefront looks up one product. The query takes 2 ms, but first the server has to connect to the database: open a network link, agree on encryption and log in. Say that takes 20 ms. If every request opens its own connection, 20 of every 22 ms is spent getting ready.

So open some connections once, and keep them. A request borrows one, runs its query and gives it back for the next request. This is a **connection pool**.

The pool also has a second job. A database can handle only so many connections, and the pool's size limits how many each server may use.

**Rule of thumb.** Reuse connections through a pool. Divide the database's limit, less a few spare, by the largest number of servers you'll ever run, and give each pool no more than that. Always return a connection, even after an error.

## A simple example

One server handles 500 requests a second:

```text
no pool     20 ms + 2 ms = 22 ms of database time for each request
pool        2 ms

connections busy at once   500 a second × 0.002 s = 1 on average
```

That's surprisingly few. Bursts and slower queries need more, and a pool of 10 leaves plenty of room.

If all 10 are out, the next request waits for one to come back. So when a pool is too small, you usually see slow responses first, not errors.

## A harder example

To be safe, you give each of your four servers a pool of 20. The database allows 100 connections, and 4 × 20 = 80 fits.

Then a sale starts, and you add servers to cope with the traffic:

```text
10 servers × 20 connections = 200, but the database allows 100
```

Some servers can't connect at all. The servers you added to help have caused an outage. A bigger limit isn't a free fix either, because each open connection uses memory in the database, even when idle.

So work backwards from the limit. Keep 10 spare for administration:

```text
(100 − 10) ÷ 10 servers = 9 connections each
```

That's still far above the 1 that each server needs on average. If you expect many more servers, put a shared pool such as PgBouncer between them and the database, so that it sees one modest set of connections.

## Watch out for

- **Connections that never come back.** If an error skips the line that returns the connection, it's gone. After ten such errors, a pool of 10 is empty. Return it in a `finally` block, or whatever your language has for "always do this".
- **One slow query using up the pool.** At 2 seconds each, five slow requests a second hold 5 a second × 2 seconds = 10 connections, and every other request waits. Limit how long a query may run.
- **Waiting forever.** Some pools have no time limit by default. Set a short one, so that you get a clear "pool is full" error.
- **Holding a connection while doing something else.** Don't call a payment service in the middle of a transaction. The connection sits unused the whole time.
