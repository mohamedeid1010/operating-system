// Lecture 9 only: timing calculator, disk scheduling simulator, flash cards and quick questions.
const flashcardsData = [{"term": "Seek Time", "en": "Time to move disk arm to desired cylinder.", "ar": "للفهم: الدراع يتحرك.", "trick": "Memory key: arm moves"}, {"term": "Rotational Latency", "en": "Time for desired sector to rotate under the disk head.", "ar": "للفهم: القرص يلف.", "trick": "Memory key: average = 30,000 / RPM ms"}, {"term": "Average I/O time", "en": "Average access time + (amount to transfer / transfer rate) + controller overhead.", "ar": "للفهم: اجمع كل الأوقات.", "trick": "Memory key: S + L + T + O"}, {"term": "Head Crash", "en": "Results from disk head making contact with the disk surface.", "ar": "للفهم: الراس لمست القرص.", "trick": "Memory key: contact"}, {"term": "FTL", "en": "Flash translation layer table: tracks which logical blocks are valid.", "ar": "للفهم: خريطة الصالح.", "trick": "Memory key: track valid"}, {"term": "Garbage Collection", "en": "Frees invalid page space.", "ar": "للفهم: تنضيف القديم.", "trick": "Memory key: free invalid"}, {"term": "Overprovisioning", "en": "Provides working space for GC.", "ar": "للفهم: مساحة للتنضيف.", "trick": "Memory key: space for GC"}, {"term": "Wear Leveling", "en": "Writes equally to all cells, because each cell has a lifespan.", "ar": "للفهم: توزيع الكتابة.", "trick": "Memory key: write equally"}, {"term": "Host controller / Device controller", "en": "Host controller is on the computer end of the bus; device controller is on the device end.", "ar": "للفهم: واحد في الجهاز وواحد في الهارد.", "trick": "Memory key: host = computer end"}, {"term": "Logical block", "en": "The smallest unit of transfer.", "ar": "للفهم: أصغر حتة بتتنقل.", "trick": "Memory key: 1-dimensional array"}, {"term": "Disk Bandwidth", "en": "Total number of bytes transferred, divided by the total time between the first request for service and the completion of the last transfer.", "ar": "للفهم: البايتات على الوقت.", "trick": "Memory key: bytes / total time"}, {"term": "SCAN", "en": "The arm moves toward one end servicing requests, then reverses and servicing continues.", "ar": "للفهم: أسانسير.", "trick": "Memory key: elevator algorithm"}, {"term": "C-SCAN", "en": "Services in one direction, then immediately returns to the beginning without servicing any requests on the return trip.", "ar": "للفهم: اتجاه واحد.", "trick": "Memory key: circular list, uniform wait"}, {"term": "Deadline Scheduler", "en": "Four queues: 2 x read and 2 x write; LBA order and FCFS order; default age 500ms.", "ar": "للفهم: محدش يتنسي.", "trick": "Memory key: avoids starvation"}, {"term": "ECC", "en": "Error-correction code: not only detects, but can correct some errors.", "ar": "للفهم: يكتشف ويصلّح.", "trick": "Memory key: soft correctable, hard not"}, {"term": "Low-level formatting", "en": "Dividing a disk into sectors that the disk controller can read and write.", "ar": "للفهم: تقسيم sectors.", "trick": "Memory key: physical formatting"}, {"term": "Logical formatting", "en": "Making a file system.", "ar": "للفهم: نعمل file system.", "trick": "Memory key: file system"}, {"term": "3 ways to access storage", "en": "host-attached, network-attached, cloud.", "ar": "للفهم: تلات طرق.", "trick": "Memory key: H-N-C"}, {"term": "NAS", "en": "Storage made available over a network rather than over a local connection. NFS and CIFS.", "ar": "للفهم: ملفات على الشبكة.", "trick": "Memory key: file systems"}, {"term": "SAN", "en": "One or more storage arrays, connected to Fibre Channel switches or InfiniBand network.", "ar": "للفهم: شبكة للتخزين بس.", "trick": "Memory key: LUN Masking"}, {"term": "RAID", "en": "Redundant array of inexpensive disks: reliability via redundancy.", "ar": "للفهم: هاردات كتير للأمان.", "trick": "Memory key: redundancy"}, {"term": "RAID 0 / 1 / 4 / 5 / 6", "en": "Non-redundant striping / mirrored disks / block-interleaved parity / distributed parity / P + Q redundancy.", "ar": "للفهم: كل رقم وشغلته.", "trick": "Memory key: 0 = no safety"}, {"term": "ZFS", "en": "Adds checksums of all data and metadata; can detect and correct corruption; disks allocated in pools.", "ar": "للفهم: يكشف التلف.", "trick": "Memory key: checksums + pools"}, {"term": "HDFS", "en": "Object storage management software: determines where to store objects, manages protection by storing N copies across N systems.", "ar": "للفهم: نسخ على أجهزة كتير.", "trick": "Memory key: N copies, N systems"}];

