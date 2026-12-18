/* SERPENTINA: página de venda */
(function () {
  'use strict';
  var S = window.SERPENTINA, U = window.SERPENTINA_UI, esc = U.esc;
  var $ = function (s) { return document.querySelector(s); };
  function render() {
    var m = S.mural(), i = S.indicador(), liq = S.liquidez()[0];
    $('[data-hero]').innerHTML = m.slice(0, 3).map(function (v) { return U.vaga(v); }).join('');
    $('[data-fatos]').innerHTML = '<li><b>' + i.porVaga.toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + '</b><span>entrevistas por vaga paga na empresa de exemplo</span></li><li><b>' + liq.candidatos + '</b><span>técnicos em Campinas, ' + liq.deTurma + ' vindos de turmas parceiras</span></li>';
    $('[data-turmas]').innerHTML = S.turmas().map(function (t) {
      return '<li><b>' + esc(t.t.nome) + '</b><span>' + esc(t.escola.nome) + ' · ' + esc(t.escola.bairro) + '</span><small>forma em ' + esc(t.t.formam) + ' · ' + t.t.alunos + ' alunos · ' + t.cadastrados + ' no mural</small></li>';
    }).join('');
  }
  var f = $('[data-teste]');
  f.addEventListener('submit', function (e) {
    e.preventDefault();
    var el = f.elements, err = '', bad = null;
    [el.empresa, el.vagas, el.email].forEach(function (x) { x.removeAttribute('aria-invalid'); });
    if (el.empresa.value.trim().length < 2) { err = 'Escreva o nome da empresa.'; bad = el.empresa; }
    else if (!(+el.vagas.value >= 1)) { err = 'Informe quantas vagas abre por mês, em média.'; bad = el.vagas; }
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(el.email.value.trim())) { err = 'Confira o e-mail.'; bad = el.email; }
    else if (!el.aceite.checked) { err = 'Precisamos do seu aceite para mandar o acesso.'; bad = el.aceite; }
    var box = $('[data-erro]'); box.hidden = !err; box.textContent = err;
    if (bad) { if (bad !== el.aceite) bad.setAttribute('aria-invalid', 'true'); bad.focus(); return; }
    var p = S.pedirTeste({ empresa: el.empresa.value.trim(), vagas: +el.vagas.value, email: el.email.value.trim() });
    [].forEach.call(f.querySelectorAll('.campo, .aceite, button, h3'), function (x) { x.hidden = true; });
    var ok = $('[data-ok]');
    ok.innerHTML = '<p class="ok__id">' + p.id + '</p><h3>Teste liberado.</h3><p>O acesso de ' + esc(p.empresa) + ' vai para ' + esc(p.email) + '. ' + (p.vagas > S.LIMITE_ATIVAS ? 'Com ' + p.vagas + ' vagas por mês, vale olhar o plano anual: o mensal deixa ' + S.LIMITE_ATIVAS + ' abertas ao mesmo tempo.' : 'O plano mensal cobre ' + S.LIMITE_ATIVAS + ' vagas abertas ao mesmo tempo.') + '</p>';
    ok.hidden = false; ok.focus();
  });
  S.aoMudar(render);
  render();
})();
