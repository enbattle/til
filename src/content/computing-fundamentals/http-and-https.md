---
title: HTTP and HTTPS
summary: HTTP is the web's format for a request and its answer, and HTTPS sends it through an encrypted connection to a server that has proved who it is.
date: 2026-10-07
---

## The essentials

Your browser has [found a shop's server and connected to it](/computing-fundamentals/ip-tcp-udp-and-dns). Now both sides need an agreed way to say "send me the home page" and "here it is". That format is **HTTP**.

A request names a **method**, which says what kind of action it is, and a path. The response starts with a **status code**: `2xx` worked, `3xx` look elsewhere, `4xx` the request was wrong, `5xx` the server failed.

The server doesn't connect one request with the next, so HTTP is called **stateless**. If the shop runs on several servers, each request may reach a different one.

Plain HTTP can be read and changed by anyone on the way. **HTTPS** is the same HTTP sent through **TLS**, which encrypts it and proves you've reached the real shop.

**Rule of thumb.** Use HTTPS everywhere. Pick the method that says what the request does, because browsers, caches and retrying clients rely on it. Keep things like baskets in a store that every server can reach, not in one server's memory.

## A simple example

```text
GET /products/42 HTTP/1.1            the request
Host: shop.example.com

HTTP/1.1 200 OK                      the response
Content-Type: text/html

<html>...
```

The common methods make different promises:

| Method   | On the shop          | Safe to send twice?          |
| -------- | -------------------- | ---------------------------- |
| `GET`    | Read a product       | Yes, it changes nothing      |
| `PUT`    | Replace the address  | Yes, it ends up the same     |
| `DELETE` | Remove a basket item | Yes, it stays removed        |
| `POST`   | Place an order       | No, that could be two orders |

How does the shop know whose basket it is? After login, the server sends a **cookie**, a small value that the browser returns with every later request.

## A harder example

On café Wi-Fi, someone could copy that cookie from plain HTTP and use your account. Encryption alone wouldn't be enough either, because you might be encrypting to an impostor.

So the server first presents a **certificate**. It ties the shop's name to a public key, and is signed by an authority your browser already trusts. The server proves it holds the matching private key ([how key pairs work](/computing-fundamentals/encoding-hashing-and-encryption)). Then both sides agree on a shared key and encrypt everything.

That takes time. With a server 100 ms away and back:

```text
open the connection      100 ms
agree on encryption      100 ms    (TLS 1.3)
first request, answer    100 ms
```

A page with 30 images can't pay that 30 times. HTTP/1.1 reuses a connection for one request after another. HTTP/2 sends many at once over a single connection. HTTP/3 also stops one lost packet from holding up the others.

## Watch out for

- **Retrying a `POST` blindly.** If the reply is lost, the order may still have gone through. Send a key that identifies the attempt (see [Idempotency](/systems-and-infrastructure/idempotency)).
- **Changing data on a `GET`.** Browsers and crawlers fetch links freely, so a delete link can be triggered by accident.
- **Returning `200` with an error inside.** Monitoring, caches and clients will treat it as a success.
- **An expired certificate.** Browsers will warn visitors away from your site. Renew it automatically.
