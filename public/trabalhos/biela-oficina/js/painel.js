/* BIELA — painel da oficina (demonstração) */
(function () {
  'use strict';
  var B = window.Biela;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s) { return document.querySelector(s); };
  var el = { stats: $('[data-stats]'), bays: $('[data-bays]'), board: $('[data-board]'), search: $('[data-search]'), clock: $('[data-clock]'), date: $('[data-date]'), led: $('[data-open-led]'),
    toast: $('[data-toast]'), dlg: document.getElementById('os'), head: $('[data-os-head]'), body: $('[data-os-body]'), foot: $('[data-os-foot]') };
  var COLS = ['agendado', 'recebido', 'diagnostico', 'aprovacao', 'servico', 'teste', 'pronto'];
  var openCode = null, query = '', snap = {}, draftNote = {};

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function phoneFmt(d) { d = B.digits(d); return d.length === 11 ? '(' + d.slice(0, 2) + ') ' + d.slice(2, 7) + '-' + d.slice(7) : d; }
  function lastAt(o) { return o.log.length ? o.log[o.log.length - 1].at : o.createdAt; }
  function carName(o) { return (o.car.make && o.car.make !== 'Outra' ? o.car.make + ' ' : '') + (o.car.model || 'Carro') + (o.car.year ? ' ' + o.car.year : ''); }
  function active(st) { return st.orders.filter(function (o) { return o.stage !== 'entregue'; }); }
  function matches(o) {
    if (!query) return true;
    var q = query.toLowerCase().replace(/[·\s-]/g, '');
    return [o.code, o.car.plate, o.customer.name, o.car.model].join(' ').toLowerCase().replace(/[·\s-]/g, '').indexOf(q) >= 0;
  }

  /* ---------- relógio e números ---------- */
  function renderClock() {
    var d = new Date();
    el.clock.textContent = B.pad(d.getHours()) + ':' + B.pad(d.getMinutes());
    el.date.textContent = B.WDS[d.getDay()] + ' ' + d.getDate() + ' ' + B.MON[d.getMonth()] + (B.openNow() ? ' · aberta' : ' · fechada');
    el.led.className = 'led' + (B.openNow() ? '' : ' led--off');
  }
  function renderStats(st) {
    var act = active(st);
    var yard = act.filter(function (o) { return ['recebido', 'diagnostico', 'servico', 'teste'].indexOf(o.stage) >= 0; }).length;
    var waiting = act.filter(function (o) { return o.stage === 'aprovacao' && !o.answered; }).length;
    var answered = act.filter(function (o) { return o.stage === 'aprovacao' && o.answered; }).length;
    var ready = act.filter(function (o) { return o.stage === 'pronto'; }).length;
    var sched = act.filter(function (o) { return o.stage === 'agendado'; }).length;
    var approved = act.reduce(function (s, o) { return s + B.totals(o).aprovado; }, 0);
    var withVal = act.filter(function (o) { return B.totals(o).aprovado > 0; });
    var cards = [
      ['No pátio', yard, 'carros em atendimento'],
      ['Esperando cliente', waiting, answered ? answered + ' já respondeu' : 'orçamentos enviados', waiting ? 'warn' : ''],
      ['Prontos', ready, 'para retirar hoje', ready ? 'ok' : ''],
      ['Agendados', sched, 'vindos do site e do balcão'],
      ['Aprovado em aberto', B.money(approved), 'a receber na retirada'],
      ['Ticket médio', withVal.length ? B.money(approved / withVal.length) : '—', 'por carro aprovado']
    ];
    el.stats.innerHTML = cards.map(function (c) {
      return '<div class="stat' + (c[3] ? ' stat--' + c[3] : '') + '"><span class="stat__k">' + c[0] + '</span><b class="stat__v">' + c[1] + '</b><small>' + c[2] + '</small></div>';
    }).join('');
  }
  function renderBays(st) {
    el.bays.innerHTML = B.BAYS.map(function (b) {
      var o = st.orders.filter(function (x) { return x.bay === b.id && x.stage !== 'entregue' && x.stage !== 'pronto'; })[0];
      if (!o) return '<div class="bay bay--free"><span class="bay__n mono">' + b.name + '</span><small>' + b.kind + '</small><p class="bay__empty"><span class="led led--off"></span> Livre</p></div>';
      var m = B.member(o.mech);
      return '<button type="button" class="bay" data-open="' + o.code + '"><span class="bay__n mono">' + b.name + '</span><small>' + b.kind + '</small>' +
        '<p class="bay__car">' + esc(carName(o)) + '</p><p class="bay__meta mono">' + esc(o.car.plate || o.code) + ' · ' + B.stage(o.stage).short + '</p>' +
        (m ? '<p class="bay__mech"><img src="img/' + m.img + '-sm.webp" alt=""> ' + m.first + '</p>' : '') +
        '<span class="bay__bar"><i style="--p:' + Math.round((B.stageIdx(o.stage) - 1) / 5 * 100) + '%"></i></span></button>';
    }).join('');
  }
  function cardHtml(o) {
    var sym = B.symptom(o.symptoms[0]), t = B.totals(o), hrs = (Date.now() - lastAt(o)) / 3600000;
    var tags = [];
    if (o.source === 'site') tags.push('<span class="tag tag--signal">site</span>');
    if (o.photo) tags.push('<span class="tag">foto</span>');
    if (o.stage === 'aprovacao') tags.push(o.answered ? '<span class="tag tag--ok">respondeu</span>' : '<span class="tag tag--warn">esperando</span>');
    if (o.stage === 'agendado' && o.dropoff) tags.push('<span class="tag tag--line">' + B.dayLabel(o.dropoff.date).toLowerCase() + ' ' + o.dropoff.time + '</span>');
    if (hrs > 4 && ['diagnostico', 'aprovacao'].indexOf(o.stage) >= 0) tags.push('<span class="tag tag--bad">parado ' + Math.floor(hrs) + 'h</span>');
    return '<li><button type="button" class="card' + (snap[o.code] && snap[o.code].fresh ? ' is-new' : '') + (o.stage === 'aprovacao' && o.answered ? ' is-hot' : '') + '" data-open="' + o.code + '">' +
      '<span class="card__top"><span class="mono">' + o.code + '</span><span class="card__ago">' + (o.stage === 'agendado' ? B.ago(o.createdAt) : B.ago(lastAt(o))) + '</span></span>' +
      '<b class="card__car">' + esc(carName(o)) + '</b>' +
      '<span class="card__plate mono">' + esc(o.car.plate || 'sem placa') + '</span>' +
      '<span class="card__sym">' + esc(sym ? sym.name : 'Avaliação geral') + (o.symptoms.length > 1 ? ' +' + (o.symptoms.length - 1) : '') + '</span>' +
      '<span class="card__foot"><span>' + esc(o.customer.name.split(' ')[0]) + '</span>' + (t.all ? '<span class="mono">' + B.money(t.aprovado || t.all) + '</span>' : '') + '</span>' +
      (tags.length ? '<span class="card__tags">' + tags.join('') + '</span>' : '') + '</button></li>';
  }
  function renderBoard(st) {
    var act = active(st).filter(matches);
    el.board.innerHTML = COLS.map(function (id) {
      var list = act.filter(function (o) { return o.stage === id; }).sort(function (a, b) { return lastAt(a) - lastAt(b); });
      return '<section class="col col--' + id + '" aria-label="' + B.stage(id).name + '"><h3 class="col__h"><span>' + B.stage(id).short + '</span><span class="col__n mono">' + list.length + '</span></h3>' +
        '<ol class="col__list">' + (list.length ? list.map(cardHtml).join('') : '<li class="col__empty">—</li>') + '</ol></section>';
    }).join('');
  }
  function renderAll() { var st = B.load(); renderStats(st); renderBays(st); renderBoard(st); if (openCode && el.dlg.open) renderOs(); }

  /* ---------- ordem de serviço ---------- */
  function itemsTable(o, editable) {
    if (!o.items.length) return '<p class="os__empty">Nenhum item ainda. Adicione abaixo o que o diagnóstico encontrou.</p>';
    var t = B.totals(o);
    return '<table class="items"><thead><tr><th>Item</th><th>Peça</th><th>Mão de obra</th><th>Situação</th>' + (editable ? '<th><span class="sr-only">Remover</span></th>' : '') + '</tr></thead><tbody>' +
      o.items.map(function (i) {
        var st = { proposto: '<span class="tag tag--warn">proposto</span>', aprovado: '<span class="tag tag--ok">aprovado</span>', recusado: '<span class="tag tag--bad">recusado</span>' }[i.status];
        return '<tr class="is-' + i.status + '"><td><b>' + esc(i.name) + '</b><small>' + (i.urgency === 'agora' ? 'Urgente' : 'Pode esperar') + (i.note ? ' · ' + esc(i.note) : '') + '</small></td>' +
          '<td class="mono">' + B.money(i.peca) + '</td><td class="mono">' + B.money(i.mao) + '</td><td>' + st + '</td>' +
          (editable ? '<td><button type="button" class="x-btn" data-rm="' + i.id + '" aria-label="Remover ' + esc(i.name) + '">×</button></td>' : '') + '</tr>';
      }).join('') + '</tbody><tfoot><tr><td>Total proposto</td><td colspan="2" class="mono">' + B.money(t.all) + '</td><td colspan="' + (editable ? 2 : 1) + '" class="mono">' + (t.aprovado ? 'aprovado ' + B.money(t.aprovado) : '') + '</td></tr></tfoot></table>';
  }
  function renderOs() {
    var o = B.order(openCode); if (!o) { closeOs(); return; }
    var sg = B.stage(o.stage), m = B.member(o.mech);
    el.head.innerHTML = '<p class="os__code mono">' + o.code + ' <span class="tag ' + (o.stage === 'aprovacao' ? (o.answered ? 'tag--ok' : 'tag--warn') : o.stage === 'pronto' ? 'tag--ok' : 'tag--signal') + '">' + sg.name + '</span></p>' +
      '<h2 class="os__title" id="os-title">' + esc(carName(o)) + '</h2>' +
      '<p class="os__sub mono">' + esc(o.car.plate || 'sem placa') + ' · ' + B.type(o.car.type).name + (o.car.km ? ' · ' + Number(o.car.km).toLocaleString('pt-BR') + ' km' : '') + (o.bay ? ' · Box ' + o.bay : '') + '</p>';

    var steps = B.STAGES.slice(0, 7).map(function (s, i) {
      var idx = B.stageIdx(o.stage), cls = i < idx ? 'is-done' : i === idx ? 'is-now' : '';
      return '<li class="' + cls + '"><span></span>' + s.short + '</li>';
    }).join('');

    var report = '<section class="os__sec"><h3 class="pn-label">Relato do cliente</h3><div class="report">' +
      '<div><p class="report__k">Cliente</p><p>' + esc(o.customer.name) + '<br><span class="mono">' + phoneFmt(o.customer.phone) + '</span></p>' +
      '<a class="btn btn--line btn--sm" href="https://wa.me/?text=' + encodeURIComponent(B.waText(o)) + '" target="_blank" rel="noopener">Mensagem no WhatsApp ↗</a></div>' +
      '<div><p class="report__k">Sintomas</p><ul class="report__list">' + o.symptoms.map(function (s) { return '<li>' + esc(B.symptom(s).name) + '</li>'; }).join('') + (o.symptoms.length ? '' : '<li>Avaliação geral</li>') + '</ul>' +
      (o.when && o.when.length ? '<p class="report__k">Quando</p><p>' + esc(o.when.join(', ')) + '</p>' : '') +
      (o.lights && o.lights.length ? '<p class="report__k">Luzes no painel</p><p>' + o.lights.map(function (l) { var x = B.light(l); return '<span class="tag ' + (x.sev === 'stop' ? 'tag--bad' : 'tag--warn') + '">' + x.name + '</span>'; }).join(' ') + '</p>' : '') +
      (o.note ? '<p class="report__k">Observação</p><p>“' + esc(o.note) + '”</p>' : '') + '</div>' +
      (o.photo ? '<figure class="report__photo"><img src="' + o.photo + '" alt="Foto enviada pelo cliente"><figcaption>Foto enviada pelo cliente</figcaption></figure>' : '') +
      '</div></section>';

    var editable = o.stage === 'diagnostico';
    var budget = '';
    if (B.stageIdx(o.stage) >= B.stageIdx('diagnostico')) {
      budget = '<section class="os__sec"><h3 class="pn-label">Orçamento' + (m ? ' · ' + m.name : '') + '</h3>' + itemsTable(o, editable) +
        (editable ? '<div class="add"><label class="field"><span>Adicionar item</span><select class="input" data-add-key>' +
          Object.keys(B.CAT).map(function (k) { var p = B.itemPrice(k, o.car.type); return '<option value="' + k + '">' + B.CAT[k].name + ' · ' + B.money(p.peca + p.mao) + '</option>'; }).join('') + '</select></label>' +
          '<label class="field"><span>Urgência</span><select class="input" data-add-urg><option value="agora">Urgente</option><option value="pode esperar">Pode esperar</option></select></label>' +
          '<button type="button" class="btn btn--line btn--sm" data-add>Adicionar</button></div>' +
          '<label class="field"><span>Recado do mecânico para o cliente</span><textarea class="input" data-note maxlength="280" placeholder="O que encontrou, em palavras simples">' + esc(draftNote[o.code] != null ? draftNote[o.code] : (o.mechNote || '')) + '</textarea></label>'
          : (o.mechNote ? '<blockquote class="mech-note">“' + esc(o.mechNote) + '”</blockquote>' : '')) +
        (o.stage === 'aprovacao' ? '<p class="os__wait">' + (o.answered ? '<span class="led"></span> Cliente respondeu ' + B.ago(o.answeredAt) + '.' : '<span class="led led--signal"></span> Orçamento enviado ' + B.ago(o.budgetAt || lastAt(o)) + '. Esperando o cliente aprovar item por item.') + '</p>' : '') +
        '</section>';
    }
    var log = '<section class="os__sec"><h3 class="pn-label">Histórico</h3><ol class="log">' +
      (o.stage === 'agendado' || o.log[0].stage === 'agendado' ? '' : '<li><span class="mono">' + time(o.createdAt) + '</span> Ordem aberta no ' + (o.source === 'site' ? 'site' : 'balcão') + '</li>') +
      o.log.map(function (l) { return '<li><span class="mono">' + time(l.at) + '</span> ' + B.stage(l.stage).name + '</li>'; }).join('') +
      (o.answeredAt ? '<li><span class="mono">' + time(o.answeredAt) + '</span> Cliente respondeu o orçamento</li>' : '') + '</ol></section>';

    el.body.innerHTML = '<ol class="steps">' + steps + '</ol>' + (o.stage === 'agendado' && o.dropoff ? '<p class="note">Entrega combinada: ' + B.dayLabel(o.dropoff.date, true) + ', às ' + o.dropoff.time + '. Estimativa mostrada no site: ' + (o.estimate ? B.money(o.estimate.min) + ' a ' + B.money(o.estimate.max) : '—') + '.</p>' : '') + report + budget + log;
    el.foot.innerHTML = footHtml(o);
  }
  function time(ts) { var d = new Date(ts); return (B.iso(d) === B.today() ? '' : d.getDate() + '/' + (d.getMonth() + 1) + ' ') + B.pad(d.getHours()) + ':' + B.pad(d.getMinutes()); }
  function footHtml(o) {
    var t = B.totals(o), main = '', alt = '';
    switch (o.stage) {
      case 'agendado': main = '<button type="button" class="btn btn--signal" data-go="recebido">Carro chegou <span class="arrow">→</span></button>'; break;
      case 'recebido': main = '<button type="button" class="btn btn--signal" data-go="diagnostico">' + (B.freeBay() ? 'Iniciar diagnóstico no Box ' + B.freeBay() : 'Iniciar diagnóstico (sem box livre)') + ' <span class="arrow">→</span></button>'; break;
      case 'diagnostico': main = '<button type="button" class="btn btn--signal" data-send' + (o.items.length ? '' : ' disabled') + '>Enviar orçamento ao cliente <span class="arrow">→</span></button>'; break;
      case 'aprovacao':
        main = o.answered ? '<button type="button" class="btn btn--signal" data-go="servico"' + (t.aprovado ? '' : ' disabled') + '>' + (t.aprovado ? 'Iniciar serviço · ' + B.money(t.aprovado) : 'Cliente recusou tudo') + ' <span class="arrow">→</span></button>'
          : '<button type="button" class="btn btn--signal" disabled>Esperando o cliente</button>';
        alt = o.answered && !t.aprovado ? '<button type="button" class="btn btn--line" data-go="pronto">Liberar o carro (cobrar diagnóstico)</button>' : !o.answered ? '<button type="button" class="btn btn--line" data-phone-ok>Cliente aprovou por telefone</button>' : '';
        break;
      case 'servico': main = '<button type="button" class="btn btn--signal" data-go="teste">Ir para teste de rodagem <span class="arrow">→</span></button>'; break;
      case 'teste': main = '<button type="button" class="btn btn--signal" data-go="pronto">Pronto: avisar o cliente <span class="arrow">→</span></button>'; break;
      case 'pronto': main = '<button type="button" class="btn btn--signal" data-go="entregue">Entregue e pago · ' + B.money(t.toPay) + ' <span class="arrow">→</span></button>'; break;
    }
    return main + alt + '<a class="btn btn--line" href="acompanhar.html?os=' + o.code + '" target="_blank" rel="noopener">Ver como o cliente ↗</a>';
  }
  function openOs(code) {
    openCode = code;
    if (snap[code]) snap[code].fresh = false;
    renderOs();
    el.dlg.classList.remove('is-closing');
    if (!el.dlg.open) el.dlg.showModal();
    var t = el.dlg.querySelector('#os-title'); if (t) { t.setAttribute('tabindex', '-1'); t.focus({ preventScroll: true }); }
  }
  function closeOs() {
    if (!el.dlg.open) return;
    if (reduce) { el.dlg.close(); openCode = null; return; }
    el.dlg.classList.add('is-closing');
    setTimeout(function () { el.dlg.classList.remove('is-closing'); el.dlg.close(); openCode = null; renderAll(); }, 380);
  }

  /* ---------- avisos entre abas ---------- */
  var tt;
  function toast(msg) { el.toast.textContent = msg; el.toast.classList.add('is-on'); clearTimeout(tt); tt = setTimeout(function () { el.toast.classList.remove('is-on'); }, 4200); }
  function takeSnap(notify) {
    var st = B.load(), seen = {};
    st.orders.forEach(function (o) {
      seen[o.code] = true;
      var prev = snap[o.code];
      if (notify) {
        if (!prev) toast('Novo agendamento pelo site: ' + carName(o) + ' (' + o.code + ').');
        else if (o.answered && !prev.answered) { var t = B.totals(o); toast(o.customer.name.split(' ')[0] + ' respondeu o orçamento: ' + B.money(t.aprovado) + ' aprovado.'); }
      }
      snap[o.code] = { stage: o.stage, answered: !!o.answered, fresh: notify && !prev ? true : prev ? prev.fresh : false };
    });
    Object.keys(snap).forEach(function (k) { if (!seen[k]) delete snap[k]; });
  }

  /* ---------- eventos ---------- */
  document.addEventListener('click', function (e) {
    var b;
    if ((b = e.target.closest('[data-open]')) && !b.closest('dialog')) { openOs(b.getAttribute('data-open')); return; }
    if (e.target === el.dlg || e.target.closest('[data-os-close]')) { closeOs(); return; }
    if ((b = e.target.closest('[data-go]'))) {
      var to = b.getAttribute('data-go'), o = B.order(openCode);
      B.setStage(openCode, to);
      takeSnap(false); renderAll();
      var msgs = { recebido: 'Carro no pátio.', diagnostico: 'Diagnóstico iniciado' + (B.order(openCode).bay ? ' no Box ' + B.order(openCode).bay : '') + '.', servico: 'Serviço iniciado.', teste: 'Saiu para o teste de rodagem.', pronto: 'Pronto. Use o WhatsApp para avisar ' + o.customer.name.split(' ')[0] + '.', entregue: 'Entregue. Ordem encerrada.' };
      toast(msgs[to] || 'Atualizado.');
      if (to === 'entregue') closeOs();
      return;
    }
    if (e.target.closest('[data-add]')) {
      var k = el.body.querySelector('[data-add-key]').value, u = el.body.querySelector('[data-add-urg]').value;
      B.addItem(openCode, k, u); renderOs();
      var sel = el.body.querySelector('[data-add-key]'); if (sel) { sel.value = k; sel.focus(); }
      return;
    }
    if ((b = e.target.closest('[data-rm]'))) { B.removeItem(openCode, b.getAttribute('data-rm')); renderOs(); return; }
    if (e.target.closest('[data-send]')) {
      var note = el.body.querySelector('[data-note]');
      B.sendBudget(openCode, note ? note.value.trim() : '');
      delete draftNote[openCode];
      takeSnap(false); renderAll();
      toast('Orçamento enviado. O cliente aprova item por item no celular.');
      return;
    }
    if (e.target.closest('[data-phone-ok]')) {
      B.order(openCode).items.forEach(function (i) { if (i.status === 'proposto') B.setItem(openCode, i.id, 'aprovado'); });
      takeSnap(false); renderAll(); toast('Itens marcados como aprovados por telefone.');
      return;
    }
    if (e.target.closest('[data-reset]')) {
      if (window.confirm('Restaurar a demonstração? Apaga as ordens criadas neste navegador.')) { B.reset(); snap = {}; takeSnap(false); closeOs(); renderAll(); toast('Demonstração restaurada.'); }
    }
  });
  el.body.addEventListener('input', function (e) { if (e.target.matches('[data-note]')) draftNote[openCode] = e.target.value; });
  el.dlg.addEventListener('cancel', function (e) { e.preventDefault(); closeOs(); });
  el.search.addEventListener('input', function () { query = el.search.value.trim(); renderBoard(B.load()); });
  window.addEventListener('storage', function (e) { if (e.key === B.KEY || e.key === null) { takeSnap(true); renderAll(); } });
  setInterval(function () { renderClock(); renderBoard(B.load()); }, 30000);

  takeSnap(false);
  renderClock();
  renderAll();
  var q = new URLSearchParams(location.search).get('os');
  if (q && B.order(q)) openOs(q.toUpperCase());
})();
