---
title: Database Indexing
summary: An index lets a database jump to the rows it needs without reading them all, in exchange for extra work on every write.
date: 2026-09-14
---

## The essentials

Your `orders` table has 10 million rows, and a page shows the orders of customer 4217. With nothing to help it, the database reads all 10 million rows to find a few dozen.

So keep a second, sorted list of one column's values, each with a pointer to its row. That's an **index**. Because it's sorted, the database can jump straight to 4217, as you would in the index of a book.

It isn't free. The list has to be updated whenever a row is added or the column changes, and it takes up space.

**Rule of thumb.** Index the columns that your frequent queries filter and sort by. If a query uses several, put those it matches exactly first and the one it sorts by last. Then check that the database really uses the index.

## A simple example

```sql
CREATE INDEX orders_customer ON orders (customer_id);
```

Most databases store an index as a **B-tree**, a tree whose blocks each hold hundreds of sorted values. Each step down picks the right block out of hundreds. With about 300 values in a block:

```text
3 steps reach 300 × 300 × 300 = 27 million values
```

So for 10 million orders, about three steps find customer 4217, where a full read touches every row. Since the values are sorted, an index on a date column also answers "everything after January 1".

## A harder example

One customer, a wholesaler, has 200,000 orders, and their page is slow even with the index. The page shows only the ten newest. The index finds all 200,000 quickly, but the database then has to fetch and sort them to know which ten to show.

An index on two columns fixes it:

```sql
CREATE INDEX orders_customer_time ON orders (customer_id, created_at);
```

It's sorted by customer, and by time within each customer. The database jumps to the end of the wholesaler's part and reads ten entries. This is a **composite index**.

The order of the columns matters. Next, someone runs a report of all orders from yesterday, for every customer. This index barely helps, because yesterday's orders are spread across every customer's part. It's like looking up a first name in a phone book sorted by last name. That report needs its own index on `created_at`.

## Watch out for

- **Indexing everything.** With five indexes, adding one order means six writes: the row and five index entries. Remove indexes that no query uses.
- **Values that most rows share.** If 90% of orders are "delivered", looking them up through an index means jumping around the table 9 million times. Reading the whole table is faster, so the database ignores the index.
- **Changing the column in the query.** `WHERE lower(email) = …` can't use a plain index on `email`, because the index holds the original spelling. Index `lower(email)`, if your database allows it.
- **Assuming it's used.** Put `EXPLAIN` in front of the query. It shows whether the database will use the index or read the whole table.
