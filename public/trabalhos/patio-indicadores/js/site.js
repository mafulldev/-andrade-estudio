/* PÁTIO: página de venda */
(function () {
  'use strict';
  var P = window.PATIO, U = window.PATIO_UI, esc = U.esc;
  var $ = function (s) { return document.querySelector(s); };
  function render() {
    var pn = P.painel(), r = P.recuperadas(), al = pn.linhas.filter(function (l) { return l.alerta; })[0];
    $('[data-hero]').innerHTML = '<p class="cartao-hero__topo"><b>Rede Via Pesada</b><span>Tempo médio por OS em ' + P.mesNome(P.inicioMes(0)) + '</span></p>' + U.barras(pn) +
      (al ? '<p class="cartao-hero__alerta">' + esc(al.u.nome) + ' está ' + Math.round(al.desvio * 100) + '% acima da rede. Causa: espera por ' + (al.causa === 'peca' ? 'peça' : 'mão de obra') + '.</p>' : '');
    $('[data-fatos]').innerHTML = '<li><b>' + P.int(r.horas) + ' h</b><span>improdutivas recuperadas em 3 meses na rede de exemplo</span></li><li><b>' + pn.comparaveis + ' de ' + pn.linhas.length + '</b><span>unidades com base para comparar neste mês</span></li>';
  }
  var f = $('[data-teste]');
  f.addEventListener('submit', function (e) {
    e.preventDefault();
    var el = f.elements, err = '', bad = null;
    [el.rede, el.unidades, el.email].forEach(function (x) { x.removeAttribute('aria-invalid'); });
    if (el.rede.value.trim().length < 2) { err = 'Escreva o nome da rede.'; bad = el.rede; }
    else if (!(+el.unidades.value >= 2)) { err = 'O PÁTIO compara unidades: informe 2 ou mais.'; bad = el.unidades; }
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(el.email.value.trim())) { err = 'Confira o e-mail.'; bad = el.email; }
    else if (!el.aceite.checked) { err = 'Precisamos do seu aceite para mandar o acesso.'; bad = el.aceite; }
    var box = $('[data-erro]'); box.hidden = !err; box.textContent = err;
    if (bad) { if (bad !== el.aceite) bad.setAttribute('aria-invalid', 'true'); bad.focus(); return; }
    var p = P.pedirTeste({ rede: el.rede.value.trim(), unidades: +el.unidades.value, email: el.email.value.trim() });
    [].forEach.call(f.querySelectorAll('.campo, .aceite, button, h3'), function (x) { x.hidden = true; });
    var ok = $('[data-ok]');
    ok.innerHTML = '<p class="ok__id">' + p.id + '</p><h3>Pedido recebido.</h3><p>O acesso para ' + esc(p.rede) + ' vai para ' + esc(p.email) + ', com o modelo de planilha. Com ' + p.unidades + ' unidades, as que tiverem 30 OS ou mais no mês entram na comparação.</p>';
    ok.hidden = false; ok.focus();
  });
  P.aoMudar(render);
  render();
})();
