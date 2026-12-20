# PDPA and data handling

Not legal advice — check with the PDPA speaker (Kanok Konglar) if possible. Showing judges you did is itself a strong point.

## Principles for our system
1. **Consent first.** Feature is opt-in inside the bank app; plain-Thai notice of what is analysed, why, and how to turn it off.
2. **No new data collection.** Uses transaction history the bank already holds + CFR lists the bank already receives.
3. **Processing stays inside the bank.** Baseline and risk scoring run on bank systems.
4. **LLM sees computed facts only.** Never raw transactions. Before any text goes to an external LLM, mask Thai ID numbers (13 digits), phone numbers, account numbers, emails. External LLM APIs usually run abroad → cross-border transfer rules; masking reduces this.
5. **Explainable decisions + audit trail.** Every hold/block stores the reasons shown to the user (supports NIST SP 800-61r3 incident response and dispute handling).
6. **User rights.** View, correct, delete the personal baseline; turn the feature off.

## In the prototype
- All data is synthetic and stored only in the browser's localStorage.
- `server.js` masks PII before calling the optional LLM, and the LLM receives only the computed facts JSON.
- Every risk decision is stored in an audit log (ความปลอดภัย tab → ประวัติการตรวจของระบบ).

## Slide line
> We check the money pattern, not your private life. The data never leaves the bank, the AI only sees numbers we already computed, and every decision comes with its reasons.

## Earlier notes for the LINE-bot alternative (kept for reference)
Mask PII before LLM, delete raw messages within 24h, keep only scam indicators (links, numbers, accounts) for a blocklist; screenshots are the highest risk.
