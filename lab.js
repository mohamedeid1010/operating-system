// Hands-on missions for lectures 7 and 8.
// Lecture 7: you are the scheduler and choose whose line runs next. Lecture 8: you are the MMU.
const iso = n => '\u2066' + n + '\u2069', en = t => '<bdi dir="ltr">' + t + '</bdi>';
const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1)), any = a => a[rnd(0, a.length - 1)];
const mixed = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = rnd(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const num = n => n.toLocaleString('en-US');

/* ---- code races. A line is [text, run, 'cs'?]; run returns false = stuck here, a number = jump there ---- */
const spin = c => v => c(v) ? false : undefined, CS = ['critical section', () => {}, 'cs'];
const take = s => v => { if (v[s] <= 0) return false; v[s]--; }, give = s => v => { v[s]++; };
const both = s => s.pc.every((p, i) => s.prog[i][p] && s.prog[i][p][2]);
const inside = (s, i) => !!(s.prog[i][s.pc[i]] && s.prog[i][s.pc[i]][2]);
const peter = (i, j) => [[`flag[${i}] = true;`, v => { v['flag[' + i + ']'] = true; }], [`turn = ${j};`, v => { v.turn = j; }], [`while (flag[${j}] && turn == ${j});`, spin(v => v['flag[' + j + ']'] && v.turn === j)], CS, [`flag[${i}] = false;`, v => { v['flag[' + i + ']'] = false; }], ['remainder section', () => 0]];
const RACE = {
  count: {
    who: ['Producer', 'Consumer'], vars: { counter: 5 }, room: false,
    code: [[['r1 = counter', v => { v.r1 = v.counter; }], ['r1 = r1 + 1', v => { v.r1++; }], ['counter = r1', v => { v.counter = v.r1; }]],
      [['r2 = counter', v => { v.r2 = v.counter; }], ['r2 = r2 - 1', v => { v.r2--; }], ['counter = r2', v => { v.counter = v.r2; }]]],
    check: s => s.pc.every(p => p === 3) && (s.v.counter !== 5 ? { win: `زوّدنا 1 ونقّصنا 1، والمفروض 5، بس طلعت ${iso(s.v.counter)}. دي race condition.` } : { end: 'طلعت 5، يعني صح. ابدأ من الأول واخلط السطور: واحد يقرا قبل ما التاني يكتب.' }),
    solve: [0, 1, 0, 1, 0, 1]
  },
  turn: {
    who: ['P0', 'P1'], vars: { turn: 0 }, room: true, start: [0, 3],
    code: [0, 1].map(i => [[`while (turn == ${1 - i});`, spin(v => v.turn === 1 - i)], CS, [`turn = ${1 - i};`, v => { v.turn = 1 - i; }], ['remainder section', () => 0]]),
    check: s => [0, 1].some(i => s.stuck[i] && s.pc[1 - i] === 3) && { win: 'الأوضة فاضية، والتاني مش عايز يدخل أصلًا، وبرضه ده واقف مستني. يعني Progress مش متحقق.' },
    solve: [0, 0, 0, 0, 0]
  },
  peterson: {
    who: ['P0', 'P1'], vars: { 'flag[0]': false, 'flag[1]': false, turn: 0 }, room: true, code: [peter(0, 1), peter(1, 0)],
    check: s => [0, 1].some(i => s.stuck[i] && inside(s, 1 - i)) && { win: 'واحد جوه والتاني واقف على الباب. جرّب أي ترتيب، مش هيدخلوا سوا أبدًا: Mutual exclusion.' },
    solve: [0, 0, 1, 1, 0, 1]
  },
  reorder: {
    who: ['P0', 'P1'], vars: { 'flag[0]': false, 'flag[1]': false, turn: 0 }, room: true,
    code: [0, 1].map(i => { const p = peter(i, 1 - i); return [p[1], p[0], ...p.slice(2)]; }),
    check: s => both(s) && { win: 'الاتنين جوه مع بعض! سطرين اتبدّلوا بس، وPeterson وقع. العلاج: Memory barrier.' },
    solve: [0, 1, 1, 1, 0, 0]
  },
  tas: {
    who: ['P0', 'P1'], vars: { lock: false }, room: true,
    code: [0, 1].map(() => [['while (test_and_set(&lock));', v => { const old = v.lock; v.lock = true; return old ? false : undefined; }], CS, ['lock = false;', v => { v.lock = false; }], ['remainder section', () => 0]]),
    check: s => { [0, 1].forEach(i => { if (s.stuck[i]) s.spun[i] = true; }); return [0, 1].some(i => s.spun[i] && inside(s, i)) && { win: 'اللي كان بيلف دخل أول ما القفل بقى false. اللف ده اسمه Busy waiting.' }; },
    solve: [0, 1, 1, 0, 0, 1]
  },
  order: {
    who: ['P1', 'P2'], vars: { synch: 0 }, room: false,
    code: [[['S1;', () => {}], ['signal(synch);', give('synch')]], [['wait(synch);', take('synch')], ['S2;', () => {}]]],
    check: s => { if (s.stuck[1]) s.spun[1] = true; return s.pc.every(p => p === 2) && (s.spun[1] ? { win: 'P2 وقف لحد ما P1 خلّص S1 وعمل signal. الصفر هو اللي فرض الترتيب.' } : { end: 'الترتيب طلع صح، بس ما اختبرتوش. ابدأ من الأول ودوس P2 قبل P1.' }); },
    solve: [1, 0, 0, 1, 1]
  },
  dead: {
    who: ['P0', 'P1'], vars: { S: 1, Q: 1 }, room: false,
    code: [['S', 'Q'], ['Q', 'S']].map(([a, b]) => [[`wait(${a});`, take(a)], [`wait(${b});`, take(b)], ['use both', () => {}], [`signal(${a});`, give(a)], [`signal(${b});`, give(b)]]),
    check: s => s.stuck[0] && s.stuck[1] ? { win: 'كل واحد ماسك حاجة ومستني اللي في إيد التاني، ومحدش هيسيب. Deadlock.' } : s.pc.every(p => p === 5) && { end: 'الاتنين خلّصوا بسلام. ابدأ من الأول، وخلّي كل واحد يمسك حاجة واحدة بس.' },
    solve: [0, 1, 0, 1]
  }
};
function raceState(c) { return { v: { ...c.vars }, pc: [...(c.start || [0, 0])], stuck: [false, false], spun: [false, false], prog: c.code }; }
function raceStep(c, s, i) {                       // one line of process i; returns what check() says
  const line = c.code[i][s.pc[i]]; if (!line) return null;
  const r = line[1](s.v);
  s.stuck[i] = r === false; s.last = [i, line[0], r === false];
  if (r !== false) s.pc[i] = typeof r === 'number' ? r : s.pc[i] + 1;
  return c.check(s) || null;
}
function race(box, c, done, slip) {
  let s, over, timer, used = false;
  function draw(m) {
    const room = c.room ? `<div class="lb-room${both(s) ? ' bad' : ''}"><b lang="en" dir="ltr">critical section</b><span>${c.who.map((w, i) => inside(s, i) ? `<i class="p${i}">${w}</i>` : '').join('') || 'فاضية'}</span></div>` : '';
    const L = s.last, msg = m ? m.win || m.end : L ? (L[2] ? `${en(c.who[L[0]])} واقف عند ${en(L[1])}` : `${en(c.who[L[0]])} نفّذ ${en(L[1])}`) : 'دوس على اللي عايزه ينفّذ السطر الجاي.';
    box.innerHTML = `<div class="lb-vars" dir="ltr">${Object.entries(s.v).map(([k, v]) => `<span><small>${k}</small><b>${v}</b></span>`).join('')}</div>${room}
<div class="lb-cols" dir="ltr">${c.who.map((w, i) => `<div class="p${i}${s.stuck[i] ? ' stuck' : ''}"><h4>${w}</h4><ol>${c.code[i].map((l, k) => `<li class="${k === s.pc[i] ? 'on' : ''}"><code>${l[0].replace(/&/g, '&amp;')}</code></li>`).join('')}</ol><button type="button" class="lb-b" data-i="${i}"${over || !c.code[i][s.pc[i]] ? ' disabled' : ''}>${!c.code[i][s.pc[i]] ? 'Done' : 'Run ' + w}</button></div>`).join('')}</div>
<p class="lb-msg${m ? m.win ? ' ok' : ' no' : ''}" aria-live="polite">${msg}</p><div class="lb-tools"><button type="button" data-a="again">من الأول</button><button type="button" data-a="show">وريني الحل</button></div>`;
  }
  function start() { clearInterval(timer); s = raceState(c); over = false; draw(); }
  function step(i) { const m = raceStep(c, s, i); over = !!m; draw(m); if (m && m.win) done(); }
  box.onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.a === 'again') { start(); box.querySelector('.lb-b').focus({ preventScroll: true }); return; }
    if (b.dataset.a === 'show') { if (!used) { used = true; slip(); } start(); let k = 0; timer = setInterval(() => { if (k >= c.solve.length || over) return clearInterval(timer); step(c.solve[k++]); }, 750); return; }
    clearInterval(timer); const i = b.dataset.i; step(+i); const n = box.querySelector(`[data-i="${i}"]`); if (n && !n.disabled) n.focus({ preventScroll: true });
  };
  start();
}

