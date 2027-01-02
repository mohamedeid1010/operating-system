// Shared by the lecture pages: each page sets LECTURE = { n, lines, end } first.
// Keep progress between visits.
if (!window.notebookAppApi) {
  const KEY = 'os-lecture-' + LECTURE.n;
  window.notebookAppApi = {
    setAppState: async function (s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} },
    getAppState: async function () { try { return JSON.parse(localStorage.getItem(KEY)); } catch (e) { return null; } }
  };
}

// While a drawing is being solved, blur the answers written elsewhere in the same card.
function figHush(f, on) {
  const card = f.closest('article, section');
  card.querySelectorAll('.ride, .tell-trap, .my-note, .game, .slide-more, .exam-english-box, .exam-en-box, .table-scroll, .table-wrap, .memory-trick, .inset, .sub-panel, .alert-box, .sim-box, .dr-fig').forEach(function (e) {
    if (!e.contains(f)) e.classList.toggle('fig-hush', on);
  });
  f.classList.remove('fig-hush');
}
function figQuiz(btn, on) {
  figHush(btn.closest('.dr-fig'), on);
  const f = btn.closest('.dr-fig');
  f.querySelector('.fig-show').hidden = on;
  f.querySelector('.fig-quiz').hidden = !on;
  if (on) {
    f.querySelectorAll('.mask').forEach(function (m) { m.classList.remove('open'); });
    f.querySelectorAll('input').forEach(function (i) { i.value = ''; i.className = ''; });
    f.querySelectorAll('.fig-ans, .fig-score').forEach(function (a) { a.textContent = ''; });
  }
  f.scrollIntoView({ block: 'nearest' });
}
function figCheck(btn, reveal) {
  const f = btn.closest('.dr-fig');
  const norm = function (s) { return s.toLowerCase().replace(/[^a-z0-9]/g, ''); };
  let ok = 0;
  const inputs = f.querySelectorAll('.fig-inputs input');
  inputs.forEach(function (i) {
    const right = norm(i.value) === norm(i.dataset.ans);
    if (right) ok++;
    i.className = right ? 'ok' : (i.value || reveal ? 'no' : '');
    i.closest('li').querySelector('.fig-ans').textContent = reveal && !right ? i.dataset.ans : '';
    f.querySelectorAll('.mask[data-k="' + i.dataset.k + '"]').forEach(function (m) { m.classList.toggle('open', right || reveal); });
  });
  if (reveal || ok === inputs.length) figHush(f, false);
  if (reveal) f.querySelectorAll('.mask.cover').forEach(function (m) { m.classList.add('open'); });
  f.querySelector('.fig-score').textContent = ok + ' / ' + inputs.length + (ok === inputs.length ? ' — كله صح' : '');
}

let completedSlides = [];

function toggleAnswer(panelId, btn) {
  const panel = document.getElementById(panelId);
  if (!panel) return;
  const willShow = !panel.classList.contains('visible');
  panel.classList.toggle('visible', willShow);
  if (btn) {
    btn.textContent = willShow ? `إخفاء الإجابة` : `اعرض الإجابة النموذجية`;
  }
}

function toggleAllAnswers(show) {
  const panels = document.querySelectorAll('.answer-panel');
  panels.forEach(function (panel) {
    panel.classList.toggle('visible', show);
  });
  const btns = document.querySelectorAll('.qa-item .btn-secondary');
  btns.forEach(function (b) {
    if (b.textContent.indexOf('الإجابة') !== -1) {
      b.textContent = show ? `إخفاء الإجابة` : `اعرض الإجابة النموذجية`;
    }
  });
}

function updateProgressUI() {
  const shown = Array.from(document.querySelectorAll(document.body.classList.contains('key-only') ? '.slide-card:not(.is-extra)' : '.slide-card'));
  const total = shown.length;
  const count = shown.filter(function (s) { return completedSlides.indexOf(s.id) !== -1; }).length;
  const pct = Math.round((count / total) * 100);
  const textEl = document.getElementById('progress-text');
  const fillEl = document.getElementById('progress-fill');
  if (textEl) textEl.textContent = `${count} / ${total} Slides (${pct}%)`;
  if (fillEl) fillEl.style.width = `${pct}%`;

  const toggles = document.querySelectorAll('.done-toggle');
  toggles.forEach(function (btn) {
    const sid = btn.getAttribute('data-slide');
    const isDone = completedSlides.indexOf(sid) !== -1;
    btn.setAttribute('aria-pressed', isDone ? 'true' : 'false');
    btn.textContent = isDone ? `✓ تمت المذاكرة` : `علّمها: تمت المذاكرة`;
    const card = document.getElementById(sid);
    if (card) card.classList.toggle('is-done', isDone);
  });
}

