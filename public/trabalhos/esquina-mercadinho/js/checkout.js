/* ESQUINA Mercadinho — sacola, finalização (entrega, pagamento, revisão), WhatsApp e acompanhamento */
(function () {
  'use strict';
  var E = window.Esquina;
  var C = window.EsquinaCart;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var LAST_KEY = 'esquina-mercadinho:ultimo';

  var dialog = document.getElementById('sacola');
  var body = dialog.querySelector('[data-ck-body]');
  var foot = dialog.querySelector('[data-ck-foot]');
  var stepsEl = dialog.querySelector('[data-ck-steps]');
  var backBtn = dialog.querySelector('[data-ck-back]');
  var track = document.getElementById('acompanhar');
  var trackBody = track.querySelector('[data-tr-body]');

  var st = { step: 1 };
  var lastStep = 0;
  var lastTrigger = null;

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function maskPhone(v) {
    var d = E.digits(v).slice(0, 11);
    if (d.length <= 2) return d.length ? '(' + d : '';
    if (d.length <= 6) return '(' + d.slice(0, 2) + ') ' + d.slice(2);
    if (d.length <= 10) return '(' + d.slice(0, 2) + ') ' + d.slice(2, 6) + '-' + d.slice(6);
    return '(' + d.slice(0, 2) + ') ' + d.slice(2, 7) + '-' + d.slice(7);
  }
  function tone(p) { return 'var(--tone-' + E.category(p.cat).tone + ')'; }

  /* ---------- abrir / fechar ---------- */
  function animatedClose(d) {
    if (!d.open || d.classList.contains('is-closing')) return;
    if (reduce) { d.close(); return; }
    d.classList.add('is-closing');
    setTimeout(function () { d.classList.remove('is-closing'); d.close(); }, 380);
  }
  function openCart() {
    var saved = {};
    try { saved = JSON.parse(localStorage.getItem(E.CLIENT_KEY) || '{}') || {}; } catch (e) { }
    st = { step: 1, mode: saved.mode || 'entrega', area: saved.area || '', address: saved.address || '', slot: 'asap', payment: saved.payment || 'pix', change: '', name: saved.name || '', phone: saved.phone || '', note: '', error: '' };
    lastStep = 0;
    render();
    dialog.showModal();
  }
  [dialog, track].forEach(function (d) {
    d.addEventListener('click', function (e) { if (e.target === d) animatedClose(d); });
    d.addEventListener('cancel', function (e) { e.preventDefault(); animatedClose(d); });
    d.addEventListener('close', function () { if (lastTrigger && document.contains(lastTrigger)) lastTrigger.focus(); });
  });
  dialog.querySelector('[data-ck-close]').addEventListener('click', function () { animatedClose(dialog); });
  track.querySelector('[data-tr-close]').addEventListener('click', function () { animatedClose(track); });
  backBtn.addEventListener('click', function () { if (st.step > 1 && st.step < 5) { st.step--; st.error = ''; render(); } });
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-open-cart]');
    if (t) { lastTrigger = t; openCart(); return; }
    t = e.target.closest('[data-open-track]');
    if (t) { lastTrigger = t; openTrack(); }
  });

  /* ---------- render ---------- */
  function render() {
    var step = st.step;
    stepsEl.querySelectorAll('li').forEach(function (li, i) {
      li.className = i + 1 < step || step === 5 ? 'is-done' : (i + 1 === step ? 'is-now' : '');
      if (i + 1 === step) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
    });
    backBtn.style.visibility = step === 1 || step === 5 ? 'hidden' : '';
    body.innerHTML = [null, viewCart, viewDelivery, viewPay, viewReview, viewDone][step]();
    foot.innerHTML = footer();
    if (step !== lastStep && lastStep) {
      body.classList.remove('step-fwd', 'step-back'); void body.offsetWidth;
      body.classList.add(step > lastStep ? 'step-fwd' : 'step-back');
    }
    lastStep = step;
    body.scrollTop = 0;
    var h = body.querySelector('.drawer__title');
    if (h) h.focus({ preventScroll: true });
    bind();
  }
  function title(t, sub) { return '<h2 class="drawer__title" id="ck-title" tabindex="-1">' + t + '</h2>' + (sub ? '<p class="drawer__sub">' + sub + '</p>' : ''); }
  function tot() { return E.totals(C.get(), st.mode, st.area); }

  function footer() {
    if (st.step === 5) return '';
    var cart = C.get();
    if (!Object.keys(cart).length) return '';
    var t = tot();
    var rows = '<div class="foot-row"><span>Subtotal</span><b>' + E.money(t.sub) + '</b></div>';
    if (t.saved) rows += '<div class="foot-row foot-row--save"><span>Você economiza</span><b>' + E.money(t.saved) + '</b></div>';
    if (st.step > 1 && st.mode === 'entrega' && st.area) rows += '<div class="foot-row"><span>Entrega</span><b>' + (t.fee ? E.money(t.fee) : 'Grátis') + '</b></div>';
    if (st.step > 1) rows += '<div class="foot-row foot-row--total"><span>Total</span><b>' + E.money(t.total) + '</b></div>';
    var label = ['', 'Escolher entrega', 'Ir para pagamento', 'Revisar pedido', ''][st.step];
    if (st.step === 4) return '<div class="foot-row foot-row--total"><span>Total' + (t.fee ? ' (com entrega)' : '') + '</span><b>' + E.money(t.total) + '</b></div><button type="button" class="btn btn--leaf btn--lg btn--block" data-send="wa">Enviar pedido pelo WhatsApp</button><button type="button" class="btn btn--ghost btn--block" data-send="local">Confirmar sem abrir o WhatsApp</button>';
    return rows + '<button type="button" class="btn btn--tomato btn--lg btn--block" data-next>' + label + ' →</button>';
  }

  /* 1. sacola */
  function viewCart() {
    var cart = C.get();
    var ids = Object.keys(cart);
    if (!ids.length) return title('Sua sacola', 'Ainda vazia.') + '<div class="empty"><strong>Nada por aqui ainda.</strong>Que tal começar pelo pão quentinho?</div><p style="margin-top:16px"><button type="button" class="btn btn--tomato btn--block" data-go-products>Ver produtos</button></p>';
    var t = tot();
    var pct = Math.min(100, t.sub / E.RULES.freeShippingFrom * 100);
    return title('Sua sacola', ids.length + (ids.length > 1 ? ' produtos' : ' produto') + '. Ajuste as quantidades aqui.') +
      '<div class="free' + (t.missingFree ? '' : ' is-done') + '"><span>' + (t.missingFree ? 'Faltam <b>' + E.money(t.missingFree) + '</b> para o frete grátis' : 'Frete grátis garantido!') + '</span><div class="free__bar"><span style="width:' + pct + '%"></span></div></div>' +
      (outIds().length ? '<p class="alert" role="alert">Acabou na loja: ' + outIds().map(function (k) { return E.product(k).name; }).join(', ') + '. Tire da sacola para continuar.</p>' : '') +
      '<ul class="line-items">' + ids.map(function (id) {
        var p = E.product(id), q = cart[id], out = !E.inStock(E.load(), id);
        return '<li class="li' + (out ? ' is-out' : '') + '" data-line="' + id + '">' +
          '<div class="li__img" style="--tone:' + tone(p) + '"><img src="img/' + id + '-sm.webp" alt=""></div>' +
          '<div><p class="li__name">' + p.name + '</p><p class="li__meta">' + E.money(p.price) + (p.unit === 'kg' || p.unit === 'un' ? ' / ' + p.unit : ' · ' + p.unit) + '</p></div>' +
          '<p class="li__price">' + (out ? 'Esgotado' : E.money(p.price * q)) + '</p>' +
          (out ? '<button type="button" class="btn btn--ghost btn--sm li__remove" data-line-remove="' + id + '">Tirar</button>' : '<div class="qty" role="group" aria-label="Quantidade de ' + p.name + '"><button type="button" data-line-dec="' + id + '" aria-label="Tirar">−</button><output>' + E.qtyShort(p, q) + '</output><button type="button" data-line-inc="' + id + '" aria-label="Pôr mais">+</button></div>') +
          '</li>';
      }).join('') + '</ul>';
  }

  /* 2. entrega */
  function viewDelivery() {
    var t = tot();
    var ws = E.windows();
    var open = E.isOpen() && ws.length && ws[0].day === 'Hoje';
    if (st.slot === 'asap' && !open) st.slot = ws[0] ? ws[0].id : 'asap';
    var html = title('Como você quer receber?') +
      (st.error ? '<p class="alert" role="alert">' + esc(st.error) + '</p>' : '') +
      '<div class="seg" role="group" aria-label="Entrega ou retirada"><button type="button" data-mode="entrega" aria-pressed="' + (st.mode === 'entrega') + '">Entrega</button><button type="button" data-mode="retirada" aria-pressed="' + (st.mode === 'retirada') + '">Retirar na loja</button></div>';
    if (st.mode === 'entrega') {
      html += (t.missingMin ? '<p class="alert" role="alert">Pedido mínimo para entrega é ' + E.money(E.RULES.minDelivery) + '. Faltam ' + E.money(t.missingMin) + ', ou escolha retirar na loja.</p>' : '') +
        '<p class="group-label" id="bairro-l">Bairro</p><div class="choice-list" role="group" aria-labelledby="bairro-l">' + E.AREAS.map(function (a) {
          return '<button type="button" class="choice" data-area="' + a.id + '" aria-pressed="' + (st.area === a.id) + '"><b>' + a.name + '</b><small>Chega em cerca de 45 min</small><span class="choice__side">' + (t.sub >= E.RULES.freeShippingFrom ? 'Grátis' : E.money(a.fee)) + '</span></button>';
        }).join('') + '</div>' +
        '<form class="form" data-addr novalidate style="margin-top:18px"><label class="field"><span>Endereço (rua, número e complemento)</span><input name="address" autocomplete="street-address" placeholder="Ex.: Rua das Acácias, 45, casa 2" value="' + esc(st.address) + '"><small class="field__error" data-err="address"></small></label></form>';
    } else {
      html += '<div class="track__card"><b>Retire na ESQUINA</b><span>Rua das Mangueiras, 88 · Jardim Primavera · Sumaré (endereço fictício)</span><small style="color:var(--muted)">A gente avisa quando estiver pronto.</small></div>';
    }
    html += '<p class="group-label">Quando</p><div class="slot-list" role="group" aria-label="Horário">' +
      (open ? '<button type="button" class="slot" data-slot="asap" aria-pressed="' + (st.slot === 'asap') + '">O quanto antes (~45 min)</button>' : '') +
      ws.slice(0, 10).map(function (w) { return '<button type="button" class="slot" data-slot="' + w.id + '" aria-pressed="' + (st.slot === w.id) + '">' + w.day + ' ' + w.label + '</button>'; }).join('') + '</div>';
    return html;
  }

  /* 3. pagamento e dados */
  function viewPay() {
    return title('Pagamento e contato', 'Você paga só quando receber.') +
      (st.error ? '<p class="alert" role="alert">' + esc(st.error) + '</p>' : '') +
      '<div class="choice-list" role="group" aria-label="Forma de pagamento">' + E.PAYMENTS.map(function (p) {
        return '<button type="button" class="choice" data-pay="' + p.id + '" aria-pressed="' + (st.payment === p.id) + '"><b>' + E.payLabel({ payment: p.id, mode: st.mode }) + '</b><small>' + (st.mode === 'retirada' ? p.hint.replace('O entregador mostra', 'Mostramos no caixa') : p.hint) + '</small></button>';
      }).join('') + '</div>' +
      '<form class="form" data-who novalidate style="margin-top:20px">' +
      (st.payment === 'dinheiro' ? '<label class="field"><span>Troco para quanto? <em style="font-style:normal;font-weight:400">(opcional)</em></span><input name="change" inputmode="decimal" placeholder="Ex.: R$ 100" value="' + esc(st.change) + '"></label>' : '') +
      '<div class="row-2"><label class="field"><span>Seu nome</span><input name="name" autocomplete="name" value="' + esc(st.name) + '"><small class="field__error" data-err="name"></small></label>' +
      '<label class="field"><span>WhatsApp</span><input name="phone" type="tel" inputmode="tel" autocomplete="tel" placeholder="(19) 98765-4321" value="' + esc(maskPhone(st.phone)) + '"><small class="field__error" data-err="phone"></small></label></div>' +
      '<label class="field"><span>Observação <em style="font-style:normal;font-weight:400">(opcional)</em></span><textarea name="note" rows="2" maxlength="200" placeholder="Ex.: banana mais verde, tocar o interfone 12">' + esc(st.note) + '</textarea></label>' +
      '<p class="privacy">Demonstração: seus dados ficam só neste navegador. Nada é enviado sem você tocar em enviar.</p></form>';
  }

  /* 4. revisão + prévia do WhatsApp */
  function draftOrder() {
    return { code: 'E-····', items: C.get(), mode: st.mode, area: st.area, address: st.address, slot: st.slot, payment: st.payment, change: st.change, note: st.note, name: st.name };
  }
  function viewReview() {
    var now = new Date();
    return title('Confere aí', 'É exatamente esta mensagem que chega para a loja.') +
      (st.error ? '<p class="alert" role="alert">' + esc(st.error) + '</p>' : '') +
      '<div class="wa"><div class="wa__head"><svg viewBox="0 0 32 32" aria-hidden="true"><use href="#mark"/></svg>ESQUINA Mercadinho · WhatsApp</div>' +
      '<div class="wa__bubble">' + esc(E.whatsappText(draftOrder())).replace(/\*(.+?)\*/g, '<b>$1</b>') + '<time>' + E.pad(now.getHours()) + ':' + E.pad(now.getMinutes()) + '</time></div></div>' +
      '<p class="tip" style="margin-top:16px">Num site de verdade, o botão abre a conversa direto com o mercado. Nesta demonstração, o WhatsApp pede para você escolher um contato, e nada é enviado sem a sua confirmação.</p>';
  }

  /* 5. feito */
  function viewDone() {
    var o = st.order;
    return '<div class="track"><svg class="done-mark" viewBox="0 0 72 72" aria-hidden="true"><circle cx="36" cy="36" r="36"/><path d="M22 37l9 9 19-20"/></svg>' +
      title('Pedido feito!', 'A loja já recebeu. Guarde o código.') + trackHtml(o, true) + '</div>';
  }

  function trackHtml(o, withActions) {
    var t = E.orderTotals(o);
    var idx = ['novo', 'separando', 'saiu', 'entregue'].indexOf(o.status);
    var times = {};
    (o.history || []).forEach(function (h) { times[h.status] = h.at; });
    var steps = E.STATUS.map(function (s, i) {
      var name = o.mode === 'retirada' && s.pickup ? s.pickup : s.name;
      var cls = o.status === 'cancelado' ? '' : (i < idx || (i === idx && i === 3) ? 'is-done' : (i === idx ? 'is-now' : ''));
      var when = times[s.id] ? new Date(times[s.id]) : null;
      return '<li class="' + cls + '"><span><b>' + name + '</b><small>' + (when ? E.pad(when.getHours()) + ':' + E.pad(when.getMinutes()) : 'aguardando') + '</small></span></li>';
    }).join('');
    return '<p class="track__code">' + o.code + '</p>' +
      (o.status === 'cancelado' ? '<p class="alert">Este pedido foi cancelado pela loja.</p>' : '<ol class="timeline" aria-label="Andamento do pedido">' + steps + '</ol>') +
      '<div class="track__card"><b>' + Object.keys(o.items).length + ' produtos · ' + E.money(t.total) + '</b><span>' + (o.mode === 'entrega' ? esc(o.address) + ' · ' + E.area(o.area).name : 'Retirada na loja') + '</span><span>' + E.slotLabel(o.slot) + ' · ' + E.payLabel(o) + '</span></div>' +
      (withActions ? '<p class="tip"><b>Teste ao vivo:</b> abra o <a href="pedidos.html?id=' + o.id + '" target="_blank" rel="noopener">painel da loja</a> em outra aba e avance este pedido. O andamento aqui muda sozinho.</p>' : '') +
      '<div class="pitch"><strong>Isso foi uma demonstração.</strong><span>O pedido já está no painel da loja. Seu mercado, padaria ou hortifrúti pode vender assim, com a sua marca.</span><a href="/" target="_blank" rel="noopener">Falar com ANDRADE, Estúdio digital ↗</a></div>';
  }

  /* ---------- interações ---------- */
  function bind() {
    var addr = body.querySelector('[data-addr]');
    if (addr) addr.elements.address.addEventListener('input', function (e) { st.address = e.target.value; clearErr(addr, 'address'); });
    var who = body.querySelector('[data-who]');
    if (who) {
      who.elements.phone.addEventListener('input', function (e) { e.target.value = maskPhone(e.target.value); });
      who.addEventListener('input', function (e) {
        if (e.target.name) st[e.target.name] = e.target.value;
        clearErr(who, e.target.name);
      });
    }
  }
  function setErr(form, name, msg) {
    var el = form.querySelector('[data-err="' + name + '"]');
    if (!el) return;
    el.textContent = msg;
    var f = el.closest('.field');
    if (msg) { f.setAttribute('data-invalid', ''); f.querySelector('input').setAttribute('aria-invalid', 'true'); }
    else { f.removeAttribute('data-invalid'); f.querySelector('input').removeAttribute('aria-invalid'); }
  }
  function clearErr(form, name) { var el = form.querySelector('[data-err="' + name + '"]'); if (el && el.textContent) setErr(form, name, ''); }

  function outIds() { var s = E.load(); return Object.keys(C.get()).filter(function (k) { return !E.inStock(s, k); }); }
  function validate() {
    st.error = '';
    if (st.step === 1 && outIds().length) { render(); return false; }
    if (st.step === 2) {
      var t = tot();
      if (st.mode === 'entrega') {
        if (t.missingMin) { st.error = 'Para entrega, o pedido mínimo é ' + E.money(E.RULES.minDelivery) + '.'; render(); return false; }
        if (!st.area) { st.error = 'Escolha o seu bairro.'; render(); return false; }
        var form = body.querySelector('[data-addr]');
        if (st.address.trim().length < 6) { setErr(form, 'address', 'Digite rua e número.'); form.elements.address.focus(); return false; }
      }
    }
    if (st.step === 3) {
      var who = body.querySelector('[data-who]');
      var ok = true;
      if (st.name.trim().length < 2) { setErr(who, 'name', 'Digite seu nome.'); ok = false; }
      var pd = E.digits(st.phone);
      if (pd.length < 10 || pd.length > 11) { setErr(who, 'phone', 'WhatsApp com DDD, ex.: (19) 98765-4321.'); ok = false; }
      if (!ok) { var bad = who.querySelector('[data-invalid] input'); if (bad) bad.focus(); return false; }
    }
    return true;
  }

  dialog.addEventListener('click', function (e) {
    var t;
    if ((t = e.target.closest('[data-line-inc],[data-line-dec]'))) {
      var id = t.getAttribute('data-line-inc') || t.getAttribute('data-line-dec');
      var p = E.product(id), q = C.get()[id] || 0;
      var nq = t.hasAttribute('data-line-inc') ? q + p.step : q - p.step;
      var row = t.closest('.li');
      if (nq <= 0 && row && !reduce) { row.classList.add('is-leaving'); setTimeout(function () { C.setQty(id, 0); render(); }, 320); return; }
      C.setQty(id, nq); render();
      var again = body.querySelector('[' + (t.hasAttribute('data-line-inc') ? 'data-line-inc' : 'data-line-dec') + '="' + id + '"]');
      if (again) again.focus();
    } else if ((t = e.target.closest('[data-line-remove]'))) {
      C.setQty(t.getAttribute('data-line-remove'), 0); render();
    } else if (e.target.closest('[data-go-products]')) {
      animatedClose(dialog);
      setTimeout(function () { var g = document.getElementById('produtos'); if (window.EsquinaLenis) window.EsquinaLenis.scrollTo(g); else g.scrollIntoView(); }, 420);
    } else if ((t = e.target.closest('[data-mode]'))) {
      st.mode = t.getAttribute('data-mode'); st.error = ''; render();
    } else if ((t = e.target.closest('[data-area]'))) {
      st.area = t.getAttribute('data-area'); st.error = ''; render();
      var input = body.querySelector('[name="address"]'); if (input && !st.address) input.focus();
    } else if ((t = e.target.closest('[data-slot]'))) {
      st.slot = t.getAttribute('data-slot');
      body.querySelectorAll('[data-slot]').forEach(function (b) { b.setAttribute('aria-pressed', String(b === t)); });
    } else if ((t = e.target.closest('[data-pay]'))) {
      st.payment = t.getAttribute('data-pay'); render();
    } else if (e.target.closest('[data-next]')) {
      if (validate()) { st.step++; render(); }
    } else if ((t = e.target.closest('[data-send]'))) {
      send(t.getAttribute('data-send') === 'wa');
    }
  });

  function send(openWa) {
    var w;
    if (openWa) w = window.open('', '_blank');
    try {
      var o = E.createOrder({ items: JSON.parse(JSON.stringify(C.get())), mode: st.mode, area: st.area, address: st.address, slot: st.slot, payment: st.payment, change: st.change, note: st.note, name: st.name, phone: st.phone });
      try { localStorage.setItem(E.CLIENT_KEY, JSON.stringify({ name: st.name.trim(), phone: E.digits(st.phone), mode: st.mode, area: st.area, address: st.address.trim(), payment: st.payment })); } catch (e) { }
      try { localStorage.setItem(LAST_KEY, o.id); } catch (e) { }
      if (w) { w.opener = null; w.location.href = 'https://wa.me/?text=' + encodeURIComponent(E.whatsappText(o)); }
      C.clear();
      st.order = o; st.step = 5; st.error = '';
      document.dispatchEvent(new CustomEvent('esquina:order'));
      render();
      updateTrackBtn();
    } catch (err) {
      if (w) w.close();
      if (err.missing) C.remove(err.missing);
      st.error = err.message; st.step = Object.keys(C.get()).length ? 4 : 1; render();
    }
  }

  /* ---------- acompanhar ---------- */
  function lastOrder() {
    var id = null;
    try { id = localStorage.getItem(LAST_KEY); } catch (e) { }
    return id ? E.find(id) : null;
  }
  function openTrack() {
    var o = lastOrder();
    trackBody.innerHTML = o ? '<div class="track"><h2 class="drawer__title" id="tr-title" tabindex="-1">Seu pedido</h2>' + trackHtml(o, true) + '</div>' : '<h2 class="drawer__title" id="tr-title">Nenhum pedido ainda</h2>';
    track.showModal();
  }
  function updateTrackBtn() {
    var o = lastOrder();
    var btn = document.querySelector('[data-open-track]');
    if (btn) btn.hidden = !o;
    if (o && typeof knownStatus !== 'undefined') knownStatus = o.status;
  }
  /* quando o painel (outra aba) muda o status, atualiza aqui */
  var knownStatus = (lastOrder() || {}).status || null;
  window.addEventListener('storage', function (e) {
    if (e.key !== E.STORAGE_KEY) return;
    if (dialog.open && st.step === 1) render();
    if (dialog.open && st.step === 5 && st.order) {
      var o = E.find(st.order.id);
      if (o && o.status !== st.order.status) { st.order = o; if (body.querySelector('.track')) body.innerHTML = viewDone(); }
    }
    var cur = lastOrder();
    if (cur && knownStatus && cur.status !== knownStatus && window.EsquinaToast) window.EsquinaToast('Pedido ' + cur.code + ': ' + statusName(cur));
    knownStatus = cur ? cur.status : null;
    if (track.open) {
      var lo = lastOrder();
      if (lo) trackBody.innerHTML = '<div class="track"><h2 class="drawer__title" id="tr-title" tabindex="-1">Seu pedido</h2>' + trackHtml(lo, true) + '</div>';
    }
  });
  function statusName(o) {
    var s = E.STATUS.filter(function (x) { return x.id === o.status; })[0];
    if (!s) return 'cancelado';
    return (o.mode === 'retirada' && s.pickup ? s.pickup : s.name).toLowerCase();
  }
  updateTrackBtn();
})();
