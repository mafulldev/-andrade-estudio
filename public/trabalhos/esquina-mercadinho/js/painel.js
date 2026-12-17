/* ESQUINA Mercadinho — painel de pedidos da loja */
(function () {
  'use strict';
  var E = window.Esquina;
  var board = document.querySelector('[data-board]');
  var statsEl = document.querySelector('[data-stats]');
  var detail = document.getElementById('detalhe');
  var detailEl = detail.querySelector('[data-detail]');
  var stock = document.getElementById('estoque');
  var stockEl = stock.querySelector('[data-stock]');
  var params = new URLSearchParams(location.search);
  var focusId = params.get('id');
  var openId = null;
  var known = {};

  var COLS = [
    { id: 'novo', name: 'Novos', dot: 'var(--tomato)' },
    { id: 'separando', name: 'Separando', dot: 'var(--banana)' },
    { id: 'saiu', name: 'A caminho ou pronto', dot: 'var(--sky)' },
    { id: 'entregue', name: 'Concluídos', dot: 'var(--leaf-2)' }
  ];
  var NEXT = {
    novo: { to: 'separando', label: 'Começar a separar' },
    separando: { to: 'saiu', label: 'Saiu para entrega', pickup: 'Avisar que está pronto' },
    saiu: { to: 'entregue', label: 'Marcar como entregue', pickup: 'Marcar como retirado' }
  };

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function ago(ts) {
    var m = Math.max(0, Math.round((Date.now() - ts) / 60000));
    if (m < 1) return 'agora';
    if (m < 60) return 'há ' + m + ' min';
    return 'há ' + Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + m % 60 : '');
  }
  function hhmm(ts) { var d = new Date(ts); return E.pad(d.getHours()) + ':' + E.pad(d.getMinutes()); }
  function pickedCount(o) { return Object.keys(o.items).filter(function (k) { return o.picked && o.picked[k]; }).length; }

  /* ---------- quadro ---------- */
  function render() {
    var st = E.load();
    var today = st.orders.filter(function (o) { return o.status !== 'cancelado'; });
    var revenue = today.reduce(function (s, o) { return s + E.orderTotals(o).total; }, 0);
    var site = st.orders.filter(function (o) { return o.source === 'site'; }).length;
    var open = st.orders.filter(function (o) { return o.status === 'novo' || o.status === 'separando'; }).length;
    statsEl.innerHTML =
      '<div class="stat"><span>Pedidos hoje</span><b>' + today.length + '</b><small>' + open + ' para separar</small></div>' +
      '<div class="stat"><span>Faturamento</span><b>' + E.money(revenue) + '</b><small>com entregas</small></div>' +
      '<div class="stat"><span>Ticket médio</span><b>' + E.money(today.length ? revenue / today.length : 0) + '</b><small>por pedido</small></div>' +
      '<div class="stat' + (site ? ' stat--hot' : '') + '"><span>Vindos do site</span><b>' + site + '</b><small>' + (site ? 'feitos por visitantes' : 'faça um pedido na loja') + '</small></div>';

    board.innerHTML = COLS.map(function (c) {
      var list = st.orders.filter(function (o) { return o.status === c.id; }).sort(function (a, b) { return c.id === 'entregue' ? b.createdAt - a.createdAt : a.createdAt - b.createdAt; });
      return '<section class="col" aria-labelledby="col-' + c.id + '" style="--dot:' + c.dot + '"><h2 class="col__head" id="col-' + c.id + '"><i aria-hidden="true"></i>' + c.name + '<b>' + list.length + '</b></h2>' +
        (list.length ? list.map(ticket).join('') : '<p class="col__empty">Nada aqui.</p>') + '</section>';
    }).join('');
    st.orders.forEach(function (o) { known[o.id] = o.status; });
    if (openId && detail.open) renderDetail(openId);
  }
  function ticket(o) {
    var t = E.orderTotals(o);
    var n = Object.keys(o.items).length;
    var p = pickedCount(o);
    var where = o.mode === 'entrega' ? E.area(o.area).name : 'Retirada';
    return '<button type="button" class="ticket' + (o.source === 'site' ? ' is-site' : '') + (o.id === focusId ? ' is-focus' : '') + (known[o.id] === undefined && Object.keys(known).length ? ' is-new' : '') + '" data-open="' + o.id + '">' +
      '<span class="ticket__top"><span class="ticket__code">' + o.code + '</span><span class="ticket__ago">' + ago(o.createdAt) + '</span></span>' +
      '<span class="ticket__name">' + esc(o.name) + '</span>' +
      '<span class="ticket__meta"><span class="tag tag--soft">' + where + '</span><span class="tag tag--soft">' + E.payment(o.payment).name.replace(' na entrega', '') + '</span><span class="tag tag--soft">' + E.slotLabel(o.slot) + '</span></span>' +
      (o.status === 'separando' ? '<span class="ticket__bar" aria-label="' + p + ' de ' + n + ' itens separados"><span style="width:' + (p / n * 100) + '%"></span></span>' : '') +
      '<span class="ticket__bottom"><span>' + n + (n > 1 ? ' itens' : ' item') + '</span><span class="ticket__total">' + E.money(t.total) + '</span></span></button>';
  }

  /* ---------- detalhe ---------- */
  function renderDetail(id) {
    var o = E.find(id);
    if (!o) return;
    var t = E.orderTotals(o);
    var ids = Object.keys(o.items);
    var allPicked = pickedCount(o) === ids.length;
    var next = NEXT[o.status];
    var nextLabel = next ? (o.mode === 'retirada' && next.pickup ? next.pickup : next.label) : '';
    var blocked = o.status === 'separando' && !allPicked;
    var phone = E.digits(o.phone);
    var wa = phone.length >= 10 ? 'https://wa.me/?text=' + encodeURIComponent('Oi, ' + o.name.split(' ')[0] + '! Seu pedido ' + o.code + ' da ESQUINA ' + (o.mode === 'entrega' ? 'saiu para entrega.' : 'está pronto para retirar.')) : '';
    detailEl.innerHTML =
      '<header class="sheet__head"><h2 id="d-title">' + o.code + '</h2><button type="button" class="icon-btn" data-close aria-label="Fechar">✕</button></header>' +
      '<p class="sheet__sub">' + esc(o.name) + ' · feito às ' + hhmm(o.createdAt) + (o.source === 'site' ? ' · <b style="color:var(--tomato)">veio do site</b>' : '') + '</p>' +
      '<div class="info"><b>' + (o.mode === 'entrega' ? 'Entregar em' : 'Retirada na loja') + '</b>' + (o.mode === 'entrega' ? esc(o.address) + ' · ' + E.area(o.area).name : 'Cliente vem buscar') + '<span>' + E.slotLabel(o.slot) + '</span></div>' +
      '<div class="info"><b>Pagamento</b>' + E.payLabel(o) + (o.change ? ' · troco para ' + esc(o.change) : '') + (o.note ? '<span>Obs.: ' + esc(o.note) + '</span>' : '') + '</div>' +
      '<div><p class="group-label" style="font-size:12px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--muted);margin-bottom:8px">Separação · ' + pickedCount(o) + ' de ' + ids.length + '</p><ul class="picklist">' + ids.map(function (k) {
        var p = E.product(k);
        return '<li><label class="pick"><input type="checkbox" data-pick="' + k + '"' + (o.picked && o.picked[k] ? ' checked' : '') + (o.status === 'novo' || o.status === 'separando' ? '' : ' disabled') + '><img src="img/' + k + '-sm.webp" alt=""><span>' + p.name + '<small>' + E.qtyLabel(p, o.items[k]) + '</small></span><em>' + E.money(p.price * o.items[k]) + '</em></label></li>';
      }).join('') + '</ul></div>' +
      '<div class="totals"><div><span>Subtotal</span><span>' + E.money(t.sub) + '</span></div>' + (o.mode === 'entrega' ? '<div><span>Entrega</span><span>' + (t.fee ? E.money(t.fee) : 'Grátis') + '</span></div>' : '') + '<div class="grand"><span>Total</span><span>' + E.money(t.total) + '</span></div></div>' +
      '<div class="d-actions">' +
      (next ? '<button type="button" class="btn btn--tomato btn--lg btn--block" data-advance="' + next.to + '"' + (blocked ? ' disabled' : '') + '>' + nextLabel + '</button>' : '<p class="d-hint">Pedido concluído.</p>') +
      (blocked ? '<p class="d-hint">Marque todos os itens como separados para liberar.</p>' : '') +
      (wa && o.status === 'saiu' ? '<a class="btn btn--leaf btn--block" href="' + wa + '" target="_blank" rel="noopener">Avisar cliente no WhatsApp ↗</a>' : '') +
      (o.status !== 'entregue' ? '<button type="button" class="danger" data-cancel>Cancelar pedido</button>' : '') + '</div>' +
      '<ul class="hist" aria-label="Histórico">' + o.history.map(function (h) {
        var s = E.STATUS.filter(function (x) { return x.id === h.status; })[0];
        return '<li>' + hhmm(h.at) + ' · ' + (s ? s.short : 'Cancelado') + '</li>';
      }).join('') + '</ul>';
  }
  function openDetail(id) {
    openId = id;
    renderDetail(id);
    if (!detail.open) detail.showModal();
  }

  board.addEventListener('click', function (e) {
    var t = e.target.closest('[data-open]');
    if (t) openDetail(t.getAttribute('data-open'));
  });
  detail.addEventListener('click', function (e) {
    if (e.target === detail || e.target.closest('[data-close]')) { detail.close(); return; }
    var t;
    if ((t = e.target.closest('[data-advance]'))) {
      var o = E.find(openId);
      var patch = { status: t.getAttribute('data-advance') };
      if (o.status === 'novo') patch.picked = o.picked || {};
      E.update(openId, patch);
      render();
      if (patch.status === 'entregue') setTimeout(function () { detail.close(); }, 600);
    } else if (e.target.closest('[data-cancel]')) {
      if (!window.confirm('Cancelar este pedido? O cliente vê o cancelamento no acompanhamento.')) return;
      E.update(openId, { status: 'cancelado' });
      detail.close();
      render();
    }
  });
  detail.addEventListener('change', function (e) {
    var cb = e.target.closest('[data-pick]');
    if (!cb) return;
    var o = E.find(openId);
    var picked = o.picked || {};
    picked[cb.getAttribute('data-pick')] = cb.checked;
    var patch = { picked: picked };
    if (o.status === 'novo') patch.status = 'separando';
    E.update(openId, patch);
    render();
    var again = detailEl.querySelector('[data-pick="' + cb.getAttribute('data-pick') + '"]');
    if (again) again.focus();
  });
  detail.addEventListener('close', function () { openId = null; });

  /* ---------- estoque ---------- */
  function renderStock() {
    var st = E.load();
    stockEl.innerHTML = E.PRODUCTS.map(function (p) {
      var on = E.inStock(st, p.id);
      return '<li class="' + (on ? '' : 'is-out') + '"><img src="img/' + p.id + '-sm.webp" alt=""><span><b>' + p.name + '</b><br><small style="color:var(--muted)">' + (on ? 'Disponível' : 'Esgotado') + '</small></span>' +
        '<button type="button" class="switch" role="switch" aria-checked="' + on + '" aria-label="' + p.name + ' disponível" data-stock-id="' + p.id + '"></button></li>';
    }).join('');
  }
  document.querySelector('[data-open-stock]').addEventListener('click', function () { renderStock(); stock.showModal(); });
  stock.addEventListener('click', function (e) {
    if (e.target === stock || e.target.closest('[data-close]')) { stock.close(); return; }
    var s = e.target.closest('[data-stock-id]');
    if (!s) return;
    var id = s.getAttribute('data-stock-id');
    E.setStock(id, s.getAttribute('aria-checked') !== 'true');
    renderStock();
    var again = stockEl.querySelector('[data-stock-id="' + id + '"]'); if (again) again.focus();
  });

  document.querySelector('[data-reset]').addEventListener('click', function () {
    if (!window.confirm('Restaurar os pedidos de demonstração? Pedidos feitos no site serão apagados deste navegador.')) return;
    E.reset();
    known = {};
    render();
  });

  /* ---------- tempo real ---------- */
  var toastEl = document.querySelector('[data-ptoast]'), tt;
  function toast(msg) { toastEl.textContent = msg; toastEl.classList.add('is-on'); clearTimeout(tt); tt = setTimeout(function () { toastEl.classList.remove('is-on'); }, 3500); }
  window.addEventListener('storage', function (e) {
    if (e.key !== E.STORAGE_KEY) return;
    var st = E.load();
    var fresh = st.orders.filter(function (o) { return known[o.id] === undefined; });
    if (fresh.length) toast('Novo pedido ' + fresh[fresh.length - 1].code + ' de ' + fresh[fresh.length - 1].name);
    render();
  });
  function clock() {
    var d = new Date();
    document.querySelector('[data-today]').textContent = d.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }) + ' · ' + E.openLabel(d);
  }
  clock();
  setInterval(function () { clock(); render(); }, 60000);

  render();
  if (focusId && E.find(focusId)) {
    var el = board.querySelector('[data-open="' + focusId + '"]');
    if (el) el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    openDetail(focusId);
  }
})();
