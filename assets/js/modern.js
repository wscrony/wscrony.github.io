/* Modern UI enhancements: theme toggle, section cards, timeline,
   PC-membership chips and an "On this page" navigator.
   Progressive enhancement only: the page reads fine without it. */
(function () {
  'use strict';

  var root = document.documentElement;

  /* ---------- Theme toggle ---------- */
  function setTheme(t) {
    root.setAttribute('data-theme', t);
    try { localStorage.setItem('theme', t); } catch (e) {}
  }
  var toggle = document.querySelector('.theme-toggle');
  if (toggle) {
    toggle.addEventListener('click', function () {
      setTheme(root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark');
    });
  }

  /* ---------- Masthead shadow on scroll ---------- */
  var masthead = document.querySelector('.masthead');
  function onScroll() {
    if (masthead) masthead.classList.toggle('is-scrolled', window.scrollY > 8);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- Home page structure ---------- */
  var content = document.querySelector('.page__content');
  if (!content || !document.querySelector('.hl-cards')) return;

  // Wrap the intro paragraphs and each H1 + following siblings into sections.
  var sections = [];
  var intro = document.createElement('div');
  intro.className = 'intro';
  var current = intro;
  var nodes = Array.prototype.slice.call(content.childNodes);
  content.insertBefore(intro, content.firstChild);
  nodes.forEach(function (node) {
    if (node.nodeType === 1 && node.tagName === 'H1') {
      current = document.createElement('section');
      current.className = 'cv-section';
      if (node.id) {
        current.id = node.id;
        node.removeAttribute('id');
      }
      content.appendChild(current);
      sections.push({ el: current, title: node.textContent.trim() });
    }
    current.appendChild(node);
  });

  function sectionByTitle(re) {
    for (var i = 0; i < sections.length; i++) {
      if (re.test(sections[i].title)) return sections[i].el;
    }
    return null;
  }

  // Professional Experience -> timeline with a date column.
  var exp = sectionByTitle(/experience/i);
  if (exp) {
    var dateRe = /^\s*(\d{4}(?:\.\d{1,2})?(?:\s*[-–]\s*(?:present|\d{4}(?:\.\d{1,2})?))?)\s*,\s*/i;
    Array.prototype.forEach.call(exp.querySelectorAll(':scope > ul'), function (ul) {
      ul.classList.add('timeline');
      Array.prototype.forEach.call(ul.children, function (li) {
        var first = li.firstChild;
        if (!first || first.nodeType !== 3) return;
        var m = first.nodeValue.match(dateRe);
        if (!m) return;
        first.nodeValue = first.nodeValue.slice(m[0].length);
        var date = document.createElement('span');
        date.className = 'timeline__date';
        date.textContent = m[1].replace(/\s*[-–]\s*/, ' – ');
        if (/present/i.test(m[1])) li.classList.add('is-current');
        var body = document.createElement('span');
        body.className = 'timeline__body';
        while (li.firstChild) body.appendChild(li.firstChild);
        li.appendChild(date);
        li.appendChild(body);
      });
    });
  }

  // Selected PC Memberships -> venue + year chips.
  var pc = sectionByTitle(/pc member/i);
  if (pc) {
    Array.prototype.forEach.call(pc.querySelectorAll(':scope > ul'), function (ul) {
      ul.classList.add('venues');
      Array.prototype.forEach.call(ul.children, function (li) {
        var venue = document.createElement('span');
        venue.className = 'venue__name';
        var rest = '';
        var found = false;
        Array.prototype.slice.call(li.childNodes).forEach(function (n) {
          if (found) { rest += n.textContent; li.removeChild(n); return; }
          if (n.nodeType === 3 && n.nodeValue.indexOf(':') !== -1) {
            var i = n.nodeValue.indexOf(':');
            var before = n.nodeValue.slice(0, i);
            rest += n.nodeValue.slice(i + 1);
            if (before.trim()) venue.appendChild(document.createTextNode(before));
            li.removeChild(n);
            found = true;
            return;
          }
          venue.appendChild(n);
        });
        if (!found) { while (venue.firstChild) li.appendChild(venue.firstChild); return; }
        var years = document.createElement('span');
        years.className = 'venue__years';
        var yr = /(\d{4})(?:\s*\(([^)]*)\))?/g, m;
        while ((m = yr.exec(rest))) {
          var chip = document.createElement('span');
          chip.className = 'chip';
          chip.textContent = m[1];
          if (m[2]) {
            var note = document.createElement('em');
            note.textContent = m[2];
            chip.appendChild(note);
          }
          years.appendChild(chip);
        }
        li.appendChild(venue);
        li.appendChild(years);
      });
    });
  }

  // Research Interests -> tag cloud.
  var ri = sectionByTitle(/research interests/i);
  if (ri) {
    Array.prototype.forEach.call(ri.querySelectorAll(':scope > ol, :scope > ul'), function (l) {
      l.classList.add('tags');
    });
  }

  /* ---------- On this page navigator ---------- */
  var sidebar = document.querySelector('.sidebar');
  if (sidebar && sections.length > 2) {
    var nav = document.createElement('nav');
    nav.className = 'page-toc';
    nav.setAttribute('aria-label', 'On this page');
    var heading = document.createElement('p');
    heading.className = 'page-toc__title';
    heading.textContent = 'On this page';
    nav.appendChild(heading);
    var list = document.createElement('ul');
    var links = [];
    sections.forEach(function (s) {
      if (!s.el.id) return;
      var li = document.createElement('li');
      var a = document.createElement('a');
      a.href = '#' + s.el.id;
      a.textContent = s.title;
      li.appendChild(a);
      list.appendChild(li);
      links.push({ a: a, el: s.el });
    });
    nav.appendChild(list);
    sidebar.appendChild(nav);

    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (!e.isIntersecting) return;
          links.forEach(function (l) {
            var on = l.el === e.target;
            l.a.classList.toggle('is-active', on);
          });
        });
      }, { rootMargin: '-20% 0px -70% 0px' });
      links.forEach(function (l) { io.observe(l.el); });
    }
  }

  /* ---------- Reveal on scroll ---------- */
  if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    root.classList.add('reveal-ready');
    var ro = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('is-visible'); ro.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px' });
    sections.forEach(function (s) { ro.observe(s.el); });
    // Safety net: never leave content hidden if the observer does not fire.
    setTimeout(function () { sections.forEach(function (s) { s.el.classList.add('is-visible'); }); }, 1200);
  }
})();
