---
title: Partitioning vs. Sharding
summary: Partitioning splits a big table into pieces that are easier to manage, and sharding puts the pieces on different servers when one can't cope.
date: 2026-09-15
---

## The essentials

Your shop's `orders` table gains 10 million rows a month. After five years it holds 600 million, reports are slow, and deleting old orders takes hours. You can split it in two ways:

- **Partitioning** divides the table into smaller pieces by a rule, such as one for each month. They usually stay on the same server, and your queries still see one table.
- **Sharding** puts the pieces on different servers. Each server, or **shard**, holds some of the rows, and every query has to be sent to the right one.

The first makes a big table easier to work with. The second adds capacity, because more machines share the work. But it also makes anything that touches two pieces harder.

**Rule of thumb.** Partition first. Shard only when one server can't hold the data or keep up with the writes, and split by the column that your most frequent queries already use.

## A simple example

Most databases can partition by month for you. You say which column decides the piece, and create one piece for each month:

```sql
CREATE TABLE orders (id bigint, customer_id bigint, created_at timestamp)
  PARTITION BY RANGE (created_at);

CREATE TABLE orders_2026_06 PARTITION OF orders
  FOR VALUES FROM ('2026-06-01') TO ('2026-07-01');
```

```text
five years   5 years × 12 pieces a year = 60 pieces of about 10 million rows
June report  reads 1 piece and skips the other 59
old month    drop one piece in moments, not 10 million single deletes
```

The database sees from the dates in your query which pieces it needs, so your code doesn't change. All the pieces are still on one server, sharing its disk and CPU.

## A harder example

The shop keeps growing, and one server can no longer keep up with the writes. The pieces already exist, so why not put each month on its own server?

Because every new order belongs to this month. One server would take all the writes, and the others would sit idle. The rule that made cleanup easy is wrong for spreading the load.

So split by customer. The column you choose is the **shard key**:

```text
shard = hash(customer_id) % 4

"my orders"        one customer, so ask 1 shard
"all June orders"  every customer, so ask all 4 and combine
```

New orders now spread over four servers, and the page that customers open most still asks only one. The June report got more expensive, and that's the price.

You can also use both, by splitting each shard's table by month. Then old orders are still easy to drop.

## Watch out for

- **Changes that cross shards.** Moving money between customers on two servers is no longer one transaction. Choose a key that keeps what changes together in one place, or use a [saga](/systems-and-infrastructure/saga-pattern), a series of steps that each have an undo.
- **One very busy customer.** Hashing spreads customers evenly, not their traffic. Give a giant customer a shard of their own.
- **Adding a shard later.** Going from `% 4` to `% 5`, a row stays only if both give the same answer, which is 4 of every 20 hash values. The other 16 ÷ 20 = 80% of the rows move. With [consistent hashing](/systems-and-infrastructure/consistent-hashing), only the new shard's share moves, about 1 in 5.
- **Sharding too early.** An [index](/systems-and-infrastructure/database-indexing), a bigger server or [read replicas](/systems-and-infrastructure/read-replicas) may be enough for years. Try those first.
