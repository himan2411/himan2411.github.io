---
title: Forward-deployed engineering: ship your stuck AI pilot | Himanshu Surana
description: Your ML or agent pilot works in the demo and will not ship. I join your team for about six weeks, put evals around it, clear what blocks it and hand it over to the people who run it.
url: https://himan2411.github.io/
last_updated: 2026-12-23
---

# Your AI pilot works in the demo. _I get it into production._

I join your team for about six weeks, put evals around the pilot, clear what blocks it, and hand it over to the people who will run it.

[Book a 60-minute call (opens Google Calendar in a new tab)](https://calendar.app.google/119TGLGYCB4zG3zE7) [Review your pilot](https://himan2411.github.io/demos/pilot-review.html)

A boarding pass for your pilot: from Demo to Production, gate week 6, boarding after evals. On its back, the checks it passed before boarding: evals in CI, guardrails, integration, monitoring, a runbook and a named owner.

## Nine things I built. _Try one._

The demos run on this site with invented data and say so.

- [Project Knowledge graph over scattered documents **Problem.** Related work was spread over many document stores, and nobody could see who had done what. **Built.** One knowledge graph over those documents, with entities extracted and resolved across them. **Result.** People ask who already knows something and get the related work, the people who did it and the sources.](https://himan2411.github.io/demos/graphrag-knowledge-graph.html)
- [Public benchmark GraphRAG against vector search **Problem.** When an answer needs two documents and the question names only one, does a graph walk find the second more often than vector search? **Built.** A public benchmark on 400 held-out HotpotQA questions over Wikipedia passages, free to rerun on a laptop. **Result.** Both passages in the top five for 322 of 400 questions with the graph, against 292 with vector search.](https://github.com/himan2411/graphrag-vs-vector-eval)
- [Demo Agent eval harness **Problem.** A higher pass rate can hide a case that used to pass and now fails. **Built.** A harness that runs two agent versions over the same golden cases and compares them check by check. **Result.** On the invented sample it says “do not ship” and names the one case that regressed.](https://himan2411.github.io/demos/eval-harness.html)
- [Demo Drift check **Problem.** A model can pass its evals and still score data that no longer looks like what it learned from. **Built.** A check that compares a baseline and a current sample column by column, by population stability index. **Result.** On the invented store data it flags the two columns that drifted and leaves the stable ones alone.](https://himan2411.github.io/demos/drift-check.html)
- [Code Multi-agent coding setup **Problem.** Several coding agents in one repository step on each other and merge work nobody checked. **Built.** A lead agent briefs workers in isolated copies; a fresh reviewer checks every change until it finds nothing. **Result.** 471 briefed tasks from August to November 2026, each merge approved by a person.](https://github.com/himan2411/multi-agent-coding-case)
- [Code Read-only MCP availability server **Problem.** An AI agent cannot read a booking business's services and open slots without scraping its pages. **Built.** A read-only MCP server for services, prices, open slots and policies. **Result.** Agents get answers from the source, and there is no write path to misuse.](https://himan2411.github.io/demos/mcp-availability-server.html)
- [Demo Server log analyzer for AI crawlers **Problem.** Most sites cannot see which AI crawlers read them, or where those crawlers were blocked. **Built.** A log parser that runs in your browser; the log never leaves it. **Result.** On the sample log it shows which crawlers came, what they read and where they failed.](https://himan2411.github.io/demos/crawler-log-analyzer.html)
- [Demo Pilot-to-production review **Problem.** A team often cannot say what stands between its pilot and production. **Built.** Fifteen weighted questions on ownership, data, evals, integration and operations. **Result.** A score and the first fixes to make, worked out in your browser; nothing is sent anywhere.](https://himan2411.github.io/demos/pilot-review.html)
- [Playbook Forward-deployed engagement playbook **Problem.** An outside engineer can leave behind a system nobody on the team owns. **Built.** The plan I work to for six weeks: phases, guardrails and when I escalate. **Result.** A handover checklist your team signs before I leave.](https://himan2411.github.io/demos/fde-playbook.html)

## Most AI pilots _never ship._

A demo proves the idea. Production needs a quality bar, real systems, real volume and an owner, and a pilot usually stalls on one of them.

4 of 33

AI proofs of concept reach production, on average, in large companies.

[IDC and Lenovo CIO playbook, 2025](https://www.softwareseni.com/why-88-to-95-percent-of-enterprise-ai-pilots-never-reach-production/)

42%

of companies abandoned most of their AI initiatives before production in 2025, up from 17% in 2024.

[S&P Global Market Intelligence, 2025](https://www.spglobal.com/market-intelligence/en/news-insights/research/ai-experiences-rapid-adoption-but-with-mixed-outcomes-highlights-from-vote-ai-machine-learning)

### Where they stall, and what I do about it

### Nobody can say if it is good enough

I write the quality bar down with you and build a golden set from real cases, so the answer is a number. The evals run in CI from the first merge.

### It has never met the real systems

I build the thinnest path through your actual systems first, reading before it may write, with a timeout and a fallback on every external call.

### Quality drops at real volume

Failure and edge cases join the golden set as we find them, and the evals block any change that breaks a case that matters.

### Nobody owns it, or its cost

An owner signs the spec before any code. Steps, tokens, cost and latency per task each get a budget, checked in CI and in production.

## The system, _taken apart._

A pilot that carries real users is built like an airliner: six parts, each checked before it flies, and your team owns every one when I leave.

1. _1_ **Engines** The model: the part that already worked in the demo.
2. _2_ **Wings** Integration: what carries it on your real systems.
3. _3_ **Fuselage** The product your users board: an app, an API or a queue.
4. _4_ **Tail** Guardrails: limits on steps, cost and what it may do.
5. _5_ **Cockpit** Instruments: evals and monitoring your team reads on every flight.
6. _6_ **Landing gear** Fallbacks: a safe way down when a call fails.

## Six weeks, _with a visible end._

The route from a written spec to a team that owns the system. Scroll, and each stop shows what happens there and an example of what you get.

### Forward-deployed sprint

About six weeks, from a written spec to a team that owns the system.

Step 1 of 5 · Week 0

#### Scope

I read the code and the data with your team, write the spec and the quality bar, and name the owner who signs it off.

Fig. 1 · Spec, an example

```
goal         route support tickets to the right queue
quality bar  92% correct on the golden set
owner        head of support operations
out of scope refunds and account changes
```

Step 2 of 5 · Weeks 1 and 2

#### Thin path

The smallest path that works end to end on your real systems, read before write. Real cases go into a golden set, and the evals run in CI from the first merge.

Fig. 2 · Eval run in CI, an example

```
golden set   40 cases
passed       31
failed       9  (6 routing, 3 escalation)
result       below the bar, do not ship
```

Step 3 of 5 · Weeks 3 and 4

#### Harden

Failure and edge cases join the golden set. Every external call gets a timeout, a fallback and a clear error. Cost and latency per task are measured against a budget.

Fig. 3 · Evals and budgets, an example

```
eval run        49 of 52, above the bar
cost per task   $0.004   (budget $0.01)
p95 latency     2.1 s    (budget 3 s)
steps per task  3        (budget 5)
all within budget
```

Step 4 of 5 · Week 5

#### Roll out

It runs in shadow next to the current process, then takes a small share of real work. It widens only when the numbers hold.

Fig. 4 · Shadow report, an example

```
tickets compared   500
same decision      468
different          32, all reviewed
next step          10% of live traffic
```

Step 5 of 5 · Week 6

#### Hand over

Every doc is checked against the code, the runbook covers the failures we saw, and your team ships one change without me.

Fig. 5 · Handover checklist, an example

```
[x] docs checked against the code
[x] runbook for each failure seen
[x] evals block regressions in CI
[x] your team shipped a change alone
```

[Read the playbook](https://himan2411.github.io/demos/fde-playbook.html)

## One engagement, _start to finish._

Scope and price are agreed before we start. You keep the code, the evals and the runbook.

### Your pilot works. _Let's ship it._

About six weeks

I join your team for a set period and get one ML or agent system into production. I work in your repositories, your data platform and your review process. When I leave, your team owns it and knows how it works.

[Talk about a project](https://himan2411.github.io/#contact) [Read the playbook](https://himan2411.github.io/demos/fde-playbook.html)

- **Scope it first** A written spec with the quality bar we both sign off, before any code.
- **Build it in your stack** Python, Spark and Databricks for ML. Agent workflows with evaluations and guardrails.
- **Prove it holds** Tests, evaluations and drift checks that run without me.
- **Hand it over** Documentation and a walkthrough, so the system outlives the engagement.

## Pick the problem _you have._

Each one gets a different first week.

My first week

1. Read the code and the data with your team, in your repositories.
2. Write the spec and the quality bar we both sign off.
3. Ship the smallest production path with tests and evaluations around it.

[Review your pilot](https://himan2411.github.io/demos/pilot-review.html)

## An engineer _inside your team._

I'm Himanshu Surana. I build data and ML systems, and I build with agents every day.

My background is data and ML engineering: production models on Databricks, pipelines that have to be right, and audits that check a model still does what the business signed off. That work taught me to distrust a number until I know how it was made.

A pilot is a demo until it is measured on cases it has not seen. I write that measurement first, build towards it, and leave it running in CI when I go.

### ML engineering

Databricks, Spark, clustering and forecasting models, drift audits.

### Agent systems

Multi-agent workflows, reviewer agents, evaluations, MCP endpoints.

### Retrieval

GraphRAG, entity extraction and resolution, vector search, retrieval evals.

### Measurement

Golden sets, regression gates, cost and latency budgets, Python and SQL.

## Who this is for, _and who it is not._

Saying no early saves us both time.

### A good fit

- You have an ML or agent pilot that works, and a team that will own it.
- You can give me access to the code, the data and the people who know them.
- You want the quality bar written down before anything ships.

### Not a fit

- You want an AI demo for a pitch, with no plan to run it in production.
- You need a full-time hire.
- You want someone outside your team to run the system for good.

## Questions _people ask me._

**What does a forward-deployed engineer do?**

Works inside your team, on your systems, to get one ML or agent system into production. I scope it with you, build it in your stack, and hand it over with tests, evaluations and documentation.

**How long does an engagement take?**

About six weeks after a scoping week: two weeks to build the thinnest path that works end to end, two to harden it, one to roll it out and one to hand it over.

**What do you need from us?**

Access to the code and the data, an owner who signs off the spec and the quality bar, and the engineers who will run the system after I leave.

**What is an eval?**

A fixed set of real cases with known right answers, scored automatically on every change. It turns a feeling that the new version is better into a number, and it blocks a release that breaks a case that matters.

**What happens when you leave?**

Your team owns the system. Every doc is checked against the code, the runbook covers the failures we saw, the evals block regressions in CI, and your team ships one change without me before I go.

**Which stacks do you work in?**

Python, Spark and Databricks for ML. Agent workflows with evaluations and guardrails, and MCP servers for tools. I work in your repositories and through your review process.

## Tell me where your pilot _is stuck._

Book an hour, or send two lines on what the pilot does and where it stops. I will reply with the first thing I would check.

[Book a 60-minute call (opens Google Calendar in a new tab)](https://calendar.app.google/119TGLGYCB4zG3zE7) [reach.himanshu.surana@gmail.com](mailto:reach.himanshu.surana@gmail.com?subject=Our%20pilot%20will%20not%20ship) [GitHub](https://github.com/himan2411)
