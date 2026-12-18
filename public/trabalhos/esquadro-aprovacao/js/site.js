/* ESQUADRO: página de venda */
(function () {
  'use strict';
  var E = window.ESQUADRO, U = window.ESQUADRO_UI;
  var $ = function (s) { return document.querySelector(s); };
  function render() {
    var a = E.ambiente('PR-118', 'cozinha'), u = E.ultima(a), ant = E.versao(a, u.n - 1), mud = E.diff(ant, u), st = E.estado(a);
    $('[data-hero]').innerHTML = '<div class="prancha__topo"><span><b>Família Prado · Cozinha</b> versão ' + u.n + '</span><span class="estado estado--' + st.k + '">' + U.ESTADOS[st.k] + '</span></div>' + U.desenho(u, mud) +
      '<ul class="mudas">' + mud.slice(0, 3).map(function (m) { return '<li>' + U.esc(m.txt) + '</li>'; }).join('') + '</ul>' +
      (a.aprov ? '<p class="prancha__aceite">Aprovada por ' + U.esc(a.aprov.nome) + ' em ' + E.dataBr(a.aprov.ts) + ' · digital ' + a.aprov.digital + '</p>' : '');
    var i = E.indicador();
    $('[data-contas]').innerHTML = '<div><dt>Peças refeitas por versão errada, antes</dt><dd>' + Math.round(i.mediaAntes) + '<small>/mês</small></dd></div>' +
      '<div><dt>Com o ESQUADRO, na oficina de demonstração</dt><dd>' + i.mediaDepois.toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + '<small>/mês</small></dd></div>' +
      '<div><dt>Custo médio de chapa e mão de obra por peça</dt><dd>R$ ' + i.custoPeca + '</dd></div>';
  }
  var f = $('[data-demo]');
  f.addEventListener('submit', function (e) {
    e.preventDefault();
    var el = f.elements, err = '', bad = null;
    [el.empresa, el.nome, el.email].forEach(function (x) { x.removeAttribute('aria-invalid'); });
    if (el.empresa.value.trim().length < 2) { err = 'Escreva o nome da marcenaria.'; bad = el.empresa; }
    else if (el.nome.value.trim().length < 2) { err = 'Escreva seu nome.'; bad = el.nome; }
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(el.email.value.trim())) { err = 'Confira o e-mail.'; bad = el.email; }
    else if (!el.aceite.checked) { err = 'Precisamos do seu aceite para responder.'; bad = el.aceite; }
    var box = $('[data-erro]'); box.hidden = !err; box.textContent = err;
    if (bad) { if (bad !== el.aceite) bad.setAttribute('aria-invalid', 'true'); bad.focus(); return; }
    var p = E.pedirDemo({ empresa: el.empresa.value.trim(), nome: el.nome.value.trim(), email: el.email.value.trim() });
    [].forEach.call(f.querySelectorAll('.campo, .aceite, button, h3'), function (x) { x.hidden = true; });
    var ok = $('[data-ok]');
    ok.innerHTML = '<p class="mono">' + p.id + '</p><h3>Pedido recebido.</h3><p>Respondemos em até 1 dia útil em ' + U.esc(p.email) + ' para marcar 30 minutos com o seu projetista.</p><a class="btn btn--sec" href="app.html">Abrir o painel de demonstração</a>';
    ok.hidden = false; ok.focus();
  });
  E.aoMudar(render);
  render();
})();
