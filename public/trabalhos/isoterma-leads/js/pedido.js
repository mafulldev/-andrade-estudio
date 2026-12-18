/* ISOTERMA: formulário do cliente, com autorização registrada e e-mail confirmado */
(function () {
  'use strict';
  var I = window.ISOTERMA;
  var $ = function (s) { return document.querySelector(s); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var atual = null;
  function opts(sel, mapa, pre) { var s = document.querySelector(sel); Object.keys(mapa).forEach(function (k) { var o = document.createElement('option'); o.value = k; o.textContent = mapa[k]; s.appendChild(o); }); if (pre) s.value = pre; }
  var cid = {}; I.TERRITORIOS.forEach(function (t) { t.cidades.forEach(function (c) { cid[c] = c; }); });
  opts('[name="cidade"]', cid); opts('[name="tipo"]', I.TIPOS); opts('[name="situacao"]', I.SITUACOES, 'nova'); opts('[name="prazo"]', I.PRAZOS);
  $('[data-texto-aut]').textContent = I.AUTORIZACAO.texto;
  function passo(n) { document.querySelectorAll('[data-passo]').forEach(function (s) { s.hidden = s.getAttribute('data-passo') !== String(n); }); var h = document.querySelector('[data-passo="' + n + '"] h1'); window.scrollTo(0, 0); if (n > 1) h.focus(); }

  var f = $('[data-pedido]');
  f.addEventListener('submit', function (e) {
    e.preventDefault();
    var el = f.elements;
    var x = { nome: el.nome.value, empresa: el.empresa.value, email: el.email.value.trim(), telFinal: el.telFinal.value.trim(), cidade: el.cidade.value, tipo: el.tipo.value, area: el.area.value ? +el.area.value : 0, situacao: el.situacao.value, prazo: el.prazo.value, projeto: el.projeto.checked, obs: el.obs.value, aceite: el.aceite.checked };
    f.querySelectorAll('[aria-invalid]').forEach(function (i) { i.removeAttribute('aria-invalid'); });
    var r = I.criarPedido(x), box = $('[data-erro]');
    if (r.erro) { box.hidden = false; box.textContent = r.erro; var c = el[r.campo]; if (c) { if (r.campo !== 'aceite') c.setAttribute('aria-invalid', 'true'); c.focus(); } return; }
    box.hidden = true; atual = r.pedido;
    $('[data-p2-texto]').textContent = 'Mandamos um código de 4 números para ' + atual.email + '. O pedido só vai para o aplicador depois da confirmação.';
    passo(2); 
  });
  var fc = $('[data-codigo]');
  fc.addEventListener('submit', function (e) {
    e.preventDefault();
    var r = I.confirmarEmail(atual.id, fc.elements.codigo.value), box = $('[data-erro-cod]');
    if (r.erro) { box.hidden = false; box.textContent = r.erro; fc.elements.codigo.setAttribute('aria-invalid', 'true'); fc.elements.codigo.focus(); return; }
    box.hidden = true; atual = r.pedido;
    var t = I.terr(atual.territorio), pl = I.db().planos[atual.territorio];
    $('[data-recibo]').innerHTML = '<p class="pd-recibo__id">' + atual.id + '</p>' +
      '<p>' + (pl ? 'Um aplicador de ' + esc(t.nome) + ' vai receber o pedido depois da nossa conferência, em até 1 dia útil, e entrar em contato pelo e-mail ou telefone.' : 'Ainda não temos aplicador em ' + esc(t.nome) + '. O pedido fica guardado e vai para o primeiro aplicador da região, se ele entrar em até 60 dias. Depois disso, apagamos.') + '</p>' +
      '<dl class="pd-recibo__dl"><div><dt>Obra</dt><dd>' + esc(I.TIPOS[atual.tipo]) + ', ' + atual.area + ' m², ' + esc(atual.cidade) + '</dd></div>' +
      '<div><dt>Contato</dt><dd>' + esc(atual.email) + ' · telefone com final ' + esc(atual.telFinal) + '</dd></div>' +
      '<div><dt>Autorização</dt><dd>Versão ' + I.AUTORIZACAO.versao + ', registrada em ' + I.horaBr(atual.autorizacao.ts) + '</dd></div></dl>';
    passo(3);
  });
  $('[data-revogar]').addEventListener('click', function () {
    var id = atual.id; I.revogar(id);
    $('[data-p4-texto]').textContent = 'O pedido ' + id + ' não será enviado a nenhum aplicador. Nome, e-mail e telefone foram apagados; ficou só o registro de que a autorização foi cancelada.';
    passo(4);
  });
})();