let currentFlashIdx = 0;
function timing() {
  const v = function (id) { return Math.max(0, parseFloat(document.getElementById(id).value) || 0); };
  const lat = v('c-rpm') ? 30000 / v('c-rpm') : 0, acc = v('c-seek') + lat;
  const tr = v('c-rate') ? v('c-size') * 8 / (v('c-rate') * 1048576) * 1000 : 0;
  [['o-lat', lat, 2], ['o-acc', acc, 2], ['o-tr', tr, 3], ['o-io', acc + tr + v('c-over'), 3]].forEach(function (x) { document.getElementById(x[0]).textContent = x[1].toFixed(x[2]) + ' ms'; });
}

function schedPath(algo, head, dir, q) {
  const up = function (a, b) { return a - b; }, down = function (a, b) { return b - a; };
  if (algo === 'FCFS') return q.slice();
  if (algo === 'SSTF') {
    const left = q.slice(), out = []; let cur = head;
    while (left.length) {
      let k = 0;
      left.forEach(function (x, i) { if (Math.abs(x - cur) < Math.abs(left[k] - cur)) k = i; });
      cur = left.splice(k, 1)[0]; out.push(cur);
    }
    return out;
  }
  const goUp = dir === 'up', far = goUp ? 199 : 0, near = goUp ? 0 : 199;
  const first = q.filter(function (x) { return goUp ? x >= head : x <= head; }).sort(goUp ? up : down);
  const rest = q.filter(function (x) { return goUp ? x < head : x > head; });
  if (!rest.length) return first;
  const circular = algo[0] === 'C', ends = algo.indexOf('SCAN') !== -1;
  rest.sort(circular === goUp ? up : down);
  const at = function (a, x) { return a.length && a[a.length - 1] === x ? [] : [x]; };
  return first.concat(ends ? at(first, far) : [], ends && circular && rest[0] !== near ? [near] : [], rest);
}

function defaultDir() { document.getElementById('s-dir').value = document.getElementById('s-algo').value[0] === 'C' ? 'up' : 'down'; }

function newQueue() {
  const s = new Set(); while (s.size < 7) s.add(Math.floor(Math.random() * 198) + 1);
  document.getElementById('s-q').value = Array.from(s).join(', ');
  document.getElementById('s-head').value = Math.floor(Math.random() * 140) + 30;
  sched(false);
}

function sched(show) {
  const el = function (id) { return document.getElementById(id); };
  const algo = el('s-algo').value, head = Number(el('s-head').value), q = el('s-q').value.split(/[\s,،]+/).filter(Boolean).map(Number);
  const ok = function (x) { return Number.isInteger(x) && x >= 0 && x <= 199; };
  el('s-dir').disabled = algo === 'FCFS' || algo === 'SSTF';
  const bad = el('s-head').value === '' || !ok(head) || !q.length || !q.every(ok);
  el('s-err').textContent = bad ? 'اكتب أرقام صحيحة من 0 لـ 199، وبينهم فاصلة.' : '';
  el('s-out').hidden = bad || !show;
  if (bad || !show) return;
  const p = [head].concat(schedPath(algo, head, el('s-dir').value, q)), d = p.slice(1).map(function (x, i) { return Math.abs(x - p[i]); });
  const total = d.reduce(function (a, b) { return a + b; }, 0);
  el('s-path').innerHTML = p.join(' → ') + '<br>' + d.join(' + ') + ' = <strong>' + total + ' cylinders</strong>';
  const X = function (c) { return 30 + c / 199 * 640; }, Y = function (i) { return 50 + i * 24; }, H = Y(p.length);
  let g = '<line x1="30" y1="30" x2="670" y2="30" stroke="#17181a" stroke-width="2"/>';
  [0, 50, 100, 150, 199].forEach(function (t) { g += '<text x="' + X(t) + '" y="20" text-anchor="middle" font-size="12" fill="#56585c">' + t + '</text><line x1="' + X(t) + '" y1="26" x2="' + X(t) + '" y2="34" stroke="#17181a"/>'; });
  g += '<polyline fill="none" stroke="#1f4e5f" stroke-width="2" points="' + p.map(function (c, i) { return X(c) + ',' + Y(i); }).join(' ') + '"/>';
  p.forEach(function (c, i) { const r = c > 175; g += '<circle cx="' + X(c) + '" cy="' + Y(i) + '" r="4.5" fill="' + (i ? '#1f4e5f' : '#f2b705') + '" stroke="#17181a"/><text x="' + (X(c) + (r ? -9 : 9)) + '" y="' + (Y(i) + 4) + '" text-anchor="' + (r ? 'end' : 'start') + '" font-size="12" font-weight="700" fill="#17181a">' + c + '</text>'; });
  el('s-svg').setAttribute('viewBox', '0 0 700 ' + H); el('s-svg').innerHTML = g;
}

