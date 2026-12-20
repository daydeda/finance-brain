# Our idea: K PLUS Personal Finance Brain (protection-first)

Original concept: `assets/KPLUS_Personal_Finance_Brain_Pitch_v3.pdf` (Day's pitch, written before the camp).

## Decisions made (19 Dec 2026)
1. **Idea:** K PLUS Personal Finance Brain — chosen over the LINE scam-checker bot.
2. **Track:** SI to Protect People.
3. **Problem:** #2 Fake online jobs (งานออนไลน์ปลอม). Bonus benefit: #3 mule accounts.
4. **Target users:** first jobbers / young adults **aged 21–30** (see `04-fraud-research-thailand.md`).
5. **Reframe:** protection is the core and runs on every transfer. (An earlier idea, Safe-to-Spend as a daily hook, was cut on 20 Dec 2026 to keep the product on fraud.)
6. **Business model:** B2B to the bank, free for users (see `03-business-model.md`).

## Why we reframed
The original PDF framed protection as an add-on ("Protection เป็นชั้นเสริม") and had a section titled "why this needs Machine Learning", which reads like a fintech/ML pitch. In a cybersecurity camp the judges will ask "where is the security?", so the order is flipped:

> Every bank detects fraud with generic rules. We detect it with **your own** financial behaviour. Because we know your salary cycle, bills and normal transfers, we can spot a fake-job scam that generic rules miss — and the protection runs on every transfer, so the user never has to remember to switch it on.

## Core argument vs the LINE scam-checker
- A checker bot only helps people who **already suspect** a scam and remember to ask.
- Most victims are **already convinced** — that is why they transfer.
- Our system acts **at the moment of transfer**, automatically.

## How the system works
**Hybrid architecture (keep this — judges like it):**
- **Rules engine** — exact numbers: balance, bills due, safety buffer, risk score and tiers. Always reproducible.
- **ML / behavioural baseline** — normal transfer amounts/times/recipients, anomaly detection. (Currently statistical; stands in for the ML layer.)
- **LLM** — only explains a warning in natural language using the result the engine already computed. The LLM never calculates or decides.

**Balance check on each transfer:** if the balance after the transfer would be below bills due before next payday plus the safety buffer, the score gets +15 (`below_buffer`).

**Why fake-job scams stand out in the user's own money:**
1. Small "commission" paid to the victim first (bait).
2. Victim is asked to pay a "registration/unlock/deposit" fee.
3. Repeated, **growing** transfers to **new** accounts, often at odd hours.
4. Eventually draws on emergency savings.
Each of these is abnormal against a first jobber's baseline.

**Tiered autonomy (Autonomous Defense session):**
| Risk | System does by itself | Human role |
|---|---|---|
| Low | Allow | — |
| Medium | Warn with reasons, one-tap confirm | User decides |
| High | **Hold** + cooling-off period + "are you being told to do this?" questions | User can release after cooling-off |
| Critical / flagged account | **Block** | Only verification with the bank / trusted contact releases it |

**Mule-account bonus (#3):** if money from an unknown sender arrives and the user forwards most of it to another new account within a day, warn that their account may be used as a mule (criminal liability).

**Combo with LINE-bot idea:** when a transfer is held, ask "Did someone send you a message telling you to do this? Paste it here" and check it for fake-job patterns.

## Things to say carefully
- Don't claim "nobody has done this" — see `05-competitive-landscape.md`.
- Demo uses **synthetic** transactions and a **mock CFR list**. Say so.
- Numbers in the business model are assumptions until a pilot.

## One-line pitch
> Fake job scams don't look like scams to the victim, but they look completely abnormal in the victim's own money. We catch them at the moment of transfer, using the user's own financial behaviour.
