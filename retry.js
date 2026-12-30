// "Only my mistakes": remembers every question answered wrong in this lecture,
// and opens a round that shows those questions alone, cleared, to solve again.
(function () {
  const KEY = 'os-mistakes-' + (location.pathname.match(/([^/]+)\.html$/) || [0, 'index'])[1];
  let miss = {};                       // id -> how many times it was missed; solved again = removed
  try { miss = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) {}
  let round = null, back = 0;          // round: Map(card -> true | false | undefined)

  const css = document.createElement('style');
  css.textContent = `
    .rt-open { position: fixed; left: 14px; top: calc(50% + 58px); z-index: 40; width: 92px; padding: 8px 6px; border: 0; border-radius: 10px; background: #b3261e; color: #fff; font: 700 0.8rem/1.4 "Noto Sans Arabic", system-ui, sans-serif; cursor: pointer; box-shadow: 0 4px 14px rgba(0,0,0,.18); }
    .rt-bar { position: fixed; inset-inline: 0; bottom: 0; z-index: 45; display: flex; flex-wrap: wrap; gap: 8px 14px; justify-content: center; align-items: center; padding: 10px 14px; background: #17181a; color: #fff; font: 700 0.95rem/1.5 "Noto Sans Arabic", system-ui, sans-serif; }
    .rt-bar button, .rt-self button { min-height: 40px; padding: 6px 14px; border: 1px solid #8a8c90; border-radius: 8px; background: #fff; color: #17181a; font: inherit; cursor: pointer; }
    .rt-bar .rt-again { background: #f4b400; border-color: #f4b400; }
    .rt-self { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; direction: rtl; margin-top: 12px; padding-top: 10px; border-top: 1px dashed #b9b5aa; font: 700 0.9rem/1.5 "Noto Sans Arabic", system-ui, sans-serif; }
    .rt-self .on-ok { background: #dcefe4; border-color: #2b6e52; } .rt-self .on-bad { background: #fbe4e2; border-color: #b3261e; }
    .rt-tag { display: inline-block; width: fit-content; align-self: start; justify-self: start; white-space: nowrap; margin-bottom: 6px; padding: 1px 10px; border-radius: 6px; background: #fbe4e2; color: #8c1d18; direction: rtl; font: 700 0.8rem/1.7 "Noto Sans Arabic", system-ui, sans-serif; }
    .rt-mode { padding-bottom: 90px; }
    .rt-mode .side-progress, .rt-mode .rt-open { display: none; }
    .rt-mode .rt-path > :not(.rt-path):not(.rt-keep):not(.slide-top):not(.slide-top-bar) { display: none !important; }
    .rt-mode .slide-top .done-toggle { display: none; }
    [hidden].rt-open, [hidden].rt-bar { display: none; }
    @media (max-width: 1230px) { .rt-open { left: 74px; top: auto; bottom: 18px; width: auto; padding: 8px 14px; } }
    @media print { .rt-open, .rt-bar, .rt-self { display: none; } }`;
  document.head.append(css);

  const shell = document.querySelector('.page-shell') || document.querySelector('.site-nav').nextElementSibling.nextElementSibling;
  const cards = [...document.querySelectorAll('.qa-item, .quiz-card, details.model-answer')];
  const ids = new Map();
  let n = 0;
  cards.forEach(c => {
    const essay = c.querySelector('.answer-panel, .answer-body'), fb = c.querySelector('.mcq-feedback, .quiz-feedback');
    ids.set(c, c.dataset.q || (fb && fb.id) || (essay && essay.id) || 'essay-' + (++n));
    if (essay) {
      const d = document.createElement('div');
      d.className = 'rt-self';
      d.innerHTML = '<span>كانت معاك صح؟</span><button type="button" data-rt="ok">✓ عرفتها</button><button type="button" data-rt="bad">✗ ماعرفتهاش</button>';
      essay.append(d);
    }
  });

  const open = document.createElement('button'), bar = document.createElement('div');
  open.type = 'button'; open.className = 'rt-open'; bar.className = 'rt-bar'; bar.hidden = true;
  document.body.append(open, bar);
  const wrong = () => cards.filter(c => miss[ids.get(c)]);
  const iso = s => '\u2066' + s + '\u2069';

  function draw() {
    try { localStorage.setItem(KEY, JSON.stringify(miss)); } catch (e) {}
    const w = wrong();
    open.hidden = !w.length;
    open.textContent = '🔁 حل غلطاتي بس (' + iso(w.length) + ')';
    cards.forEach(c => {
      let t = c.querySelector('.rt-tag'); const k = miss[ids.get(c)];
      if (!k) { if (t) t.remove(); return; }
      if (!t) { t = document.createElement('span'); t.className = 'rt-tag'; const s = c.querySelector('summary'); s ? s.append(' ', t) : c.prepend(t); }
      t.textContent = 'غلطت فيه ' + iso(k + '×');
    });
    if (!round) return;
    const v = [...round.values()], ok = v.filter(x => x === true).length, bad = v.filter(x => x === false).length;
    bar.innerHTML = '<span>' + (ok === v.length ? '🎉 صلّحت كل غلطاتك' : 'حليت ' + iso(ok + bad) + ' من ' + iso(v.length) + ' · صح ' + iso(ok) + ' · غلط ' + iso(bad)) + '</span>'
      + (bad && ok + bad === v.length ? '<button type="button" class="rt-again" data-rt="round">🔁 عيد اللي لسه غلط (' + iso(bad) + ')</button>' : '')
      + '<button type="button" data-rt="leave">ارجع للمحاضرة</button>';
  }

  function clear(c) {
    c.querySelectorAll('.mcq-btn, .quiz-opt-btn').forEach(b => b.classList.remove('selected-correct', 'selected-wrong', 'is-correct', 'is-wrong'));
    c.querySelectorAll('.mcq-feedback, .quiz-feedback').forEach(f => { f.textContent = ''; f.classList.remove('is-visible'); });
    c.querySelectorAll('.rt-self button').forEach(b => b.classList.remove('on-ok', 'on-bad'));
    if (c.tagName === 'DETAILS') c.open = false;
    const p = c.querySelector('.answer-panel'), t = c.querySelector('[onclick^="toggleAnswer"]');
    if (p && t && getComputedStyle(p).display !== 'none') t.click();
  }

  function start() {
    if (!round) back = scrollY;
    stop();
    round = new Map(wrong().map(c => [c, undefined]));
    round.forEach((_, c) => {
      clear(c); c.classList.add('rt-keep');
      for (let e = c.parentElement; e && shell.contains(e); e = e.parentElement) e.classList.add('rt-path');
    });
    document.body.classList.add('rt-mode'); bar.hidden = false; draw(); scrollTo(0, 0);
  }
  function stop() {
    round = null; bar.hidden = true; document.body.classList.remove('rt-mode');
    document.querySelectorAll('.rt-keep, .rt-path').forEach(e => e.classList.remove('rt-keep', 'rt-path'));
  }

  // The first answer counts. A mistake is only cleared by solving it in a round.
  function grade(c, ok) {
    const id = ids.get(c);
    if (round) {
      if (!round.has(c) || round.get(c) !== undefined) return;
      round.set(c, ok);
      if (ok) delete miss[id]; else miss[id] = (miss[id] || 0) + 1;
    } else if (!ok && !miss[id]) miss[id] = 1;
    draw();
  }

  document.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b === open || b.dataset.rt === 'round') return start();
    if (b.dataset.rt === 'leave') { stop(); draw(); return scrollTo(0, back); }
    if (/^reset(Study)?Progress/.test(b.getAttribute('onclick') || '') && b.dataset.armed === 'false') { miss = {}; return draw(); }
    const c = b.closest('.qa-item, .quiz-card, details.model-answer');
    if (!c) return;
    if (b.matches('.mcq-btn, .quiz-opt-btn')) grade(c, b.matches('.selected-correct, .is-correct'));
    else if (b.dataset.rt) {
      const ok = b.dataset.rt === 'ok';
      b.parentElement.querySelectorAll('button').forEach(x => x.classList.remove('on-ok', 'on-bad'));
      b.classList.add(ok ? 'on-ok' : 'on-bad'); grade(c, ok);
    }
  });

  draw();
  // Lecture 2 restores old answers after loading: count its old mistakes too.
  addEventListener('load', () => setTimeout(() => cards.forEach(c => { if (c.querySelector('.is-wrong')) grade(c, false); }), 0));
})();
