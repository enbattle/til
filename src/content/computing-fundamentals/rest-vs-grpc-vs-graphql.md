---
title: REST vs. gRPC vs. GraphQL
summary: Three styles of API that differ in who decides the shape of an answer, and suit public clients, screens with varied needs and internal services.
date: 2026-10-07
---

## The essentials

Your shop's page for a mug needs the product, its price and three reviews. The browser has to ask your server for them, and there are three common styles for that conversation:

- **REST** gives each thing its own URL, such as `/products/42`, and uses ordinary [HTTP](/computing-fundamentals/http-and-https) methods. The server decides what comes back.
- **GraphQL** has one URL, and the client sends a query listing exactly the fields it wants.
- **gRPC** makes a call to another server look like calling a function. Both sides share a file that defines the messages, and the data travels in a compact binary form.

**Rule of thumb.** Use REST for public APIs and when caching matters, GraphQL when several kinds of client need different data, and gRPC between services that you control.

## A simple example

With REST, the page takes three requests:

```text
GET /products/42                   40 fields, and the page uses 4
GET /products/42/price
GET /products/42/reviews?limit=3
```

With GraphQL it takes one, and nothing extra comes back:

```graphql
{
  product(id: 42) {
    name
    price
    reviews(limit: 3) {
      stars
      text
    }
  }
}
```

That helps most when a phone app and a website each want a different set of fields. REST has its own advantage here. Browsers and [CDNs](/systems-and-infrastructure/caching) can keep a copy of a `GET` response, so the next visitor may not reach your server at all. GraphQL queries are usually sent as `POST`, which they don't cache.

## A harder example

The page now shows who wrote each review, so the client adds `author { name }` to the query. It looks like one more field. But a simple GraphQL server looks up each author separately:

```text
3 reviews    1 product + 1 list of reviews + 3 authors   =  5 database queries
50 reviews   1 product + 1 list of reviews + 50 authors  = 52 database queries
```

This is the [N+1 query problem](/systems-and-infrastructure/n-plus-one-queries). The server team has to collect the author IDs and fetch them together, which brings 52 back to 3. The client's freedom has become the server's work.

Behind the page, your backend also calls a pricing service hundreds of times a second. No browser is involved, and you own both ends. So choosing fields and caching by URL are worth little, while small messages and generated, type-checked code are worth a lot. That's where gRPC fits.

Many systems use both: REST or GraphQL for the outside, and gRPC inside.

## Watch out for

- **Unlimited GraphQL queries.** A client can nest authors inside reviews inside authors and bring down your database. Limit the depth and the total cost.
- **Calling gRPC from a browser.** Browsers can't do it directly. You need a variant called gRPC-Web, usually with a proxy that translates.
- **Debugging gRPC by eye.** The messages are binary, so you need tools that know the message definitions.
- **Breaking existing clients.** In all three, add fields freely, but don't remove or rename one that someone may still use.
