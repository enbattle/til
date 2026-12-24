---
title: Proxies and Load Balancers
summary: A proxy passes requests along for one side, and the kind in front of your servers can spread the load and skip the ones that are down.
date: 2026-09-26
---

## The essentials

Your online shop runs on 10 identical servers, but customers know only one address. Something has to answer at that address, pick a server for each request, and stop picking one that has crashed.

A server that passes requests between a client and the server it wants is a **proxy**. There are two kinds, depending on whose side it's on:

- **In front of your servers**, it's a **reverse proxy**. Customers talk to it and never see what's behind it. One that spreads requests across several servers is a **load balancer**.
- **In front of your clients**, such as office laptops or your own servers calling out, it's a **forward proxy**. It controls and logs what leaves.

**Rule of thumb.** Use a reverse proxy to share out and shield what comes in, and a forward proxy to control what goes out. Run at least two of either, because if a lone one fails, everything behind it is cut off.

## A simple example

On sale day the shop gets 5,000 requests a second, and one server handles 500:

```text
servers needed      5,000 a second ÷ 500 a second = 10
with 2 spares       12 servers
after one crashes   11 × 500 a second = 5,500 a second, still enough
```

The load balancer hands requests to the servers in turn, which is called **round robin**. Every few seconds it also asks each server for a small page such as `/health`. A server that fails this **health check** a few times in a row gets no more requests until it passes again.

## A harder example

Now checkout should run on its own servers, so a rush of browsing can't slow down payments. Whether the balancer can do that depends on how much of a request it reads.

A **layer 4** balancer sees only addresses and ports. It's fast, but it can't tell `/checkout` from `/photos`.

A **layer 7** balancer reads the HTTP request, so it can route by path. To read HTTPS, it has to hold the shop's certificate and decrypt the traffic itself, which is called **TLS termination**.

So checkout needs layer 7. Because it reads each request, it can also check credentials and apply [rate limits](/systems-and-infrastructure/rate-limiting). A proxy that does those jobs for an API is often called an **API gateway**.

If you only need to spread connections evenly, layer 4 is enough.

## Watch out for

- **Baskets kept in one server's memory.** The next click may reach a different server, and the basket is gone. Keep it in a store all the servers share. Sending each customer back to the same server (**sticky sessions**) also works, until that server dies.
- **Trusting the address a client claims.** Behind a layer 7 proxy, your application sees the proxy's address. The customer's arrives in a header, usually `X-Forwarded-For`. Clients can fake that header, so trust only the value your own proxy added.
- **Quiet connections being cut.** Proxies close idle connections, which breaks [WebSockets](/systems-and-infrastructure/websockets-vs-sse-vs-long-polling) unless something is sent regularly.
- **Expecting a forward proxy to read HTTPS.** It normally sees which site is contacted, not the pages. Reading them means installing your own certificate authority on every client.
