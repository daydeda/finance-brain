// Run: npm test   (node --test)
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const E = require('../app/engine.js');
const D = require('../app/data.js');

const NOW = new Date('2026-12-20T10:00:00');
const fresh = () => D.createSeed(NOW);
const transfer = (s, form, when) => {
  const a = E.assessTransfer(s, { ...form, when }, when);
  E.applyTransaction(s, { type: 'out', category: 'transfer', amount: form.amount, counterparty: form.name, account: form.account, note: form.note, date: when });
  return a;
};

test('normal transfer to a known friend is low risk', () => {
  const s = fresh();
  const a = E.assessTransfer(s, { name: 'ต้น (เพื่อน)', account: '014-2-11223-3', amount: 450, note: 'หารค่าข้าว', when: NOW }, NOW);
  assert.strictEqual(a.level, 'low');
  assert.strictEqual(a.signals.length, 0);
});

test('fake-shop scenario escalates medium → high → critical', () => {
  const s = fresh();
  const steps = D.SCENARIOS.find((x) => x.id === 'fakeshop').steps;
  const a1 = transfer(s, steps[0].form, new Date(NOW.getTime() + 5 * 60000));
  const a2 = transfer(s, steps[1].form, new Date(NOW.getTime() + 15 * 60000));
  const night = new Date(NOW); night.setDate(night.getDate() + 1); night.setHours(2, 10, 0, 0);
  const a3 = E.assessTransfer(s, { ...steps[2].form, when: night }, night);
  assert.strictEqual(a1.level, 'medium');
  assert.strictEqual(a2.level, 'high');
  assert.ok(a2.signals.some((x) => x.code === 'escalation'));
  assert.strictEqual(a3.level, 'critical');
  assert.ok(a3.flagged);
});

test('one-click high scenario holds at any hour', () => {
  const form = D.SCENARIOS.find((x) => x.id === 'high').steps[0].form;
  for (let h = 0; h < 24; h++) {
    const when = new Date(NOW); when.setHours(h, 0, 0, 0);
    assert.strictEqual(E.assessTransfer(D.createSeed(when), { ...form, when }, when).level, 'high', `hour ${h}`);
  }
});

test('mule pattern is detected', () => {
  const s = fresh();
  const steps = D.SCENARIOS.find((x) => x.id === 'mule').steps;
  E.applyTransaction(s, { ...steps[0].tx, date: NOW });
  const a = transfer(s, steps[1].form, new Date(NOW.getTime() + 60000));
  assert.ok(a.signals.some((x) => x.code === 'mule'));
  assert.ok(['high', 'critical'].includes(a.level));
  assert.ok(E.muleAlert(s, new Date(NOW.getTime() + 120000)));
});

test('large transfer that would break bills + buffer raises below_buffer', () => {
  const s = fresh();
  const a = E.assessTransfer(s, { name: 'คนใหม่', account: '999-9-99999-9', amount: 15000, when: NOW }, NOW);
  assert.ok(a.signals.some((x) => x.code === 'below_buffer'));
  assert.ok(a.impact.belowObligations);
  assert.strictEqual(a.impact.balanceAfter, s.profile.balance - 15000);
});

test('impact reports the balance left after the transfer', () => {
  const s = fresh();
  const a = E.assessTransfer(s, { name: 'ต้น (เพื่อน)', account: '014-2-11223-3', amount: 450, when: NOW }, NOW);
  assert.strictEqual(a.impact.balanceAfter, s.profile.balance - 450);
  assert.strictEqual(a.impact.belowObligations, false);
});

test('Ask tab answers scam and mule questions from rules', () => {
  assert.strictEqual(E.answer('ร้านปลอมสังเกตยังไง').facts.intent, 'scam_tips');
  assert.strictEqual(E.answer('ถูกขอให้รับเงินแล้วโอนต่อ').facts.intent, 'mule_tips');
  assert.strictEqual(E.answer('ทำอะไรได้บ้าง').facts.intent, 'help');
  assert.strictEqual(E.answer('ถูกหลอกโอนไปแล้วทำยังไง').facts.intent, 'after_scam');
});

