---
title: Cache Invalidation
summary: A cached copy stays wrong until something removes it, so delete it when the data changes and give every copy an expiry time in case the delete is missed.
date: 2026-09-14
---

## The essentials

Your shop keeps a mug's price, $20, in a [cache](/systems-and-infrastructure/caching), a fast store of copies, so that it doesn't ask the database on every page view. You cut the price to $18. The database knows, but the cache goes on answering "$20", and nothing reports an error.

Getting rid of copies that are out of date is **cache invalidation**. Two methods do most of the work, and they cover for each other:

- **Delete on write.** The code that changes the price also deletes the copy, and the next read fetches the new price.
- **Expiry.** Every copy has a time limit, called its **TTL** (time to live). However it went wrong, it can't stay wrong for longer than that.

**Rule of thumb.** Delete the copy when the data changes, and set a TTL no longer than you can stand the data being wrong. If you can't reach a copy to delete it, give the new version a new name.

## A simple example

```python
def get_price(mug_id):
    price = cache.get(f"price:{mug_id}")
    if price is None:
        price = db.get_price(mug_id)
        cache.set(f"price:{mug_id}", price, ttl=300)
    return price

def set_price(mug_id, new_price):
    db.set_price(mug_id, new_price)
    cache.delete(f"price:{mug_id}")
```

At 1,000 views a second, a TTL of 300 seconds means one database read where there were 1,000 a second × 300 seconds = 300,000. If someone changes the price directly in the database, skipping `set_price`, shoppers see the old one for at most 5 minutes.

The payment step should still read the price from the database. There, even a few seconds out of date is too long.

## A harder example

Now you replace the mug's photo, `mug.jpg`. Copies are on the servers of a **CDN**, which keeps files close to users around the world, and in thousands of browsers.

You can tell the CDN to drop its copies, which is called a **purge**. But you can't reach into anyone's browser. If you allowed browsers to keep the file for a year, some people will see the old photo for a year.

So don't replace the file. Build its name from its contents:

```text
before   <img src="/mug.a1f3.jpg">     may be kept for a year
after    <img src="/mug.7c9e.jpg">     a new name, so nobody has an old copy
```

Only the page that mentions the file has to be fresh. Give the page a short TTL, and the photos a long one.

## Watch out for

- **Writing the new value into the cache.** When two price changes arrive close together, their cache writes can land in the wrong order and leave the older price behind. A delete can't leave a wrong value.
- **A slow reader.** It can read $20 just before your change, and store it just after your delete. This is rare, but it's why every copy needs a TTL even when you delete on write.
- **Everyone missing at once.** When a popular copy goes, many requests can go to the database together (see [Thundering Herd Problem](/systems-and-infrastructure/thundering-herd-problem)).
- **A short TTL everywhere.** Each expiry costs a database read. Ask how long each kind of data may be wrong.
