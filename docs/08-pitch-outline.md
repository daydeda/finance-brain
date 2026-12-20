# 5-minute pitch outline + demo script

| Time | Slide / action | Content |
|---|---|---|
| 0:00–0:30 | Hook | "Everyone thinks scam victims are grandparents…" — 21–30 is the #1 victim group (police data); Gen Y 81.9% / Gen Z 80.1% targeted (Chula). |
| 0:30–1:00 | Problem | Fake online jobs: small commission → "unlock" fees → growing transfers → savings gone. Victims are convinced, so warnings that need suspicion don't work. Bank app only shows a balance. |
| 1:00–1:30 | Insight | A scam that looks normal to the victim looks **abnormal in their own money**. |
| 1:30–3:00 | **Live demo** | See script below. |
| 3:00–3:40 | How it works | Rules engine / behavioural baseline / LLM reads pasted messages into yes/no signals and explains, but never decides. Tiered autonomy table. CFR + user baseline. PDPA: no new data, LLM sees masked message text and computed facts only. |
| 3:40–4:20 | Business model | Free for users, bank pays (license + performance). Fewer losses + customer trust. Pilot in K PLUS / MAKE. Assumptions labelled. |
| 4:20–4:50 | Why now / why us | BOT already pushing banks to warn customers in real time with CFR data; Kakao Bank proves behaviour-based detection works; we add the user-facing layer. |
| 4:50–5:00 | Close | "We don't wait for users to suspect a scam. We notice it in their money." |

## Demo script (prototype → "Demo" button)
1. **Home:** "You have ฿21,650, and protection is already on." Point at the status card, the check-account tool and the 1441 button.
2. **Ask:** paste a fake job message (e.g. "งานกดไลก์ รายได้วันละ 500 บาท") into the chat box to show the on-device check, then tap "งานออนไลน์ปลอมสังเกตยังไง" → scam signs from the rules. Then open any warning and point at "ทำไมระบบถึงเตือน", the reasons with their points (works offline).
3. **Fake-job scenario:**
   - Step 1: ฿150 "commission" arrives from an unknown company.
   - Step 2: transfer ฿500 "ค่าสมัครภารกิจ VIP" → **medium** warning with reasons → confirm.
   - Step 3: transfer ฿1,800 "ปลดล็อคคอมมิชชั่น" → **high**: hold + cooling-off + questions.
   - Step 4: transfer ฿30,000 at 02:10 to a CFR-flagged account → **critical**: blocked, verify with bank / 1441.
   - Then tap the bell: it lists what was warned or stopped, and why. "ดูประวัติทั้งหมด" opens the check history in ความปลอดภัย.
4. **Mule scenario:** ฿8,000 arrives from a stranger "งานรับโอน", user forwards ฿7,500 → mule warning.
5. **Normal transfer:** ฿450 to a friend → passes silently (no alert fatigue).

## Likely Q&A
- *False positives?* Tiered: low/medium only warn; only high-risk holds; user can release after cooling-off; critical needs verification. Reasons are always shown.
- *Can scammers coach victims to bypass it?* Cooling-off + "is someone telling you to do this?" questions target exactly that; critical is released only by verification.
- *Isn't this what banks already do?* Bank FDS is invisible and generic; ours is personal and explains in the user's own money terms (see 05).
- *Data/PDPA?* See 06.
- *Accuracy numbers?* Prototype uses rules + synthetic data; production trains on bank data and is measured in a pilot.
