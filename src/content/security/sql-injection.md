---
title: SQL Injection and Parameterized Queries
summary: Pasting user input into a SQL string lets the input change the query, so write the query with placeholders and pass the values separately.
date: 2026-09-14
---

## The essentials

Your login code builds a query by pasting in the email that someone typed. For a normal email, that works. But if the "email" contains SQL, the database runs it, because all it receives is one string. It can't tell which part you wrote and which part the visitor did.

An attacker can use that to log in as someone else, read other tables or delete data. This is **SQL injection**.

The fix is to keep the two apart. Write the query with a placeholder where each value goes, and pass the values separately. Whatever they contain, they're treated only as values. That's a **parameterized query**, and practically every database library supports it.

**Rule of thumb.** Never build SQL by joining strings with user input. Use placeholders for values. For anything that can't be a placeholder, such as a column name, choose from a fixed list in your code.

## A simple example

```python
# Dangerous
db.execute(f"SELECT * FROM users WHERE email = '{email}'")

# Safe
db.execute("SELECT * FROM users WHERE email = ?", (email,))
```

Someone types `' OR '1'='1` as their email. The first version sends this:

```sql
SELECT * FROM users WHERE email = '' OR '1'='1'
```

`'1'='1'` is always true, so every user comes back. If the code logs in the first one, the attacker is in.

The second version looks for a user whose email is literally `' OR '1'='1`. There isn't one.

## A harder example

Now your admin page lets people sort users by a column they pick, so you write `ORDER BY ?`. In many databases it runs, but the order doesn't change. A placeholder holds only a value, so the database sorts by the fixed text "name", which is the same for every row.

The tempting fix is to paste the column name into the string, and that brings the hole back. Look it up instead:

```python
columns = {"name": "name", "joined": "created_at"}
column = columns.get(choice, "name")
db.execute(f"SELECT * FROM users ORDER BY {column}")
```

This does join strings, but only ones that you wrote. Whatever the user sends, the result is `name` or `created_at`.

## Watch out for

- **Cleaning the input instead.** Removing or doubling quotes by hand has to be right in every query, forever. One missed spot is enough.
- **Raw queries in an ORM.** An ORM, a library that writes SQL for you, is normally safe. Its raw-query option isn't, if you paste input into it. Use placeholders there too.
- **Trusting data because it's already stored.** A name saved safely last year can still attack when you paste it into a new query. Use placeholders for every value, wherever it came from.
- **An over-powerful database account.** If something slips through, an account that can't drop tables limits the damage.
