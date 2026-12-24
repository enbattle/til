---
title: WebSockets vs. Server-Sent Events vs. Long Polling
summary: Three ways for a server to send news to a browser without being asked each time, and which one fits depends on who does the talking.
date: 2026-09-21
---

## The essentials

Your shop's order page should change to "shipped" the moment it happens. But on the web, the browser asks and the server answers. The server can't start.

The browser could ask every few seconds, but nearly every answer is "nothing new". Three methods do better:

- **Long polling.** The browser asks, and the server holds the question open until there's news. Then the browser asks again.
- **Server-sent events (SSE).** The browser asks once, and the server keeps adding to its answer for as long as the page is open.
- **WebSockets.** The connection is switched to a two-way line, on which either side can send at any time.

**Rule of thumb.** If only the server has news, use SSE. If both sides send often, use WebSockets. Keep long polling for networks that block the others. Whichever you use, plan for the connection to drop.

## A simple example

With 10,000 people watching their order pages, simply asking every 2 seconds costs:

```text
10,000 users ÷ 2 seconds = 5,000 requests a second, nearly all answered "nothing new"
```

News flows one way here, so SSE fits:

```js
const events = new EventSource('/orders/42/events');
events.addEventListener('status', (e) => showStatus(e.data));
```

Now the server sends only when something changes. If the connection drops, the browser reconnects by itself. If your server gives each event an ID, the browser also sends back the last one it saw, so your server can look up what was missed and send it.

If the customer cancels the order, that goes out as an ordinary request.

## A harder example

Next you add chat with the support team. Messages go both ways, and "typing…" should appear at once. You could send each of those as a separate request beside the SSE stream, but a two-way line is a better fit. Here the choice flips to WebSockets.

You also take on work that the browser did for you with SSE. When a phone loses its signal for a minute, your code has to notice, reconnect and say where it left off:

```text
browser   "I'm back. The last message I have is 118."
server    sends 119, 120 and 121
```

And you now run several servers. The customer is connected to server A and the support agent to server B, so a message that arrives at A has to be passed to B. This usually goes through a shared messaging service that all the servers listen to.

## Watch out for

- **Quiet connections being cut.** [Proxies](/systems-and-infrastructure/forward-vs-reverse-proxy) close a line on which nothing has moved for a while. Send a tiny message every 20 to 30 seconds.
- **Everyone reconnecting at once.** When a server restarts, all its browsers come back together. Have each wait a random time (see [Thundering Herd Problem](/systems-and-infrastructure/thundering-herd-problem)).
- **Too many tabs.** Over the older HTTP/1.1, a browser opens only about six connections to a site, so six tabs with SSE leave none for anything else. Use HTTP/2.
- **Slow readers.** Messages for someone on a weak connection pile up in your server's memory. Set a limit, and disconnect them when it's reached (see [Backpressure](/systems-and-infrastructure/backpressure)).
