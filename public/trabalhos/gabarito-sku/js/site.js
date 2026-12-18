/* GABARITO: página de venda */
(function () {
  'use strict';
  var G = window.GABARITO;
  var $ = function (s) { return document.querySelector(s); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function render() {
    var ls = G.lerCsv(G.CSV_EXEMPLO).linhas, r = G.validarLote([ls[0], ls[6], ls[1]]);
    $('[data-hero]').innerHTML = '<p class="ad__topo"><span>Metalfix Fixadores · 3 linhas</span><span class="mono">LT-8801</span></p>' + r.linhas.map(function (x) {
      var o = x.orig, f = x.final || o, mud = function (k) { return String(o[k]) !== String(f[k]); };
      return '<div class="ad__linha ad__linha--' + x.depois + '"><p class="ad__sku"><b class="mono">' + esc(o.sku) + '</b> ' + esc(o.descricao) + '</p>' +
        '<p class="ad__campos">' + ['unidade', 'preco', 'ncm'].map(function (k) { return '<span' + (mud(k) ? ' class="mud"' : '') + '><small>' + k + '</small> ' + (mud(k) ? '<s>' + esc(o[k]) + '</s> ' : '') + esc(f[k]) + '</span>'; }).join('') + '</p>' +
        '<p class="ad__achado">' + esc((x.achados.filter(function (a) { return a.nivel !== 'auto'; })[0] || x.achados[0] || { txt: 'Sem problema' }).txt) + '</p></div>';
    }).join('');
    var i = G.indicador();
    $('[data-fatos]').innerHTML = '<li><b>' + Math.round(i.antes * 100) + '% → ' + Math.round(i.depois * 100) + '%</b><span>linhas válidas antes e depois, ' + i.lotes + ' lotes da demonstração</span></li><li><b>' + Math.round(i.cache * 100) + '%</b><span>das linhas vieram do cache, sem custo</span></li>';
  }
  var f = $('[data-teste]');
  f.addEventListener('submit', function (e) {
    e.preventDefault();
    var el = f.elements, err = '', bad = null;
    [el.empresa, el.nome, el.email].forEach(function (x) { x.removeAttribute('aria-invalid'); });
    if (el.empresa.value.trim().length < 2) { err = 'Escreva o nome da empresa.'; bad = el.empresa; }
    else if (el.nome.value.trim().length < 2) { err = 'Escreva seu nome.'; bad = el.nome; }
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(el.email.value.trim())) { err = 'Confira o e-mail.'; bad = el.email; }
    else if (!el.aceite.checked) { err = 'Precisamos do seu aceite para enviar a chave.'; bad = el.aceite; }
    var box = $('[data-erro]'); box.hidden = !err; box.textContent = err;
    if (bad) { if (bad !== el.aceite) bad.setAttribute('aria-invalid', 'true'); bad.focus(); return; }
    var p = G.pedirTeste({ empresa: el.empresa.value.trim(), nome: el.nome.value.trim(), email: el.email.value.trim() });
    [].forEach.call(f.querySelectorAll('.campo, .aceite, button, h3'), function (x) { x.hidden = true; });
    var ok = $('[data-ok]');
    ok.innerHTML = '<p class="mono">' + p.id + '</p><h3>Pedido recebido.</h3><p>A chave de teste, com cota de 2.000 linhas, vai para ' + esc(p.email) + ' em até 1 dia útil. Enquanto isso, o painel de demonstração está aberto.</p><a class="btn btn--sec" href="app.html">Abrir o painel</a>';
    ok.hidden = false; ok.focus();
  });
  G.aoMudar(render);
  render();
})();
