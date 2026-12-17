/* ALÍSIO Climatização: pedido de visita em 5 etapas (site do cliente) */
(function () {
  'use strict';
  var A = window.ALISIO;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  A.db();
  var form = $('[data-form]');
  var NOMES = ['Serviço', 'Endereço', 'Aparelhos', 'Data', 'Contato'];
  var estado = { etapa: 1, servico: null, cep: '', bairro: '', qtd: 1, capacidade: 'ate12', local: A.LOCAIS[0], urgencia: 'semana', janela: null, nome: '', empresa: '', whats: '', origem: A.ORIGENS[0] };

  /* ---------- montar opções ---------- */
  $('[data-servicos]').innerHTML = A.SERVICOS.map(function (s) {
    return '<label class="opcao"><input type="radio" name="servico" value="' + s.id + '"><span><b>' + s.nome + '</b><small>a partir de ' + A.brl(A.aPartirDe(s.id)) + '</small></span></label>';
  }).join('');
  $('[data-capacidades]').innerHTML = A.CAPACIDADES.map(function (c) {
    return '<label class="chip"><input type="radio" name="capacidade" value="' + c.id + '"' + (c.id === estado.capacidade ? ' checked' : '') + '><span>' + c.nome + '</span></label>';
  }).join('');
  $('[data-locais]').innerHTML = A.LOCAIS.map(function (l) { return '<option>' + l + '</option>'; }).join('');
  $('[data-origens]').innerHTML = A.ORIGENS.map(function (l) { return '<option>' + l + '</option>'; }).join('');
  $('[data-urgencias]').innerHTML = A.URGENCIAS.map(function (u) {
    return '<label class="opcao"><input type="radio" name="urgencia" value="' + u.id + '"' + (u.id === estado.urgencia ? ' checked' : '') + '><span><b>' + u.nome + '</b><small>' + u.desc + '</small></span></label>';
  }).join('');
  $('[data-passos]').innerHTML = NOMES.map(function (n, i) { return '<li data-passo="' + (i + 1) + '"><span>' + (i + 1) + '</span>' + n + '</li>'; }).join('');

  $('[data-lista-servicos]').innerHTML = A.SERVICOS.map(function (s, i) {
    var icones = [
      '<path d="M4 9h24v9H4z" fill="none" stroke="currentColor" stroke-width="2"/><path d="M8 14h16M10 22l-2 4M16 22v4M22 22l2 4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
      '<circle cx="16" cy="16" r="10" fill="none" stroke="currentColor" stroke-width="2"/><path d="M16 9v7l5 3" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none"/>',
      '<path d="M20 5a6 6 0 0 0-6 8L5 22l5 5 9-9a6 6 0 0 0 8-6l-4 1-3-3z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
      '<path d="M16 4c5 7 8 11 8 15a8 8 0 0 1-16 0c0-4 3-8 8-15z" fill="none" stroke="currentColor" stroke-width="2"/>'
    ];
    return '<li class="servico"><svg viewBox="0 0 32 32" aria-hidden="true">' + icones[i] + '</svg><h3>' + s.nome + '</h3><p>' + s.desc + '</p>' +
      '<p class="servico__preco">a partir de <b>' + A.brl(A.aPartirDe(s.id)) + '</b> ' + s.unidade + '</p>' +
      '<a class="link" href="#pedido" data-pedir="' + s.id + '">Pedir ' + s.nome.toLowerCase() + '</a></li>';
  }).join('');

  /* ---------- etapas ---------- */
  function mostrarEtapa(n) {
    estado.etapa = n;
    $$('[data-etapa]').forEach(function (f) { f.hidden = +f.getAttribute('data-etapa') !== n; });
    $$('[data-passo]').forEach(function (li) {
      var k = +li.getAttribute('data-passo');
      li.className = k < n ? 'feito' : k === n ? 'atual' : '';
      if (k === n) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
    });
    $('[data-voltar]').hidden = n === 1;
    $('[data-avancar]').textContent = n === 5 ? 'Enviar pedido' : 'Continuar';
    if (n === 4) montarJanela();
    if (n === 5) montarResumo();
    atualizarEstimativa();
  }

  function erro(nome, mostrar) { var e = $('[data-erro="' + nome + '"]'); if (e) e.hidden = !mostrar; return !mostrar; }

  function validar(n) {
    if (n === 1) return erro('servico', !estado.servico);
    if (n === 2) {
      var ok1 = erro('cep', !A.cepValido(estado.cep));
      var ok2 = erro('bairro', estado.bairro.trim().length < 2);
      return ok1 && ok2;
    }
    if (n === 4) {
      if (!A.areaDoCep(estado.cep)) return true;
      if (!estado.janela) return erro('janela', true);
      if (A.vagas(A.areaDoCep(estado.cep).id, estado.janela.dia, estado.janela.turno) < 1) { estado.janela = null; montarJanela(); toast('Esse turno acabou de lotar. Escolha outro.'); return false; }
      return erro('janela', false);
    }
    if (n === 5) return erro('contato', !(estado.nome.trim().length > 1 && estado.empresa.trim().length > 1 && A.soDigitos(estado.whats).length >= 10));
    return true;
  }

  /* ---------- cobertura ---------- */
  function mostrarCobertura() {
    var box = $('[data-cobertura]');
    if (!A.cepValido(estado.cep)) { box.hidden = true; return; }
    var a = A.areaDoCep(estado.cep);
    box.hidden = false;
    box.className = 'cobertura ' + (a ? 'cobertura--ok' : 'cobertura--fora');
    box.innerHTML = a
      ? '<b>Atendemos esse CEP.</b> Quem vai é a ' + a.equipe + ' (' + a.cidades + ').'
      : '<b>Fora da nossa rota.</b> Seu pedido vai para revisão, e um responsável responde em até 1 dia útil.';
  }

  /* ---------- janela de visita ---------- */
  function montarJanela() {
    var a = A.areaDoCep(estado.cep);
    $('[data-janela-bloco]').hidden = !a;
    $('[data-sem-janela]').hidden = !!a;
    if (!a) { estado.janela = null; return; }
    var u = A.byId(A.URGENCIAS, estado.urgencia);
    var dias = A.diasUteis(u.dias);
    if (estado.janela && dias.indexOf(estado.janela.dia) < 0) estado.janela = null;
    var dia = estado.janela ? estado.janela.dia : null;
    $('[data-dias]').innerHTML = dias.map(function (d) {
      var livres = A.TURNOS.reduce(function (s, t) { return s + A.vagas(a.id, d, t.id); }, 0);
      return '<button type="button" class="dia' + (d === dia ? ' sel' : '') + '" data-dia="' + d + '"' + (livres ? '' : ' disabled') + ' aria-pressed="' + (d === dia) + '">' +
        '<b>' + A.rotuloDia(d) + '</b><small>' + (livres ? livres + (livres === 1 ? ' vaga' : ' vagas') : 'lotado') + '</small></button>';
    }).join('');
    $('[data-turnos]').innerHTML = A.TURNOS.map(function (t) {
      var v = dia ? A.vagas(a.id, dia, t.id) : null;
      var sel = estado.janela && estado.janela.turno === t.id;
      return '<button type="button" class="turno' + (sel ? ' sel' : '') + '" data-turno="' + t.id + '"' + (!dia || !v ? ' disabled' : '') + ' aria-pressed="' + !!sel + '">' +
        '<b>' + t.nome + '</b><small>' + t.horas + (dia ? ' · ' + (v ? v + (v === 1 ? ' vaga' : ' vagas') : 'lotado') : '') + '</small></button>';
    }).join('');
  }

  /* ---------- estimativa e resumo ---------- */
  function atualizarEstimativa() {
    var el = $('[data-estimativa] b');
    if (!estado.servico) { el.textContent = 'Escolha o serviço'; return; }
    var e = A.estimar(estado);
    el.textContent = A.brl(e.min) + ' a ' + A.brl(e.max);
    $('[data-qtd-nota]').textContent = estado.qtd >= 5 ? 'Desconto de 10% aplicado.' : 'A partir de 5 aparelhos, 10% de desconto.';
  }
  function montarResumo() {
    var s = A.byId(A.SERVICOS, estado.servico), c = A.byId(A.CAPACIDADES, estado.capacidade), a = A.areaDoCep(estado.cep);
    $('[data-resumo]').innerHTML = '<p><b>' + s.nome + '</b> · ' + estado.qtd + (estado.qtd === 1 ? ' aparelho' : ' aparelhos') + ' · ' + c.nome + '</p>' +
      '<p>' + esc(estado.bairro) + ', CEP ' + A.formatarCep(estado.cep) + ' · ' + (a ? a.equipe : 'em revisão') + '</p>' +
      '<p>' + (a ? A.rotuloJanela(estado.janela) : 'Data combinada após a revisão') + '</p>';
  }

  /* ---------- eventos ---------- */
  form.addEventListener('change', function (e) {
    var t = e.target;
    if (t.name === 'servico') { estado.servico = t.value; erro('servico', false); }
    if (t.name === 'capacidade') estado.capacidade = t.value;
    if (t.name === 'local') estado.local = t.value;
    if (t.name === 'origem') estado.origem = t.value;
    if (t.name === 'urgencia') { estado.urgencia = t.value; montarJanela(); }
    atualizarEstimativa();
  });
  form.addEventListener('input', function (e) {
    var t = e.target;
    if (t.name === 'cep') { t.value = A.formatarCep(t.value); estado.cep = t.value; erro('cep', false); mostrarCobertura(); }
    if (t.name === 'bairro') { estado.bairro = t.value; erro('bairro', false); }
    if (t.name === 'nome' || t.name === 'empresa') estado[t.name] = t.value;
    if (t.name === 'whats') { t.value = mascaraWhats(t.value); estado.whats = t.value; }
  });
  form.addEventListener('click', function (e) {
    var q = e.target.closest('[data-qtd]');
    if (q) { estado.qtd = Math.min(40, Math.max(1, estado.qtd + +q.getAttribute('data-qtd'))); $('[data-qtd-n]').textContent = estado.qtd; atualizarEstimativa(); }
    var d = e.target.closest('[data-dia]');
    if (d && !d.disabled) { estado.janela = { dia: d.getAttribute('data-dia'), turno: null }; montarJanela(); }
    var t = e.target.closest('[data-turno]');
    if (t && !t.disabled && estado.janela) { estado.janela.turno = t.getAttribute('data-turno'); erro('janela', false); montarJanela(); }
  });
  $('[data-voltar]').addEventListener('click', function () { mostrarEtapa(Math.max(1, estado.etapa - 1)); });
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (estado.etapa === 4 && estado.janela && !estado.janela.turno) { erro('janela', true); return; }
    if (!validar(estado.etapa)) return;
    if (estado.etapa < 5) { mostrarEtapa(estado.etapa + 1); return; }
    enviar();
  });

  function mascaraWhats(v) {
    var d = A.soDigitos(v).slice(0, 11);
    if (d.length <= 2) return d.length ? '(' + d : '';
    if (d.length <= 7) return '(' + d.slice(0, 2) + ') ' + d.slice(2);
    return '(' + d.slice(0, 2) + ') ' + d.slice(2, d.length - 4) + '-' + d.slice(-4);
  }

  function enviar() {
    var r = A.criarPedido(estado);
    if (r.erro === 'lotado') { estado.janela = null; mostrarEtapa(4); toast('Esse turno acabou de lotar. Escolha outro, seus dados continuam aqui.'); return; }
    var p = r.pedido, a = A.byId(A.AREAS, p.area);
    form.hidden = true;
    var f = $('[data-feito]');
    f.hidden = false;
    $('[data-feito-codigo]').textContent = 'Pedido ' + p.id;
    $('[data-feito-titulo]').textContent = a ? 'Visita pedida. A ' + a.equipe + ' confirma pelo WhatsApp.' : 'Pedido em revisão.';
    $('[data-feito-texto]').textContent = a ? 'Guardamos o turno para você. Na demonstração, a confirmação aparece no painel da empresa.' : 'Seu CEP está fora da rota. Um responsável responde em até 1 dia útil com a data possível.';
    $('[data-feito-dados]').innerHTML = '<dt>Faixa estimada</dt><dd>' + A.brl(p.faixa.min) + ' a ' + A.brl(p.faixa.max) + '</dd>' +
      '<dt>Visita</dt><dd>' + (p.janela ? A.rotuloJanela(p.janela) : 'a combinar') + '</dd>';
    $('[data-feito-painel]').href = 'painel.html#' + p.id;
    f.focus();
  }
  $('[data-novo]').addEventListener('click', function () {
    var guardar = { nome: estado.nome, empresa: estado.empresa, whats: estado.whats, origem: estado.origem };
    estado = Object.assign({ etapa: 1, servico: null, cep: '', bairro: '', qtd: 1, capacidade: 'ate12', local: A.LOCAIS[0], urgencia: 'semana', janela: null }, guardar);
    form.reset();
    ['nome', 'empresa', 'whats'].forEach(function (k) { form.elements[k].value = estado[k]; });
    form.elements.origem.value = estado.origem;
    $('[data-qtd-n]').textContent = '1';
    $('[data-cobertura]').hidden = true;
    form.hidden = false; $('[data-feito]').hidden = true;
    mostrarEtapa(1);
  });

  /* atalhos "Pedir ..." escolhem o serviço */
  document.addEventListener('click', function (e) {
    var a = e.target.closest('[data-pedir]');
    if (!a) return;
    var v = a.getAttribute('data-pedir');
    var r = form.querySelector('input[name="servico"][value="' + v + '"]');
    if (r && !form.hidden) { r.checked = true; estado.servico = v; erro('servico', false); mostrarEtapa(1); atualizarEstimativa(); }
  });

  /* teste de CEP na seção de área */
  $('[data-cep-teste]').addEventListener('input', function (e) { if (e.target.name === 'cep') e.target.value = A.formatarCep(e.target.value); });
  $('[data-cep-teste]').addEventListener('submit', function (e) {
    e.preventDefault();
    var v = e.target.elements.cep.value, out = $('[data-cep-res]');
    if (!A.cepValido(v)) { out.textContent = 'Digite um CEP com 8 números.'; return; }
    var a = A.areaDoCep(v);
    out.textContent = a ? 'Atendemos: ' + a.equipe + ' (' + a.cidades + ').' : 'Fora da rota. Faça o pedido mesmo assim: ele vai para revisão e respondemos em até 1 dia útil.';
  });

  /* selo do topo: vagas desta semana */
  function selo() {
    var dias = A.diasUteis(5), livres = 0;
    A.AREAS.forEach(function (a) { dias.forEach(function (d) { A.TURNOS.forEach(function (t) { livres += A.vagas(a.id, d, t.id); }); }); });
    $('[data-hoje]').textContent = livres + ' turnos livres nos próximos 5 dias úteis';
  }
  selo();
  A.aoMudar(function () { selo(); if (estado.etapa === 4 && !form.hidden) montarJanela(); });

  /* aviso */
  var tEl = document.createElement('div'); tEl.className = 'toast'; tEl.setAttribute('role', 'status'); document.body.appendChild(tEl);
  var tT;
  function toast(m) { tEl.textContent = m; tEl.classList.add('on'); clearTimeout(tT); tT = setTimeout(function () { tEl.classList.remove('on'); }, 3800); }

  mostrarEtapa(1);
})();
