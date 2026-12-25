(async () => {
  const $ = (id) => document.getElementById(id);
  const el = (tag, text, cls) => { const e = document.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; return e; };
  const add = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
  const IDS = ['train', 'walk', 'food', 'sleep'];
  const TESTS = [['floor', 'Full push-ups', ''], ['inc', 'Incline push-ups', ''], ['hold', 'Plank', ' sec'], ['curls', 'Backpack curls', ''], ['waist', 'Waist', ' cm']];
  const TEST_DAYS = [1, 5, 10, 15, 20, 25, 30];
  const note = (t) => { $('note').textContent = t; };

  let state;
  try { state = await loadState(); } catch { note('This browser is blocking storage, so nothing can be saved. Try normal (not private) mode.'); return; }
  navigator.storage?.persist?.();
  const save = () => saveState(state).catch(() => note("That didn't save. Try again."));

  let offset = 0, planDay = new Date().getDay();
  state.tests ||= {}; state.photos ||= {};
  const parseKey = (k) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
  const dayNo = (d) => (state.settings.start ? Math.round((add(d, 0) - parseKey(state.settings.start)) / 864e5) + 1 : 0);
  const lastTest = (field) => Object.keys(state.tests).sort().reverse().map((k) => state.tests[k][field]).find((v) => v != null);
  const plan = (dow) => planFor(dow, dayNo(new Date()), lastTest('floor') ?? 2);

  const meta = (id, d) => ({
    train: [d.getDay() === 0 ? 'Rest day' : 'Train: ' + plan(d.getDay()).n, d.getDay() === 0 ? 'Recover. Muscle grows on rest days too.' : 'Do the full session, about 30 minutes.', d.getDay() === 0 ? 'Rest.' : '1 set of every exercise.'],
    walk: ['Walk', '30 minutes, brisk.', '15 minutes.'],
    food: ['Eat to lose the belly', 'Protein at every meal (eggs, beans, ndengu, chicken, milk), vegetables twice, no soda or sugary juice.', 'No soda or sugary drinks.'],
    sleep: ['Sleep (last night)', '7 hours or more.', '6 hours.'],
  })[id];

  const status = (k) => {
    const t = state.days[k] || {}, n = IDS.filter((i) => t[i]).length;
    if (!n) return 'none';
    if (n < IDS.length) return 'part';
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
    const n = dayNo(today);
    $('left').textContent = n ? Math.min(n, 30) : '–';
    $('leftLbl').textContent = n ? 'of 30 days' : 'not started';
    $('streak').textContent = streak();
    $('why').textContent = state.settings.reason || (n ? PHASES[phaseFor(n)] : 'Do your first test to start Day 1.');
    const tested = Object.keys(state.tests).map((k) => dayNo(parseKey(k)));
    const due = !n ? 1 : TEST_DAYS.filter((t) => t <= n).pop();
    $('due').hidden = !!n && tested.some((t) => t >= due);
    $('due').textContent = n ? 'Test day is due. See how far you have come.' : 'Start here: do your Day 1 test.';
    $('dayTitle').textContent = d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
    $('count').textContent = IDS.filter((i) => t[i]).length + ' of 4 ticked. Low on motivation? Minimum on all four still counts.';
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
    const start = state.settings.start ? parseKey(state.settings.start) : today;
    let kept = 0;
    for (let i = 0; i < 30; i++) {
      const x = add(start, i), xk = dayKey(x);
      let s = state.settings.start ? status(xk) : 'none';
      if (s === 'none' && state.settings.start && x < today) s = 'miss';
      if (s === 'full' || s === 'held') kept++;
      g.append(el('i', null, s + (xk === dayKey(today) ? ' now' : '')));
    }
    g.setAttribute('aria-label', kept + ' of 30 days completed');
  }

  function renderTrain() {
    const session = plan(planDay);
    $('days').replaceChildren(...[1, 2, 3, 4, 5, 6, 0].map((i) => {
      const b = el('button', ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][i]);
      b.setAttribute('aria-pressed', i === planDay); b.onclick = () => { planDay = i; renderTrain(); };
      return b;
    }));
    $('planTitle').textContent = session.n;
    $('planHint').textContent = planDay === 0 ? 'No training. Take your walk and rest.' : 'Warm up 3 minutes: arm circles and marching on the spot. Rest 60 to 90 seconds between sets. Stop each set 1 rep before your form breaks. Fewer reps than shown is fine. Just beat it next time.';
    $('cards').replaceChildren(...session.x.map(([id, sets], n) => {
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

  function renderProgress() {
    const keys = Object.keys(state.tests).sort();
    const rows = TESTS.map(([f, label, unit]) => {
      const pts = keys.filter((k) => state.tests[k][f] != null).map((k) => [k, state.tests[k][f]]);
      if (!pts.length) return null;
      const box = el('div', null, 'log'), a = pts[0][1], b = pts[pts.length - 1][1], diff = Math.round((b - a) * 10) / 10;
      const better = f === 'waist' ? diff < 0 : diff > 0;
      box.append(el('h3', label + ': ' + b + unit), el('p', pts.length < 2 ? 'Starting point. Next test shows the change.' : 'Started at ' + a + unit + (diff ? ', ' + (diff > 0 ? '+' : '') + diff + unit : ', no change yet'), better ? 'up' : 'soft'));
      const max = Math.max(...pts.map((p) => p[1]), 1), bars = el('div', null, 'bars');
      for (const [k, v] of pts) { const c = el('div'), bar = el('i'); bar.style.height = Math.max(4, (v / max) * 60) + 'px'; c.append(el('span', v), bar, el('span', 'D' + Math.max(1, dayNo(parseKey(k))))); bars.append(c); }
      box.append(bars); return box;
    }).filter(Boolean);
    $('results').replaceChildren(...(rows.length ? rows : [el('p', 'Nothing yet. Save your first test below.', 'soft')]));

    $('photos').replaceChildren(...['front', 'side'].map((view) => {
      const ks = Object.keys(state.photos).sort().filter((k) => state.photos[k][view]);
      if (!ks.length) return null;
      const row = el('div', null, 'pair');
      for (const k of ks.length > 1 ? [ks[0], ks[ks.length - 1]] : ks) {
        const fig = el('figure'), img = el('img'); img.src = state.photos[k][view]; img.alt = view + ' photo';
        fig.append(img, el('figcaption', view + ', ' + parseKey(k).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }))); row.append(fig);
      }
      return row;
    }).filter(Boolean));
  }

  for (const view of ['front', 'side']) $(view).onchange = async (e) => {
    try {
      const img = await createImageBitmap(e.target.files[0]), s = Math.min(1, 700 / Math.max(img.width, img.height));
      const c = document.createElement('canvas'); c.width = img.width * s; c.height = img.height * s;
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      const k = dayKey(new Date());
      state.photos[k] = { ...state.photos[k], [view]: c.toDataURL('image/jpeg', 0.8) };
      await save(); renderProgress(); note('Photo saved.');
    } catch { note("Couldn't read that photo."); }
    e.target.value = '';
  };

  $('bT').onclick = () => { offset = 0; renderToday(); };
  $('bY').onclick = () => { offset = -1; renderToday(); };
  $('saveTest').onclick = () => {
    const filled = Object.fromEntries(TESTS.filter(([f]) => $(f).value !== '').map(([f]) => [f, Math.max(0, Number($(f).value))]));
    if (!Object.keys(filled).length) { note('Fill in at least one box first.'); return; }
    const k = dayKey(new Date());
    state.settings.start ||= k;
    state.tests[k] = { ...state.tests[k], ...filled }; save();
    TESTS.forEach(([f]) => { $(f).value = ''; });
    renderToday(); renderTrain(); renderProgress(); note('Saved.'); scrollTo(0, 0);
  };
  const fillSettings = () => { $('reason').value = state.settings.reason || ''; };
  $('saveWhy').onclick = () => {
    state.settings.reason = $('reason').value.trim();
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
      state = data; state.tests ||= {}; state.photos ||= {}; await save(); fillSettings(); renderToday(); renderTrain(); renderProgress(); note('Backup restored.');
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

  renderToday(); renderTrain(); renderProgress(); fillSettings(); route();

  if ('serviceWorker' in navigator) await navigator.serviceWorker.register('/sw.js');
  if (!canPush) { pushUI(false, 'This browser has no notifications. On iPhone, add the app to your Home Screen first.'); $('pushOn').hidden = true; return; }
  const sub = await current();
  pushUI(!!sub && Notification.permission === 'granted');
  if (sub && Notification.permission === 'granted') register(sub).catch(() => {});
})();
