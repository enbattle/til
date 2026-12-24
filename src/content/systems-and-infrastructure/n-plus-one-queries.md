---
title: The N+1 Query Problem
summary: Code that runs one query for a list and another for each item gets slower as the list grows, and fetching the related rows together fixes it.
date: 2026-09-15
---

## The essentials

Your page shows 50 blog posts with their authors' names. The code fetches the posts with one query, then loops over them and fetches each author. That's 1 + 50 = 51 queries for one page.

Each query is quick for the database. What costs time is the trip there and back, and the 51 trips happen one after another. For a list of N items, that's N + 1 trips, which gives the **N+1 query problem** its name.

It's easy to miss. With 5 posts in your test data the page feels instant. And many programs use an **ORM**, a library that turns rows into objects, which can run a query behind the scenes when you only write `post.author`.

**Rule of thumb.** Never run a query inside a loop over rows. Collect what the loop needs, and fetch it all in one or two queries first.

## A simple example

This is the loop. Each time round, it makes another trip to the database:

```python
posts = db.query("SELECT * FROM posts LIMIT 50")
for post in posts:
    post.author = db.query("SELECT * FROM users WHERE id = ?", post.author_id)
```

Every post has one author, so ask for the names in the same query. Combining two tables like this is a **join**:

```sql
SELECT posts.*, users.name
FROM posts JOIN users ON users.id = posts.author_id
LIMIT 50
```

If each trip takes 1 ms:

```text
             50 posts   500 posts
loop         51 ms      501 ms
join         ~1 ms      a little more
```

## A harder example

Now each post also shows its comments, about 100 each. You use a join again, and the page gets slower. A join returns one row for every comment, and each row repeats the whole post. With posts of 10 KB:

```text
join          50 × 100 = 5,000 rows, each with a copy of its post
              5,000 × 10 KB = 50 MB
two queries   50 posts × 10 KB = 0.5 MB, plus the comments on their own
```

So when each item has many related rows, use a second query, and match the results up in your code:

```sql
SELECT * FROM comments WHERE post_id IN (1, 2, 3, …)
```

That's 2 trips, however many posts there are. Use a join when each item has one related row, such as an author.

An ORM can do either if you say in advance what you'll need. In Django these are `select_related` for a join and `prefetch_related` for a second query. This is called **eager loading**.

## Watch out for

- **Testing only the output.** The page looks right either way. Add a test that counts the queries, such as "this page makes at most 3", and it fails when someone adds a query to the loop.
- **Loops in background jobs.** Nobody is watching the page load, so a nightly job can make 100,000 trips unnoticed. Look for many near-identical queries in the database's log.
- **Fetching everything just in case.** Loading comments that the page never shows is also waste. Ask for what this page uses.
- **Blaming the count when one query is slow.** If two queries still take a second, one of them probably needs an [index](/systems-and-infrastructure/database-indexing).
