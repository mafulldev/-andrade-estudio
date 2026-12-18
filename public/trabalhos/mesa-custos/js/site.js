/* MESA: página de venda */
(function () {
  'use strict';
  var M = window.MESA;
  var $ = function (s) { return document.querySelector(s); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  $('[data-entrar]').elements.area.insertAdjacentHTML('beforeend', M.AREAS.map(function (a) { return '<option>' + esc(a) + '</option>'; }).join(''));
  function render() {
    var p = M.proximo(), c = M.caso(p.caso), r = M.retorno(), ro = M.rodizio();
    $('[data-hero]').innerHTML = '<p class="caso-hero__quando">Próximo encontro · ' + M.dataLonga(p.quando) + '</p><h2>' + esc(c.titulo) + '</h2><p>' + esc(c.resumo) + '</p>' +
      '<dl class="caso-hero__dados"><div><dt>Moderação</dt><dd>' + esc(p.mod || 'a definir no rodízio') + '</dd></div><div><dt>Na mesa</dt><dd>' + p.inscritos.length + ' de ' + M.VAGAS + '</dd></div><div><dt>Itens para decidir</dt><dd>' + c.itens.length + '</dd></div></dl>' +
      '<p class="caso-hero__nota">Caso fictício. Nenhum dado de cliente.</p>';
    $('[data-fatos]').innerHTML = '<li><b>' + M.pct(r.taxa) + '</b><span>dos novos membros voltam ao segundo encontro</span></li><li><b>' + M.MODERADORES.length + '</b><span>moderadores pagos no rodízio, nenhum com mais de ' + M.pct(Math.ceil(ro.maiorPct * 10) / 10) + ' das mesas</span></li>';
    $('[data-esquecidos]').innerHTML = M.maisEsquecidos().slice(0, 5).map(function (x) { return '<li><span class="esq__pct">' + x.pct + '%</span><span><b>' + esc(x.item) + '</b><small>' + esc(x.caso.titulo) + '</small></span></li>'; }).join('');
    $('[data-mods]').innerHTML = M.MODERADORES.map(function (m) { return '<li><b>' + esc(m) + '</b><span>' + ro.contagem[m] + (ro.contagem[m] === 1 ? ' mesa moderada' : ' mesas moderadas') + '</span></li>'; }).join('');
    $('[data-patro]').textContent = 'Patrocínio declarado: ' + M.PATROCINIO.nome + ' · ' + M.PATROCINIO.o_que.toLowerCase();
  }
  var f = $('[data-entrar]');
  f.addEventListener('submit', function (e) {
    e.preventDefault();
    var el = f.elements, r = M.entrar({ nome: el.nome.value, area: el.area.value, email: el.email.value, aceite: el.aceite.checked }), box = $('[data-erro]');
    [el.nome, el.area, el.email].forEach(function (x) { x.removeAttribute('aria-invalid'); });
    if (r.erros) { var p = r.erros[0]; box.textContent = p.msg; box.hidden = false; if (p.campo !== 'aceite') el[p.campo].setAttribute('aria-invalid', 'true'); el[p.campo].focus(); return; }
    box.hidden = true;
    [].forEach.call(f.querySelectorAll('.campo, .aceite, button, h3'), function (x) { x.hidden = true; });
    var ok = $('[data-ok]'), c = M.caso(r.encontro.caso);
    ok.innerHTML = '<p class="ok__id">' + r.p.id + '</p><h3>Boas-vindas à mesa, ' + esc(r.p.nome.split(' ')[0]) + '.</h3><p>O caso de ' + M.dataLonga(r.encontro.quando) + ' é "' + esc(c.titulo) + '". O acesso e o link da sala vão para ' + esc(r.p.email) + '. A primeira mensalidade só é cobrada depois do seu primeiro encontro.</p>';
    ok.hidden = false; ok.focus();
  });
  M.aoMudar(render);
  render();
})();
