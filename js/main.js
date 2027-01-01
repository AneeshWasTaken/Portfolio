/* Aneesh Rawat portfolio — behaviour, scroll motion and gallery.
   Portfolio items come from content/projects.json (see README.md).
   No dependencies, no build step. */
(function () {
  'use strict';

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  var html = document.documentElement;
  var SVG_NS = 'http://www.w3.org/2000/svg';

  /* ---------- tiny helpers ---------- */
  function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function el(tag, props, children) {
    var node = document.createElement(tag);
    Object.keys(props || {}).forEach(function (k) {
      if (k === 'class') node.className = props[k];
      else if (k === 'text') node.textContent = props[k];
      else node.setAttribute(k, props[k]);
    });
    (children || []).forEach(function (c) { if (c) node.appendChild(c); });
    return node;
  }
  function icon(id) {
    var svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('class', 'icon');
    svg.setAttribute('aria-hidden', 'true');
    var use = document.createElementNS(SVG_NS, 'use');
    use.setAttribute('href', '#' + id);
    svg.appendChild(use);
    return svg;
  }
  function seeded(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return function () {
      h += 0x6d2b79f5;
      var t = Math.imul(h ^ (h >>> 15), 1 | h);
      t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* ==========================================================================
     STATIC UI: year, clock, ticker, mobile nav, nav highlight
     ========================================================================== */
  var yearEl = $('#year');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  // Live IST clock in the footer
  (function clock() {
    var elClock = $('#local-time');
    if (!elClock) return;
    try {
      var fmt = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23'
      });
      function tick() { elClock.textContent = fmt.format(new Date()); }
      tick();
      setInterval(tick, 1000);
    } catch (e) {
      elClock.textContent = '--:--:--';
    }
  })();

  // Duplicate the ticker group so the -50% loop is seamless
  (function ticker() {
    var track = $('#ticker-track');
    if (!track) return;
    var group = $('.ticker-group', track);
    if (group) track.appendChild(group.cloneNode(true));
  })();

  // Mobile navigation
  var navToggle = $('.nav-toggle');
  var navLinks = $('#site-nav');
  function setNav(open) {
    if (!navLinks || !navToggle) return;
    navLinks.classList.toggle('open', open);
    navToggle.setAttribute('aria-expanded', String(open));
    navToggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    document.body.classList.toggle('nav-open', open);
  }
  if (navToggle && navLinks) {
    navToggle.addEventListener('click', function () { setNav(!navLinks.classList.contains('open')); });
    $$('a', navLinks).forEach(function (a) { a.addEventListener('click', function () { setNav(false); }); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && navLinks.classList.contains('open')) { setNav(false); navToggle.focus(); }
    });
  }

  // Highlight the nav link for the section in view
  if ('IntersectionObserver' in window) {
    var navMap = {};
    $$('.nav-links a[href^="#"]:not(.nav-cta)').forEach(function (a) { navMap[a.getAttribute('href').slice(1)] = a; });
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        var link = navMap[en.target.id];
        if (!link) return;
        if (en.isIntersecting) {
          Object.keys(navMap).forEach(function (id) {
            if (id === en.target.id) navMap[id].setAttribute('aria-current', 'true');
            else navMap[id].removeAttribute('aria-current');
          });
        } else if (link.getAttribute('aria-current')) {
          // Back in the hero or a gap between sections: no link is "current".
          link.removeAttribute('aria-current');
        }
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    Object.keys(navMap).forEach(function (id) { var s = document.getElementById(id); if (s) spy.observe(s); });
  }

  /* ==========================================================================
     LOADER
     ========================================================================== */
  function startLoader() {
    var loader = $('#loader');
    var countEl = $('#loader-count');
    var barEl = $('#loader-bar');
    var finished = false;

    function finish() {
      if (finished) return;
      finished = true;
      html.classList.add('loaded');
      setTimeout(afterLoad, 200);
    }

    if (!loader || reduceMotion.matches) {
      if (countEl) countEl.textContent = '100';
      if (barEl) barEl.style.width = '100%';
      html.classList.add('loaded');
      afterLoad();
      return;
    }

    var start = null;
    var DURATION = 950;
    function step(ts) {
      if (finished) return;
      if (start === null) start = ts;
      var p = clamp((ts - start) / DURATION, 0, 1);
      var eased = 1 - Math.pow(1 - p, 3);
      if (countEl) countEl.textContent = pad2(Math.round(eased * 100));
      if (barEl) barEl.style.width = (eased * 100).toFixed(1) + '%';
      if (p < 1) requestAnimationFrame(step);
      else finish();
    }
    requestAnimationFrame(step);
    setTimeout(finish, 1700); // failsafe if rAF is throttled (background tab etc.)
  }

  function afterLoad() {
    initReveal();
    initScrubText();
    measureWork();
    setActiveStep(0);
    requestScrollUpdate();
  }

  /* ==========================================================================
     REVEAL ON SCROLL
     ========================================================================== */
  function initReveal() {
    var items = $$('.reveal:not(.in)');
    if (!('IntersectionObserver' in window) || reduceMotion.matches) {
      items.forEach(function (n) { n.classList.add('in'); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -7% 0px', threshold: 0.08 });
    items.forEach(function (n) { io.observe(n); });
  }

  /* ==========================================================================
     SCRUB TEXT (manifesto words light up as you scroll)
     ========================================================================== */
  var scrubWords = [];
  function initScrubText() {
    var root = $('#scrub-text');
    if (!root || scrubWords.length) return;
    function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (child) {
        if (child.nodeType === 3) {
          var parts = child.nodeValue.split(/(\s+)/);
          var frag = document.createDocumentFragment();
          parts.forEach(function (part) {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
            var span = document.createElement('span');
            span.className = 'w';
            span.textContent = part;
            frag.appendChild(span);
            scrubWords.push(span);
          });
          node.replaceChild(frag, child);
        } else if (child.nodeType === 1 && child.tagName !== 'BR') {
          walk(child);
        }
      });
    }
    walk(root);
    if (reduceMotion.matches) {
      scrubWords.forEach(function (w) { w.classList.add('is-on'); });
    }
  }
  var lastWordCount = -1;

  /* ==========================================================================
     VIDEO URL HANDLING / ART
     ========================================================================== */
  function parseVideo(raw) {
    var none = { type: 'none' };
    if (!raw || typeof raw !== 'string') return none;
    var u;
    try { u = new URL(raw, window.location.href); } catch (e) { return none; }
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return none; // blocks javascript: etc.
    var host = u.hostname.replace(/^www\./, '').replace(/^m\./, '');
    var id = '';

    if (host === 'youtu.be') id = u.pathname.slice(1).split('/')[0];
    else if (host === 'youtube.com' || host === 'music.youtube.com') {
      var m = u.pathname.match(/^\/(?:shorts|embed|live)\/([\w-]{11})/);
      id = m ? m[1] : u.searchParams.get('v') || '';
    }
    if (/^[\w-]{11}$/.test(id)) {
      return {
        type: 'youtube', href: u.href,
        embed: 'https://www.youtube-nocookie.com/embed/' + id + '?rel=0&playsinline=1',
        thumb: 'https://i.ytimg.com/vi/' + id + '/hqdefault.jpg',
        shorts: /\/shorts\//.test(u.pathname)
      };
    }
    if (host === 'vimeo.com' || host === 'player.vimeo.com') {
      var vm = u.pathname.match(/(\d{6,})/);
      if (vm) return { type: 'vimeo', href: u.href, embed: 'https://player.vimeo.com/video/' + vm[1] };
    }
    if (host === 'drive.google.com') {
      var dm = u.pathname.match(/\/file\/d\/([\w-]+)/) || (u.searchParams.get('id') ? [null, u.searchParams.get('id')] : null);
      if (dm && /^[\w-]+$/.test(dm[1])) return { type: 'drive', href: u.href, embed: 'https://drive.google.com/file/d/' + dm[1] + '/preview' };
    }
    if (/\.(mp4|webm|mov|m4v)$/i.test(u.pathname)) return { type: 'file', href: u.href, src: u.href };
    return { type: 'external', href: u.href, host: host };
  }

  function parseAspect(a) {
    var m = typeof a === 'string' && a.match(/^(\d{1,3}):(\d{1,3})$/);
    if (!m || +m[1] === 0 || +m[2] === 0) return { css: '16 / 9', vertical: false, label: '16:9' };
    return { css: m[1] + ' / ' + m[2], vertical: +m[2] > +m[1], label: m[1] + ':' + m[2] };
  }

  function placeholderArt(id) {
    var rnd = seeded(id || 'project');
    var parts = ['<svg class="art" viewBox="0 0 320 560" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">',
      '<rect width="320" height="560" fill="#121217"/>'];
    for (var t = 0; t < 11; t++) {
      var x = -rnd() * 40, y = 40 + t * 46;
      while (x < 330) {
        var w = 34 + Math.round(rnd() * 96);
        var hi = rnd() > 0.84;
        parts.push('<rect x="' + x.toFixed(1) + '" y="' + y + '" width="' + w + '" height="30" rx="6" fill="' +
          (hi ? 'rgba(200,255,61,0.2)' : 'rgba(255,255,255,0.06)') + '" stroke="' +
          (hi ? 'rgba(200,255,61,0.5)' : 'rgba(255,255,255,0.11)') + '"/>');
        x += w + 6;
      }
    }
    var px = 70 + Math.round(rnd() * 180);
    parts.push('<rect x="' + px + '" y="18" width="2" height="526" fill="#c8ff3d"/>',
      '<path d="M' + (px - 6) + ' 18 h14 l-7 10 z" fill="#c8ff3d"/></svg>');
    var wrap = document.createElement('div');
    wrap.innerHTML = parts.join('');
    return wrap.firstChild;
  }

  /* ==========================================================================
     PORTFOLIO GALLERY (horizontal pinned on desktop, stacked on mobile)
     ========================================================================== */
  var track = $('#project-grid');
  var filtersEl = $('#filters');
  var countEl = $('#work-count');
  var placeholderNote = $('#placeholder-note');
  var workSection = $('#work');
  var workBar = $('#work-bar');
  var workCurrent = $('#work-current');
  var workTotal = $('#work-total');
  var state = { categories: [], projects: [], active: 'all', pinned: false, slides: [] };
  var workMetrics = { top: 0, maxTranslate: 0, vh: 0 };

  function categoryLabel(id) {
    for (var i = 0; i < state.categories.length; i++) if (state.categories[i].id === id) return state.categories[i].label;
    return 'Other Projects';
  }

  function buildThumb(p, media) {
    var src = p.thumbnail || media.thumb || '';
    if (!src) return placeholderArt(p.id);
    var img = el('img', { src: src, alt: '', loading: 'lazy', decoding: 'async', width: '720', height: '1280' });
    img.addEventListener('error', function () { img.replaceWith(placeholderArt(p.id)); });
    return img;
  }

  var activePreview = null;
  function stopPreview() {
    if (!activePreview) return;
    activePreview.pause();
    activePreview.classList.remove('on');
    activePreview = null;
  }
  function attachPreview(thumbEl, p) {
    var pv = parseVideo(p.preview);
    if (pv.type !== 'file') return;
    var video = null;
    function start(e) {
      if (reduceMotion.matches) return;
      if (e && e.pointerType && e.pointerType !== 'mouse') return;
      if (!video) {
        video = el('video', { muted: '', loop: '', playsinline: '', preload: 'none', 'aria-hidden': 'true', tabindex: '-1' });
        video.muted = true;
        video.src = pv.src;
        video.addEventListener('playing', function () { video.classList.add('on'); });
        thumbEl.appendChild(video);
      }
      if (activePreview && activePreview !== video) stopPreview();
      activePreview = video;
      var pr = video.play();
      if (pr && pr.catch) pr.catch(function () {});
    }
    thumbEl.addEventListener('pointerenter', start);
    thumbEl.addEventListener('focus', function () { start(); });
    thumbEl.addEventListener('pointerleave', stopPreview);
    thumbEl.addEventListener('blur', stopPreview);
  }

  function buildCard(p, index, total) {
    var media = parseVideo(p.video);
    var playable = media.type !== 'none';
    var ar = parseAspect(p.aspect);
    var tag = playable ? 'button' : 'div';
    var thumbProps = { class: 'project-media' };
    if (playable) {
      thumbProps.type = 'button';
      thumbProps['aria-label'] = 'Play ' + p.title;
    }
    var thumb = el(tag, thumbProps);
    thumb.appendChild(buildThumb(p, media));
    if (p.placeholder) thumb.appendChild(el('span', { class: 'badge-ph', text: 'Placeholder' }));
    thumb.appendChild(el('span', { class: 'project-badge', text: categoryLabel(p.category) }));
    thumb.appendChild(el('span', { class: 'project-aspect', text: ar.label }));
    if (playable) {
      var play = el('span', { class: 'project-play', 'aria-hidden': 'true' });
      play.appendChild(icon('i-play'));
      thumb.appendChild(play);
      thumb.appendChild(el('span', { class: 'project-watch', text: 'Play edit' }));
      attachPreview(thumb, p);
      thumb.addEventListener('click', function () { openPlayer(p, thumb); });
    }

    var info = el('div', { class: 'project-info' });
    info.appendChild(el('span', { class: 'project-index', text: pad2(index + 1) + ' / ' + pad2(total) }));
    info.appendChild(el('p', { class: 'project-kicker', text: categoryLabel(p.category) }));
    info.appendChild(el('h3', { text: p.title }));
    if (p.description) info.appendChild(el('p', { class: 'project-desc', text: p.description }));
    if (Array.isArray(p.software) && p.software.length) {
      var tags = el('ul', { class: 'tags', 'aria-label': 'Software used' });
      p.software.forEach(function (s) { tags.appendChild(el('li', { text: s })); });
      info.appendChild(tags);
    }
    var cta = el('span', { class: 'project-cta' });
    cta.appendChild(document.createTextNode(media.type === 'youtube' || media.type === 'vimeo' ? 'Watch the edit' : playable ? 'Open project' : 'Case study'));
    cta.appendChild(icon('i-arrow'));
    info.appendChild(cta);

    var card = el('article', { class: 'project-slide' }, [thumb, info]);
    card.dataset.category = p.category;
    return card;
  }

  function visibleProjects() {
    return state.projects.filter(function (p) { return state.active === 'all' || p.category === state.active; });
  }

  function renderGrid() {
    stopPreview();
    track.textContent = '';
    var list = visibleProjects();
    state.slides = [];
    if (!list.length) {
      track.appendChild(el('p', { class: 'grid-message', text: 'No projects in this category yet.' }));
    } else {
      list.forEach(function (p, i) {
        var card = buildCard(p, i, list.length);
        track.appendChild(card);
        state.slides.push(card);
      });
    }
    if (countEl) {
      countEl.textContent = 'Showing ' + list.length + (list.length === 1 ? ' project' : ' projects') +
        (state.active === 'all' ? '' : ' in ' + categoryLabel(state.active)) + '.';
    }
    if (workCurrent) workCurrent.textContent = '01';
    if (workTotal) workTotal.textContent = pad2(list.length || 0);
    if (workBar) workBar.style.transform = 'scaleX(0)';
    measureWork();
  }

  function renderFilters() {
    if (!filtersEl) return;
    filtersEl.textContent = '';
    var used = {};
    state.projects.forEach(function (p) { used[p.category] = true; });
    var cats = state.categories.filter(function (c) { return used[c.id]; });
    if (state.active !== 'all' && !used[state.active]) state.active = 'all';
    if (cats.length < 2) return; // one category needs no filter bar
    var all = [{ id: 'all', label: 'All' }].concat(cats);
    all.forEach(function (c) {
      var b = el('button', {
        class: 'filter', type: 'button',
        'aria-pressed': String(c.id === state.active),
        'data-filter': c.id, text: c.label
      });
      b.addEventListener('click', function () {
        if (state.active === c.id) return;
        state.active = c.id;
        $$('.filter', filtersEl).forEach(function (f) { f.setAttribute('aria-pressed', String(f.dataset.filter === state.active)); });
        var rectTop = workSection.getBoundingClientRect().top;
        var inWork = rectTop <= 0 || rectTop < window.innerHeight * 0.5;
        renderGrid();
        if (inWork) {
          // Keep the visitor at the top of the pinned section after the track resizes.
          window.scrollTo(0, Math.max(0, workSection.getBoundingClientRect().top + window.scrollY));
        }
        requestScrollUpdate();
      });
      filtersEl.appendChild(b);
    });
  }

  function showGridError(msg) {
    track.textContent = '';
    track.appendChild(el('p', { class: 'grid-message', role: 'alert', text: msg }));
    measureWork();
  }

  function loadProjects() {
    fetch('content/projects.json', { cache: 'no-cache' })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (data) {
        state.categories = Array.isArray(data.categories) ? data.categories : [];
        state.projects = (Array.isArray(data.projects) ? data.projects : []).filter(function (p) { return p && p.title; });
        renderFilters();
        renderGrid();
        if (placeholderNote) placeholderNote.hidden = !state.projects.some(function (p) { return p.placeholder; });
        requestScrollUpdate();
      })
      .catch(function () {
        showGridError('The projects could not be loaded. If you opened index.html straight from a folder, run "npm run dev" and use the address it prints. Browsers block loading project data from file:// pages.');
      });
  }

  /* ---------- pinned horizontal work scroll ---------- */
  function measureWork() {
    if (!workSection || !track) return;
    var vw = window.innerWidth;
    var vh = window.innerHeight;
    var pinned = vw > 899 && !reduceMotion.matches;
    state.pinned = pinned;
    if (!pinned) {
      workSection.style.height = '';
      track.style.transform = '';
      state.pinned = false;
      return;
    }
    var maxT = Math.max(0, track.scrollWidth - vw);
    workMetrics.maxTranslate = maxT;
    workMetrics.vh = vh;
    workMetrics.top = workSection.getBoundingClientRect().top + window.scrollY;
    workSection.style.height = (vh + maxT) + 'px';
  }

  function updateWork(y, vh) {
    if (!state.pinned) return;
    var m = workMetrics;
    if (y < m.top - vh || y > m.top + m.maxTranslate + vh) return; // offscreen
    if (m.maxTranslate <= 0) {
      track.style.transform = 'translate3d(0,0,0)';
      return;
    }
    var p = clamp((y - m.top) / m.maxTranslate, 0, 1);
    track.style.transform = 'translate3d(' + (-p * m.maxTranslate).toFixed(2) + 'px,0,0)';
    if (workBar) workBar.style.transform = 'scaleX(' + p.toFixed(4) + ')';
    var n = state.slides.length;
    if (n) {
      var cur = Math.round(p * (n - 1)) + 1;
      if (workCurrent) workCurrent.textContent = pad2(cur);
    }
  }

  /* ==========================================================================
     PROCESS STEPS
     ========================================================================== */
  var processSteps = [];
  var activeStep = -1;
  function initProcess() {
    processSteps = $$('.process-step');
  }
  function setActiveStep(index) {
    if (!processSteps.length) return;
    var i = clamp(index, 0, processSteps.length - 1);
    if (i === activeStep) return;
    activeStep = i;
    processSteps.forEach(function (step, n) {
      step.classList.toggle('is-active', n <= i);
    });
  }
  function updateProcess(vh) {
    if (!processSteps.length) return;
    if (reduceMotion.matches) { setActiveStep(processSteps.length - 1); return; }
    var trigger = vh * 0.62;
    var idx = 0;
    for (var i = 0; i < processSteps.length; i++) {
      var r = processSteps[i].getBoundingClientRect();
      if (r.top <= trigger && r.bottom > trigger) { idx = i; break; }
      if (r.top <= trigger) idx = i;
    }
    setActiveStep(idx);
  }
  initProcess();

  /* ==========================================================================
     SCROLL LOOP
     ========================================================================== */
  var scrollScheduled = false;
  var lastY = -1;
  var scrollBar = $('#scroll-progress-bar');
  var timecodeEl = $('#timecode');
  var headerEl = $('#site-header');
  var heroEl = $('.hero');
  var heroCopy = $('.hero-copy');
  var heroVisual = $('.hero-visual');
  var heroGhost = $('.hero-ghost');
  var scrubEl = $('#scrub-text');
  var lastTimeText = '';

  function requestScrollUpdate() {
    if (scrollScheduled) return;
    scrollScheduled = true;
    requestAnimationFrame(onFrame);
  }

  function onFrame() {
    scrollScheduled = false;
    var y = window.scrollY;
    var vh = window.innerHeight;
    lastY = y;

    // header + progress + timecode
    if (headerEl) headerEl.classList.toggle('scrolled', y > 24);
    var docH = document.documentElement.scrollHeight;
    var maxScroll = Math.max(1, docH - vh);
    var pageP = clamp(y / maxScroll, 0, 1);
    if (scrollBar) scrollBar.style.transform = 'scaleX(' + pageP.toFixed(4) + ')';
    if (timecodeEl) {
      var totalFrames = 48 * 24; // a 48 second "reel"
      var frame = Math.round(pageP * totalFrames);
      var ss = Math.floor(frame / 24), ff = frame % 24;
      var mm = Math.floor(ss / 60); ss = ss % 60;
      var tc = '00:' + pad2(mm) + ':' + pad2(ss) + ':' + pad2(ff);
      if (tc !== lastTimeText) { timecodeEl.textContent = tc; lastTimeText = tc; }
    }

    // hero parallax
    if (heroEl && heroCopy && heroVisual && !reduceMotion.matches && window.innerWidth > 1023) {
      var heroH = heroEl.offsetHeight;
      if (y <= heroH + 80) {
        var hp = clamp(y / heroH, 0, 1.2);
        heroCopy.style.transform = 'translate3d(0,' + (y * 0.16).toFixed(1) + 'px,0)';
        heroCopy.style.opacity = String(clamp(1 - hp * 0.85, 0.1, 1).toFixed(3));
        heroVisual.style.transform = 'translate3d(0,' + (y * 0.08).toFixed(1) + 'px,0)';
        if (heroGhost) heroGhost.style.transform = 'translate3d(' + (-y * 0.1).toFixed(1) + 'px,0,0)';
      }
    }

    // manifesto scrub words
    if (scrubEl && scrubWords.length) {
      var r = scrubEl.getBoundingClientRect();
      if (r.bottom > 0 && r.top < vh) {
        var p = clamp((vh * 0.78 - r.top) / (r.height * 0.92), 0, 1);
        var count = Math.round(p * scrubWords.length);
        if (count !== lastWordCount) {
          lastWordCount = count;
          for (var i = 0; i < scrubWords.length; i++) {
            scrubWords[i].classList.toggle('is-on', i < count);
          }
        }
      } else if (r.top >= vh && lastWordCount !== 0) {
        lastWordCount = 0;
        for (var j = 0; j < scrubWords.length; j++) scrubWords[j].classList.remove('is-on');
      }
    }

    updateWork(y, vh);
    updateProcess(vh);
  }

  window.addEventListener('scroll', requestScrollUpdate, { passive: true });

  var resizeTimer = null;
  window.addEventListener('resize', function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () {
      measureWork();
      requestScrollUpdate();
    }, 140);
  });
  window.addEventListener('load', function () { measureWork(); requestScrollUpdate(); });
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(function () { measureWork(); requestScrollUpdate(); });
  }
  if (reduceMotion.addEventListener) {
    reduceMotion.addEventListener('change', function () {
      if (reduceMotion.matches) {
        scrubWords.forEach(function (w) { w.classList.add('is-on'); });
      }
      measureWork();
      requestScrollUpdate();
    });
  }

  /* ==========================================================================
     VIDEO PLAYER DIALOG
     ========================================================================== */
  var player = $('#player');
  var playerMedia = $('#player-media');
  var lastTrigger = null;

  function openPlayer(p, trigger) {
    var media = parseVideo(p.video);
    var ar = parseAspect(p.aspect);
    if (media.type === 'youtube' && media.shorts) ar = { css: '9 / 16', vertical: true };
    lastTrigger = trigger;
    playerMedia.textContent = '';
    playerMedia.className = 'player-media' + (ar.vertical ? ' vertical' : '');
    playerMedia.style.setProperty('--ar', ar.css);

    var link = $('#player-link');
    link.hidden = true;

    if (media.type === 'youtube' || media.type === 'vimeo' || media.type === 'drive') {
      playerMedia.appendChild(el('iframe', {
        src: media.embed, title: p.title, loading: 'lazy', allowfullscreen: '',
        allow: 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen',
        referrerpolicy: 'strict-origin-when-cross-origin'
      }));
      link.href = media.href; link.hidden = false;
    } else if (media.type === 'file') {
      var v = el('video', { controls: '', playsinline: '', preload: 'metadata', 'aria-label': p.title });
      if (p.thumbnail) v.setAttribute('poster', p.thumbnail);
      v.src = media.src;
      playerMedia.appendChild(v);
    } else if (media.type === 'external') {
      playerMedia.appendChild(el('p', { class: 'no-video', text: 'This video opens on ' + media.host + '.' }));
      link.href = media.href; link.hidden = false;
    }
    if (link.firstChild) {
      if (media.type === 'external') link.firstChild.nodeValue = 'Watch on ' + media.host + ' ';
      else link.firstChild.nodeValue = 'Open original ';
    }

    $('#player-cat').textContent = categoryLabel(p.category);
    $('#player-title').textContent = p.title;
    $('#player-desc').textContent = p.description || '';
    var tags = $('#player-tags');
    tags.textContent = '';
    (p.software || []).forEach(function (s) { tags.appendChild(el('li', { text: s })); });
    tags.hidden = !(p.software && p.software.length);

    if (typeof player.showModal === 'function') player.showModal();
    else player.setAttribute('open', '');
    $('#player-close').focus();
  }
  function closePlayer() {
    playerMedia.textContent = '';
    if (typeof player.close === 'function') player.close(); else player.removeAttribute('open');
  }
  if (player) {
    player.addEventListener('close', function () {
      playerMedia.textContent = '';
      if (lastTrigger && document.contains(lastTrigger)) lastTrigger.focus();
    });
    $('#player-close').addEventListener('click', closePlayer);
    player.addEventListener('click', function (e) { if (e.target === player) closePlayer(); });
  }

  /* ==========================================================================
     COPY DISCORD USERNAME
     ========================================================================== */
  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).then(function () { return true; }, function () { return legacyCopy(text); });
    }
    return Promise.resolve(legacyCopy(text));
  }
  function legacyCopy(text) {
    var ta = el('textarea', { readonly: '', 'aria-hidden': 'true', tabindex: '-1' });
    ta.value = text;
    ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0;';
    document.body.appendChild(ta);
    ta.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    ta.remove();
    return ok;
  }
  var copyBtn = $('#copy-discord');
  var copyLabel = $('#copy-label');
  var copyStatus = $('#copy-status');
  var copyTimer = null;
  if (copyBtn) {
    copyBtn.addEventListener('click', function () {
      copyText(copyBtn.dataset.copy).then(function (ok) {
        copyLabel.textContent = ok ? 'Copied!' : 'Copy failed';
        copyStatus.textContent = ok ? 'Discord username copied to clipboard.' : 'Could not copy. Please select the username and copy it manually.';
        clearTimeout(copyTimer);
        copyTimer = setTimeout(function () { copyLabel.textContent = 'Copy username'; copyStatus.textContent = ''; }, 2200);
      });
    });
  }

  /* ==========================================================================
     INQUIRY FORM (opens WhatsApp with the brief ready to send)
     ========================================================================== */
  var form = $('#inquiry-form');
  var statusEl = $('#form-status');
  var submitBtn = $('#form-submit');

  function setStatus(kind, msg) {
    statusEl.className = 'form-status ' + kind;
    statusEl.textContent = msg;
    statusEl.focus();
  }
  function clearInvalid() {
    $$('[aria-invalid]', form).forEach(function (n) { n.removeAttribute('aria-invalid'); });
  }
  function markInvalid(names) {
    names.forEach(function (n) { var f = form.elements[n]; if (f) f.setAttribute('aria-invalid', 'true'); });
  }

  var WHATSAPP_NUMBER = '918130359742'; // country code + number, no "+" or spaces

  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      clearInvalid();

      // Spam trap: real visitors never fill this hidden field
      if (form.elements.company && form.elements.company.value) return;

      var name = form.elements.name.value.trim();
      var email = form.elements.email.value.trim();
      var projectType = form.elements.projectType.value;
      var budget = form.elements.budget.value.trim();
      var message = form.elements.message.value.trim();

      var bad = [];
      if (!name) bad.push('name');
      if (!email || email.indexOf('@') < 1) bad.push('email');
      if (!projectType) bad.push('projectType');
      if (message.length < 10) bad.push('message');
      if (bad.length) {
        markInvalid(bad);
        form.elements[bad[0]].focus();
        setStatus('err', 'Please fill in your name, a valid email, a project type and a few details (at least 10 characters).');
        return;
      }

      var text =
        'Hi Aneesh, I found you through your portfolio.\n\n' +
        '*Name:* ' + name + '\n' +
        '*Email:* ' + email + '\n' +
        '*Project type:* ' + projectType + '\n' +
        '*Budget:* ' + (budget || 'Not specified') + '\n\n' +
        '*Project details:*\n' + message;

      var url = 'https://wa.me/' + WHATSAPP_NUMBER + '?text=' + encodeURIComponent(text);

      // Open in a new tab; fall back to same-tab if the popup is blocked
      var win = window.open(url, '_blank', 'noopener');
      if (!win) window.location.href = url;

      setStatus('ok', 'Opening WhatsApp with your inquiry ready to send. Please press Send in WhatsApp.');
    });
  }

  /* ---------- boot ---------- */
  loadProjects();
  requestScrollUpdate();
  startLoader();
  window.__siteReady = true;
})();
