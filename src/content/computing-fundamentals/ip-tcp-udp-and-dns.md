---
title: IP, TCP, UDP and DNS
summary: How a name like shop.example.com becomes an address, and how your data gets to the right program there over a network that can lose it.
date: 2026-10-07
---

## The essentials

You type `shop.example.com` and press Enter. Your computer has to find that server, and then talk to it over a network that sometimes loses data. Four pieces share the work:

- Turning the name into an address is the job of **DNS**.
- Carrying small chunks of data, called packets, toward that address is the job of **IP**. It doesn't promise that they arrive, or in what order.
- Making that reliable is the job of **TCP**. It numbers the data, puts it back in order and resends what was lost.
- Sending packets once, with no waiting and no promises, is what **UDP** does.

The address finds the machine, and a number called a **port** finds the program on it. HTTPS uses port 443.

**Rule of thumb.** Use TCP when every byte must arrive. Use UDP when late data is worthless, or when the whole exchange is one small question and answer.

## A simple example

Opening the shop's page takes these steps:

```text
1. DNS   "Where is shop.example.com?"   →  203.0.113.7
2. TCP   "Can we talk?"  "Yes."  "OK."  →  connected to 203.0.113.7, port 443
3. The browser sends its request over that connection.
```

Your computer asks a **resolver** for the address, usually one run by your internet provider. If it doesn't know, it works down the name. A root server points it to the `.com` servers, those point it to the shop's own name servers, and those give the address.

These lookups usually go over UDP, because setting up a TCP connection first would double the wait for one small question and answer.

Working down the name is slow, so every answer comes with a **TTL** (time to live), the number of seconds it may be reused. Most lookups are answered from a saved copy.

Step 3 is [HTTP](/computing-fundamentals/http-and-https).

## A harder example

The shop adds live video support, first over TCP. On a poor connection, the picture freezes again and again. One lost packet holds back everything behind it until it's resent, and by then that moment of video is out of date.

Over UDP, a lost packet costs a brief glitch and the call carries on. For video, arriving on time matters more than arriving complete. For the shop's pages it's the other way round, because half a page is no use.

Then the shop moves to a new server and updates its DNS record. Half an hour later, some visitors still reach the old one. The record's TTL was 3,600 seconds, so resolvers can go on using the old address for an hour. To avoid that, lower the TTL to 60 seconds at least an hour before the move. The long-lived copies expire, and the switch then takes about a minute.

## Watch out for

- **Turning off the old server too soon.** Some resolvers and programs keep an address longer than its TTL. Leave the old server running until its traffic stops.
- **Opening a TCP connection for every request.** Each one costs a trip there and back before any data moves. Keep connections open and reuse them.
- **Expecting UDP to tell you about losses.** It won't. If you need some reliability, add your own retries, or use a protocol that has them, such as QUIC.
- **Forgetting DNS when something is down.** An expired domain or a wrong record looks like a dead server. Check the name first.
