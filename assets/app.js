/* ===== MOLS Library Portal — app.js ===== */
(function () {
  'use strict';

  var DATA_URL = 'data/portal-data.json?v=' + Date.now();
  var state = { data: null, books: [], topic: '', query: '', showcaseIdx: 0, showcaseTimer: null };

  var GRADIENTS = [
    'linear-gradient(150deg,#1f3a5f,#12a594)',
    'linear-gradient(150deg,#4c1d95,#7c3aed)',
    'linear-gradient(150deg,#7c2d12,#f5842a)',
    'linear-gradient(150deg,#134e4a,#12a594)',
    'linear-gradient(150deg,#831843,#db2777)',
    'linear-gradient(150deg,#1e3a8a,#0891b2)',
    'linear-gradient(150deg,#3f3f06,#c9a227)'
  ];

  function $(s) { return document.querySelector(s); }
  function el(tag, cls, html) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* ---------- load ---------- */
  fetch(DATA_URL).then(function (r) { return r.json(); }).then(function (data) {
    state.data = data;
    state.books = Array.isArray(data.books) ? data.books : [];
    renderIdentity(data);
    renderStats(data);
    renderShowcase();
    renderTopics();
    renderCatalog();
    renderHonor(data);
    renderAbout(data);
    buildDatalist();
    renderHome(data);
  }).catch(function () {
    $('#catalog-empty').hidden = false;
  });

  /* ---------- identity ---------- */
  function renderIdentity(d) {
    var school = (d.school && d.school.name) || 'مدرسة مكة المكرمة الرسمية لغات';
    var shortName = (d.school && d.school.shortName) || 'MOLS';
    ['brand-school', 'hero-school'].forEach(function (id) { var n = document.getElementById(id); if (n) n.textContent = 'مكتبة ' + school; });
    document.title = shortName + ' | مكتبة ' + school;
    var bs = $('#brand-short');
    if (bs) {
      var gov = (d.school && d.school.governorate) || '';
      var edu = (d.school && d.school.educationalAdmin) || '';
      var sub = [gov ? 'محافظة ' + gov : '', edu].filter(Boolean).join(' - ');
      bs.textContent = sub || (shortName + ' Library Portal');
    }
    var fs = $('#footer-school'); if (fs) fs.textContent = 'إدارة ' + school;
    var ao = $('#about-official'); if (ao) ao.hidden = true;
    var days = (d.school && d.school.libraryDays) || '';
    if (days) {
      $('#hero-days').textContent = 'أمين المكتبة موجود يومي ' + days + ' — تُجهَّز الكتب المحجوزة للاستلام في هذين اليومين';
      $('#reserve-days-note').textContent = 'يومي ' + days;
    }
  }

  /* ---------- stats ---------- */
  function renderStats(d) {
    var s = d.stats || {};
    document.querySelectorAll('.stat-num').forEach(function (n) {
      var key = n.getAttribute('data-stat');
      var target = parseInt(s[key], 10) || 0;
      countUp(n, target);
    });
  }
  function countUp(node, target) {
    if (target <= 0) { node.textContent = '0'; return; }
    var start = null, dur = 1400;
    function step(ts) {
      if (!start) start = ts;
      var p = Math.min((ts - start) / dur, 1);
      var eased = 1 - Math.pow(1 - p, 3);
      node.textContent = Math.round(target * eased).toLocaleString('en-US');
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  /* ---------- showcase (auto ad cards) ---------- */
  function renderShowcase() {
    var wrap = $('#showcase'), section = $('#showcase-section');
    var books = state.books.slice();
    if (!books.length) { section.hidden = true; return; }
    section.hidden = false;
    var withCover = books.filter(function (b) { return b.cover; });
    var pool = withCover.length >= 3 ? withCover : books;
    // deterministic-ish shuffle
    pool = pool.slice().sort(function () { return Math.random() - .5; });
    var pages = [];
    for (var i = 0; i < pool.length; i += 3) pages.push(pool.slice(i, i + 3));
    pages = pages.slice(0, 5);

    function draw(idx) {
      wrap.innerHTML = '';
      pages[idx].forEach(function (b, j) {
        var g = GRADIENTS[(idx * 3 + j) % GRADIENTS.length];
        var card = el('div', 'ad-card');
        card.style.background = g;
        if (b.cover) {
          card.style.backgroundImage = 'linear-gradient(200deg, rgba(10,20,35,.15) 20%, rgba(10,20,35,.82)), url("' + esc(b.cover) + '")';
          card.style.backgroundSize = 'cover';
          card.style.backgroundPosition = 'center';
        }
        card.style.animationDelay = (j * 90) + 'ms';
        card.appendChild(el('span', 'ad-tag', esc(b.topic || 'من المكتبة')));
        card.appendChild(el('div', 'ad-title', esc(b.title)));
        if (b.author) card.appendChild(el('div', 'ad-author', 'تأليف: ' + esc(b.author)));
        var cta = el('div', 'ad-cta');
        var a = el('a', null, 'احجزه الآن');
        a.href = '#reserve';
        a.addEventListener('click', function () { prefillReserve(b.title); });
        cta.appendChild(a);
        card.appendChild(cta);
        wrap.appendChild(card);
      });
      var dots = el('div', 'showcase-dots');
      pages.forEach(function (_, k) {
        var b = el('button', k === idx ? 'on' : '');
        b.setAttribute('aria-label', 'مجموعة ' + (k + 1));
        b.addEventListener('click', function () { stopAuto(); draw(k); startAuto(k); });
        dots.appendChild(b);
      });
      wrap.appendChild(dots);
      state.showcaseIdx = idx;
    }
    function startAuto(from) {
      state.showcaseTimer = setInterval(function () { draw((state.showcaseIdx + 1) % pages.length); }, 6000);
    }
    function stopAuto() { clearInterval(state.showcaseTimer); }
    draw(0);
    if (pages.length > 1) startAuto(0);
    wrap.addEventListener('mouseenter', stopAuto);
    wrap.addEventListener('mouseleave', function () { startAuto(state.showcaseIdx); });
  }

  /* ---------- catalog ---------- */
  function bookTopics() {
    var t = {};
    state.books.forEach(function (b) { if (b.topic) t[b.topic] = 1; });
    return Object.keys(t);
  }
  function renderTopics() {
    var box = $('#topic-chips');
    box.innerHTML = '';
    var all = el('button', 'chip on', 'الكل');
    all.addEventListener('click', function () { setTopic('', all); });
    box.appendChild(all);
    bookTopics().forEach(function (t) {
      var c = el('button', 'chip', esc(t));
      c.addEventListener('click', function () { setTopic(t, c); });
      box.appendChild(c);
    });
  }
  function setTopic(t, btn) {
    state.topic = t;
    document.querySelectorAll('#topic-chips .chip').forEach(function (c) { c.classList.remove('on'); });
    btn.classList.add('on');
    renderCatalog();
  }
  function matches(b) {
    var q = state.query.trim();
    if (state.topic && b.topic !== state.topic) return false;
    if (!q) return true;
    q = q.toLowerCase();
    return [b.title, b.author, b.topic, b.summary].join(' ').toLowerCase().indexOf(q) !== -1;
  }
  function renderCatalog() {
    var grid = $('#books-grid');
    var secC = $('#catalog');
    if (secC) secC.hidden = !(state.query || state.books.length || state.forced);
    var list = state.books.filter(matches);
    grid.innerHTML = '';
    var empty = $('#catalog-empty');
    var count = $('#catalog-count');
    if (!state.books.length) { empty.hidden = false; empty.querySelector('p').textContent = 'الفهرس قيد التحديث — تابعنا قريباً.'; count.textContent = ''; return; }
    if (!list.length) { empty.hidden = false; empty.querySelector('p').textContent = 'لا توجد نتائج مطابقة — جرّب كلمة أخرى.'; count.textContent = ''; return; }
    empty.hidden = true;
    count.textContent = 'يعرض ' + list.length.toLocaleString('en-US') + ' من أصل ' + state.books.length.toLocaleString('en-US') + ' كتاباً';
    var MAX = 60;
    list.slice(0, MAX).forEach(function (b, i) {
      var card = el('div', 'book-card');
      var cover = el('div', 'book-cover');
      cover.style.background = GRADIENTS[i % GRADIENTS.length];
      if (b.cover) {
        var img = el('img'); img.src = b.cover; img.alt = ''; img.loading = 'lazy';
        img.onerror = function () { img.remove(); };
        cover.appendChild(img);
      }
      cover.appendChild(el('span', null, esc((b.title || '؟').trim().charAt(0))));
      card.appendChild(cover);
      var body = el('div', 'book-body');
      if (b.topic) body.appendChild(el('div', 'book-topic', esc(b.topic)));
      body.appendChild(el('div', 'book-title', esc(b.title)));
      if (b.author) body.appendChild(el('div', 'book-author', esc(b.author)));
      var meta = [];
      if (b.generalNo) meta.push('الرقم العام: ' + esc(b.generalNo));
      if (b.shelf) meta.push('الرف: ' + esc(b.shelf));
      if (meta.length) body.appendChild(el('div', 'book-meta', meta.join(' · ')));
      var btn = el('button', 'btn btn-outline', 'احجز هذا الكتاب');
      btn.addEventListener('click', function () {
        prefillReserve(b.title);
        openReserve();
      });
      body.appendChild(btn);
      card.appendChild(body);
      grid.appendChild(card);
    });
    if (list.length > MAX) {
      count.textContent += ' — استخدم البحث لتضييق النتائج';
    }
  }
  var searchTimer;
  $('#catalog-search').addEventListener('input', function (e) {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(function () { state.query = e.target.value; renderCatalog(); }, 180);
  });

  /* ---------- reservation ---------- */
  function buildDatalist() {
    var dl = $('#books-datalist');
    dl.innerHTML = '';
    state.books.forEach(function (b) {
      var o = el('option'); o.value = b.title; dl.appendChild(o);
    });
  }
  function prefillReserve(title) {
    $('#reserve-book-input').value = title || '';
  }
  function reservationText(r) {
    return [
      'حجز كتاب من بوابة المكتبة',
      'الكتاب: ' + r.book,
      'الاسم: ' + r.name,
      'الصف/الفصل: ' + (r.klass || '—'),
      'النوع: ' + r.type,
      r.notes ? 'ملاحظات: ' + r.notes : '',
      'التاريخ: ' + r.date
    ].filter(Boolean).join('\n');
  }
  $('#reserve-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var r = {
      book: $('#reserve-book-input').value.trim(),
      name: $('#reserve-name').value.trim(),
      klass: $('#reserve-class').value.trim(),
      type: $('#reserve-type').value,
      notes: $('#reserve-notes').value.trim(),
      date: new Date().toLocaleString('en-US'),
      ts: Date.now(),
      status: 'pending'
    };
    if (!r.book || !r.name) return;
    var stored = [];
    try { stored = JSON.parse(localStorage.getItem('molsprev_reservations') || '[]'); } catch (x) {}
    stored.push(r);
    localStorage.setItem('molsprev_reservations', JSON.stringify(stored));

    var phone = (state.data.librarian && state.data.librarian.whatsapp) || '201558104222';
    var wa = 'https://wa.me/' + String(phone).replace(/[^0-9]/g, '') + '?text=' + encodeURIComponent(reservationText(r));
    $('#reserve-whatsapp').href = wa;
    $('#reserve-done-text').textContent = 'سجّلنا حجز «' + r.book + '» باسم ' + r.name + '. اضغط زر واتساب ليصل الحجز إلى أمين المكتبة فوراً.';
    $('#reserve-form').hidden = true;
    $('#reserve-done').hidden = false;
  });
  $('#reserve-again').addEventListener('click', function () {
    $('#reserve-form').reset();
    $('#reserve-form').hidden = false;
    $('#reserve-done').hidden = true;
  });

  /* ---------- AI assistant (real AI via private Worker, no local fallback) ---------- */
  var AI_URL = 'https://fehras-ai.selim30630.workers.dev';
  var aiBusy = false;
  var aiForm = $('#ai-form');
  aiForm.addEventListener('submit', function (e) {
    e.preventDefault();
    if (aiBusy) return;
    var input = $('#ai-input');
    var text = input.value.trim();
    if (!text) return;
    var note = $('#ai-note');
    note.hidden = true;
    if (!state.books.length) {
      note.hidden = false;
      note.textContent = 'فهرس المكتبة قيد التحديث — سيعمل المساعد بمجرد إضافة الكتب إن شاء الله.';
      return;
    }
    if (text.length > 300) {
      note.hidden = false;
      note.textContent = 'اكتب سؤالك في جملة أقصر (حتى ٣٠٠ حرف).';
      return;
    }
    addMsg(text, 'user');
    input.value = '';
    aiBusy = true;
    var typing = addMsg('يكتب…', 'bot ai-msg-typing');
    askAI(text).then(function (reply) {
      aiBusy = false;
      typing.remove();
      addMsg(reply.text, 'bot');
      if (reply.books.length) {
        var box = el('div', 'ai-msg ai-msg-bot');
        var rec = el('div', 'ai-rec-books');
        reply.books.forEach(function (b) {
          var row = el('div', 'ai-rec-book');
          row.appendChild(el('span', 'dot'));
          row.appendChild(el('strong', null, esc(b.title)));
          if (b.author) row.appendChild(el('small', null, esc(b.author)));
          var a = el('a', null, 'احجزه');
          a.href = '#reserve';
          a.addEventListener('click', function () { prefillReserve(b.title); });
          row.appendChild(a);
          rec.appendChild(row);
        });
        box.appendChild(rec);
        $('#ai-messages').appendChild(box);
        scrollAi();
      }
    }).catch(function (err) {
      aiBusy = false;
      typing.remove();
      if (err && err.limit) {
        addMsg('وصل المساعد الذكي لحدّه اليومي من الأسئلة، ارجع إليه غداً بإذن الله. وفي الأثناء تصفّح الفهرس واحجز كتابك مباشرة.', 'bot');
      } else {
        addMsg('تعذّر الوصول للمساعد الذكي الآن — تحقق من الاتصال وحاول بعد قليل.', 'bot');
      }
    });
  });
  function addMsg(text, kind) {
    var m = el('div', 'ai-msg ai-msg-' + (kind.indexOf('user') !== -1 ? 'user' : 'bot') + (kind.indexOf('typing') !== -1 ? ' ai-msg-typing' : ''), esc(text));
    $('#ai-messages').appendChild(m);
    scrollAi();
    return m;
  }
  function scrollAi() {
    var box = $('#ai-messages');
    box.scrollTop = box.scrollHeight;
  }
  function askAI(userText) {
    var list = state.books.slice(0, 80);
    var payload = {
      mode: 'mols',
      q: userText,
      books: list.map(function (b, i) { return { id: String(i + 1), t: b.title || '', a: b.author || '', c: b.topic || '' }; })
    };
    var ctl = window.AbortController ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctl) ctl.abort(); }, 25000);
    return fetch(AI_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: ctl ? ctl.signal : undefined
    }).then(function (r) {
      clearTimeout(timer);
      if (r.status === 429) { var e = new Error('limit'); e.limit = true; throw e; }
      if (!r.ok) throw new Error('ai ' + r.status);
      return r.json();
    }).then(function (j) {
      if (!j || !j.a) throw new Error('empty');
      var books = [];
      (j.ids || []).forEach(function (id) {
        var b = list[parseInt(id, 10) - 1];
        if (b && books.indexOf(b) === -1) books.push(b);
      });
      if (!books.length) {
        list.forEach(function (b) {
          if (b.title && b.title.length > 2 && j.a.indexOf(b.title) !== -1 && books.indexOf(b) === -1) books.push(b);
        });
      }
      return { text: j.a, books: books.slice(0, 3) };
    });
  }

  /* ---------- honor board ---------- */
  function renderHonor(d) {
    var h = d.honor || {};
    var card = $('#honor-card');
    if (!h.student) return;
    card.innerHTML =
      '<div class="honor-trophy">🏆</div>' +
      (h.week ? '<div class="honor-week">' + esc(h.week) + '</div>' : '') +
      '<div class="honor-name">' + esc(h.student) + '</div>' +
      (h.klass ? '<div class="honor-class">' + esc(h.klass) + '</div>' : '') +
      (h.achievement ? '<div class="honor-achievement">' + esc(h.achievement) + '</div>' : '');
  }

  /* ---------- about ---------- */
  function renderAbout(d) {
    var s = d.school || {};
    var deputies = (s.deputies || []).map(function (x) {
      if (!x) return '';
      if (typeof x === 'string') return x;
      if (!x.name) return '';
      return x.role ? (x.role + ': ' + x.name) : x.name;
    }).filter(Boolean);
    var items = [
      ['اسم المدرسة', s.name],
      ['مدير المدرسة', s.principal],
      ['أمين المكتبة', d.librarian && d.librarian.name],
      ['وكلاء المدرسة', deputies.join('\n')],
      ['موعد المكتبة', s.libraryDays ? 'يومي ' + s.libraryDays : '']
    ].filter(function (x) { return x[1]; });
    var grid = $('#about-grid');
    grid.innerHTML = '';
    items.forEach(function (x) {
      var it = el('div', 'about-item' + ((x[0] === 'اسم المدرسة' || x[0] === 'وكلاء المدرسة' || x[0] === 'موعد المكتبة') ? ' wide' : ''));
      it.appendChild(el('div', 'about-label', esc(x[0])));
      it.appendChild(el('div', 'about-value', esc(x[1])));
      grid.appendChild(it);
    });
    if (!items.length) {
      grid.appendChild(el('p', 'muted', 'ستُضاف بيانات المدرسة قريباً.'));
    }
  }


  /* ---------- home (portal front page) ---------- */
  function renderHome(d) {
    var dt = $('#tb-date');
    if (dt) { try { dt.textContent = new Date().toLocaleDateString('ar-EG-u-nu-latn', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }); } catch (e) {} }
    var sch = (d.school && d.school.name) || '';
    var tn = $('#tb-name'); if (tn && sch) tn.textContent = sch;
    var lib = d.librarian || {};
    var wa = lib.whatsapp ? 'https://wa.me/' + String(lib.whatsapp).replace(/\D/g, '') : '';
    ['svc-wa', 'foot-wa', 'tb-contact'].forEach(function (id) { var a = document.getElementById(id); if (a && wa) { a.href = wa; a.target = '_blank'; a.rel = 'noopener'; } });
    var sn = $('#svc-name'); if (sn && lib.name) sn.textContent = lib.name;
    // stats strip: only real, non-zero numbers
    var s = d.stats || {};
    var count = { books: Math.max(parseInt(s.books, 10) || 0, state.books.length), students: parseInt(s.students, 10) || 0, loans: parseInt(s.loans, 10) || 0 };
    var shown = 0;
    document.querySelectorAll('#strip-stats .ss').forEach(function (n) {
      var k = n.getAttribute('data-key');
      if (count[k] > 0) { shown++; countUp(n.querySelector('.stat-num'), count[k]); n.hidden = false; } else { n.hidden = true; }
    });
    var ss = $('#strip-stats'); if (ss) ss.hidden = !shown;
    // latest books: last added, real catalog only
    var box = $('#latest-books'), empty = $('#latest-empty');
    if (box) {
      box.innerHTML = '';
      var last = state.books.slice(-4).reverse();
      last.forEach(function (b, i) {
        var c = el('div', 'lb');
        var cv = el('div', 'lb-cover', '<span>' + esc((b.title || '؟').trim().charAt(0)) + '</span>');
        cv.style.background = GRADIENTS[i % GRADIENTS.length];
        if (b.cover) { var im = el('img'); im.src = b.cover; im.alt = ''; im.loading = 'lazy'; im.onerror = function () { im.remove(); }; cv.appendChild(im); }
        c.appendChild(cv);
        c.appendChild(el('strong', null, esc(b.title)));
        c.appendChild(el('small', null, esc(b.author || b.topic || '')));
        var a = el('a', null, 'تفاصيل الكتاب'); a.href = '#reserve';
        a.addEventListener('click', function () { prefillReserve(b.title); });
        c.appendChild(a);
        box.appendChild(c);
      });
      if (empty) empty.hidden = last.length > 0;
    }
  }
  /* ---------- booking popup + catalog reveal ---------- */
  var resSec = $('#reserve');
  function openReserve() { resSec.classList.add('open'); document.body.classList.add('modal-open'); var i = $('#reserve-book-input'); if (i && !i.value) { try { i.focus({ preventScroll: true }); } catch (e) {} } }
  function closeReserve() { resSec.classList.remove('open'); document.body.classList.remove('modal-open'); }
  (function () {
    var cb = el('button', 'res-close', '✕'); cb.type = 'button'; cb.setAttribute('aria-label', 'إغلاق');
    cb.addEventListener('click', closeReserve);
    var box = resSec.querySelector('.container'); box.insertBefore(cb, box.firstChild);
    resSec.addEventListener('click', function (e) { if (e.target === resSec) closeReserve(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeReserve(); });
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href="#reserve"]');
      if (a) { e.preventDefault(); openReserve(); return; }
      var c = e.target.closest && e.target.closest('a[href="#catalog"]');
      if (c) { state.forced = true; renderCatalog(); }
    });
  })();
  var hs = $('#hh-search');
  if (hs) hs.addEventListener('submit', function (e) {
    e.preventDefault();
    var q = $('#hh-q').value; var cs = $('#catalog-search');
    state.forced = true;
    if (cs) { cs.value = q; state.query = q; }
    renderCatalog();
    document.getElementById('catalog').scrollIntoView({ behavior: 'smooth' });
  });

  /* ---------- chrome ---------- */
  var nav = $('#main-nav');
  $('#nav-toggle').addEventListener('click', function () { nav.classList.toggle('open'); });
  nav.addEventListener('click', function (e) { if (e.target.tagName === 'A') nav.classList.remove('open'); });
  var toTop = $('#to-top');
  window.addEventListener('scroll', function () { toTop.hidden = window.scrollY < 500; });
  toTop.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); });
})();
