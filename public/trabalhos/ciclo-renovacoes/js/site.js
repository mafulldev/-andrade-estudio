/* CICLO: página de venda com a fila de exemplo e o pedido de piloto */
(function () {
  'use strict';
  var C = window.CICLO;
  var $ = function (s) { return document.querySelector(s); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  function heroFila() {
    var f = C.fila().slice(0, 4), ind = C.indicador(90);
    $('[data-hero-taxa]').textContent = Math.round(ind.taxa * 100) + '% renovados antes de vencer';
    $('[data-hero-fila]').innerHTML = f.map(function (c) {
      var g = C.grupo(c);
      return '<li><span class="tela__nome">' + esc(c.cliente) + '<small>' + C.prazo(c.venc) + ' · ' + C.brl(c.valor) + '/mês</small></span><span class="chip chip--' + g + '">' + (C.semDono(c) ? 'Sem responsável' : esc(C.EQUIPE[c.resp].nome.split(' ')[0])) + '</span></li>';
    }).join('');
  }

  var f = $('[data-piloto]');
  f.addEventListener('submit', function (e) {
    e.preventDefault();
    var el = f.elements, err = '', bad = null;
    [el.empresa, el.nome, el.email, el.contratos].forEach(function (x) { x.removeAttribute('aria-invalid'); });
    if (el.empresa.value.trim().length < 2) { err = 'Escreva o nome da empresa.'; bad = el.empresa; }
    else if (el.nome.value.trim().length < 2) { err = 'Escreva seu nome.'; bad = el.nome; }
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(el.email.value.trim())) { err = 'Confira o e-mail.'; bad = el.email; }
    else if (!(+el.contratos.value > 0)) { err = 'Diga quantos contratos ativos, mesmo que aproximado.'; bad = el.contratos; }
    else if (!el.aceite.checked) { err = 'Precisamos do seu aceite para responder.'; bad = el.aceite; }
    var box = $('[data-erro]'); box.hidden = !err; box.textContent = err;
    if (bad) { if (bad !== el.aceite) bad.setAttribute('aria-invalid', 'true'); bad.focus(); return; }
    var p = C.pedirPiloto({ empresa: el.empresa.value.trim(), nome: el.nome.value.trim(), email: el.email.value.trim(), contratos: +el.contratos.value });
    [].forEach.call(f.querySelectorAll('.campo, .aceite, button, h3'), function (x) { x.hidden = true; });
    var ok = $('[data-ok]');
    ok.innerHTML = '<p class="mono">' + p.id + '</p><h3>Pedido de piloto recebido.</h3><p>Respondemos em até 1 dia útil em ' + esc(p.email) + ' com o modelo de planilha para os ' + Math.min(p.contratos, 30) + ' primeiros vencimentos. Enquanto isso, a fila de demonstração está aberta.</p><a class="btn btn--sec" href="app.html">Abrir a fila de demonstração</a>';
    ok.hidden = false; ok.focus();
  });

  C.aoMudar(heroFila);
  heroFila();
})();
