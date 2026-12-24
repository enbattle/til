---
title: Same-Origin Policy and CORS
summary: Browsers let a page send requests to other addresses but hide the answers, unless the other server says that page may read them.
date: 2026-10-14
---

## The essentials

Your dashboard at `https://app.shop.com` loads orders from `https://api.shop.com`. The server receives the request and answers, but the browser reports an error and your code gets nothing.

The browser did that on purpose. An address's scheme, host and port together make up its **origin**, and JavaScript from one origin can't read responses from another. This is the **same-origin policy**. Without it, a page you opened could read your email in the background, using your login.

But sometimes you want to allow it. The server can add a header that names the origin that may read its answers. That's **CORS** (cross-origin resource sharing).

**Rule of thumb.** Fix a CORS error on the server that sends the answer, by naming the origin you trust, or `*` if the data is public. And remember that CORS is about who may read a response. Don't rely on it to stop requests from being sent.

## A simple example

The API adds one header to its answers:

```text
Access-Control-Allow-Origin: https://app.shop.com
```

The browser compares it with the page's own origin. They match, so your code gets the orders. A page on any other origin still gets nothing.

These all count as different origins from `https://app.shop.com`:

```text
https://api.shop.com        different host
http://app.shop.com         different scheme
https://app.shop.com:8443   different port
```

For public data, such as a price list, the header can be `*`, meaning anyone.

## A harder example

Now the dashboard changes an order with a `PUT`, and it fails again. The browser's network log shows a request you never wrote:

```text
OPTIONS /orders/17
Origin: https://app.shop.com
Access-Control-Request-Method: PUT
```

For anything beyond what a plain HTML form could send, the browser asks permission first. This is a **preflight**. The server has to answer that it accepts `PUT` from this origin, and only then does the real request go out.

Then you add login cookies, and it fails once more. Cookies need permission from both sides. Your code has to ask for them with `credentials: "include"`, and the server has to send `Access-Control-Allow-Credentials: true`. In that case `*` isn't accepted. The server must name the origin.

## Watch out for

- **Copying back whatever origin asks.** It makes the error go away. But together with cookies, it can let any website read your users' data. The header holds only one origin, so to trust several, compare the request's `Origin` with a fixed list and send it back only if it's there.
- **Relying on CORS to block changes.** A plain form on another site is sent with no preflight. Protect actions against [CSRF](/security/csrf), where another site sends requests as your user.
- **Treating it as access control.** Only browsers apply these rules. A script or `curl` ignores them, so the API still has to check who is calling.
- **Debugging the wrong thing.** An API that crashes often sends its error without the CORS header, so the browser shows a CORS error. Check the server's own log.
