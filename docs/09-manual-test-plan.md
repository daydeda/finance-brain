# Manual test plan (hand-typed, no scripted scenarios)

`npm test` already checks the engine. This plan checks what it cannot: the screens, buttons and messages.

## Setup
- Open `app/index.html` (double-click). Each laptop keeps its own data.
- **Reset before every case:** tap the avatar (top left on Home) → **รีเซ็ตข้อมูลจำลอง** → OK.
- Test between 05:00 and 23:59. Before 05:00 the night signal adds points.
- "New account" below means `111-1-11111-1`, name `สมชาย ใจดี`. "Second account" means `222-2-22222-2`, name `สมหญิง ดีใจ`.
- Transfers: tab **โอนเงิน** → fill the form → **ถัดไป**. Leave the memo (บันทึกช่วยจำ) empty unless the case gives one.
- On a warning, "confirm" means **ฉันตรวจสอบแล้ว ยืนยันโอน**.

**Main pass check:** the number on the warning screen (`คะแนน X/100`) matches the number in the Expected column. Reasons appear in Thai on screen, e.g. `ปกติราว ฿…` (unusual amount) and `ยอดสูงขึ้นทุกครั้ง` (rising amounts).

Levels: **low** = e-slip at once · **medium** = ควรระวัง (warn + confirm) · **high** = ความเสี่ยงสูง (hold + questions) · **critical** = อันตราย (blocked).

## A. Normal use (must not nag)
| # | Do this | Expected | Pass? |
|---|---|---|---|
| A1 | Tap favourite **ต้น (เพื่อน)**, ฿450, memo `หารค่าข้าว` | low. Slip says ผ่านอัตโนมัติ, balance ฿21,200 | |
| A2 | New account, ฿300, memo `ค่าของ` | low (a new account alone is not a warning) | |

## B. One risk at a time
| # | Do this | Expected | Pass? |
|---|---|---|---|
| B1 | New account, ฿15,000 | medium 50: unusual amount, new account, bills not covered | |
| B2 | New account, ฿25,000 (more than the balance) | high 55: needs emergency fund | |
| B3 | New account, ฿40,000 | Toast ยอดเงินไม่พอ, no transfer | |
| B4 | New account, ฿500, memo `ค่าสมัครภารกิจ VIP` | medium 35: scam words | |
| B5 | New account, ฿300, tick **จำลองเวลาโอน**, 02:10 | medium 30: odd hour | |

## C. Behaviour, not keywords
| # | Do this | Expected | Pass? |
|---|---|---|---|
| C1 | New account ฿1,000, then second account ฿3,000 | 1st low. 2nd medium 45: rising amounts to new accounts | |
| C2 | New account ฿1,000, then second account ฿800 | Both low | |

## D. Fake-job chain
Type these in order, without resetting between steps.

| # | Account / name | Amount, memo | Then | Expected | Pass? |
|---|---|---|---|---|---|
| D1 | `102-3-44551-2` / `แอดมินภารกิจ` | ฿500 `ค่าสมัครภารกิจ VIP` | confirm | medium 35 | |
| D2 | `205-8-99120-4` / `ฝ่ายการเงิน JobTask` | ฿1,800 `ปลดล็อคคอมมิชชั่น` | see E | high 65 | |
| D3 | `777-2-31415-9` / `บจก. ดิจิทัล แอดเวิร์ค` | ฿30,000 `มัดจำถอนเงินคอมคืน`, time 02:10 | | critical 100, no bank-verify button | |

With a ฿150 "commission" received first (G4), D1 and D2 score higher. That is correct.

Also try: at D1 press **ยกเลิก**, then do D2. Expected: medium, not high (a cancelled transfer is not history).

## E. Hold screen
E1, E2, E5 and E6 each start fresh: reset, then do B2. E3 and E4 continue from E2.
| # | Do this | Expected | Pass? |
|---|---|---|---|
| E1 | Answer ไม่ใช่, ไม่ใช่, ใช่ and wait 15 s | **ยืนยันโอน** turns on only after both. Slip follows | |
| E2 | Answer ใช่, ใช่, ไม่ใช่ | Jumps to อันตราย (blocked) at once | |
| E3 | After E2: **ยืนยันกับเจ้าหน้าที่ธนาคาร** → **ไม่ใช่** | Stays blocked | |
| E4 | Same button → **ใช่** | Released, slip says bank confirmed | |
| E5 | Paste `งานกดไลก์ รายได้วันละ 500 บาท` into the message box on the hold screen | Red scam warning | |
| E6 | Press **ยกเลิกการโอน** | Balance unchanged | |

## F. Blocked list and tools
| # | Do this | Expected | Pass? |
|---|---|---|---|
| F1 | Transfer ฿100 to `888-1-00007-7`, name `ทดสอบ` | critical (listed account) | |
| F2 | ความปลอดภัย → add `111-1-11111-1` with a reason → transfer ฿100 to it, name `ทดสอบ` | critical | |
| F3 | Home → **ตรวจบัญชีปลายทาง** → `777-2-31415-9` | Red, on the risk list | |
| F4 | Same tool → `111-1-11111-1` (after reset) | Not found, but not guaranteed safe | |
| F5 | **ถาม Brain** → paste `งานกดไลก์ รายได้วันละ 500 บาท` | Scam verdict | |
| F6 | Tap each of the three question chips | Three different answers | |
| F7 | After any warning: bell, then **ดูประวัติทั้งหมด** | Entry with amount, decision and reasons | |

## G. Money coming in (mule and bait)
Home → **รับเงิน (จำลอง)** adds mock money from any sender. Reset first.

| # | Do this | Expected | Pass? |
|---|---|---|---|
| G1 | Receive ฿8,000 from `คุณ ก.` / `415-9-30303-2` | Balance ฿29,650, shown in รายการ | |
| G2 | Type it: `520-1-77665-0` / `คุณ ส.`, ฿7,500 | high 60: mule warning | |
| G3 | Answer ไม่ใช่, ไม่ใช่, ใช่, wait 15 s, press **ยืนยันโอน**, go Home | Red mule-account alert on Home | |
| G4 | Reset. Receive ฿150 from `JobTask Thailand` / `302-5-88812-6`, then do D1 and D2 | D1 medium 50, D2 high 80 (small "commission" first) | |

## Report a problem
Case number, what you typed, what you saw, screenshot.
