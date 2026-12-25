// Animated stick figures. Each exercise moves between a start pose (a) and an end pose (b).
// Joints: hd head, s shoulder, e elbow, w hand, h hip, k knee, f foot. A "2" suffix is the far limb.
(() => {
  const P = (hd, s, e, w, h, k, f, more = {}) => ({ hd, s, e, w, h, k, f, ...more });
  const chair = 'M20 95H52M23 95V124M49 95V124';
  const push = [P([158,73],[140,80],[141,101],[142,122],[94,95],[62,108],[30,122]), P([160,101],[142,106],[124,108],[142,122],[96,112],[63,117],[30,122])];
  const stand = (w, e) => P([103,11],[101,26],e,w,[100,68],[101,96],[100,124]);
  const lie = (k, f, extra) => P([44,114],[60,118],[82,122],[103,122],[104,119],k,f,extra);
  const F = {
    incline: { a: P([156,44],[140,54],[145,73],[148,94],[101,82],[72,101],[42,122]), b: P([162,66],[146,76],[128,80],[148,94],[105,96],[74,109],[42,122]), prop: 'M140 95H185M145 95V124M180 95V124' },
    knee: { a: P([152,70],[136,80],[139,101],[142,122],[98,109],[68,120],[42,106]), b: P([160,100],[142,106],[124,108],[142,122],[97,116],[68,121],[42,106]) },
    negative: { a: push[0], b: push[1] },
    close: { a: P([156,44],[140,54],[141,74],[143,94],[101,82],[72,101],[42,122]), b: P([160,68],[144,78],[126,88],[143,94],[104,97],[74,109],[42,122]), prop: 'M135 95H185M140 95V124M180 95V124' },
    press: { a: P([103,11],[101,26],[112,42],[115,24],[100,68],[101,96],[100,124]), b: P([91,12],[101,26],[104,5],[106,-2],[100,68],[101,96],[100,124]), bag: true },
    pushup: { a: push[0], b: push[1] },
    decline: { a: P([160,75],[142,80],[143,101],[144,122],[95,86],[66,90],[36,93]), b: P([161,103],[143,106],[124,107],[144,122],[96,101],[66,97],[36,93]), prop: chair },
    diamond: { a: P([158,73],[140,80],[136,101],[132,122],[94,95],[62,108],[30,122]), b: P([160,101],[142,106],[120,112],[132,122],[96,112],[63,117],[30,122]), prop: 'M34 18L46 32L34 46L22 32ZM34 18V46', label: 'hands: diamond' },
    dip: { a: P([80,31],[78,48],[73,69],[78,90],[84,95],[118,94],[140,122]), b: P([75,51],[72,68],[55,80],[78,90],[82,115],[117,104],[140,122]), prop: 'M40 92H78M43 92V124M75 92V124M43 92V48' },
    pike: { a: P([142,101],[130,90],[140,106],[150,122],[92,60],[70,91],[45,122]), b: P([150,114],[137,103],[126,114],[150,122],[96,66],[71,94],[45,122]) },
    curl: { a: stand([105,68],[101,47]), b: stand([116,31],[101,48]), bag: true },
    row: { a: P([134,50],[118,58],[120,80],[121,101],[78,74],[98,98],[90,124],{ e2:[134,72], w2:[142,90] }), b: P([134,50],[118,58],[96,58],[104,78],[78,74],[98,98],[90,124],{ e2:[134,72], w2:[142,90] }), bag: true, prop: 'M134 92H168M137 92V124M165 92V124' },
    towel: { a: stand([121,49],[101,48]), b: stand([122,45],[101,47]), towel: true },
    reverse: { a: lie([106,86],[139,88]), b: P([44,114],[60,118],[82,122],[103,122],[98,103],[74,80],[101,66]) },
    legraise: { a: lie([137,119],[170,119]), b: lie([110,86],[116,53]) },
    bicycle: { a: P([54,92],[66,105],[88,93],[60,87],[104,119],[90,89],[122,93],{ k2:[137,110], f2:[169,105] }), b: P([52,90],[64,104],[76,86],[57,86],[104,119],[137,110],[169,105],{ k2:[90,89], f2:[122,93] }) },
    sidedip: { a: P([56,79],[72,88],[70,121],[92,122],[118,101],[144,111],[170,121],{ e2:[76,66], w2:[80,45] }), b: P([56,85],[72,94],[70,121],[92,122],[118,118],[144,120],[170,121],{ e2:[76,72], w2:[80,51] }) },
    plank: { a: P([160,91],[142,97],[142,121],[165,122],[96,106],[63,114],[30,122]), b: P([160,90],[142,96],[142,121],[165,122],[96,103],[63,113],[30,122]) },
    climber: { a: P([158,73],[140,80],[141,101],[142,122],[94,95],[62,108],[30,122],{ k2:[124,104], f2:[96,116] }), b: P([158,73],[140,80],[141,101],[142,122],[94,95],[124,104],[96,116],{ k2:[62,108], f2:[30,122] }) },
    split: { a: P([102,11],[100,26],[101,47],[103,68],[99,68],[117,95],[124,124],{ k2:[85,96], f2:[68,122] }), b: P([100,35],[98,50],[99,71],[101,92],[98,92],[126,96],[124,124],{ k2:[84,118], f2:[58,118] }) },
  };

  const NS = 'http://www.w3.org/2000/svg';
  const node = (tag, attrs) => { const n = document.createElementNS(NS, tag); for (const k in attrs) n.setAttribute(k, attrs[k]); return n; };
  const live = new Set();

  window.figure = (id, title) => {
    const d = F[id]; if (!d) return null;
    const svg = node('svg', { viewBox: '0 -12 200 144', class: 'fig', role: 'img', 'aria-label': title + ' movement' });
    svg.append(node('path', { d: 'M8 126H192', class: 'floor' }));
    if (d.prop) svg.append(node('path', { d: d.prop, class: 'prop' }));
    if (d.label) { const t = node('text', { x: 44, y: 60, class: 'lbl', 'text-anchor': 'middle' }); t.textContent = d.label; svg.append(t); }
    const far = node('path', { class: 'far' }), body = node('path', { class: 'body' }), head = node('circle', { r: 10, class: 'head' });
    const extra = node('path', { class: 'gear' });
    const halo = node('path', { class: 'halo' }), arm = node('path', { class: 'body' });
    svg.append(far, body, head, halo, arm, extra);
    const draw = (t) => {
      const q = {};
      for (const k in d.a) q[k] = d.a[k].map((v, i) => v + (d.b[k][i] - v) * t);
      const L = (...j) => 'M' + j.map((n) => q[n].join(' ')).join('L');
      body.setAttribute('d', L('s', 'h', 'k', 'f'));
      arm.setAttribute('d', L('s', 'e', 'w')); halo.setAttribute('d', L('e', 'w'));
      far.setAttribute('d', (q.k2 ? L('h', 'k2', 'f2') : '') + (q.e2 ? L('s', 'e2', 'w2') : ''));
      head.setAttribute('cx', q.hd[0]); head.setAttribute('cy', q.hd[1]);
      const [x, y] = q.w;
      if (d.bag) extra.setAttribute('d', `M${x - 9} ${y + 3}h18v17h-18zM${x - 4} ${y + 3}v-4h8v4`);
      if (d.towel) extra.setAttribute('d', `M${x} ${y}L103 125H92`);
    };
    draw(0);
    live.add({ svg, draw });
    return svg;
  };

  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let phase = 0;
  function frame(ms) {
    phase = still.matches ? (Math.floor(ms / 1600) % 2) : (1 - Math.cos((ms / 2600) * Math.PI * 2)) / 2;
    for (const f of live) {
      if (!f.svg.isConnected) { if (f.seen) live.delete(f); continue; }
      f.seen = true;
      if (f.svg.getClientRects().length) f.draw(phase);
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  // Front and back body outline with the worked muscles filled in.
  const base = (x) => `<g transform="translate(${x} 0)" class="skin"><circle cx="30" cy="10" r="8"/><path d="M19 21h22l5 6-4 34-3 9H21l-3-9-4-34z"/><path d="M13 27l-5 24-4 24h7l5-23 4-20zM47 27l5 24 4 24h-7l-5-23-4-20z"/><path d="M21 72h8l-1 34-2 24h-7l1-26zM31 72h8l1 32 1 26h-7l-2-24z"/></g>`;
  const parts = {
    chest: '<path d="M19 27h10v11q-7 3-11-2zM31 27h10l1 9q-4 5-11 2z"/>',
    shoulders: '<path d="M19 21l-6 6-1 8 7-6zM41 21l6 6 1 8-7-6z"/>',
    biceps: '<path d="M13 34l-3 15 5 2 3-17zM47 34l3 15-5 2-3-17z"/>',
    abs: '<path d="M25 40h10v27l-5 4-5-4z"/>',
    obliques: '<path d="M19 41l5 2v22l-3 3zM41 41l-5 2v22l3 3z"/>',
    legs: '<path d="M21 74h8l-1 28h-7zM31 74h8l0 28h-7z"/>',
    back: '<path d="M90 24h22l1 16-7 18h-10l-7-18z"/>',
    triceps: '<path d="M83 32l-4 18 5 2 3-18zM119 32l4 18-5 2-3-18z"/>',
  };
  window.muscleMap = (list) => {
    const wrap = document.createElement('div');
    wrap.innerHTML = `<svg viewBox="0 0 132 132" class="map" role="img" aria-label="Works ${list.join(', ')}">${base(0)}${base(71)}<g class="hit">${list.map((m) => parts[m] || '').join('')}</g></svg>`;
    return wrap.firstChild;
  };
})();
