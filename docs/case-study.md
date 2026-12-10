# SignalCore: deciding what to build next, and showing why

*One-page case. Everything below runs on a demo tenant. "Keystone Directory", its customers and every figure are fictional, produced by a data generator built for this demo. The modules are generic IT software categories. No real company's or customer's data was used, and any resemblance to a real company or product is coincidental.*

## The problem

Product teams prioritise from the loudest signal. Feedback tools count requests. Revenue gets attached generously: any account that touches a feature counts as "influenced". Then a cross-team dependency adds months that nobody priced. The result is a roadmap that can't answer two questions a leadership team always asks: *how sure are we?* and *what does waiting cost?*

## How the scoring works

SignalCore joins three kinds of evidence onto each customer theme:

- **Say:** what customers tell us (support tickets, calls, idea portal, advisory board notes)
- **Do:** what they do in the product (task abandonment against non-complainers, usage decline before renewal)
- **Pay:** what's at stake in revenue (ARR of complaining accounts and of accounts whose usage is falling, plus linked deals)

Those three give an **Evidence Score** from 0 to 100. A **skeptic agent** then queries the data to try to refute each theme. It can only lower the score, and only by citing the rows it found.

Each theme also gets a **Cost of Delay**: what one more week of waiting costs in retention risk and deals. It's discounted by the evidence and divided by the **weeks to deliver**, counting the weeks spent waiting on other teams. The result is **CD3**, and the backlog is ranked by it. Every number in the output traces back to a SQL row. A grounding check drops any generated claim it can't trace.

## One decision it changes on this data

On the demo data, two themes compete for the top slot:

| | Patch policies stop after OS upgrades | Can't scope AI agent permissions |
|---|---|---|
| Cost of Delay | $198K / week | $213K / week |
| Evidence | 59 | 91 |
| Weeks to deliver | 8 (4 build + 4 blocked) | 23 (10 build + 13 blocked) |
| Rank (as scored) | **#1** (CD3 14,591) | #3 (CD3 8,443) |

**The skeptic caught its own #1 pick.** Patching's $198K a week comes almost entirely from $8.28M of ARR in 23 accounts whose usage is falling but who never complained. The accounts actually complaining hold $0.7M. The skeptic flagged this and cut confidence to 59, but Cost of Delay still counts the quiet decliners in full. Patching is #1 only if those quiet decliners really are at risk:

| Quiet decliners counted at | Patching: Cost of Delay | CD3 | Rank | #1 instead |
|---|---|---|---|---|
| 100% (as scored) | $198K / week | 14,591 | #1 | |
| 25% | $56K / week | 3,904 | #4 | Workday sync drops users (CD3 8,495) |
| 0% (complaining accounts only) | $8K / week | 527 | #11 | Workday sync drops users (CD3 8,495) |

**The decision on this data:** don't commit to patching on the strength of quiet decliners. Fix Workday sync now: strong evidence (72), 5 weeks to deliver, nothing blocking it. Fund the policy engine that holds up AI agent permissions, the most valuable theme ($194K a week after evidence), which is stuck behind 13 weeks of other teams' work and would be #1 unblocked. Check whether the quiet decliners are actually at risk before patching goes on the roadmap.

**How I checked the agents:** every run is scored against ground truth planted in the data. Clustering recovered the planted themes at 99% precision and found all 5 planted patterns, and the grounding check dropped 8 of 88 generated claims it couldn't trace to a source row (91% grounded).

**What I built:** I defined the vision and the features, then built the UI, backend and tests: 3 days of planning, 5 days of execution.

## What I'd build next

1. **Real connectors** (Zendesk, Pendo, Salesforce, Jira) on one product line, read-only, so the scores rest on real data.
2. **A back-test:** rank last year's backlog with SignalCore and compare it with what actually churned and closed. That shows whether the weights deserve trust, and lets them be tuned.
3. **Calibrated Cost of Delay:** replace the illustrative churn and win-rate parameters with figures from the company's own renewal history.
4. **A decision log:** record each override a PM makes and why, so the next quarter's ranking learns from it.
