/* ISOTERMA: painel da operação */
(function () {
  'use strict';
  var I = window.ISOTERMA, U = window.ISOTERMA_UI, esc = U.esc;
  var $ = function (s) { return document.querySelector(s); };
  var view = 'triagem', filtro = 'novo', sel = null, apl = null;
  var ST = { novo: 'Novo', aprovado: 'Aguardando aplicador', enviado: 'Enviado', aceito: 'Aceito', recusado: 'Recusado', fechado: 'Fechado', perdido: 'Perdido', descartado: 'Descartado', revogado: 'Autorização cancelada' };
  function pct(x) { return Math.round(x * 100) + '%'; }
  function ped(id) { return I.db().pedidos.filter(function (p) { return p.id === id; })[0]; }

  function numeros() {
    var d = I.db(), r = I.resultado(), env = r.reduce(function (s, x) { return s + x.enviados; }, 0), ace = r.reduce(function (s, x) { return s + x.aceitos; }, 0);
    $('[data-numeros]').innerHTML =
      '<div class="numero numero--destaque"><p>Pedidos aceitos pelos aplicadores</p><b>' + ace + ' de ' + env + '</b><small>' + pct(env ? ace / env : 0) + ' dos enviados</small></div>' +
      '<div class="numero"><p>Margem nas obras fechadas</p><b>' + I.brl0(r.reduce(function (s, x) { return s + x.margem; }, 0)) + '</b><small>informada pelos aplicadores</small></div>' +
      '<div class="numero"><p>Na triagem</p><b>' + d.pedidos.filter(function (p) { return p.status === 'novo'; }).length + '</b><small>pedidos novos</small></div>' +
      '<div class="numero"><p>Esperando aplicador</p><b>' + d.pedidos.filter(function (p) { return p.status === 'aprovado'; }).length + '</b><small>em território disponível</small></div>';
  }

  function triagem() {
    var d = I.db(), F = [['novo', 'Novos'], ['aprovado', 'Esperando aplicador'], ['descartado', 'Descartados'], ['todos', 'Todos']];
    $('[data-chips]').innerHTML = F.map(function (c) { var n = c[0] === 'todos' ? d.pedidos.length : d.pedidos.filter(function (p) { return p.status === c[0]; }).length; return '<button type="button" data-filtro="' + c[0] + '" aria-pressed="' + (filtro === c[0]) + '">' + c[1] + ' <span>' + n + '</span></button>'; }).join('');
    var lista = d.pedidos.filter(function (p) { return filtro === 'todos' || p.status === filtro; });
    if (!sel || !lista.some(function (p) { return p.id === sel; })) sel = lista[0] ? lista[0].id : null;
    $('[data-fila]').innerHTML = lista.map(function (p) {
      var n = I.nota(p);
      return '<li><button type="button" class="fila__it' + (p.id === sel ? ' on' : '') + '" data-sel="' + p.id + '" aria-pressed="' + (p.id === sel) + '"><span class="fila__a"><span class="mono">' + p.id + '</span><b>' + esc(p.empresa || p.nome) + '</b><span class="dica">' + esc(p.cidade) + ' · ' + p.area + ' m² · ' + I.dataBr(p.ts) + '</span></span>' +
        (p.status === 'novo' ? '<span class="faixa faixa--' + n.faixa + '">' + n.pts + ' pts</span>' : '<span class="st st--' + p.status + '">' + ST[p.status] + '</span>') + '</button></li>';
    }).join('') || '<li class="dica">Nada nesta lista.</li>';
    detalhe();
  }
  function detalhe() {
    var box = $('[data-det]'), p = sel && ped(sel);
    if (!p) { box.innerHTML = '<p class="dica">Escolha um pedido.</p>'; return; }
    if (p.status === 'revogado') { box.innerHTML = '<div class="bloco__topo"><h2>' + p.id + '</h2><p>Autorização cancelada pelo titular em ' + I.horaBr(p.revogadoTs) + '. Dados pessoais apagados; o pedido não pode ser enviado.</p></div>'; return; }
    var n = I.nota(p), dup = I.duplicado(p), t = I.terr(p.territorio), pl = I.db().planos[p.territorio], c = pl ? I.cotaMes(p.territorio) : null;
    var h = U.cartao(p, { dup: dup }) +
      '<div class="nota"><h3>Critérios de crédito</h3><ul>' + n.itens.map(function (x) { return '<li><span>' + esc(x.txt) + '</span><b class="' + (x.pts < 0 ? 'neg' : '') + '">' + (x.pts > 0 ? '+' : '') + x.pts + '</b></li>'; }).join('') + '<li class="nota__tot"><span>Total</span><b>' + n.pts + ' pts</b></li></ul></div>' +
      (p.obs ? '<p class="obs">"' + esc(p.obs) + '"</p>' : '') +
      '<dl class="dl"><div><dt>Contato</dt><dd>' + esc(p.nome) + ' · ' + esc(p.email) + ' · telefone com final ' + esc(p.telFinal) + '</dd></div>' +
      '<div><dt>Território</dt><dd>' + esc(t.nome) + (pl ? ' · ' + esc(pl.aplicador) + ' · cota ' + c.usados + ' de ' + c.limite + ' no mês' : ' · sem aplicador') + '</dd></div>' +
      '<div><dt>Autorização</dt><dd>' + esc(I.AUTORIZACAO.texto) + ' <span class="dica">(' + p.autorizacao.versao + ', ' + esc(p.autorizacao.canal) + ', ' + I.horaBr(p.autorizacao.ts) + ')</span></dd></div></dl>';
    if (p.status === 'novo') {
      h += '<div class="acoes-det"><button type="button" class="btn btn--sm" data-enviar="' + p.id + '">' + (pl ? 'Enviar a ' + esc(pl.aplicador) : 'Aprovar e guardar') + '</button></div>' +
        '<div class="desc"><label class="campo"><span>Descartar por</span><select data-motivo><option value="">Escolha o motivo</option>' + (dup ? '<option value="dup">Duplicado de ' + dup + '</option>' : '') + I.MOTIVOS_DESC.map(function (m) { return '<option>' + esc(m) + '</option>'; }).join('') + '</select></label><button type="button" class="btn btn--sm btn--sec" data-descartar="' + p.id + '">Descartar</button></div>' +
        '<p class="erro" data-erro-det hidden></p>';
    } else {
      h += '<p class="situacao"><span class="st st--' + p.status + '">' + ST[p.status] + '</span> ' + (p.motivo ? esc(p.motivo) : '') + (p.aplicador ? ' · ' + esc(p.aplicador) : '') + (p.valor ? ' · ' + I.brl0(p.valor) + ', margem ' + p.margem + '%' : '') + '</p>';
    }
    h += '<button type="button" class="link link--erro" data-revogar="' + p.id + '">Cancelar autorização a pedido do cliente</button>';
    box.innerHTML = h;
  }

  function territorios() {
    var r = I.resultado();
    $('[data-terrs]').innerHTML = r.map(function (x) {
      if (!x.plano) return '<li class="bloco terr-ap terr-ap--livre"><div class="bloco__topo"><h2>' + esc(x.t.nome) + '</h2><p>' + esc(x.t.cidades.join(', ')) + '</p></div><p class="grande"><b>' + x.parados + '</b> pedidos aprovados esperando</p>' +
        '<form class="vender" data-vender="' + x.t.id + '" novalidate><label class="campo"><span>Vender o território para</span><input name="aplicador" placeholder="Nome da empresa aplicadora"></label><p class="erro" hidden></p><button class="btn btn--sm">Ativar plano e enviar os pedidos</button></form></li>';
      var c = I.cotaMes(x.t.id), p = c.usados / c.limite;
      return '<li class="bloco terr-ap"><div class="bloco__topo"><h2>' + esc(x.t.nome) + '</h2><p>' + esc(x.plano.aplicador) + ' · desde ' + I.dataBr(x.plano.desde) + '</p></div>' +
        '<p class="dica">Cota do mês: ' + c.usados + ' de ' + c.limite + ' pedidos' + (x.plano.extra ? ' (' + x.plano.extra + ' extras)' : '') + '</p><span class="barra"><span' + (p >= .8 ? ' class="quente"' : '') + ' style="width:' + Math.round(Math.min(1, p) * 100) + '%"></span></span>' +
        '<p class="terr-ap__num"><span><b>' + x.aceitos + '</b> ' + (x.aceitos === 1 ? 'aceito' : 'aceitos') + '</span><span><b>' + pct(x.taxa) + '</b> de aceite</span><span><b>' + I.brl0(x.margem) + '</b> de margem</span></p>' +
        '<button type="button" class="btn btn--sm btn--sec" data-extra="' + x.t.id + '">Liberar 2 pedidos extras (R$ 180)</button></li>';
    }).join('');
  }

  function aplicador() {
    var d = I.db(), nomes = Object.keys(d.planos).filter(function (k) { return d.planos[k]; }).map(function (k) { return d.planos[k].aplicador; });
    if (!apl || nomes.indexOf(apl) < 0) apl = nomes[0];
    $('[data-apl]').innerHTML = nomes.map(function (n) { return '<option' + (n === apl ? ' selected' : '') + '>' + esc(n) + '</option>'; }).join('');
    var lista = d.pedidos.filter(function (p) { return p.aplicador === apl; });
    $('[data-caixa]').innerHTML = lista.map(function (p) {
      var acoes = '';
      if (p.status === 'enviado') acoes = '<div class="cx__acoes"><button type="button" class="btn btn--sm" data-aceitar="' + p.id + '">Aceitar e marcar visita</button><label class="campo"><span class="sr">Motivo da recusa</span><select data-mrec="' + p.id + '"><option value="">Motivo da recusa</option>' + I.MOTIVOS_REC.map(function (m) { return '<option>' + esc(m) + '</option>'; }).join('') + '</select></label><button type="button" class="btn btn--sm btn--sec" data-recusar="' + p.id + '">Recusar</button></div>';
      if (p.status === 'aceito') acoes = '<form class="cx__acoes" data-fechar="' + p.id + '" novalidate><label class="campo"><span>Valor fechado (R$)</span><input name="valor" type="number" min="0" inputmode="decimal"></label><label class="campo"><span>Margem (%)</span><input name="margem" type="number" min="1" max="79" inputmode="decimal"></label><button class="btn btn--sm">Registrar fechamento</button><button type="button" class="link" data-perder="' + p.id + '">Cliente desistiu</button></form>';
      return '<li class="cx"><div class="cx__a"><span class="mono">' + p.id + '</span><b>' + esc(p.empresa || p.nome) + '</b><span class="dica">' + esc(I.TIPOS[p.tipo]) + ' · ' + p.area + ' m² · ' + esc(p.cidade) + ' · recebido em ' + I.dataBr(p.enviadoTs) + '</span></div>' +
        '<div class="cx__b"><span class="st st--' + p.status + '">' + ST[p.status] + '</span>' + (p.valor ? '<b>' + I.brl0(p.valor) + ' · ' + p.margem + '%</b>' : '') + (p.creditado ? '<span class="dica">voltou como crédito</span>' : '') + '</div>' + acoes + '<p class="erro" data-erro-cx="' + p.id + '" hidden></p></li>';
    }).join('') || '<li class="dica">Nenhum pedido para este aplicador ainda.</li>';
  }

  function resultado() {
    var r = I.resultado(), d = I.db();
    $('[data-tab]').innerHTML = '<thead><tr><th>Território</th><th>Aplicador</th><th>Recebidos</th><th>Enviados</th><th>Aceitos</th><th>Aceite</th><th>Fechados</th><th>Valor fechado</th><th>Margem</th><th>Custo por aceito</th></tr></thead><tbody>' + r.map(function (x) {
      return '<tr><td><b>' + esc(x.t.nome) + '</b></td><td>' + (x.plano ? esc(x.plano.aplicador) : '<span class="dica">disponível</span>') + '</td><td class="num">' + x.recebidos + '</td><td class="num">' + x.enviados + '</td><td class="num"><b>' + x.aceitos + '</b></td><td class="num">' + pct(x.taxa) + '</td><td class="num">' + x.fechados + '</td><td class="num">' + I.brl0(x.valor) + '</td><td class="num"><b>' + I.brl0(x.margem) + '</b></td><td class="num">' + (x.custoAceito ? I.brl0(x.custoAceito) : '-') + '</td></tr>';
    }).join('') + '</tbody>';
    var m = {}; d.pedidos.forEach(function (p) { if ((p.status === 'descartado' || p.status === 'recusado') && p.motivo) { var k = /^Duplicado/.test(p.motivo) ? 'Duplicado de pedido anterior' : p.motivo; m[k] = (m[k] || 0) + 1; } });
    var tot = Object.keys(m).reduce(function (s, k) { return s + m[k]; }, 0) || 1;
    $('[data-motivos]').innerHTML = Object.keys(m).sort(function (a, b) { return m[b] - m[a]; }).map(function (k) { return '<li><span>' + esc(k) + '</span><span class="barra"><span style="width:' + Math.round(m[k] / tot * 100) + '%"></span></span><b>' + m[k] + '</b></li>'; }).join('');
  }

  function render() {
    numeros();
    document.querySelectorAll('[data-view]').forEach(function (v) { v.hidden = v.getAttribute('data-view') !== view; });
    document.querySelectorAll('.ap-abas [data-ir]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-ir') === view)); });
    if (view === 'triagem') triagem();
    if (view === 'territorios') territorios();
    if (view === 'aplicador') aplicador();
    if (view === 'resultado') resultado();
  }
  function erroDet(m) { var e = $('[data-erro-det]'); if (e) { e.hidden = false; e.textContent = m; } }

  document.addEventListener('click', function (e) {
    var b;
    if ((b = e.target.closest('[data-ir]'))) { view = b.getAttribute('data-ir'); render(); return; }
    if ((b = e.target.closest('[data-filtro]'))) { filtro = b.getAttribute('data-filtro'); sel = null; render(); return; }
    if ((b = e.target.closest('[data-sel]'))) { sel = b.getAttribute('data-sel'); render(); if (window.innerWidth < 1000) $('[data-det]').scrollIntoView({ block: 'start' }); return; }
    if ((b = e.target.closest('[data-enviar]'))) { var r = I.enviar(b.getAttribute('data-enviar')); if (r.erro) { erroDet(r.erro); return; } aviso(r.aviso || b.getAttribute('data-enviar') + ' enviado a ' + r.pedido.aplicador + '.'); return; }
    if ((b = e.target.closest('[data-descartar]'))) { var r2 = I.descartar(b.getAttribute('data-descartar'), $('[data-motivo]').value); if (r2.erro) { erroDet(r2.erro); $('[data-motivo]').focus(); return; } aviso(r2.pedido.id + ' descartado: ' + r2.pedido.motivo.charAt(0).toLowerCase() + r2.pedido.motivo.slice(1) + '.'); return; }
    if ((b = e.target.closest('[data-revogar]'))) { var id = b.getAttribute('data-revogar'); I.revogar(id); aviso('Autorização de ' + id + ' cancelada. Dados pessoais apagados.'); return; }
    if ((b = e.target.closest('[data-extra]'))) { var t = b.getAttribute('data-extra'); I.cotaExtra(t, 2); aviso('2 pedidos extras liberados em ' + I.terr(t).nome + '.'); return; }
    if ((b = e.target.closest('[data-aceitar]'))) { I.aceitar(b.getAttribute('data-aceitar')); aviso('Pedido aceito. Visita a marcar com o cliente.'); return; }
    if ((b = e.target.closest('[data-recusar]'))) {
      var pid = b.getAttribute('data-recusar'), r3 = I.recusar(pid, document.querySelector('[data-mrec="' + pid + '"]').value);
      if (r3.erro) { var ee = document.querySelector('[data-erro-cx="' + pid + '"]'); ee.hidden = false; ee.textContent = r3.erro; return; }
      aviso(r3.creditado ? pid + ' recusado. O pedido voltou como crédito na cota.' : pid + ' recusado.'); return;
    }
    if ((b = e.target.closest('[data-perder]'))) { I.perder(b.getAttribute('data-perder')); aviso('Registrado: cliente desistiu.'); return; }
    if (e.target.closest('[data-restaurar]')) { I.restaurar(); view = 'triagem'; filtro = 'novo'; sel = null; apl = null; render(); aviso('Demonstração restaurada.'); }
  });
  document.addEventListener('change', function (e) { if (e.target.matches('[data-apl]')) { apl = e.target.value; render(); } });
  document.addEventListener('submit', function (e) {
    var f = e.target, id;
    if ((id = f.getAttribute('data-fechar'))) {
      e.preventDefault(); var r = I.fechar(id, f.elements.valor.value, f.elements.margem.value);
      if (r.erro) { var ee = document.querySelector('[data-erro-cx="' + id + '"]'); ee.hidden = false; ee.textContent = r.erro; (f.elements.valor.value ? f.elements.margem : f.elements.valor).focus(); return; }
      aviso('Fechamento de ' + id + ' registrado: ' + I.brl0(r.pedido.valor) + ' com ' + r.pedido.margem + '% de margem.'); return;
    }
    if ((id = f.getAttribute('data-vender'))) {
      e.preventDefault(); var r2 = I.venderTerritorio(id, f.elements.aplicador.value), er = f.querySelector('.erro');
      if (r2.erro) { er.hidden = false; er.textContent = r2.erro; f.elements.aplicador.setAttribute('aria-invalid', 'true'); f.elements.aplicador.focus(); return; }
      aviso('Território ativado. ' + r2.enviados + ' pedidos aprovados foram enviados ao novo aplicador.');
    }
  });

  var tEl = document.createElement('div'); tEl.className = 'toast'; tEl.setAttribute('role', 'status'); document.body.appendChild(tEl);
  var tT;
  function aviso(m) { tEl.textContent = m; tEl.classList.add('on'); clearTimeout(tT); tT = setTimeout(function () { tEl.classList.remove('on'); }, 3800); }

  I.aoMudar(render);
  render();
})();