test('PII is masked before leaving the device', () => {
  const m = E.maskPII('โทร 081-234-5678 บัตร 1234567890123 บัญชี 777-2-31415-9 a@b.com');
  assert.ok(!/\d{3}-\d{3}-\d{4}/.test(m));
  assert.ok(m.includes('[THAI-ID]') && m.includes('[ACCOUNT]') && m.includes('[EMAIL]') && m.includes('[PHONE]'));
});

test('message checker flags fake-shop text', () => {
  const r = E.checkMessage('iPhone 13 ราคาถูกกว่าตลาด โอนมัดจำก่อน ของหลุดจอง line.me/abc');
  assert.ok(r.likelyScam);
});

test('LLM signals with no keywords still flag a paraphrased fake shop', () => {
  const text = 'เครื่องนี้ 7,900 เองค่ะ จ่ายมาเลยนะคะ เดี๋ยวค่อยส่งให้';
  assert.ok(!E.checkMessage(text).likelyScam);
  const r = E.checkMessage(text, { pay_before_goods: true, price_too_low: true });
  assert.ok(r.likelyScam);
  assert.ok(r.usedSignals && r.reasons.some((x) => x.key === 'pay_before_goods'));
});

test('one signal alone does not flag, and the score comes only from known true signals', () => {
  assert.ok(!E.checkMessage('hello', { pay_before_goods: true }).likelyScam);
  // Junk from the LLM (fake score, unknown keys, non-true values) must not change the score.
  const r = E.checkMessage('hello', { score: 100, made_up: true, pay_before_goods: 'yes' });
  assert.equal(r.score, 0);
  assert.equal(r.usedSignals, false);
});

test('every risk reason and Ask answer has an English version', () => {
  const codes = new Set();
  for (const sc of D.SCENARIOS) {
    const s = fresh();
    sc.steps.forEach((st, i) => {
      const when = new Date(NOW.getTime() + i * 60000);
      if (st.kind === 'incoming') return E.applyTransaction(s, { ...st.tx, date: when });
      for (const x of transfer(s, st.form, when).signals) {
        codes.add(x.code);
        assert.ok(x.textEn, x.code);
      }
    });
    assert.ok(sc.titleEn && sc.descEn && sc.steps.every((x) => x.labelEn));
  }
  assert.ok(codes.size >= 6);
  assert.strictEqual(E.answer('How do I spot a fake online job?').facts.intent, 'scam_tips');
  assert.strictEqual(E.answer('I was asked to receive and forward money').facts.intent, 'mule_tips');
  assert.strictEqual(E.answer('I already sent money to a scammer').facts.intent, 'after_scam');
  assert.ok(E.answer('hello').textEn);
});

test('pasted message signals raise a transfer to medium or higher', () => {
  const s = fresh();
  const base = { name: 'ร้านใหม่', account: '999-9-99999-9', amount: 2500, when: NOW };
  const plain = E.assessTransfer(s, base, NOW);
  const warned = E.assessTransfer(s, { ...base, messageSignals: { pay_before_goods: true, pressure_urgency: true } }, NOW);
  assert.ok(warned.score > plain.score);
  assert.ok(warned.signals.some((x) => x.code === 'message'));
  assert.ok(['medium', 'high', 'critical'].includes(warned.level));
});

test('pasted text with fake-shop keywords still counts when SI is off', () => {
  const s = fresh();
  const a = E.assessTransfer(s, { name: 'ต้น (เพื่อน)', account: '014-2-11223-3', amount: 450, pastedMessage: 'ของหลุดจอง โอนมัดจำก่อนนะ', when: NOW }, NOW);
  assert.ok(a.signals.some((x) => x.code === 'keywords'));
});

test('clean transfer with no pasted message is unchanged', () => {
  const s = fresh();
  const a = E.assessTransfer(s, { name: 'ต้น (เพื่อน)', account: '014-2-11223-3', amount: 450, note: 'หารค่าข้าว', when: NOW }, NOW);
  assert.strictEqual(a.level, 'low');
});