/* ---- semaphore with a waiting queue ---- */
function semLab(box, done, slip) {
  let S, inn, q, low, used = false, timer;
  const P = ['P1', 'P2', 'P3'];
  function draw(msg, c) {
    box.innerHTML = `<div class="lb-sem"><div class="lb-vars" dir="ltr"><span class="big"><small>S</small><b>${S}</b></span></div><div class="lb-room"><b lang="en" dir="ltr">critical section</b><span>${inn ? `<i class="p0">${inn}</i>` : 'فاضية'}</span></div><div class="lb-room q"><b lang="en" dir="ltr">waiting queue</b><span dir="ltr">${q.map(p => `<i class="p1">${p}</i>`).join('') || 'empty'}</span></div></div>
<div class="lb-row" dir="ltr">${P.map(p => `<button type="button" class="lb-b" data-p="${p}"${p === inn || q.includes(p) ? ' disabled' : ''}>${p}: wait(S)</button>`).join('')}<button type="button" class="lb-b alt" data-p="sig"${inn ? '' : ' disabled'}>${inn ? inn + ': ' : ''}signal(S)</button></div>
<p class="lb-msg${c || ''}" aria-live="polite">${msg}</p><div class="lb-tools"><button type="button" data-a="again">من الأول</button><button type="button" data-a="show">وريني الحل</button></div>`;
  }
  function start() { clearInterval(timer); S = 1; inn = ''; q = []; low = false; draw('S بدأت بـ 1، يعني مكان واحد فاضي.'); }
  function act(p) {
    let m;
    if (p === 'sig') {
      const out = inn; S++; inn = '';
      if (S <= 0) { inn = q.shift(); m = `${en(out)} خرج، وعمل ${en('wakeup(' + inn + ')')}. S بقت ${iso(S)}.`; } else m = `${en(out)} خرج ومفيش حد نايم. S بقت ${iso(S)}.`;
      if (low && S === 1) { draw('نزلت لـ ' + iso(-2) + ' ورجعت 1. القاعدة: لو S بالسالب، الرقم من غير السالب = عدد اللي نايمين في الـ queue.', ' ok'); return done(); }
    } else {
      S--; if (S < 0) { q.push(p); m = `S بقت ${iso(S)}، أقل من صفر، فـ ${en(p)} عمل ${en('block()')} ونام. النايمين: ${iso(q.length)}.`; } else { inn = p; m = `S بقت ${iso(S)}، و${en(p)} دخل.`; }
      if (S === -2) { low = true; m += ' كده تمام، صحّيهم كلهم بـ signal.'; }
    }
    draw(m);
  }
  box.onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.a === 'again') return start();
    if (b.dataset.a === 'show') { if (!used) { used = true; slip(); } start(); const k = ['P1', 'P2', 'P3', 'sig', 'sig', 'sig']; timer = setInterval(() => { act(k.shift()); if (!k.length) clearInterval(timer); }, 900); return; }
    clearInterval(timer); act(b.dataset.p);
  };
  start();
}

