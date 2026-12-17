/* BOLHA: painel da equipe (rota do dia, vagas liberadas, lista de espera) */
(function () {
  'use strict';
  var B = window.BOLHA;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function hora(ts) { var d = new Date(ts); return ('0' + d.getDate()).slice(-2) + '/' + ('0' + (d.getMonth() + 1)).slice(-2) + ' ' + ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); }

  var dias = B.diasDeRota(6);
  var dia = dias.indexOf(location.hash.slice(1)) >= 0 ? location.hash.slice(1) : dias[0];
  var aberto = null;
  var dlg = $('#ficha');

  function ativas(d) { return d.reservas.filter(function (r) { return r.status !== 'cancelada'; }); }

  function numeros(d) {
    var semana = d.reservas.filter(function (r) { return dias.indexOf(r.dia) >= 0; });
    var at = semana.filter(function (r) { return r.status !== 'cancelada'; });
    var cap = dias.reduce(function (s, x) { return s + B.horasDo(x).length; }, 0);
    var receita = at.reduce(function (s, r) { return s + r.preco; }, 0);
    var salvas = semana.filter(function (r) { return r.origem === 'espera' && r.status !== 'cancelada'; }).length;
    var sinal = at.filter(function (r) { return r.status === 'sinal'; }).length;
    $('[data-numeros]').innerHTML = [
      ['Ocupação da semana', Math.round(at.length / cap * 100) + '%', at.length + ' de ' + cap + ' horários'],
      ['Faturamento previsto', B.brl(receita), 'ticket médio ' + B.brl(at.length ? receita / at.length : 0)],
      ['Vagas salvas pela fila', String(salvas), 'cancelamentos que viraram banho'],
      ['Sinal pendente', String(sinal), sinal ? 'horário seguro só após o Pix' : 'todos os sinais pagos']
    ].map(function (n) { return '<div class="numero"><p>' + n[0] + '</p><b>' + n[1] + '</b><small>' + n[2] + '</small></div>'; }).join('');
  }

  function abas(d) {
    $('[data-dias]').innerHTML = dias.map(function (x) {
      var n = ativas(d).filter(function (r) { return r.dia === x; }).length;
      return '<button type="button" data-dia="' + x + '" aria-pressed="' + (x === dia) + '">' + B.rotuloDia(x) + '<span>' + n + '/' + B.horasDo(x).length + '</span></button>';
    }).join('');
  }

  function rota(d) {
    var wd = B.deIso(dia).getDay(), r = B.ROTA[wd];
    var doDia = d.reservas.filter(function (x) { return x.dia === dia; });
    var hs = B.horasDo(dia);
    $('[data-rota-tit]').textContent = 'Rota de ' + B.rotuloDia(dia, true).toLowerCase();
    $('[data-rota-sub]').textContent = r.cidade + ' · ' + r.bairros.join(', ');
    /* paradas na ordem dos horários */
    $('[data-paradas]').innerHTML = hs.map(function (h) {
      var rs = doDia.filter(function (x) { return x.hora === h; });
      var ativa = rs.filter(function (x) { return x.status !== 'cancelada'; })[0];
      var canc = rs.filter(function (x) { return x.status === 'cancelada'; })[0];
      if (ativa) {
        var s = B.byId(B.SERVICOS, ativa.servico);
        return '<li><span class="parada__h">' + h + '</span><button type="button" class="parada" data-abrir="' + ativa.id + '">' +
          '<span class="parada__pet"><b>' + esc(ativa.pet) + '</b> · ' + B.byId(B.PORTES, ativa.porte).nome.toLowerCase() + (ativa.pelagem === 'longa' ? ', pelo longo' : '') + '<small>' + s.nome + (ativa.hidratacao ? ' + hidratação' : '') + '</small></span>' +
          '<span class="parada__onde">' + esc(ativa.tutor.rua) + '<small>' + esc(ativa.bairro) + '</small></span>' +
          '<span class="st st--' + ativa.status + '">' + B.STATUS[ativa.status] + '</span>' +
          (ativa.origem === 'espera' ? '<span class="etq">veio da fila</span>' : '') + (ativa.tutor.obs ? '<span class="etq etq--obs">' + esc(ativa.tutor.obs) + '</span>' : '') + '</button></li>';
      }
      return '<li><span class="parada__h">' + h + '</span><div class="parada parada--livre">' + (canc ? 'Livre: ' + esc(canc.pet) + ' cancelou' : 'Horário livre') + '</div></li>';
    }).join('');
    mapa(doDia.filter(function (x) { return x.status !== 'cancelada'; }), r);
  }

  /* mapa esquemático: os bairros do dia em linha, a van passa parada por parada */
  function mapa(lista, r) {
    var svg = $('[data-mapa]'), W = 600, bs = r.bairros, xs = bs.map(function (b, i) { return 70 + i * ((W - 140) / Math.max(1, bs.length - 1)); });
    var s = '<title id="t-mapa">Paradas da van em ' + esc(r.bairros.join(', ')) + '</title>';
    s += '<path class="m-rua" d="M20 120 C 120 60, 200 170, 300 110 S 480 60, 580 120"/>';
    bs.forEach(function (b, i) { s += '<circle class="m-bairro" cx="' + xs[i] + '" cy="' + (i % 2 ? 140 : 90) + '" r="44"/><text class="m-nome" x="' + xs[i] + '" y="' + (i % 2 ? 196 : 36) + '">' + esc(b) + '</text>'; });
    lista.sort(function (a, b) { return a.hora < b.hora ? -1 : 1; }).forEach(function (x, i) {
      var bi = Math.max(0, bs.indexOf(x.bairro)), cx = xs[bi] + ((i % 3) - 1) * 22, cy = (bi % 2 ? 140 : 90) + (i % 2 ? 14 : -14);
      s += '<g class="m-parada' + (x.status === 'sinal' ? ' m-parada--sinal' : '') + '"><circle cx="' + cx + '" cy="' + cy + '" r="11"/><text x="' + cx + '" y="' + (cy + 1) + '">' + (i + 1) + '</text></g>';
    });
    svg.innerHTML = s;
  }

  function vagasLiberadas(d) {
    var visto = {};
    var lib = d.reservas.slice().sort(function (a, b) { return b.criado - a.criado; }).filter(function (r) {
      var k = r.dia + ' ' + r.hora;
      if (r.status !== 'cancelada' || dias.indexOf(r.dia) < 0 || visto[k]) return false;
      visto[k] = 1;
      return !d.reservas.some(function (x) { return x.dia === r.dia && x.hora === r.hora && x.status !== 'cancelada'; });
    });
    $('[data-vagas]').innerHTML = lib.length ? lib.map(function (r) {
      var fila = B.esperaDoBairro(r.bairro, r.dia);
      return '<li class="vaga"><p><b>' + B.rotuloDia(r.dia) + ' às ' + r.hora + '</b> · ' + esc(r.bairro) + '</p><p class="dica">' + esc(r.pet) + ' cancelou. ' +
        (fila.length ? fila.length + (fila.length === 1 ? ' tutor' : ' tutores') + ' na fila do bairro. Primeiro: ' + esc(fila[0].pet) + ' (' + esc(fila[0].tutor.nome) + ').' : 'Ninguém na fila deste bairro: o horário volta ao site.') + '</p>' +
        (fila.length ? '<button type="button" class="btn btn--sm" data-oferecer="' + r.id + '">Oferecer a ' + esc(fila[0].pet) + '</button>' : '') + '</li>';
    }).join('') : '<li class="vazio">Nenhuma vaga parada. Quando alguém cancelar, ela aparece aqui.</li>';
  }

  function espera(d) {
    var fila = d.espera.filter(function (e) { return e.status === 'esperando'; }).sort(function (a, b) { return a.criado - b.criado; });
    $('[data-espera-sub]').textContent = fila.length + (fila.length === 1 ? ' tutor esperando' : ' tutores esperando') + ', por ordem de chegada';
    $('[data-espera]').innerHTML = fila.length ? fila.map(function (e) {
      var s = B.byId(B.SERVICOS, e.servico);
      return '<li><b>' + esc(e.pet) + '</b> · ' + B.byId(B.PORTES, e.porte).nome.toLowerCase() + ' · ' + s.nome.toLowerCase() + '<small>' + esc(e.bairro) + ' · ' + esc(e.tutor.nome) + ' · desde ' + hora(e.criado) + '</small></li>';
    }).join('') : '<li class="vazio">Fila vazia.</li>';
  }

  function tudo() {
    var d = B.db();
    numeros(d); abas(d); rota(d); vagasLiberadas(d); espera(d);
    if (aberto) ficha(aberto, true);
  }

  /* ficha da reserva */
  function ficha(id, silencioso) {
    var r = B.db().reservas.filter(function (x) { return x.id === id; })[0]; if (!r) return;
    aberto = id;
    var s = B.byId(B.SERVICOS, r.servico), p = B.byId(B.PORTES, r.porte);
    $('[data-f-cod]').textContent = r.id + ' · ' + B.STATUS[r.status];
    $('[data-f-tit]').textContent = r.pet + ', ' + p.nome.toLowerCase();
    $('[data-f-sub]').textContent = B.rotuloDia(r.dia, true) + ' às ' + r.hora + ' · ' + r.bairro;
    $('[data-f-corpo]').innerHTML = '<dl class="ficha__dados">' +
      '<dt>Serviço</dt><dd>' + s.nome + (r.hidratacao ? ' + hidratação' : '') + ', pelo ' + (r.pelagem === 'longa' ? 'longo' : 'curto') + '</dd>' +
      '<dt>Valor</dt><dd>' + B.brl(r.preco) + (r.hist.some(function (h) { return /recebido/.test(h.txt); }) ? ' · sinal de ' + B.brl(B.SINAL) + ' pago' : ' · sinal não pago') + '</dd>' +
      '<dt>Tutor</dt><dd>' + esc(r.tutor.nome) + ' · WhatsApp ' + esc(/final/.test(r.tutor.whats) ? r.tutor.whats : 'final ' + r.tutor.whats.replace(/\D/g, '').slice(-4)) + '</dd>' +
      '<dt>Parada</dt><dd>' + esc(r.tutor.rua) + ', ' + esc(r.bairro) + '</dd>' +
      (r.tutor.obs ? '<dt>Atenção</dt><dd>' + esc(r.tutor.obs) + '</dd>' : '') +
      '<dt>Origem</dt><dd>' + (r.origem === 'espera' ? 'Vaga oferecida da lista de espera' : 'Site') + '</dd></dl>' +
      '<p class="ficha__sub"><b>Histórico</b></p><ul class="historico">' + r.hist.map(function (h) { return '<li><span>' + hora(h.ts) + '</span>' + esc(h.txt) + '</li>'; }).join('') + '</ul>';
    var acoes = [];
    if (r.status === 'sinal') acoes.push('<button type="button" class="btn" data-acao="sinal">Marcar sinal recebido</button>');
    if (r.status === 'confirmada') acoes.push('<button type="button" class="btn" data-acao="concluir">Banho concluído</button>');
    if (r.status === 'sinal' || r.status === 'confirmada') acoes.push('<button type="button" class="btn btn--ghost" data-acao="cancelar">Cancelar e liberar a vaga</button>');
    $('[data-f-acoes]').innerHTML = acoes.join('') || '<p class="dica">Reserva encerrada.</p>';
    if (!silencioso && !dlg.open) { if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', ''); }
  }
  function fechar() { aberto = null; if (dlg.open) dlg.close(); }

  /* eventos */
  document.addEventListener('click', function (e) {
    var t;
    if ((t = e.target.closest('[data-dia]'))) { dia = t.getAttribute('data-dia'); history.replaceState(null, '', '#' + dia); tudo(); return; }
    if ((t = e.target.closest('[data-abrir]'))) { ficha(t.getAttribute('data-abrir')); return; }
    if ((t = e.target.closest('[data-oferecer]'))) {
      var c = B.db().reservas.filter(function (x) { return x.id === t.getAttribute('data-oferecer'); })[0];
      var res = B.oferecerVaga(c.dia, c.hora, c.bairro);
      aviso(res.erro ? 'Não deu: ' + res.erro + '.' : 'Vaga oferecida a ' + res.espera.pet + '. Reserva ' + res.reserva.id + ' aguardando o sinal.');
      return;
    }
    if (e.target.closest('[data-restaurar]')) { B.restaurar(); fechar(); aviso('Demonstração restaurada.'); return; }
    if (e.target === dlg || e.target.closest('[data-fechar]')) { fechar(); return; }
    if ((t = e.target.closest('[data-acao]')) && aberto) {
      var a = t.getAttribute('data-acao');
      if (a === 'sinal') B.atualizar(aberto, { status: 'confirmada' }, 'Sinal de ' + B.brl(B.SINAL) + ' recebido');
      if (a === 'concluir') B.atualizar(aberto, { status: 'concluida' }, 'Banho concluído');
      if (a === 'cancelar') {
        var r = B.atualizar(aberto, { status: 'cancelada' }, 'Cancelada pela equipe');
        var n = B.esperaDoBairro(r.bairro, r.dia).length;
        aviso(n ? 'Vaga liberada. ' + n + ' na fila do ' + r.bairro + ': ofereça em "Vagas liberadas".' : 'Vaga liberada e de volta ao site.');
      }
    }
  });
  dlg.addEventListener('close', function () { aberto = null; });

  var tEl = document.createElement('div'); tEl.className = 'toast'; tEl.setAttribute('role', 'status'); document.body.appendChild(tEl);
  var tT;
  function aviso(m) { tEl.textContent = m; tEl.classList.add('on'); clearTimeout(tT); tT = setTimeout(function () { tEl.classList.remove('on'); }, 4200); }

  var conhecidas = {};
  B.db().reservas.forEach(function (r) { conhecidas[r.id] = 1; });
  B.aoMudar(function (d) {
    d.reservas.forEach(function (r) { if (!conhecidas[r.id]) { conhecidas[r.id] = 1; if (r.origem === 'site') aviso('Nova reserva: ' + r.pet + ', ' + B.rotuloDia(r.dia) + ' às ' + r.hora + '.'); } });
    tudo();
  });
  tudo();
})();