const mcqMessages = {"l9_1_0": "غلط. Head crash = الراس لمست سطح القرص.", "l9_1_1": "صح! Head crash = الراس لمست سطح القرص.", "l9_1_2": "غلط. Head crash = الراس لمست سطح القرص.", "l9_1_3": "غلط. Head crash = الراس لمست سطح القرص.", "l9_2_0": "غلط. ⁦30,000 / 6000 = 5 ms⁩. الـ ⁦10 ms⁩ دي لفة كاملة.", "l9_2_1": "صح! ⁦30,000 / 6000 = 5 ms⁩. الـ ⁦10 ms⁩ دي لفة كاملة.", "l9_2_2": "غلط. ⁦30,000 / 6000 = 5 ms⁩. الـ ⁦10 ms⁩ دي لفة كاملة.", "l9_2_3": "غلط. ⁦30,000 / 6000 = 5 ms⁩. الـ ⁦10 ms⁩ دي لفة كاملة.", "l9_3_0": "صح! Positioning (random-access) time = seek time + rotational latency.", "l9_3_1": "غلط. Positioning (random-access) time = seek time + rotational latency.", "l9_3_2": "غلط. Positioning (random-access) time = seek time + rotational latency.", "l9_3_3": "غلط. Positioning (random-access) time = seek time + rotational latency.", "l9_4_0": "غلط. القراءة والكتابة بالـ page، والمسح بالـ block.", "l9_4_1": "صح! القراءة والكتابة بالـ page، والمسح بالـ block.", "l9_4_2": "غلط. القراءة والكتابة بالـ page، والمسح بالـ block.", "l9_4_3": "غلط. القراءة والكتابة بالـ page، والمسح بالـ block.", "l9_5_0": "غلط. Overprovisioning = مساحة زيادة للـ GC.", "l9_5_1": "غلط. Overprovisioning = مساحة زيادة للـ GC.", "l9_5_2": "صح! Overprovisioning = مساحة زيادة للـ GC.", "l9_5_3": "غلط. Overprovisioning = مساحة زيادة للـ GC.", "l9_6_0": "غلط. NVMe بيتوصل على الـ PCI bus على طول.", "l9_6_1": "غلط. NVMe بيتوصل على الـ PCI bus على طول.", "l9_6_2": "صح! NVMe بيتوصل على الـ PCI bus على طول.", "l9_6_3": "غلط. NVMe بيتوصل على الـ PCI bus على طول.", "l9_7_0": "غلط. الـ DRAM volatile.", "l9_7_1": "صح! الـ DRAM volatile.", "l9_7_2": "غلط. الـ DRAM volatile.", "l9_7_3": "غلط. الـ DRAM volatile.", "l9_8_0": "غلط. SCAN = elevator algorithm.", "l9_8_1": "غلط. SCAN = elevator algorithm.", "l9_8_2": "صح! SCAN = elevator algorithm.", "l9_8_3": "غلط. SCAN = elevator algorithm.", "l9_9_0": "غلط. C-SCAN بيخدم في اتجاه واحد، فالانتظار متساوي أكتر.", "l9_9_1": "صح! C-SCAN بيخدم في اتجاه واحد، فالانتظار متساوي أكتر.", "l9_9_2": "غلط. C-SCAN بيخدم في اتجاه واحد، فالانتظار متساوي أكتر.", "l9_9_3": "غلط. C-SCAN بيخدم في اتجاه واحد، فالانتظار متساوي أكتر.", "l9_10_0": "غلط. FCFS = 640 cylinders.", "l9_10_1": "غلط. FCFS = 640 cylinders.", "l9_10_2": "غلط. FCFS = 640 cylinders.", "l9_10_3": "صح! FCFS = 640 cylinders.", "l9_11_0": "صح! NVM بيستعمل NOOP مع دمج الطلبات المتجاورة.", "l9_11_1": "غلط. NVM بيستعمل NOOP مع دمج الطلبات المتجاورة.", "l9_11_2": "غلط. NVM بيستعمل NOOP مع دمج الطلبات المتجاورة.", "l9_11_3": "غلط. NVM بيستعمل NOOP مع دمج الطلبات المتجاورة.", "l9_12_0": "صح! Sector sparing = نستبدل الـ sector البايظ بواحد احتياطي.", "l9_12_1": "غلط. Sector sparing = نستبدل الـ sector البايظ بواحد احتياطي.", "l9_12_2": "غلط. Sector sparing = نستبدل الـ sector البايظ بواحد احتياطي.", "l9_12_3": "غلط. Sector sparing = نستبدل الـ sector البايظ بواحد احتياطي.", "l9_13_0": "غلط. Disk I/O بالـ blocks، وFile I/O بالـ clusters.", "l9_13_1": "غلط. Disk I/O بالـ blocks، وFile I/O بالـ clusters.", "l9_13_2": "صح! Disk I/O بالـ blocks، وFile I/O بالـ clusters.", "l9_13_3": "غلط. Disk I/O بالـ blocks، وFile I/O بالـ clusters.", "l9_14_0": "غلط. ECC = error-correction code.", "l9_14_1": "غلط. ECC = error-correction code.", "l9_14_2": "صح! ECC = error-correction code.", "l9_14_3": "غلط. ECC = error-correction code.", "l9_15_0": "غلط. NFS وCIFS بتوع الـ NAS.", "l9_15_1": "صح! NFS وCIFS بتوع الـ NAS.", "l9_15_2": "غلط. NFS وCIFS بتوع الـ NAS.", "l9_15_3": "غلط. NFS وCIFS بتوع الـ NAS.", "l9_16_0": "صح! LUN Masking بيحدد أنهي سيرفر يشوف أنهي تخزين.", "l9_16_1": "غلط. LUN Masking بيحدد أنهي سيرفر يشوف أنهي تخزين.", "l9_16_2": "غلط. LUN Masking بيحدد أنهي سيرفر يشوف أنهي تخزين.", "l9_16_3": "غلط. LUN Masking بيحدد أنهي سيرفر يشوف أنهي تخزين.", "l9_17_0": "غلط. iSCSI = SCSI فوق شبكة IP.", "l9_17_1": "غلط. iSCSI = SCSI فوق شبكة IP.", "l9_17_2": "صح! iSCSI = SCSI فوق شبكة IP.", "l9_17_3": "غلط. iSCSI = SCSI فوق شبكة IP.", "l9_18_0": "صح! RAID 0 = non-redundant striping.", "l9_18_1": "غلط. RAID 0 = non-redundant striping.", "l9_18_2": "غلط. RAID 0 = non-redundant striping.", "l9_18_3": "غلط. RAID 0 = non-redundant striping.", "l9_19_0": "غلط. RAID 1 = نسخة من كل هارد.", "l9_19_1": "صح! RAID 1 = نسخة من كل هارد.", "l9_19_2": "غلط. RAID 1 = نسخة من كل هارد.", "l9_19_3": "غلط. RAID 1 = نسخة من كل هارد.", "l9_20_0": "غلط. RAID 6 = P + Q.", "l9_20_1": "غلط. RAID 6 = P + Q.", "l9_20_2": "غلط. RAID 6 = P + Q.", "l9_20_3": "صح! RAID 6 = P + Q.", "l9_21_0": "غلط. Hot spare، وبيقلل الـ mean time to repair.", "l9_21_1": "صح! Hot spare، وبيقلل الـ mean time to repair.", "l9_21_2": "غلط. Hot spare، وبيقلل الـ mean time to repair.", "l9_21_3": "غلط. Hot spare، وبيقلل الـ mean time to repair.", "l9_22_0": "غلط. Low-level = physical formatting.", "l9_22_1": "صح! Low-level = physical formatting.", "l9_22_2": "غلط. Low-level = physical formatting.", "l9_22_3": "غلط. Low-level = physical formatting.", "l9_23_0": "غلط. Striped mirrors = ⁦1+0.⁩ Mirrored stripes = ⁦0+1.⁩", "l9_23_1": "صح! Striped mirrors = ⁦1+0.⁩ Mirrored stripes = ⁦0+1.⁩", "l9_23_2": "غلط. Striped mirrors = ⁦1+0.⁩ Mirrored stripes = ⁦0+1.⁩", "l9_23_3": "غلط. Striped mirrors = ⁦1+0.⁩ Mirrored stripes = ⁦0+1.⁩", "l9_24_0": "غلط. ZFS بيحط checksums لكل الداتا والـ metadata.", "l9_24_1": "صح! ZFS بيحط checksums لكل الداتا والـ metadata.", "l9_24_2": "غلط. ZFS بيحط checksums لكل الداتا والـ metadata.", "l9_24_3": "غلط. ZFS بيحط checksums لكل الداتا والـ metadata.", "l9_25_0": "غلط. NVM best at random I/O, HDD at sequential.", "l9_25_1": "صح! NVM best at random I/O, HDD at sequential.", "l9_25_2": "غلط. NVM best at random I/O, HDD at sequential.", "l9_25_3": "غلط. NVM best at random I/O, HDD at sequential."};

