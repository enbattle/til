---
title: MLOps
summary: A feature built on a model can get worse with no deploy and no error, so version, test and monitor the quality of its output as well as the code.
date: 2026-09-15
---

## The essentials

Your app uses a model to summarize each support ticket for the agent who picks it up. Six months after launch, agents say the summaries miss the point. Nobody deployed anything, no error fired, and every dashboard is green.

Ordinary software usually fails loudly, and after someone changes it. A feature built on a model can fail in other ways:

- **Silently.** A bad summary reads as smoothly as a good one.
- **Without a deploy.** Customers start writing about a new product, so tickets no longer look like the ones you tested on. That's called **drift**. Your provider can also change the model.

**MLOps** (machine learning operations) extends the normal habits of running software to cover this.

**Rule of thumb.** Version everything that changes the output, including the prompt and the model. Test quality before each release, and keep checking it on live output, because it can fall when you've changed nothing.

## A simple example

You edit the prompt to make the summaries shorter. Each normal step gets an addition:

| Step    | Ordinary software | Added for the model                                      |
| ------- | ----------------- | -------------------------------------------------------- |
| Version | Code              | Prompt, model version, test tickets                      |
| Test    | Unit tests        | Score the summaries of 50 real tickets                   |
| Release | Tests pass        | The score hasn't dropped                                 |
| Monitor | Errors, speed     | A sample of live summaries, graded; cost for each ticket |

The new prompt scores 41 out of 50, and the old one scored 46. The release is blocked, and you find that short summaries were dropping order numbers. That scored set is an [eval](/ai-and-ml/what-are-evals).

## A harder example

The test before release catches your own changes. The fall in quality six months later passed no gate, because you released nothing.

So someone from support grades 20 live summaries every week:

```text
week      1    2    3    4    5
good     18   19   18   14   13    (out of 20)
```

Something changed in week 4. Was it the model or the tickets? Run the original 50 test tickets again. If their score fell as well, the model behind the name you call has probably changed. If it held, the tickets have.

It held. A third of recent tickets are about a product launched in week 4, which the prompt never mentions. You describe the product in the prompt, add ten of those tickets to the test set, and release through the same gate.

## Watch out for

- **Calling a model by a name that moves.** An alias such as "latest" can change overnight. Pin a dated version where you can, and rerun the tests before moving to a new one.
- **A test set that never grows.** It protects only against what's in it. Add every failure you find in production.
- **Building it all on day one.** Start with versioning and a small test set. Automatic retraining for fifty tickets a week solves a problem you don't have.
