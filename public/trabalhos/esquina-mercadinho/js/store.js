/* ESQUINA Mercadinho — vitrine: ofertas, catálogo, busca e sacola */
(function () {
  'use strict';
  var E = window.Esquina;
  var root = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var CART_KEY = 'esquina-mercadinho:sacola';

  /* ---------- sacola (persistida) ---------- */
  var cart = {};
  try { cart = JSON.parse(localStorage.getItem(CART_KEY) || '{}') || {}; } catch (e) { cart = {}; }
  Object.keys(cart).forEach(function (id) { if (!E.product(id) || !(cart[id] > 0)) delete cart[id]; });
  var listeners = [];

  function saveCart() {
    try { localStorage.setItem(CART_KEY, JSON.stringify(cart)); } catch (e) { }
    listeners.forEach(function (fn) { fn(cart); });
    document.dispatchEvent(new CustomEvent('esquina:cart'));
  }
  function setQty(id, q) {
    var p = E.product(id);
    q = Math.round(Math.max(0, q) * 10) / 10;
    if (q > 0 && p.unit !== 'kg') q = Math.min(q, 48);
    if (q > 0 && p.unit === 'kg') q = Math.min(q, 10);
    if (q <= 0) delete cart[id]; else cart[id] = q;
    saveCart();
  }
  window.EsquinaCart = {
    get: function () { return cart; },
    setQty: setQty,
    clear: function () { cart = {}; saveCart(); },
    remove: function (ids) { ids.forEach(function (id) { delete cart[id]; }); saveCart(); },
    onChange: function (fn) { listeners.push(fn); }
  };

  /* ---------- peças de interface ---------- */
  function tone(p) { return 'var(--tone-' + E.category(p.cat).tone + ')'; }
  function priceHtml(p) {
    return '<p class="price">' + (p.was ? '<s>' + E.money(p.was) + '</s>' : '') + '<b>' + E.money(p.price) + '</b><small>' + (p.unit === 'kg' || p.unit === 'un' ? 'por ' + p.unit : p.unit) + '</small></p>';
  }
  function ctrlHtml(p, st) {
    if (!E.inStock(st, p.id)) return '<button type="button" class="add" disabled>Esgotado</button>';
    var q = cart[p.id];
    if (!q) return '<button type="button" class="add" data-add="' + p.id + '" aria-label="Adicionar ' + p.name + '"><span aria-hidden="true">+</span> Adicionar</button>';
    return '<div class="qty" role="group" aria-label="Quantidade de ' + p.name + '">' +
      '<button type="button" data-dec="' + p.id + '" aria-label="Tirar ' + (p.unit === 'kg' ? p.step.toString().replace('.', ',') + ' kg' : 'um') + '">−</button>' +
      '<output aria-live="polite">' + E.qtyShort(p, q) + '</output>' +
      '<button type="button" data-inc="' + p.id + '" aria-label="Pôr mais ' + (p.unit === 'kg' ? p.step.toString().replace('.', ',') + ' kg' : 'um') + '">+</button></div>';
  }

  /* ---------- ofertas ---------- */
  var offersEl = document.querySelector('[data-offers]');
  var OFFER_TONES = ['var(--tone-banana)', 'var(--tone-pink)', 'var(--tone-sky)'];
  function renderOffers() {
    var st = E.load();
    offersEl.innerHTML = E.PRODUCTS.filter(function (p) { return p.was; }).map(function (p, i) {
      var off = Math.round((1 - p.price / p.was) * 100);
      return '<li class="offer" style="--tone:' + OFFER_TONES[i % 3] + '" data-tilt data-reveal>' +
        '<div class="offer__img"><img src="img/' + p.id + '.webp" alt="' + p.name + '" loading="lazy" data-fly-src></div>' +
        '<span class="offer__off" aria-hidden="true">−' + off + '%</span>' +
        '<div><h3>' + p.name + '</h3><p class="offer__unit">' + p.note + '</p></div>' +
        '<div class="offer__foot" data-pid="' + p.id + '">' + priceHtml(p) + '<div class="card__ctrl">' + ctrlHtml(p, st) + '</div></div></li>';
    }).join('');
  }

  /* contagem até domingo 13h (fim das ofertas) */
  var cdEl = document.querySelector('[data-countdown]');
  function countdown() {
    var now = new Date();
    var end = new Date(now);
    end.setDate(now.getDate() + ((7 - now.getDay()) % 7));
    end.setHours(13, 0, 0, 0);
    if (end <= now) end.setDate(end.getDate() + 7);
    var s = Math.floor((end - now) / 1000);
    var d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60), sec = s % 60;
    cdEl.textContent = (d ? d + 'd ' : '') + E.pad(h) + 'h ' + E.pad(m) + 'm ' + E.pad(sec) + 's';
  }
  countdown();
  setInterval(countdown, 1000);

  /* ---------- catálogo ---------- */
  var grid = document.querySelector('[data-grid]');
  var emptyEl = document.querySelector('[data-grid-empty]');
  var chipsEl = document.querySelector('[data-chips]');
  var searchEl = document.querySelector('[data-search]');
  var filter = 'all';
  chipsEl.innerHTML = [{ id: 'all', name: 'Tudo', tone: null }].concat(E.CATEGORIES).map(function (c) {
    return '<button type="button" class="chip" data-chip="' + c.id + '" aria-pressed="' + (c.id === 'all') + '"' + (c.tone ? ' style="--dot:var(--' + (c.tone === 'banana' ? 'banana' : c.tone === 'pink' ? 'pink' : c.tone === 'leaf' ? 'leaf-2' : 'sky') + ')"' : '') + '>' + (c.tone ? '<i aria-hidden="true"></i>' : '') + c.name + '</button>';
  }).join('');

  function norm(s) { return s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }
  function renderGrid(animate) {
    var st = E.load();
    var q = norm(searchEl.value.trim());
    var list = E.PRODUCTS.filter(function (p) {
      return (filter === 'all' || p.cat === filter) && (!q || norm(p.name + ' ' + E.category(p.cat).name).indexOf(q) > -1);
    });
    grid.innerHTML = list.map(function (p, i) {
      return '<li class="card' + (E.inStock(st, p.id) ? '' : ' is-out') + (animate ? ' is-enter' : '') + '" style="--tone:' + tone(p) + (animate ? ';animation-delay:' + Math.min(i, 10) * 40 + 'ms' : '') + '" data-pid="' + p.id + '">' +
        '<div class="card__img"><img src="img/' + p.id + '-sm.webp" srcset="img/' + p.id + '-sm.webp 360w, img/' + p.id + '.webp 720w" sizes="(max-width: 520px) 46vw, 260px" alt="' + p.name + '" loading="lazy" data-fly-src>' +
        (p.was ? '<span class="tag tag--tomato card__badge">Oferta</span>' : '') + '</div>' +
        '<div class="card__body"><h3>' + p.name + '</h3><p class="card__note">' + p.note + '</p>' + priceHtml(p) +
        '<div class="card__ctrl">' + ctrlHtml(p, st) + '</div></div></li>';
    }).join('');
    emptyEl.hidden = list.length > 0;
  }
  function refreshControls() {
    var st = E.load();
    document.querySelectorAll('[data-pid]').forEach(function (el) {
      var p = E.product(el.getAttribute('data-pid'));
      var c = el.querySelector('.card__ctrl');
      if (c) c.innerHTML = ctrlHtml(p, st);
      if (el.classList.contains('card')) el.classList.toggle('is-out', !E.inStock(st, p.id));
    });
  }

  chipsEl.addEventListener('click', function (e) {
    var b = e.target.closest('[data-chip]');
    if (!b) return;
    filter = b.getAttribute('data-chip');
    chipsEl.querySelectorAll('[data-chip]').forEach(function (c) { c.setAttribute('aria-pressed', String(c === b)); });
    renderGrid(true);
  });
  var t;
  searchEl.addEventListener('input', function () { clearTimeout(t); t = setTimeout(function () { renderGrid(true); }, 140); });

  /* ---------- adicionar / tirar ---------- */
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-add],[data-inc],[data-dec]');
    if (!b || b.closest('dialog')) return;
    var id = b.getAttribute('data-add') || b.getAttribute('data-inc') || b.getAttribute('data-dec');
    var p = E.product(id);
    var q = cart[id] || 0;
    if (b.hasAttribute('data-dec')) { setQty(id, q - p.step); return; }
    setQty(id, q + p.step);
    if (b.hasAttribute('data-add')) {
      fly(b.closest('[data-pid], .offer') && (b.closest('.card, .offer') || document).querySelector('[data-fly-src]'));
      toast(p.name + ' na sacola');
      var next = document.querySelector('[data-pid="' + id + '"] [data-inc]');
      if (next) next.focus();
    }
  });

  /* a foto do produto voa até a sacola */
  var pill = document.querySelector('.cart-pill');
  function fly(img) {
    var tb = document.querySelector('[data-topbar]'); if (tb) tb.classList.remove('is-hidden');
    var target = window.innerWidth <= 900 && !document.querySelector('[data-cart-bar]').hidden ? document.querySelector('[data-cart-bar]') : pill;
    if (!img || reduce || !img.animate) { bump(); return; }
    var a = img.getBoundingClientRect(), b = target.getBoundingClientRect();
    if (!a.width) { bump(); return; }
    var size = Math.min(a.width, 120);
    var el = document.createElement('div');
    el.className = 'fly';
    el.innerHTML = '<img src="' + img.currentSrc + '" alt="">';
    el.style.cssText = 'width:' + size + 'px;height:' + size + 'px;left:' + (a.left + a.width / 2 - size / 2) + 'px;top:' + (a.top + a.height / 2 - size / 2) + 'px';
    document.body.appendChild(el);
    var dx = b.left + b.width / 2 - (a.left + a.width / 2), dy = b.top + b.height / 2 - (a.top + a.height / 2);
    el.animate([
      { transform: 'translate(0,0) scale(1)', opacity: 1 },
      { transform: 'translate(' + dx * 0.55 + 'px,' + (dy * 0.55 - 120) + 'px) scale(.6)', opacity: 1, offset: .55 },
      { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(.15)', opacity: .4 }
    ], { duration: 750, easing: 'cubic-bezier(.5,0,.3,1)' }).onfinish = function () { el.remove(); bump(); };
  }
  function bump() {
    pill.classList.remove('is-bump'); void pill.offsetWidth; pill.classList.add('is-bump');
  }

  var toastEl = document.querySelector('[data-toast]'), toastT;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('is-on');
    clearTimeout(toastT);
    toastT = setTimeout(function () { toastEl.classList.remove('is-on'); }, 1800);
  }
  window.EsquinaToast = toast;

  /* ---------- contadores da sacola ---------- */
  function renderCounts() {
    var tt = E.totals(cart);
    var n = Object.keys(cart).length;
    document.querySelectorAll('[data-cart-count]').forEach(function (el) { el.textContent = n; });
    document.querySelectorAll('[data-cart-total]').forEach(function (el) { el.textContent = n ? E.money(tt.sub) : ''; });
    var bar = document.querySelector('[data-cart-bar]');
    bar.hidden = !n;
    document.querySelectorAll('[data-cart-word]').forEach(function (el) { el.textContent = n === 1 ? 'item' : 'itens'; });
    document.documentElement.classList.toggle('has-bar', !!n);
  }
  window.EsquinaCart.onChange(function () { renderCounts(); refreshControls(); });

  /* ---------- infos da loja ---------- */
  function renderStatus() {
    var open = E.isOpen();
    document.querySelectorAll('[data-open-status]').forEach(function (el) { el.textContent = E.openLabel(); el.classList.toggle('is-closed', !open); });
    var w = E.windows();
    document.querySelector('[data-eta]').textContent = open && w.length && w[0].day === 'Hoje' ? 'Pedindo agora, chega em cerca de 45 min no seu bairro.' : 'Agende a entrega: próxima janela ' + (w[0] ? w[0].day.toLowerCase() + ', ' + w[0].label : 'amanhã') + '.';
  }
  document.querySelector('[data-fees] tbody').innerHTML = E.AREAS.map(function (a) { return '<tr><td>' + a.name + '</td><td><b>' + E.money(a.fee) + '</b></td></tr>'; }).join('') +
    '<tr><td>Retirada na loja</td><td><b>Grátis</b></td></tr>';

  /* sincroniza com o painel (outra aba) */
  window.addEventListener('storage', function (e) {
    if (e.key === E.STORAGE_KEY) refreshControls();
    if (e.key === CART_KEY) { try { cart = JSON.parse(e.newValue || '{}') || {}; } catch (x) { cart = {}; } renderCounts(); refreshControls(); }
  });

  renderOffers();
  renderGrid(false);
  renderCounts();
  renderStatus();
  setInterval(renderStatus, 60000);

  /* ---------- títulos divididos em linhas ---------- */
  document.querySelectorAll('[data-split]').forEach(function (el) {
    el.innerHTML = el.innerHTML.split(/<br\s*\/?>/i).map(function (p) { return '<span class="line"><span class="line__in">' + p.trim() + '</span></span>'; }).join('');
  });

  /* ---------- entrada ---------- */
  var hasIntro = root.classList.contains('has-intro');
  if (hasIntro) { try { sessionStorage.setItem('esquina:intro', '1'); } catch (e) { } }
  var done = false;
  function ready() { if (done) return; done = true; setTimeout(function () { root.classList.add('is-ready'); }, hasIntro ? 1500 : 0); }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(ready);
  setTimeout(ready, 1200);

  /* revelação simples (sem depender de biblioteca) */
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    document.querySelectorAll('[data-reveal]').forEach(function (el, i) { el.style.transitionDelay = (i % 3) * 90 + 'ms'; io.observe(el); });
  } else {
    document.querySelectorAll('[data-reveal]').forEach(function (el) { el.classList.add('is-in'); });
  }
})();
