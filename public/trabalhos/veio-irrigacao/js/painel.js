/* VEIO: painel do distribuidor (pedidos, correção de SKU, separação, estoque) */
(function () {
  'use strict';
  var V = window.VEIO;
  var $ = function (s) { return document.querySelector(s); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function quando(ts) { var d = new Date(ts); return d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }) + ' ' + d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }); }

  var aba = 'abertos', sel = null, vistos = null;
  var ABAS = [['abertos', 'Em aberto'], ['revisao', 'Revisão técnica'], ['separacao', 'Em separação'], ['enviado', 'Enviados']];
  var PROX = { novo: ['separacao', 'Mandar para separação'], revisao: ['separacao', 'Diâmetro confirmado, separar'], separacao: ['enviado', 'Marcar como enviado'] };

  function filtra(d) { return d.pedidos.filter(function (p) { return aba === 'abertos' ? (p.status === 'novo' || p.status === 'revisao') : p.status === aba; }); }

  function numeros(d) {
    var tot = d.pedidos.length, sem = d.pedidos.filter(function (p) { return !p.correcoes.length; }).length;
    var abertos = d.pedidos.filter(function (p) { return p.status === 'novo' || p.status === 'revisao'; });
    var semEst = V.SKUS.filter(function (p) { return p.estoque <= 0; }).length;
    $('[data-numeros]').innerHTML = [
      ['Pedidos sem correção de SKU', Math.round(sem / tot * 100) + '%', sem + ' de ' + tot + ' (meta: subir todo mês)'],
      ['Em aberto', String(abertos.length), V.brl(abertos.reduce(function (s, p) { return s + p.total; }, 0))],
      ['Revisão técnica', String(d.pedidos.filter(function (p) { return p.status === 'revisao'; }).length), 'diâmetro fora da lista'],
      ['Sem estoque', String(semEst), semEst === 1 ? 'código zerado' : 'códigos zerados']
    ].map(function (n) { return '<div class="numero"><p>' + n[0] + '</p><b>' + n[1] + '</b><small>' + n[2] + '</small></div>'; }).join('');
  }

  function lista(d) {
    $('[data-abas]').innerHTML = ABAS.map(function (a) {
      var n = d.pedidos.filter(function (p) { return a[0] === 'abertos' ? (p.status === 'novo' || p.status === 'revisao') : p.status === a[0]; }).length;
      return '<button type="button" data-aba="' + a[0] + '" aria-pressed="' + (a[0] === aba) + '">' + a[1] + ' <span>' + n + '</span></button>';
    }).join('');
    var ps = filtra(d);
    if (!sel || !d.pedidos.some(function (p) { return p.id === sel; })) sel = (ps[0] || d.pedidos[0]).id;
    $('[data-peds]').innerHTML = ps.map(function (p) {
      return '<li><button type="button" class="ped" data-ped="' + p.id + '" aria-pressed="' + (p.id === sel) + '"><span class="ped__l1"><b>' + p.id + '</b><span class="st st--' + p.status + '">' + V.STATUS[p.status] + '</span></span>' +
        '<span class="ped__l2">' + esc(p.lista) + '</span><span class="ped__l3">' + quando(p.criado) + ' · ' + p.itens.length + ' itens · <b>' + V.brl(p.total) + '</b>' + (p.correcoes.length ? ' · SKU corrigido' : '') + '</span></button></li>';
    }).join('') || '<li class="vazio">Nenhum pedido aqui.</li>';
  }

  function detalhe(d) {
    var p = d.pedidos.filter(function (x) { return x.id === sel; })[0];
    if (!p) { $('[data-det]').innerHTML = ''; return; }
    $('[data-det-tit]').textContent = p.id + ' · ' + V.STATUS[p.status];
    $('[data-det-sub]').textContent = p.loja + ' · ' + p.lista;
    var podeCorrigir = p.status === 'novo' || p.status === 'revisao';
    var html = (p.avisos.length ? '<ul class="alertas">' + p.avisos.map(function (a) { return '<li>' + esc(a) + '</li>'; }).join('') + '</ul>' : '') +
      (p.obs ? '<p class="obs"><b>Observação da loja:</b> ' + esc(p.obs) + '</p>' : '') +
      '<table class="tabela tabela--itens"><thead><tr><th>Código</th><th>Peça</th><th>Qtd.</th><th>Subtotal</th>' + (podeCorrigir ? '<th><span class="sr">Corrigir</span></th>' : '') + '</tr></thead><tbody>' +
      p.itens.map(function (it) {
        var s = V.porSku(it.sku), alt = V.SKUS.filter(function (o) { return o.cat === s.cat && o.sku !== s.sku && (s.encaixe ? o.encaixe === s.encaixe : true); });
        var falta = s.estoque < it.qtd && p.status !== 'enviado' && p.status !== 'separacao';
        return '<tr><td class="mono">' + s.sku + '</td><td>' + esc(s.nome) + (falta ? '<br><small class="falta">Estoque: ' + s.estoque + '</small>' : '') + '</td><td>' + it.qtd + '</td><td>' + V.brl(s.preco * it.qtd) + '</td>' +
          (podeCorrigir ? '<td>' + (alt.length ? '<label class="sr" for="tr-' + s.sku + '">Trocar ' + s.sku + ' por</label><select id="tr-' + s.sku + '" data-trocar="' + s.sku + '"><option value="">Trocar por…</option>' + alt.map(function (o) { return '<option value="' + o.sku + '">' + o.sku + ' (' + o.diam + ' mm)</option>'; }).join('') + '</select>' : '') + '</td>' : '') + '</tr>';
      }).join('') + '</tbody><tfoot><tr><td colspan="3">Total</td><td colspan="' + (podeCorrigir ? 2 : 1) + '"><b>' + V.brl(p.total) + '</b></td></tr></tfoot></table>' +
      (PROX[p.status] ? '<div class="acoes"><button type="button" class="btn" data-avancar="' + p.id + '">' + PROX[p.status][1] + '</button></div>' : '') +
      '<h3 class="det-h3">Histórico</h3><ol class="hist">' + p.hist.slice().reverse().map(function (h) { return '<li><span>' + quando(h.ts) + '</span> ' + esc(h.txt) + '</li>'; }).join('') + '</ol>';
    $('[data-det]').innerHTML = html;
  }

  function estoque() {
    $('[data-estoque]').innerHTML = '<thead><tr><th>Código</th><th>Peça</th><th>Pacote</th><th>Preço</th><th>Estoque</th></tr></thead><tbody>' + V.SKUS.map(function (s) {
      return '<tr class="' + (s.estoque <= 0 ? 'zerado' : '') + '"><td class="mono">' + s.sku + '</td><td>' + esc(s.nome) + '</td><td>' + s.emb + '</td><td>' + V.brl(s.preco) + '</td><td><label class="sr" for="e-' + s.sku + '">Estoque de ' + s.sku + '</label><input id="e-' + s.sku + '" type="number" min="0" inputmode="numeric" value="' + s.estoque + '" data-est="' + s.sku + '"></td></tr>';
    }).join('') + '</tbody>';
  }

  function tudo() {
    var d = V.db();
    if (vistos) d.pedidos.forEach(function (p) { if (!vistos[p.id]) aviso('Pedido novo: ' + p.id + ' · ' + V.brl(p.total)); });
    vistos = {}; d.pedidos.forEach(function (p) { vistos[p.id] = 1; });
    numeros(d); lista(d); detalhe(d);
    if (!document.activeElement || !document.activeElement.hasAttribute('data-est')) estoque();
  }

  document.addEventListener('click', function (e) {
    var b;
    if ((b = e.target.closest('[data-aba]'))) { aba = b.getAttribute('data-aba'); sel = null; tudo(); return; }
    if ((b = e.target.closest('[data-ped]'))) { sel = b.getAttribute('data-ped'); tudo(); if (innerWidth < 1000) $('[data-det-bloco]').scrollIntoView({ behavior: 'smooth' }); return; }
    if ((b = e.target.closest('[data-avancar]'))) {
      var p = V.db().pedidos.filter(function (x) { return x.id === b.getAttribute('data-avancar'); })[0], prox = PROX[p.status][0];
      V.atualizarPedido(p.id, { status: prox }, prox === 'separacao' ? 'Liberado para separação' + (p.status === 'revisao' ? ' após conferência técnica' : '') : 'Carga enviada à loja');
      aviso(p.id + ': ' + V.STATUS[prox].toLowerCase() + '.'); return;
    }
    if (e.target.closest('[data-restaurar]')) { V.restaurar(); vistos = null; sel = null; aba = 'abertos'; tudo(); aviso('Demonstração restaurada.'); }
  });
  document.addEventListener('change', function (e) {
    var t = e.target;
    if (t.matches('[data-trocar]') && t.value) { V.trocarSku(sel, t.getAttribute('data-trocar'), t.value); aviso('SKU corrigido. O pedido conta como "com correção".'); return; }
    if (t.matches('[data-est]')) { V.ajustarEstoque(t.getAttribute('data-est'), +t.value || 0); t.blur(); aviso('Estoque de ' + t.getAttribute('data-est') + ' atualizado.'); }
  });

  var tEl = document.createElement('div'); tEl.className = 'toast'; tEl.setAttribute('role', 'status'); document.body.appendChild(tEl);
  var tT;
  function aviso(m) { tEl.textContent = m; tEl.classList.add('on'); clearTimeout(tT); tT = setTimeout(function () { tEl.classList.remove('on'); }, 3600); }

  V.aoMudar(tudo);
  tudo();
})();