async function saveStudyState() {
  if (window.notebookAppApi && typeof window.notebookAppApi.setAppState === 'function') {
    try {
      await window.notebookAppApi.setAppState({
        completedSlides: completedSlides
      });
    } catch (err) {
      // Ignore persistence errors silently in standalone mode
    }
  }
}

function toggleSlideDone(slideId, btn) {
  const idx = completedSlides.indexOf(slideId);
  if (idx === -1) {
    completedSlides.push(slideId);
  } else {
    completedSlides.splice(idx, 1);
  }
  updateProgressUI();
  saveStudyState();
}

function resetStudyProgress(btn) {
  if (!btn) return;
  if (btn.dataset.armed !== 'true') {
    btn.dataset.armed = 'true';
    btn.textContent = `اضغط تاني للتأكيد`;
    return;
  }
  btn.dataset.armed = 'false';
  btn.textContent = `تصفير التقدم`;
  completedSlides = [];
  updateProgressUI();
  saveStudyState();
}

function printStudySheet() {
  window.print();
}

async function initApp() {
  if (window.notebookAppApi && typeof window.notebookAppApi.getAppState === 'function') {
    try {
      const saved = await window.notebookAppApi.getAppState();
      if (saved && Array.isArray(saved.completedSlides)) {
        completedSlides = saved.completedSlides;
      }
    } catch (err) {
      // Fallback to clean state
    }
  }

  updateProgressUI();

  if (window.notebookAppApi && typeof window.notebookAppApi.notifyAppReady === 'function') {
    window.notebookAppApi.notifyAppReady();
  }
}

initApp();

(function () {
  const toc = document.querySelector('.site-toc');
  document.addEventListener('click', function (e) { if (toc.open && (!toc.contains(e.target) || e.target.closest('a'))) toc.open = false; });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && toc.open) { toc.open = false; toc.querySelector('summary').focus(); } });
  const cur = document.querySelector('.site-tabs [aria-current]'), tabs = cur.parentElement;
  tabs.scrollLeft = cur.offsetLeft - tabs.offsetLeft - 20;
})();

