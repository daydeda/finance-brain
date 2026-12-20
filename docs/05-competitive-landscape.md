# Has the bank already done this? — competitive landscape

**Answer: the pieces exist separately; the combination doesn't seem to exist in one product.**

## What exists
| What | Who | Gap vs our idea |
|---|---|---|
| Budgeting for young Thais (Cloud Pocket, expense summary) | MAKE by KBank — 78% of core users under 30 | Manual and backward-looking; no forecast, no "can I afford this?" |
| Bank-side fraud monitoring | All Thai banks — BOT guidelines require proactive monitoring of unusual transactions using multiple sources incl. CFR; BOT plans "Customer Profiling" daily transfer limits | Mostly invisible to the user; blocks/freezes rather than explains |
| Behaviour-sequence fraud model | Kakao Bank (Korea, June 2026) — "sequence detection model" looks at behaviour before/after each transaction | Abroad; not combined with daily money planning |
| AI call bot on flagged transfers | Kakao Bank, KB Kookmin Card | Same |
| AI smishing text checker in-app | K Bank (Korea, Jan 2026) | Message-based, like the LINE-bot idea |

## Scammer data the bank already has (how the system knows bad accounts)
- **Central Fraud Registry (CFR):** since 1 Aug 2024 all Thai commercial banks share data on suspected mule accounts / high-risk individuals.
- BOT later required sharing data on people showing suspicious behaviour **even without a victim report**.
- **AOC 1441:** Ministry of DE's Anti Online Scam Operation Center, central incident reporting.
- Sept 2026: plan to integrate CFR + AMLO-linked suspicious-behaviour system + AOC 1441 records.
- BOT's own roadmap includes warning customers who may be falling victim, by combining CFR mule data with real-time transactions — **our idea matches the regulator's direction.**

Our system needs **no new data collection**: layer 1 = user's own history (already at the bank); layer 2 = CFR/bank lists.

## What's new in ours
1. Fraud protection built on **the user's own transfer behaviour** (one personal model).
2. Warnings in terms of the user's own money ("this leaves you below your bills and safety buffer; it's your 4th growing transfer to a new account this week").
3. Focus on **fake-job scams for first jobbers** in Thailand.

## How to say it
> Banks already detect fraud on their side, and budgeting apps like MAKE already help young people manage money. But these are separate. We combine them: a personal model that knows your normal transfers also notices when a fake job is draining your savings, and explains it in terms of your own money.

Mentioning Kakao Bank makes the idea **more** credible (behaviour-based detection works).

## Sources
- BOT CFR announcement: https://www.bot.or.th/en/news-and-media/news/news-20240902.html
- BOT fraud measures: https://www.bot.or.th/en/fraud/fraud-measure-development.html
- BOT FinSafeguard (customer profiling, CFR + real-time): https://www.bot.or.th/en/finsafeguard/finsafeguard-measure.html
- Tilleke & Gibbins on BOT digital fraud guidelines: https://www.tilleke.com/insights/thailand-issues-mandatory-guidelines-enhancing-digital-fraud-controls/7/
- Khaosod English, DE crackdown (Sept 2026): https://www.khaosodenglish.com/sponsored/2026/09/03/de-minister-steps-up-crackdown-on-online-scammers/
- MAKE by KBank (App Store): https://apps.apple.com/us/app/id1496532821
- Thairath on MAKE users under 30: https://www.thairath.co.th/money/personal_finance/finance_banking/2731820
- Kakao Bank sequence model: https://mbiz.heraldcorp.com/article/10778724
- Kakao Bank AI safety call bot: https://mbiz.heraldcorp.com/article/10926876
- K Bank smishing AI: https://view.asiae.co.kr/en/article/2026012208531645891
