/* TRAMA: página de venda */
(function () {
  'use strict';
  var T = window.TRAMA, U = window.TRAMA_UI;
  var $ = function (s) { return document.querySelector(s); };
  function render() {
    var b = T.boletim(), p = T.precisao(), total = b.aderente.length + b.parcial.length + b.fora.length;
    $('[data-hero-card]').innerHTML = b.aderente.length ? U.cartao(b.aderente[0], false) : '';
    $('[data-fatos]').innerHTML = '<li><b>' + total + ' itens lidos</b><span>nesta semana de demonstração</span></li><li><b>' + (b.aderente.length + b.parcial.length) + ' alertas</b><span>' + b.fora.length + ' descartados com motivo</span></li><li><b>' + Math.round(p.taxa * 100) + '% úteis</b><span>pela avaliação do analista</span></li>';
    $('[data-qual]').innerHTML = '<div><dt>Editais conferidos na fonte</dt><dd>' + p.amostra + '</dd></div><div><dt>Omitidos pelo radar</dt><dd>' + p.omitidos + '</dd></div><div><dt>Falhas avisadas</dt><dd>' + p.avisadas + ' de ' + p.omitidos + '</dd></div>';
  }
  var f = $('[data-piloto]');
  f.addEventListener('submit', function (e) {
    e.preventDefault();
    var el = f.elements, err = '', bad = null;
    [el.empresa, el.nome, el.email].forEach(function (x) { x.removeAttribute('aria-invalid'); });
    if (el.empresa.value.trim().length < 2) { err = 'Escreva o nome da confecção.'; bad = el.empresa; }
    else if (el.nome.value.trim().length < 2) { err = 'Escreva seu nome.'; bad = el.nome; }
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(el.email.value.trim())) { err = 'Confira o e-mail.'; bad = el.email; }
    else if (!el.aceite.checked) { err = 'Precisamos do seu aceite para responder.'; bad = el.aceite; }
    var box = $('[data-erro]'); box.hidden = !err; box.textContent = err;
    if (bad) { if (bad !== el.aceite) bad.setAttribute('aria-invalid', 'true'); bad.focus(); return; }
    var p = T.pedirPiloto({ empresa: el.empresa.value.trim(), nome: el.nome.value.trim(), email: el.email.value.trim() });
    [].forEach.call(f.querySelectorAll('.campo, .aceite, button, h3'), function (x) { x.hidden = true; });
    var ok = $('[data-ok]');
    ok.innerHTML = '<p class="mono">' + p.id + '</p><h3>Pedido de piloto recebido.</h3><p>Respondemos em até 1 dia útil em ' + U.esc(p.email) + ' para montar o perfil da sua produção: tecidos, gramaturas, UFs e prazo.</p><a class="btn btn--sec" href="app.html">Abrir o radar de demonstração</a>';
    ok.hidden = false; ok.focus();
  });
  T.aoMudar(render);
  render();
})();
