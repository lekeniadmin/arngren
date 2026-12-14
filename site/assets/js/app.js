/* Arngren redesign: shared behaviour for every page.
 *
 * The HTML on each page is the Google Stitch export, kept as it is.
 * This file makes it work: cart (saved in the browser), search with
 * suggestions, filters/sorting, compare, product pages, checkout validation
 * and the order confirmation. Front end only: no data leaves the browser and
 * no payment is taken.
 *
 * Each page's <body data-page="..."> picks the page handler at the bottom.
 */
(function () {
  'use strict';

  var D = window.AG_DATA;
  var PAGE = document.body.getAttribute('data-page');

  /* ------------------------------------------------------------------ *
   * Small helpers
   * ------------------------------------------------------------------ */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function kr(n) { return Math.round(n).toLocaleString('nb-NO') + ' kr'; }
  function param(name) { return new URLSearchParams(location.search).get(name); }
  function norm(s) {
    return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/['’]/g, '').replace(/[^a-z0-9æøå]+/g, ' ').trim();
  }
  function textOf(el) { return el ? el.textContent.replace(/\s+/g, ' ').trim() : ''; }
  function findByText(selector, re, root) {
    return $$(selector, root).filter(function (el) { return re.test(textOf(el)); })[0] || null;
  }
  function plural(n, one, many) { return n + ' ' + (n === 1 ? one : many); }
  function productUrl(p) { return 'product.html?id=' + encodeURIComponent(p.id); }
  function categoryUrl(slug) { return 'category.html?c=' + encodeURIComponent(slug); }
  function topCategory(slug) { var c = D.categories[slug]; return c && c.parent ? c.parent : slug; }
  function findProductByName(name) {
    var n = norm(name);
    return D.products.filter(function (p) { return norm(p.name) === n; })[0] || null;
  }

  var store = {
    get: function (key, fallback) {
      try { var v = localStorage.getItem('ag.' + key); return v ? JSON.parse(v) : fallback; } catch (e) { return fallback; }
    },
    set: function (key, value) {
      try { localStorage.setItem('ag.' + key, JSON.stringify(value)); } catch (e) { /* private mode: ignore */ }
    },
    remove: function (key) { try { localStorage.removeItem('ag.' + key); } catch (e) { /* ignore */ } }
  };

  /* ------------------------------------------------------------------ *
   * Cart (saved in localStorage)
   * ------------------------------------------------------------------ */
  var MAX_QTY = 10;
  var Cart = {
    items: function () {
      return store.get('cart', []).filter(function (i) { return D.byId[i.id] && i.qty > 0; });
    },
    save: function (items) { store.set('cart', items); updateCartBadge(); },
    add: function (id, qty, colour) {
      var p = D.byId[id];
      if (!p || p.stock === 'out') return false;
      colour = colour || p.colours[0];
      var items = this.items();
      var line = items.filter(function (i) { return i.id === id && i.colour === colour; })[0];
      if (line) line.qty = Math.min(MAX_QTY, line.qty + qty);
      else items.push({ id: id, qty: Math.min(MAX_QTY, qty), colour: colour });
      this.save(items);
      return true;
    },
    count: function () { return this.items().reduce(function (s, i) { return s + i.qty; }, 0); },
    subtotal: function (items) {
      return (items || this.items()).reduce(function (s, i) { return s + D.byId[i.id].price * i.qty; }, 0);
    },
    discountRate: function () {
      var code = store.get('discount', null);
      return code && D.discountCodes[code] ? D.discountCodes[code] : 0;
    }
  };

  function updateCartBadge() {
    var n = Cart.count();
    $$('header a[href="cart.html"]').forEach(function (link) {
      var badge = $('.rounded-full', link);
      if (badge) {
        badge.textContent = n;
        badge.classList.toggle('hidden', n === 0);
      }
      link.setAttribute('aria-label', 'Cart, ' + plural(n, 'item', 'items'));
    });
  }

  function addToCartWithFeedback(id, qty, colour) {
    var p = D.byId[id];
    if (!Cart.add(id, qty || 1, colour)) {
      toast(p.name + ' is sold out.', null);
      return false;
    }
    toast((qty > 1 ? qty + ' × ' : '') + p.name + ' added to your cart.', { href: 'cart.html', text: 'View cart' });
    return true;
  }

  /* ------------------------------------------------------------------ *
   * Toast (status message, H1 visibility of system status)
   * ------------------------------------------------------------------ */
  var toastTimer;
  function toast(message, link) {
    var box = $('#ag-toast');
    if (!box) {
      box = document.createElement('div');
      box.id = 'ag-toast';
      box.setAttribute('role', 'status');
      box.setAttribute('aria-live', 'polite');
      // Same look as Stitch's "alert-toast" component (top right, primary blue)
      box.setAttribute('data-component-id', 'alert-toast');
      box.className = 'ag-toast fixed top-24 right-6 z-50 hidden max-w-[440px] items-center gap-3 px-4 py-3 rounded-md bg-primary text-on-primary shadow-[0_8px_24px_-4px_rgba(15,23,42,0.18)]';
      document.body.appendChild(box);
    }
    box.innerHTML =
      '<span class="material-symbols-outlined text-[20px]" aria-hidden="true">check_circle</span>' +
      '<span class="font-body text-body-md flex-1">' + esc(message) + '</span>' +
      (link ? '<a href="' + esc(link.href) + '" class="font-body text-body-md underline whitespace-nowrap focus-visible:outline focus-visible:outline-2 focus-visible:outline-on-primary">' + esc(link.text) + '</a>' : '') +
      '<button type="button" aria-label="Close message" class="p-1 rounded hover:opacity-75"><span class="material-symbols-outlined text-[18px]" aria-hidden="true">close</span></button>';
    box.classList.remove('hidden');
    box.classList.add('flex');
    $('button', box).onclick = function () { box.classList.add('hidden'); box.classList.remove('flex'); };
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { box.classList.add('hidden'); box.classList.remove('flex'); }, 6000);
  }

  /* ------------------------------------------------------------------ *
   * Shared markup builders (same classes as the Stitch components)
   * ------------------------------------------------------------------ */
  function stockBadge(p) {
    var s = {
      'in': ['bg-success', 'text-on-success-container', 'In stock'],
      'few': ['bg-warning', 'text-on-warning-container', 'Few left'],
      'out': ['bg-error', 'text-error', 'Sold out']
    }[p.stock];
    return '<span class="inline-flex items-center gap-1.5 shrink-0">' +
      '<span class="w-2 h-2 rounded-full ' + s[0] + '" aria-hidden="true"></span>' +
      '<span class="font-label text-label-sm ' + s[1] + '">' + s[2] + '</span></span>';
  }
  function priceBlock(p) {
    if (!p.was) return '<span class="font-label text-label-lg text-on-surface tabular-nums">' + kr(p.price) + '</span>';
    return '<div class="flex items-baseline gap-2">' +
      '<span class="font-label text-label-lg text-on-surface tabular-nums">' + kr(p.price) + '</span>' +
      '<span class="font-body text-body-md text-on-surface-variant line-through tabular-nums"><span class="sr-only">was </span>' + kr(p.was) + '</span></div>';
  }
  function saleBadge(p) {
    if (!p.was) return '';
    var pct = Math.round((1 - p.price / p.was) * 100);
    return '<span class="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-accent text-on-accent font-label text-label-sm">-' + pct + '%</span>';
  }
  function highlight(name, query) {
    var html = esc(name);
    if (!query) return html;
    norm(query).split(' ').filter(function (t) { return t.length > 1; }).forEach(function (t) {
      var re = new RegExp('(' + t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'ig');
      html = html.replace(re, '<strong>$1</strong>');
    });
    return html;
  }
  function cardHTML(p, opt) {
    opt = opt || {};
    var h = opt.heading || 'h2';
    var out = p.stock === 'out';
    var compare = store.get('compare', []);
    return '<article data-component-id="card-action" data-component-type="card" data-component-variant="action" data-product="' + esc(p.id) + '" ' +
      'class="h-full flex flex-col justify-between bg-background border border-border rounded-md p-4 hover:shadow-[0_8px_24px_-4px_rgba(15,23,42,0.08)] transition-shadow duration-surface-enter">' +
      '<div class="ag-card-main">' +
        '<a href="' + productUrl(p) + '" tabindex="-1" aria-hidden="true" class="ag-card-media block relative aspect-[4/3] bg-surface rounded mb-4 overflow-hidden' + (out ? ' grayscale opacity-60' : '') + '">' +
          '<img src="' + esc(p.img) + '" alt="' + esc(p.name) + '" loading="lazy" class="w-full h-full object-cover">' + saleBadge(p) +
        '</a>' +
        '<div>' +
          '<' + h + ' class="font-headline text-headline-sm text-on-surface">' +
            '<a href="' + productUrl(p) + '" class="hover:text-primary hover:underline underline-offset-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary rounded-sm">' + highlight(p.name, opt.query) + '</a>' +
          '</' + h + '>' +
          '<p class="font-body text-body-md text-on-surface-variant mt-1">' + esc(p.line) + '</p>' +
        '</div>' +
      '</div>' +
      '<footer class="pt-3 mt-4 border-t border-border flex flex-col gap-3">' +
        '<div class="flex items-center justify-between gap-2">' + priceBlock(p) + stockBadge(p) + '</div>' +
        (opt.addToCart ? (out
          ? '<button type="button" disabled class="w-full py-2.5 px-4 rounded bg-surface text-on-surface-variant border border-border cursor-not-allowed"><span class="font-label text-label-md">Sold out</span></button>'
          : '<button type="button" data-add="' + esc(p.id) + '" class="w-full py-2.5 px-4 rounded bg-primary text-on-primary hover:opacity-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary transition-opacity duration-state-change"><span class="font-label text-label-md">Add to cart</span><span class="sr-only">: ' + esc(p.name) + '</span></button>') : '') +
        (opt.compare ? '<label class="inline-flex items-center gap-2 cursor-pointer pt-1 w-fit">' +
          '<input type="checkbox" data-compare="' + esc(p.id) + '"' + (compare.indexOf(p.id) > -1 ? ' checked' : '') + ' class="w-4 h-4 rounded-sm border-outline-variant text-primary focus:ring-primary">' +
          '<span class="font-label text-label-sm text-on-surface-variant">Compare<span class="sr-only"> ' + esc(p.name) + '</span></span></label>' : '') +
      '</footer></article>';
  }

  function breadcrumbHTML(trail) {
    return trail.map(function (step, i) {
      var last = i === trail.length - 1;
      var sep = i ? '<li aria-hidden="true" class="text-on-surface-variant">›</li>' : '';
      return sep + (last
        ? '<li aria-current="page"><span class="font-body text-body-md text-on-surface">' + esc(step[0]) + '</span></li>'
        : '<li><a href="' + esc(step[1]) + '" class="hover:text-primary transition-colors"><span class="font-body text-body-md">' + esc(step[0]) + '</span></a></li>');
    }).join('');
  }
  function categoryTrail(slug) {
    var trail = [['Home', 'index.html']];
    var c = D.categories[slug];
    if (!c) return trail;
    if (c.parent) trail.push([D.categories[c.parent].name, categoryUrl(c.parent)]);
    trail.push([c.name, categoryUrl(slug)]);
    return trail;
  }

  /* Make Stitch's static product cards (home, empty cart, no results) live */
  function wireStaticCards(root) {
    $$('article', root).forEach(function (card) {
      var title = $('h2, h3, h4', card);
      var p = title && findProductByName(textOf(title));
      if (!p) return;
      card.setAttribute('data-product', p.id);
      if (!$('a', title)) {
        title.innerHTML = '<a href="' + productUrl(p) + '" class="hover:text-primary hover:underline underline-offset-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary rounded-sm">' + esc(textOf(title)) + '</a>';
      }
      var img = $('img', card);
      if (img) {
        img.src = p.img;
        var box = img.parentElement;
        if (box && box.tagName !== 'A') {
          box.style.cursor = 'pointer';
          box.addEventListener('click', function () { location.href = productUrl(p); });
        }
      }
      var btn = $$('button', card).filter(function (b) { return /add to cart/i.test(textOf(b)); })[0];
      if (btn) {
        btn.setAttribute('data-add', p.id);
        btn.insertAdjacentHTML('beforeend', '<span class="sr-only">: ' + esc(p.name) + '</span>');
      }
    });
  }

  // One listener for every "Add to cart" button that carries data-add
  document.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-add]');
    if (!btn) return;
    e.preventDefault();
    var ok = addToCartWithFeedback(btn.getAttribute('data-add'), 1);
    if (ok && PAGE === 'cart-empty') location.href = 'cart.html';
  });

  /* ------------------------------------------------------------------ *
   * Header: search + suggestions, category nav, Kids' mega-menu
   * ------------------------------------------------------------------ */
  function searchProducts(query) {
    var tokens = norm(query).split(' ').filter(Boolean);
    if (!tokens.length) return D.products.slice();
    return D.products.filter(function (p) {
      var c = D.categories[p.cat];
      var hay = norm([p.name, p.brand, p.type, p.line, p.title, c.name, c.parent ? D.categories[c.parent].name : '', p.colours.join(' ')].join(' '));
      return tokens.every(function (t) { return hay.indexOf(t) > -1; });
    });
  }

  function initHeaderSearch() {
    $$('form[role="search"]').forEach(function (form) {
      var input = $('input[type="search"]', form);
      if (!input || /help/i.test(input.getAttribute('aria-label') || '')) return; // help-centre search is handled separately
      input.name = 'q';
      input.setAttribute('autocomplete', 'off');
      if ((PAGE === 'search' || PAGE === 'search-empty') && param('q') && form.closest('header')) input.value = param('q');
      form.setAttribute('action', 'search.html');
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var q = input.value.trim();
        if (!q) { input.focus(); return; }
        location.href = 'search.html?q=' + encodeURIComponent(q);
      });
      if (form.closest('header')) attachSuggestions(form, input);
    });
  }

  function attachSuggestions(form, input) {
    var wrap = input.parentElement;
    wrap.classList.add('relative');
    var list = document.createElement('div');
    var id = 'ag-suggest-' + Math.random().toString(36).slice(2, 7);
    list.id = id;
    list.className = 'hidden absolute left-0 right-0 top-full mt-2 bg-background border border-border rounded-md shadow-[0_12px_32px_-4px_rgba(15,23,42,0.16)] p-2 z-50';
    wrap.appendChild(list);
    input.setAttribute('role', 'combobox');
    input.setAttribute('aria-autocomplete', 'list');
    input.setAttribute('aria-expanded', 'false');
    input.setAttribute('aria-controls', id);
    var active = -1;

    function close() { list.classList.add('hidden'); input.setAttribute('aria-expanded', 'false'); input.removeAttribute('aria-activedescendant'); active = -1; }
    function options() { return $$('[role="option"]', list); }
    function setActive(i) {
      var opts = options();
      if (!opts.length) return;
      active = (i + opts.length) % opts.length;
      opts.forEach(function (o, j) {
        o.classList.toggle('bg-surface', j === active);
        o.setAttribute('aria-selected', String(j === active));
      });
      input.setAttribute('aria-activedescendant', opts[active].id);
    }
    function render() {
      var q = input.value.trim();
      if (q.length < 2) { close(); return; }
      var hits = searchProducts(q).sort(function (a, b) { return a.popularity - b.popularity; }).slice(0, 5);
      var cats = Object.keys(D.categories).filter(function (slug) { return norm(D.categories[slug].name).indexOf(norm(q)) > -1; }).slice(0, 2);
      var html = '<ul role="listbox" aria-label="Search suggestions" class="flex flex-col gap-0.5">';
      hits.forEach(function (p, i) {
        html += '<li id="' + id + '-p' + i + '" role="option" aria-selected="false"><a href="' + productUrl(p) + '" tabindex="-1" class="flex items-center gap-3 px-3 py-2 rounded hover:bg-surface text-on-surface">' +
          '<img src="' + esc(p.img) + '" alt="" class="w-10 h-8 object-cover rounded bg-surface">' +
          '<span class="font-body text-body-md flex-1">' + highlight(p.name, q) + '</span>' +
          '<span class="font-label text-label-sm text-on-surface-variant tabular-nums">' + kr(p.price) + '</span></a></li>';
      });
      cats.forEach(function (slug, i) {
        html += '<li id="' + id + '-c' + i + '" role="option" aria-selected="false"><a href="' + categoryUrl(slug) + '" tabindex="-1" class="flex items-center justify-between gap-3 px-3 py-2 rounded hover:bg-surface text-primary">' +
          '<span class="font-label text-label-md">Category: ' + esc(D.categories[slug].name) + '</span><span class="material-symbols-outlined text-[18px]" aria-hidden="true">arrow_forward</span></a></li>';
      });
      html += '<li id="' + id + '-all" role="option" aria-selected="false"><a href="search.html?q=' + encodeURIComponent(q) + '" tabindex="-1" class="flex items-center gap-3 px-3 py-2 rounded hover:bg-surface text-on-surface-variant">' +
        '<span class="material-symbols-outlined text-[18px]" aria-hidden="true">search</span><span class="font-body text-body-md">' +
        (hits.length ? 'See all results for “' + esc(q) + '”' : 'No direct matches – search for “' + esc(q) + '”') + '</span></a></li></ul>';
      list.innerHTML = html;
      list.classList.remove('hidden');
      input.setAttribute('aria-expanded', 'true');
      active = -1;
    }
    input.addEventListener('input', render);
    input.addEventListener('focus', function () { if (input.value.trim().length >= 2) render(); });
    input.addEventListener('keydown', function (e) {
      if (list.classList.contains('hidden')) return;
      if (e.key === 'ArrowDown') { e.preventDefault(); setActive(active + 1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(active - 1); }
      else if (e.key === 'Escape') { close(); }
      else if (e.key === 'Enter' && active > -1) { e.preventDefault(); location.href = $('a', options()[active]).href; }
    });
    document.addEventListener('click', function (e) { if (!form.contains(e.target)) close(); });
  }

  function currentTopCategory() {
    if (PAGE === 'category') return topCategory(param('c') || 'electric-cars');
    if (PAGE === 'product') { var p = D.byId[param('id') || 'mercedes-300s']; return p ? topCategory(p.cat) : null; }
    if (PAGE === 'compare') return 'kids-ride-ons';
    return null;
  }

  function initCategoryNav() {
    var nav = $('nav[aria-label="Product categories"]');
    if (!nav) return;
    var current = currentTopCategory();
    var idle = 'text-on-surface hover:text-primary border-transparent transition-colors duration-state-change';
    var on = 'text-primary border-primary';
    $$('ul a', nav).forEach(function (a) {
      var slug = new URL(a.href, location.href).searchParams.get('c');
      if (!slug || !$('ul', nav).contains(a) || a.closest('ul') !== $('ul', nav)) return;
      on.split(' ').concat(idle.split(' ')).forEach(function (c) { a.classList.remove(c); });
      (slug === current ? on : idle).split(' ').forEach(function (c) { a.classList.add(c); });
      if (slug === current) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });

    // Homepage: Stitch drew the Kids' Ride-Ons mega-menu open. Make it open on hover/focus instead.
    var menu = $(':scope > div:nth-of-type(2)', nav);
    var kids = $('a[href="category.html?c=kids-ride-ons"]', nav);
    if (!menu || !kids) return;
    var li = kids.closest('li');
    var icon = $('.material-symbols-outlined', kids);
    menu.id = 'kids-mega-menu';
    kids.setAttribute('aria-controls', menu.id);
    function show(open) {
      menu.classList.toggle('hidden', !open);
      kids.setAttribute('aria-expanded', String(open));
      if (icon) icon.textContent = open ? 'expand_less' : 'expand_more';
    }
    show(false);
    var hideTimer;
    [li, menu].forEach(function (el) {
      el.addEventListener('mouseenter', function () { clearTimeout(hideTimer); show(true); });
      el.addEventListener('mouseleave', function () { hideTimer = setTimeout(function () { show(false); }, 150); });
    });
    kids.addEventListener('focus', function () { show(true); });
    nav.addEventListener('focusout', function () {
      setTimeout(function () { if (!nav.contains(document.activeElement)) show(false); }, 0);
    });
    nav.addEventListener('keydown', function (e) { if (e.key === 'Escape') { show(false); kids.focus(); } });
  }

  /* ------------------------------------------------------------------ *
   * Footer: newsletter + image credits link
   * ------------------------------------------------------------------ */
  function initFooter() {
    var email = $('#footer-email');
    if (email) {
      var form = email.closest('form');
      var msg = document.createElement('p');
      msg.setAttribute('role', 'status');
      msg.className = 'font-label text-label-sm text-primary-container min-h-[20px]';
      form.appendChild(msg);
      form.setAttribute('novalidate', '');
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.value.trim())) {
          msg.textContent = 'Please enter a valid email address, e.g. name@example.no';
          email.setAttribute('aria-invalid', 'true');
          email.focus();
          return;
        }
        email.removeAttribute('aria-invalid');
        msg.textContent = 'Thanks! You’re subscribed. (Demo: nothing was sent.)';
        email.value = '';
      });
    }
    var copy = findByText('footer span', /© Arngren/);
    if (copy && !$('a[href="credits.html"]', copy.parentElement)) {
      copy.insertAdjacentHTML('afterend', '<a href="credits.html" class="font-body text-body-md text-primary-container underline underline-offset-2 hover:text-on-primary">Image credits</a>');
    }
  }

  /* ------------------------------------------------------------------ *
   * Compare list (shared by category, search and compare pages)
   * ------------------------------------------------------------------ */
  var MAX_COMPARE = 4;
  function toggleCompare(id, on) {
    var list = store.get('compare', []).filter(function (x) { return D.byId[x]; });
    var i = list.indexOf(id);
    if (on && i === -1) {
      if (list.length >= MAX_COMPARE) {
        toast('You can compare up to ' + MAX_COMPARE + ' products. Remove one first.', { href: 'compare.html', text: 'Open compare' });
        return false;
      }
      list.push(id);
    }
    if (!on && i > -1) list.splice(i, 1);
    store.set('compare', list);
    renderCompareBar();
    return true;
  }
  document.addEventListener('change', function (e) {
    var box = e.target.closest('[data-compare]');
    if (!box) return;
    if (!toggleCompare(box.getAttribute('data-compare'), box.checked)) box.checked = false;
  });

  function renderCompareBar() {
    if (PAGE !== 'category' && PAGE !== 'search') return;
    var bar = $('#ag-compare-bar');
    if (!bar) {
      var stitchBar = findByText('body > div', /products selected/);
      bar = stitchBar || document.createElement('div');
      if (!stitchBar) $('body > footer').before(bar);
      bar.id = 'ag-compare-bar';
      bar.className = 'sticky bottom-0 z-30 bg-surface border-t border-border shadow-[0_-8px_24px_-12px_rgba(15,23,42,0.18)]';
      bar.setAttribute('aria-label', 'Compare products');
      bar.setAttribute('role', 'region');
    }
    var ids = store.get('compare', []).filter(function (x) { return D.byId[x]; });
    bar.classList.toggle('hidden', ids.length === 0);
    var names = ids.map(function (x) { return D.byId[x].name; }).join(', ');
    var ready = ids.length >= 2;
    bar.innerHTML =
      '<div class="max-w-[1280px] mx-auto px-page-margin py-3.5 flex items-center justify-between gap-4">' +
        '<div class="flex items-center gap-4 min-w-0">' +
          '<span class="font-label text-label-lg text-on-surface shrink-0" aria-live="polite">' + plural(ids.length, 'product', 'products') + ' selected</span>' +
          '<span class="font-body text-body-md text-on-surface-variant truncate">' + esc(names) + '</span>' +
        '</div>' +
        '<div class="flex items-center gap-3 shrink-0">' +
          '<button type="button" data-compare-clear class="px-3 py-2 text-primary hover:underline"><span class="font-label text-label-md">Clear</span></button>' +
          (ready
            ? '<a href="compare.html" class="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded bg-accent text-on-accent hover:opacity-90 transition-opacity duration-state-change"><span class="font-label text-label-md">Compare now</span></a>'
            : '<span class="inline-flex items-center px-5 py-2.5 rounded bg-background border border-border text-on-surface-variant font-label text-label-md">Select at least 2 to compare</span>') +
        '</div></div>';
    $('[data-compare-clear]', bar).onclick = function () {
      store.set('compare', []);
      $$('[data-compare]').forEach(function (b) { b.checked = false; });
      renderCompareBar();
    };
  }

  /* ------------------------------------------------------------------ *
   * Product listing engine: filters, chips, sort, grid/list, pages
   * (category page and search page)
   * ------------------------------------------------------------------ */
  var PER_PAGE = 9;

  function detailsGroup(title, inner) {
    return '<details open class="border-b border-border pb-5 last:border-b-0 last:pb-0">' +
      '<summary class="flex items-center justify-between cursor-pointer select-none mb-3">' +
        '<span class="font-label text-label-lg text-on-surface">' + esc(title) + '</span>' +
        '<span class="material-symbols-outlined text-[20px] text-on-surface-variant" aria-hidden="true">expand_less</span>' +
      '</summary>' + inner + '</details>';
  }
  function checkRow(group, value, label, count) {
    return '<label class="flex items-center justify-between cursor-pointer">' +
      '<span class="flex items-center gap-2.5">' +
        '<input type="checkbox" data-filter="' + group + '" value="' + esc(value) + '" class="w-4 h-4 rounded-sm border-outline-variant text-primary focus:ring-primary">' +
        '<span class="font-body text-body-md text-on-surface">' + esc(label) + '</span>' +
      '</span>' +
      '<span class="font-label text-label-sm text-on-surface-variant tabular-nums" aria-label="' + count + ' products">' + count + '</span></label>';
  }

  function ageMatches(p, bucket) {
    if (!p.ages) return false; // adult products (e-bikes, tools, …) have no age range
    var b = D.ageBuckets[bucket];
    return p.ages[0] <= b[1] && p.ages[1] >= b[0];
  }

  function Listing(cfg) {
    // cfg: base (products), aside, grid, toolbar refs, groups (which filters), query, onEmpty
    var state = { age: [], seats: [], brand: [], feature: [], inStock: false, maxPrice: null, sort: 'popular', page: 1, view: 'grid', cat: 'all' };
    var base = cfg.base;
    var prices = base.map(function (p) { return p.price; });
    var priceMin = Math.floor(Math.min.apply(null, prices) / 100) * 100;
    var priceMax = Math.ceil(Math.max.apply(null, prices) / 100) * 100;
    state.maxPrice = priceMax;

    function scoped() {
      return state.cat === 'all' ? base : base.filter(function (p) { return topCategory(p.cat) === state.cat; });
    }
    function passes(p, skip) {
      if (skip !== 'age' && state.age.length && !state.age.some(function (b) { return ageMatches(p, +b); })) return false;
      if (skip !== 'seats' && state.seats.length && state.seats.indexOf(String(p.seats)) === -1) return false;
      if (skip !== 'brand' && state.brand.length && state.brand.indexOf(p.brand) === -1) return false;
      if (skip !== 'feature' && state.feature.length && !state.feature.every(function (f) { return p.features.indexOf(f) > -1; })) return false;
      if (state.inStock && p.stock === 'out') return false;
      if (p.price > state.maxPrice) return false;
      return true;
    }
    function results() {
      var list = scoped().filter(function (p) { return passes(p); });
      var sorters = {
        popular: function (a, b) { return a.popularity - b.popularity; },
        'price-asc': function (a, b) { return a.price - b.price; },
        'price-desc': function (a, b) { return b.price - a.price; },
        newest: function (a, b) { return a.added < b.added ? 1 : -1; }
      };
      return list.sort(sorters[state.sort]);
    }

    function buildSidebar() {
      var list = scoped();
      var html = '';
      var groups = cfg.groups;
      if (groups.indexOf('age') > -1) {
        var ageRows = D.ageBuckets.map(function (b, i) {
          var n = list.filter(function (p) { return ageMatches(p, i); }).length;
          return n ? checkRow('age', i, b[2], n) : '';
        }).join('');
        if (ageRows) html += detailsGroup('Age', '<div class="flex flex-col gap-2.5">' + ageRows + '</div>');
      }
      var seated = list.filter(function (p) { return p.seats; });
      if (groups.indexOf('seats') > -1 && seated.length) {
        html += detailsGroup('Seats', '<div class="flex flex-col gap-2.5">' + [1, 2].map(function (s) {
          var n = seated.filter(function (p) { return p.seats === s; }).length;
          return n ? checkRow('seats', s, s + '-seater', n) : '';
        }).join('') + '</div>');
      }
      html += detailsGroup('Price',
        '<div class="flex flex-col gap-3">' +
          '<label for="ag-price" class="font-body text-body-md text-on-surface">Up to <strong id="ag-price-out" class="tabular-nums">' + kr(state.maxPrice) + '</strong></label>' +
          '<input id="ag-price" type="range" min="' + priceMin + '" max="' + priceMax + '" step="100" value="' + state.maxPrice + '" class="w-full accent-primary cursor-pointer">' +
          '<div class="flex items-center justify-between"><span class="font-label text-label-sm text-on-surface-variant tabular-nums">' + kr(priceMin) + '</span><span class="font-label text-label-sm text-on-surface-variant tabular-nums">' + kr(priceMax) + '</span></div>' +
        '</div>');
      if (groups.indexOf('brand') > -1) {
        var brands = {};
        list.forEach(function (p) { brands[p.brand] = (brands[p.brand] || 0) + 1; });
        html += detailsGroup('Brand', '<div class="flex flex-col gap-2">' + Object.keys(brands).sort().map(function (b) { return checkRow('brand', b, b, brands[b]); }).join('') + '</div>');
      }
      var featured = list.filter(function (p) { return p.features.length; });
      if (groups.indexOf('feature') > -1 && featured.length) {
        html += detailsGroup('Features', '<div class="flex flex-col gap-2">' + Object.keys(D.featureNames).map(function (f) {
          var n = list.filter(function (p) { return p.features.indexOf(f) > -1; }).length;
          return n ? checkRow('feature', f, D.featureNames[f], n) : '';
        }).join('') + '</div>');
      }
      html += detailsGroup('Availability',
        '<label class="flex items-center justify-between cursor-pointer">' +
          '<span class="font-body text-body-md text-on-surface">In stock only</span>' +
          '<span class="relative inline-flex items-center">' +
            '<input type="checkbox" id="ag-instock" role="switch" class="sr-only peer"' + (state.inStock ? ' checked' : '') + '>' +
            '<span class="w-10 h-6 bg-outline-variant rounded-full peer-checked:bg-primary peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-primary transition-colors"></span>' +
            '<span class="absolute left-1 top-1 w-4 h-4 bg-background rounded-full transition-transform peer-checked:translate-x-4"></span>' +
          '</span></label>');
      cfg.aside.innerHTML = html;
      $$('[data-filter]', cfg.aside).forEach(function (box) {
        box.checked = state[box.getAttribute('data-filter')].indexOf(box.value) > -1;
        box.addEventListener('change', function () {
          var arr = state[box.getAttribute('data-filter')];
          var i = arr.indexOf(box.value);
          if (box.checked && i === -1) arr.push(box.value);
          if (!box.checked && i > -1) arr.splice(i, 1);
          state.page = 1;
          render();
        });
      });
      $$('details', cfg.aside).forEach(function (d) {
        d.addEventListener('toggle', function () { $('summary .material-symbols-outlined', d).textContent = d.open ? 'expand_less' : 'expand_more'; });
      });
      var range = $('#ag-price');
      range.addEventListener('input', function () {
        state.maxPrice = +range.value;
        $('#ag-price-out').textContent = kr(state.maxPrice);
        state.page = 1;
        render();
      });
      $('#ag-instock').addEventListener('change', function (e) { state.inStock = e.target.checked; state.page = 1; render(); });
    }

    function chipsHTML() {
      var chips = [];
      state.age.forEach(function (v) { chips.push(['age', v, 'Age ' + D.ageBuckets[+v][2].replace(' years', '')]); });
      state.seats.forEach(function (v) { chips.push(['seats', v, v + '-seater']); });
      state.brand.forEach(function (v) { chips.push(['brand', v, v]); });
      state.feature.forEach(function (v) { chips.push(['feature', v, D.featureNames[v]]); });
      if (state.inStock) chips.push(['inStock', '', 'In stock only']);
      if (state.maxPrice < priceMax) chips.push(['maxPrice', '', 'Up to ' + kr(state.maxPrice)]);
      if (!chips.length) return '';
      return chips.map(function (c) {
        return '<button type="button" data-chip="' + c[0] + '" data-value="' + esc(c[1]) + '" class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-primary-container text-on-primary-container border border-border hover:border-primary transition-colors">' +
          '<span class="font-label text-label-sm">' + esc(c[2]) + '</span><span class="material-symbols-outlined text-[16px]" aria-hidden="true">close</span><span class="sr-only">Remove filter</span></button>';
      }).join('') + '<button type="button" data-chip="all" class="text-primary hover:underline px-2 py-1"><span class="font-label text-label-md">Clear all</span></button>';
    }
    function clearFilter(kind, value) {
      if (kind === 'all') { state.age = []; state.seats = []; state.brand = []; state.feature = []; state.inStock = false; state.maxPrice = priceMax; }
      else if (kind === 'inStock') state.inStock = false;
      else if (kind === 'maxPrice') state.maxPrice = priceMax;
      else state[kind].splice(state[kind].indexOf(value), 1);
      state.page = 1;
      buildSidebar();
      render();
    }

    function paginationHTML(total) {
      var pages = Math.ceil(total / PER_PAGE);
      if (pages <= 1) return '';
      var btn = 'w-9 h-9 rounded flex items-center justify-center ';
      var html = '';
      if (state.page > 1) html += '<button type="button" data-goto-page="' + (state.page - 1) + '" class="inline-flex items-center gap-1 px-4 h-9 rounded border border-border bg-background text-on-surface hover:bg-surface"><span class="material-symbols-outlined text-[18px]" aria-hidden="true">chevron_left</span><span class="font-label text-label-md">Previous</span></button>';
      for (var i = 1; i <= pages; i++) {
        html += i === state.page
          ? '<span aria-current="page" class="' + btn + 'bg-primary text-on-primary"><span class="sr-only">Page </span><span class="font-label text-label-md">' + i + '</span></span>'
          : '<button type="button" data-goto-page="' + i + '" class="' + btn + 'border border-border bg-background text-on-surface hover:bg-surface"><span class="sr-only">Page </span><span class="font-label text-label-md">' + i + '</span></button>';
      }
      if (state.page < pages) html += '<button type="button" data-goto-page="' + (state.page + 1) + '" class="inline-flex items-center gap-1 px-4 h-9 rounded border border-border bg-background text-on-surface hover:bg-surface"><span class="font-label text-label-md">Next</span><span class="material-symbols-outlined text-[18px]" aria-hidden="true">chevron_right</span></button>';
      return html;
    }

    function render() {
      var list = results();
      var pages = Math.max(1, Math.ceil(list.length / PER_PAGE));
      state.page = Math.min(state.page, pages);
      var start = (state.page - 1) * PER_PAGE;
      var shown = list.slice(start, start + PER_PAGE);

      cfg.grid.classList.toggle('ag-list', state.view === 'list');
      cfg.grid.classList.toggle('grid-cols-3', state.view === 'grid');
      cfg.grid.classList.toggle('grid-cols-1', state.view === 'list');
      cfg.grid.innerHTML = shown.length
        ? shown.map(function (p) { return cardHTML(p, { compare: true, query: cfg.query, heading: 'h2' }); }).join('')
        : '<div class="col-span-full flex flex-col items-center text-center gap-3 py-16 px-6 bg-surface border border-border rounded-md">' +
            '<span class="material-symbols-outlined text-[40px] text-on-surface-variant" aria-hidden="true">filter_alt_off</span>' +
            '<h2 class="font-headline text-headline-sm text-on-surface">No products match these filters</h2>' +
            '<p class="font-body text-body-md text-on-surface-variant max-w-prose">Try removing a filter or raising the maximum price.</p>' +
            '<button type="button" data-chip="all" class="mt-2 px-5 py-2.5 rounded border border-primary text-primary hover:bg-primary-container"><span class="font-label text-label-md">Clear all filters</span></button></div>';

      if (cfg.chips) cfg.chips.innerHTML = chipsHTML();
      if (cfg.count) cfg.count.textContent = plural(list.length, 'product', 'products');
      if (cfg.showing) cfg.showing.textContent = list.length ? 'Showing ' + (start + 1) + '–' + (start + shown.length) + ' of ' + list.length : 'Showing 0 of 0';
      if (cfg.pager) cfg.pager.innerHTML = paginationHTML(list.length);
      if (cfg.onRender) cfg.onRender(list);
    }

    // Toolbar wiring
    document.addEventListener('click', function (e) {
      var chip = e.target.closest('[data-chip]');
      if (chip) { clearFilter(chip.getAttribute('data-chip'), chip.getAttribute('data-value')); return; }
      var pg = e.target.closest('[data-goto-page]');
      if (pg) { state.page = +pg.getAttribute('data-goto-page'); render(); cfg.grid.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
    });
    if (cfg.sort) {
      var values = ['popular', 'price-asc', 'price-desc', 'newest'];
      $$('option', cfg.sort).forEach(function (o, i) { o.value = values[i]; o.selected = i === 0; });
      cfg.sort.addEventListener('change', function () { state.sort = cfg.sort.value; state.page = 1; render(); });
    }
    if (cfg.viewButtons) {
      cfg.viewButtons.forEach(function (b) {
        b.addEventListener('click', function () {
          state.view = /list/i.test(b.getAttribute('aria-label')) ? 'list' : 'grid';
          cfg.viewButtons.forEach(function (o) {
            var on = o === b;
            o.setAttribute('aria-pressed', String(on));
            ['bg-primary', 'text-on-primary'].forEach(function (c) { o.classList.toggle(c, on); });
            ['bg-background', 'text-on-surface-variant', 'hover:bg-surface'].forEach(function (c) { o.classList.toggle(c, !on); });
          });
          render();
        });
      });
    }

    return {
      state: state, render: render, buildSidebar: buildSidebar,
      setCategory: function (slug) { state.cat = slug; state.page = 1; buildSidebar(); render(); }
    };
  }

  /* ------------------------------------------------------------------ *
   * Page: category
   * ------------------------------------------------------------------ */
  function pageCategory() {
    var slug = param('c') || 'electric-cars';
    var cat = D.categories[slug];
    if (!cat) { location.replace('404.html'); return; }
    var slugs = [slug].concat(cat.children || []);
    var base = D.products.filter(function (p) { return slugs.indexOf(p.cat) > -1; });

    document.title = (cat.title || cat.name) + ' – Arngren';
    var crumb = $('nav[aria-label="Breadcrumb"] ol');
    if (crumb) crumb.innerHTML = breadcrumbHTML(categoryTrail(slug));
    var h1 = $('main h1');
    h1.textContent = cat.title || cat.name;
    var intro = h1.nextElementSibling;
    if (intro) intro.textContent = cat.desc;
    var count = findByText('main span', /^\d+ products?$/);

    var aside = $('aside[aria-label="Product filters"]');
    var grid = $$('main .grid').filter(function (g) { return $(':scope > article', g); })[0];
    var clearLink = findByText('main a, main button', /^Clear all$/);
    var chips = clearLink && clearLink.parentElement;
    var pagerNav = $('nav[aria-label="Pagination"]');
    var showing = findByText('main p', /^Showing/);

    if (!base.length) {
      // Category without products in this prototype: friendly empty state instead of an empty grid
      aside.remove();
      var layout = grid.closest('.grid-cols-\\[280px_1fr\\]') || grid.parentElement.parentElement;
      layout.className = 'pt-8';
      if (count) count.textContent = '0 products';
      grid.parentElement.innerHTML =
        '<div class="flex flex-col items-center text-center gap-4 py-16 px-6 bg-surface border border-border rounded-md">' +
          '<span class="material-symbols-outlined text-[44px] text-primary" aria-hidden="true">inventory_2</span>' +
          '<h2 class="font-headline text-headline-md text-on-surface">New ' + esc(cat.name.toLowerCase()) + ' are on their way</h2>' +
          '<p class="font-body text-body-lg text-on-surface-variant max-w-prose">We’re restocking this category. In the meantime, browse our kids’ electric cars and RC models, or ask us about a specific product.</p>' +
          '<div class="flex flex-wrap justify-center gap-3 pt-2">' +
            '<a href="category.html?c=electric-cars" class="inline-flex items-center px-6 py-3 rounded bg-accent text-on-accent hover:opacity-90"><span class="font-label text-label-lg">Shop kids’ electric cars</span></a>' +
            '<a href="contact.html" class="inline-flex items-center px-6 py-3 rounded border border-primary text-primary hover:bg-primary-container"><span class="font-label text-label-lg">Ask customer service</span></a>' +
          '</div></div>';
      return;
    }

    var listing = Listing({
      base: base, aside: aside, grid: grid, chips: chips, count: count, showing: showing, pager: pagerNav,
      sort: $('select[aria-label="Sort products"]'),
      viewButtons: $$('button[aria-label="Grid view"], button[aria-label="List view"]'),
      groups: ['age', 'seats', 'brand', 'feature']
    });
    listing.buildSidebar();
    listing.render();
    renderCompareBar();
  }

  /* ------------------------------------------------------------------ *
   * Page: search results / no results
   * ------------------------------------------------------------------ */
  function pageSearch() {
    var q = (param('q') || '').trim();
    var base = searchProducts(q);
    if (q && !base.length) { location.replace('search-empty.html?q=' + encodeURIComponent(q)); return; }
    document.title = (q ? 'Results for “' + q + '”' : 'All products') + ' – Arngren';
    var h1 = $('main h1');
    h1.textContent = q ? 'Results for “' + q + '”' : 'All products';
    var found = h1.nextElementSibling;

    var chipBar = $$('main button[aria-pressed]')[0];
    chipBar = chipBar && chipBar.parentElement;
    var tops = {};
    base.forEach(function (p) { var t = topCategory(p.cat); tops[t] = (tops[t] || 0) + 1; });

    var grid = $$('main .grid').filter(function (g) { return $(':scope > article', g); })[0];
    var showing = findByText('main p, main span, main div', /^Showing \d+–\d+ of \d+$/);
    var pager = document.createElement('nav');
    pager.setAttribute('aria-label', 'Pagination');
    pager.className = 'flex items-center justify-end gap-2 pt-8';
    grid.after(pager);

    var listing = Listing({
      base: base, aside: $('aside[aria-label="Search filters"]'), grid: grid, count: found, showing: showing, pager: pager,
      sort: $('select[aria-label="Sort products"]'), groups: ['age'], query: q,
      onRender: function (list) { if (found) found.textContent = plural(list.length, 'product', 'products') + ' found'; }
    });

    function chips() {
      var keys = Object.keys(tops);
      var html = [['all', 'All', base.length]].concat(keys.map(function (k) { return [k, D.categories[k].name, tops[k]]; }))
        .map(function (c) {
          var on = listing.state.cat === c[0];
          return '<button type="button" data-cat="' + c[0] + '" aria-pressed="' + on + '" class="px-4 py-2 rounded-full ' +
            (on ? 'bg-primary text-on-primary' : 'bg-surface text-on-surface border border-border hover:border-primary transition-colors') +
            '"><span class="font-label text-label-md">' + esc(c[1]) + ' (' + c[2] + ')</span></button>';
        }).join('');
      chipBar.innerHTML = html;
      $$('[data-cat]', chipBar).forEach(function (b) {
        b.addEventListener('click', function () { listing.setCategory(b.getAttribute('data-cat')); chips(); });
      });
    }
    if (chipBar) chips();
    listing.buildSidebar();
    listing.render();
    renderCompareBar();
  }

  function levenshtein(a, b) {
    var m = [];
    for (var i = 0; i <= b.length; i++) m[i] = [i];
    for (var j = 0; j <= a.length; j++) m[0][j] = j;
    for (i = 1; i <= b.length; i++) {
      for (j = 1; j <= a.length; j++) {
        m[i][j] = b[i - 1] === a[j - 1] ? m[i - 1][j - 1] : Math.min(m[i - 1][j - 1] + 1, m[i][j - 1] + 1, m[i - 1][j] + 1);
      }
    }
    return m[b.length][a.length];
  }

  function pageSearchEmpty() {
    var q = (param('q') || '').trim();
    if (q && searchProducts(q).length) { location.replace('search.html?q=' + encodeURIComponent(q)); return; }
    var heading = findByText('main h1, main h2', /^No results/);
    if (heading) heading.textContent = q ? 'No results for “' + q + '”' : 'Search for a product';
    document.title = (q ? 'No results for “' + q + '”' : 'Search') + ' – Arngren';

    // "Did you mean": closest word that does return products
    var vocab = {};
    D.products.forEach(function (p) {
      norm([p.name, p.brand, p.type, D.categories[p.cat].name].join(' ')).split(' ').forEach(function (w) { if (w.length > 2) vocab[w] = 1; });
    });
    var suggestion = norm(q).split(' ').map(function (t) {
      if (vocab[t]) return t;
      var best = null, bestD = 3;
      Object.keys(vocab).forEach(function (w) { var dd = levenshtein(t, w); if (dd < bestD) { bestD = dd; best = w; } });
      return best;
    });
    var dym = findByText('main p', /^Did you mean/);
    if (dym) {
      var s = suggestion.every(Boolean) ? suggestion.join(' ') : '';
      if (s && s !== norm(q) && searchProducts(s).length) {
        dym.innerHTML = 'Did you mean: <a href="search.html?q=' + encodeURIComponent(s) + '" class="text-primary underline font-semibold">' + esc(s) + '</a>?';
      } else {
        dym.textContent = 'We couldn’t find a close match. Try one of the tips below or browse a category.';
      }
    }
    wireStaticCards($('main'));
  }

  /* ------------------------------------------------------------------ *
   * Page: product detail
   * ------------------------------------------------------------------ */
  var SWATCH = { Red: 'bg-error', White: 'bg-background border border-outline-variant', Black: 'bg-on-surface', Grey: 'bg-outline', Blue: 'bg-primary', Yellow: 'bg-[#FACC15]', Green: 'bg-success', Purple: 'bg-[#9333EA]', Silver: 'bg-outline-variant', Orange: 'bg-accent', Brown: 'bg-[#8B5A2B]', Pink: 'bg-[#EC4899]', Multi: 'bg-[conic-gradient(#DC2626,#FACC15,#16A34A,#1E3A5F,#DC2626)]', 'Red/Black': 'bg-error', 'Yellow/Black': 'bg-[#FACC15]' };

  function pageProduct() {
    var id = param('id') || 'mercedes-300s';
    var p = D.byId[id];
    if (!p) { location.replace('404.html'); return; }
    var cat = D.categories[p.cat];
    document.title = p.name + ' – Arngren';

    var crumb = $('nav[aria-label="Breadcrumb"] ol');
    if (crumb) crumb.innerHTML = breadcrumbHTML(categoryTrail(p.cat).concat([[p.name, '']]));

    // Gallery
    var images = p.gallery || [p.img];
    var hero = $('main section img');
    var heroBox = hero.parentElement;
    var thumbs = $$('button[aria-pressed] img', heroBox.parentElement)[0];
    var thumbGrid = thumbs && thumbs.closest('.grid');
    var arrows = $$('button[aria-label="Previous image"], button[aria-label="Next image"]', heroBox);
    var index = 0;
    function show(i) {
      index = (i + images.length) % images.length;
      hero.src = images[index];
      hero.alt = p.name + (images.length > 1 ? ' – photo ' + (index + 1) + ' of ' + images.length : '');
      $$('button', thumbGrid).forEach(function (b, j) {
        var on = j === index;
        b.setAttribute('aria-pressed', String(on));
        b.className = 'aspect-[4/3] rounded overflow-hidden bg-surface ' + (on ? 'border-2 border-primary' : 'border border-border hover:border-primary');
      });
    }
    if (thumbGrid) {
      thumbGrid.innerHTML = images.map(function (src, i) {
        return '<button type="button" aria-label="Show photo ' + (i + 1) + '" aria-pressed="false"><img src="' + esc(src) + '" alt="" class="w-full h-full object-cover"></button>';
      }).join('');
      $$('button', thumbGrid).forEach(function (b, i) { b.addEventListener('click', function () { show(i); }); });
      thumbGrid.classList.toggle('hidden', images.length < 2);
    }
    arrows.forEach(function (b) {
      b.classList.toggle('hidden', images.length < 2);
      b.addEventListener('click', function () { show(index + (/next/i.test(b.getAttribute('aria-label')) ? 1 : -1)); });
    });
    show(0);

    // Title block
    var h1 = $('main h1');
    h1.textContent = p.title;
    var type = h1.previousElementSibling;
    if (type) type.textContent = p.type;
    var meta = h1.nextElementSibling;
    if (meta) {
      var ageText = !p.ages ? '' : p.ages[1] >= 99 ? 'Ages ' + p.ages[0] + '+' : 'Ages ' + p.ages[0] + '–' + p.ages[1];
      var metaSpan = $('span', meta);
      metaSpan.innerHTML = (ageText ? esc(ageText) + ' · ' : '') + '<span class="font-mono text-mono-sm">Item no. ' + esc(p.item) + '</span>';
      var ratingText = findByText('span', /^\d\.\d \(\d+ reviews\)$/, meta);
      if (ratingText) ratingText.textContent = p.rating.toFixed(1) + ' (' + p.reviews + ' reviews)';
      var stars = ratingText && ratingText.previousElementSibling;
      if (stars) {
        var full = Math.floor(p.rating), half = p.rating - full >= 0.5;
        stars.innerHTML = [0, 1, 2, 3, 4].map(function (i) {
          var icon = i < full ? 'star' : (i === full && half ? 'star_half' : 'star');
          var fill = i < full || (i === full && half) ? 1 : 0;
          return '<span class="material-symbols-outlined text-[18px]" style="font-variation-settings: \'FILL\' ' + fill + ';">' + icon + '</span>';
        }).join('');
        stars.parentElement.setAttribute('aria-label', 'Rated ' + p.rating + ' out of 5 from ' + p.reviews + ' reviews');
      }
    }

    // Price + stock
    var priceEl = findByText('main div', /^\d[\d\s ]* kr$/);
    var priceWrap = priceEl.parentElement;
    priceEl.innerHTML = kr(p.price) + (p.was ? ' <span class="font-body text-body-lg text-on-surface-variant line-through align-middle"><span class="sr-only">was </span>' + kr(p.was) + '</span>' : '');
    var totalLine = $('p', priceWrap);
    if (totalLine) totalLine.textContent = '+ delivery 199 kr · Total ' + kr(p.price + 199) + ' (free if you collect in Oslo)';
    var pill = $('.rounded-full', priceWrap);
    if (pill) {
      var st = {
        'in': ['bg-success-container text-on-success-container', 'bg-success', 'In stock – ships in 2–5 days'],
        'few': ['bg-warning-container text-on-warning-container', 'bg-warning', 'Only a few left – ships in 2–5 days'],
        'out': ['bg-error-container text-on-error-container', 'bg-error', 'Sold out – new stock expected in January']
      }[p.stock];
      pill.className = 'inline-flex items-center gap-2 mt-3 px-3 py-1 rounded-full ' + st[0];
      pill.innerHTML = '<span class="w-2 h-2 rounded-full ' + st[1] + '" aria-hidden="true"></span><span class="font-label text-label-sm">' + st[2] + '</span>';
    }

    // Colour selector
    var colourLabel = findByText('main span', /^Colour:/);
    var colour = p.colours[0];
    if (colourLabel) {
      var row = colourLabel.nextElementSibling;
      row.setAttribute('role', 'group');
      row.setAttribute('aria-label', 'Colour');
      row.innerHTML = p.colours.map(function (c) {
        return '<button type="button" data-colour="' + esc(c) + '" aria-pressed="false" class="flex items-center gap-2 px-3 py-2 rounded bg-background">' +
          '<span class="w-4 h-4 rounded-full ' + (SWATCH[c] || 'bg-outline') + '" aria-hidden="true"></span>' +
          '<span class="font-label text-label-sm text-on-surface">' + esc(c) + '</span></button>';
      }).join('');
      var pick = function (c) {
        colour = c;
        colourLabel.innerHTML = 'Colour: <span class="text-on-surface-variant">' + esc(c) + '</span>';
        $$('[data-colour]', row).forEach(function (b) {
          var on = b.getAttribute('data-colour') === c;
          b.setAttribute('aria-pressed', String(on));
          b.classList.toggle('border-2', on); b.classList.toggle('border-primary', on);
          b.classList.toggle('border', !on); b.classList.toggle('border-border', !on); b.classList.toggle('hover:border-primary', !on);
        });
      };
      $$('[data-colour]', row).forEach(function (b) { b.addEventListener('click', function () { pick(b.getAttribute('data-colour')); }); });
      pick(colour);
    }

    // Quantity + buttons
    var qty = 1;
    var qtyOut = $('button[aria-label="Decrease quantity"]') && $('button[aria-label="Decrease quantity"]').nextElementSibling;
    var dec = $('button[aria-label="Decrease quantity"]');
    var inc = $('button[aria-label="Increase quantity"]');
    function setQty(n) {
      qty = Math.max(1, Math.min(MAX_QTY, n));
      qtyOut.textContent = qty;
      qtyOut.setAttribute('aria-live', 'polite');
      qtyOut.setAttribute('aria-label', 'Quantity ' + qty);
      dec.disabled = qty === 1; inc.disabled = qty === MAX_QTY;
      dec.classList.toggle('opacity-40', qty === 1); inc.classList.toggle('opacity-40', qty === MAX_QTY);
    }
    dec.addEventListener('click', function () { setQty(qty - 1); });
    inc.addEventListener('click', function () { setQty(qty + 1); });
    setQty(1);
    var addBtn = findByText('main button', /^Add to cart$/);
    var vippsBtn = findByText('main button', /^Pay with Vipps$/);
    if (p.stock === 'out') {
      addBtn.disabled = true;
      addBtn.className = 'flex-1 h-12 px-6 rounded bg-surface text-on-surface-variant border border-border cursor-not-allowed';
      addBtn.innerHTML = '<span class="font-label text-label-lg">Sold out</span>';
      dec.closest('.inline-flex').classList.add('hidden');
      vippsBtn.classList.add('hidden');
    } else {
      addBtn.addEventListener('click', function () { addToCartWithFeedback(p.id, qty, colour); });
      vippsBtn.addEventListener('click', function () { Cart.add(p.id, qty, colour); location.href = 'checkout.html'; });
    }

    // Tabs: Description / Specifications / Delivery & returns / Reviews
    var descPanel = $('#panel-description');
    var cols = $$(':scope > div', descPanel);
    cols[0].innerHTML = p.desc.map(function (t) { return '<p class="font-body text-body-lg text-on-surface text-pretty">' + esc(t) + '</p>'; }).join('') +
      '<ul class="flex flex-col gap-2.5 pt-2">' + p.highlights.map(function (h) {
        return '<li class="flex items-center gap-2.5"><span class="material-symbols-outlined text-[20px] text-success" aria-hidden="true">check_circle</span><span class="font-body text-body-lg text-on-surface">' + esc(h) + '</span></li>';
      }).join('') + '</ul>';
    var specRows = Object.keys(p.specs).map(function (k) { return [k, p.specs[k]]; }).concat([['Item no.', p.item]]);
    var specTable = '<div class="border border-border rounded-md overflow-hidden"><table class="w-full text-left border-collapse"><caption class="sr-only">Specifications for ' + esc(p.name) + '</caption><tbody>' +
      specRows.map(function (r, i) {
        return '<tr class="odd:bg-surface even:bg-background' + (i < specRows.length - 1 ? ' border-b border-border' : '') + '">' +
          '<th scope="row" class="py-3 px-4 w-1/2"><span class="font-label text-label-md text-on-surface-variant">' + esc(r[0]) + '</span></th>' +
          '<td class="py-3 px-4"><span class="font-body text-body-md text-on-surface' + (r[0] === 'Item no.' ? ' font-mono' : '') + '">' + esc(r[1]) + '</span></td></tr>';
      }).join('') + '</tbody></table></div>';
    $('div', cols[1]) ? $('div', cols[1]).outerHTML = specTable : cols[1].insertAdjacentHTML('beforeend', specTable);

    var extraPanels = {
      'panel-specs': '<div class="max-w-[720px]">' + specTable + '</div>',
      'panel-delivery':
        '<div class="grid grid-cols-3 gap-6">' + [
          ['local_shipping', 'Delivery', 'Home delivery with Posten in 2–5 days (199 kr), pick-up point with Bring in 2–4 days (99 kr), or collect free in Oslo.', 'delivery.html'],
          ['assignment_return', '14-day returns', 'Changed your mind? Return unused products within 14 days for a full refund.', 'returns.html'],
          ['verified_user', '1-year warranty', 'If something breaks through normal use within a year, we repair or replace it.', 'warranty.html']
        ].map(function (c) {
          return '<div class="p-5 bg-surface border border-border rounded-md flex flex-col gap-2"><span class="material-symbols-outlined text-[24px] text-primary" aria-hidden="true">' + c[0] + '</span>' +
            '<h3 class="font-headline text-headline-sm text-on-surface">' + c[1] + '</h3><p class="font-body text-body-md text-on-surface-variant">' + c[2] + '</p>' +
            '<a href="' + c[3] + '" class="text-primary hover:underline font-label text-label-md w-fit">Read more</a></div>';
        }).join('') + '</div>',
      'panel-reviews':
        '<div class="flex items-center gap-6 p-6 bg-surface border border-border rounded-md max-w-[720px]">' +
          '<span class="font-headline text-headline-lg text-on-surface tabular-nums">' + p.rating.toFixed(1) + '</span>' +
          '<div><p class="font-label text-label-lg text-on-surface">Average rating from ' + p.reviews + ' verified buyers</p>' +
          '<p class="font-body text-body-md text-on-surface-variant mt-1">Written reviews are not included in this prototype.</p></div></div>'
    };
    var tabs = $$('[role="tab"]');
    Object.keys(extraPanels).forEach(function (pid) {
      if ($('#' + pid)) return;
      var tab = $('[aria-controls="' + pid + '"]');
      descPanel.insertAdjacentHTML('afterend', '<div role="tabpanel" id="' + pid + '" aria-labelledby="' + (tab ? tab.id : '') + '" tabindex="0" class="pt-8 hidden">' + extraPanels[pid] + '</div>');
    });
    var reviewsTab = $('#tab-reviews');
    if (reviewsTab) $('span', reviewsTab).textContent = 'Reviews (' + p.reviews + ')';
    function selectTab(tab, focus) {
      tabs.forEach(function (t) {
        var on = t === tab;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        t.className = 'pb-3.5 border-b-2 ' + (on ? 'border-primary text-primary' : 'border-transparent text-on-surface-variant hover:text-on-surface');
        $('#' + t.getAttribute('aria-controls')).classList.toggle('hidden', !on);
      });
      if (focus) tab.focus();
    }
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { selectTab(t); });
      t.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowRight') selectTab(tabs[(i + 1) % tabs.length], true);
        if (e.key === 'ArrowLeft') selectTab(tabs[(i - 1 + tabs.length) % tabs.length], true);
        if (e.key === 'Home') selectTab(tabs[0], true);
        if (e.key === 'End') selectTab(tabs[tabs.length - 1], true);
      });
    });

    // Similar products
    var similarHeading = findByText('main h2', /^Similar/);
    if (similarHeading) {
      var section = similarHeading.closest('section');
      similarHeading.textContent = { 'electric-cars': 'Similar cars', 'rc-cars': 'Similar RC models', 'electric-atvs': 'Similar quads', 'pedal-go-karts': 'Similar go-karts' }[p.cat] || 'Similar products';
      var seeAll = $('a', similarHeading.parentElement);
      if (seeAll) { seeAll.href = categoryUrl(p.cat); $('span', seeAll).textContent = 'See all ' + cat.name.toLowerCase(); }
      var similar = D.products.filter(function (x) { return x.cat === p.cat && x.id !== p.id; })
        .sort(function (a, b) { return Math.abs(a.price - p.price) - Math.abs(b.price - p.price); }).slice(0, 4);
      $('.grid', section).innerHTML = similar.map(function (x) { return cardHTML(x, { heading: 'h3', addToCart: true }); }).join('');
    }
  }

  /* ------------------------------------------------------------------ *
   * Page: compare
   * ------------------------------------------------------------------ */
  function pageCompare() {
    var table = $('main table');
    var headRow = $('thead tr', table);
    var firstTh = headRow.querySelector('th').outerHTML;
    var toggle = findByText('main label', /Highlight differences/);
    var diffBox = toggle && $('input', toggle);
    if (diffBox) diffBox.setAttribute('role', 'switch');
    var clear = findByText('main a, main button', /Clear comparison/);
    var h1 = $('main h1');

    function render() {
      var ids = store.get('compare', []).filter(function (x) { return D.byId[x]; });
      var items = ids.map(function (x) { return D.byId[x]; });
      h1.textContent = items.length ? 'Compare ' + plural(items.length, 'product', 'products') : 'Compare products';
      if (clear) clear.classList.toggle('hidden', !items.length);
      if (!items.length) {
        table.closest('div').innerHTML = '<div class="flex flex-col items-center text-center gap-3 py-16 px-6 bg-surface border border-border rounded-md">' +
          '<span class="material-symbols-outlined text-[40px] text-primary" aria-hidden="true">compare_arrows</span>' +
          '<h2 class="font-headline text-headline-md text-on-surface">Nothing to compare yet</h2>' +
          '<p class="font-body text-body-lg text-on-surface-variant max-w-prose">Tick “Compare” on up to 4 products in a category or in search results, then come back here.</p>' +
          '<a href="category.html?c=electric-cars" class="mt-2 inline-flex items-center px-6 py-3 rounded bg-accent text-on-accent hover:opacity-90"><span class="font-label text-label-lg">Browse electric cars</span></a></div>';
        return;
      }
      var cols = items.length < MAX_COMPARE ? items.length + 1 : items.length;
      $('colgroup', table) && ($('colgroup', table).innerHTML = '<col class="w-[200px]">' + new Array(cols + 1).join('<col>'));
      headRow.innerHTML = firstTh + items.map(function (p) {
        return '<th scope="col" class="p-5 border-r border-border font-normal align-top"><div class="flex flex-col gap-3">' +
          '<a href="' + productUrl(p) + '" class="relative block aspect-[4/3] bg-surface rounded overflow-hidden' + (p.stock === 'out' ? ' grayscale opacity-60' : '') + '"><img src="' + esc(p.img) + '" alt="" class="w-full h-full object-cover">' + saleBadge(p).replace('top-2.5 left-2.5', 'top-2 left-2') + '</a>' +
          '<h2 class="font-headline text-headline-sm text-on-surface"><a href="' + productUrl(p) + '" class="hover:text-primary hover:underline">' + esc(p.name) + '</a></h2>' +
          priceBlock(p) +
          (p.stock === 'out'
            ? '<button type="button" disabled class="w-full py-2.5 px-4 rounded bg-surface text-on-surface-variant border border-border cursor-not-allowed"><span class="font-label text-label-md">Sold out</span></button>'
            : '<button type="button" data-add="' + esc(p.id) + '" class="w-full py-2.5 px-4 rounded bg-primary text-on-primary hover:opacity-95 transition-opacity"><span class="font-label text-label-md">Add to cart</span><span class="sr-only">: ' + esc(p.name) + '</span></button>') +
          '<button type="button" data-remove="' + esc(p.id) + '" class="text-on-surface-variant hover:text-error hover:underline w-fit"><span class="font-label text-label-sm">× Remove</span><span class="sr-only"> ' + esc(p.name) + ' from comparison</span></button>' +
          '</div></th>';
      }).join('') + (items.length < MAX_COMPARE
        ? '<th scope="col" class="p-5 font-normal align-top"><a href="category.html?c=electric-cars" class="h-full min-h-[260px] flex flex-col items-center justify-center text-center gap-3 p-3 rounded-md border-2 border-dashed border-outline-variant bg-surface hover:border-primary hover:bg-primary-container/40 transition-colors">' +
          '<span class="w-10 h-10 rounded-full bg-background border border-border flex items-center justify-center text-primary"><span class="material-symbols-outlined text-[22px]" aria-hidden="true">add</span></span>' +
          '<span class="font-label text-label-md text-primary">Add a product to compare</span></a></th>' : '');

      var keys = [];
      items.forEach(function (p) { Object.keys(p.specs).forEach(function (k) { if (keys.indexOf(k) === -1) keys.push(k); }); });
      var rows = keys.map(function (k) { return [k, items.map(function (p) { return p.specs[k] || '—'; })]; });
      rows.push(['Stock status', items.map(function (p) { return { 'in': 'In stock', few: 'Few left', out: 'Sold out' }[p.stock]; })]);
      var highlightOn = diffBox ? diffBox.checked : true;
      $('tbody', table).innerHTML = rows.map(function (r) {
        var differs = items.length > 1 && r[1].some(function (v) { return v !== r[1][0]; });
        var hl = highlightOn && differs;
        return '<tr class="border-b border-border ' + (hl ? 'bg-warning-container' : 'bg-background') + '">' +
          '<th scope="row" class="py-3.5 px-5 border-r border-border ' + (hl ? '' : 'bg-surface') + '"><span class="font-label text-label-md ' + (hl ? 'text-on-warning-container' : 'text-on-surface-variant') + '">' + esc(r[0]) + (hl ? '<span class="sr-only"> (differs)</span>' : '') + '</span></th>' +
          r[1].map(function (v) { return '<td class="py-3.5 px-5 border-r border-border"><span class="font-body text-body-md ' + (hl ? 'text-on-warning-container' : 'text-on-surface') + '">' + esc(v) + '</span></td>'; }).join('') +
          (items.length < MAX_COMPARE ? '<td class="py-3.5 px-5 bg-surface/50"><span class="font-body text-body-md text-on-surface-variant">—</span></td>' : '') + '</tr>';
      }).join('');
    }
    document.addEventListener('click', function (e) {
      var rm = e.target.closest('[data-remove]');
      if (!rm) return;
      toggleCompare(rm.getAttribute('data-remove'), false);
      render();
    });
    if (diffBox) diffBox.addEventListener('change', render);
    if (clear) clear.addEventListener('click', function (e) { e.preventDefault(); store.set('compare', []); render(); });
    render();
  }

  /* ------------------------------------------------------------------ *
   * Page: cart
   * ------------------------------------------------------------------ */
  var DELIVERY_DEFAULT = 199;

  function pageCart() {
    if (!Cart.items().length && !store.get('lastRemoved', null)) { location.replace('cart-empty.html'); return; }
    var h1 = $('main h1');
    var banner = $('main [role="status"]');
    var firstItem = $('main article');
    var list = firstItem.parentElement;
    var summary = $('aside[aria-label="Order summary"]');
    var subtotalEl = findByText('span', /^Subtotal$/, summary).nextElementSibling;
    var deliveryEl = findByText('span', /^Delivery/, summary).nextElementSibling;
    var totalEl = findByText('span', /^Total incl\. VAT$/, summary).nextElementSibling;
    var discountForm = $('form', summary);
    var codeInput = $('input', discountForm);
    var codeMsg = document.createElement('p');
    codeMsg.setAttribute('role', 'status');
    codeMsg.className = 'font-label text-label-sm -mt-3';
    discountForm.after(codeMsg);
    var discountRow = document.createElement('div');
    discountRow.className = 'flex items-center justify-between hidden';
    discountRow.innerHTML = '<span class="font-body text-body-md text-success">Discount</span><span class="font-label text-label-md text-success tabular-nums"></span>';
    deliveryEl.parentElement.after(discountRow);
    var checkoutBtn = findByText('a', /Go to checkout/, summary);

    function lineHTML(item, i) {
      var p = D.byId[item.id];
      return '<article class="flex items-start gap-5 p-5 bg-background border border-border rounded-md">' +
        '<a href="' + productUrl(p) + '" class="w-32 aspect-[4/3] bg-surface rounded overflow-hidden shrink-0"><img src="' + esc(p.img) + '" alt="' + esc(p.name) + '" class="w-full h-full object-cover"></a>' +
        '<div class="flex-1 flex flex-col gap-2">' +
          '<div class="flex items-start justify-between gap-4"><div>' +
            '<h2 class="font-headline text-headline-sm text-on-surface"><a href="' + productUrl(p) + '" class="hover:text-primary hover:underline">' + esc(p.name) + '</a></h2>' +
            '<p class="font-body text-body-md text-on-surface-variant mt-0.5">Colour: ' + esc(item.colour) + ' · <span class="font-mono text-mono-sm">Item no. ' + esc(p.item) + '</span></p>' +
          '</div><span class="font-label text-label-lg text-on-surface tabular-nums shrink-0">' + kr(p.price * item.qty) + '</span></div>' +
          '<div class="flex items-center justify-between pt-3 mt-1 border-t border-border"><div class="flex items-center gap-4">' +
            '<div class="inline-flex items-center border border-border rounded bg-background">' +
              '<button type="button" data-qty="' + i + '" data-delta="-1" aria-label="Decrease quantity of ' + esc(p.name) + '"' + (item.qty <= 1 ? ' disabled' : '') + ' class="w-9 h-9 flex items-center justify-center text-on-surface hover:bg-surface disabled:opacity-40 disabled:cursor-not-allowed"><span class="material-symbols-outlined text-[18px]" aria-hidden="true">remove</span></button>' +
              '<span class="w-8 text-center font-label text-label-md text-on-surface tabular-nums" aria-label="Quantity ' + item.qty + '">' + item.qty + '</span>' +
              '<button type="button" data-qty="' + i + '" data-delta="1" aria-label="Increase quantity of ' + esc(p.name) + '"' + (item.qty >= MAX_QTY ? ' disabled' : '') + ' class="w-9 h-9 flex items-center justify-center text-on-surface hover:bg-surface disabled:opacity-40 disabled:cursor-not-allowed"><span class="material-symbols-outlined text-[18px]" aria-hidden="true">add</span></button>' +
            '</div><span class="font-body text-body-md text-on-surface-variant tabular-nums">' + kr(p.price) + ' each</span></div>' +
            '<button type="button" data-remove-line="' + i + '" class="text-on-surface-variant hover:text-error hover:underline"><span class="font-label text-label-md">Remove</span><span class="sr-only"> ' + esc(p.name) + '</span></button>' +
          '</div></div></article>';
    }

    function render() {
      var items = Cart.items();
      var removed = store.get('lastRemoved', null);
      if (!items.length && !removed) { location.replace('cart-empty.html'); return; }
      var n = items.reduce(function (s, i) { return s + i.qty; }, 0);
      h1.textContent = 'Your cart (' + plural(n, 'item', 'items') + ')';
      document.title = h1.textContent + ' – Arngren';
      $$('article', list).forEach(function (a) { a.remove(); });
      banner.insertAdjacentHTML('afterend', items.map(lineHTML).join(''));
      if (!items.length) banner.insertAdjacentHTML('afterend', '<article class="p-5 bg-surface border border-border rounded-md font-body text-body-md text-on-surface-variant">Your cart is empty.</article>');

      banner.classList.toggle('hidden', !removed);
      if (removed) {
        $('span.font-body', banner).innerHTML = esc(D.byId[removed.item.id].name) + ' removed. <button type="button" data-undo class="underline font-semibold ml-1">Undo</button>';
      }

      var sub = Cart.subtotal(items);
      var rate = Cart.discountRate();
      var discount = Math.round(sub * rate);
      var delivery = items.length ? DELIVERY_DEFAULT : 0;
      subtotalEl.textContent = kr(sub);
      deliveryEl.textContent = items.length ? kr(delivery) : '–';
      discountRow.classList.toggle('hidden', !discount);
      $('span:last-child', discountRow).textContent = '−' + kr(discount);
      totalEl.textContent = kr(sub - discount + delivery);
      checkoutBtn.classList.toggle('pointer-events-none', !items.length);
      checkoutBtn.classList.toggle('opacity-50', !items.length);
      checkoutBtn.setAttribute('aria-disabled', String(!items.length));
    }

    list.addEventListener('click', function (e) {
      var items = Cart.items();
      var q = e.target.closest('[data-qty]');
      var rm = e.target.closest('[data-remove-line]');
      if (q) {
        var line = items[+q.getAttribute('data-qty')];
        line.qty = Math.max(1, Math.min(MAX_QTY, line.qty + (+q.getAttribute('data-delta'))));
        store.remove('lastRemoved');
        Cart.save(items);
        render();
        var again = $('[data-qty="' + q.getAttribute('data-qty') + '"][data-delta="' + q.getAttribute('data-delta') + '"]', list);
        if (again && !again.disabled) again.focus();
      } else if (rm) {
        var idx = +rm.getAttribute('data-remove-line');
        store.set('lastRemoved', { item: items[idx], index: idx });
        items.splice(idx, 1);
        Cart.save(items);
        render();
        var undo = $('[data-undo]', banner);
        if (undo) undo.focus();
      } else if (e.target.closest('[data-undo]')) {
        var r = store.get('lastRemoved', null);
        if (r) { items.splice(Math.min(r.index, items.length), 0, r.item); store.remove('lastRemoved'); Cart.save(items); render(); }
      } else if (e.target.closest('button[aria-label="Dismiss notification"]')) {
        store.remove('lastRemoved');
        render();
      }
    });

    discountForm.addEventListener('submit', function (e) { e.preventDefault(); applyCode(); });
    $('button', discountForm).addEventListener('click', applyCode);
    function applyCode() {
      var code = codeInput.value.trim().toUpperCase();
      if (!code) { codeMsg.className = 'font-label text-label-sm -mt-3 text-error'; codeMsg.textContent = 'Enter a discount code first.'; codeInput.focus(); return; }
      if (D.discountCodes[code]) {
        store.set('discount', code);
        codeInput.removeAttribute('aria-invalid');
        codeMsg.className = 'font-label text-label-sm -mt-3 text-success';
        codeMsg.textContent = 'Code ' + code + ' applied: ' + Math.round(D.discountCodes[code] * 100) + '% off.';
      } else {
        codeMsg.className = 'font-label text-label-sm -mt-3 text-error';
        codeMsg.textContent = '“' + code + '” isn’t a valid code. Check the spelling (try WELCOME10).';
        codeInput.setAttribute('aria-invalid', 'true');
      }
      render();
    }
    if (store.get('discount', null)) { codeInput.value = store.get('discount'); }
    // Leaving the page forgets the undo state
    window.addEventListener('pagehide', function () { store.remove('lastRemoved'); });
    render();
  }

  function pageCartEmpty() {
    if (Cart.items().length) { location.replace('cart.html'); return; }
    wireStaticCards($('main'));
  }

  /* ------------------------------------------------------------------ *
   * Page: checkout (validation, H5 error prevention / H9 recovery)
   * ------------------------------------------------------------------ */
  function pageCheckout() {
    var items = Cart.items();
    if (!items.length) { location.replace('cart-empty.html'); return; }
    var form = $('main form');
    form.setAttribute('novalidate', '');
    var summary = $('aside[aria-label="Order summary"]');

    function field(labelRe) {
      var span = findByText('label > span', labelRe, form);
      var label = span && span.parentElement;
      return label ? $('input', label) : null;
    }
    var F = {
      email: { el: field(/^Email$/), label: 'Email', auto: 'email', check: function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? '' : 'Enter an email address like name@example.no'; } },
      phone: { el: field(/^Mobile number$/), label: 'Mobile number', auto: 'tel-national', check: function (v) { return /^[49]\d{7}$/.test(v.replace(/\s/g, '')) ? '' : 'Enter an 8-digit Norwegian mobile number, e.g. 912 34 567'; } },
      first: { el: field(/^First name$/), label: 'First name', auto: 'given-name', check: function (v) { return v ? '' : 'Enter your first name'; } },
      last: { el: field(/^Last name$/), label: 'Last name', auto: 'family-name', check: function (v) { return v ? '' : 'Enter your last name'; } },
      street: { el: field(/^Street address$/), label: 'Street address', auto: 'street-address', check: function (v) { return v.length >= 3 ? '' : 'Enter your street and house number'; } },
      postcode: { el: field(/^Postcode$/), label: 'Postcode', auto: 'postal-code', check: function (v) { return /^\d{4}$/.test(v) ? '' : 'Postcode must be 4 digits, e.g. 0378'; } },
      city: { el: field(/^City$/), label: 'City', auto: 'address-level2', check: function (v) { return v ? '' : 'Enter your city'; } }
    };
    var terms = $('input[type="checkbox"]', form);
    var errorBox = document.createElement('div');
    errorBox.className = 'hidden p-4 rounded-md bg-error-container text-on-error-container border border-error';
    errorBox.setAttribute('role', 'alert');
    errorBox.tabIndex = -1;
    form.prepend(errorBox);

    function setError(el, anchor, id, message) {
      var msg = document.getElementById(id);
      if (message) {
        if (!msg) {
          msg = document.createElement('span');
          msg.id = id;
          msg.className = 'font-label text-label-sm text-error';
          anchor.after(msg);
        }
        msg.textContent = message;
        el.setAttribute('aria-invalid', 'true');
        el.setAttribute('aria-describedby', id);
        if (el.type !== 'checkbox') { el.classList.remove('border', 'border-border'); el.classList.add('border-2', 'border-error'); }
      } else {
        if (msg) msg.remove();
        el.removeAttribute('aria-invalid');
        el.removeAttribute('aria-describedby');
        if (el.type !== 'checkbox') { el.classList.remove('border-2', 'border-error'); el.classList.add('border', 'border-border'); }
      }
    }
    function anchorFor(el) { return el.parentElement.tagName === 'LABEL' ? el : el.parentElement; }
    function validate(key) {
      var f = F[key];
      var message = f.check(f.el.value.trim());
      setError(f.el, anchorFor(f.el), 'err-' + key, message);
      return message;
    }
    function validateTerms() {
      var message = terms.checked ? '' : 'Please accept the terms of sale to place your order';
      setError(terms, terms.parentElement, 'err-terms', message);
      return message;
    }

    Object.keys(F).forEach(function (key) {
      var f = F[key];
      if (!f.el) return;
      f.el.name = key;
      f.el.required = true;
      f.el.setAttribute('aria-required', 'true');
      f.el.setAttribute('autocomplete', f.auto);
      f.el.addEventListener('blur', function () { if (f.el.value.trim() || f.el.dataset.touched) validate(key); f.el.dataset.touched = '1'; });
      f.el.addEventListener('input', function () { if (f.el.getAttribute('aria-invalid')) validate(key); });
    });
    // Keep only digits in the postcode
    F.postcode.el.addEventListener('input', function () { this.value = this.value.replace(/\D/g, '').slice(0, 4); });
    terms.addEventListener('change', function () { if (terms.getAttribute('aria-invalid')) validateTerms(); });

    // Delivery + payment choices
    var deliveryRadios = $$('input[name="delivery"]', form);
    deliveryRadios.forEach(function (r, i) { r.value = D.deliveryOptions[i].id; });
    var paymentRadios = $$('input[name="payment"]', form);
    var payNames = ['vipps', 'card', 'bank'];
    paymentRadios.forEach(function (r, i) { r.value = payNames[i]; });

    // Order summary
    var itemsBox = $('img', summary).closest('.flex-col');
    var subtotalEl = findByText('span', /^Subtotal$/, summary).nextElementSibling;
    var deliveryLabel = findByText('span', /^Delivery/, summary);
    var deliveryEl = deliveryLabel.nextElementSibling;
    var totalEl = findByText('span', /^Total incl\. VAT$/, summary).nextElementSibling;
    var placeBtn = findByText('button', /^Place order/, summary);
    var reassure = placeBtn.nextElementSibling;
    var discountRow = document.createElement('div');
    discountRow.className = 'flex items-center justify-between hidden';
    discountRow.innerHTML = '<span class="font-body text-body-md text-success">Discount</span><span class="font-label text-label-md text-success tabular-nums"></span>';
    deliveryEl.parentElement.after(discountRow);

    itemsBox.innerHTML = items.map(function (item) {
      var p = D.byId[item.id];
      return '<div class="flex items-center justify-between gap-3"><div class="flex items-center gap-3">' +
        '<div class="w-16 aspect-[4/3] bg-surface rounded overflow-hidden shrink-0"><img src="' + esc(p.img) + '" alt="" class="w-full h-full object-cover"></div>' +
        '<div><p class="font-label text-label-md text-on-surface">' + esc(p.name) + '</p><p class="font-label text-label-sm text-on-surface-variant">' + esc(item.colour) + ' · Qty ' + item.qty + '</p></div></div>' +
        '<span class="font-label text-label-md text-on-surface tabular-nums shrink-0">' + kr(p.price * item.qty) + '</span></div>';
    }).join('');

    function totals() {
      var opt = D.deliveryOptions[Math.max(0, deliveryRadios.findIndex(function (r) { return r.checked; }))];
      var sub = Cart.subtotal(items);
      var discount = Math.round(sub * Cart.discountRate());
      var total = sub - discount + opt.price;
      subtotalEl.textContent = kr(sub);
      deliveryLabel.textContent = 'Delivery (' + opt.short + ')';
      deliveryEl.textContent = opt.price ? kr(opt.price) : 'Free';
      discountRow.classList.toggle('hidden', !discount);
      $('span:last-child', discountRow).textContent = '−' + kr(discount);
      totalEl.textContent = kr(total);
      $('span', placeBtn).textContent = 'Place order – ' + kr(total);
      var pay = payNames[Math.max(0, paymentRadios.findIndex(function (r) { return r.checked; }))];
      reassure.textContent = {
        vipps: 'You won’t be charged until you confirm in Vipps.',
        card: 'You’ll enter your card details on the next, secure step. (Demo: no payment is taken.)',
        bank: 'We’ll email you our account details. Your order ships when the payment arrives.'
      }[pay];
      return { sub: sub, discount: discount, delivery: opt, total: total, pay: pay };
    }
    form.addEventListener('change', function (e) { if (e.target.name === 'delivery' || e.target.name === 'payment') totals(); });
    totals();

    function placeOrder() {
      var errors = Object.keys(F).map(function (k) { return [k, validate(k)]; }).filter(function (x) { return x[1]; });
      if (validateTerms()) errors.push(['terms', 'terms']);
      if (errors.length) {
        errorBox.innerHTML = '<p class="font-label text-label-lg">Please fix ' + plural(errors.length, 'field', 'fields') + ' before placing your order:</p><ul class="mt-2 flex flex-col gap-1 list-disc pl-5">' +
          errors.map(function (e) {
            var label = e[0] === 'terms' ? 'Terms of sale' : F[e[0]].label;
            return '<li><a href="#" data-focus="' + e[0] + '" class="underline font-body text-body-md">' + esc(label) + '</a></li>';
          }).join('') + '</ul>';
        errorBox.classList.remove('hidden');
        errorBox.focus();
        errorBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
        return;
      }
      errorBox.classList.add('hidden');
      var t = totals();
      var now = new Date();
      var number = 'AG-' + now.toISOString().slice(0, 10).replace(/-/g, '') + '-' + String(Math.floor(1000 + Math.random() * 9000));
      store.set('order', {
        number: number, date: now.toISOString(), items: items,
        email: F.email.el.value.trim(), phone: F.phone.el.value.trim(),
        name: F.first.el.value.trim() + ' ' + F.last.el.value.trim(), first: F.first.el.value.trim(),
        street: F.street.el.value.trim(), postcode: F.postcode.el.value.trim(), city: F.city.el.value.trim(),
        delivery: t.delivery, payment: t.pay, subtotal: t.sub, discount: t.discount, total: t.total
      });
      store.set('cart', []);
      store.remove('discount');
      placeBtn.disabled = true;
      $('span', placeBtn).textContent = 'Placing order…';
      setTimeout(function () { location.href = 'confirmation.html'; }, 600);
    }
    errorBox.addEventListener('click', function (e) {
      var a = e.target.closest('[data-focus]');
      if (!a) return;
      e.preventDefault();
      (a.getAttribute('data-focus') === 'terms' ? terms : F[a.getAttribute('data-focus')].el).focus();
    });
    placeBtn.addEventListener('click', placeOrder);
    form.addEventListener('submit', function (e) { e.preventDefault(); placeOrder(); });
  }

  /* ------------------------------------------------------------------ *
   * Page: order confirmation
   * ------------------------------------------------------------------ */
  function addWorkingDays(date, days) {
    var d = new Date(date);
    while (days > 0) { d.setDate(d.getDate() + 1); if (d.getDay() !== 0 && d.getDay() !== 6) days--; }
    return d;
  }
  function pageConfirmation() {
    var printBtn = findByText('main button', /Print receipt/);
    if (printBtn) printBtn.addEventListener('click', function () { window.print(); });
    var o = store.get('order', null);
    if (!o) return; // opened directly: keep the Stitch sample order
    document.title = 'Order ' + o.number + ' confirmed – Arngren';
    $('main h1').textContent = 'Thank you, ' + o.first + '! Your order is confirmed.';
    var intro = $('main h1').nextElementSibling;
    intro.innerHTML = 'Order number <span class="font-mono text-mono-sm text-on-surface">' + esc(o.number) + '</span> · A confirmation has been sent to ' + esc(o.email);

    var from = addWorkingDays(o.date, o.delivery.id === 'pickup' ? 2 : 2);
    var to = addWorkingDays(o.date, o.delivery.id === 'pickup' ? 4 : 5);
    var fmt = function (d) { return d.getDate() + ' ' + d.toLocaleString('en-GB', { month: 'short' }); };
    var est = findByText('main p', /^Estimated/);
    if (est) est.textContent = o.delivery.id === 'collect' ? 'Ready to collect in Oslo in 1–2 days' : 'Estimated ' + fmt(from) + '–' + fmt(to);
    var shipped = findByText('main p', /Posten\/Bring/);
    if (shipped && o.delivery.id === 'collect') shipped.textContent = 'We’ll text you when it’s ready';

    var itemsBox = $$('main img').filter(function (i) { return i.closest('section'); })[0];
    itemsBox = itemsBox && itemsBox.closest('.flex-col');
    if (itemsBox) {
      itemsBox.innerHTML = o.items.map(function (item) {
        var p = D.byId[item.id];
        if (!p) return '';
        return '<div class="flex items-center justify-between gap-4"><div class="flex items-center gap-4">' +
          '<div class="w-16 aspect-[4/3] bg-surface rounded overflow-hidden shrink-0"><img src="' + esc(p.img) + '" alt="" class="w-full h-full object-cover"></div>' +
          '<div><p class="font-label text-label-md text-on-surface">' + esc(p.name) + '</p><p class="font-label text-label-sm text-on-surface-variant">' + esc(item.colour) + ' · Qty ' + item.qty + ' · Item no. ' + esc(p.item) + '</p></div></div>' +
          '<span class="font-label text-label-md text-on-surface tabular-nums">' + kr(p.price * item.qty) + '</span></div>';
      }).join('');
    }
    var addr = findByText('main h3', /^Delivery address$/);
    if (addr) addr.nextElementSibling.innerHTML = esc(o.name) + '<br>' + esc(o.street) + '<br>' + esc(o.postcode) + ' ' + esc(o.city) + ', Norway';
    var pay = findByText('main h3', /^Payment method$/);
    if (pay) {
      var payP = pay.nextElementSibling;
      payP.textContent = { vipps: 'Vipps – paid', card: 'Card (Visa/Mastercard) – paid', bank: 'Bank transfer – waiting for payment' }[o.payment];
      var delP = payP.nextElementSibling;
      if (delP) delP.textContent = 'Delivery: ' + o.delivery.short + ' (' + (o.delivery.price ? kr(o.delivery.price) : 'free') + ')' + (o.discount ? ' · Discount −' + kr(o.discount) : '');
    }
    var total = findByText('main span', /^Total incl\. VAT$/);
    if (total) total.nextElementSibling.textContent = kr(o.total);
  }

  /* ------------------------------------------------------------------ *
   * Page: help centre (search the FAQ)
   * ------------------------------------------------------------------ */
  function pageHelp() {
    var input = $('input[aria-label="Search help articles"]');
    if (!input) return;
    var form = input.closest('form');
    var items = $$('.faq-item');
    var status = document.createElement('p');
    status.setAttribute('role', 'status');
    status.className = 'font-body text-body-md text-on-surface-variant mt-3';
    form.after(status);
    function filter() {
      var q = norm(input.value);
      var shown = 0;
      items.forEach(function (item) {
        var hit = !q || norm(item.textContent).indexOf(q) > -1;
        item.classList.toggle('hidden', !hit);
        if (hit) shown++;
        if (hit && q) {
          var btn = $('.faq-trigger', item);
          if (btn && btn.getAttribute('aria-expanded') !== 'true') btn.click();
        }
      });
      status.innerHTML = !q ? '' : shown
        ? plural(shown, 'answer', 'answers') + (shown === 1 ? ' matches “' : ' match “') + esc(input.value.trim()) + '”.'
        : 'No answers match “' + esc(input.value.trim()) + '”. <a href="contact.html" class="text-primary underline">Ask customer service</a> – we reply within 1 working day.';
      if (q) { var faq = $('#faq-heading'); if (faq) faq.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
    }
    form.addEventListener('submit', function (e) { e.preventDefault(); filter(); });
    input.addEventListener('input', function () { if (!input.value) filter(); });
  }

  /* ------------------------------------------------------------------ *
   * Page: contact form
   * ------------------------------------------------------------------ */
  function pageContact() {
    var name = $('#contact-name'), email = $('#contact-email'), order = $('#contact-order'), topic = $('#contact-topic'), message = $('#contact-message');
    if (!name) return;
    var form = name.closest('form');
    form.setAttribute('novalidate', '');
    var wanted = param('topic');
    if (wanted && topic) {
      $$('option', topic).forEach(function (o) { if (norm(o.textContent).indexOf(wanted) > -1) o.selected = true; });
    }
    var rules = [
      [name, function (v) { return v ? '' : 'Enter your name'; }],
      [email, function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? '' : 'Enter an email address like name@example.no'; }],
      [order, function (v) { return !v || /^AG-\d{8}-\d{4}$/i.test(v) ? '' : 'Order numbers look like AG-20261204-0412 (or leave this empty)'; }],
      [message, function (v) { return v.length >= 10 ? '' : 'Tell us a little more (at least 10 characters)'; }]
    ];
    function check(el, rule) {
      var msg = rule(el.value.trim());
      var id = el.id + '-error';
      var box = document.getElementById(id);
      if (msg) {
        if (!box) { box = document.createElement('span'); box.id = id; box.className = 'font-label text-label-sm text-error'; el.after(box); }
        box.textContent = msg;
        el.setAttribute('aria-invalid', 'true');
        el.setAttribute('aria-describedby', id);
        el.classList.add('border-2', 'border-error');
      } else {
        if (box) box.remove();
        el.removeAttribute('aria-invalid');
        el.removeAttribute('aria-describedby');
        el.classList.remove('border-2', 'border-error');
      }
      return msg;
    }
    rules.forEach(function (r) {
      r[0].addEventListener('blur', function () { if (r[0].value.trim()) check(r[0], r[1]); });
      r[0].addEventListener('input', function () { if (r[0].getAttribute('aria-invalid')) check(r[0], r[1]); });
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var bad = rules.filter(function (r) { return check(r[0], r[1]); });
      if (bad.length) { bad[0][0].focus(); return; }
      var first = name.value.trim().split(' ')[0];
      // Reuse Stitch's success alert (hidden until now)
      var ok = $('[data-component-id="alert-success"]');
      var text = 'Thanks, ' + first + '! We’ve received your message and will reply to ' + email.value.trim() + ' within 1 working day. (Demo: nothing was sent.)';
      if (ok) {
        $('p', ok).textContent = text;
        ok.hidden = false;
        ok.focus();
      } else {
        toast(text, null);
      }
      form.reset();
    });
  }

  /* ------------------------------------------------------------------ *
   * Page: homepage
   * ------------------------------------------------------------------ */
  function pageHome() {
    wireStaticCards($('main'));
  }

  /* ------------------------------------------------------------------ *
   * Boot
   * ------------------------------------------------------------------ */
  initHeaderSearch();
  initCategoryNav();
  initFooter();
  updateCartBadge();
  // Placeholder links that only make sense in the mock-up
  $$('a[href^="#"]').forEach(function (a) {
    var h = a.getAttribute('href');
    if (h.length > 1 && !document.getElementById(h.slice(1)) && !a.hasAttribute('data-keep')) {
      a.addEventListener('click', function (e) { if (!a.hasAttribute('data-handled')) e.preventDefault(); });
    }
  });

  var pages = {
    home: pageHome, category: pageCategory, product: pageProduct, compare: pageCompare,
    search: pageSearch, 'search-empty': pageSearchEmpty, cart: pageCart, 'cart-empty': pageCartEmpty,
    checkout: pageCheckout, confirmation: pageConfirmation, help: pageHelp, contact: pageContact
  };
  if (pages[PAGE]) {
    try { pages[PAGE](); } catch (err) { console.error('[Arngren] page script failed:', err); }
  }
})();
