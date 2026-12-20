/*
 * Synthetic data for one fictional first jobber + demo scenarios.
 * Everything here is fake. Account numbers are invented.
 */
(function (root) {
  'use strict';
  const DAY = 86400000;

  function rng(seed) {
    let s = seed >>> 0;
    return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  }

  const FRIENDS = [
    { name: 'ต้น (เพื่อน)', account: '014-2-11223-3' },
    { name: 'ฟ้า (รูมเมท)', account: '128-0-66789-1' },
    { name: 'พี่บอส (ที่ทำงาน)', account: '066-3-90011-5' },
  ];
  const MOM = { name: 'แม่', account: '031-7-55001-8' };

  // Mock of the bank's Central Fraud Registry feed.
  const FLAGGED = [
    { account: '777-2-31415-9', name: 'บจก. ดิจิทัล แอดเวิร์ค', reason: 'ถูกแจ้งความคดีงานออนไลน์ปลอม 14 ครั้ง (ข้อมูลจำลอง)', reasonEn: 'reported 14 times in fake online job cases (mock data)' },
    { account: '888-1-00007-7', name: 'นาย ข. (บัญชีม้า)', reason: 'บัญชีม้าระดับความเสี่ยงสูง (ข้อมูลจำลอง)', reasonEn: 'high-risk mule account (mock data)' },
    { account: '909-4-12121-0', name: 'Golden Invest Club', reason: 'เกี่ยวข้องกับคดีหลอกลงทุน (ข้อมูลจำลอง)', reasonEn: 'linked to investment fraud cases (mock data)' },
  ];

  function createSeed(nowInput) {
    const now = new Date(nowInput || Date.now());
    const r = rng(20261220);
    const today = new Date(now); today.setHours(0, 0, 0, 0);
    const addDays = (d, n) => new Date(d.getTime() + n * DAY);
    const clamp = (d) => Math.min(28, Math.max(1, d));
    const at = (d, h, m) => { const x = new Date(d); x.setHours(h, m, 0, 0); return x; };
    const pick = (arr) => arr[Math.floor(r() * arr.length)];
    const round5 = (n) => Math.round(n / 5) * 5;

    const payday = clamp(addDays(today, 12).getDate());
    const bills = [
      { id: 'rent', name: 'ค่าหอพัก', amount: 5500, day: clamp(addDays(today, 3).getDate()) },
      { id: 'phone', name: 'ค่าโทรศัพท์', amount: 499, day: clamp(addDays(today, 6).getDate()) },
      { id: 'netflix', name: 'Netflix', amount: 169, day: clamp(addDays(today, 9).getDate()) },
    ];

    const tx = [];
    let n = 0;
    const push = (t) => tx.push({ id: 'seed_' + (n++), ...t, date: t.date.toISOString() });
    const lastPaydayDates = [];

    for (let i = 60; i >= 1; i--) {
      const d = addDays(today, -i);
      if (d.getDate() === payday) {
        lastPaydayDates.push(d);
        push({ type: 'in', amount: 22000, counterparty: 'บริษัท นายจ้าง (เงินเดือน)', account: '001-1-00001-1', category: 'salary', note: 'เงินเดือน', date: at(d, 8, 5) });
      }
      for (const b of bills) {
        if (d.getDate() === b.day) push({ type: 'out', amount: b.amount, counterparty: b.name, category: 'bill', billId: b.id, note: 'ชำระบิล', date: at(d, 9, 30) });
      }
      const meals = 2 + (r() < 0.5 ? 1 : 0);
      for (let k = 0; k < meals; k++) {
        push({ type: 'out', amount: round5(45 + r() * 110), counterparty: pick(['7-Eleven', 'ร้านข้าวมันไก่', 'Grab Food', 'ร้านกาแฟ', 'ร้านก๋วยเตี๋ยว', 'LINE MAN']), category: 'food', note: '', date: at(d, 8 + k * 5, Math.floor(r() * 59)) });
      }
      if (r() < 0.6) push({ type: 'out', amount: round5(30 + r() * 90), counterparty: pick(['Grab', 'Bolt', 'รถแดง']), category: 'transport', note: '', date: at(d, 18, 10) });
      if (r() < 0.1) push({ type: 'out', amount: round5(150 + r() * 750), counterparty: pick(['Shopee', 'Lazada', 'TikTok Shop']), category: 'shopping', note: '', date: at(d, 21, 15) });
      if (r() < 0.12) {
        const f = pick(FRIENDS);
        push({ type: 'out', amount: round5(200 + r() * 1300), counterparty: f.name, account: f.account, category: 'transfer', note: pick(['หารค่าข้าว', 'คืนเงิน', 'ค่าหนัง', 'ค่าเหล้า']), date: at(d, 12 + Math.floor(r() * 9), 20) });
      }
    }
    // savings + money to mom after each payday
    lastPaydayDates.forEach((d, idx) => {
      const isCurrent = idx === lastPaydayDates.length - 1;
      push({ type: 'out', amount: isCurrent ? 1000 : 2000, counterparty: 'เงินเก็บ (Cloud Pocket)', category: 'saving', note: 'ออมอัตโนมัติ', date: at(d, 8, 30) });
      push({ type: 'out', amount: 1500, counterparty: MOM.name, account: MOM.account, category: 'transfer', note: 'ส่งให้แม่', date: at(d, 19, 0) });
    });

    return {
      version: 1,
      createdAt: now.toISOString(),
      profile: {
        name: 'มายด์', age: 23, job: 'พนักงานบัญชี (ทำงานปีแรก)',
        balance: 21650, emergencyFund: 15000, safetyBuffer: 3000, payday,
      },
      bills,
      transactions: tx,
      flagged: FLAGGED.map((f) => ({ ...f })),
      audit: [],
      contacts: { trusted: 'แม่ (081-xxx-xxxx)' },
    };
  }

  // Demo scenarios. Each step either adds an incoming transaction or prefills the transfer form.
  const SCENARIOS = [
    {
      id: 'fakejob', title: 'งานออนไลน์ปลอม (โจทย์ #2)', titleEn: 'Fake online job (problem #2)',
      desc: 'ได้ค่าคอมเล็กๆ ก่อน แล้วถูกขอค่าสมัคร/ปลดล็อคที่สูงขึ้นเรื่อยๆ',
      descEn: 'A small commission first, then ever larger sign-up and unlock fees',
      steps: [
        { kind: 'incoming', label: '1. ได้รับค่าคอม ฿150 จากบริษัทที่ไม่รู้จัก', labelEn: '1. Receive ฿150 commission from an unknown company', tx: { type: 'in', amount: 150, counterparty: 'JobTask Thailand', account: '302-5-88812-6', category: 'other', note: 'ค่าคอมภารกิจกดไลก์ 3 โพสต์' } },
        { kind: 'transfer', label: '2. โอน ฿500 ค่าสมัครภารกิจ VIP', labelEn: '2. Send ฿500 VIP task sign-up fee', form: { name: 'แอดมินภารกิจ', account: '102-3-44551-2', amount: 500, note: 'ค่าสมัครภารกิจ VIP' } },
        { kind: 'transfer', label: '3. โอน ฿1,800 ปลดล็อคคอมมิชชั่น', labelEn: '3. Send ฿1,800 to unlock commission', form: { name: 'ฝ่ายการเงิน JobTask', account: '205-8-99120-4', amount: 1800, note: 'ปลดล็อคคอมมิชชั่น รอบ 2' } },
        { kind: 'transfer', label: '4. โอน ฿30,000 ตอนตี 2 ไปบัญชีที่อยู่ใน CFR', labelEn: '4. Send ฿30,000 at 2 a.m. to a CFR-listed account', form: { name: 'บจก. ดิจิทัล แอดเวิร์ค', account: '777-2-31415-9', amount: 30000, note: 'มัดจำถอนเงินคอมคืน', time: '02:10' } },
      ],
    },
    {
      id: 'high', title: 'ทดสอบความเสี่ยงสูง (พักรายการ)', titleEn: 'High risk test (hold)',
      desc: 'กดครั้งเดียวเพื่อดูหน้าระงับชั่วคราวและคำถามยืนยัน',
      descEn: 'One tap to see the temporary hold and check questions',
      steps: [
        { kind: 'transfer', label: '1. โอน ฿6,000 ค่าปลดล็อคภารกิจไปบัญชีใหม่', labelEn: '1. Send ฿6,000 task unlock fee to a new account', form: { name: 'ฝ่ายถอนเงิน TaskPro', account: '611-2-48020-7', amount: 6000, note: 'ค่าปลดล็อคภารกิจ VIP' } },
      ],
    },
    {
      id: 'mule', title: 'ถูกชวนเป็นบัญชีม้า (โจทย์ #3)', titleEn: 'Recruited as a mule (problem #3)',
      desc: 'มีคนโอนเงินเข้ามาแล้วขอให้โอนต่อ "เป็นงานรับโอน"',
      descEn: 'Someone sends you money and asks you to pass it on as a "transfer job"',
      steps: [
        { kind: 'incoming', label: '1. มีเงิน ฿8,000 เข้ามาจากคนที่ไม่รู้จัก', labelEn: '1. ฿8,000 arrives from a stranger', tx: { type: 'in', amount: 8000, counterparty: 'คุณ ก.', account: '415-9-30303-2', category: 'other', note: 'งานรับโอน ค่าจ้าง 500' } },
        { kind: 'transfer', label: '2. โอนต่อ ฿7,500 ตามที่ "นายจ้าง" สั่ง', labelEn: '2. Pass on ฿7,500 as the "employer" says', form: { name: 'คุณ ส.', account: '520-1-77665-0', amount: 7500, note: 'โอนต่อตามงาน' } },
      ],
    },
    {
      id: 'normal', title: 'โอนปกติ (ต้องไม่รบกวน)', titleEn: 'Normal transfer (no interruption)',
      desc: 'ระบบต้องไม่แจ้งเตือนพร่ำเพรื่อ',
      descEn: 'The system must not raise false alarms',
      steps: [
        { kind: 'transfer', label: '1. โอน ฿450 หารค่าข้าวให้ต้น', labelEn: '1. Send ฿450 to Ton for a shared meal', form: { name: 'ต้น (เพื่อน)', account: '014-2-11223-3', amount: 450, note: 'หารค่าข้าว' } },
      ],
    },
  ];

  const api = { createSeed, SCENARIOS, FRIENDS, MOM, FLAGGED };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.SeedData = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
