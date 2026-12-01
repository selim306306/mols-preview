/* Preview-only guard: no real WhatsApp messages, no booking from the test site. */
(function () {
  function lock() {
    document.querySelectorAll('a[href*="wa.me"]').forEach(function (a) {
      a.setAttribute('href', '#');
      a.removeAttribute('target');
      a.setAttribute('title', 'معطّل في النسخة التجريبية');
      a.classList.add('pv-off');
    });
    var f = document.getElementById('reserve-form');
    if (f && !f.dataset.pv) {
      f.dataset.pv = '1';
      var n = document.createElement('p');
      n.className = 'pv-note';
      n.textContent = 'نسخة تجريبية: الحجز هنا للتجربة فقط ولا يُرسل شيئًا إلى أمين المكتبة.';
      f.prepend(n);
    }
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a.pv-off'); if (a) e.preventDefault();
  });
  lock();
  new MutationObserver(lock).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['href'] });
})();
