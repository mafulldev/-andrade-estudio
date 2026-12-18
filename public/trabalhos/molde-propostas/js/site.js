/* MOLDE: página de venda */
(function () {
  'use strict';
  var M = window.MOLDE, U = window.MOLDE_UI, esc = U.esc;
  var $ = function (s) { return document.querySelector(s); };
  function render() {
    var d = M.db(), p = M.nova('split-inst');
    p.cliente = 'Helena Prado'; p.bairro = 'Jardim Nova Veneza'; p.id = 'RA-0232'; p.itens[1].qtd = 4;
    $('[data-hero]').innerHTML = U.folha(p, d.licenca, { max: 4, semCond: true });
    var i = M.indicador();
    $('[data-fatos]').innerHTML = '<li><b>' + i.reutilizados + ' de ' + i.modelos + '</b><span>modelos usados duas vezes ou mais em 30 dias pela licença de exemplo</span></li><li><b>' + Math.round(i.minutos) + ' min</b><span>tempo médio para montar uma proposta no exemplo</span></li>';
    $('[data-modelos]').innerHTML = M.MODELOS.map(function (m) {
      var tot = m.itens.reduce(function (s, x) { return s + (x.opcional ? 0 : x.qtd * x.preco); }, 0);
      return '<li class="modelo"><p class="modelo__of">' + esc(M.OFICIOS[m.oficio]) + '</p><b>' + esc(m.nome) + '</b><p class="modelo__rev">Rev. ' + m.rev + ' · ' + esc(m.mudou) + '</p><p class="modelo__ref">Referência a partir de ' + M.brl0(tot) + '</p></li>';
    }).join('');
  }
  var sel = document.querySelector('[name="oficio"]');
  Object.keys(M.OFICIOS).forEach(function (k) { var o = document.createElement('option'); o.value = k; o.textContent = M.OFICIOS[k]; sel.appendChild(o); });
  var f = $('[data-teste]');
  f.addEventListener('submit', function (e) {
    e.preventDefault();
    var el = f.elements, err = '', bad = null;
    [el.oficio, el.nome, el.email].forEach(function (x) { x.removeAttribute('aria-invalid'); });
    if (!el.oficio.value) { err = 'Escolha o seu ofício.'; bad = el.oficio; }
    else if (el.nome.value.trim().length < 2) { err = 'Escreva seu nome.'; bad = el.nome; }
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(el.email.value.trim())) { err = 'Confira o e-mail.'; bad = el.email; }
    else if (!el.aceite.checked) { err = 'Precisamos do seu aceite para mandar o acesso.'; bad = el.aceite; }
    var box = $('[data-erro]'); box.hidden = !err; box.textContent = err;
    if (bad) { if (bad !== el.aceite) bad.setAttribute('aria-invalid', 'true'); bad.focus(); return; }
    var p = M.pedirTeste({ oficio: el.oficio.value, nome: el.nome.value.trim(), email: el.email.value.trim() });
    [].forEach.call(f.querySelectorAll('.form__grade, .aceite, button, h3'), function (x) { x.hidden = true; });
    var ok = $('[data-ok]');
    ok.innerHTML = '<p class="ok__id">' + p.id + '</p><h3>Pedido recebido.</h3><p>O acesso de teste aos modelos de ' + esc(M.OFICIOS[p.oficio]) + ' vai para ' + esc(p.email) + '. Enquanto isso, a biblioteca de exemplo está aberta.</p><a class="btn btn--sec-claro" href="app.html">Abrir a biblioteca</a>';
    ok.hidden = false; ok.focus();
  });
  M.aoMudar(render);
  render();
})();