function checkMcq(btn, isCorrect, feedbackId, msgKey) {
  if (!btn) return;
  const parent = btn.parentElement;
  if (parent) {
    const siblings = parent.querySelectorAll('.mcq-btn');
    siblings.forEach(function (s) {
      s.classList.remove('selected-correct', 'selected-wrong');
    });
  }
  btn.classList.add(isCorrect ? 'selected-correct' : 'selected-wrong');
  const fb = document.getElementById(feedbackId);
  if (fb) {
    fb.textContent = mcqMessages[msgKey] || '';
    fb.style.color = isCorrect ? 'var(--positive)' : 'var(--error)';
  }
}

function renderFlashcard() {
  const card = flashcardsData[currentFlashIdx];
  if (!card) return;
  const counterEl = document.getElementById('flash-counter');
  const termEl = document.getElementById('flash-term');
  const enEl = document.getElementById('flash-en');
  const arEl = document.getElementById('flash-ar');
  const trickEl = document.getElementById('flash-trick');
  const backEl = document.getElementById('flash-back');
  const hintEl = document.getElementById('flash-hint');

  if (counterEl) counterEl.textContent = `Card ${currentFlashIdx + 1} / ${flashcardsData.length}`;
  if (termEl) termEl.textContent = card.term;
  if (enEl) enEl.textContent = card.en;
  if (arEl) arEl.textContent = card.ar;
  if (trickEl) trickEl.textContent = card.trick;
  if (backEl) backEl.style.display = 'none';
  if (hintEl) hintEl.style.display = 'block';
}

