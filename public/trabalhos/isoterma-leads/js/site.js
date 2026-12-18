/* ISOTERMA: página de venda para aplicadores */
(function () {
  'use strict';
  var I = window.ISOTERMA, U = window.ISOTERMA_UI, esc = U.esc;
  var $ = function (s) { return document.querySelector(s); };
  function render() {
    var d = I.db(), r = I.resultado(), ex = d.pedidos.filter(function (p) { return p.status === 'fechado' && p.verif.email; })[0];
    $('[data-hero]').innerHTML = U.cartao(ex) + '<div class="hero__fecho"><span>Fechado por ' + esc(ex.aplicador) + '</span><b>' + I.brl0(ex.valor) + ' · margem ' + ex.margem + '%</b></div>';
    var env = r.reduce(function (s, x) { return s + x.enviados; }, 0), ace = r.reduce(function (s, x) { return s + x.aceitos; }, 0), mar = r.reduce(function (s, x) { return s + x.margem; }, 0);
    $('[data-fatos]').innerHTML = '<li><b>' + Math.round(ace / env * 100) + '%</b><span>dos pedidos enviados foram aceitos pelos aplicadores da demonstração</span></li><li><b>' + I.brl0(mar) + '</b><span>de margem nas obras fechadas, somando os territórios</span></li>';
    $('[data-terrs]').innerHTML = r.map(function (x) {
      return '<li class="terr' + (x.plano ? '' : ' terr--livre') + '"><p class="terr__nome">' + esc(x.t.nome) + '</p><p class="dica">' + esc(x.t.cidades.join(', ')) + '</p>' +
        (x.plano ? '<p class="terr__dono">Com ' + esc(x.plano.aplicador) + '</p><p class="terr__num"><b>' + x.aceitos + '</b> ' + (x.aceitos === 1 ? 'aceito' : 'aceitos') + ' · <b>' + I.brl0(x.margem) + '</b> de margem</p>'
          : '<p class="terr__dono">Disponível</p><p class="terr__num"><b>' + x.parados + '</b> pedidos aprovados esperando um aplicador</p>') + '</li>';
    }).join('');
    var sel = document.querySelector('[name="territorio"]');
    if (sel.options.length === 1) r.forEach(function (x) { var o = document.createElement('option'); o.value = x.t.id; o.textContent = x.t.nome + (x.plano ? ' (ocupado, lista de espera)' : ' (disponível)'); sel.appendChild(o); });
  }
  var f = $('[data-reserva]');
  f.addEventListener('submit', function (e) {
    e.preventDefault();
    var el = f.elements, err = '', bad = null;
    [el.empresa, el.territorio, el.email].forEach(function (x) { x.removeAttribute('aria-invalid'); });
    if (el.empresa.value.trim().length < 2) { err = 'Escreva o nome da empresa.'; bad = el.empresa; }
    else if (!el.territorio.value) { err = 'Escolha o território.'; bad = el.territorio; }
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(el.email.value.trim())) { err = 'Confira o e-mail.'; bad = el.email; }
    else if (!el.aceite.checked) { err = 'Precisamos do seu aceite para mandar a proposta.'; bad = el.aceite; }
    var box = $('[data-erro]'); box.hidden = !err; box.textContent = err;
    if (bad) { if (bad !== el.aceite) bad.setAttribute('aria-invalid', 'true'); bad.focus(); return; }
    var livre = !I.db().planos[el.territorio.value];
    var p = I.pedirTeste({ empresa: el.empresa.value.trim(), territorio: el.territorio.value, email: el.email.value.trim() });
    [].forEach.call(f.querySelectorAll('.campo, .aceite, button, h3'), function (x) { x.hidden = true; });
    var ok = $('[data-ok]');
    ok.innerHTML = '<p class="ok__id">' + p.id + '</p><h3>' + (livre ? 'Território reservado por 5 dias.' : 'Você entrou na lista de espera.') + '</h3><p>' + (livre ? 'A proposta de ' + esc(I.terr(p.territorio).nome) + ' vai para ' + esc(p.email) + '. Os pedidos aprovados que estão esperando passam a ser seus quando o plano começar.' : esc(I.terr(p.territorio).nome) + ' já tem aplicador. Avisamos ' + esc(p.email) + ' se o território abrir.') + '</p>';
    ok.hidden = false; ok.focus();
  });
  I.aoMudar(render);
  render();
})();
