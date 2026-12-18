/* ESCORA: pedido da obra, escolha de até 3 locadoras, acompanhamento e lista de locadoras */
(function () {
  'use strict';
  var E = window.ESCORA;
  var $ = function (s) { return document.querySelector(s); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var MAX = 3, obra = null;
  var ICO = {
    fachadeiro: '<path d="M8 40V8M40 40V8M8 14h32M8 24h32M8 34h32" stroke="currentColor" stroke-width="3" fill="none" stroke-linecap="round"/>',
    tubular: '<path d="M14 36V8M34 36V8M14 14h20M14 24h20M14 14l20 10M14 24l20 10" stroke="currentColor" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="14" cy="40" r="3" fill="currentColor"/><circle cx="34" cy="40" r="3" fill="currentColor"/>',
    escora: '<path d="M8 10h32M24 10v30M18 40h12M24 22h6" stroke="currentColor" stroke-width="3" fill="none" stroke-linecap="round"/>',
    plataforma: '<path d="M6 30h36M6 30v-14M42 30v-14M6 16h36M6 23h36M14 30v10M34 30v10" stroke="currentColor" stroke-width="3" fill="none" stroke-linecap="round"/>'
  };
  function ico(t) { return '<svg viewBox="0 0 48 48" aria-hidden="true">' + ICO[t] + '</svg>'; }

  /* ---------- obra ---------- */
  var fo = $('[data-obra]');
  $('[data-sel-cidade]').innerHTML = E.CIDADES.map(function (c) { return '<option>' + c + '</option>'; }).join('');
  $('[data-tipos]').innerHTML = Object.keys(E.TIPOS).map(function (k, i) {
    return '<label class="tipo"><input type="radio" name="tipo" value="' + k + '"' + (i === 0 ? ' checked' : '') + '>' + ico(k) + '<span><b>' + E.TIPOS[k].nome + '</b><small>' + E.TIPOS[k].desc + '</small></span></label>';
  }).join('');
  var ini = new Date(Date.now() + 7 * E.DIA); fo.elements.inicio.value = ini.toISOString().slice(0, 10);
  function un() { $('[data-un]').textContent = 'Quantos ' + E.TIPOS[fo.elements.tipo.value].un; }
  fo.addEventListener('change', function (e) { if (e.target.name === 'tipo') un(); });
  un();

  fo.addEventListener('submit', function (e) {
    e.preventDefault();
    var el = fo.elements, err = '', bad = null;
    [el.bairro, el.qtd, el.inicio].forEach(function (x) { x.removeAttribute('aria-invalid'); });
    if (el.bairro.value.trim().length < 3) { err = 'Escreva o bairro da obra.'; bad = el.bairro; }
    else if (!(+el.qtd.value > 0)) { err = 'Diga a quantidade, mesmo que aproximada.'; bad = el.qtd; }
    else if (!el.inicio.value || new Date(el.inicio.value + 'T12:00') < new Date(new Date().toDateString())) { err = 'A data de início precisa ser hoje ou depois.'; bad = el.inicio; }
    var box = $('[data-obra-erro]'); box.hidden = !err; box.textContent = err;
    if (bad) { bad.setAttribute('aria-invalid', 'true'); bad.focus(); return; }
    obra = { cidade: el.cidade.value, bairro: el.bairro.value.trim(), tipo: el.tipo.value, qtd: +el.qtd.value, dias: +el.dias.value, inicio: new Date(el.inicio.value + 'T12:00').getTime() };
    escolher();
  });

  function cartaoLoc(x, escolha, marcado) {
    var l = x.l;
    return '<li class="loc' + (l.patrocinio ? ' loc--pat' : '') + '">' + (escolha ? '<input type="checkbox" name="loc" value="' + l.id + '" id="esc-' + l.id + '"' + (marcado ? ' checked' : '') + '>' : '') +
      '<div class="loc__txt"><div class="loc__l1"><' + (escolha ? 'label for="esc-' + l.id + '"' : 'h3') + ' class="loc__nome">' + esc(l.nome) + '</' + (escolha ? 'label' : 'h3') + '>' + (l.patrocinio ? '<span class="selo">Patrocinado</span>' : '') + '</div>' +
      '<p class="dica">' + esc(l.bairro) + ' · ' + esc(l.entrega) + '</p>' +
      '<p class="loc__meta"><span>' + (x.resp == null ? 'Ainda sem respostas medidas' : 'Responde em cerca de ' + x.resp + ' h') + '</span><span>' + l.tipos.map(function (t) { return E.TIPOS[t].nome.split(' (')[0]; }).join(' · ') + '</span></p>' +
      (escolha ? '' : '<p class="dica">Atende ' + l.cidades.join(', ') + '</p>') + '</div></li>';
  }
  function escolher() {
    var lista = E.atendem(obra.cidade, obra.tipo);
    var s = $('#escolher'); s.hidden = false;
    $('[data-feito]').hidden = true; $('[data-escolha]').hidden = false;
    $('[data-esc-sobre]').textContent = E.TIPOS[obra.tipo].nome + ' · ' + obra.qtd + ' ' + E.TIPOS[obra.tipo].un + ' · ' + obra.dias + ' dias · ' + obra.bairro + ', ' + obra.cidade;
    $('[data-esc-tit]').textContent = lista.length ? (lista.length === 1 ? '1 locadora atende a sua obra.' : lista.length + ' locadoras atendem a sua obra. Escolha até 3.') : 'Nenhuma locadora cadastrada atende essa combinação ainda.';
    $('[data-locs-esc]').innerHTML = lista.length ? '<ul class="locs locs--esc">' + lista.map(function (x, i) { return cartaoLoc(x, true, i < MAX); }).join('') + '</ul>' : '<p class="dica">Tente outra cidade vizinha ou outro equipamento. Avisamos as locadoras da região sobre a procura.</p>';
    $('[data-escolha] .contato').hidden = !lista.length;
    s.scrollIntoView({ behavior: 'smooth' });
  }
  var fe = $('[data-escolha]');
  fe.addEventListener('change', function (e) {
    if (e.target.name !== 'loc') return;
    var marcados = fe.querySelectorAll('input[name="loc"]:checked');
    if (marcados.length > MAX) { e.target.checked = false; aviso('No máximo 3 locadoras por pedido.'); }
  });
  fe.elements.whats.addEventListener('input', function (e) {
    var d = e.target.value.replace(/\D/g, '').slice(0, 11);
    e.target.value = d.length > 6 ? '(' + d.slice(0, 2) + ') ' + d.slice(2, 7) + '-' + d.slice(7) : d.length > 2 ? '(' + d.slice(0, 2) + ') ' + d.slice(2) : d;
  });
  fe.addEventListener('submit', function (e) {
    e.preventDefault();
    var el = fe.elements, locs = [].map.call(fe.querySelectorAll('input[name="loc"]:checked'), function (x) { return x.value; }), err = '', bad = null;
    [el.nome, el.whats].forEach(function (x) { x.removeAttribute('aria-invalid'); });
    if (!locs.length) { err = 'Escolha pelo menos 1 locadora.'; bad = fe.querySelector('input[name="loc"]'); }
    else if (el.nome.value.trim().length < 2) { err = 'Escreva seu nome ou o da empresa.'; bad = el.nome; }
    else if (el.whats.value.replace(/\D/g, '').length < 10) { err = 'Confira o WhatsApp com DDD.'; bad = el.whats; }
    else if (!el.aceite.checked) { err = 'Precisamos do seu aceite para mandar a obra às locadoras.'; bad = el.aceite; }
    var box = $('[data-esc-erro]'); box.hidden = !err; box.textContent = err;
    if (bad) { if (bad !== el.aceite && bad.name !== 'loc') bad.setAttribute('aria-invalid', 'true'); bad.focus(); return; }
    var p = E.pedir({ cidade: obra.cidade, bairro: obra.bairro, tipo: obra.tipo, qtd: obra.qtd, dias: obra.dias, inicio: obra.inicio, nome: el.nome.value.trim(), whats: 'final ' + el.whats.value.replace(/\D/g, '').slice(-4), fonte: el.fonte.value, locs: locs });
    fe.hidden = true;
    var f = $('[data-feito]');
    f.innerHTML = '<p class="mono">' + p.id + '</p><h3>Pedido enviado a ' + locs.length + (locs.length === 1 ? ' locadora.' : ' locadoras.') + '</h3><p>' + locs.map(function (id) { return esc(E.loc(id).nome); }).join(', ') + ' vão responder no seu WhatsApp. Acompanhe as respostas pelo código.</p>' +
      '<div class="acoes"><a class="btn" href="#acompanhar" data-ver="' + p.id + '">Acompanhar este pedido</a><button type="button" class="btn btn--sec" data-novo>Fazer outro pedido</button></div>';
    f.hidden = false; f.focus();
    fe.reset();
  });

  /* ---------- acompanhar ---------- */
  function rastrear(cod) {
    var p = E.buscar(cod), out = $('[data-rastreio]');
    if (!p) { out.innerHTML = '<p class="erro">Nenhum pedido com esse código. Confira na mensagem do WhatsApp.</p>'; return; }
    var t = E.TIPOS[p.obra.tipo], fechou = p.envios.some(function (e) { return e.status === 'fechado'; });
    out.innerHTML = '<p class="mono">' + p.id + ' · ' + E.dataBr(p.ts) + '</p><h3>' + t.nome + ' · ' + p.obra.qtd + ' ' + t.un + ' · ' + p.obra.dias + ' dias</h3><p class="dica">' + esc(p.obra.bairro) + ', ' + esc(p.obra.cidade) + ' · começa em ' + E.dataBr(p.obra.inicio) + '</p>' +
      '<ul class="resps">' + p.envios.map(function (e) {
        var l = E.loc(e.loc);
        return '<li class="resp resp--' + e.status + '"><div><b>' + esc(l.nome) + '</b><span class="st st--' + e.status + '">' + E.ST[e.status] + '</span></div>' +
          (e.status === 'cotado' || e.status === 'fechado' ? '<p class="resp__valor">' + E.brl(e.valor) + ' <small>pelo período, com entrega</small></p>' : '') +
          (e.status === 'recusado' ? '<p class="dica">' + esc(e.motivo) + '</p>' : '') + (e.status === 'enviado' ? '<p class="dica">Ainda não abriu o pedido.</p>' : '') + (e.status === 'visto' ? '<p class="dica">Abriu o pedido e ainda não cotou.</p>' : '') +
          (e.status === 'cotado' && !fechou ? '<button type="button" class="btn btn--sm" data-fechar="' + p.id + '|' + e.loc + '">Fechei com esta</button>' : '') + '</li>';
      }).join('') + '</ul>' + (fechou ? '<p class="dica">Obrigado por avisar. Isso ajuda a mostrar primeiro quem realmente atende bem.</p>' : '');
  }
  $('[data-busca]').addEventListener('submit', function (e) { e.preventDefault(); rastrear(e.target.elements.cod.value); });

  /* ---------- lista de locadoras ---------- */
  function locadoras() {
    var d = E.db();
    $('[data-locs]').innerHTML = d.locadoras.filter(function (l) { return l.ativa; }).map(function (l) { return { l: l, resp: E.respostaMedia(l.id, d) }; })
      .sort(function (a, b) { return (b.l.patrocinio - a.l.patrocinio) || ((a.resp == null ? 99 : a.resp) - (b.resp == null ? 99 : b.resp)); })
      .map(function (x) { return cartaoLoc(x, false); }).join('');
    var n = d.locadoras.filter(function (l) { return l.ativa; }).length;
    var mes = d.pedidos.filter(function (p) { return p.ts >= Date.now() - 30 * E.DIA; }).length;
    $('[data-fatos]').innerHTML = '<li><b>' + n + ' locadoras</b><span>em 5 cidades</span></li><li><b>' + mes + ' obras</b><span>pediram cotação nos últimos 30 dias</span></li><li><b>Grátis</b><span>para quem pede cotação</span></li>';
  }

  document.addEventListener('click', function (e) {
    var b;
    if ((b = e.target.closest('[data-ver]'))) { var c = b.getAttribute('data-ver'); $('[data-busca]').elements.cod.value = c; rastrear(c); return; }
    if (e.target.closest('[data-novo]')) { $('#escolher').hidden = true; $('#cotar').scrollIntoView({ behavior: 'smooth' }); fo.elements.bairro.focus({ preventScroll: true }); return; }
    if ((b = e.target.closest('[data-fechar]'))) { var pl = b.getAttribute('data-fechar').split('|'); E.responder(pl[0], pl[1], 'fechado'); rastrear(pl[0]); aviso('Registrado: obra fechada com ' + E.loc(pl[1]).nome + '.'); }
  });

  var tEl = document.createElement('div'); tEl.className = 'toast'; tEl.setAttribute('role', 'status'); document.body.appendChild(tEl);
  var tT;
  function aviso(m) { tEl.textContent = m; tEl.classList.add('on'); clearTimeout(tT); tT = setTimeout(function () { tEl.classList.remove('on'); }, 3200); }

  E.aoMudar(function () { locadoras(); var c = $('[data-busca]').elements.cod.value; if (c && E.buscar(c)) rastrear(c); });
  locadoras();
})();
