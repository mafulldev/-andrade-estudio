/* BIELA — acompanhamento do cliente (demonstração) */
(function () {
  'use strict';
  var B = window.Biela;
  var main = document.querySelector('[data-main]');
  var toastEl = document.querySelector('[data-toast]');
  var code = (new URLSearchParams(location.search).get('os') || '').toUpperCase();
  var lastStage = null, lastAnswered = null;

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function carName(o) { return (o.car.make && o.car.make !== 'Outra' ? o.car.make + ' ' : '') + (o.car.model || 'carro') + (o.car.year ? ' ' + o.car.year : ''); }
  function time(ts) { var d = new Date(ts); return (B.iso(d) === B.today() ? 'hoje' : d.getDate() + '/' + (d.getMonth() + 1)) + ', ' + B.pad(d.getHours()) + ':' + B.pad(d.getMinutes()); }
  var tt;
  function toast(msg) { toastEl.textContent = msg; toastEl.classList.add('is-on'); clearTimeout(tt); tt = setTimeout(function () { toastEl.classList.remove('is-on'); }, 4200); }

  /* ---------- busca ---------- */
  function renderLookup(err, vals) {
    vals = vals || {};
    var mine = B.mine();
    main.innerHTML = '<section class="look">' +
      '<p class="eyebrow">Acompanhar serviço</p><h1 class="look__title">Onde está <em>meu carro?</em></h1>' +
      '<p class="look__lead">Digite o código da ordem de serviço e os 4 últimos números do seu WhatsApp.</p>' +
      '<form class="look__form" data-look novalidate>' +
      '<label class="field"><span>Código</span><input class="input mono" name="code" placeholder="BI-0000" autocomplete="off" autocapitalize="characters" required value="' + esc(vals.code || '') + '"></label>' +
      '<label class="field"><span>Final do WhatsApp</span><input class="input mono" name="end" inputmode="numeric" maxlength="4" placeholder="0000" required value="' + esc(vals.end || '') + '"></label>' +
      '<button class="btn btn--signal" type="submit">Acompanhar <span class="arrow">→</span></button>' +
      (err ? '<p class="alert" role="alert">' + err + '</p>' : '') + '</form>' +
      '<div class="look__try"><p class="tr-label">Para testar</p><p>Código <button type="button" class="link mono" data-try="BI-9TRA">BI-9TRA</button>, final <b class="mono">7766</b>: um Hyundai Creta com orçamento esperando aprovação.</p></div>' +
      (mine.length ? '<div class="look__mine"><p class="tr-label">Agendados neste navegador</p><ul>' + mine.map(function (o) {
        return '<li><a href="?os=' + o.code + '"><span class="mono">' + o.code + '</span> ' + esc(carName(o)) + ' <span class="tag tag--signal">' + B.stage(o.stage).short + '</span></a></li>';
      }).join('') + '</ul></div>' : '') + '</section>';
  }

  /* ---------- pedido ---------- */
  function stepper(o) {
    var idx = B.stageIdx(o.stage);
    return '<ol class="stepper">' + B.STAGES.slice(0, 7).map(function (s, i) {
      return '<li class="' + (i < idx ? 'is-done' : i === idx ? 'is-now' : '') + '"><span class="stepper__dot">' + (i < idx ? '✓' : i + 1) + '</span><span class="stepper__t">' + s.short + '</span></li>';
    }).join('') + '</ol>';
  }
  function heroMsg(o) {
    var t = B.totals(o);
    switch (o.stage) {
      case 'agendado': return 'Esperamos seu carro ' + B.dayLabel(o.dropoff.date).toLowerCase() + ' às ' + o.dropoff.time + '.';
      case 'recebido': return 'Seu carro chegou e está no pátio. O diagnóstico começa em seguida.';
      case 'diagnostico': return 'O mecânico está avaliando. Você recebe o orçamento aqui, item por item.';
      case 'aprovacao': return o.answered ? 'Recebemos sua resposta. ' + (t.aprovado ? 'O serviço começa em instantes.' : 'Você recusou todos os itens: só o diagnóstico é cobrado.') : 'O orçamento está pronto. Aprove só o que quiser.';
      case 'servico': return 'Mãos na massa' + (o.eta ? '. Previsão de entrega: ' + (o.eta.date === B.today() ? 'hoje' : B.dayLabel(o.eta.date).toLowerCase()) + ', ' + o.eta.time + '.' : '.');
      case 'teste': return 'Serviço feito. Agora o teste de rodagem na rua, para confirmar.';
      case 'pronto': return 'Pode buscar até as 18h. Total: ' + B.money(t.toPay) + '.';
      case 'entregue': return 'Carro entregue. Obrigado pela confiança.';
    }
    return '';
  }
  function approvalHtml(o) {
    var t = B.totals(o), pend = o.stage === 'aprovacao' && !o.answered;
    var photos = (o.photos || []).map(function (p) { return '<img src="img/' + p + '-sm.webp" alt="Foto tirada pelo mecânico durante o diagnóstico">'; }).join('');
    var m = B.member(o.mech);
    return '<section class="ap" aria-labelledby="ap-title">' +
      '<div class="ap__head"><p class="tr-label">Orçamento</p><h2 id="ap-title" class="tr-h2">' + (pend ? 'Aprove item <em>por item.</em>' : 'O que foi <em>combinado.</em>') + '</h2></div>' +
      (o.mechNote || photos ? '<div class="ap__mech">' + (m ? '<img class="ap__face" src="img/' + m.img + '-sm.webp" alt="">' : '') + '<div><p class="ap__who">' + (m ? m.name + ' · ' + m.role.toLowerCase() : 'Mecânico') + '</p>' + (o.mechNote ? '<p class="ap__note">“' + esc(o.mechNote) + '”</p>' : '') + (photos ? '<div class="ap__photos">' + photos + '</div>' : '') + '</div></div>' : '') +
      '<ul class="ap__list">' + o.items.map(function (i) {
        var v = i.peca + i.mao;
        return '<li class="ap__item is-' + i.status + '"><div class="ap__info"><span class="tag ' + (i.urgency === 'agora' ? 'tag--bad' : 'tag--line') + '">' + (i.urgency === 'agora' ? 'urgente' : 'pode esperar') + '</span>' +
          '<b>' + esc(i.name) + '</b><small class="mono">peça ' + B.money(i.peca) + ' · mão de obra ' + B.money(i.mao) + '</small></div>' +
          '<span class="ap__price mono">' + B.money(v) + '</span>' +
          (pend || i.status === 'proposto' ? '<div class="ap__choice" role="group" aria-label="' + esc(i.name) + '"><button type="button" data-item="' + i.id + '" data-v="recusado" aria-pressed="' + (i.status === 'recusado') + '">Agora não</button><button type="button" data-item="' + i.id + '" data-v="aprovado" aria-pressed="' + (i.status === 'aprovado') + '">Aprovar</button></div>'
            : '<span class="tag ' + (i.status === 'aprovado' ? 'tag--ok' : 'tag--bad') + '">' + (i.status === 'aprovado' ? 'aprovado' : 'recusado') + '</span>') + '</li>';
      }).join('') + '</ul>' +
      '<div class="ap__sum"><div><span class="tr-label">Total aprovado</span><b class="mono" data-sum tabindex="-1">' + B.money(t.aprovado) + '</b><small>de ' + B.money(t.all) + ' proposto · diagnóstico de ' + B.money(B.DIAG) + ' abatido se aprovar algum item</small></div>' +
      (pend ? '<p class="ap__left">' + (t.pending ? 'Falta' + (t.pending > 1 ? 'm ' : ' ') + t.pending + ' ite' + (t.pending > 1 ? 'ns' : 'm') : 'Tudo respondido') + '</p>' : '<p class="ap__left ap__left--ok">Resposta enviada à oficina</p>') + '</div>' +
      '</section>';
  }
  function reportHtml(o) {
    return '<details class="rep"><summary>O que você relatou</summary><div class="rep__body">' +
      '<p><b>Sintomas:</b> ' + (o.symptoms.length ? o.symptoms.map(function (s) { return esc(B.symptom(s).name); }).join(', ') : 'avaliação geral') + '</p>' +
      (o.when && o.when.length ? '<p><b>Quando:</b> ' + esc(o.when.join(', ')) + '</p>' : '') +
      (o.lights && o.lights.length ? '<p><b>Luzes no painel:</b> ' + o.lights.map(function (l) { return B.light(l).name; }).join(', ') + '</p>' : '') +
      (o.note ? '<p><b>Observação:</b> “' + esc(o.note) + '”</p>' : '') +
      (o.photo ? '<img src="' + o.photo + '" alt="Sua foto">' : '') + '</div></details>';
  }
  function renderOrder(o) {
    var t = B.totals(o), m = B.member(o.mech), sg = B.stage(o.stage);
    var waiting = o.stage === 'aprovacao' && t.pending;
    var html = '<section class="hero-o">' +
      '<p class="hero-o__code mono">' + o.code + ' · ' + esc(o.car.plate || B.type(o.car.type).name) + '</p>' +
      '<h1 class="hero-o__title">Seu ' + esc(carName(o)) + '</h1>' +
      '<p class="hero-o__state"><span class="led' + (o.stage === 'aprovacao' && !o.answered ? ' led--signal' : o.stage === 'entregue' ? ' led--off' : '') + '"></span> ' + sg.client + '</p>' +
      '<p class="hero-o__msg">' + heroMsg(o) + '</p>' + stepper(o) +
      (m && B.stageIdx(o.stage) >= 2 ? '<p class="hero-o__mech"><img src="img/' + m.img + '-sm.webp" alt=""> Com ' + m.name + (o.bay ? ' · Box ' + o.bay : '') + '</p>' : '') + '</section>';
    if (o.stage === 'agendado') {
      html += '<section class="card-o"><p class="tr-label">Entrega do carro</p><p class="card-o__big">' + B.dayLabel(o.dropoff.date, true) + ', ' + o.dropoff.time + '</p>' +
        '<p>Rua dos Torneiros, 320 · Jardim Industrial, Sumaré (endereço fictício). Traga a chave reserva se tiver.</p>' +
        (o.estimate ? '<p class="card-o__est">Estimativa do site: <b class="mono">' + B.money(o.estimate.min) + ' a ' + B.money(o.estimate.max) + '</b>. O valor certo vem depois do diagnóstico, item por item.</p>' : '') + '</section>';
    }
    if (o.items.length && B.stageIdx(o.stage) >= B.stageIdx('aprovacao')) html += approvalHtml(o);
    if (o.stage === 'pronto') html += '<section class="card-o card-o--ok"><p class="tr-label">Retirada</p><p class="card-o__big mono">' + B.money(t.toPay) + '</p><p>Pagamento na retirada: Pix, débito ou crédito em até 3x. Garantia de 90 dias em peças e serviço.</p><p>Aberto hoje até as 18h · Rua dos Torneiros, 320 (fictício).</p></section>';
    if (o.stage === 'entregue') html += '<section class="card-o"><p class="tr-label">Como foi?</p><div class="stars" role="group" aria-label="Avaliação">' + [1, 2, 3, 4, 5].map(function (n) { return '<button type="button" data-rate="' + n + '" aria-pressed="' + (o.rating >= n) + '" aria-label="' + n + ' de 5">★</button>'; }).join('') + '</div>' + (o.rating ? '<p>Obrigado! Sua nota ajuda outros clientes a confiar na gente.</p>' : '') + '</section>';
    html += '<section class="log-o"><p class="tr-label">Linha do tempo</p><ol>' + o.log.slice().reverse().map(function (l) {
      return '<li><span class="mono">' + time(l.at) + '</span> ' + B.stage(l.stage).name + '</li>';
    }).join('') + (o.answeredAt ? '' : '') + '</ol></section>';
    html += reportHtml(o);
    html += '<section class="demo-ctl"><p class="tr-label">Controle da demonstração</p>' +
      (o.stage === 'entregue' ? '<p>Fim do fluxo. Use "Restaurar demonstração" no painel para recomeçar.</p>' :
        '<button type="button" class="tag-demo" data-sim' + (waiting ? ' disabled' : '') + '>Simular a oficina: próximo passo →</button><p>' + (waiting ? 'Responda os itens acima para a oficina seguir.' : 'Ou abra o <a href="painel.html?os=' + o.code + '" target="_blank" rel="noopener">painel da oficina</a> em outra aba e avance por lá: esta tela atualiza sozinha.') + '</p>') +
      '</section>';
    html += '<p class="tr-foot"><a href="acompanhar.html">Acompanhar outro carro</a> · <a href="https://wa.me/?text=' + encodeURIComponent('Oi! Dúvida sobre a ordem ' + o.code + '.') + '" target="_blank" rel="noopener">Falar no WhatsApp ↗</a></p>';
    main.innerHTML = html;
    document.title = o.code + ' · ' + sg.client + ' · BIELA (demonstração)';
  }

  function render() {
    if (!code) { renderLookup(); return; }
    var o = B.order(code);
    if (!o) { code = ''; renderLookup('Não achamos essa ordem. Confira o código.'); return; }
    if (lastStage && lastStage !== o.stage) toast('Atualização: ' + B.stage(o.stage).client + '.');
    lastStage = o.stage; lastAnswered = o.answered;
    renderOrder(o);
  }

  /* ---------- eventos ---------- */
  function focusBad() { var i = main.querySelector('[name="end"]'); if (i) { i.focus(); i.select(); } }
  main.addEventListener('submit', function (e) {
    var f = e.target.closest('[data-look]'); if (!f) return;
    e.preventDefault();
    var c = f.elements.code.value.toUpperCase().trim().replace(/^BI(?!-)/, 'BI-'), end = f.elements.end.value;
    if (!c || B.digits(end).length !== 4) { renderLookup('Digite o código e os 4 últimos números do WhatsApp.', { code: c, end: end }); focusBad(); return; }
    var o = B.find(c, end);
    if (!o) { renderLookup('Código e final do WhatsApp não batem. Confira e tente de novo.', { code: c, end: end }); focusBad(); return; }
    code = o.code; history.replaceState(null, '', '?os=' + code); render(); window.scrollTo(0, 0);
  });
  main.addEventListener('click', function (e) {
    var b;
    if ((b = e.target.closest('[data-try]'))) { var f = main.querySelector('[data-look]'); f.elements.code.value = b.getAttribute('data-try'); f.elements.end.value = '7766'; f.elements.end.focus(); return; }
    if ((b = e.target.closest('[data-item]'))) {
      var id = b.getAttribute('data-item'), v = b.getAttribute('data-v');
      var before = B.order(code).answered;
      B.setItem(code, id, v);
      var o = B.order(code);
      var y = window.scrollY; renderOrder(o); window.scrollTo(0, y);
      var again = main.querySelector('[data-item="' + id + '"][data-v="' + v + '"]'); if (again) again.focus(); else { var s = main.querySelector('[data-sum]'); if (s) s.focus(); }
      if (o.answered && !before) toast('Pronto! A oficina recebeu sua resposta: ' + B.money(B.totals(o).aprovado) + ' aprovado.');
      return;
    }
    if (e.target.closest('[data-sim]')) { B.simulate(code); render(); return; }
    if ((b = e.target.closest('[data-rate]'))) { B.rate(code, +b.getAttribute('data-rate')); render(); }
  });
  window.addEventListener('storage', function (e) { if (e.key === B.KEY || e.key === null) render(); });
  render();
})();
