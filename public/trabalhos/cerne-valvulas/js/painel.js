/* CERNE: painel de exportação (amostras por mercado, fichas por idioma, pedidos, glossário) */
(function () {
  'use strict';
  var C = window.CERNE;
  var $ = function (s) { return document.querySelector(s); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function hora(ts) { var d = new Date(ts); return d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }) + ' ' + d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }); }
  function pais(k) { return C.PAISES[k] ? C.PAISES[k].pt : k; }
  var filtro = 'todos', sel = null;
  var PROX = { nova: ['enviada'], enviada: ['teste', 'perdida'], teste: ['pedido', 'perdida'] };
  var ROT = { enviada: 'Marcar amostra enviada', teste: 'Cliente está testando', pedido: 'Virou pedido', perdida: 'Marcar como perdida' };

  function numeros(d) {
    var ano = d.amostras.filter(function (a) { return a.ts >= Date.now() - 365 * C.DIA; });
    var fech = ano.filter(function (a) { return a.status === 'pedido' || a.status === 'perdida'; }), ped = ano.filter(function (a) { return a.status === 'pedido'; });
    var mp = C.porPais(365)[0], novas = d.amostras.filter(function (a) { return a.status === 'nova'; }).length, pend = C.termosPendentes();
    $('[data-numeros]').innerHTML =
      '<div class="numero numero--destaque"><p>Mercado com mais amostras</p><b>' + (mp ? esc(pais(mp.pais)) : '–') + '</b><small>' + (mp ? mp.total + ' de ' + ano.length + ' amostras em 12 meses' : '') + '</small></div>' +
      '<div class="numero"><p>Amostras que viraram pedido</p><b>' + (fech.length ? Math.round(ped.length / fech.length * 100) + '%' : '–') + '</b><small>' + ped.length + ' de ' + fech.length + ' já decididas</small></div>' +
      '<div class="numero' + (novas ? ' numero--alerta' : '') + '"><p>Pedidos novos</p><b>' + novas + '</b><small>aguardando o representante</small></div>' +
      '<div class="numero' + (pend ? ' numero--alerta' : '') + '"><p>Termos para a engenharia</p><b>' + pend + '</b><small>' + (pend ? 'aparecem marcados nas fichas' : 'glossário todo aprovado') + '</small></div>';
  }
  function mercados() {
    var ps = C.porPais(365), max = Math.max.apply(null, ps.map(function (x) { return x.total; }).concat([1]));
    $('[data-mercados]').innerHTML = ps.map(function (x) {
      return '<li><span class="barras__rot">' + esc(pais(x.pais)) + '</span><span class="barras__trilho" role="img" aria-label="' + esc(pais(x.pais)) + ': ' + x.total + ' amostras, ' + x.pedido + ' viraram pedido"><span class="barras__bar" style="width:' + (x.total / max * 100) + '%"><span class="barras__ped" style="width:' + (x.pedido / x.total * 100) + '%"></span></span></span><b>' + x.total + '</b></li>';
    }).join('') || '<li class="dica">Nenhuma amostra ainda.</li>';
  }
  function downloads(d) {
    var c = C.downloadsPorIdioma(90), max = Math.max(c.pt, c.en, c.es, 1);
    $('[data-downloads]').innerHTML = Object.keys(C.IDIOMAS).map(function (l) {
      return '<li><span class="barras__rot">' + C.IDIOMAS[l] + '</span><span class="barras__trilho" role="img" aria-label="' + C.IDIOMAS[l] + ': ' + c[l] + ' fichas"><span class="barras__bar barras__bar--aco" style="width:' + (c[l] / max * 100) + '%"></span></span><b>' + c[l] + '</b></li>';
    }).join('');
    $('[data-terr]').innerHTML = C.TERRITORIOS.map(function (t) {
      var n = d.amostras.filter(function (a) { return t.paises.indexOf(a.pais) >= 0 && a.status === 'nova'; }).length;
      return '<li><b>' + esc(t.nome.pt) + '</b> · ' + esc(t.rep) + '<br><small class="dica">' + t.paises.map(pais).join(', ') + '</small>' + (n ? ' <span class="st st--nova">' + n + (n === 1 ? ' novo' : ' novos') + '</span>' : '') + '</li>';
    }).join('');
  }
  function lista(d) {
    var c = { todos: d.amostras.length }; Object.keys(C.STATUS).forEach(function (k) { c[k] = d.amostras.filter(function (a) { return a.status === k; }).length; });
    $('[data-abas]').innerHTML = [['todos', 'Todos']].concat(Object.keys(C.STATUS).map(function (k) { return [k, C.STATUS[k]]; })).map(function (a) {
      return '<button type="button" data-aba="' + a[0] + '" aria-pressed="' + (filtro === a[0]) + '">' + a[1] + ' <span>' + c[a[0]] + '</span></button>';
    }).join('');
    $('[data-amostras]').innerHTML = d.amostras.filter(function (a) { return filtro === 'todos' || a.status === filtro; }).map(function (a) {
      return '<li><button type="button" class="ped" data-am="' + a.id + '" aria-pressed="' + (sel === a.id) + '"><span class="ped__l1"><b>' + a.id + ' · ' + esc(pais(a.pais)) + '</b><span class="st st--' + a.status + '">' + C.STATUS[a.status] + '</span></span>' +
        '<span class="ped__l2">' + esc(a.empresa) + '</span><span class="ped__l3">' + C.dataBr(a.ts) + ' · ' + C.produto(a.p).cod + ' · ' + a.qtd + ' peças · site em ' + a.lang.toUpperCase() + '</span></button></li>';
    }).join('') || '<li class="dica">Nenhum pedido neste filtro.</li>';
  }
  function detalhe(d) {
    var a = d.amostras.filter(function (x) { return x.id === sel; })[0];
    if (!a) { $('[data-det-tit]').textContent = 'Pedido'; $('[data-det-sub]').textContent = ''; $('[data-det]').innerHTML = '<p class="dica">Escolha um pedido na lista.</p>'; return; }
    var p = C.produto(a.p), t = C.territorio(a.pais);
    $('[data-det-tit]').textContent = a.id + ' · ' + a.empresa;
    $('[data-det-sub]').textContent = C.STATUS[a.status];
    var h = '<dl class="dados"><div><dt>Contato</dt><dd>' + esc(a.contato) + '</dd></div><div><dt>E-mail</dt><dd>' + esc(a.email) + '</dd></div><div><dt>País</dt><dd>' + esc(pais(a.pais)) + '</dd></div>' +
      '<div><dt>Produto</dt><dd>' + p.cod + ' · ' + esc(p.nome.pt) + '</dd></div><div><dt>Quantidade</dt><dd>' + a.qtd + ' peças</dd></div><div><dt>Idioma do site</dt><dd>' + C.IDIOMAS[a.lang] + '</dd></div>' +
      '<div class="dados__largo"><dt>Aplicação</dt><dd>' + esc(a.uso || 'não informada') + '</dd></div><div class="dados__largo"><dt>Representante</dt><dd>' + esc(a.rep) + (t ? ' · ' + esc(t.nome.pt) : '') + '</dd></div></dl>';
    var nx = PROX[a.status] || [];
    if (nx.length) h += '<div class="acoes">' + nx.map(function (s, i) { return '<button type="button" class="btn btn--sm' + (i ? ' btn--sec' : '') + '" data-mover="' + s + '">' + ROT[s] + '</button>'; }).join('') + '</div>';
    h += '<h3 class="det-h3">Histórico</h3><ul class="hist">' + a.hist.slice().reverse().map(function (x) { return '<li><span>' + hora(x.ts) + '</span>' + esc(x.txt) + '</li>'; }).join('') + '</ul>';
    $('[data-det]').innerHTML = h;
  }
  function glossario(d) {
    var ks = Object.keys(d.gloss).sort(function (a, b) {
      var pa = d.gloss[a].en[1] !== 'ok' || d.gloss[a].es[1] !== 'ok', pb = d.gloss[b].en[1] !== 'ok' || d.gloss[b].es[1] !== 'ok';
      return (pb - pa) || d.gloss[a].pt.localeCompare(d.gloss[b].pt, 'pt');
    });
    $('[data-gloss]').innerHTML = '<thead><tr><th>Português</th><th>English</th><th>Español</th></tr></thead><tbody>' + ks.map(function (k) {
      var g = d.gloss[k];
      return '<tr><td><b>' + esc(g.pt) + '</b></td>' + ['en', 'es'].map(function (l) {
        var ok = g[l][1] === 'ok';
        return '<td class="' + (ok ? '' : 'gl-pend') + '">' + (ok ? esc(g[l][0]) + ' <span class="ok-mark" aria-label="aprovado">✓</span>'
          : '<form class="gl-form" data-gl="' + k + '|' + l + '"><label class="sr" for="g-' + k + '-' + l + '">' + esc(g.pt) + ' em ' + C.IDIOMAS[l] + '</label><input id="g-' + k + '-' + l + '" value="' + esc(g[l][0]) + '"><button class="btn btn--sm">Aprovar</button></form><small>proposta aguardando a engenharia</small>') + '</td>';
      }).join('') + '</tr>';
    }).join('') + '</tbody>';
    $('[data-log]').innerHTML = d.log.slice(0, 5).map(function (l) { return '<li><span>' + hora(l.ts) + '</span>' + esc(l.txt) + '</li>'; }).join('') || '<li class="dica">Nada ainda.</li>';
  }
  function render() { var d = C.db(); numeros(d); mercados(); downloads(d); lista(d); detalhe(d); glossario(d); }

  document.addEventListener('submit', function (e) {
    if (!e.target.matches('[data-gl]')) return;
    e.preventDefault();
    var kl = e.target.getAttribute('data-gl').split('|'), v = e.target.querySelector('input').value.trim();
    if (!v) { e.target.querySelector('input').focus(); return; }
    C.aprovarTermo(kl[0], kl[1], v); aviso('Termo aprovado. As fichas em ' + C.IDIOMAS[kl[1]] + ' já mostram "' + v + '".');
  });
  document.addEventListener('click', function (e) {
    var b;
    if ((b = e.target.closest('[data-aba]'))) { filtro = b.getAttribute('data-aba'); render(); return; }
    if ((b = e.target.closest('[data-am]'))) { sel = b.getAttribute('data-am'); render(); if (innerWidth < 1000) $('[data-det-tit]').scrollIntoView({ behavior: 'smooth' }); return; }
    if ((b = e.target.closest('[data-mover]'))) { var s = b.getAttribute('data-mover'); C.atualizarAmostra(sel, s); aviso(sel + ': ' + C.STATUS[s].toLowerCase() + '.'); return; }
    if (e.target.closest('[data-restaurar]')) { C.restaurar(); sel = null; filtro = 'todos'; aviso('Demonstração restaurada.'); }
  });

  var tEl = document.createElement('div'); tEl.className = 'toast'; tEl.setAttribute('role', 'status'); document.body.appendChild(tEl);
  var tT;
  function aviso(m) { tEl.textContent = m; tEl.classList.add('on'); clearTimeout(tT); tT = setTimeout(function () { tEl.classList.remove('on'); }, 3500); }

  C.aoMudar(render);
  render();
})();
