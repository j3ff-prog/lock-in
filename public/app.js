(async () => {
  const $ = (id) => document.getElementById(id);
  const el = (tag, text, cls) => { const e = document.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; return e; };
  const add = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
  const IDS = ['train', 'food', 'money', 'skill', 'sleep'];
  const note = (t) => { $('note').textContent = t; };

  let state;
  try { state = await loadState(); } catch { note('This browser is blocking storage, so nothing can be saved. Try normal (not private) mode.'); return; }
  navigator.storage?.persist?.();
  const save = () => saveState(state).catch(() => note("That didn't save. Try again."));

  let offset = 0, planDay = new Date().getDay();

  const meta = (id, d) => ({
    train: ['Train: ' + WEEK[d.getDay()].n, 'Do the full session.', d.getDay() === 0 ? '10-minute walk.' : '10 push-ups and 10 backpack curls.'],
    food: ['Eat to lose the belly', 'Protein at every meal (eggs, beans, ndengu, chicken, milk), vegetables twice, no soda or sugary juice.', 'No soda or sugary drinks.'],
    money: ['One money move', "Send a quote, follow up a lead, chase an invoice or pitch someone. Building a feature doesn't count.", 'Send one message that could lead to payment.'],
    skill: ['Career skill', '30 focused minutes on ' + (state.settings.skill || 'your chosen skill') + '.', '10 minutes.'],
    sleep: ['Sleep (last night)', '7 hours or more.', '6 hours.'],
  })[id];

  const status = (k) => {
    const t = state.days[k] || {}, n = IDS.filter((i) => t[i]).length;
    if (!n) return 'none';
    if (n < 5) return 'part';
    return IDS.every((i) => t[i] === 'full') ? 'full' : 'held';
  };
  const held = (k) => ['full', 'held'].includes(status(k));
  const first = () => Object.keys(state.days).filter((k) => status(k) !== 'none').sort()[0];
  const streak = () => {
    const f = first(); if (!f) return 0;
    const today = new Date(); let n = held(dayKey(today)) ? 1 : 0, miss = 0;
    for (let d = add(today, -1); dayKey(d) >= f; d = add(d, -1)) {
      if (held(dayKey(d))) { n++; miss = 0; } else if (++miss >= 2) break;
    }
    return n;
  };

  function renderToday() {
    const today = add(new Date(), 0), d = add(today, offset), k = dayKey(d), t = state.days[k] || {};
    const left = Math.round((new Date(2027, 1, 1) - today) / 864e5);
    $('left').textContent = Math.max(left, 0);
    $('leftLbl').textContent = left > 0 ? 'days to 1 February' : 'February is here';
    $('streak').textContent = streak();
    $('why').textContent = state.settings.reason || 'Five things a day.';
    $('dayTitle').textContent = d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
    $('count').textContent = IDS.filter((i) => t[i]).length + ' of 5 ticked. Low on motivation? Minimum on all five still counts.';
    $('bT').setAttribute('aria-pressed', offset === 0); $('bY').setAttribute('aria-pressed', offset === -1);

    $('items').replaceChildren(...IDS.map((id) => {
      const [h, full, min] = meta(id, d), box = el('div', null, 'item'), acts = el('div', null, 'acts');
      box.append(el('h3', h), el('p', full), el('p', 'Minimum: ' + min, 'soft'));
      if (id === 'train') {
        const a = el('a', 'Show me the exercises'); a.href = '#train'; a.onclick = () => { planDay = d.getDay(); renderTrain(); };
        box.append(a);
      }
      for (const [kind, label] of [['full', 'Done'], ['min', 'Minimum']]) {
        const b = el('button', label); b.dataset.k = kind; b.setAttribute('aria-pressed', t[id] === kind);
        b.onclick = () => {
          const day = { ...(state.days[k] || {}) };
          if (day[id] === kind) delete day[id]; else day[id] = kind;
          state.days[k] = day; save(); renderToday();
        };
        acts.append(b);
      }
      box.append(acts); return box;
    }));

    const g = $('grid'); g.replaceChildren();
    const f = first(); let end = new Date(2027, 0, 31); if (today > end) end = today;
    let from = new Date(2026, 11, 25); if ((end - from) / 864e5 > 70) from = add(end, -69);
    let kept = 0;
    for (let x = from; x <= end; x = add(x, 1)) {
      const xk = dayKey(x); let s = status(xk);
      if (s === 'none' && f && xk > f && xk < dayKey(today)) s = 'miss';
      if (s === 'full' || s === 'held') kept++;
      g.append(el('i', null, s + (xk === dayKey(today) ? ' now' : '')));
    }
    g.setAttribute('aria-label', kept + ' days completed');
  }

  function renderTrain() {
    const plan = WEEK[planDay];
    $('days').replaceChildren(...[1, 2, 3, 4, 5, 6, 0].map((i) => {
      const b = el('button', ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][i]);
      b.setAttribute('aria-pressed', i === planDay); b.onclick = () => { planDay = i; renderTrain(); };
      return b;
    }));
    $('planTitle').textContent = plan.n;
    $('planHint').textContent = planDay === 0 ? 'Rest is part of the plan. Do your weekly check-in.' : 'Warm up 3 minutes: arm circles and marching on the spot. Rest 60 to 90 seconds between sets. Stop each set 1 to 2 reps before your form breaks. When you hit the top number on every set, make it harder.';
    $('cards').replaceChildren(...plan.x.map(([id, sets], n) => {
      const x = EX[id], card = el('div', null, 'card'), what = el('div', null, 'what'), text = el('div'), steps = el('ol');
      x.d.forEach((s) => steps.append(el('li', s)));
      text.append(el('p', sets, 'sets'), el('p', 'Works: ' + x.m.join(', '), 'soft'));
      what.append(text, muscleMap(x.m));
      card.append(el('h3', (n + 1) + '. ' + x.n));
      const fig = figure(id, x.n); if (fig) card.append(fig);
      card.append(what, steps);
      if (id !== 'walk') {
        const a = el('a', 'Watch a real person do it');
        a.href = 'https://www.youtube.com/results?search_query=' + encodeURIComponent(x.n + ' proper form');
        a.target = '_blank'; a.rel = 'noopener'; card.append(a);
      }
      return card;
    }));
  }

  function renderChecks() {
    const keys = Object.keys(state.weeks).sort(), base = keys.map((k) => state.weeks[k].waist).find(Boolean);
    $('checks').replaceChildren(...keys.reverse().map((k) => {
      const w = state.weeks[k], box = el('div', null, 'log'), [y, m, d] = k.split('-').map(Number);
      let line = new Date(y, m - 1, d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
      if (w.waist) { line += ' · waist ' + w.waist + ' cm'; const diff = Math.round((w.waist - base) * 10) / 10; if (diff) line += ' (' + (diff > 0 ? '+' : '') + diff + ' since start)'; }
      if (w.money != null) line += ' · KES ' + Number(w.money).toLocaleString('en-KE');
      box.append(el('p', line));
      if (w.slip) box.append(el('p', 'Slipped: ' + w.slip, 'soft'));
      if (w.change) box.append(el('p', 'Change: ' + w.change, 'soft'));
      return box;
    }));
  }

  $('bT').onclick = () => { offset = 0; renderToday(); };
  $('bY').onclick = () => { offset = -1; renderToday(); };
  $('saveCheck').onclick = () => {
    const num = (id) => ($(id).value === '' ? null : Number($(id).value));
    const w = { waist: num('waist'), money: num('money'), slip: $('slip').value.trim(), change: $('change').value.trim() };
    const filled = Object.fromEntries(Object.entries(w).filter(([, v]) => v != null && v !== ''));
    if (!Object.keys(filled).length) { note('Fill in at least one box first.'); return; }
    const k = dayKey(new Date());
    state.weeks[k] = { ...state.weeks[k], ...filled }; save(); renderChecks(); note('');
    ['waist', 'money', 'slip', 'change'].forEach((i) => { $(i).value = ''; });
  };
  const fillSettings = () => { $('reason').value = state.settings.reason || ''; $('skill').value = state.settings.skill || ''; };
  $('saveWhy').onclick = () => {
    Object.assign(state.settings, { reason: $('reason').value.trim(), skill: $('skill').value.trim() });
    save(); renderToday(); note('Saved.');
  };
  $('export').onclick = () => {
    const a = el('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(state)], { type: 'application/json' }));
    a.download = 'lock-in-backup-' + dayKey(new Date()) + '.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  $('import').onchange = async (e) => {
    try {
      const data = JSON.parse(await e.target.files[0].text());
      const obj = (v) => v && typeof v === 'object';
      if (!obj(data.days) || !obj(data.weeks) || !obj(data.settings)) throw new Error();
      state = data; await save(); fillSettings(); renderToday(); renderChecks(); note('Backup restored.');
    } catch { note("That file isn't a Lock in backup."); }
  };

  // Tabs
  const route = () => {
    const tab = ['today', 'train', 'progress', 'settings'].includes(location.hash.slice(1)) ? location.hash.slice(1) : 'today';
    document.querySelectorAll('.view').forEach((v) => { v.hidden = v.id !== tab; });
    document.querySelectorAll('nav a').forEach((a) => a.toggleAttribute('aria-current', false));
    document.querySelector(`nav a[href="#${tab}"]`).setAttribute('aria-current', 'page');
    note(''); scrollTo(0, 0);
  };
  addEventListener('hashchange', route);
  document.addEventListener('visibilitychange', async () => { if (!document.hidden) { state = await loadState(); renderToday(); } });

  // Install
  let installEvent;
  addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installEvent = e; $('install').hidden = false; });
  $('install').onclick = async () => { await installEvent.prompt(); $('install').hidden = true; };

  // Reminders
  const times = ['t0', 't1', 't2'], saved = state.settings.hours || [6, 13, 21];
  times.forEach((id, i) => {
    for (let h = 0; h < 24; h++) $(id).add(new Option(String(h).padStart(2, '0') + ':00', h));
    $(id).value = saved[i];
  });
  const canPush = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  const pushUI = (on, text) => {
    $('pushState').textContent = text || (on ? 'Reminders are on for this device.' : 'Reminders are off.');
    $('pushOn').hidden = on; $('pushTest').hidden = !on; $('pushOff').hidden = !on;
  };
  const api = async (path, body) => {
    const r = await fetch(path, body ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) } : undefined);
    if (!r.ok) throw new Error('Server said ' + r.status);
    return r.json();
  };
  const register = (sub) => api('/api/subscribe', { endpoint: sub.endpoint, hours: state.settings.hours || saved, off: Math.round(-new Date().getTimezoneOffset() / 60) });
  const toBytes = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
  const current = async () => (await (await navigator.serviceWorker.ready).pushManager.getSubscription());

  async function turnOn() {
    if ((await Notification.requestPermission()) !== 'granted') return pushUI(false, 'Notifications are blocked. Allow them for this app in your phone settings.');
    const reg = await navigator.serviceWorker.ready;
    const { key } = await api('/api/key');
    const sub = (await reg.pushManager.getSubscription()) || (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: toBytes(key) }));
    await register(sub); pushUI(true);
  }
  $('pushOn').onclick = () => turnOn().catch((e) => pushUI(false, "Couldn't turn reminders on: " + e.message));
  $('pushOff').onclick = async () => {
    try { const sub = await current(); if (sub) { await api('/api/unsubscribe', { endpoint: sub.endpoint }); await sub.unsubscribe(); } pushUI(false); }
    catch (e) { pushUI(true, "Couldn't turn off: " + e.message); }
  };
  $('pushTest').onclick = async () => {
    try { await api('/api/test', { endpoint: (await current()).endpoint }); pushUI(true, 'Test sent. It should appear within a minute.'); }
    catch (e) { pushUI(true, 'Test failed: ' + e.message); }
  };
  times.forEach((id) => { $(id).onchange = async () => {
    state.settings.hours = times.map((t) => Number($(t).value)); save();
    try { const sub = canPush && (await current()); if (sub) { await register(sub); pushUI(true, 'Times updated.'); } }
    catch (e) { pushUI(true, "Couldn't update times: " + e.message); }
  }; });

  renderToday(); renderTrain(); renderChecks(); fillSettings(); route();

  if ('serviceWorker' in navigator) await navigator.serviceWorker.register('/sw.js');
  if (!canPush) { pushUI(false, 'This browser has no notifications. On iPhone, add the app to your Home Screen first.'); $('pushOn').hidden = true; return; }
  const sub = await current();
  pushUI(!!sub && Notification.permission === 'granted');
  if (sub && Notification.permission === 'granted') register(sub).catch(() => {});
})();
