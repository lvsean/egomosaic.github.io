/* EgoMosaic project page: lazy videos, tabs, video chapters, BibTeX copy and header section highlighting.
   Plain JavaScript, no dependencies. */
(function () {
  'use strict';

  var doc = document;
  var mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  var reduceMotion = !!(mq && mq.matches);
  var conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
  var saveData = !!(conn && conn.saveData);
  var noAutoplay = reduceMotion || saveData;
  var hasIO = 'IntersectionObserver' in window;
  /* phones get the smaller encodes (data-src-small) of the teaser montage and the 4D reconstruction clips */
  var smallScreen = !!(window.matchMedia && window.matchMedia('(max-width: 760px)').matches);
  var root = doc.documentElement;
  root.classList.add('js');
  if (noAutoplay) root.classList.add('no-autoplay');

  function $all(sel, root) { return Array.prototype.slice.call((root || doc).querySelectorAll(sel)); }

  /* ------------------------------------------------------------------ videos
     Every result video carries data-src and preload="none". The source is attached when the video comes near the
     viewport; it plays while at least 25 % of it is visible and pauses otherwise. Nothing autoplays when the
     reader prefers reduced motion (or asked the browser to save data); the play button still starts it.
     Each video gets a small play / pause and full-screen control (no native controls, which would cover the
     labels of the short, wide comparison strips). */

  var ICON = {
    play: '<svg class="icon icon-play" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/></svg>',
    pause: '<svg class="icon icon-pause" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="6.5" y="5.5" width="3.6" height="13" rx="1" fill="currentColor"/><rect x="13.9" y="5.5" width="3.6" height="13" rx="1" fill="currentColor"/></svg>',
    full: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/></svg>'
  };

  /* posters (except the hero's) are set only when a video comes within 1200 px of the viewport, or when its tab opens */
  function setPoster(v) {
    var p = v.getAttribute('data-poster');
    if (p && v.getAttribute('poster') !== p) v.setAttribute('poster', p);
  }
  function attach(v) {
    setPoster(v);
    if (v.dataset.src && !v.getAttribute('src')) {
      v.preload = 'metadata';           /* the frames are fetched once the video actually plays */
      v.src = (smallScreen && v.dataset.srcSmall) || v.dataset.src;
    }
  }
  function play(v) {
    attach(v);
    v.muted = true;
    var p = v.play();
    if (p && typeof p.catch === 'function') p.catch(function () { sync(v); });
  }
  function autoPause(v) {
    if (!v.paused) v.pause();
  }
  function sync(v) {
    var box = v.parentElement;
    if (!box || !box.classList.contains('media')) return;
    var paused = v.paused;
    box.classList.toggle('is-paused', paused);
    var b = box.querySelector('.vbtn-play');
    if (b) b.setAttribute('aria-label', paused ? 'Play video' : 'Pause video');
  }
  function toggle(v) {
    if (v.paused) {
      v._userPaused = false;
      play(v);
    } else {
      v._userPaused = true;             /* a reader's pause: stays paused until they press play */
      v.pause();
    }
  }
  function fullScreen(v) {
    var box = v.parentElement;
    if (box && box.requestFullscreen) {
      box.requestFullscreen().catch(function () {});
    } else if (box && box.webkitRequestFullscreen) {
      box.webkitRequestFullscreen();
    } else if (v.webkitEnterFullscreen) {
      attach(v);
      v.webkitEnterFullscreen();        /* iPhone: only the video element itself can go full screen */
    }
  }

  var lazyVideos = $all('video[data-src]');
  lazyVideos.forEach(function (v) {
    v._visible = false;
    v._userPaused = false;
    var box = v.parentElement;
    if (box && box.classList.contains('media')) {
      var bar = doc.createElement('div');
      bar.className = 'vctrl';
      bar.innerHTML =
        '<button type="button" class="vbtn vbtn-play" aria-label="Pause video">' + ICON.pause + ICON.play +
        '<span class="vbtn-text">Play</span></button>' +
        '<button type="button" class="vbtn vbtn-full" aria-label="Show full screen">' + ICON.full + '</button>';
      box.appendChild(bar);
      bar.querySelector('.vbtn-play').addEventListener('click', function () { toggle(v); });
      bar.querySelector('.vbtn-full').addEventListener('click', function () { fullScreen(v); });
      v.addEventListener('click', function () { toggle(v); });
    }
    v.addEventListener('pause', function () { sync(v); });
    v.addEventListener('play', function () { sync(v); });
    sync(v);
  });

  var posterVideos = $all('video[data-poster]');
  if (hasIO) {
    var posterIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { setPoster(e.target); posterIO.unobserve(e.target); }
      });
    }, { rootMargin: '1200px 0px' });
    posterVideos.forEach(function (v) { posterIO.observe(v); });
  } else {
    posterVideos.forEach(setPoster);
  }

  if (hasIO) {
    var nearIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { attach(e.target); nearIO.unobserve(e.target); }
      });
    }, { rootMargin: '600px 0px' });

    var playIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        var v = e.target;
        v._visible = e.isIntersecting && e.intersectionRatio >= 0.25;
        if (v._visible) {
          if (!noAutoplay && !v._userPaused) play(v);
        } else {
          autoPause(v);
        }
      });
    }, { threshold: [0, 0.25, 0.5] });

    lazyVideos.forEach(function (v) {
      /* without autoplay nothing is fetched until the reader presses play (play() attaches the source) */
      if (!noAutoplay) nearIO.observe(v);
      playIO.observe(v);
    });
  } else {
    lazyVideos.forEach(function (v) {
      attach(v);
      if (!noAutoplay) play(v);
    });
  }

  /* tables: a shadow on the sticky first column while scrolled sideways; a hint and a faded right edge while
     columns are hidden */
  var tableBoxes = $all('.table-scroll');
  function tableState(box) {
    var over = box.scrollWidth > box.clientWidth + 2;
    var fig = box.closest ? box.closest('.table-figure') : null;
    if (fig) fig.classList.toggle('has-overflow', over);
    box.classList.toggle('is-scrolled', box.scrollLeft > 2);
    box.classList.toggle('is-end', !over || box.scrollLeft + box.clientWidth >= box.scrollWidth - 2);
  }
  tableBoxes.forEach(function (box) {
    box.addEventListener('scroll', function () { tableState(box); }, { passive: true });
    tableState(box);
  });
  /* BibTeX blocks keep their line layout on wide screens; long lines scroll inside the box behind a faded edge */
  var bibBoxes = $all('.bibtex pre');
  function bibState(pre) {
    var over = pre.scrollWidth > pre.clientWidth + 2;
    pre.parentElement.classList.toggle('has-overflow', over);
    pre.parentElement.classList.toggle('is-end', !over || pre.scrollLeft + pre.clientWidth >= pre.scrollWidth - 2);
  }
  bibBoxes.forEach(function (pre) {
    pre.addEventListener('scroll', function () { bibState(pre); }, { passive: true });
    bibState(pre);
  });

  /* header links: on narrow screens the row scrolls sideways; fade whichever edge hides links */
  var navRow = doc.querySelector('.site-nav');
  function navState() {
    if (!navRow) return;
    var over = navRow.scrollWidth > navRow.clientWidth + 2;
    navRow.classList.toggle('is-overflow', over);
    navRow.classList.toggle('is-scrolled', over && navRow.scrollLeft > 2);
    navRow.classList.toggle('is-end', !over || navRow.scrollLeft + navRow.clientWidth >= navRow.scrollWidth - 2);
  }
  if (navRow) navRow.addEventListener('scroll', navState, { passive: true });
  navState();

  var resizeQueued = false;
  window.addEventListener('resize', function () {
    if (resizeQueued) return;
    resizeQueued = true;
    window.requestAnimationFrame(function () {
      resizeQueued = false;
      tableBoxes.forEach(tableState);
      bibBoxes.forEach(bibState);
      navState();
    });
  });

  /* body comparisons on phones: the five sideways scrollers move together (the one the reader drags leads) */
  var bodyRows = $all('.stack .hscroll');
  var leadRow = null;
  bodyRows.forEach(function (s) {
    var lead = function () { leadRow = s; };
    s.addEventListener('touchstart', lead, { passive: true });
    s.addEventListener('pointerdown', lead, { passive: true });
    s.addEventListener('wheel', lead, { passive: true });
    s.addEventListener('scroll', function () {
      if (leadRow !== s) return;
      bodyRows.forEach(function (o) {
        if (o !== s && Math.abs(o.scrollLeft - s.scrollLeft) > 1) o.scrollLeft = s.scrollLeft;
      });
    }, { passive: true });
  });

  /* ------------------------------------------------------------------ tabs (WAI-ARIA tabs, automatic activation) */

  function initTabs(list) {
    var tabs = $all('[role="tab"]', list);
    function select(tab, focus) {
      tabs.forEach(function (t) {
        var on = t === tab;
        t.setAttribute('aria-selected', on ? 'true' : 'false');
        t.tabIndex = on ? 0 : -1;
        var panel = doc.getElementById(t.getAttribute('aria-controls'));
        if (!panel) return;
        if (on) {
          $all('video[data-poster]', panel).forEach(setPoster);
          panel.hidden = false;
        } else if (!panel.hidden) {
          $all('video', panel).forEach(autoPause);
          panel.hidden = true;
        }
      });
      if (focus) {
        tab.focus({ preventScroll: true });
        /* keep the focused tab inside a horizontally scrolling strip */
        var strip = list.getBoundingClientRect();
        var r = tab.getBoundingClientRect();
        if (r.left < strip.left) list.scrollBy({ left: r.left - strip.left - 8, behavior: reduceMotion ? 'auto' : 'smooth' });
        else if (r.right > strip.right) list.scrollBy({ left: r.right - strip.right + 8, behavior: reduceMotion ? 'auto' : 'smooth' });
      }
      list.dispatchEvent(new CustomEvent('tabchange', { detail: { tab: tab } }));
    }
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { select(t, false); });
      t.addEventListener('keydown', function (e) {
        var j = null;
        if (e.key === 'ArrowRight') j = (i + 1) % tabs.length;
        else if (e.key === 'ArrowLeft') j = (i - 1 + tabs.length) % tabs.length;
        else if (e.key === 'Home') j = 0;
        else if (e.key === 'End') j = tabs.length - 1;
        if (j === null) return;
        e.preventDefault();
        select(tabs[j], true);
      });
    });
    return { select: function (id) { var t = doc.getElementById('tab-' + id); if (t) select(t, false); } };
  }

  var tabWidgets = {};
  $all('[role="tablist"][data-tabs]').forEach(function (list) {
    tabWidgets[list.getAttribute('data-tabs')] = initTabs(list);
  });

  /* the camera entry of the 4D legend follows the selected clip (phone clip: "Camera and trajectory") */
  var reconList = doc.querySelector('[data-tabs="recon"]');
  var camLegend = doc.getElementById('recon-legend-camera');
  if (reconList && camLegend) {
    reconList.addEventListener('tabchange', function (e) {
      var txt = e.detail.tab.getAttribute('data-camera');
      if (txt) camLegend.textContent = txt;
    });
  }

  /* ------------------------------------------------------------------ narrated video chapters */

  var narrated = doc.getElementById('narrated-video');
  var chapterBtns = $all('.chapter');
  if (narrated && chapterBtns.length) {
    chapterBtns.forEach(function (b) {
      b.addEventListener('click', function () {
        var t = parseFloat(b.getAttribute('data-t')) || 0;
        var go = function () {
          try { narrated.currentTime = t; } catch (err) { /* not seekable yet */ }
        };
        if (narrated.readyState >= 1) {
          go();
        } else {
          narrated.preload = 'auto';
          go();                          /* sets the start position before the metadata arrives */
          narrated.addEventListener('loadedmetadata', function () {
            if (Math.abs(narrated.currentTime - t) > 0.4) go();
          }, { once: true });
        }
        var p = narrated.play();
        if (p && typeof p.catch === 'function') p.catch(function () {});
        markChapter(t);
      });
    });
    var markChapter = function (time) {
      chapterBtns.forEach(function (b) {
        var s = parseFloat(b.getAttribute('data-start'));
        var e = parseFloat(b.getAttribute('data-end'));
        var on = time >= s - 0.05 && time < e - 0.05;
        b.classList.toggle('is-current', on);
        if (on) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current');
      });
    };
    narrated.addEventListener('timeupdate', function () { markChapter(narrated.currentTime); });
  }

  /* ------------------------------------------------------------------ copy BibTeX */

  function legacyCopy(text) {
    var ta = doc.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '-1000px';
    doc.body.appendChild(ta);
    ta.select();
    var ok = false;
    try { ok = doc.execCommand('copy'); } catch (err) { ok = false; }
    ta.remove();
    return ok;
  }
  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).catch(function () {
        if (!legacyCopy(text)) throw new Error('copy failed');
      });
    }
    return legacyCopy(text) ? Promise.resolve() : Promise.reject(new Error('copy failed'));
  }
  var copyKey = /Mac|iPhone|iPad/.test(navigator.platform || '') ? '⌘C' : 'Ctrl+C';
  $all('[data-copy-target]').forEach(function (btn) {
    var label = btn.querySelector('span');
    var timer = 0;
    btn.addEventListener('click', function () {
      var target = doc.getElementById(btn.getAttribute('data-copy-target'));
      if (!target) return;
      copyText(target.textContent).then(function () {
        btn.classList.add('is-done');
        if (label) label.textContent = 'Copied';
      }, function () {
        /* no clipboard access: select the entry so the reader can copy it */
        var sel = window.getSelection();
        var range = doc.createRange();
        range.selectNodeContents(target);
        sel.removeAllRanges();
        sel.addRange(range);
        if (label) label.textContent = 'Press ' + copyKey;
      });
      window.clearTimeout(timer);
      timer = window.setTimeout(function () {
        btn.classList.remove('is-done');
        if (label) label.textContent = 'Copy';
      }, 2200);
    });
  });

  /* ------------------------------------------------------------------ header: highlight the section in view */

  var navLinks = $all('.site-nav a[data-nav]');
  var nav = doc.querySelector('.site-nav');
  var navFor = { overview: 'overview', motivation: 'overview', video: 'video', method: 'method', data: 'method',
                 results: 'results', citation: 'citation' };
  if (hasIO && navLinks.length) {
    var current = null;
    var setNav = function (key) {
      if (key === current) return;
      current = key;
      navLinks.forEach(function (a) {
        var on = a.getAttribute('data-nav') === key;
        a.classList.toggle('is-active', on);
        if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
        if (on && nav && nav.scrollWidth > nav.clientWidth) {
          /* on narrow screens the link row scrolls sideways: keep the active link in view */
          var nr = nav.getBoundingClientRect(), ar = a.getBoundingClientRect();
          if (ar.left < nr.left || ar.right > nr.right - 24) {
            nav.scrollTo({ left: nav.scrollLeft + (ar.left - nr.left) - (nr.width - ar.width) / 2, behavior: reduceMotion ? 'auto' : 'smooth' });
          }
        }
      });
    };
    var spyIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) setNav(navFor[e.target.id] || null);
      });
    }, { rootMargin: '-45% 0px -54% 0px' });
    Object.keys(navFor).forEach(function (id) {
      var el = doc.getElementById(id);
      if (el) spyIO.observe(el);
    });
    var top = doc.getElementById('top');
    if (top) {
      new IntersectionObserver(function (entries) {
        if (entries[0].isIntersecting) setNav(null);
      }, { rootMargin: '-45% 0px -54% 0px' }).observe(top);
    }
  }
})();