/* ---- rounds: a fresh random problem each time; a wrong one is explained, then replaced ---- */
function rounds(box, n, make, done, slip) {
  let k = 0, r, closed;
  function draw() {
    r = make(k); closed = false;
    box.innerHTML = `<div class="lb-dots" role="img" aria-label="${k} من ${n}">${Array.from({ length: n }, (_, i) => `<i class="${i < k ? 'on' : ''}"></i>`).join('')}</div><p class="lb-q">${r.q}</p><div class="lb-view">${r.view || ''}</div>${r.opts ? `<div class="lb-row" dir="ltr">${(r.keep ? r.opts : mixed(r.opts)).map(o => `<button type="button" class="lb-b" data-v="${o}">${o}</button>`).join('')}</div>` : ''}<p class="lb-msg" aria-live="polite"></p><div class="lb-tools"></div>`;
    if (r.init) r.init(box);
  }
  function answer(v, b) {
    const ok = String(v) === String(r.ok), m = box.querySelector('.lb-msg'); closed = true;
    if (b) b.classList.add(ok ? 'good' : 'bad');
    box.querySelectorAll('[data-v]').forEach(x => { x.disabled = true; if (x.dataset.v === String(r.ok)) x.classList.add('good'); });
    m.className = 'lb-msg ' + (ok ? 'ok' : 'no'); m.innerHTML = (ok ? 'صح. ' : 'لأ. ') + r.why;
    if (ok) k++; else slip();
    box.querySelectorAll('.lb-dots i').forEach((d, i) => d.classList.toggle('on', i < k));
    const end = k >= n; box.querySelector('.lb-tools').innerHTML = `<button type="button" class="go" data-a="next">${end ? 'العب تاني' : ok ? 'اللي بعدها' : 'هات واحدة غيرها'}</button>`;
    if (end) done();
  }
  box.onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.a === 'next') { if (k >= n) k = 0; draw(); const f = box.querySelector('.lb-view button, .lb-row button, input'); if (f) f.focus({ preventScroll: true }); return; }
    if (closed) return;
    if (b.dataset.a === 'check') return answer(r.value(box));
    if (r.tap && 't' in b.dataset) { const a = r.tap(b, box); if (a !== undefined) answer(a, b); return; }
    if ('v' in b.dataset) answer(b.dataset.v, b);
  };
  draw();
}
const regs = o => `<div class="lb-vars" dir="ltr">${Object.entries(o).map(([k, v]) => `<span><small>${k}</small><b>${v}</b></span>`).join('')}</div>`;
const LOG = { 512: 9, 1024: 10, 2048: 11, 4096: 12, 8192: 13 }, KB = b => b < 1024 ? b + ' bytes' : b / 1024 + ' KB';

