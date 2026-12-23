---
title: Forward-deployed engagement playbook | Himanshu Surana
description: How I run a six-week forward-deployed engagement to get one ML or agent system into production: phases, guardrails, escalation rules and the handover.
url: https://himan2411.github.io/demos/fde-playbook.html
last_updated: 2026-10-23
---

[← All projects](https://himan2411.github.io/#projects)

# Forward-deployed engagement playbook

How I take one ML or agent system from pilot to production inside your team, in about six weeks. Adjusted per project, but this is the shape.

**Playbook** My working method, written down. Thresholds are agreed with you in week 0; nothing here is a client result.

## Phases

Week 0

### Scope

- Read the code and the data with your team, in your repositories.
- Write the spec and the quality bar, and name the owner who signs it off.
- List the risks and what would stop the project.

Artifacts Spec, quality bar, risk list

Weeks 1 and 2

### Thin path

- Build the smallest path that works end to end on the real systems, read before write.
- Collect real cases into a golden set.
- Run the evals in CI from the first merge.

Artifacts Working path, golden set, eval runner

Weeks 3 and 4

### Harden

- Add failure and edge cases to the golden set.
- Add fallbacks, timeouts and clear errors for every external call.
- Measure cost and latency per task against a budget.

Artifacts Fallbacks, budgets, monitoring

Week 5

### Roll out

- Run in shadow next to the current process and compare outcomes.
- Move a small share of real work to the new path.
- Widen only when the numbers hold.

Artifacts Shadow report, rollout plan

Week 6

### Hand over

- Check every doc against the code.
- Write the runbook for the failures we have seen.
- Watch your team ship one change without me.

Artifacts Docs, runbook, walkthrough

## Guardrails

- Read before write. Write actions come after the read path has run cleanly.
- No silent fallbacks. Every failure says what failed and what happened next.
- Every change goes through review by someone other than the author, human or agent.
- Money, accounts and deletions need a person to approve.
- Budgets on steps, tokens and cost per task, checked in CI and in production.
- Secrets stay in the secret store, never in prompts or logs.

## Escalation rules

The trigger values are set with the owner in week 0, so the rules are decided before anyone is under pressure.

| When | Then |
|---|---|
| Golden-set pass rate falls below the agreed bar | Block the release until it is back |
| Any regression on a safety case | Block the release, fix first, add the case to the set |
| Handoffs to a person rise above the agreed share for a week | Review the scope with the owner |
| Cost per task above budget for three days | Alert the owner, look at prompts, tools and caching |
| A tool's error rate jumps | Turn that tool off and fall back to the manual path |

## Handover checklist

Tick these off as you go. Your ticks are saved in this browser only.

**0** of 7 done

- Every doc checked against the current code
- Runbook covers each failure seen in rollout
- Evals run in CI and block regressions
- Dashboards for quality, cost and latency have an owner
- Secrets live in the secret store, never in prompts or logs
- Your team shipped one change without me
- A named owner for the system after I leave