// The metro: one station on screen at a time, a short game in each, points kept between visits.
(function () {
  const KEY = 'os-l' + LECTURE.n + '-game', body = document.body, $ = s => document.querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const iso = n => '\u2066' + n + '\u2069', pick = a => a[Math.floor(Math.random() * a.length)];
  let st = { got: {}, key: true, ep: true, at: '' }, fire = 0;
  try { st = Object.assign(st, JSON.parse(localStorage.getItem(KEY))); } catch (e) {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} };
  const stops = () => $$('.slide-card, .review-box[data-line]').filter(s => !(st.key && s.classList.contains('is-extra')));
  const LINES = LECTURE.lines;
  const map = $('.net'), nav = document.createElement('div');
  nav.className = 'ep-nav no-print';
  $$('[data-mix]').forEach(b => $$('.g-b', b).sort(() => Math.random() - 0.5).forEach(x => b.append(x)));
  $$('.g-pick').forEach(left);

  // A drawing and its explanation move together, one step at a time.
  function step(k, n) {
    const p = k.querySelectorAll('.ride-text p'), has = (e, a) => e.dataset[a].split(' ').includes(String(n));
    k.dataset.step = n;
    p.forEach((x, i) => { x.classList.toggle('on', i === n - 1); x.setAttribute('aria-hidden', String(i !== n - 1)); });
    $$('.scene [data-at], .scene [data-only]', k).forEach(e => e.classList.toggle('off', e.dataset.at > n || ('only' in e.dataset && !has(e, 'only'))));
    $$('.scene [data-hot]', k).forEach(e => e.classList.toggle('hot', has(e, 'hot')));
    k.querySelector('.ride-next').textContent = n === p.length ? 'من الأول' : 'كمّل';
    k.querySelector('.ride-prev').disabled = n === 1;
    k.querySelector('.ride-at').textContent = 'خطوة ' + iso(n) + ' من ' + iso(p.length);
  }
  $$('.ride').forEach(k => step(k, 1));

  const games = s => $$('.g-q', s), id = q => q.dataset.q || q.dataset.g;
  const won = s => { const g = games(s); return g.length > 0 && g.every(q => st.got[id(q)]); };
  function left(q) { q.querySelector('.g-left').textContent = 'فاضل ' + iso($$('[data-ok]:not(.selected-correct)', q).length); }

  function score() {
    const all = $$('.g-q').length * 10, now = Object.values(st.got).reduce((a, b) => a + b, 0);
    $('.gm-pts').textContent = 'معاك ' + iso(now) + ' نقطة من ' + iso(all);
    $('.gm-fire').textContent = fire > 1 ? iso(fire) + ' صح ورا بعض' : '';
  }
  function draw() {
    const list = stops(); let cur = document.getElementById(st.at);
    if (!list.includes(cur)) cur = list[0];
    st.at = cur.id; save();
    body.classList.toggle('key-only', st.key); body.classList.toggle('ep-mode', st.ep);
    $$('.is-now').forEach(s => s.classList.remove('is-now')); cur.classList.add('is-now');
    map.replaceChildren(...LINES.map((t, k) => {
      const on = list.filter(s => +s.dataset.line === k + 1), row = document.createElement('div'), track = document.createElement('div');
      row.className = 'net-line'; row.dataset.line = k + 1; row.style.setProperty('--n', on.length); track.className = 'net-track';
      row.innerHTML = '<b></b>'; row.firstChild.textContent = t; row.append(track);
      track.append(...on.map(s => {
        const b = document.createElement('button'), rev = s.matches('.review-box'), name = s.dataset.title || s.querySelector('h2').textContent.trim();
        b.type = 'button'; b.dataset.to = s.id; b.innerHTML = '<span></span>'; b.firstChild.textContent = rev ? s.dataset.mark || 'م' : s.dataset.ep || '';
        b.className = rev ? 'is-rev' : s.dataset.ep ? '' : 'is-dot'; b.title = name;
        b.setAttribute('aria-label', (s.dataset.ep ? 'محطة ' + s.dataset.ep + ': ' : '') + name);
        if (won(s)) b.classList.add('is-ok');
        if (s === cur && st.ep) b.setAttribute('aria-current', 'step');
        return b;
      }));
      return row;
    }));
    const i = list.indexOf(cur), next = list[i + 1], prev = list[i - 1], name = s => s.dataset.title || s.querySelector('h2').textContent.trim();
    nav.innerHTML = '<p></p><div></div>';
    nav.firstChild.textContent = next ? (next.dataset.line !== cur.dataset.line ? 'خلّصت خط ' + LINES[cur.dataset.line - 1] + '. غيّر لخط ' + LINES[next.dataset.line - 1] + '.' : 'المحطة الجاية: ' + name(next)) : LECTURE.end;
    if (cur.dataset.hook) nav.firstChild.textContent = cur.dataset.hook;
    const add = (t, to, c) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.dataset.to = to; if (c) b.className = c; nav.lastChild.append(b); };
    if (next) add('اركب: ' + name(next), next.id, 'go');
    if (prev) add('ارجع محطة', prev.id);
    cur.after(nav);
    $('.key-btn').textContent = st.key ? 'اظهر باقي السلايدات (' + iso($$('.slide-card.is-extra').length) + ')' : 'المهم بس'; $('.key-btn').setAttribute('aria-pressed', String(st.key));
    $('.view-btn').textContent = st.ep ? 'اعرض الصفحة كلها' : 'محطة محطة'; $('.view-btn').setAttribute('aria-pressed', String(!st.ep));
    score(); updateProgressUI();
  }
  function go(to) {
    const s = document.getElementById(to); if (!s) return;
    if (s.classList.contains('is-extra')) st.key = false;
    st.at = to; draw(); s.scrollIntoView();
    const t = s.querySelector('h2, h3'); t.tabIndex = -1; t.style.outline = 'none'; t.focus({ preventScroll: true });
  }

  const YES = ['صح. كمّل.', 'مظبوط.', 'صح من غير تردد.', 'ممتاز.'], NO = ['لأ. جرّب تاني.', 'قربت. بص على النوتة فوق.', 'مش دي. جرّب غيرها.'];
  function say(q, t) { const f = q.querySelector('.g-fb'); f.textContent = t; f.classList.add('is-visible'); }
  function anim(el, c) { el.classList.remove(c); void el.offsetWidth; el.classList.add(c); }
  function win(q) {
    const clean = !q.dataset.slip, k = id(q);
    if (!st.got[k]) st.got[k] = clean ? 10 : 3;
    fire = clean ? fire + 1 : 0;
    say(q, pick(YES) + (q.dataset.why ? ' ' + q.dataset.why : '')); 
    const s = q.closest('.slide-card'), g = games(s), n = g[g.indexOf(q) + 1];
    if (n) n.classList.remove('is-wait');
    else {
      q.querySelector('.g-fb').textContent += ' البوابة فتحت.';                       // last gate = studied
      if (!completedSlides.includes(s.id)) toggleSlideDone(s.id, s.querySelector('.done-toggle'));
    }
    save(); score();
    const dot = map.querySelector('[data-to="' + s.id + '"]'); if (dot) dot.classList.toggle('is-ok', won(s));
  }
  function slip(q, b) { q.dataset.slip = 1; fire = 0; b.classList.add('selected-wrong'); anim(b, 'g-shake'); say(q, pick(NO)); score(); }

  // Registered before retry.js, so a solved question can stop a late tap from counting as a mistake.
  document.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.to) return go(b.dataset.to);
    if (b.matches('.key-btn')) { st.key = !st.key; return draw(); }
    if (b.matches('.recap button')) return b.setAttribute('aria-expanded', String(b.getAttribute('aria-expanded') !== 'true'));
    if (b.matches('.recap-all')) { const l = $$('.recap button', b.closest('.review-box')), on = l.some(x => x.getAttribute('aria-expanded') !== 'true'); l.forEach(x => x.setAttribute('aria-expanded', String(on))); b.textContent = on ? 'اخفي الكل' : 'اكشف الكل'; return; }
    if (b.matches('.view-btn')) { st.ep = !st.ep; return draw(); }
    if (b.id === 'reset-progress-btn' && b.dataset.armed === 'false') {
      st.got = {}; fire = 0;
      $$('.g-q').forEach(q => { delete q.dataset.slip; $$('.g-b', q).forEach(x => { x.classList.remove('selected-correct', 'selected-wrong'); delete x.dataset.at; }); q.querySelector('.g-fb').textContent = ''; q.classList.toggle('is-wait', games(q.closest('.slide-card'))[0] !== q); if (q.matches('.g-pick')) left(q); });
      return draw();
    }
    if (b.matches('.ride-next, .ride-prev')) { const k = b.closest('.ride'), n = +k.dataset.step, last = k.querySelectorAll('.ride-text p').length; return step(k, b.matches('.ride-prev') ? n - 1 : n === last ? 1 : n + 1); }
    if (!b.matches('.g-b')) return;
    const q = b.closest('.g-q');
    if (q.matches('[data-q]')) {
      if (q.querySelector('.selected-correct')) return e.stopImmediatePropagation();
      if ('ok' in b.dataset) { b.classList.add('selected-correct'); win(q); } else slip(q, b);
    } else if (!b.matches('.selected-correct')) {
      const done = $$('.selected-correct', q).length, right = q.matches('.g-pick') ? 'ok' in b.dataset : +b.dataset.n === done + 1;
      if (!right) return slip(q, b);
      $$('.selected-wrong', q).forEach(x => x.classList.remove('selected-wrong'));
      b.classList.add('selected-correct'); q.querySelector('.g-fb').textContent = '';
      if (q.matches('.g-order')) b.dataset.at = done + 1; else left(q);
      if (!$$(q.matches('.g-pick') ? '[data-ok]:not(.selected-correct)' : '.g-b:not(.selected-correct)', q).length) win(q);
    }
  });
  const hash = () => { const t = location.hash && document.getElementById(location.hash.slice(1)), s = t && t.closest('.slide-card, .review-box'); if (s) go(s.id); };
  draw(); hash(); addEventListener('hashchange', hash);
  document.addEventListener('DOMContentLoaded', () => setTimeout(draw, 0));
  // Missions in lab.js report here.
  window.gate = { win: win, slip: function (q) { q.dataset.slip = 1; fire = 0; score(); } };
})();

// Side circle: this lecture's own percentage, read from the lecture's progress counter.
(function () {
  const src = document.getElementById('progress-text') || document.getElementById('progress-slides');
  const box = document.querySelector('.side-progress');
  function show() {
    const m = src.textContent.match(/(\d+)\s*\/\s*(\d+)/); if (!m) return;
    const p = Math.round(m[1] / m[2] * 100);
    box.style.setProperty('--p', p);
    box.querySelector('b').textContent = p + '%'; box.querySelector('small').textContent = m[1] + ' / ' + m[2];
    box.setAttribute('aria-label', 'خلّصت ' + p + '% من المحاضرة');
  }
  new MutationObserver(show).observe(src, { childList: true, characterData: true, subtree: true }); show();
})();