const MAKE = {
  base(k) {
    const b = k ? rnd(100, 500) * 1000 : 300040, l = k ? rnd(40, 200) * 1000 : 120900, top = b + l;
    const a = k === 1 ? top : any([b, rnd(b + 1, top - 1), rnd(b + 1, top - 1), rnd(top + 1, top + 50000), rnd(b - 60000, b - 1), top]), ok = a >= b && a < top;
    const pos = Math.max(3, Math.min(97, 20 + (a - b) / l * 60));
    return { q: `الـ CPU طالب العنوان ${en(num(a))}. تعدّيه ولا لأ؟`, keep: 1, view: regs({ base: num(b), limit: num(l), 'base + limit': num(top) }) + (k ? '' : `<div class="lb-strip" dir="ltr"><i></i><b style="left:${pos}%"></b></div>`), opts: ['allow', 'trap'], ok: ok ? 'allow' : 'trap',
      why: ok ? `${en(num(b) + ' ≤ ' + num(a) + ' &lt; ' + num(top))}` : a < b ? 'العنوان أقل من base.' : a === top ? `لازم يبقى أقل من ${en('base + limit')}، مش بيساويه.` : `العنوان أكبر من ${en('base + limit')}.` };
  },
  reloc(k) {
    const R = k ? rnd(10, 90) * 1000 : 14000, L = k ? rnd(4, 20) * 100 : 1000, bad = k === 1, a = k ? bad ? L + rnd(0, 300) : rnd(20, L - 1) : 346;
    return { q: `الـ CPU ولّد logical address = ${en(a)}. هيوصل الـ memory كام؟`, view: regs({ 'limit register': L, 'relocation register': R }), opts: [String(R + a), 'trap: addressing error', String(R - a), String(L + a) === String(R + a) ? String(a) : String(L + a)], ok: bad ? 'trap: addressing error' : String(R + a),
      why: bad ? `${en(a + ' ≥ ' + L)}، فالـ limit register وقّفه قبل الجمع.` : `${en(a + ' &lt; ' + L)}، وبعدين ${en(R + ' + ' + a + ' = ' + (R + a))}` };
  },
  fit(k) {
    const A = ['First-fit', 'Best-fit', 'Worst-fit'][k % 3]; let h, n, f;
    do { h = k ? Array.from({ length: 5 }, () => rnd(1, 9) * 50 + rnd(0, 4) * 10) : [100, 500, 200, 300, 600]; n = k ? rnd(8, 30) * 10 + 2 : 212; f = h.filter(x => x >= n); } while (new Set(h).size < 5 || f.length < 3 || f[0] === Math.min(...f) || f[0] === Math.max(...f));
    const ok = k % 3 === 0 ? f[0] : k % 3 === 1 ? Math.min(...f) : Math.max(...f);
    return { q: `process محتاجة ${en(n + ' KB')}. اختار الـ hole بطريقة ${en(A)}.`, ok, tap: b => b.dataset.t, view: `<div class="lb-holes" dir="ltr">${h.map(x => `<button type="button" data-t="${x}" data-v="${x}"><i style="height:${Math.round(x / 6)}px"></i><b>${x} KB</b></button>`).join('')}</div>`,
      why: [`أول hole يكفّي هو ${en(ok + ' KB')}.`, `أصغر hole يكفّي هو ${en(ok + ' KB')}، والباقي ${en(ok - n + ' KB')} بس.`, `أكبر hole هو ${en(ok + ' KB')}، والباقي ${en(ok - n + ' KB')}.`][k % 3] };
  },
  bits(k) {
    const m = k ? any([16, 24, 32]) : 32, size = k ? any([512, 1024, 2048, 8192]) : 4096, n = LOG[size];
    return { q: `العنوان ${en(m + ' bits')} والـ page size = ${en(KB(size))}. اسحب الخط لحد ما الـ offset يبقى صح.`, ok: n, value: b => b.querySelector('input').value,
      view: `<div class="lb-split" dir="ltr"><div class="lb-bar"><b class="p"></b><b class="d"></b></div><input type="range" min="4" max="15" value="6" aria-label="Page offset bits" dir="rtl"></div><div class="lb-row"><button type="button" class="lb-b" data-a="check">صحّح</button></div>`,
      init(b) { const i = b.querySelector('input'), p = b.querySelector('.p'), d = b.querySelector('.d'), f = () => { p.style.width = (m - i.value) / m * 100 + '%'; p.textContent = 'p = ' + (m - i.value); d.textContent = 'd = ' + i.value; }; i.oninput = f; f(); },
      why: `${en(size + ' = 2<sup>' + n + '</sup>')}، يعني ${en('offset = ' + n)} و${en('page number = ' + m + ' − ' + n + ' = ' + (m - n))}` };
  },
  page(k) {
    const T = k ? mixed([0, 1, 2, 3, 4, 5, 6, 7]).slice(0, 4) : [5, 6, 1, 2], a = k ? rnd(0, 15) : 13, p = a >> 2, d = a & 3, f = T[p], L = 'abcdefghijklmnop', mem = Array(32).fill(''); T.forEach((x, i) => { for (let j = 0; j < 4; j++) mem[x * 4 + j] = L[i * 4 + j]; });
    let st = 0;
    const ask = ['<b>1.</b> هو في أنهي page؟ دوس على صفها في الـ page table.', '<b>2.</b> روح للـ frame ده في الـ physical memory.', '<b>3.</b> دوس على الـ byte بتاعه جوه الـ frame.'];
    return { q: `الـ CPU عايز logical address ${en('<strong>' + a + '</strong>')} (page size = ${en('4 bytes')}).<br><span class="lb-ask">${ask[0]}</span>`, ok: 'done',
      view: `<div class="lb-page" dir="ltr"><div><h4>page table</h4><div class="pt">${T.map((x, i) => `<button type="button" data-t="p${i}"><small>${i}</small>${x}</button>`).join('')}</div></div><div><h4>physical memory</h4><div class="pm">${Array.from({ length: 8 }, (_, i) => `<div class="fr"><button type="button" class="fn" data-t="f${i}" aria-label="frame ${i}">${i}</button>${[0, 1, 2, 3].map(j => `<button type="button" class="by" data-t="b${i * 4 + j}" aria-label="byte ${i * 4 + j}" disabled>${mem[i * 4 + j] || '·'}</button>`).join('')}</div>`).join('')}</div></div></div>`,
      tap(b, box) {
        const t = b.dataset.t, want = ['p' + p, 'f' + f, 'b' + (f * 4 + d)][st];
        if (t !== want) { b.classList.add('bad'); return 'x'; }
        b.classList.add('good'); st++;
        if (st === 2) b.parentElement.querySelectorAll('.by').forEach(x => { x.disabled = false; });
        if (st === 3) return 'done';
        box.querySelector('.lb-ask').innerHTML = ask[st];
      },
      why: `${en(a + ' ÷ 4')}: page ${iso(p)} والباقي offset ${iso(d)}. الـ page دي في frame ${iso(f)}. العنوان = ${en(f + ' × 4 + ' + d + ' = ' + (f * 4 + d))}` };
  },
  frag(k) {
    const o = MAKE.frag, first = k < 2; if (k % 2 === 0 || !o.now) { const g = first ? 2048 : any([1024, 2048, 4096]), full = first ? 35 : rnd(5, 40), rem = first ? 1086 : rnd(100, g - 100); o.now = { g, full, rem, s: full * g + rem }; }
    const { g, full, rem, s } = o.now, v = regs({ 'page size': num(g), 'process size': num(s) });
    return k % 2 ? { q: 'كام byte ضايع جوه آخر frame؟ (internal fragmentation)', view: v + `<div class="lb-fill" dir="ltr"><i style="width:${rem / g * 100}%"></i><b>${num(rem)} used</b></div>`, opts: [num(g - rem), num(rem), num(g), num(g - rem + 100)].filter((x, i, a) => a.indexOf(x) === i), ok: num(g - rem), why: en(`${num(g)} − ${num(rem)} = ${num(g - rem)} bytes`) }
      : { q: 'محتاجة كام frame؟', view: v, opts: [full, full + 1, full + 2].map(String), ok: full + 1, why: `${en(`${num(s)} = ${full} × ${num(g)} + ${num(rem)}`)}. الباقي محتاج frame كامل لوحده، فالمجموع ${iso(full + 1)}.` };
  },
  tlb(k) {
    const o = MAKE.tlb; if (!k || !o.t) o.t = [[7, 3], [2, 5]];
    const t = o.t, hit = k === 0 ? false : k === 1 ? true : Math.random() < 0.5, had = t.map(x => x[0]);
    let p = hit ? (k === 1 ? t[t.length - 1][0] : any(had)) : any([0, 1, 2, 3, 4, 5, 6, 7, 8, 9].filter(x => !had.includes(x)));
    const view = `<table class="lb-tlb" dir="ltr"><caption>TLB</caption><tr><th>Page #</th><th>Frame #</th></tr>${t.map(x => `<tr><td>${x[0]}</td><td>${x[1]}</td></tr>`).join('')}</table>`;
    if (!hit) { const f = any([1, 4, 6, 8, 9].filter(x => !t.some(y => y[1] === x))); o.t = [...t, [p, f]].slice(-3); }
    return { q: `الـ CPU عايز page ${en('<strong>' + p + '</strong>')}. يحصل إيه؟`, view, opts: ['TLB hit: 10 ns', 'TLB miss: 20 ns'], keep: 1, ok: hit ? 'TLB hit: 10 ns' : 'TLB miss: 20 ns',
      why: hit ? 'رقمها في الـ TLB، فناخد الـ frame ونروح على طول: memory access واحد.' : 'مش مكتوبة. نروح للـ page table وبعدين للداتا: 2 memory accesses، وتتكتب في الـ TLB للمرة الجاية.' };
  },
  eat(k) {
    const m = k < 2 ? 10 : any([20, 50, 100]), h = k === 0 ? 80 : k === 1 ? 99 : any([60, 70, 75, 85, 90, 95]), E = x => +((x * m + (100 - x) * 2 * m) / 100).toFixed(2);
    return { q: `الـ memory access = ${en(m + ' ns')}. حرّك الـ hit ratio لحد ما الـ EAT يبقى ${en('<strong>' + E(h) + ' ns</strong>')}.`, ok: h, value: b => b.querySelector('input').value,
      view: `<div class="lb-eat" dir="ltr"><output></output><input type="range" min="0" max="100" value="50" aria-label="Hit ratio percent"></div><div class="lb-row"><button type="button" class="lb-b" data-a="check">صحّح</button></div>`,
      init(b) { const i = b.querySelector('input'), o = b.querySelector('output'), f = () => { o.innerHTML = `<b>hit ratio ${i.value}%</b> EAT = ${(i.value / 100).toFixed(2)} × ${m} + ${((100 - i.value) / 100).toFixed(2)} × ${2 * m} = ?`; }; i.oninput = f; f(); },
      why: en(`${(h / 100).toFixed(2)} × ${m} + ${((100 - h) / 100).toFixed(2)} × ${2 * m} = ${E(h)} ns`) };
  },
  swap(k) {
    const r = k ? any([20, 25, 40, 50, 100]) : 50, s = k ? r * any([2, 3, 4, 5]) : 100, t = s / r * 1000;
    return { q: 'هنطلّع process وندخّل واحدة بنفس الحجم. وقت الـ swapping كله كام؟', view: regs({ 'process size': s + ' MB', 'transfer rate': r + ' MB/sec' }), opts: [t, 2 * t, 4 * t].map(x => num(x) + ' ms'), ok: num(2 * t) + ' ms', why: `الخروج ${en(`${s} ÷ ${r} = ${s / r} s`)}، والدخول زيه. المجموع ${en(num(2 * t) + ' ms')}` };
  }
};
const ROUNDS = { base: 4, reloc: 3, fit: 3, bits: 3, page: 2, frag: 4, tlb: 5, eat: 3, swap: 2 };

document.querySelectorAll('[data-lab]').forEach(box => {
  const k = box.dataset.lab, q = box.closest('.g-q'); let won = false;
  const done = () => { if (!won) { won = true; gate.win(q); } }, slip = () => { if (!won) gate.slip(q); };
  if (RACE[k]) race(box, RACE[k], done, slip); else if (k === 'sem') semLab(box, done, slip); else rounds(box, ROUNDS[k], MAKE[k], done, slip);
});
