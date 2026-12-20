# Pitch script (English), 6:30 including demo

Use with the current slides. Text in [ ] is a stage direction; do not read it aloud.

| Time | Section | Length |
|---|---|---|
| 0:00 | Hook + Problem | 1:00 |
| 1:00 | Solution | 0:45 |
| 1:45 | How it works | 0:45 |
| 2:30 | SI | 0:55 |
| 3:25 | Impact | 0:40 |
| 4:05 | Future | 0:35 |
| 4:40 | Switch to prototype | 0:05 |
| 4:45 | **Demo** | 1:30 |
| 6:15 | Close | 0:10 |
| 6:25 | End (5 seconds spare) | |

## 1. Hook + Problem (0:00–1:00)

[Show the hook slide. Point at the transfer screen. Don't introduce yourself yet.]

We have all seen this screen. Recipient. Amount. "Confirm transfer."
[Click once to reveal the text.]
You think you are paying for a cheap iPhone from a shop on Facebook. In fact, you are about to send money to a scammer, without knowing it.

[Pause 2 seconds.]

One tap, and the money is gone. There is no undo button.

Hello, we are team Bang Tok Bandai Mai Dai Khai Roti. We built Personal Finance Brain, which checks every transfer before the money leaves.

[Next: Problem slide.]

Many people think scam victims are the elderly, but police data shows ages 21 to 30 are at the highest risk. A Chulalongkorn University survey found that nearly 82% of Gen Y have been targeted by scammers. And the most reported case type is fake shopping. That is the problem we chose.

It starts with a post selling something below market price. The shop asks you to pay first, to an account you have never used, and then the shop disappears. The victim already believes, so they transfer. Today's systems try to freeze the money after it has left, which is too late.

## 2. Solution (1:00–1:45)

To the victim, a fake shop looks normal. In their bank account, it clearly does not: a new recipient, an amount many times their usual, sometimes at 2 a.m. because the seller is rushing them, and the shop's account is often a mule account the bank already knows about.

Personal Finance Brain is a feature inside the banking app. It compares every transfer with that user's normal behaviour. If it looks risky, it warns and explains why. If the risk is high, it does a Soft Freeze: only that transaction is held for 15 to 30 minutes. The app is not locked, and the person still decides.

The bank pays. It is free for users.

## 3. How it works (1:45–2:30)

Say Mind, who is 23, finds a shop selling a cheap iPhone. The system works in three steps.

One: it takes data the bank already has: balance, recipient, time, history, and the CFR list of risky accounts.

Two: it compares this with normal behaviour and gives a risk score from 0 to 100.

Three: it responds by level. Low: transfer. Caution: warn. High: hold. Critical: block. You will see it working in the demo.

## 4. SI (2:30–3:25)

We use SI in two ways. First, to build the prototype: it helped write the code, the scoring rules and the tests.

Second, inside the system. The risk score comes from rules and behaviour statistics. The language model has two jobs: reading a seller's message into yes or no warning signs, and explaining the reasons in plain words. It does not calculate money and it does not decide. Personal data is masked before anything is sent to it.

The system can warn or hold on its own, but it never moves money for the user. Critical transactions need the bank to verify.

If it warns too much, the user answers some questions, waits out the timer, and continues. If it misses something, the CFR list is another layer. Every decision is saved in an audit log.

## 5. Impact (3:25–4:05)

These are expected results. We have not tested with real users yet.

Users find out before the money leaves, and normal transfers are not interrupted. Banks reduce losses, earn more trust, and stay in line with Bank of Thailand guidance. For society, it cuts the flow of money into mule accounts, which fake shops use to get paid.

In a pilot, we will measure how many risky transfers are stopped, and how often we warn when we should not.

## 6. Future (4:05–4:40)

We will start with a pilot in one banking app, with first jobbers aged 21 to 30, then expand to e-wallets, the AOC 1441 centre and the CFR system.

Our limits today: the prototype uses mock data, and scoring is based on rules and statistics. A model still needs to be trained on real data.

Our goal is for every banking app to warn you before the money is gone. Now, let us show you the demo.

[Switch to the prototype tab, http://localhost:3000]

## 7. Demo (4:45–6:15)

The prototype screens are in Thai. Button labels are shown here as they appear. Use the normal โอนเงิน (transfer) screen and type the values yourself. Do not use the demo-panel buttons: those are fake-job cases. The values are on the card at the end.

**Home screen (10 s)**

Mind has 21,650 baht. Protection is on. There is a button to check a recipient account and a button to call 1441.

**Fake shop (60 s)**

[Tap the โอนเงิน tab. Type account 611-9-12345-0, name ร้าน iPhone มือสอง, amount 12900, memo ค่า iPhone 13. Tap ถัดไป.]

Mind sees a post selling an iPhone for 12,900 baht, below market price. The shop wants payment first. The system gives a caution warning, with reasons from Mind's own money: Mind has never paid this account, the amount is 11 times the usual, and there would not be enough left for the bills.

[Tap ยกเลิก. Do not confirm, or there won't be enough money for the next steps.]

[Tick จำลองเวลาโอน (02:10). Tap ถัดไป.]

If the seller rushes Mind into paying at 2 a.m., the risk is high. The system holds the transfer and asks: did someone tell you to send this? Have you met this person? The demo waits 15 seconds; the real system gives 15 to 30 minutes to think.

[Tap ยกเลิกการโอน.]

[Untick the time. Change the account to 888-1-00007-7. Tap ถัดไป.]

And if the shop's account is on the CFR list, because fake shops often use mule accounts, the system blocks it at once until the bank verifies.

[Tap ยกเลิกการโอน. The app goes back to the home screen.]

**Normal transfer (20 s)**

[Tap the โอนเงิน tab → tap ต้น in favourites → amount 450 → ถัดไป]

But 450 baht to the same friend as usual goes straight through, with no interruption.

## 8. Close (6:15–6:25)

[Back to the Thank you slide.]

Slow down. Think for a moment. Before your money is gone. Thank you.

---

## Demo card (type exactly this)

| Step | Account | Name | Amount | Memo | Time | Expected |
|---|---|---|---|---|---|---|
| 1 | 611-9-12345-0 | ร้าน iPhone มือสอง | 12900 | ค่า iPhone 13 | off | Caution → tap ยกเลิก |
| 2 | same | same | same | same | on, 02:10 | High → tap ยกเลิกการโอน |
| 3 | 888-1-00007-7 | same | same | same | off | Critical (CFR) → tap ยกเลิกการโอน |
| 4 | tap ต้น | (filled in) | 450 | หารค่าข้าว | off | Goes through |

- Do not write "มัดจำ" (deposit) in the memo: the reason shown would say "common in fake online jobs".
- Do not use account 777-2-31415-9: its reason says "fake online job case".
- Some prototype text still mentions jobs, such as the home banner and the second hold question. If asked: the system looks at the transfer, not the story, so it works for any scam that ends in a transfer.

## Before going on stage

- Run `node server.js` in the project folder, then open http://localhost:3000
- Reset the mock data (รีเซ็ตข้อมูลจำลอง) and keep the prototype tab open.
- Rehearse the demo card once, then reset again.
- Impact slide: fill in the [__] / 5 test result, or delete it.
- If localhost fails, double-click `app/index.html`.
- If you run long, cut the "limits" paragraph in section 6 to one sentence, or skip demo step 2 (2 a.m.).
- Likely Q&A questions are in the Thank you slide's speaker notes.
