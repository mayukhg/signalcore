# Feedback implementation plan

Feedback received on SignalCore, December 2026. Numbers below come from a replay run of the current tenant (seed 42).

## What the numbers say today

| | TH-14 Patch policies stop after OS upgrades | TH-02 Can't scope AI agent permissions |
|---|---|---|
| Cost of Delay / week | $198K | $213K |
| Evidence | 59 (skeptic cut it by 25%) | 91 (skeptic: stands) |
| Evidence-adjusted CoD | $117K | $194K |
| Weeks to deliver | 4 build + 4 blocked = **8** | 10 build + 13 blocked = **23** |
| CD3 | **14,591 (#1)** | 8,443 (#3) |
| Blocked by | CON-14 | SSO-88 Policy engine v3 (8 wk) → DIR-41 ACL API (5 wk) |
| Pay | 0.81, from $9.0M "influenced" | 0.86, from $7.8M |
| ARR of accounts complaining | **$0.7M** (7 accounts) | $5.7M (33 accounts) + $2.1M deals |

Two things in this table matter for the plan:

1. **TH-02 ranks below TH-14 because of time, not value.** It's worth 1.7× as much per week, but it takes 23 weeks to deliver against TH-14's 8, and 13 of those 23 weeks are spent waiting on two other teams. The screen doesn't show the "÷ weeks" step, so nobody can see this.
2. **The skeptic already caught the Pay problem.** Its TH-14 verdict says the complaining accounts add up to only about $0.7M, and that most of the $9M comes from accounts like Aspen Insurance that never raised the issue. It cut the evidence score by 25%, but Pay still reads 0.81 on screen. The engine noticed the problem and the UI hides it.

> **Correction (second round of feedback):** the check below discounted quiet decliners in Pay only. Cost of Delay still counted them in full, so its conclusion was wrong. Discounting them in Cost of Delay as well, TH-14 drops to **#4 at 25%** ($56K/week, CD3 3,904) and **#11 on complaining accounts only** ($8K/week, CD3 527); TH-04 Workday sync becomes #1 (CD3 8,495). The case and videos now tell that story: the skeptic caught its own #1 pick.

**Sensitivity check (Pay only, superseded):** I re-scored with the silently declining accounts counted at a discount inside Pay. TH-14 stayed #1 at every weight:

| Weight on silent-decline ARR in Pay | TH-14 Pay | TH-14 Evidence | TH-14 CD3 | Rank |
|---|---|---|---|---|
| 1.0 (today) | 0.81 | 59 | 14,591 | 1 |
| 0.25 | 0.72 | 56 | 13,849 | 1 |
| 0 (complaining accounts only) | 0.50 | 50 | 12,365 | 1 |

That gives one clear story: **the top theme is TH-14. The skeptic caught that its revenue case was inflated. It's still #1 because it ships in 8 weeks. The decision is to do TH-14 now and fund SSO-88, because SSO-88 is what holds back the most valuable theme, TH-02.**

---

## Workstream 1: Say it's a demo tenant (do first, about ½ day)

| Where | Change | File |
|---|---|---|
| App | Persistent top banner: "Demo tenant · fictional company, made-up data" | `web/index.html`, `web/app.css` |
| Standalone export | Same banner (it's built from the same UI, so check it's there) | `signalcore/export.py` |
| Deck | Line on the cover slide, not just on the "what's real" slide near the end | `deck/project/slides/cover.html` |
| Video | Spoken first line plus an on-screen card in the first 3 seconds | `video/demo90/script.json` |
| PBR / Ask | Footer "Generated from demo data" on PBR output; tenant named in the Ask system prompt | `signalcore/pipeline/pbr.py`, `signalcore/ask.py` |

## Workstream 2: Neutral portfolio, so nobody thinks it's their data (1 day)

The modules (Directory, SSO, Devices, Patch, Password Manager, Remote Assist) are too close to JumpCloud's. Keep the engine and change only the labels.

1. **Move the tenant identity into one profile.** Today the company name and module names are hard-coded in `signalcore/data/generate.py` (`MODULES`, `FEATURES`), `signalcore/data/delivery.py` (CAB header, "Keystone to follow up"), `signalcore/stubs.py` (regex on "Keystone"), `signalcore/ask.py` (system prompt), and in the deck slides `data.html` and `real.html`. Create `signalcore/data/tenant.py` with the company name, a one-line description and display names for each module, and point all of these places at it.
2. **Default profile: "Sample IT SaaS portfolio".** It uses a neutral company name, says on screen that it's a sample IT SaaS portfolio, and gives modules generic names (for example "Endpoint updates" instead of "Patch Management"). Keep the internal keys (`patch`, `sso`, …) so scoring, tests and ground truth don't change.
3. **Re-record the replay cache.** The cached LLM outputs contain module and company names, so `fixtures/llm_cache.jsonl` has to be regenerated with `make record` (live key needed). Until that's done, replay text will mention the old names. Check with `grep -ri keystone fixtures/`.
4. Regenerate the screenshots in `deck/screenshots/` and rebuild `make deck` and `make standalone`.

For a JumpCloud-style audience you can still show the current profile, as long as the Workstream 1 banner is on.

## Workstream 3: Show why TH-02 ranks below TH-14 (1 day)

| Change | Where |
|---|---|
| Add a **"Weeks to deliver"** column to the Prioritize table, shown as "4 + 4 blocked". Sort stays by CD3. | `web/app.js` (Prioritize view) |
| In the theme detail, show the full CD3 sum: **$213K × 0.91 = $194K ÷ (10 build + 13 blocked) wk = 8,443**. The blocked weeks link to the dependency path (SSO-88 → DIR-41 → AGT-12). | `web/app.js` (detail panel, ~line 172) |
| Add a one-line **"Why not higher?"** to any theme that has more CoD than a theme ranked above it, for example "Higher value than #1, but 23 weeks to deliver vs 8; 13 are waiting on Identity Platform." Generate it in code from the scores, not with an LLM. | `signalcore/pipeline/score.py` (new `rank_note` field), `web/app.js` |
| Add **"If unblocked"** CD3 for blocked themes: TH-02 without the 13 blocked weeks gives $194K ÷ 10 = 19,420, which would make it #1. This is what makes the case for funding SSO-88. | `score.py`, `web/app.js`; ties into `epic_value` (inherited CoD), which already exists |

## Workstream 4: Make Pay honest (1–1½ days)

Recommendation: **split Pay into two parts and discount the silent part**, rather than only being ready to explain it.

1. In `score()` (`signalcore/pipeline/score.py`, the `dollars` loop), track two buckets:
   - **Complaining $**: urgency-weighted ARR of complaining customers plus linked deals (as today).
   - **Silent at-risk $**: ARR of accounts with falling usage that never complained. Count it at a parameter `COD["silent_weight"] = 0.25`, or at each account's own measured usage decline, which is easier to defend.
2. C is the log of complaining $ + weighted silent $. Show both numbers on the Pay card (`web/app.js` ~line 172): "Complaining $0.7M · Silent at-risk $8.3M (counted at 25%)".
3. **Avoid double counting with the skeptic.** The skeptic cut TH-14 by 25% for this same reason. After the change, re-record so the skeptic sees the new Pay. Otherwise the same issue gets penalised twice. Add a test that TH-14 stays #1 and its Pay falls between 0.5 and 0.75.
4. Change the formula text in the methodology panel (`web/app.js` ~line 418) and on `deck/project/slides/score.html`.
5. Expect TH-14's evidence score to go from 59 to about 56, and its rank stays the same (see the sensitivity table). Say this out loud in the demo, because it's a strength: the ranking holds when the revenue case is cut back.

The Cost of Delay retention part also includes declining accounts, but it already weights them by churn probability and weeks to renewal, so leave it alone and say so in the methodology.

## Workstream 5: Re-cut the 90-second demo around one story (1–1½ days)

Drop the KPI rows, the quadrant tour and most of the Executive tab. Proposed storyboard (about 90 s):

| Time | Screen | Line |
|---|---|---|
| 0:00 | Banner close-up | "This is a demo tenant: a fictional IT SaaS company with made-up data." |
| 0:08 | Prioritize, top row | "The #1 thing to build: patch policies silently stop after OS upgrades." |
| 0:20 | TH-14 Pay card, split | "It looked like $9M of revenue at risk. The skeptic checked: the accounts actually complaining add up to $0.7M. It cut confidence by a quarter." |
| 0:40 | CD3 sum + weeks column | "It's still #1, because it ships in 8 weeks. The bigger theme, AI agent permissions, is worth more, but takes 23 weeks, and 13 of those are waiting on another team." |
| 1:00 | Dependency path / If unblocked | "So the decision: fix patching now, and fund the policy engine that blocks the agent work. Unblocked, that becomes the new #1." |
| 1:20 | Close | "Every number traces back to a row: no guesses." |

Files: `video/demo90/script.json` (lines), `record.js` (cursor path and spotlights), then `synth.py`, `record.js`, `assemble.py` as in `video/demo90/README.md`. It depends on Workstreams 1, 3 and 4, because those make the screens it shows.

## Workstream 6: Job-search materials (1 day, after 1–5)

**One-page case** (`docs/case-study.md`, also exported to PDF):
1. **Problem**: PMs prioritise from loud feedback. Revenue figures are inflated by accounts that never complained, and cross-team blockers are invisible.
2. **How scoring works**: Say/Do/Pay → Evidence Score; a skeptic agent can only lower it, with cited rows; Cost of Delay × evidence ÷ (build + blocked weeks) = CD3.
3. **One decision it changed**: the TH-14 / TH-02 story above. Without SignalCore you'd pick TH-02 (biggest and loudest) and wait 13 weeks. With it, you ship TH-14 in 8 weeks and fund SSO-88.
4. **What I'd build next**: live connectors (Zendesk, Pendo, Salesforce, Jira) on a real tenant; calibrating the CoD parameters against actual churn; a back-test that compares past rankings with what churned; and PM override audit trails.

**2-minute demo**: one flow, the Workstream 5 story with 30 more seconds on the skeptic's cited rows (Triangulation tab) and the dependency path. Record it in your own voice; the cloned-voice pipeline already exists.

Target roles: product ops and portfolio roles (JumpCloud-type companies). Use the neutral profile for everyone except JumpCloud-adjacent conversations.

---

## Order and effort

| # | Workstream | Effort | Depends on |
|---|---|---|---|
| 1 | Demo-tenant disclosure | ½ day | |
| 4 | Honest Pay | 1–1½ days | |
| 3 | Why TH-02 < TH-14 on screen | 1 day | 4 (same detail panel) |
| 2 | Neutral portfolio profile + re-record | 1 day | API key for `make record` |
| 5 | 90-second re-cut | 1–1½ days | 1, 3, 4 (2 if showing to non-JumpCloud audiences) |
| 6 | One-page case + 2-minute demo | 1 day | 5 |

About 6 working days in total. Workstreams 1 and 4 can start in parallel.
