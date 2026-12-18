/* AFERE: página de venda */
(function () {
  'use strict';
  var A = window.AFERE, U = window.AFERE_UI, esc = U.esc;
  var $ = function (s) { return document.querySelector(s); };
  $('[data-teste]').elements.regiao.insertAdjacentHTML('beforeend', Object.keys(A.REGIOES).map(function (k) { return '<option value="' + k + '">' + esc(A.REGIOES[k]) + '</option>'; }).join(''));
  function pct(x) { return Math.round(x * 100) + '%'; }
  function render() {
    var ini = A.dia(7), fim = A.dia(11), b = A.buscar({ tipo: 'termovisor', regiao: 'campinas', ini: A.iso(ini), fim: A.iso(fim) }), i = A.indicador();
    $('[data-hero-topo]').innerHTML = '<b>Câmera termográfica</b> · Campinas · ' + A.dataCurta(ini) + ' a ' + A.dataCurta(fim);
    $('[data-hero]').innerHTML = b.livres.concat(b.barradas).slice(0, 3).map(function (x) { return U.resultado(x); }).join('');
    var cps = i.porRegiao.filter(function (r) { return r.id === 'campinas'; })[0];
    $('[data-fatos]').innerHTML = '<li><b>' + pct(cps.taxa) + '</b><span>dos pedidos de Campinas entregues no prazo, nos últimos 60 dias</span></li><li><b>' + i.conciliados + '</b><span>pedidos salvos pela conciliação manual</span></li>';
    $('[data-regioes]').innerHTML = '<thead><tr><th>Região</th><th class="num">Instrumentos</th><th class="num">Pedidos</th><th class="num">No prazo</th></tr></thead><tbody>' + i.porRegiao.map(function (r) {
      return '<tr><td>' + esc(r.nome) + '</td><td class="num">' + r.oferta + '</td><td class="num">' + r.pedidos + '</td><td class="num">' + (r.pedidos ? pct(r.taxa) : '—') + '</td></tr>';
    }).join('') + '</tbody>';
  }
  var f = $('[data-teste]');
  f.addEventListener('submit', function (e) {
    e.preventDefault();
    var el = f.elements, err = '', bad = null;
    [el.locadora, el.regiao, el.instrumentos, el.email].forEach(function (x) { x.removeAttribute('aria-invalid'); });
    if (el.locadora.value.trim().length < 2) { err = 'Escreva o nome da locadora.'; bad = el.locadora; }
    else if (!el.regiao.value) { err = 'Escolha a região.'; bad = el.regiao; }
    else if (!(+el.instrumentos.value >= 1)) { err = 'Informe quantos instrumentos você aluga.'; bad = el.instrumentos; }
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(el.email.value.trim())) { err = 'Confira o e-mail.'; bad = el.email; }
    else if (!el.aceite.checked) { err = 'Precisamos do seu aceite para mandar o acesso.'; bad = el.aceite; }
    var box = $('[data-erro]'); box.hidden = !err; box.textContent = err;
    if (bad) { if (bad !== el.aceite) bad.setAttribute('aria-invalid', 'true'); bad.focus(); return; }
    var p = A.pedirTeste({ locadora: el.locadora.value.trim(), regiao: el.regiao.value, instrumentos: +el.instrumentos.value, email: el.email.value.trim() });
    var reg = A.indicador().porRegiao.filter(function (r) { return r.id === p.regiao; })[0];
    [].forEach.call(f.querySelectorAll('.campo, .aceite, button, h3, .grade2'), function (x) { x.hidden = true; });
    var ok = $('[data-ok]');
    ok.innerHTML = '<p class="ok__id">' + p.id + '</p><h3>Pedido recebido.</h3><p>O acesso de ' + esc(p.locadora) + ' vai para ' + esc(p.email) + ', com a planilha para cadastrar os ' + p.instrumentos + ' instrumentos e os certificados. ' + (reg.semOferta ? 'Em ' + esc(reg.nome) + ' há ' + reg.semOferta + (reg.semOferta === 1 ? ' pedido esperando' : ' pedidos esperando') + ' instrumento agora.' : '') + '</p>';
    ok.hidden = false; ok.focus();
  });
  A.aoMudar(render);
  render();
})();