function flipFlashcard() {
  const backEl = document.getElementById('flash-back');
  const hintEl = document.getElementById('flash-hint');
  if (!backEl) return;
  const isHidden = backEl.style.display === 'none';
  backEl.style.display = isHidden ? 'block' : 'none';
  if (hintEl) hintEl.style.display = isHidden ? 'none' : 'block';
}

function moveFlashcard(delta) {
  currentFlashIdx = (currentFlashIdx + delta + flashcardsData.length) % flashcardsData.length;
  renderFlashcard();
}

// Draw an arrow from every circled word to its handwritten note.
function drawPenArrows() {
  document.querySelectorAll('.pen-area').forEach(function (area) {
    const box = area.getBoundingClientRect();
    let svg = area.querySelector('.pen-arrows');
    if (!svg) {
      svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('class', 'pen-arrows'); svg.setAttribute('aria-hidden', 'true'); area.appendChild(svg);
    }
    svg.innerHTML = Array.from(area.querySelectorAll('.hand[data-to]')).map(function (note) {
      const w = document.getElementById(note.dataset.to).getBoundingClientRect(), n = note.getBoundingClientRect();
      const up = n.top < w.top, s = up ? -1 : 1;
      const x1 = w.left + w.width / 2 - box.left, y1 = (up ? w.top : w.bottom) - box.top + s * 2;
      const x2 = Math.max(n.left + 24, Math.min(n.right - 24, w.left + w.width / 2)) - box.left, y2 = (up ? n.bottom : n.top) - box.top - s * 2;
      return '<path d="M' + x1 + ' ' + y1 + ' Q' + (x1 + 12) + ' ' + (y1 + y2) / 2 + ' ' + x2 + ' ' + y2 + '"/><path d="M' + (x2 - 7) + ' ' + (y2 - s * 8) + ' L' + x2 + ' ' + y2 + ' L' + (x2 + 8) + ' ' + (y2 - s * 7) + '"/>';
    }).join('');
  });
}
new ResizeObserver(drawPenArrows).observe(document.body);
if (document.fonts) document.fonts.ready.then(drawPenArrows);

timing(); defaultDir(); sched(false); renderFlashcard();
