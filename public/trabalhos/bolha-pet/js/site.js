/* BOLHA: agendamento pela rota da van (site do tutor) */
(function () {
  'use strict';
  var B = window.BOLHA;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  B.db();

  var form = $('[data-form]');
  var NOMES = ['Bairro', 'Pet', 'Horário', 'Endereço'];
  var novoEstado = function () { return { etapa: 1, bairro: '', pet: '', porte: null, pelagem: 'curta', servico: 'banho', hidratacao: false, dia: null, hora: null, tutor: '', whats: '', rua: '', obs: '' }; };
  var est = novoEstado();
  var pendente = null;

  /* ---------- montar ---------- */
  var grupos = {};
  B.bairros().forEach(function (b) { (grupos[b.cidade] = grupos[b.cidade] || []).indexOf(b.bairro) < 0 && grupos[b.cidade].push(b.bairro); });
  $('[data-bairros]').innerHTML += Object.keys(grupos).map(function (c) {
    return '<optgroup label="' + c + '">' + grupos[c].map(function (b) { return '<option value="' + esc(b) + '">' + esc(b) + '</option>'; }).join('') + '</optgroup>';
  }).join('');
  $('[data-portes]').innerHTML = B.PORTES.map(function (p) {
    return '<label class="card4"><input type="radio" name="porte" value="' + p.id + '"><span><b>' + p.nome + '</b><small>' + p.kg + '</small></span></label>';
  }).join('');
  $('[data-servicos]').innerHTML = B.SERVICOS.map(function (s) {
    return '<label class="serv"><input type="radio" name="servico" value="' + s.id + '"' + (s.id === est.servico ? ' checked' : '') + '><span><b>' + s.nome + '</b><small>' + s.desc + '</small><em data-sp="' + s.id + '">a partir de ' + B.brl(s.preco.P) + '</em></span></label>';
  }).join('');
  $('[data-passos]').innerHTML = NOMES.map(function (n, i) { return '<li data-passo="' + (i + 1) + '"><span>' + (i + 1) + '</span>' + n + '</li>'; }).join('');
  $('[data-precos]').innerHTML = '<thead><tr><th scope="col">Serviço</th>' + B.PORTES.map(function (p) { return '<th scope="col">' + p.nome + '<small>' + p.kg + '</small></th>'; }).join('') + '</tr></thead><tbody>' +
    B.SERVICOS.map(function (s) { return '<tr><th scope="row">' + s.nome + '</th>' + B.PORTES.map(function (p) { return '<td>' + B.brl(s.preco[p.id]) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody>';

  /* ---------- semana da van ---------- */
  function semana() {
    var proximos = B.diasDeRota(6);
    $('[data-semana]').innerHTML = proximos.map(function (dia) {
      var wd = B.deIso(dia).getDay(), r = B.ROTA[wd], l = B.livres(dia).length;
      return '<li><span class="semana__dia"><b>' + B.rotuloDia(dia) + '</b><small>' + r.cidade + '</small></span><span class="semana__bairros">' + r.bairros.join(' · ') + '</span>' +
        '<span class="vagas' + (l ? '' : ' vagas--zero') + '">' + (l ? l + (l === 1 ? ' livre' : ' livres') : 'lotado') + '</span></li>';
    }).join('');
  }

  /* ---------- etapas ---------- */
  function etapa(n) {
    est.etapa = n;
    $$('[data-etapa]').forEach(function (f) { f.hidden = +f.getAttribute('data-etapa') !== n; });
    $$('[data-passo]').forEach(function (li) { var k = +li.getAttribute('data-passo'); li.className = k < n ? 'feito' : k === n ? 'atual' : ''; if (k === n) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current'); });
    $('[data-voltar]').hidden = n === 1;
    $('[data-avancar]').textContent = n === 4 ? 'Reservar e pagar o sinal' : 'Continuar';
    if (n === 3) datas();
    if (n === 4) resumo();
    total();
  }
  function erro(n, on) { var e = $('[data-erro="' + n + '"]'); if (e) e.hidden = !on; return !on; }
  function valido(n) {
    if (n === 1) return erro('bairro', !est.bairro);
    if (n === 2) return erro('pet', !(est.pet.trim().length > 1 && est.porte));
    if (n === 3) return erro('hora', !(est.dia && est.hora));
    if (n === 4) return erro('tutor', !(est.tutor.trim().length > 1 && est.whats.replace(/\D/g, '').length >= 10 && est.rua.trim().length > 3));
    return true;
  }
  function total() {
    var t = est.porte ? B.preco(est) : 0;
    $('[data-total] b').textContent = est.porte ? B.brl(t) : 'escolha o porte';
    B.SERVICOS.forEach(function (s) { var el = $('[data-sp="' + s.id + '"]'); if (el) el.textContent = est.porte ? B.brl(s.preco[est.porte]) : 'a partir de ' + B.brl(s.preco.P); });
  }
  function infoBairro() {
    var box = $('[data-bairro-info]');
    if (!est.bairro) { box.hidden = true; return; }
    var wds = B.diasDoBairro(est.bairro), dias = wds.map(function (w) { var n = B.ROTA[w].dia.toLowerCase(); return (w === 6 ? 'aos ' : 'às ') + n + 's'; });
    var prox = B.proximasDatas(wds, 1)[0], nl = B.livres(prox).length;
    box.hidden = false;
    box.innerHTML = '<b>A van passa no ' + esc(est.bairro) + ' ' + dias.join(' e ') + '.</b> Próxima passagem: ' + B.rotuloDia(prox, true) + ', ' + (nl ? 'com ' + nl + (nl === 1 ? ' horário livre.' : ' horários livres.') : 'sem horário livre.');
  }
  function datas() {
    var wds = B.diasDoBairro(est.bairro), ds = B.proximasDatas(wds, 3), algum = false;
    $('[data-datas]').innerHTML = ds.map(function (d) {
      var livres = B.livres(d);
      if (livres.length) algum = true;
      return '<div class="data"><p class="data__tit">' + B.rotuloDia(d, true) + '</p><div class="horas">' + B.horasDo(d).map(function (h) {
        var ok = livres.indexOf(h) >= 0, sel = est.dia === d && est.hora === h;
        return '<button type="button" class="hora' + (sel ? ' sel' : '') + '" data-dia="' + d + '" data-hora="' + h + '"' + (ok ? '' : ' disabled') + ' aria-pressed="' + sel + '">' + h + (ok ? '' : '<small>ocupado</small>') + '</button>';
      }).join('') + '</div></div>';
    }).join('');
    if (est.dia && B.livres(est.dia).indexOf(est.hora) < 0) { est.dia = null; est.hora = null; }
    $('[data-lotado]').hidden = algum;
    $('[data-espera]').hidden = !(est.etapa === 3);
    $('[data-espera]').textContent = algum ? 'Nenhum serve: lista de espera' : 'Entrar na lista de espera';
  }
  function resumo() {
    var s = B.byId(B.SERVICOS, est.servico), p = B.byId(B.PORTES, est.porte);
    $('[data-resumo]').innerHTML = '<p><b>' + esc(est.pet) + '</b> · ' + p.nome.toLowerCase() + ', pelo ' + (est.pelagem === 'longa' ? 'longo' : 'curto') + ' · ' + s.nome + (est.hidratacao ? ' + hidratação' : '') + '</p>' +
      '<p>' + B.rotuloDia(est.dia, true) + ' às ' + est.hora + ' · ' + esc(est.bairro) + '</p>';
  }

  /* ---------- eventos ---------- */
  form.addEventListener('change', function (e) {
    var t = e.target;
    if (t.name === 'bairro') { est.bairro = t.value; est.dia = null; est.hora = null; erro('bairro', false); infoBairro(); }
    if (t.name === 'porte') est.porte = t.value;
    if (t.name === 'pelagem') est.pelagem = t.value;
    if (t.name === 'servico') est.servico = t.value;
    if (t.name === 'hidratacao') est.hidratacao = t.checked;
    total();
  });
  form.addEventListener('input', function (e) {
    var t = e.target;
    if (t.name === 'whats') { var d = t.value.replace(/\D/g, '').slice(0, 11); t.value = d.length <= 2 ? (d.length ? '(' + d : '') : d.length <= 7 ? '(' + d.slice(0, 2) + ') ' + d.slice(2) : '(' + d.slice(0, 2) + ') ' + d.slice(2, d.length - 4) + '-' + d.slice(-4); }
    if (['pet', 'tutor', 'whats', 'rua', 'obs'].indexOf(t.name) >= 0) est[t.name] = t.value;
  });
  form.addEventListener('click', function (e) {
    var h = e.target.closest('[data-hora]');
    if (h && !h.disabled) { est.dia = h.getAttribute('data-dia'); est.hora = h.getAttribute('data-hora'); erro('hora', false); datas(); }
  });
  $('[data-voltar]').addEventListener('click', function () { $('[data-espera]').hidden = true; etapa(Math.max(1, est.etapa - 1)); });
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!valido(est.etapa)) return;
    if (est.etapa < 4) { $('[data-espera]').hidden = true; etapa(est.etapa + 1); return; }
    reservar();
  });

  /* lista de espera: guarda o pedido para quando alguém do bairro cancelar */
  var querEspera = false;
  $('[data-espera]').addEventListener('click', function () {
    querEspera = true;
    $('[data-espera]').hidden = true;
    est.dia = null; est.hora = null;
    $$('[data-etapa]').forEach(function (f) { f.hidden = +f.getAttribute('data-etapa') !== 4; });
    est.etapa = 4;
    $$('[data-passo]').forEach(function (li) { li.className = +li.getAttribute('data-passo') < 4 ? 'feito' : 'atual'; });
    $('[data-avancar]').textContent = 'Entrar na lista de espera';
    $('[data-resumo]').innerHTML = '<p><b>Lista de espera do ' + esc(est.bairro) + '.</b> Quando um horário abrir, você recebe a oferta pelo WhatsApp e tem 1 hora para aceitar.</p>';
  });
  function reservar() {
    var base = { bairro: est.bairro, pet: est.pet.trim(), porte: est.porte, pelagem: est.pelagem, servico: est.servico, hidratacao: est.hidratacao, tutor: { nome: est.tutor.trim(), whats: est.whats, rua: est.rua.trim(), obs: est.obs.trim() } };
    if (querEspera) {
      var le = B.entrarEspera(Object.assign({ dia: null }, base));
      var pos = B.esperaDoBairro(est.bairro).length;
      mostrarFeito(le.id, 'Você está na lista de espera do ' + est.bairro + '.', 'Posição ' + pos + ' na fila do bairro. Quando alguém cancelar, a vaga é oferecida primeiro a você.', 'painel.html');
      querEspera = false;
      return;
    }
    var r = B.reservar(Object.assign({ dia: est.dia, hora: est.hora, origem: 'site' }, base));
    if (r.erro) { est.hora = null; etapa(3); aviso('Esse horário acabou de ser reservado por outro tutor. Escolha outro: seus dados continuam aqui.'); return; }
    pendente = r.reserva;
    form.hidden = true; $('[data-passos]').hidden = true;
    var pix = $('[data-pix]'); pix.hidden = false;
    $('[data-pix-cod]').textContent = 'Reserva ' + pendente.id + ' · ' + B.rotuloDia(pendente.dia, true) + ' às ' + pendente.hora;
    $('[data-pix-txt]').textContent = 'Total do serviço: ' + B.brl(pendente.preco) + '. Você paga R$ 20 agora e o restante na hora, no Pix ou no cartão.';
    qr();
    pix.focus();
  }
  $('[data-pagar]').addEventListener('click', function () {
    if (!pendente) return;
    B.atualizar(pendente.id, { status: 'confirmada' }, 'Sinal de ' + B.brl(B.SINAL) + ' recebido');
    $('[data-pix]').hidden = true;
    mostrarFeito(pendente.id, 'Horário confirmado. A van chega ' + B.rotuloDia(pendente.dia, true).toLowerCase() + ', às ' + pendente.hora + '.', 'No dia, a equipe avisa pelo WhatsApp 20 minutos antes de estacionar na ' + pendente.tutor.rua + '. Guarde o código para remarcar ou cancelar.', 'painel.html#' + pendente.dia);
    pendente = null;
  });
  function mostrarFeito(cod, tit, txt, link) {
    form.hidden = true; $('[data-passos]').hidden = true;
    var f = $('[data-feito]'); f.hidden = false;
    $('[data-feito-cod]').textContent = cod; $('[data-feito-tit]').textContent = tit; $('[data-feito-txt]').textContent = txt;
    $('[data-feito-painel]').href = link;
    f.focus();
  }
  $('[data-novo]').addEventListener('click', function () {
    var manter = { bairro: est.bairro, tutor: est.tutor, whats: est.whats, rua: est.rua };
    est = Object.assign(novoEstado(), manter);
    form.reset();
    form.elements.bairro.value = est.bairro; form.elements.tutor.value = est.tutor; form.elements.whats.value = est.whats; form.elements.rua.value = est.rua;
    $('[data-feito]').hidden = true; form.hidden = false; $('[data-passos]').hidden = false;
    infoBairro(); etapa(2);
  });

  /* QR de enfeite para a demonstração (não é um código Pix) */
  function qr() {
    var s = '', n = 21, seed = 7;
    function rnd() { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; }
    function finder(x, y) { s += '<rect x="' + x + '" y="' + y + '" width="7" height="7" fill="#14213D"/><rect x="' + (x + 1) + '" y="' + (y + 1) + '" width="5" height="5" fill="#fff"/><rect x="' + (x + 2) + '" y="' + (y + 2) + '" width="3" height="3" fill="#14213D"/>'; }
    for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) {
      if ((x < 8 && y < 8) || (x > 12 && y < 8) || (x < 8 && y > 12)) continue;
      if (rnd() > 0.52) s += '<rect x="' + x + '" y="' + y + '" width="1" height="1" fill="#14213D"/>';
    }
    finder(0, 0); finder(14, 0); finder(0, 14);
    $('[data-qr]').innerHTML = '<rect width="21" height="21" fill="#fff"/>' + s;
  }

  /* minha reserva */
  $('[data-consulta]').addEventListener('submit', function (e) {
    e.preventDefault();
    var out = $('[data-consulta-res]'), r = B.buscar(e.target.elements.cod.value);
    if (!r) { out.innerHTML = '<p class="msg">Não achamos essa reserva. Confira o código (ex.: BO-K7MA).</p>'; return; }
    var s = B.byId(B.SERVICOS, r.servico);
    out.innerHTML = '<div class="reserva"><p class="mono">' + r.id + ' · ' + B.STATUS[r.status] + '</p><p><b>' + esc(r.pet) + '</b> · ' + s.nome + ' · ' + B.brl(r.preco) + '</p><p>' + B.rotuloDia(r.dia, true) + ' às ' + r.hora + ' · ' + esc(r.bairro) + '</p>' +
      (r.status === 'confirmada' || r.status === 'sinal' ? '<button type="button" class="btn btn--ghost" data-cancelar="' + r.id + '">Cancelar e liberar a vaga</button>' : '') + '</div>';
  });
  $('[data-consulta-res]').addEventListener('click', function (e) {
    var b = e.target.closest('[data-cancelar]'); if (!b) return;
    var r = B.atualizar(b.getAttribute('data-cancelar'), { status: 'cancelada' }, 'Cancelada pelo tutor: sinal virou crédito');
    var fila = B.esperaDoBairro(r.bairro, r.dia).length;
    $('[data-consulta-res]').innerHTML = '<div class="reserva"><p><b>Reserva cancelada.</b> Seu sinal virou crédito de ' + B.brl(B.SINAL) + '.</p><p>' + (fila ? 'A vaga já foi para a lista de espera do ' + esc(r.bairro) + ' (' + fila + (fila === 1 ? ' tutor' : ' tutores') + ' na fila).' : 'O horário voltou a ficar livre no site.') + '</p></div>';
  });

  /* aviso */
  var tEl = document.createElement('div'); tEl.className = 'toast'; tEl.setAttribute('role', 'status'); document.body.appendChild(tEl);
  var tT;
  function aviso(m) { tEl.textContent = m; tEl.classList.add('on'); clearTimeout(tT); tT = setTimeout(function () { tEl.classList.remove('on'); }, 4000); }

  B.aoMudar(function () { semana(); if (est.etapa === 3 && !form.hidden) datas(); if (est.bairro && est.etapa === 1) infoBairro(); });
  semana();
  etapa(1);
})();
