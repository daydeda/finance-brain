/*
 * Finance Brain engine — pure functions, no DOM.
 * Runs in the browser (window.Engine) and in Node (require) for tests.
 *
 * Architecture rule: this engine computes every number and every risk level.
 * The optional LLM layer may only phrase results from the facts returned here.
 */
(function (root) {
  'use strict';
  const DAY = 86400000;

  // ---------- helpers ----------
  const sum = (arr, f = (x) => x.amount) => arr.reduce((s, x) => s + f(x), 0);
  const toDate = (d) => (d instanceof Date ? d : new Date(d));
  function startOfDay(d) { const x = new Date(toDate(d)); x.setHours(0, 0, 0, 0); return x; }
  function quantile(sorted, q) {
    if (!sorted.length) return 0;
    const pos = (sorted.length - 1) * q;
    const lo = Math.floor(pos), hi = Math.ceil(pos);
    return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo);
  }
  function normAccount(s) {
    const str = String(s || '').trim();
    const digits = str.replace(/\D/g, '');
    return digits.length >= 6 ? digits : str.toLowerCase();
  }
  const txKey = (t) => normAccount(t.account || t.counterparty);
  function money(n) {
    return '฿' + Math.round(n).toLocaleString('en-US');
  }

  // ---------- pay cycle (used for bills that fall due before payday) ----------
  function nextPayday(now, payday) {
    const d = startOfDay(now);
    let p = new Date(d.getFullYear(), d.getMonth(), payday);
    if (p <= d) p = new Date(d.getFullYear(), d.getMonth() + 1, payday);
    return p;
  }
  function lastPayday(now, payday) {
    const n = nextPayday(now, payday);
    return new Date(n.getFullYear(), n.getMonth() - 1, payday);
  }

  // Bills due from today until (not including) next payday, not yet paid this cycle.
  function billsDue(state, now) {
    now = toDate(now);
    const today = startOfDay(now);
    const np = nextPayday(now, state.profile.payday);
    const lp = lastPayday(now, state.profile.payday);
    const out = [];
    for (const b of state.bills) {
      for (let m = 0; m <= 1; m++) {
        const due = new Date(today.getFullYear(), today.getMonth() + m, b.day);
        if (due >= today && due < np) {
          const paid = state.transactions.some(
            (t) => t.type === 'out' && t.billId === b.id && toDate(t.date) >= lp && toDate(t.date) <= now
          );
          if (!paid && !out.some((x) => x.id === b.id)) out.push({ ...b, due });
        }
      }
    }
    return out.sort((a, b) => a.due - b.due);
  }

  // ---------- behavioural baseline ----------
  function baseline(state, now, days = 60) {
    now = toDate(now);
    const from = new Date(now.getTime() - days * DAY);
    const hist = state.transactions.filter((t) => toDate(t.date) >= from && toDate(t.date) <= now);
    const transfers = hist.filter((t) => t.type === 'out' && t.category === 'transfer');
    const amounts = transfers.map((t) => t.amount).sort((a, b) => a - b);
    const night = transfers.filter((t) => { const h = toDate(t.date).getHours(); return h < 5; }).length;
    const known = new Set(state.transactions.filter((t) => toDate(t.date) <= now).map(txKey));
    return {
      transferCount: transfers.length,
      transferMedian: quantile(amounts, 0.5),
      transferP90: quantile(amounts, 0.9),
      nightShare: transfers.length ? night / transfers.length : 0,
      knownRecipients: known,
    };
  }

  // ---------- transfer risk (fake-shop + mule patterns) ----------
  const FAKE_JOB_WORDS = [
    'โอนก่อน', 'โอนมัดจำ', 'มัดจำ', 'จองก่อน', 'หลุดจอง', 'ของหลุด', 'ถูกกว่าตลาด', 'ถูกกว่าช็อป', 'โอนด่วน', 'ด่วนก่อนหมด',
    'ค่าประกันสินค้า', 'ค่าปลดล็อค', 'ไม่รับปลายทาง', 'ไม่นัดรับ', 'deposit', 'pay first', 'รับโอน', 'ถอนเงิน',
  ];
  // English meaning of the Thai keywords, shown to English readers.
  const WORD_EN = {
    'โอนก่อน': 'pay first', 'โอนมัดจำ': 'send a deposit', 'มัดจำ': 'deposit', 'จองก่อน': 'reserve first', 'หลุดจอง': 'dropped pre-order',
    'ของหลุด': 'leftover deal', 'ถูกกว่าตลาด': 'below market price', 'ถูกกว่าช็อป': 'cheaper than the store', 'โอนด่วน': 'transfer urgently',
    'ด่วนก่อนหมด': 'hurry before it is gone', 'ค่าประกันสินค้า': 'item insurance fee', 'ค่าปลดล็อค': 'unlock fee', 'ไม่รับปลายทาง': 'no cash on delivery',
    'ไม่นัดรับ': 'no meet-up', 'รับโอน': 'receive transfers', 'ถอนเงิน': 'withdraw money',
  };
  const glossWord = (w) => (WORD_EN[w] ? `“${w}” (${WORD_EN[w]})` : `“${w}”`);
  function findKeywords(text) {
    const t = String(text || '').toLowerCase();
    return FAKE_JOB_WORDS.filter((w) => t.includes(w));
  }

  /**
   * @param tx {amount, account, name, note, when}
   * @returns {score, level, action, signals[], flagged, isNew, needsEmergency, impact}
   */
  function assessTransfer(state, tx, now) {
    const when = toDate(tx.when || now);
    const amount = Number(tx.amount) || 0;
    const key = normAccount(tx.account || tx.name);
    const base = baseline(state, when);
    // Money that must stay in the account before payday: bills due + safety buffer.
    const obligations = sum(billsDue(state, when)) + state.profile.safetyBuffer;
    const signals = [];
    const add = (points, code, text, textEn) => signals.push({ points, code, text, textEn });

    const flagged = (state.flagged || []).find((f) => normAccount(f.account) === key);
    if (flagged) add(70, 'flagged', `บัญชีปลายทางอยู่ในรายชื่อบัญชีเสี่ยง (CFR): ${flagged.reason}`,
      `Destination account is on the risk list (CFR): ${flagged.reasonEn || flagged.reason}`);

    const isNew = !base.knownRecipients.has(key);
    if (isNew) add(15, 'new_recipient', 'คุณไม่เคยโอนหรือรับเงินกับบัญชีนี้มาก่อน',
      'You have never sent money to or received money from this account');

    if (base.transferCount >= 3) {
      const limit = Math.max(base.transferP90 * 2, base.transferMedian * 4);
      if (amount > limit) {
        const x = (amount / Math.max(1, base.transferMedian)).toFixed(0);
        add(20, 'amount_spike', `ยอดนี้สูงกว่ายอดโอนปกติของคุณประมาณ ${x} เท่า (ปกติราว ${money(base.transferMedian)})`,
          `This is about ${x}× your usual transfer (usually around ${money(base.transferMedian)})`);
      }
    } else if (amount > 5000) {
      add(10, 'amount_large', 'ยอดโอนค่อนข้างสูงและยังมีประวัติการโอนน้อย',
        'A fairly large amount, with little transfer history so far');
    }

    const hour = when.getHours();
    if (hour < 5 && base.nightShare < 0.1) add(15, 'odd_hour', `คุณแทบไม่เคยโอนเงินช่วง ${String(hour).padStart(2, '0')}:00 น.`,
      `You almost never transfer money around ${String(hour).padStart(2, '0')}:00`);

    const needsEmergency = amount > state.profile.balance;
    const belowObligations = !needsEmergency && state.profile.balance - amount < obligations;
    if (needsEmergency) {
      add(20, 'emergency_fund', 'ยอดนี้เกินเงินในบัญชี ต้องดึงจากเงินสำรองฉุกเฉิน',
        'This is more than your account balance and would use your emergency fund');
    } else if (belowObligations) {
      add(15, 'below_buffer', 'หลังโอนจะเหลือเงินไม่พอจ่ายบิลและเงินสำรองก่อนเงินเดือนเข้า',
        'After this transfer you could not cover your bills and safety buffer before payday');
    }

    // escalating transfers to accounts first seen in the last 7 days
    const weekAgo = new Date(when.getTime() - 7 * DAY);
    const firstSeen = new Map();
    for (const t of [...state.transactions].sort((a, b) => toDate(a.date) - toDate(b.date))) {
      const k = txKey(t);
      if (!firstSeen.has(k)) firstSeen.set(k, toDate(t.date));
    }
    const recentNew = state.transactions
      .filter((t) => t.type === 'out' && t.category === 'transfer' && toDate(t.date) >= weekAgo && toDate(t.date) <= when
        && firstSeen.get(txKey(t)) >= weekAgo)
      .sort((a, b) => toDate(a.date) - toDate(b.date));
    if (recentNew.length >= 1 && isNew) {
      const seq = [...recentNew.map((t) => t.amount), amount];
      const increasing = seq.every((v, i) => i === 0 || v > seq[i - 1]);
      if (increasing) {
        add(30, 'escalation', `นี่คือการโอนครั้งที่ ${seq.length} ไปยังบัญชีใหม่ในสัปดาห์นี้ และยอดสูงขึ้นทุกครั้ง (${seq.map(money).join(' → ')}) ซึ่งเป็นรูปแบบที่ร้านปลอมใช้เรียกเก็บเงินเพิ่ม`,
          `Transfer no. ${seq.length} to a new account this week, each one larger (${seq.map(money).join(' → ')}). Fake shops use this pattern to ask for more money`);
      }
    }

    const kw = findKeywords(`${tx.note || ''} ${tx.name || ''} ${tx.pastedMessage || ''}`);
    if (kw.length) add(20, 'keywords', `ข้อความในรายการมีคำที่มักพบในการหลอกขายของ: “${kw.slice(0, 3).join('”, “')}”`,
      `The transfer text has words common in fake shop scams: ${kw.slice(0, 3).map(glossWord).join(', ')}`);

    // message: the user pasted the message they were sent; SI read it into yes/no signals.
    const msgSig = sanitizeSignals(tx.messageSignals);
    const msgHits = MESSAGE_SIGNALS.filter((s) => msgSig[s.key]);
    if (msgHits.length) {
      const pts = Math.min(50, msgHits.reduce((n, s) => n + s.w, 0));
      add(pts, 'message', `ข้อความที่ผู้ติดต่อส่งมามีสัญญาณหลอกลวง: ${msgHits.map((s) => s.text).join('; ')}`,
        `The message the payee sent has warning signs: ${msgHits.map((s) => s.textEn).join('; ')}`);
    }

    // bait: small money from an unknown party in the last 72h, then money out to a new account
    const threeDaysAgo = new Date(when.getTime() - 3 * DAY);
    const inbound = state.transactions.filter((t) => t.type === 'in' && toDate(t.date) >= threeDaysAgo && toDate(t.date) <= when
      && firstSeen.get(txKey(t)) >= new Date(when.getTime() - 30 * DAY) && t.category !== 'salary');
    const bait = inbound.find((t) => t.amount <= 1000);
    if (bait && isNew) add(15, 'bait', `เพิ่งได้รับเงินเล็กน้อย (${money(bait.amount)}) จาก “${bait.counterparty}” ที่ไม่เคยรู้จัก มิจฉาชีพมักโอนเงินก้อนเล็กมาก่อนเพื่อให้เหยื่อไว้ใจ`,
      `You just got a small payment (${money(bait.amount)}) from an unknown sender, “${bait.counterparty}”. Scammers often send a small amount first to win trust`);

    // mule: money from a stranger is being forwarded on
    const twoDaysAgo = new Date(when.getTime() - 2 * DAY);
    const strangerIn = state.transactions.find((t) => t.type === 'in' && t.amount >= 2000 && t.category !== 'salary'
      && toDate(t.date) >= twoDaysAgo && toDate(t.date) <= when && firstSeen.get(txKey(t)) >= twoDaysAgo);
    if (strangerIn && amount >= strangerIn.amount * 0.7 && txKey(strangerIn) !== key) {
      add(25, 'mule', `เงิน ${money(strangerIn.amount)} ที่เพิ่งเข้ามาจากคนที่ไม่รู้จักกำลังถูกโอนต่อ บัญชีของคุณอาจถูกใช้เป็นบัญชีม้า ซึ่งมีความผิดทางกฎหมาย`,
        `You are forwarding ${money(strangerIn.amount)} that just arrived from a stranger. Your account may be used as a mule account, which is a crime`);
    }

    const score = Math.min(100, signals.reduce((s, x) => s + x.points, 0));
    let level = 'low';
    if (flagged || score >= 85) level = 'critical';
    else if (score >= 55) level = 'high';
    else if (score >= 30) level = 'medium';
    const action = { low: 'allow', medium: 'confirm', high: 'hold', critical: 'block' }[level];

    return {
      score, level, action, signals: signals.sort((a, b) => b.points - a.points),
      flagged: flagged || null, isNew, needsEmergency,
      impact: {
        balanceAfter: Math.max(0, state.profile.balance - amount),
        belowObligations,
        obligations,
      },
    };
  }

  // Standing alert: has the account recently behaved like a mule?
  function muleAlert(state, now) {
    now = toDate(now);
    const since = new Date(now.getTime() - 2 * DAY);
    const firstSeen = new Map();
    for (const t of [...state.transactions].sort((a, b) => toDate(a.date) - toDate(b.date))) {
      const k = txKey(t); if (!firstSeen.has(k)) firstSeen.set(k, toDate(t.date));
    }
    for (const inT of state.transactions) {
      if (inT.type !== 'in' || inT.amount < 2000 || inT.category === 'salary') continue;
      const d = toDate(inT.date);
      if (d < since || d > now || firstSeen.get(txKey(inT)) < since) continue;
      const fwd = state.transactions.find((o) => o.type === 'out' && toDate(o.date) > d
        && toDate(o.date) - d <= DAY && o.amount >= inT.amount * 0.7 && txKey(o) !== txKey(inT));
      if (fwd) return { inbound: inT, outbound: fwd };
    }
    return null;
  }

  // ---------- state changes ----------
  function applyTransaction(state, t) {
    const tx = { id: t.id || 'tx_' + Math.random().toString(36).slice(2, 10), ...t };
    tx.date = toDate(tx.date || Date.now()).toISOString();
    tx.amount = Math.round(Number(tx.amount) * 100) / 100;
    if (tx.type === 'in') state.profile.balance += tx.amount;
    else if (tx.category === 'saving') { state.profile.balance -= tx.amount; state.profile.emergencyFund += tx.amount; }
    else {
      if (tx.amount > state.profile.balance) {
        const fromFund = tx.amount - state.profile.balance;
        state.profile.emergencyFund = Math.max(0, state.profile.emergencyFund - fromFund);
        state.profile.balance = 0;
        tx.fromEmergency = fromFund;
      } else state.profile.balance -= tx.amount;
    }
    state.transactions.push(tx);
    return tx;
  }

  // ---------- Ask tab: scam and mule guidance (rules only) ----------
  const SCAM_TIPS = 'สัญญาณของร้านค้าออนไลน์ปลอม: ราคาถูกกว่าตลาดผิดปกติ เร่งให้โอนก่อน ไม่รับเก็บเงินปลายทางหรือนัดรับ และให้โอนเข้าบัญชีส่วนตัวที่ไม่เคยโอน ถ้าไม่แน่ใจโทร 1441 (ศูนย์ AOC) ก่อนโอน';
  const MULE_TIPS = 'ถ้ามีคนให้รับเงินแล้วขอให้โอนต่อ นั่นคือบัญชีม้า ซึ่งมีความผิดทางกฎหมายแม้ไม่รู้ตัว ให้หยุดโอนและโทร 1441 ทันที';
  const AFTER_SCAM = 'ถ้าโอนให้มิจฉาชีพไปแล้ว ให้ทำทันที: 1) โทรหาธนาคารของคุณเพื่อขอระงับบัญชีปลายทาง 2) โทร 1441 (ศูนย์ AOC ตลอด 24 ชั่วโมง) 3) แจ้งความออนไลน์ที่ thaipoliceonline.go.th 4) เก็บหลักฐาน เช่น แชท สลิป และเลขบัญชีปลายทาง ยิ่งแจ้งเร็ว ยิ่งมีโอกาสระงับเงินได้ทัน';
  const SCAM_TIPS_EN = 'Signs of a fake online shop: a price far below market, pressure to pay first, no cash on delivery or meet-up, and payment to a personal account you have never used. If unsure, call 1441 (the AOC anti-scam hotline) before you transfer.';
  const MULE_TIPS_EN = 'If someone asks you to receive money and pass it on, that is a mule account. It is a crime even if you did not know. Stop transferring and call 1441 now.';
  const AFTER_SCAM_EN = 'If you already sent money to a scammer, do this now: 1) call your bank to freeze the receiving account 2) call 1441 (AOC, open 24 hours) 3) report online at thaipoliceonline.go.th 4) keep evidence such as chats, slips and the account number. The sooner you report, the better the chance of freezing the money.';
  const HELP_EN = 'Ask me about fake online shops, mule accounts or a suspicious transfer, for example “How do I spot a fake online shop?” or “I was asked to pass money on”.';

  function answer(question) {
    const q = String(question || '').toLowerCase();
    if (/(ไปแล้ว|แจ้งความ|อายัด|ขอเงินคืน|already|report|refund|money back)/.test(q)) return { text: AFTER_SCAM, textEn: AFTER_SCAM_EN, facts: { intent: 'after_scam' } };
    if (/(ม้า|รับโอน|โอนต่อ|mule|forward|pass (it|money) on|receive money)/.test(q)) return { text: MULE_TIPS, textEn: MULE_TIPS_EN, facts: { intent: 'mule_tips' } };
    if (/(มิจฉา|โกง|scam|ร้าน|ซื้อของ|ปลอดภัย|หลอก|fake|fraud|shop|seller|safe)/.test(q)) return { text: SCAM_TIPS, textEn: SCAM_TIPS_EN, facts: { intent: 'scam_tips' } };
    return {
      text: 'ถามได้เรื่องร้านค้าออนไลน์ปลอม บัญชีม้า หรือการโอนที่น่าสงสัยครับ เช่น “ร้านปลอมสังเกตยังไง” หรือ “ถูกขอให้โอนต่อต้องทำยังไง”',
      textEn: HELP_EN,
      facts: { intent: 'help' },
    };
  }

  // Signals the LLM may report about a pasted message. The LLM answers yes/no per signal only;
  // wording and weights live here, so the score stays deterministic and auditable.
  const MESSAGE_SIGNALS = [
    { key: 'pay_before_goods', w: 30, text: 'ให้โอนเงินเต็มจำนวนหรือมัดจำก่อนได้ของ', textEn: 'asks you to pay or send a deposit before you get the item',
      desc: 'the seller asks the reader to pay in full or send a deposit before receiving the item' },
    { key: 'price_too_low', w: 25, text: 'ราคาถูกกว่าตลาดผิดปกติ', textEn: 'offers a price far below market',
      desc: 'the price is unusually low for the item, such as a phone far below the normal price' },
    { key: 'no_safe_option', w: 20, text: 'ไม่ยอมเก็บเงินปลายทาง ไม่ให้นัดรับหรือดูของ', textEn: 'refuses cash on delivery, meet-up or inspection',
      desc: 'the seller refuses cash on delivery, meeting in person, inspecting the item or using a marketplace checkout' },
    { key: 'pressure_urgency', w: 15, text: 'เร่งให้รีบโอนก่อนของหมด', textEn: 'pressures you to pay before it is gone',
      desc: 'the seller creates urgency, such as limited stock, other buyers waiting or a short deadline' },
    { key: 'personal_account', w: 20, text: 'ให้โอนเข้าบัญชีชื่อบุคคลหรือชื่อไม่ตรงกับร้าน', textEn: 'asks for payment to a personal or unrelated account name',
      desc: 'payment goes to a personal account or a name that does not match the shop' },
    { key: 'move_off_platform', w: 15, text: 'พาออกจากแพลตฟอร์มไปคุยหรือจ่ายในแชทส่วนตัว', textEn: 'moves you off the platform to a private chat',
      desc: 'the seller asks the reader to continue or pay in a private chat or outside link instead of the platform' },
  ];
  const SIGNAL_KEYS = MESSAGE_SIGNALS.map((s) => s.key);
  const SIGNAL_WEIGHT = Object.fromEntries(MESSAGE_SIGNALS.map((s) => [s.key, s.w]));

  // Keep only known signal keys that are exactly `true`. Anything else from the LLM is ignored.
  function sanitizeSignals(raw) {
    const out = {};
    if (!raw || typeof raw !== 'object') return out;
    for (const k of SIGNAL_KEYS) if (raw[k] === true) out[k] = true;
    return out;
  }

  // Rule checks always run. LLM signals (optional) add points on top; the engine computes the score.
  function checkMessage(text, llmSignals) {
    const kw = findKeywords(text);
    const hasLink = /(https?:\/\/|line\.me|bit\.ly|t\.me)/i.test(text);
    const cheapOffer = /(ราคาถูก|ถูกมาก|ถูกกว่า|ครึ่งราคา|หลุดจอง|ของหลุด|cheap|half price|discount)/i.test(text);
    const sig = sanitizeSignals(llmSignals);
    const reasons = [];
    if (kw.length) reasons.push({ key: 'keywords', text: `คำที่มักพบในร้านปลอม: “${kw.slice(0, 3).join('”, “')}”`, textEn: `words common in fake shops: ${kw.slice(0, 3).map(glossWord).join(', ')}` });
    if (hasLink) reasons.push({ key: 'link', text: 'มีลิงก์ให้กดออกไปนอกแชท', textEn: 'contains a link to click outside the chat' });
    if (cheapOffer) reasons.push({ key: 'cheap', text: 'ชูราคาถูกผิดปกติ', textEn: 'pushes an unusually cheap price' });
    for (const s of MESSAGE_SIGNALS) if (sig[s.key]) reasons.push({ key: s.key, text: s.text, textEn: s.textEn });
    const ruleScore = Math.min(100, kw.length * 20 + (hasLink ? 15 : 0) + (cheapOffer ? 20 : 0));
    const signalScore = Object.keys(sig).reduce((n, k) => n + SIGNAL_WEIGHT[k], 0);
    const score = Math.min(100, ruleScore + signalScore);
    return {
      score, keywords: kw, hasLink, cheapOffer, reasons,
      signals: Object.keys(sig), usedSignals: Object.keys(sig).length > 0,
      likelyScam: score >= 40,
    };
  }

  // Mask PII before anything leaves the device/bank (PDPA).
  function maskPII(text) {
    return String(text)
      .replace(/\b\d{3}-\d-\d{5}-\d\b/g, '[ACCOUNT]')
      .replace(/\b\d[\d\s-]{11,}\d\b/g, (m) => (m.replace(/\D/g, '').length === 13 ? '[THAI-ID]' : '[NUMBER]'))
      .replace(/\b0\d{1,2}[-\s]?\d{3}[-\s]?\d{3,4}\b/g, '[PHONE]')
      .replace(/\b\d{3}-\d-\d{5}-\d\b/g, '[ACCOUNT]')
      .replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '[EMAIL]');
  }

  const api = {
    DAY, money, normAccount, billsDue, baseline,
    assessTransfer, muleAlert, applyTransaction, answer, checkMessage, maskPII, findKeywords,
    messageSignals: MESSAGE_SIGNALS, sanitizeSignals,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Engine = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
