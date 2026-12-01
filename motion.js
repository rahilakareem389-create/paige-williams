/* Section open/close + text reveals on scroll.
   - Each section (after the hero) opens like a curtain when it enters and closes again when it leaves.
   - h2 headings reveal word by word; paragraphs, cards, logos, form rows fade up in sequence.
   Uses opacity + the `translate` property, so existing hover transforms keep working. */
(function () {
  if (!('IntersectionObserver' in window)) return;
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var root = document.documentElement;
  root.classList.add('m-on');

  // Elements whose text other scripts rewrite, or that have their own motion
  var SKIP = '#keynotes-heading, #knPill, #knSub, .pw-kn-visual, .pw-kn-gl, .pw-kn-float, script, style, svg *';
  var ITEMS = 'h3, p, li, article, form, .pw-kn-card, .cred, img, .pw-btn-light, .pw-card-link, .pw-kn-bottom-bar, .pw-footer a, .pw-footer .brand';

  function splitWords(el) {
    if (el.dataset.mSplit) return;
    el.dataset.mSplit = '1';
    var idx = 0;
    (function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          var parts = n.textContent.split(/(\s+)/);
          var frag = document.createDocumentFragment();
          parts.forEach(function (p) {
            if (!p) return;
            if (/^\s+$/.test(p)) { frag.appendChild(document.createTextNode(p)); return; }
            var mask = document.createElement('span'); mask.className = 'm-w';
            var inner = document.createElement('span'); inner.className = 'm-wi';
            inner.style.transitionDelay = (idx++ * 55) + 'ms';
            inner.textContent = p; mask.appendChild(inner); frag.appendChild(mask);
          });
          n.parentNode.replaceChild(frag, n);
        } else if (n.nodeType === 1 && n.tagName !== 'BR') {
          walk(n);
        }
      });
    })(el);
  }

  function prepare(sec) {
    sec.classList.add('m-sec');
    sec.querySelectorAll('h2').forEach(function (h) {
      if (!h.matches(SKIP) && !h.closest(SKIP)) { splitWords(h); h.classList.add('m-split'); }
      else h.classList.add('m-item');
    });
    var picked = [];
    sec.querySelectorAll(ITEMS + ', [class*="eyebrow"], #keynotes-heading, #knPill, #knSub').forEach(function (el) {
      if (el.closest('.pw-kn-gl') || el.closest('.m-split') || el.closest('.trust-track')) return;
      if (picked.some(function (p) { return p.contains(el); })) return;
      picked.push(el);
    });
    picked.forEach(function (el, i) {
      el.classList.add('m-item');
      el.style.setProperty('--m-d', Math.min(i * 70, 700) + 'ms');
    });
  }

  var secs = document.querySelectorAll('main section:not(.hero), body > section:not(.hero), .pw-footer');
  var list = [];
  secs.forEach(function (s) { if (list.indexOf(s) < 0) list.push(s); });
  list.forEach(prepare);

  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      var s = e.target;
      if (e.isIntersecting && e.intersectionRatio > 0.12) {
        s.classList.add('m-in');
        clearTimeout(s._mT);
        s._mT = setTimeout(function () { if (s.classList.contains('m-in')) s.classList.add('m-done'); }, 1300);
      } else if (!e.isIntersecting) {
        // fully off screen: close it so it opens again next time
        clearTimeout(s._mT);
        s.classList.remove('m-done');
        s.classList.remove('m-in');
      }
    });
  }, { threshold: [0, 0.12, 0.3] });
  list.forEach(function (s) { io.observe(s); });
})();
