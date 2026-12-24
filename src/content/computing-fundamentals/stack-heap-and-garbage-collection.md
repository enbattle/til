---
title: Stack, Heap and Garbage Collection
summary: Short-lived local data cleans itself up, everything else needs someone to decide when it's finished, and languages differ in who does that.
date: 2026-10-07
---

## The essentials

Your web server builds an order object for each request. Where does it live in memory, and who decides that it's no longer needed?

Each function call gets a small block for its local variables. The block disappears when the function returns. These blocks pile up as functions call each other, so this area is called the **stack**. Using it costs almost nothing.

But an order can be any size and may be needed after the function returns. Data like that goes in a second area, the **heap**, where it stays until something frees it. Many languages do that for you, by regularly finding the data your program can no longer reach. That's a **garbage collector**.

**Rule of thumb.** Heap memory has to be freed by your effort or by the computer's time. Use a garbage-collected language unless short pauses or extra memory are a real problem.

## A simple example

```text
function handleRequest():
    count = 3               stack: gone when the function returns
    order = new Order()     the order itself is on the heap
    save(order)
                            on return, nothing points to the order any more
```

In Java, Go or JavaScript, the collector later starts from the variables still in use and follows every reference. It can't reach this order, so it reclaims the memory.

In C, you have to call `free(order)` yourself. Forget, and memory use grows until the server dies, which is a **memory leak**. Free it while something else still uses it, and the program reads garbage or crashes.

## A harder example

The server speeds up by keeping recent orders in a map, and never removes any. After a week it runs out of memory, garbage collector and all. The map still points to every order, so as far as the collector knows, they're all in use. It frees what can't be reached, not what you've finished with. The fix is to limit the map's size.

Then a trading team wants the same server to answer in under a millisecond. Most collectors sometimes pause the program while they work, and those pauses show up as slow requests.

Now another approach may be worth its cost. In Rust, every value has one owner, and is freed when the owner goes away. The compiler checks this, so there's no collector and no pause. The price is that you have to structure your code to satisfy the compiler.

## Watch out for

- **Lists, maps and listeners that only grow.** These are the usual leaks in garbage-collected languages. Give caches a limit, and remove listeners when you're done.
- **Endless recursion.** The stack is small, often a few megabytes. A function that calls itself too deeply fills it, which is a **stack overflow**.
- **Creating huge numbers of short-lived objects.** Collectors handle them well, but it isn't free. If pauses matter, measure how much you allocate in busy loops.
- **Objects that refer to each other.** Python and Swift keep a count of the references to each object, and free it when the count reaches zero. Two objects that point at each other never get there. Python has an extra pass that finds them. In Swift, you mark one reference as weak, so that it isn't counted.
