# SignalCore: deciding what to build next, and showing why

**Demo and full case:** https://claude.ai/artifact/CBRrP9gE1x44p9gonEBtgU · **Code:** https://github.com/mayukhg/signalcore

*Demo tenant: "Keystone Directory", its customers and every figure are fictional, produced by a data generator built for this demo. No real company's or customer's data was used.*

## The problem: customer evidence is everywhere, and none of it is checked

In a B2B software company, what customers need is spread across the helpdesk, call recordings, the CRM, product analytics, an idea portal and advisory-board notes. Delivery plans sit in Jira across teams that depend on each other. Product ops stitches it together by hand, and AI summarisers list themes faster without saying whether they're true, what money depends on them, or how long they'll take.

## What it costs

- **The loudest request wins.** Requests are counted, not checked against product usage.
- **Revenue at risk is overstated.** "Influenced revenue" counts every account that touches a feature. Leaders stop trusting the numbers, and prioritisation turns into negotiation.
- **Waiting is never priced.** Weeks blocked by other teams go unpriced, so dates slip and blocking work never gets funded.
- **Quiet churn goes unseen.** Accounts whose usage falls before renewal often never file a ticket.

## Why SignalCore

SignalCore sits on top of existing tools and answers the two questions every planning meeting ends on: *how sure are we?* and *what does waiting cost?* Every number traces back to a source row.

## How the scoring works

SignalCore joins three kinds of evidence onto each customer theme:

- **Say:** what customers tell us (support tickets, calls, idea portal, advisory board notes)
- **Do:** what they do in the product (task abandonment against non-complainers, usage decline before renewal)
- **Pay:** what's at stake in revenue (ARR of complaining accounts and of accounts whose usage is falling, plus linked deals)

Those three give an **Evidence Score** from 0 to 100. A **skeptic agent** then queries the data to try to refute each theme. It can only lower the score, and only by citing the rows it found.

Each theme also gets a **Cost of Delay**: what one more week of waiting costs in retention risk and deals. It's discounted by the evidence and divided by the **weeks to deliver**, counting the weeks spent waiting on other teams. The result is **CD3**, and the backlog is ranked by it. A grounding check drops any generated claim it can't trace.

## One decision it changes on this data

On the demo data, two themes compete for the top slot:

| | Patch policies stop after OS upgrades | Can't scope AI agent permissions |
|---|---|---|
| Cost of Delay | $198K / week | $213K / week |
| Evidence | 59 | 91 |
| Weeks to deliver | 8 (4 build + 4 blocked) | 23 (10 build + 13 blocked) |
| Rank (as scored) | **#1** (CD3 14,591) | #3 (CD3 8,443) |

**The skeptic caught its own #1 pick.** Patching's $198K a week comes almost entirely from $8.28M of ARR in 23 accounts whose usage is falling but who never complained. The accounts actually complaining hold $0.7M. The skeptic cut confidence to 59, but Cost of Delay still counts quiet decliners in full, so patching is #1 only if they really are at risk:

| Quiet decliners counted at | Patching: Cost of Delay | CD3 | Rank | #1 instead |
|---|---|---|---|---|
| 100% (as scored) | $198K / week | 14,591 | #1 | |
| 25% | $56K / week | 3,904 | #4 | Workday sync drops users (CD3 8,495) |
| 0% (complaining accounts only) | $8K / week | 527 | #11 | Workday sync drops users (CD3 8,495) |

*How the $8K is worked out: each account adds ARR × churn probability (21.5% for this theme) ÷ weeks to its renewal (at least 4, and only renewals within 52 weeks). The seven complaining accounts hold $0.71M, but most renew 12 to 52 weeks out, so they add $8.4K a week. Scaling $198K by $0.7M of $9M gives about $15K, but that assumes they renew as soon as the quiet decliners, who carry 76% of the $198K in renewals within 13 weeks.*

**The decision on this data:** don't commit to patching on the strength of quiet decliners. Fix Workday sync now: strong evidence (72), 5 weeks to deliver, nothing blocking it. Fund the policy engine that holds up AI agent permissions, the most valuable theme ($194K a week after evidence), which is stuck behind 13 weeks of other teams' work and would be #1 unblocked. Check whether the quiet decliners are actually at risk before patching goes on the roadmap.

**How I checked the agents:** every run is scored against ground truth planted in the data: 99% clustering precision, all 5 planted patterns found, and the grounding check dropped 8 of 88 generated claims it couldn't trace to a source row (91% grounded).

**What I built:** I defined the vision and the features, then built the UI, backend and tests: 3 days of planning, 5 days of execution.

## What I'd build next

1. **Real connectors** (Zendesk, Pendo, Salesforce, Jira) on one product line, read-only, so the scores rest on real data.
2. **A back-test:** rank last year's backlog and compare it with what actually churned and closed, to tune the weights.
3. **Calibrated Cost of Delay:** replace the illustrative churn and win-rate parameters with figures from the company's own renewal history.
4. **A decision log:** record each PM override and why, so the next ranking learns from it.
