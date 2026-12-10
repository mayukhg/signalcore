# SignalCore: deciding what to build next, and showing why

*One-page case. Everything below runs on a demo tenant: a fictional IT SaaS company with made-up data.*

## The problem

Product teams prioritise from the loudest signal. Feedback tools count requests. Revenue gets attached generously: any account that touches a feature counts as "influenced". Then a cross-team dependency adds months that nobody priced. The result is a roadmap that can't answer two questions a leadership team always asks: *how sure are we?* and *what does waiting cost?*

## How the scoring works

SignalCore joins three kinds of evidence onto each customer theme:

- **Say:** what customers tell us (support tickets, calls, idea portal, advisory board notes)
- **Do:** what they do in the product (task abandonment against non-complainers, usage decline before renewal)
- **Pay:** what's at stake in revenue (ARR of the complaining accounts, linked deals)

Those three give an **Evidence Score** from 0 to 100. A **skeptic agent** then queries the data to try to refute each theme. It can only lower the score, and only by citing the rows it found.

Each theme also gets a **Cost of Delay**: what one more week of waiting costs in retention risk and deals. It's discounted by the evidence and divided by the **weeks to deliver**, counting the weeks spent waiting on other teams. The result is **CD3**, and the backlog is ranked by it. Every number in the output traces back to a SQL row. A grounding check drops any generated claim it can't trace.

## One decision it changed

Two themes compete for the top slot:

| | Patch policies stop after OS upgrades | Can't scope AI agent permissions |
|---|---|---|
| Cost of Delay | $198K / week | $213K / week |
| Evidence | 59 | 91 |
| Weeks to deliver | 8 (4 build + 4 blocked) | 23 (10 build + 13 blocked) |
| Rank | **#1** | #3 |

Without SignalCore, AI agent permissions wins: it's bigger, louder and better evidenced. SignalCore changes the decision in two ways:

1. **The skeptic caught an inflated revenue case.** On paper, $9M of ARR was tied to the patching theme. The skeptic found that the accounts actually complaining hold about $0.7M; most of the rest are large accounts whose usage dipped slightly but who never raised the issue. It cut confidence by a quarter. Even counting only the complaining accounts, patching stays #1.
2. **It priced the wait.** The agent-permissions theme is worth more per week, but 13 of its 23 weeks are spent waiting on a policy engine and an ACL API owned by two other teams.

**The decision:** fix patching now, because it ships in 8 weeks. Fund the policy engine next, because unblocking it makes agent permissions the new #1.

## What I'd build next

1. **Real connectors** (Zendesk, Pendo, Salesforce, Jira) on one product line, read-only, so the scores rest on real data.
2. **A back-test:** rank last year's backlog with SignalCore and compare it with what actually churned and closed. That shows whether the weights deserve trust, and lets them be tuned.
3. **Calibrated Cost of Delay:** replace the illustrative churn and win-rate parameters with figures from the company's own renewal history.
4. **A decision log:** record each override a PM makes and why, so the next quarter's ranking learns from it.
