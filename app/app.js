/* UI for the Finance Brain prototype. Depends on window.Engine and window.SeedData. */
(function () {
  'use strict';
  const E = window.Engine;
  const D = window.SeedData;
  const KEY = 'financeBrain.state.v1';
  const DEMO_COOLDOWN_SEC = 15; // production: 30 minutes
  // Language is kept apart from the demo state so a reset does not change it.
  const LANG_KEY = 'financeBrain.lang';
  let lang = new URLSearchParams(location.search).get('lang');
  try { lang = lang || localStorage.getItem(LANG_KEY); } catch (e) { /* storage unavailable */ }
  lang = lang === 'en' ? 'en' : 'th';
  const L = (th, en) => (lang === 'en' ? en : th);
  const locale = () => L('th-TH', 'en-US');
  // English display for the seed and scenario data. Stored values stay Thai, because the engine reads them.
  const DATA_EN = {
    'มายด์': 'Mind', 'พนักงานบัญชี (ทำงานปีแรก)': 'Accountant (first year)', 'แม่': 'Mom', 'แม่ (081-xxx-xxxx)': 'Mom (081-xxx-xxxx)', 'คอลเซ็นเตอร์ธนาคาร (02-888-8888)': 'Bank call center (02-888-8888)',
    'ต้น (เพื่อน)': 'Ton (friend)', 'ฟ้า (รูมเมท)': 'Fah (roommate)', 'พี่บอส (ที่ทำงาน)': 'Boss (coworker)',
    'บริษัท นายจ้าง (เงินเดือน)': 'Employer Co. (salary)', 'เงินเก็บ (Cloud Pocket)': 'Savings (Cloud Pocket)',
    'ค่าหอพัก': 'Dorm rent', 'ค่าโทรศัพท์': 'Phone bill', 'ร้านข้าวมันไก่': 'Chicken rice shop', 'ร้านกาแฟ': 'Coffee shop',
    'ร้านก๋วยเตี๋ยว': 'Noodle shop', 'รถแดง': 'Red truck taxi',
    'เงินเดือน': 'Salary', 'ชำระบิล': 'Bill payment', 'หารค่าข้าว': 'Shared meal', 'คืนเงิน': 'Paying back',
    'ค่าหนัง': 'Movie', 'ค่าเหล้า': 'Drinks', 'ออมอัตโนมัติ': 'Auto save', 'ส่งให้แม่': 'For Mom',
    'ร้าน iPhone มือสอง': 'Used iPhone shop', 'มัดจำ iPhone 13': 'iPhone 13 deposit', 'แอดมินร้าน (ขนส่ง)': 'Shop admin (shipping)',
    'ค่าส่งและค่าประกันสินค้า': 'Shipping and item insurance fee', 'บจก. ดิจิทัล แอดเวิร์ค': 'Digital Adwork Co., Ltd.',
    'ค่าเครื่องส่วนที่เหลือ โอนด่วน': 'Remaining price, transfer urgently', 'ร้านมือถือหลุดจอง': 'Dropped pre-order phone shop',
    'มัดจำของหลุดจอง โอนด่วน': 'Deposit for a dropped pre-order, urgent',
    'คุณ ก.': 'Mr. A', 'คุณ ส.': 'Mr. S', 'งานรับโอน ค่าจ้าง 500': 'Transfer job, pay 500', 'โอนต่อตามงาน': 'Forwarding for the job',
    'นาย ข. (บัญชีม้า)': 'Mr. B (mule account)',
  };
  const tr = (s) => (lang === 'en' && Object.hasOwn(DATA_EN, s) ? DATA_EN[s] : s);
  const sigText = (s) => L(s.text, s.textEn || s.text);
  const reasonsOf = (a) => (lang === 'en' && a.reasonsEn ? a.reasonsEn : a.reasons) || [];
  const flagReason = (f) => L(f.reason, f.reasonEn || (D.FLAGGED.find((x) => x.account === f.account && x.reason === f.reason) || {}).reasonEn || f.reason);
  const $ = (sel, el = document) => el.querySelector(sel);
  const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];
  const money = E.money;
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const now = () => new Date();
  const dTH = (d) => new Date(d).toLocaleDateString(locale(), { day: 'numeric', month: 'short' });
  const tTH = (d) => new Date(d).toLocaleTimeString(locale(), { hour: '2-digit', minute: '2-digit' });

  // ---------- look & feel (mobile-banking style) ----------
  const ICONS = {
    home: '<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-5h4v5"/>',
    list: '<path d="M9 6h12M9 12h12M9 18h12"/><path d="M4 6h.01M4 12h.01M4 18h.01"/>',
    transfer: '<path d="M4 8h15l-4-4"/><path d="M20 16H5l4 4"/>',
    chat: '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1.1-4.4A8 8 0 1 1 21 12z"/><path d="M8.5 12h.01M12 12h.01M15.5 12h.01"/>',
    shield: '<path d="M12 3l8 3v6c0 5-3.4 8.2-8 9-4.6-.8-8-4-8-9V6z"/>',
    shieldCheck: '<path d="M12 3l8 3v6c0 5-3.4 8.2-8 9-4.6-.8-8-4-8-9V6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/>',
    eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    eyeOff: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/><path d="M3 3l18 18"/>',
    bell: '<path d="M6 9a6 6 0 1 1 12 0c0 6 2.5 7.5 2.5 7.5h-17S6 15 6 9"/><path d="M10 20a2 2 0 0 0 4 0"/>',
    back: '<path d="M15 18l-6-6 6-6"/>',
    alert: '<path d="M12 3.5l9.5 16.5h-19z"/><path d="M12 10v4.5M12 17.5h.01"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
    block: '<circle cx="12" cy="12" r="9"/><path d="M5.7 5.7l12.6 12.6"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    bill: '<path d="M6 2.5h12v19l-3-2-3 2-3-2-3 2z"/><path d="M9 7.5h6M9 11.5h6"/>',
    food: '<path d="M7 3v8M4.5 3v4.5a2.5 2.5 0 0 0 5 0V3M7 11v10"/><path d="M17.5 21V3c-2 0-3.5 2.5-3.5 6s1.5 4 3.5 4"/>',
    car: '<path d="M5 16v-4l2-5h10l2 5v4"/><path d="M3.5 16h17v3h-17z"/><path d="M7.5 19v1.5M16.5 19v1.5"/>',
    bag: '<path d="M5 8h14l-1 13H6z"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8"/>',
    coin: '<circle cx="12" cy="12" r="9"/><path d="M14.5 9h-3.2a1.6 1.6 0 0 0 0 3.2h1.4a1.6 1.6 0 0 1 0 3.3H9.5M12 7.5v1.5M12 15.5V17"/>',
    down: '<path d="M12 5v14M6 13l6 6 6-6"/>',
    sparkle: '<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z"/><path d="M19 16l.7 1.8 1.8.7-1.8.7L19 21l-.7-1.8-1.8-.7 1.8-.7z"/>',
    wallet: '<path d="M4 7h15a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a2 2 0 0 1 2-2h11"/><path d="M16 13.5h.01"/>',
    phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A15 15 0 0 1 3 6a2 2 0 0 1 2-2z"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  };
  const ic = (name, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ''}</svg>`;
  const MY_ACCOUNT = 'xxx-x-x4821-x'; // masked, fictional
  const initial = (name) => (String(tr(name)).replace(/^[เแโใไ]/, '').trim()[0] || '?');
  const AV_COLORS = ['#00873f', '#1d6fd6', '#8a3fd1', '#b35200', '#c93535', '#007a7a'];
  const avColor = (name) => AV_COLORS[[...String(name)].reduce((s, c) => s + c.charCodeAt(0), 0) % AV_COLORS.length];
  const CAT_ICON = { food: 'food', transport: 'car', shopping: 'bag', bill: 'bill', saving: 'coin', transfer: 'transfer', salary: 'down', other: 'wallet' };
  const header = (view) => ({
    transfer: [L('โอนเงิน', 'Transfer'), L('ตรวจความเสี่ยงก่อนโอนทุกครั้ง', 'Every transfer is risk-checked first')],
    history: [L('รายการเคลื่อนไหว', 'Transactions'), L('บัญชีออมทรัพย์ ', 'Savings account ') + MY_ACCOUNT],
    ask: [L('ถาม Finance Brain', 'Ask Finance Brain'), L('ความรู้เรื่องร้านค้าออนไลน์ปลอมและบัญชีม้า', 'Fake online shops and mule accounts')],
    settings: [L('ความปลอดภัย', 'Security'), L('สถานะการป้องกัน · ประวัติการตรวจ · บัญชีเสี่ยง', 'Protection · Check history · Risk accounts')],
    profile: [L('โปรไฟล์', 'Profile'), L('ข้อมูลของคุณและความเป็นส่วนตัว', 'Your details and privacy')],
  })[view];
  let hideBal = false;
  const levelShort = (k) => ({ low: L('ต่ำ', 'Low'), medium: L('ควรระวัง', 'Caution'), high: L('สูง', 'High'), critical: L('อันตราย', 'Critical') })[k];
  const decisionShort = (k) => ({
    allowed: L('ผ่านอัตโนมัติ', 'Auto-approved'), confirmed: L('ผู้ใช้ยืนยันโอน', 'Confirmed by user'), cancelled: L('ยกเลิก', 'Cancelled'), blocked: L('ระงับ', 'Blocked'),
    'released-after-hold': L('ปล่อยหลังพักรายการ', 'Released after hold'), 'released-by-bank': L('ธนาคารยืนยัน', 'Bank verified'),
  })[k];

  // ---------- state ----------
  let state = load();
  let llmAvailable = false;
  let currentView = 'home';
  let prefill = null;
  const chat = [];
  const doneSteps = new Set();

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const saved = { notifSeen: [], ...JSON.parse(raw) };
        // Data saved before the bank became the default contact still holds the old value.
        if (saved.contacts && saved.contacts.trusted === 'แม่ (081-xxx-xxxx)') saved.contacts.trusted = D.createSeed(new Date()).contacts.trusted;
        return saved;
      }
    } catch (e) { /* storage unavailable */ }
    return { notifSeen: [], ...D.createSeed(new Date()) };
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* ignore */ }
  }
  function reset() {
    state = { notifSeen: [], ...D.createSeed(new Date()) };
    doneSteps.clear();
    chat.length = 0;
    save();
    renderAll();
    toast(L('รีเซ็ตข้อมูลจำลองแล้ว', 'Mock data has been reset'));
  }

  // ---------- shell ----------
  function show(view) {
    currentView = view;
    $('#phone').dataset.view = view;
    setHeader();
    $$('.view').forEach((v) => (v.hidden = v.id !== 'view-' + view));
    $$('#tabbar button').forEach((b) => {
      const on = b.dataset.view === view;
      b.classList.toggle('active', on);
      if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    });
    render(view);
    $('#view-' + view).scrollTop = 0;
  }
  function render(view) {
    ({ home: renderHome, transfer: renderTransfer, history: renderHistory, ask: renderAsk, settings: renderSettings, profile: renderProfile })[view]();
  }
  function setHeader() {
    const h = header(currentView);
    $('#hello').textContent = h ? h[0] : L('สวัสดี คุณ', 'Hello, ') + tr(state.profile.name);
    $('#subline').textContent = h ? h[1] : `${tr(state.profile.job)} · ${L('อายุ', 'Age')} ${state.profile.age}`;
    $('#avatar').textContent = initial(state.profile.name);
    const unread = notifications().filter((n) => !state.notifSeen.includes(n.id)).length;
    $('#bellDot').hidden = !unread;
    $('#bellBtn').setAttribute('aria-label', unread ? L(`การแจ้งเตือน ยังไม่ได้อ่าน ${unread} รายการ`, `Notifications, ${unread} unread`) : L('การแจ้งเตือน', 'Notifications'));
  }
  function renderAll() {
    setHeader();
    renderScenarios();
    $('#dBal').value = state.profile.balance;
    $('#dEm').value = state.profile.emergencyFund;
    render(currentView);
  }

  let toastTimer;
  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg; t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => (t.hidden = true), 3200);
  }
  let modalOpener = null;
  const behindModal = () => $$('.topbar, .view, .tabbar');
  function openModal(html) {
    const body = $('#modalBody');
    if ($('#modal').hidden) modalOpener = document.activeElement;
    body.innerHTML = html;
    const title = $('.sheet-title, .slip-title', body);
    if (title) { title.id = 'sheetTitle'; body.setAttribute('aria-labelledby', 'sheetTitle'); }
    $('#modal').hidden = false;
    behindModal().forEach((el) => (el.inert = true));
    body.scrollTop = 0;
    body.focus({ preventScroll: true }); // focus the sheet, not a button, so Enter cannot confirm by accident
  }
  function closeModal() {
    $('#modal').hidden = true; $('#modalBody').innerHTML = ''; clearInterval(cooldownTimer);
    behindModal().forEach((el) => (el.inert = false));
    if (modalOpener && modalOpener.isConnected) modalOpener.focus({ preventScroll: true });
    if ($('#modal').contains(document.activeElement)) document.activeElement.blur();
  }

  // ---------- home ----------
  function renderHome() {
    const mule = E.muleAlert(state, now());
    const recentRisk = state.audit.filter((a) => ['blocked', 'cancelled'].includes(a.decision) && now() - new Date(a.at) < E.DAY).slice(-1)[0];

    const checked = state.audit.length;
    const stopped = state.audit.filter((a) => ['blocked', 'cancelled'].includes(a.decision)).length;
    const warned = state.audit.filter((a) => a.level !== 'low').length;
    const q = (icon, label, id) => `<button type="button" class="qbtn" id="${id}"><span class="q-ic">${ic(icon)}</span>${label}</button>`;

    $('#view-home').innerHTML = `
      <div class="band">
        <div class="acct">
          <div class="acct-top">
            <div><div class="acct-type">${L('บัญชีออมทรัพย์', 'Savings account')} <span class="mock">${L('จำลอง', 'Mock')}</span></div><div class="acct-no mono">${MY_ACCOUNT}</div></div>
            <button class="eye" id="eyeBtn" aria-label="${hideBal ? L('แสดงยอดเงิน', 'Show balance') : L('ซ่อนยอดเงิน', 'Hide balance')}">${ic(hideBal ? 'eyeOff' : 'eye')}</button>
          </div>
          <div class="acct-label">${L('ยอดเงินคงเหลือ', 'Available balance')}</div>
          <div class="acct-bal mono">${hideBal ? '••••••' : money(state.profile.balance) + '<small>.00</small>'}</div>
        </div>
      </div>
      <div class="quick-grid">
        ${q('shieldCheck', L('ตรวจบัญชีปลายทาง', 'Check an account'), 'qAcc')}
        ${q('down', L('รับเงิน (จำลอง)', 'Receive (mock)'), 'qIn')}
        <a class="qbtn" href="tel:1441"><span class="q-ic alert-ic">${ic('phone')}</span>${L('โทร 1441', 'Call 1441')}</a>
      </div>
      ${mule ? `<div class="alert red"><strong>${L('บัญชีของคุณอาจถูกใช้เป็นบัญชีม้า', 'Your account may be used as a mule account')}</strong>
        ${L(`ได้รับ ${money(mule.inbound.amount)} จาก “${esc(mule.inbound.counterparty)}” แล้วโอนต่อ ${money(mule.outbound.amount)} ภายใน 24 ชม. การรับโอนแล้วโอนต่อให้คนอื่นมีความผิดทางกฎหมาย ถ้ามีคนจ้างให้ทำ ให้หยุดและโทร 1441`, `You received ${money(mule.inbound.amount)} from “${esc(tr(mule.inbound.counterparty))}” and passed on ${money(mule.outbound.amount)} within 24 hours. Receiving and forwarding money for others is a crime. If someone is paying you to do it, stop and call 1441`)}</div>` : ''}
      ${recentRisk ? `<div class="alert amber"><strong>${L('ระบบหยุดการโอนที่เสี่ยงไว้ 1 รายการ', 'A risky transfer was stopped')}</strong>
        ${money(recentRisk.amount)} ${L('ไปยัง', 'to')} ${esc(tr(recentRisk.name))} (${levelShort(recentRisk.level)}) ${L('เวลา', 'at')} ${tTH(recentRisk.at)}</div>` : ''}
      <div class="card protect">
        <div class="p-ic">${ic('shieldCheck')}</div>
        <div class="p-body"><b>${L('ระบบป้องกันมิจฉาชีพ เปิดอยู่', 'Scam protection is on')}</b>
          <div class="who">${L(`ตรวจการโอนแล้ว ${checked} รายการ · เตือน ${warned} · หยุดไว้ ${stopped}`, `${checked} transfers checked · ${warned} warned · ${stopped} stopped`)}</div></div>
        <span class="pill on">ON</span>
      </div>
      <div class="banner">
        <span class="b-ic">${ic('alert')}</span>
        <div><b>${L('ของถูกผิดปกติและเร่งให้โอนก่อน = เสี่ยงถูกหลอก', 'Too cheap and pay-first pressure = likely a scam')}</b><span>${L('สงสัยว่าถูกหลอก โทรสายด่วน AOC 1441 ได้ 24 ชม.', 'Think you are being scammed? Call the AOC hotline 1441, open 24 hours')}</span></div>
      </div>`;
    $('#qAcc').addEventListener('click', openAccountCheck);
    $('#qIn').addEventListener('click', openReceive);
    $('#eyeBtn').addEventListener('click', () => { hideBal = !hideBal; renderHome(); });
  }

  // ---------- transfer ----------
  function renderTransfer() {
    const f = prefill || {};
    const recents = [...D.FRIENDS, D.MOM];
    $('#view-transfer').innerHTML = `
      <div class="card from">
        <div class="f-ic">${ic('wallet')}</div>
        <div class="f-body"><div class="who">${L('โอนจาก', 'From')}</div><b>${L('บัญชีออมทรัพย์', 'Savings account')}</b> <span class="mono who">${MY_ACCOUNT}</span>
          <div class="who">${L('ยอดในบัญชี', 'Balance')} <b class="mono" style="color:var(--ink)">${money(state.profile.balance)}</b></div></div>
      </div>
      <div class="section-title">${L('รายการโปรด', 'Favourites')} <span class="who">${L('แตะเพื่อเลือกผู้รับ', 'Tap to choose')}</span></div>
      <div class="fav-row">${recents.map((r, i) => `<button type="button" class="fav" data-r="${i}"><span class="fav-av" style="background:${avColor(r.name)}">${esc(initial(r.name))}</span><span class="fav-name">${esc(tr(r.name))}</span></button>`).join('')}</div>
      <div class="card">
        <form id="tform" autocomplete="off">
          <label class="f" for="tAcc">${L('เลขบัญชีปลายทาง', 'Destination account number')}</label>
          <input class="input mono" id="tAcc" data-fmt="account" inputmode="numeric" required placeholder="xxx-x-xxxxx-x" value="${esc(f.account || '')}">
          <label class="f" for="tName">${L('ชื่อผู้รับ', 'Recipient name')}</label>
          <input class="input" id="tName" required value="${esc(f.name || '')}">
          <div class="who" data-gloss="tName"></div>
          <label class="f" for="tAmt">${L('จำนวนเงิน (บาท)', 'Amount (THB)')}</label>
          <input class="input amount-input mono" id="tAmt" data-fmt="amount" inputmode="decimal" required value="${formatAmount(String(f.amount || ''))}">
          <label class="f" for="tNote">${L('บันทึกช่วยจำ', 'Note')}</label>
          <input class="input" id="tNote" value="${esc(f.note || '')}">
          <div class="who" data-gloss="tNote"></div>
          <label class="f" for="tMsg">${L('ข้อความที่คนนี้ส่งมา (ไม่บังคับ วางได้ถ้ามี)', 'Message this person sent you (optional, paste if any)')}</label>
          <textarea class="input" id="tMsg" rows="2" placeholder="${L('เช่น ข้อความจากร้านหรือจากคนที่บอกให้โอน', 'e.g. the seller or the person who asked you to pay')}"></textarea>
          <label class="toggle"><input type="checkbox" id="tTimeOn" ${f.time ? 'checked' : ''}> ${L('จำลองเวลาโอน (สำหรับเดโม)', 'Simulate transfer time (demo)')}</label>
          <input class="input mono" id="tTime" type="time" value="${f.time || '02:10'}" ${f.time ? '' : 'hidden'}>
          <div class="btn-stack"><button class="btn" type="submit">${L('ถัดไป', 'Next')}</button></div>
        </form>
      </div>
      <div class="safe-note">${ic('shieldCheck')}<div><b>${L('Finance Brain ตรวจให้ก่อนโอนทุกครั้ง', 'Finance Brain checks every transfer first')}</b><br>${L('เทียบกับพฤติกรรมปกติของคุณและรายชื่อบัญชีเสี่ยง (CFR) การโอนปกติผ่านทันทีโดยไม่รบกวน', 'It compares with your normal behaviour and the risk account list (CFR). Normal transfers go straight through')}</div></div>`;
    $$('[data-r]').forEach((b) => b.addEventListener('click', () => {
      const r = recents[+b.dataset.r];
      $('#tAcc').value = r.account; $('#tName').value = r.name; glossInputs(); $('#tAmt').focus();
    }));
    $('#tTimeOn').addEventListener('change', (e) => ($('#tTime').hidden = !e.target.checked));
    $('#tform').addEventListener('submit', (e) => { e.preventDefault(); submitTransfer(); });
    ['#tName', '#tNote'].forEach((s) => $(s).addEventListener('input', glossInputs));
    glossInputs();
    prefill = null;
  }
  // English meaning under Thai scenario text; the input values themselves stay as typed.
  function glossInputs() {
    $$('[data-gloss]').forEach((el) => {
      const v = $('#' + el.dataset.gloss).value;
      el.textContent = tr(v) === v ? '' : '= ' + tr(v);
    });
  }

  function transferTime() {
    if (!$('#tTimeOn').checked) return now();
    const [h, m] = $('#tTime').value.split(':').map(Number);
    const d = now(); d.setHours(h, m, 0, 0);
    if (d < now()) d.setDate(d.getDate() + 1);
    return d;
  }

  async function submitTransfer() {
    const tx = {
      account: $('#tAcc').value.trim(), name: $('#tName').value.trim(),
      amount: parseAmount($('#tAmt').value), note: $('#tNote').value.trim(), when: transferTime(),
      pastedMessage: $('#tMsg').value.trim(),
    };
    if (!tx.account || !tx.name || !(tx.amount > 0)) return toast(L('กรอกข้อมูลให้ครบ', 'Please fill in all fields'));
    if (!fullAccount(tx.account)) return toast(L('เลขบัญชีต้องมี 10 หลัก', 'Account number must have 10 digits'));
    if (tx.amount > state.profile.balance + state.profile.emergencyFund) return toast(L('ยอดเงินไม่พอ', 'Not enough money'));
    // SI reads the pasted message into yes/no signals; the engine scores them. Not stored in the audit log.
    if (tx.pastedMessage && llmAvailable) tx.messageSignals = await readMessage(tx.pastedMessage);
    const a = E.assessTransfer(state, tx, tx.when);
    if (a.level === 'low') { execute(tx, a, 'allowed'); return; }
    showRisk(tx, a);
  }

  function audit(tx, a, decision, extra) {
    state.audit.push({
      at: new Date().toISOString(), when: new Date(tx.when).toISOString(), name: tx.name, account: tx.account,
      amount: tx.amount, level: a.level, score: a.score, decision, reasons: a.signals.map((s) => s.text), reasonsEn: a.signals.map((s) => s.textEn || s.text), ...extra,
    });
    save();
    setHeader(); // cancelling stays on this screen, so refresh the bell dot here
  }

  function execute(tx, a, decision) {
    const t = E.applyTransaction(state, {
      type: 'out', category: 'transfer', amount: tx.amount, counterparty: tx.name, account: tx.account,
      note: tx.note, date: tx.when, risk: a.level,
    });
    audit(tx, a, decision);
    closeModal();
    show('home');
    showSlip(tx, a, decision, t);
  }

  const decisionLong = (k) => ({
    allowed: L('ผ่านอัตโนมัติ ไม่พบความผิดปกติ', 'Auto-approved, nothing unusual'),
    confirmed: L('ผู้ใช้ยืนยันเองหลังได้รับคำเตือน', 'Confirmed by you after a warning'),
    'released-after-hold': L('ปล่อยหลังพักรายการและตอบคำถามครบ', 'Released after the hold and check questions'),
    'released-by-bank': L('เจ้าหน้าที่ธนาคารยืนยันแล้ว (human-in-the-loop)', 'Verified by bank staff (human-in-the-loop)'),
  })[k];
  function showSlip(tx, a, decision, t) {
    const ref = 'DEMO' + String(Date.now()).slice(-8);
    openModal(`<div class="slip">
      <div class="slip-ok">${ic('check')}</div>
      <div class="slip-title">${L('โอนเงินสำเร็จ', 'Transfer complete')}</div>
      <div class="who">${dTH(tx.when)} ${tTH(tx.when)}${L(' น. · เลขที่รายการ', ' · Ref.')} ${ref}</div>
      <div class="slip-card">
        <div class="slip-party"><span class="cat in">${ic('user')}</span><div><div class="who">${L('จาก', 'From')}</div><b>${L('คุณ', '')}${esc(tr(state.profile.name))}</b><div class="who mono">${MY_ACCOUNT}</div></div></div>
        <div class="slip-party"><span class="cat" style="background:${avColor(tx.name)};color:#fff;font-weight:700">${esc(initial(tx.name))}</span><div><div class="who">${L('ไปยัง', 'To')}</div><b>${esc(tr(tx.name))}</b><div class="who mono">${esc(tx.account)}</div></div></div>
        <div class="slip-amt"><span class="who">${L('จำนวนเงิน', 'Amount')}</span><b class="mono">${money(tx.amount)}.00</b></div>
        <div class="slip-fee"><span>${L('ค่าธรรมเนียม', 'Fee')}</span><span class="mono">0.00 ${L('บาท', 'THB')}</span></div>
        ${tx.note ? `<div class="slip-fee"><span>${L('บันทึกช่วยจำ', 'Note')}</span><span>${esc(tr(tx.note))}</span></div>` : ''}
      </div>
      <div class="slip-check">${ic('shieldCheck')}<div><b>${L('ตรวจโดย Finance Brain:', 'Checked by Finance Brain:')}</b> <span class="risk-badge ${a.level}">${levelLong(a.level)}</span><br>${decisionLong(decision) || esc(decision)}${t && t.fromEmergency ? `<br>${L('ใช้เงินสำรองฉุกเฉิน', 'Emergency fund used:')} ${money(t.fromEmergency)}` : ''}</div></div>
      <div class="slip-mock">${L('สลิปจำลองสำหรับเดโมเท่านั้น · ไม่ใช่หลักฐานการโอนเงินจริง', 'Mock slip for demo only · not proof of a real transfer')}</div>
      <div class="btn-stack"><button class="btn" id="slipDone">${L('เสร็จสิ้น', 'Done')}</button></div>
    </div>`);
    $('#slipDone').onclick = closeModal;
  }

  const levelLong = (k) => ({ low: L('ความเสี่ยงต่ำ', 'Low risk'), medium: L('ควรระวัง', 'Caution'), high: L('ความเสี่ยงสูง · ระงับชั่วคราว', 'High risk · On hold'), critical: L('อันตราย · ระงับการโอน', 'Critical · Blocked') })[k];
  const LEVEL_COLOR = { low: '#00a650', medium: '#d08a00', high: '#e06a00', critical: '#d63b30' };
  const LEVEL_ICON = { low: 'shieldCheck', medium: 'alert', high: 'clock', critical: 'block' };

  function riskHeader(tx, a) {
    return `
      <div class="sheet-hero ${a.level}">
        <div class="sheet-ic">${ic(LEVEL_ICON[a.level])}</div>
        <div class="sheet-title">${levelLong(a.level)}</div>
        <div class="who">${L('Finance Brain ตรวจพบความเสี่ยง · คะแนน', 'Finance Brain found risk · score')} ${a.score}/100</div>
      </div>
      <div class="meter"><div style="width:${a.score}%;background:${LEVEL_COLOR[a.level]}"></div></div>
      <div class="mini-slip">
        <div class="r"><span>${L('ผู้รับ', 'Recipient')}</span><span><b>${esc(tr(tx.name))}</b><br><span class="who mono">${esc(tx.account)}</span></span></div>
        <div class="r"><span>${L('จำนวนเงิน', 'Amount')}</span><span class="mono"><b>${money(tx.amount)}</b></span></div>
        <div class="r"><span>${L('เวลา', 'Time')}</span><span>${dTH(tx.when)} ${tTH(tx.when)}${L(' น.', '')}</span></div>
        ${tx.note ? `<div class="r"><span>${L('บันทึก', 'Note')}</span><span>${esc(tr(tx.note))}</span></div>` : ''}
      </div>
      <h3 style="margin:0 0 4px;font-size:15px">${L('ทำไมระบบถึงเตือน', 'Why you are seeing this')}</h3>
      <ul class="reasons ${a.level}">${a.signals.map((s) => `<li>${esc(sigText(s))} <span class="pts">+${s.points}</span></li>`).join('')}</ul>
      <div class="impact">${L('หลังโอน ยอดในบัญชีจะเหลือ', 'Balance after this transfer:')} <b>${money(a.impact.balanceAfter)}</b>
      ${a.impact.belowObligations ? `<br><span style="color:var(--red)">${L('ไม่พอจ่ายบิลและเงินสำรองก่อนเงินเดือนเข้า', 'Not enough for bills and safety buffer before payday')} (${money(a.impact.obligations)})</span>` : ''}
      ${a.needsEmergency ? `<br><span style="color:var(--red)">${L('ต้องดึงเงินสำรองฉุกเฉิน', 'Needs your emergency fund')}</span>` : ''}</div>`;
  }

  let cooldownTimer;
  function showRisk(tx, a) {
    if (a.level === 'medium') {
      openModal(`${riskHeader(tx, a)}
        <div class="btn-stack">
          <button class="btn ghost" id="mCancel">${L('ยกเลิก', 'Cancel')}</button>
          <button class="btn" id="mGo">${L('ฉันตรวจสอบแล้ว ยืนยันโอน', 'I have checked, transfer')}</button>
        </div>`);
      $('#mCancel').onclick = () => { audit(tx, a, 'cancelled'); closeModal(); toast(L('ยกเลิกการโอนแล้ว', 'Transfer cancelled')); };
      $('#mGo').onclick = () => execute(tx, a, 'confirmed');
      return;
    }
    if (a.level === 'high') return showHold(tx, a);
    return showBlock(tx, a);
  }

  const QUESTIONS = [
    { id: 'told', th: 'มีคนบอกหรือสั่งให้คุณโอนเงินก้อนนี้ไหม (เช่น แอดมิน นายจ้าง เจ้าหน้าที่)', en: 'Did someone tell you to send this money (an admin, an employer, an official)?', risky: 'yes' },
    { id: 'earn', th: 'เป็นการซื้อของจากร้านออนไลน์ที่ให้โอนก่อนใช่ไหม', en: 'Are you buying from an online seller who wants payment first?', risky: 'yes' },
    { id: 'met', th: 'คุณเคยเจอผู้รับตัวจริง หรือรู้จักกันมาก่อนไหม', en: 'Have you met the recipient in person or known them before?', risky: 'no' },
  ];

  function showHold(tx, a) {
    let left = DEMO_COOLDOWN_SEC;
    const answers = {};
    openModal(`${riskHeader(tx, a)}
      <div class="alert amber" style="margin-top:12px"><strong>${L('ระบบระงับการโอนนี้ไว้ชั่วคราว', 'This transfer is on hold')}</strong>
        ${L('มิจฉาชีพมักเร่งให้รีบโอน ใช้เวลานี้ตอบคำถามด้านล่างก่อน', 'Scammers push you to hurry. Use this time to answer the questions below')}</div>
      <div class="countdown mono" id="cd">${left}</div>
      <div class="who" style="text-align:center">${L('วินาที (เดโม) · ระบบจริงระงับ 30 นาที', 'seconds (demo) · a real hold lasts 30 minutes')}</div>
      ${QUESTIONS.map((x) => `<div class="question">${L(x.th, x.en)}<div class="opts" data-q="${x.id}"><button data-v="yes">${L('ใช่', 'Yes')}</button><button data-v="no">${L('ไม่ใช่', 'No')}</button></div></div>`).join('')}
      <label class="f" for="pasteMsg">${L('มีข้อความที่ถูกส่งมาให้โอนไหม? วางตรงนี้เพื่อตรวจ', 'Did a message ask you to transfer? Paste it here to check')}</label>
      <textarea id="pasteMsg" rows="3" placeholder="${L('วางข้อความจาก LINE / SMS', 'Paste a LINE / SMS message')}"></textarea>
      <div id="msgResult" class="who" aria-live="polite"></div>
      <div class="btn-stack">
        <button class="btn ghost" id="hCancel">${L('ยกเลิกการโอน', 'Cancel transfer')}</button>
        <button class="btn" id="hGo" disabled>${L('ยืนยันโอน', 'Confirm transfer')}</button>
      </div>`);
    const update = () => {
      const allAnswered = QUESTIONS.every((x) => answers[x.id]);
      $('#hGo').disabled = !(left <= 0 && allAnswered);
    };
    $$('.opts').forEach((row) => row.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      $$('button', row).forEach((x) => { x.classList.toggle('sel', x === b); x.setAttribute('aria-pressed', x === b); });
      answers[row.dataset.q] = b.dataset.v;
      const riskyCount = QUESTIONS.filter((x) => answers[x.id] === x.risky).length;
      if (QUESTIONS.every((x) => answers[x.id]) && riskyCount >= 2) {
        const esc2 = { ...a, level: 'critical', action: 'block', score: Math.min(100, a.score + 20),
          signals: [{ points: 20, code: 'answers', text: 'คำตอบของคุณตรงกับรูปแบบที่มิจฉาชีพสั่งให้เหยื่อโอน', textEn: 'Your answers match how scammers make victims transfer money' }, ...a.signals] };
        clearInterval(cooldownTimer);
        showBlock(tx, esc2);
        return;
      }
      update();
    }));
    wireMessageCheck($('#pasteMsg'), $('#msgResult'));
    $('#hCancel').onclick = () => { audit(tx, a, 'cancelled'); closeModal(); toast(L('ยกเลิกการโอนแล้ว ดีมาก', 'Transfer cancelled. Well done')); };
    $('#hGo').onclick = () => execute(tx, a, 'released-after-hold');
    clearInterval(cooldownTimer);
    cooldownTimer = setInterval(() => {
      left -= 1;
      const cd = $('#cd'); if (!cd) return clearInterval(cooldownTimer);
      cd.textContent = Math.max(0, left);
      if (left <= 0) { clearInterval(cooldownTimer); update(); }
    }, 1000);
  }

  // Calls the saved contact (the bank call center by default). Without a dialable number it only alerts (mock).
  function contactButton() {
    const contact = state.contacts.trusted;
    const number = (contact.match(/\d[\d-]{2,}\d/) || [''])[0];
    return number && !/x/i.test(contact)
      ? `<a class="btn ghost" href="tel:${number.replace(/-/g, '')}" style="text-align:center;text-decoration:none">${L('โทร', 'Call')} ${esc(tr(contact))}</a>`
      : `<button class="btn ghost" id="bTrusted">${L('แจ้งผู้ติดต่อที่ไว้ใจ', 'Alert my trusted contact')} (${esc(tr(contact))})</button>`;
  }

  function showBlock(tx, a) {
    const flagged = a.flagged;
    openModal(`${riskHeader(tx, a)}
      <div class="alert red" style="margin-top:12px"><strong>${L('ระบบระงับการโอนนี้', 'This transfer is blocked')}</strong>
        ${flagged ? L('บัญชีปลายทางอยู่ในรายชื่อบัญชีเสี่ยงของธนาคาร การโอนนี้ไม่สามารถทำได้', 'The destination account is on the bank\'s risk list. This transfer cannot be made') : L('การโอนนี้จะทำได้หลังยืนยันกับธนาคารเท่านั้น ร้านจริงไม่ควรเร่งให้โอนก่อน', 'This transfer needs verification by the bank. A real shop should not rush you to pay first')}</div>
      <div class="btn-stack">
        <a class="btn red" href="tel:1441" style="text-align:center;text-decoration:none">${L('โทรศูนย์ AOC 1441', 'Call AOC hotline 1441')}</a>
        ${contactButton()}
        ${flagged ? '' : `<button class="btn ghost" id="bVerify" aria-expanded="false">${L('ยืนยันกับเจ้าหน้าที่ธนาคาร (จำลอง)', 'Verify with bank staff (mock)')}</button><div class="verify" id="verifyStep" hidden><b>${L('จำลอง:', 'Mock:')}</b> ${L('เจ้าหน้าที่ธนาคารโทรยืนยันแล้วว่าไม่ใช่มิจฉาชีพ ใช่ไหม?', 'Has bank staff called and confirmed this is not a scam?')}<div class="btn-stack"><button class="btn red" id="vYes">${L('ใช่ เจ้าหน้าที่ยืนยันแล้ว ปล่อยรายการ', 'Yes, staff confirmed, release it')}</button><button class="btn ghost" id="vNo">${L('ไม่ใช่ คงการระงับไว้', 'No, keep it blocked')}</button></div></div>`}
        <button class="btn" id="bCancel">${L('ยกเลิกการโอน', 'Cancel transfer')}</button>
      </div>
      <div class="who" style="margin-top:10px">${L('ระบบตัดสินใจเองได้แค่ “เตือน” และ “ระงับ” การปล่อยรายการที่เสี่ยงสูงต้องผ่านคนเสมอ (human-in-the-loop)', 'On its own the system can only warn or hold. Releasing a high-risk transfer always needs a person (human-in-the-loop)')}</div>`);
    audit(tx, a, 'blocked');
    const bTrusted = $('#bTrusted');
    if (bTrusted) bTrusted.onclick = () => toast(L('ส่งการแจ้งเตือนไปยังผู้ติดต่อที่ไว้ใจแล้ว (จำลอง)', 'Alert sent to your trusted contact (mock)'));
    $('#bCancel').onclick = () => { closeModal(); toast(L('ยกเลิกการโอนแล้ว', 'Transfer cancelled')); show('home'); };
    const v = $('#bVerify');
    if (v) {
      const step = $('#verifyStep');
      const setOpen = (open) => { step.hidden = !open; v.hidden = open; v.setAttribute('aria-expanded', open); };
      v.onclick = () => { setOpen(true); $('#vNo').focus(); step.scrollIntoView({ block: 'nearest' }); };
      $('#vNo').onclick = () => { setOpen(false); v.focus(); };
      $('#vYes').onclick = () => execute(tx, a, 'released-by-bank');
    }
  }

  // ---------- quick tools ----------
  function messageVerdict(r) {
    const why = r.reasons.map((x) => L(x.text, x.textEn)).join(L('; ', '; '));
    return r.likelyScam
      ? L(`ข้อความนี้มีลักษณะร้านค้าปลอม (${why}) อย่าโอนเงิน ถ้าไม่แน่ใจโทร 1441`, `This message looks like a fake shop (${why}). Do not send money. If unsure, call 1441`)
      : L('ไม่พบสัญญาณที่น่าสงสัย แต่ไม่ได้แปลว่าปลอดภัย ถ้าให้โอนก่อน อย่าโอน', 'No suspicious signs found, but that does not mean it is safe. If you are asked to pay first, do not pay');
  }
  const msgSrcSI = () => L('SI อ่านความหมายข้อความ แล้วกฎความปลอดภัยคิดคะแนน', 'SI read the meaning, the safety rules computed the score');
  const msgSrcLocal = () => L('เช็กจากคำและลักษณะข้อความในเครื่อง ไม่ได้ส่งให้ SI', 'Checked on this device by words and patterns, not sent to SI');
  // SI reads the message and reports yes/no signals. Returns null when SI is unavailable.
  async function readMessage(text) {
    if (!llmAvailable) return null;
    try {
      const res = await fetch('/api/extract', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ message: text }) });
      const data = await res.json();
      return res.ok && data.signals ? data.signals : null;
    } catch (err) { return null; }
  }
  function wireMessageCheck(input, out) {
    let seq = 0; let timer = null;
    const paint = (r) => {
      out.innerHTML = `<span${r.likelyScam ? ' style="color:var(--red)"' : ''}>${esc(messageVerdict(r))}</span>`
        + (r.usedSignals ? `<div style="font-size:12px;opacity:.7;margin-top:4px">${esc(msgSrcSI())}</div>` : '');
    };
    input.addEventListener('input', () => {
      const text = input.value.trim();
      const id = ++seq;
      clearTimeout(timer);
      if (!text) { out.innerHTML = ''; return; }
      paint(E.checkMessage(text));
      if (!llmAvailable || text.length < 20) return;
      timer = setTimeout(async () => {
        const signals = await readMessage(text);
        if (id === seq && signals) paint(E.checkMessage(text, signals));
      }, 700);
    });
  }
  function openAccountCheck() {
    openModal(`<div class="sheet-title">${L('ตรวจบัญชีปลายทาง', 'Check an account')}</div>
      <form id="accForm" autocomplete="off">
        <label class="f" for="toolAcc">${L('เลขบัญชีที่ถูกขอให้โอนไป', 'Account you were asked to pay')}</label>
        <input class="input mono" id="toolAcc" data-fmt="account" inputmode="numeric" required placeholder="xxx-x-xxxxx-x">
        <div id="accResult" class="check-result" aria-live="polite"></div>
        <div class="btn-stack"><button class="btn" type="submit">${L('ตรวจสอบ', 'Check')}</button><button class="btn ghost" type="button" id="toolClose">${L('ปิด', 'Close')}</button></div>
      </form>`);
    $('#accForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const acc = E.normAccount($('#toolAcc').value);
      const hit = acc && state.flagged.find((f) => E.normAccount(f.account) === acc);
      $('#accResult').innerHTML = !acc ? L('กรอกเลขบัญชีเป็นตัวเลข', 'Enter the account number in digits') : hit
        ? `<span style="color:var(--red)"><b>${L('อยู่ในรายชื่อบัญชีเสี่ยง อย่าโอน', 'On the risk list. Do not transfer')}</b><br>${esc(flagReason(hit))}</span>`
        : L('ไม่พบในรายชื่อบัญชีเสี่ยง (จำลอง) แต่ไม่ได้แปลว่าปลอดภัย มิจฉาชีพเปลี่ยนบัญชีบ่อย', 'Not on the risk list (mock), but that does not mean it is safe. Scammers change accounts often');
    });
    $('#toolClose').onclick = closeModal;
  }

  // Mock incoming money, so testers can try the bait and mule cases by hand.
  function openReceive() {
    openModal(`<div class="sheet-title">${L('รับเงิน (จำลอง)', 'Receive money (mock)')}</div>
      <form id="inForm" autocomplete="off">
        <label class="f" for="inName">${L('ชื่อผู้โอน', 'Sender name')}</label>
        <input class="input" id="inName" required>
        <label class="f" for="inAcc">${L('เลขบัญชีผู้โอน', 'Sender account number')}</label>
        <input class="input mono" id="inAcc" data-fmt="account" inputmode="numeric" required placeholder="xxx-x-xxxxx-x">
        <label class="f" for="inAmt">${L('จำนวนเงิน (บาท)', 'Amount (THB)')}</label>
        <input class="input amount-input mono" id="inAmt" data-fmt="amount" inputmode="decimal" required>
        <label class="f" for="inNote">${L('บันทึกช่วยจำ', 'Note')}</label>
        <input class="input" id="inNote">
        <div class="btn-stack"><button class="btn" type="submit">${L('รับเงิน', 'Receive')}</button><button class="btn ghost" type="button" id="inClose">${L('ปิด', 'Close')}</button></div>
      </form>`);
    $('#inForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const name = $('#inName').value.trim();
      const account = $('#inAcc').value.trim();
      const amount = parseAmount($('#inAmt').value);
      if (!name || !account || !(amount > 0)) return toast(L('กรอกข้อมูลให้ครบ', 'Please fill in all fields'));
      if (!fullAccount(account)) return toast(L('เลขบัญชีต้องมี 10 หลัก', 'Account number must have 10 digits'));
      E.applyTransaction(state, { type: 'in', category: 'other', amount, counterparty: name, account, note: $('#inNote').value.trim(), date: now() });
      save();
      closeModal();
      show('home');
      toast(L(`ได้รับเงิน ${money(amount)} จาก ${name}`, `Received ${money(amount)} from ${name}`));
    });
    $('#inClose').onclick = closeModal;
  }

  // ---------- input formatting ----------
  // account: 10 digits shown as xxx-x-xxxxx-x
  function formatAccount(v) {
    const d = v.replace(/\D/g, '').slice(0, 10);
    return [d.slice(0, 3), d.slice(3, 4), d.slice(4, 9), d.slice(9)].filter(Boolean).join('-');
  }
  // amount: thousands separators, up to 9 digits and 2 decimals
  function formatAmount(v) {
    const [whole, ...rest] = v.replace(/[^\d.]/g, '').split('.');
    const int = whole.slice(0, 9).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return rest.length ? `${int}.${rest.join('').slice(0, 2)}` : int;
  }
  const parseAmount = (v) => Number(v.replace(/,/g, ''));
  const fullAccount = (v) => v.replace(/\D/g, '').length === 10;

  document.addEventListener('input', (e) => {
    const el = e.target;
    const kind = el.dataset && el.dataset.fmt;
    if (!kind) return;
    const format = kind === 'account' ? formatAccount : formatAmount;
    // keep the caret after the same number of typed characters
    const typed = el.value.slice(0, el.selectionStart).replace(/[^\d.]/g, '').length;
    el.value = format(el.value);
    let pos = 0;
    for (let n = 0; pos < el.value.length && n < typed; pos++) if (/[\d.]/.test(el.value[pos])) n++;
    el.setSelectionRange(pos, pos);
  });

  // ---------- notifications ----------
  const notifTitle = (k) => ({
    allowed: L('โอนผ่านการตรวจแล้ว', 'Transfer passed the check'), confirmed: L('คุณยืนยันโอนหลังได้รับคำเตือน', 'You confirmed after a warning'), cancelled: L('ยกเลิกการโอนที่เสี่ยง', 'Risky transfer cancelled'),
    blocked: L('ระบบระงับการโอนไว้', 'Transfer blocked'), 'released-after-hold': L('ปล่อยรายการหลังพักและตอบคำถาม', 'Released after hold and questions'), 'released-by-bank': L('ธนาคารยืนยันและปล่อยรายการ', 'Verified and released by bank'),
  })[k];
  function notifications() {
    const list = state.audit.filter((a) => a.level !== 'low').map((a) => ({
      id: `${a.at}|${a.decision}`, at: a.at, level: a.level,
      title: notifTitle(a.decision) || a.decision,
      body: `${money(a.amount)} ${L('ไปยัง', 'to')} ${tr(a.name)}${reasonsOf(a)[0] ? ' · ' + reasonsOf(a)[0] : ''}`,
    }));
    const mule = E.muleAlert(state, now());
    if (mule) {
      list.push({
        id: `mule|${mule.outbound.id}`, at: new Date(Math.min(now(), new Date(mule.outbound.date))).toISOString(), level: 'critical',
        title: L('บัญชีของคุณอาจถูกใช้เป็นบัญชีม้า', 'Your account may be used as a mule account'),
        body: L(`รับ ${money(mule.inbound.amount)} แล้วโอนต่อ ${money(mule.outbound.amount)} ภายใน 24 ชม. ให้หยุดและโทร 1441`, `Received ${money(mule.inbound.amount)}, then passed on ${money(mule.outbound.amount)} within 24 hours. Stop and call 1441`),
      });
    }
    return list.sort((a, b) => new Date(b.at) - new Date(a.at));
  }
  function openNotifications() {
    const list = notifications();
    openModal(`<div class="sheet-title">${L('การแจ้งเตือน', 'Notifications')}</div>
      ${list.length ? list.slice(0, 20).map((n) => `<div class="audit-item"><span class="risk-badge ${n.level}">${levelShort(n.level)}</span> <b>${esc(n.title)}</b>${state.notifSeen.includes(n.id) ? '' : ' <span class="tag red">' + L('ใหม่', 'New') + '</span>'}<div>${esc(n.body)}</div><div class="who">${new Date(n.at).toLocaleString(locale())}</div></div>`).join('') : `<div class="who" style="padding:12px 0">${L('ยังไม่มีการแจ้งเตือน', 'No notifications yet')}</div>`}
      <div class="btn-stack"><button class="btn" id="notifAll">${L('ดูประวัติทั้งหมด', 'View full history')}</button><button class="btn ghost" id="notifClose">${L('ปิด', 'Close')}</button></div>`);
    state.notifSeen = list.map((n) => n.id);
    save();
    setHeader();
    $('#notifAll').onclick = () => { closeModal(); show('settings'); };
    $('#notifClose').onclick = closeModal;
  }

  // ---------- history ----------
  function renderHistory() {
    const list = [...state.transactions].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 120);
    const since = now() - 30 * E.DAY;
    const last30 = state.transactions.filter((t) => new Date(t.date) >= since);
    const sumIn = last30.filter((t) => t.type === 'in').reduce((s, t) => s + t.amount, 0);
    const sumOut = last30.filter((t) => t.type === 'out').reduce((s, t) => s + t.amount, 0);
    let html = `
      <div class="card">
        <div class="sum">
          <div><div class="who">${L('เงินเข้า 30 วัน', 'Money in, 30 days')}</div><div class="v in mono">+${money(sumIn)}</div></div>
          <div><div class="who">${L('เงินออก 30 วัน', 'Money out, 30 days')}</div><div class="v mono">−${money(sumOut)}</div></div>
        </div>
      </div>`;
    let lastDay = '';
    for (const t of list) {
      const day = new Date(t.date).toDateString();
      if (day !== lastDay) {
        if (lastDay) html += '</div>';
        html += `<div class="day-head">${new Date(t.date).toLocaleDateString(locale(), { weekday: 'short', day: 'numeric', month: 'short' })}</div><div class="tx-group">`;
        lastDay = day;
      }
      const risky = t.risk && t.risk !== 'low';
      const tag = risky ? `<span class="tag ${t.risk === 'medium' ? 'amber' : 'red'}">${levelShort(t.risk) || esc(t.risk)}</span>` : '';
      const icon = t.type === 'in' ? 'down' : (CAT_ICON[t.category] || 'wallet');
      html += `<div class="tx"><div class="tx-l"><span class="cat ${risky ? 'risk' : t.type === 'in' ? 'in' : ''}">${ic(icon)}</span><div>${esc(tr(t.counterparty))}${tag}<div class="meta">${tTH(t.date)}${t.note ? ' · ' + esc(tr(t.note)) : ''}</div></div></div>
        <div class="amt ${t.type} mono">${t.type === 'in' ? '+' : '−'}${money(t.amount)}</div></div>`;
    }
    if (lastDay) html += '</div>';
    $('#view-history').innerHTML = html;
  }

  // ---------- ask ----------
  function renderAsk() {
    $('#view-ask').innerHTML = `
      <div class="chat">
        <div class="msgs" id="msgs"></div>
        <div class="chip-row">
          ${[L('ร้านปลอมสังเกตยังไง', 'How do I spot a fake online shop?'), L('ถูกขอให้รับเงินแล้วโอนต่อ', 'I was asked to receive and forward money'), L('ถูกหลอกโอนไปแล้วทำยังไง', 'I already sent money to a scammer')].map((q) => `<button class="chip" data-q="${q}">${q}</button>`).join('')}
        </div>
        <form class="composer" id="askForm"><input class="input" id="askInput" placeholder="${L('ถาม หรือวางข้อความจากร้าน', 'Ask, or paste a seller message')}" autocomplete="off"><button class="btn" type="submit">${L('ส่ง', 'Send')}</button></form>
        <div class="who">${llmAvailable ? L('SI อ่านข้อความที่คุณวางเพื่อตอบ yes/no ตามสัญญาณ และอธิบายกฎความปลอดภัย ระบบคิดคะแนนเองและไม่เห็นข้อมูลบัญชี', 'SI reads a message you paste and answers yes/no per signal, and it rephrases the safety rules. The system computes the score itself and SI never sees account data') : L('โหมดออฟไลน์: คำตอบมาจาก rules engine (เปิด server.js พร้อม API key เพื่อใช้ SI อธิบาย)', 'Offline mode: answers come from the rules engine (run server.js with an API key for SI wording)')}</div>
      </div>`;
    drawMsgs();
    $$('[data-q]', $('#view-ask')).forEach((b) => b.addEventListener('click', () => ask(b.dataset.q)));
    $('#askForm').addEventListener('submit', (e) => { e.preventDefault(); const v = $('#askInput').value.trim(); if (v) { $('#askInput').value = ''; ask(v); } });
  }
  function drawMsgs() {
    const box = $('#msgs'); if (!box) return;
    if (!chat.length) chat.push({ role: 'bot', text: L(`สวัสดีครับคุณ${state.profile.name} ถามเรื่องร้านค้าออนไลน์ปลอม บัญชีม้า หรือการโอนที่น่าสงสัยได้ หรือวางข้อความจากร้านที่จะซื้อของ ผมจะช่วยเช็กให้ก่อนคุณตอบหรือโอนเงิน`, `Hi ${tr(state.profile.name)}. Ask me about fake online shops, mule accounts or a suspicious transfer, or paste a message from a seller. I will check it before you reply or pay`), src: '' });
    box.innerHTML = chat.map((m) => {
      const me = m.role === 'me';
      return `<div class="msg-row ${me ? 'me' : 'bot'}">${me ? '' : `<span class="bot-av">${ic('sparkle')}</span>`}<div class="msg ${me ? 'me' : 'bot'}">${esc(m.text)}${m.src ? `<span class="src">${esc(m.src)}</span>` : ''}</div></div>`;
    }).join('');
    const v = $('#view-ask'); v.scrollTop = v.scrollHeight;
  }
  async function ask(q) {
    chat.push({ role: 'me', text: q });
    const isQuestion = /(ยังไง|อย่างไร|ทำไง|คืออะไร|^(how|what|why)\b|^i (was|already)\b)/i.test(q);
    let r = E.checkMessage(q);
    const hitsRules = r.likelyScam || r.hasLink || r.cheapOffer;
    // Long non-question text goes to SI too, so a paraphrased seller message with no keywords is still read.
    if (!isQuestion && (hitsRules || (llmAvailable && q.length >= 20))) {
      let signals = null;
      if (llmAvailable) {
        const wait = { role: 'bot', text: L('กำลังอ่านข้อความ…', 'Reading the message…'), src: '' };
        chat.push(wait); drawMsgs();
        signals = await readMessage(q);
        chat.splice(chat.indexOf(wait), 1);
        if (signals) r = E.checkMessage(q, signals);
      }
      if (hitsRules || (signals && r.usedSignals)) {
        chat.push({ role: 'bot', text: messageVerdict(r), src: r.usedSignals ? msgSrcSI() : msgSrcLocal() });
        drawMsgs();
        return;
      }
    }
    const local = E.answer(q);
    const draft = L(local.text, local.textEn);
    const pending = { role: 'bot', text: llmAvailable ? L('กำลังคิด…', 'Thinking…') : draft, src: llmAvailable ? '' : L('คำตอบจากกฎความปลอดภัย', 'Answer from the safety rules') };
    chat.push(pending); drawMsgs();
    if (!llmAvailable) return;
    try {
      const res = await fetch('/api/explain', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ question: q, facts: local.facts, draft, lang }) });
      const data = await res.json();
      if (!res.ok || !data.text) throw new Error(data.error || 'no text');
      pending.text = data.text; pending.src = L('SI อธิบายจากกฎความปลอดภัยของระบบ', 'SI wording of the safety rules');
    } catch (err) {
      pending.text = draft; pending.src = L('คำตอบจากกฎความปลอดภัย (SI ไม่พร้อม)', 'Answer from the safety rules (SI unavailable)');
    }
    drawMsgs();
  }

  // ---------- security ----------
  function renderSettings() {
    const checked = state.audit.length;
    const stopped = state.audit.filter((a) => ['blocked', 'cancelled'].includes(a.decision)).length;
    const warned = state.audit.filter((a) => a.level !== 'low').length;
    $('#view-settings').innerHTML = `
      <div class="card protect">
        <div class="p-ic">${ic('shieldCheck')}</div>
        <div class="p-body"><b>${L('ระบบป้องกันมิจฉาชีพ เปิดอยู่', 'Scam protection is on')}</b>
          <div class="who">${L(`ตรวจการโอนแล้ว ${checked} รายการ · เตือน ${warned} · หยุดไว้ ${stopped}`, `${checked} transfers checked · ${warned} warned · ${stopped} stopped`)}</div></div>
        <span class="pill on">ON</span>
      </div>
      <div class="card"><h3>${L('ประวัติการตรวจของระบบ', 'System check history')}</h3>
        ${state.audit.length ? [...state.audit].reverse().slice(0, 30).map((a) => `<div class="audit-item"><span class="risk-badge ${a.level}">${levelShort(a.level)}</span> ${money(a.amount)} → ${esc(tr(a.name))} · <b>${decisionShort(a.decision) || esc(a.decision)}</b> · ${a.score}/100${reasonsOf(a).length ? `<ul class="why">${reasonsOf(a).map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}<div class="who">${new Date(a.at).toLocaleString(locale())}</div></div>`).join('') : `<div class="who">${L('ยังไม่มีรายการ', 'Nothing yet')}</div>`}
        <div class="who" style="margin-top:6px">${L('ทุกการเตือน/ระงับเก็บเหตุผลไว้ ใช้ตรวจสอบย้อนหลังตามแนว NIST SP 800-61r3', 'Every warning and block keeps its reasons for later review, in line with NIST SP 800-61r3')}</div>
      </div>
      <div class="card"><h3>${L('รายชื่อบัญชีเสี่ยง (CFR จำลอง)', 'Risk account list (mock CFR)')}</h3>
        ${state.flagged.map((f, i) => `<div class="bill"><div><span class="mono">${esc(f.account)}</span><div class="when">${esc(tr(f.name))} · ${esc(flagReason(f))}</div></div><button class="btn ghost small" data-delflag="${i}">${L('ลบ', 'Remove')}</button></div>`).join('')}
        <form id="flagForm" class="row" style="margin-top:10px"><input class="input mono" id="fAcc" data-fmt="account" inputmode="numeric" placeholder="${L('เลขบัญชี', 'Account no.')}" required><input class="input" id="fReason" placeholder="${L('เหตุผล', 'Reason')}" required><button class="btn small" type="submit">+</button></form>
        <div class="who" style="margin-top:6px">${L('ระบบจริงเชื่อมกับ Central Fraud Registry ที่ธนาคารใช้ร่วมกันอยู่แล้ว ไม่ต้องเก็บข้อมูลใหม่', 'A real system connects to the Central Fraud Registry banks already share, so no new data is collected')}</div>
      </div>`;
    $$('[data-delflag]').forEach((b) => b.addEventListener('click', () => { state.flagged.splice(+b.dataset.delflag, 1); save(); renderSettings(); }));
    $('#flagForm').addEventListener('submit', (e) => {
      e.preventDefault();
      state.flagged.push({ account: $('#fAcc').value.trim(), name: '-', reason: $('#fReason').value.trim() });
      save(); renderSettings();
    });
  }

  // ---------- profile ----------
  function renderProfile() {
    const p = state.profile;
    const field = (id, label, val) => `<label class="f" for="${id}">${label}</label><input class="input" id="${id}" value="${esc(val)}">`;
    $('#view-profile').innerHTML = `
      <div class="card"><h3>${L('ข้อมูลของฉัน', 'My details')}</h3>
        <form id="pForm">
          ${field('pName', L('ชื่อ', 'Name'), tr(p.name))}
          ${field('pTrust', L('ผู้ติดต่อเมื่อเสี่ยง (ค่าเริ่มต้น: ธนาคาร)', 'Contact when at risk (default: your bank)'), tr(state.contacts.trusted))}
          <div class="btn-stack"><button class="btn" type="submit">${L('บันทึก', 'Save')}</button></div>
        </form></div>
      <div class="card"><h3>${L('ความเป็นส่วนตัว (PDPA)', 'Privacy (PDPA)')}</h3>
        <div class="who">${L(`ข้อมูลทั้งหมดในต้นแบบนี้เป็นข้อมูลจำลองและเก็บในเบราว์เซอร์นี้เท่านั้น SI ${llmAvailable ? 'เชื่อมต่ออยู่' : 'ไม่ได้เชื่อมต่อ'} และหากเชื่อมต่อ จะได้รับเฉพาะผลที่ระบบคำนวณแล้ว (เช่น เหตุผลที่เตือน) โดยปิดบังเลขบัตรประชาชน เบอร์โทร และเลขบัญชีก่อนส่งเสมอ`, `All data in this prototype is mock data kept only in this browser. SI is ${llmAvailable ? 'connected' : 'not connected'}. When connected, it gets the results the system has already computed (such as warning reasons) and any message you paste for checking. ID numbers, phone numbers, account numbers and emails are always masked first, and it never gets your transaction history`)}</div>
        <div class="btn-stack"><button class="btn ghost" id="resetBtn2">${L('รีเซ็ตข้อมูลจำลอง', 'Reset mock data')}</button></div>
      </div>`;
    $('#pForm').addEventListener('submit', (e) => {
      e.preventDefault();
      // an untouched English display value must not overwrite the stored Thai one
      const name = $('#pName').value.trim();
      const trusted = $('#pTrust').value.trim();
      if (name && name !== tr(p.name)) p.name = name;
      if (trusted !== tr(state.contacts.trusted)) state.contacts.trusted = trusted;
      save(); renderAll(); toast(L('บันทึกแล้ว', 'Saved'));
    });
    $('#resetBtn2').addEventListener('click', confirmReset);
  }

  // ---------- scenarios ----------
  function renderScenarios() {
    $('#scenarios').innerHTML = D.SCENARIOS.map((sc) => `
      <div class="scenario"><h3>${esc(L(sc.title, sc.titleEn))}</h3><p>${esc(L(sc.desc, sc.descEn))}</p>
        ${sc.steps.map((st, i) => `<button class="step ${doneSteps.has(sc.id + i) ? 'done' : ''}" data-sc="${sc.id}" data-i="${i}">${esc(L(st.label, st.labelEn))}</button>`).join('')}
      </div>`).join('') + `<button class="btn ghost small" id="closeSide" style="margin-top:4px">${L('ปิดเมนูเดโม', 'Close demo menu')}</button>`;
    $$('.step').forEach((b) => b.addEventListener('click', () => runStep(b.dataset.sc, +b.dataset.i)));
    $('#closeSide').addEventListener('click', () => $('#side').classList.remove('open'));
  }
  function runStep(id, i) {
    const sc = D.SCENARIOS.find((s) => s.id === id);
    const st = sc.steps[i];
    doneSteps.add(id + i);
    $('#side').classList.remove('open');
    if (st.kind === 'incoming') {
      E.applyTransaction(state, { ...st.tx, date: now() });
      save(); toast(L(`ได้รับเงิน ${money(st.tx.amount)} จาก ${st.tx.counterparty}`, `Received ${money(st.tx.amount)} from ${tr(st.tx.counterparty)}`));
      renderScenarios(); show('home');
    } else {
      prefill = { ...st.form };
      renderScenarios(); show('transfer');
    }
  }

  // ---------- language ----------
  function applyStaticLang() {
    document.documentElement.lang = lang;
    $$('[data-en]').forEach((el) => {
      if (el.dataset.th === undefined) el.dataset.th = el.innerHTML;
      el.innerHTML = lang === 'en' ? el.dataset.en : el.dataset.th;
    });
    $$('[data-en-aria]').forEach((el) => {
      if (el.dataset.thAria === undefined) el.dataset.thAria = el.getAttribute('aria-label');
      el.setAttribute('aria-label', lang === 'en' ? el.dataset.enAria : el.dataset.thAria);
    });
    const b = $('#langBtn');
    b.textContent = L('EN', 'ไทย');
    b.setAttribute('aria-label', L('Switch to English', 'เปลี่ยนเป็นภาษาไทย'));
  }
  function toggleLang() {
    lang = lang === 'en' ? 'th' : 'en';
    try { localStorage.setItem(LANG_KEY, lang); } catch (e) { /* ignore */ }
    if (currentView === 'transfer') { // keep what is already typed in the form
      prefill = {
        account: $('#tAcc').value, name: $('#tName').value, amount: $('#tAmt').value.replace(/,/g, ''),
        note: $('#tNote').value, time: $('#tTimeOn').checked ? $('#tTime').value : '',
      };
    }
    chat.length = 0;
    applyStaticLang();
    renderAll();
    tickClock();
  }
  const confirmReset = () => confirm(L('รีเซ็ตข้อมูลจำลองทั้งหมด?', 'Reset all mock data?')) && reset();

  // ---------- boot ----------
  function tickClock() {
    const d = new Date();
    $('#clock').textContent = d.toLocaleString(locale(), { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
    $('#sbTime').textContent = `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`;
  }
  async function detectLLM() {
    if (!/^https?:/.test(location.protocol)) return;
    try {
      const r = await fetch('/api/health');
      if (r.ok) { const j = await r.json(); llmAvailable = !!j.llm; if (currentView === 'ask' || currentView === 'profile') render(currentView); }
    } catch (e) { /* static hosting: no API */ }
  }

  $$('[data-ic]').forEach((el) => (el.outerHTML = ic(el.dataset.ic)));
  $$('#tabbar button').forEach((b) => b.addEventListener('click', () => show(b.dataset.view)));
  $('#tbBack').addEventListener('click', () => show('home'));
  $('#bellBtn').addEventListener('click', openNotifications);
  $('#avatar').addEventListener('click', () => show('profile'));
  $('#demoForm').addEventListener('submit', (e) => {
    e.preventDefault();
    state.profile.balance = Number($('#dBal').value) || 0;
    state.profile.emergencyFund = Number($('#dEm').value) || 0;
    save(); renderAll(); toast(L('อัปเดตข้อมูลจำลองแล้ว', 'Mock data updated'));
  });
  $('#demoToggle').addEventListener('click', () => $('#side').classList.toggle('open'));
  $('#resetBtn').addEventListener('click', confirmReset);
  $('#langBtn').addEventListener('click', toggleLang);
  $('#modal').addEventListener('click', (e) => { if (e.target.id === 'modal') closeModal(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('#modal').hidden) closeModal(); });
  save();
  applyStaticLang();
  renderAll();
  tickClock(); setInterval(tickClock, 30000);
  detectLLM();
})();
