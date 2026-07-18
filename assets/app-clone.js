/**
 * app-clone.js — static clone runtime for the "AI 编程指南" (四夕) site.
 * Preserves the original SPA behaviours and adds: code copy, focus mode,
 * mobile TOC toggle and a working search modal.  Vanilla JS, no build step.
 */
(function () {
  'use strict';

  var STORAGE_KEY = 'vitepress-theme-appearance';
  var DARK_CLASS = 'dark';

  function onReady(fn) {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', fn, { once: true });
    } else {
      fn();
    }
  }

  function injectStyle(id, css) {
    if (document.getElementById(id)) return;
    var style = document.createElement('style');
    style.id = id;
    style.textContent = css;
    document.head.appendChild(style);
  }

  /* ----------------------------------------------------------------------
   * Injected CSS for the added behaviours.
   * -------------------------------------------------------------------- */
  function injectCloneStyles() {
    injectStyle('vp-clone-style', [
      'html { scroll-behavior: smooth; }',
      '.vp-doc :is(h1, h2, h3, h4, h5, h6) {',
      '  scroll-margin-top: calc(var(--vp-nav-height, 64px) + 24px);',
      '}',
      '.vp-clone-backdrop {',
      '  position: fixed; inset: 0; z-index: 40;',
      '  background: rgba(0, 0, 0, 0.6); opacity: 0; visibility: hidden;',
      '  transition: opacity 0.25s ease, visibility 0.25s ease;',
      '}',
      '.vp-clone-backdrop.is-visible { opacity: 1; visibility: visible; }',
      '.VPDocOutlineItem a.active, a.outline-link.active {',
      '  color: var(--vp-c-brand-1, #ff2442); font-weight: 600;',
      '}',
      /* Nested (h3) outline items get a subtle indent + guide line. */
      '.VPDocOutlineItem.nested {',
      '  margin: 4px 0 4px 10px; padding-left: 10px;',
      '  border-left: 1px solid var(--vp-c-divider, #e2e8f0);',
      '}',
      '@media (min-width: 960px) { .vp-clone-backdrop { display: none !important; } }',

      /* ---- Focus reading mode ---- */
      'html.is-focus .VPSidebar { display: none !important; }',
      'html.is-focus .VPDocAside { display: none !important; }',
      'html.is-focus .VPContent { max-width: 860px; margin: 0 auto; }',
      '.VPFocusMode {',
      '  display: inline-flex; align-items: center; justify-content: center;',
      '  width: 36px; height: 36px; margin: 0 4px; border: 0; border-radius: 8px;',
      '  background: transparent; color: var(--vp-c-text-2, #4b5563); cursor: pointer;',
      '}',
      '.VPFocusMode:hover { color: var(--vp-c-brand-1, #ff2442); background: rgba(255,36,66,0.08); }',
      'html.is-focus .VPFocusMode { color: var(--vp-c-brand-1, #ff2442); }',
      '.VPFocusMode svg { width: 20px; height: 20px; }',

      /* ---- Code copy feedback ---- */
      '.copy.copied { opacity: 1 !important; }',
      '.copy.copied::after {',
      '  content: "已复制"; position: absolute; top: 6px; right: 34px;',
      '  font-size: 11px; color: var(--vp-c-brand-1, #ff2442);',
      '  background: var(--vp-c-bg-soft, #fff); padding: 1px 6px; border-radius: 4px;',
      '}',

      /* ---- Mobile TOC toggle ---- */
      '.vp-mtoc-toggle {',
      '  display: none; width: 100%; margin: 8px 0; padding: 8px 12px;',
      '  border: 1px solid var(--vp-c-divider, #e2e8f0); border-radius: 8px;',
      '  background: var(--vp-c-bg-soft, #f8fafc);',
      '  color: var(--vp-c-text-1, #1f2937); font-size: 14px; cursor: pointer;',
      '  align-items: center; gap: 6px;',
      '}',
      '@media (max-width: 959px) {',
      '  .VPDocAsideOutline { display: none; }',
      '  .VPDocAsideOutline.is-open { display: block; }',
      '  .vp-mtoc-toggle { display: inline-flex; }',
      '}',
      '@media (min-width: 960px) {',
      '  .VPDocAsideOutline { display: block !important; }',
      '  .vp-mtoc-toggle { display: none !important; }',
      '}',

      /* ---- Hide contribute block (red box) ---- */
      '.VPDocFooter .contribute-block { display: none !important; }',

      /* ---- Sidebar group collapsible (blue box) ---- */
      '.VPSidebarItem.collapsed > .items { display: none; }',
      '.VPSidebarItem > .item .caret-icon { transition: transform 0.2s ease; }',
      '.VPSidebarItem.collapsed > .item .caret-icon { transform: rotate(0deg); }',
      '.VPSidebarItem:not(.collapsed) > .item .caret-icon { transform: rotate(90deg); }',
      '.VPSidebarItem > .item[role="button"] { cursor: pointer; user-select: none; }',
      '.VPSidebarItem > .item:hover .text { color: var(--vp-c-brand-1, #ff2442); }',

      /* ---- Search modal ---- */
      '.vp-search { position: fixed; inset: 0; z-index: 80; display: none; }',
      '.vp-search.is-open { display: block; }',
      '.vp-search-mask { position: absolute; inset: 0; background: rgba(15,23,42,0.55); }',
      '.vp-search-panel {',
      '  position: relative; max-width: 560px; margin: 12vh auto 0;',
      '  background: var(--vp-c-bg, #fff); border-radius: 12px; overflow: hidden;',
      '  box-shadow: 0 20px 60px rgba(0,0,0,0.25);',
      '}',
      '.vp-search-input {',
      '  width: 100%; border: 0; border-bottom: 1px solid var(--vp-c-divider, #e2e8f0);',
      '  padding: 16px 18px; font-size: 16px; outline: none;',
      '  background: transparent; color: var(--vp-c-text-1, #1f2937);',
      '}',
      '.vp-search-results { list-style: none; margin: 0; padding: 6px; max-height: 56vh; overflow-y: auto; }',
      '.vp-search-results li a {',
      '  display: block; padding: 10px 12px; border-radius: 8px; text-decoration: none;',
      '  color: var(--vp-c-text-1, #1f2937);',
      '}',
      '.vp-search-results li a:hover, .vp-search-results li.active a {',
      '  background: rgba(255,36,66,0.08); color: var(--vp-c-brand-1, #ff2442);',
      '}',
      '.vp-search-results .sr-title { font-weight: 600; }',
      '.vp-search-results .sr-excerpt { font-size: 12px; color: var(--vp-c-text-2, #64748b);',
      '  margin-top: 2px; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }',
      '.vp-search-empty { padding: 18px; text-align: center; color: var(--vp-c-text-2, #64748b); display: none; }',
      '.vp-search.is-empty .vp-search-empty { display: block; }',
      '.vp-search-hint { padding: 6px 14px; font-size: 11px; color: var(--vp-c-text-2, #94a3b8); border-top: 1px solid var(--vp-c-divider, #f1f5f9); }'
    ].join('\n'));
  }

  /* ----------------------------------------------------------------------
   * 1. Theme (appearance) toggle
   * -------------------------------------------------------------------- */
  function initThemeToggle() {
    var btn = document.querySelector('.VPNavBarAppearance .VPSwitchAppearance') ||
      document.querySelector('.VPSwitchAppearance') ||
      document.querySelector('.VPNavBarAppearance button');
    if (!btn) return;
    var root = document.documentElement;
    function sync() {
      var isDark = root.classList.contains(DARK_CLASS);
      btn.setAttribute('aria-checked', isDark ? 'true' : 'false');
      btn.setAttribute('aria-label', isDark ? '切换到浅色主题' : '切换到深色主题');
    }
    sync();
    btn.addEventListener('click', function () {
      var willBeDark = !root.classList.contains(DARK_CLASS);
      root.classList.toggle(DARK_CLASS, willBeDark);
      try { localStorage.setItem(STORAGE_KEY, willBeDark ? 'dark' : 'light'); } catch (e) {}
      sync();
    });
    window.addEventListener('storage', function (ev) {
      if (ev.key === STORAGE_KEY && ev.newValue) {
        root.classList.toggle(DARK_CLASS, ev.newValue === 'dark' || ev.newValue === 'auto');
        sync();
      }
    });
  }

  /* ----------------------------------------------------------------------
   * 2. Mobile sidebar drawer
   * -------------------------------------------------------------------- */
  function initMobileSidebar() {
    var hamburger = document.querySelector('.VPNavBarHamburger.hamburger') ||
      document.querySelector('.hamburger');
    var sidebar = document.querySelector('.VPSidebar');
    if (!hamburger || !sidebar) return;

    var backdrop = document.createElement('div');
    backdrop.className = 'vp-clone-backdrop';
    backdrop.setAttribute('aria-hidden', 'true');
    document.body.appendChild(backdrop);

    function isOpen() { return sidebar.classList.contains('open'); }
    function open() {
      sidebar.classList.add('open');
      backdrop.classList.add('is-visible');
      hamburger.setAttribute('aria-expanded', 'true');
    }
    function close() {
      sidebar.classList.remove('open');
      backdrop.classList.remove('is-visible');
      hamburger.setAttribute('aria-expanded', 'false');
    }
    hamburger.addEventListener('click', function () {
      if (isOpen()) close(); else open();
    });
    backdrop.addEventListener('click', close);
    sidebar.addEventListener('click', function (ev) {
      if (ev.target && ev.target.closest && ev.target.closest('a')) close();
    });
    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape' && isOpen()) close();
    });
  }

  /* ----------------------------------------------------------------------
   * 2b. Sidebar group collapsible toggle
   * -------------------------------------------------------------------- */
  function initSidebarGroups() {
    var groups = document.querySelectorAll('.VPSidebarItem.collapsible');
    if (!groups.length) return;
    /* Auto-expand the group that contains the active link */
    var activeLink = document.querySelector('.VPSidebarItem.is-active .item, .VPSidebarLink a[aria-current], .VPSidebar a.router-link-active');
    if (activeLink) {
      var parentGroup = activeLink.closest ? activeLink.closest('.VPSidebarItem.collapsible') : null;
      if (parentGroup) parentGroup.classList.remove('collapsed');
    }
    /* Also expand any has-active group as fallback */
    groups.forEach(function (g) {
      if (g.classList.contains('has-active')) g.classList.remove('collapsed');
    });
    groups.forEach(function (group) {
      var btn = group.querySelector(':scope > .item');
      var caret = group.querySelector(':scope > .item .caret');
      function toggle() { group.classList.toggle('collapsed'); }
      if (btn) btn.addEventListener('click', function (ev) {
        /* only toggle if clicking the title area itself, not a child link */
        if (ev.target && ev.target.closest && ev.target.closest('.items')) return;
        toggle();
      });
      if (caret) caret.addEventListener('click', function (ev) {
        ev.stopPropagation();
        toggle();
      });
    });
    /* Also support keyboard: Enter/Space on the button */
    document.querySelectorAll('.VPSidebarItem.collapsible > .item[role="button"]').forEach(function (btn) {
      btn.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); btn.click(); }
      });
    });
  }

  /* ----------------------------------------------------------------------
   * 3. Outline (TOC) active-link highlighting on scroll
   * -------------------------------------------------------------------- */
  function cssEscape(value) {
    if (window.CSS && typeof window.CSS.escape === 'function') return window.CSS.escape(value);
    return value.replace(/([^a-zA-Z0-9_\-])/g, '\\$1');
  }
  function initOutlineHighlight() {
    var doc = document.querySelector('.vp-doc');
    if (!doc) return;
    var links = Array.prototype.slice.call(
      document.querySelectorAll('.VPDocOutlineItem a, a.outline-link')
    );
    if (!links.length) return;
    var map = links.map(function (link) {
      var href = link.getAttribute('href') || '';
      var id = href.indexOf('#') === 0 ? href.slice(1) : '';
      var heading = id ? doc.querySelector('#' + cssEscape(id)) : null;
      return { link: link, heading: heading };
    }).filter(function (e) { return e.heading; });
    if (!map.length) return;

    function setActive(id) {
      map.forEach(function (e) { e.link.classList.toggle('active', e.heading.id === id); });
    }
    var OFFSET = 80;
    function computeActive() {
      var current = null;
      for (var i = 0; i < map.length; i++) {
        var top = map[i].heading.getBoundingClientRect().top;
        if (top - OFFSET <= 1) current = map[i].heading.id; else break;
      }
      if (current === null && map.length) current = map[0].heading.id;
      if (current !== null) setActive(current);
    }
    if ('IntersectionObserver' in window) {
      var obs = new IntersectionObserver(computeActive, { rootMargin: '-' + OFFSET + 'px 0px 0px 0px', threshold: [0, 1] });
      map.forEach(function (e) { obs.observe(e.heading); });
    }
    window.addEventListener('scroll', computeActive, { passive: true });
    window.addEventListener('resize', computeActive);
    computeActive();
  }

  /* ----------------------------------------------------------------------
   * 3b. Rebuild outline (TOC) from the live page headings.
   *     The static clone ships a hard-coded outline copied from the Claude
   *     Code page; merged-in sections (e.g. 蓝皮书) therefore show the WRONG
   *     directory.  We regenerate it from the actual <h2>/<h3> of the current
   *     page so every section gets a correct, clickable outline.
   * -------------------------------------------------------------------- */
  function slugify(text) {
    return String(text || '')
      .trim()
      .replace(/\s+/g, '-')                       /* whitespace -> dash */
      .replace(/[^\w一-鿿-]/g, '')           /* keep word chars, CJK, dash */
      .replace(/-+/g, '-')                        /* collapse repeated dashes */
      .replace(/^-+|-+$/g, '');                   /* trim leading/trailing dash */
  }
  function cleanHeadingText(text) {
    return String(text || '')
      .replace(/[​\u200b\u200c\u200d\ufeff]/g, '') /* drop zero-width chars */
      .replace(/\s+/g, ' ')
      .trim();
  }
  function makeUniqueId(base, used) {
    base = base || 'section';
    var id = base;
    var n = 2;
    while (used[id]) { id = base + '-' + n; n++; }
    return id;
  }
  function rebuildOutline() {
    var aside = document.querySelector('.VPDocAsideOutline');
    if (!aside) return;
    /* Resolve the content container.  Prefer .vp-doc (the real article body);
     * .VPDoc .content also exists but also matches the aside's inner .content
     * wrapper (which only holds the outline), so it must NOT come first. */
    var doc = document.querySelector('.vp-doc') ||
      document.querySelector('.VPDoc .content') ||
      document.querySelector('.content .doc-content');
    if (!doc) return;

    var headings = Array.prototype.slice.call(doc.querySelectorAll('h2, h3'));
    var root = aside.querySelector('ul.VPDocOutlineItem.root') ||
      aside.querySelector('.content > ul') ||
      aside.querySelector('ul');
    /* No headings -> clear any stale (wrong) outline list. */
    if (!headings.length) {
      if (root) root.innerHTML = '';
      return;
    }
    if (!root) {
      var content = aside.querySelector('.content') || aside;
      root = document.createElement('ul');
      root.className = 'VPDocOutlineItem root';
      content.appendChild(root);
    }

    /* Ensure each heading has a unique id (generate slug when missing). */
    var usedIds = {};
    headings.forEach(function (h) {
      var id = h.id || slugify(h.textContent);
      if (!id || usedIds[id]) id = makeUniqueId(id || 'section', usedIds);
      usedIds[id] = true;
      if (h.id !== id) {
        h.id = id;
        h.setAttribute('tabindex', '-1');
      }
    });

    /* Group h3 under the nearest preceding h2 (standard VitePress outline). */
    var groups = [];
    var current = null;
    headings.forEach(function (h) {
      var item = { id: h.id, text: cleanHeadingText(h.textContent) };
      if (h.tagName.toLowerCase() === 'h2') {
        current = { title: item, children: [] };
        groups.push(current);
      } else {
        if (!current) { current = { title: null, children: [] }; groups.push(current); }
        current.children.push(item);
      }
    });

    function liHtml(item) {
      return '<li><a class="outline-link" href="#' + item.id + '">' +
        '<span class="outline-text">' + escapeHtml(item.text) + '</span></a></li>';
    }

    var html = '';
    groups.forEach(function (g) {
      if (!g.title) {
        g.children.forEach(function (c) { html += liHtml(c); });
        return;
      }
      html += '<li>';
      html += '<a class="outline-link" href="#' + g.title.id + '">' +
        '<span class="outline-text">' + escapeHtml(g.title.text) + '</span></a>';
      if (g.children.length) {
        html += '<ul class="VPDocOutlineItem nested">';
        g.children.forEach(function (c) { html += liHtml(c); });
        html += '</ul>';
      }
      html += '</li>';
    });
    root.innerHTML = html;
  }

  /* ----------------------------------------------------------------------
   * 5. Code copy button
   * -------------------------------------------------------------------- */
  function initCopyButtons() {
    document.addEventListener('click', function (ev) {
      var btn = ev.target && ev.target.closest ? ev.target.closest('button.copy') : null;
      if (!btn) return;
      var block = btn.parentElement;
      var pre = block ? block.querySelector('pre') : null;
      if (!pre) return;
      var text = pre.innerText || pre.textContent || '';
      copyText(text);
      btn.classList.add('copied');
      var prev = btn.getAttribute('title');
      btn.setAttribute('title', '已复制');
      setTimeout(function () {
        btn.classList.remove('copied');
        if (prev) btn.setAttribute('title', prev);
      }, 1500);
    });
  }
  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).catch(function () { fallbackCopy(text); });
    } else {
      fallbackCopy(text);
    }
  }
  function fallbackCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); } catch (e) {}
    document.body.removeChild(ta);
  }

  /* ----------------------------------------------------------------------
   * 6. Focus reading mode
   * -------------------------------------------------------------------- */
  function initFocusMode() {
    var appearance = document.querySelector('.VPNavBarAppearance');
    var rt = document.querySelector('.reading-toggle');
    if (!appearance && !rt) return;
    var btn = null;
    if (appearance) {
      btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'VPFocusMode';
      btn.setAttribute('role', 'switch');
      btn.setAttribute('aria-checked', 'false');
      btn.setAttribute('aria-label', '专注阅读模式');
      btn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>';
      appearance.parentNode.insertBefore(btn, appearance);
    }
    function setFocus(on) {
      document.documentElement.classList.toggle('is-focus', on);
      if (btn) {
        btn.setAttribute('aria-checked', on ? 'true' : 'false');
        btn.setAttribute('aria-label', on ? '退出专注阅读' : '专注阅读模式');
      }
      if (rt) {
        rt.classList.toggle('active', on);
        rt.textContent = on ? '⊞ 退出专注' : '⊟ 专注阅读';
      }
    }
    function flip() { setFocus(!document.documentElement.classList.contains('is-focus')); }
    if (btn) btn.addEventListener('click', flip);
    if (rt) rt.addEventListener('click', flip);
  }

  /* ----------------------------------------------------------------------
   * 7. Mobile TOC toggle
   * -------------------------------------------------------------------- */
  function initMobileToc() {
    var aside = document.querySelector('.VPDocAside');
    var outline = document.querySelector('.VPDocAsideOutline');
    if (!aside || !outline) return;
    var toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'vp-mtoc-toggle';
    toggle.textContent = '本页目录';
    aside.insertBefore(toggle, outline);
    toggle.addEventListener('click', function () {
      outline.classList.toggle('is-open');
    });
  }

  /* ----------------------------------------------------------------------
   * 8. Search modal
   * -------------------------------------------------------------------- */
  function initSearch() {
    var trigger = document.querySelector('.VPNavBarSearch') || document.querySelector('.DocSearch-Button');
    if (trigger) {
      trigger.addEventListener('click', function (ev) { ev.preventDefault(); openSearch(); });
    }
    document.addEventListener('keydown', function (ev) {
      if (ev.key === '/' && !isTyping(ev.target)) {
        ev.preventDefault();
        openSearch();
      }
    });

    var overlay = document.createElement('div');
    overlay.className = 'vp-search';
    overlay.innerHTML =
      '<div class="vp-search-mask"></div>' +
      '<div class="vp-search-panel">' +
      '<input class="vp-search-input" type="text" placeholder="搜索指南…  (按 / 打开, Esc 关闭)" autocomplete="off">' +
      '<ul class="vp-search-results"></ul>' +
      '<div class="vp-search-empty">没有找到相关结果</div>' +
      '<div class="vp-search-hint">↑ ↓ 选择 · Enter 打开 · Esc 关闭</div>' +
      '</div>';
    document.body.appendChild(overlay);

    var input = overlay.querySelector('.vp-search-input');
    var list = overlay.querySelector('.vp-search-results');
    var mask = overlay.querySelector('.vp-search-mask');
    var results = [];
    var active = 0;

    function render(items) {
      results = items;
      active = 0;
      if (!items.length) {
        overlay.classList.add('is-empty');
        list.innerHTML = '';
        return;
      }
      overlay.classList.remove('is-empty');
      list.innerHTML = items.map(function (it, i) {
        var url = '/' + it.url;
        var excerpt = it.excerpt ? it.excerpt : (it.headings || []).join(' · ');
        return '<li class="' + (i === 0 ? 'active' : '') + '">' +
          '<a href="' + url + '"><div class="sr-title">' + escapeHtml(it.title) + '</div>' +
          '<div class="sr-excerpt">' + escapeHtml(excerpt) + '</div></a></li>';
      }).join('');
    }
    function filter(q) {
      var idx = window.__SEARCH_INDEX__ || [];
      q = (q || '').trim().toLowerCase();
      if (!q) return idx;
      return idx.filter(function (it) {
        if ((it.title || '').toLowerCase().indexOf(q) !== -1) return true;
        if ((it.excerpt || '').toLowerCase().indexOf(q) !== -1) return true;
        return (it.headings || []).some(function (h) { return h.toLowerCase().indexOf(q) !== -1; });
      });
    }
    function move(delta) {
      if (!results.length) return;
      active = (active + delta + results.length) % results.length;
      var lis = list.querySelectorAll('li');
      lis.forEach(function (li, i) { li.classList.toggle('active', i === active); });
      var el = lis[active];
      if (el) el.scrollIntoView({ block: 'nearest' });
    }
    function go() {
      if (!results[active]) return;
      window.location.href = '/' + results[active].url;
    }

    input.addEventListener('input', function () { render(filter(input.value)); });
    overlay.addEventListener('click', function (ev) {
      if (ev.target === mask) closeSearch();
    });
    list.addEventListener('click', function (ev) {
      var a = ev.target.closest('a');
      if (a) { /* default anchor navigation proceeds */ closeSearch(); }
    });
    document.addEventListener('keydown', function (ev) {
      if (!overlay.classList.contains('is-open')) return;
      if (ev.key === 'Escape') { ev.preventDefault(); closeSearch(); }
      else if (ev.key === 'ArrowDown') { ev.preventDefault(); move(1); }
      else if (ev.key === 'ArrowUp') { ev.preventDefault(); move(-1); }
      else if (ev.key === 'Enter') { ev.preventDefault(); go(); }
    });

    function openSearch() {
      render(filter(''));
      overlay.classList.add('is-open');
      input.value = '';
      setTimeout(function () { input.focus(); }, 30);
      loadSearchIndex().then(function () {
        if (overlay.classList.contains('is-open')) render(filter(input.value));
      });
    }
    function closeSearch() { overlay.classList.remove('is-open'); }
    window.__openSearch = openSearch;
  }
  /* search-data.js 不进任何页面 <script>，首次打开搜索时按当前页深度动态注入。
   * 基址从页面已有的 style.css 链接推（首页 assets/、章节页 ../assets/）。 */
  var __searchIndexPromise = null;
  function loadSearchIndex() {
    if (window.__SEARCH_INDEX__) return Promise.resolve();
    if (__searchIndexPromise) return __searchIndexPromise;
    var base = '';
    var css = document.querySelector('link[href*="assets/style.css"]');
    if (css) base = (css.getAttribute('href') || '').split('assets/style.css')[0];
    __searchIndexPromise = new Promise(function (resolve) {
      var s = document.createElement('script');
      s.src = base + 'assets/search-data.js?v=20260719';
      s.onload = s.onerror = function () { resolve(); };
      document.head.appendChild(s);
    });
    return __searchIndexPromise;
  }
  function isTyping(el) {
    if (!el) return false;
    var t = (el.tagName || '').toLowerCase();
    return t === 'input' || t === 'textarea' || el.isContentEditable;
  }
  function escapeHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  /* ----------------------------------------------------------------------
   * Reading progress bar
   * -------------------------------------------------------------------- */
  function initReadingProgress() {
    var bar = document.querySelector('.reading-progress .bar');
    if (!bar) return;
    function update() {
      var h = document.documentElement;
      var max = h.scrollHeight - h.clientHeight;
      var pct = max > 0 ? (h.scrollTop || document.body.scrollTop) / max * 100 : 0;
      bar.style.width = Math.min(100, Math.max(0, pct)) + '%';
    }
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    update();
  }

  /* ----------------------------------------------------------------------
   * Scroll reveal for the home page (.hh-reveal starts opacity:0 and needs
   * the .in class; the original SPA added it via Vue, the clone never did,
   * leaving the entire lower home page invisible).
   * -------------------------------------------------------------------- */
  function initReveal() {
    var els = document.querySelectorAll('.hh-reveal');
    if (!els.length) return;
    if (!('IntersectionObserver' in window)) {
      els.forEach(function (el) { el.classList.add('in'); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          en.target.classList.add('in');
          io.unobserve(en.target);
        }
      });
    }, { threshold: 0.08 });
    els.forEach(function (el) { io.observe(el); });
  }

  /* ----------------------------------------------------------------------
   * Bootstrap
   * -------------------------------------------------------------------- */
  onReady(function () {
    injectCloneStyles();
    initThemeToggle();
    initMobileSidebar();
    initSidebarGroups();
    rebuildOutline();
    initOutlineHighlight();
    initCopyButtons();
    initFocusMode();
    initMobileToc();
    initSearch();
    initReadingProgress();
    initReveal();
  });
})();
