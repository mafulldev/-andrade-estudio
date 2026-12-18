/* AFERE: busca do cliente */
(function () {
  'use strict';
  var A = window.AFERE, U = window.AFERE_UI, esc = U.esc;
  var $ = function (s) { return document.querySelector(s); };
  var fb = $('[data-busca]'), atual = null, escolhida = null, feito = null;
  fb.elements.tipo.insertAdjacentHTML('beforeend', Object.keys(A.TIPOS).map(function (k) { return '<option value="' + k + '">' + esc(A.TIPOS[k]) + '</option>'; }).join(''));
  fb.elements.regiao.insertAdjacentHTML('beforeend', Object.keys(A.REGIOES).map(function (k) { return '<option value="' + k + '">' + esc(A.REGIOES[k]) + '</option>'; }).join(''));
  fb.elements.ini.min = A.iso(A.dia(1)); fb.elements.fim.min = A.iso(A.dia(1));

  function formPedido(uid) {
    return '<form class="cand-form" data-pedido="' + (uid || '') + '" novalidate><div class="grade2"><label class="campo"><span>Laboratório ou empresa</span><input name="lab" autocomplete="organization"></label><label class="campo"><span>E-mail</span><input name="email" type="email" autocomplete="email" inputmode="email"></label></div>' +
      '<p class="erro" data-erro-ped hidden></p><button class="btn btn--sm">' + (uid ? 'Pedir esta unidade' : 'Deixar o pedido com a AFERE') + '</button></form>';
  }
  function render() {
    var box = $('[data-resultados]');
    if (feito) {
      box.innerHTML = '<div class="bloco ok-ped" tabindex="-1"><p class="ok__id">' + feito.p.id + '</p><h2>' + (feito.loc ? 'Pedido enviado para ' + esc(feito.loc.nome) + '.' : 'Pedido registrado para a conciliação.') + '</h2><p>' +
        (feito.loc ? 'A locadora confirma em até 4 horas úteis. Retirada em ' + A.dataLonga(feito.p.ini) + ', devolução em ' + A.dataLonga(feito.p.fim) + '.' : 'Ninguém na região tem a unidade livre e calibrada nessas datas. Uma pessoa da AFERE procura em locadoras vizinhas e responde para ' + esc(feito.p.email) + ' com o preço e o frete.') + '</p><button type="button" class="btn btn--sm btn--sec" data-nova>Fazer outra busca</button></div>';
      box.querySelector('.ok-ped').focus(); return;
    }
    if (!atual) { box.innerHTML = ''; return; }
    var h = '<div class="bloco"><div class="bloco__topo"><h2>' + (atual.livres.length ? atual.livres.length + (atual.livres.length === 1 ? ' unidade disponível' : ' unidades disponíveis') : 'Nenhuma unidade disponível') + '</h2><p>' + esc(A.TIPOS[atual.q.tipo]) + ' · ' + esc(A.REGIOES[atual.q.regiao]) + ' e vizinhas · ' + A.dataCurta(atual.ini) + ' a ' + A.dataCurta(atual.fim) + ' (' + atual.dias + (atual.dias === 1 ? ' dia' : ' dias') + ')</p></div><div class="ress">';
    h += atual.livres.map(function (x) { return U.resultado(x, { acao: function (y) { return escolhida === y.u.id ? formPedido(y.u.id) : '<button type="button" class="btn btn--sm" data-escolher="' + y.u.id + '">Pedir esta unidade</button>'; } }); }).join('');
    if (!atual.livres.length) h += '<div class="vazio-box"><p><b>Nenhuma unidade livre e calibrada nessas datas.</b> Deixe o pedido: a AFERE procura à mão em outras locadoras e responde com preço e frete.</p>' + formPedido(null) + '</div>';
    h += '</div>';
    if (atual.barradas.length) h += '<details class="barradas"><summary>' + atual.barradas.length + (atual.barradas.length === 1 ? ' unidade não serve' : ' unidades não servem') + ' para essas datas</summary><div class="ress">' + atual.barradas.map(function (x) { return U.resultado(x); }).join('') + '</div></details>';
    box.innerHTML = h + '</div>';
  }
  fb.addEventListener('submit', function (e) {
    e.preventDefault();
    var el = fb.elements, q = { tipo: el.tipo.value, regiao: el.regiao.value, ini: el.ini.value, fim: el.fim.value }, r = A.buscar(q), box = $('[data-erro-busca]');
    ['tipo', 'regiao', 'ini', 'fim'].forEach(function (k) { el[k].removeAttribute('aria-invalid'); });
    if (r.erros) { box.textContent = r.erros[0].msg; box.hidden = false; el[r.erros[0].campo].setAttribute('aria-invalid', 'true'); el[r.erros[0].campo].focus(); atual = null; render(); return; }
    box.hidden = true; r.q = q; atual = r; escolhida = null; feito = null; render();
  });
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-escolher]'); if (b) { escolhida = b.dataset.escolher; render(); var i = document.querySelector('[data-pedido] input'); if (i) i.focus(); }
    if (e.target.closest('[data-nova]')) { feito = null; atual = null; render(); fb.elements.tipo.focus(); }
  });
  document.addEventListener('submit', function (e) {
    var f = e.target.closest('[data-pedido]'); if (!f) return;
    e.preventDefault();
    var el = f.elements, r = A.pedir({ lab: el.lab.value, email: el.email.value, tipo: atual.q.tipo, regiao: atual.q.regiao, ini: atual.q.ini, fim: atual.q.fim, unidade: f.dataset.pedido || null }), box = f.querySelector('[data-erro-ped]');
    [el.lab, el.email].forEach(function (x) { x.removeAttribute('aria-invalid'); });
    if (r.erros || r.erro) { var p = r.erros ? r.erros[0] : { msg: r.erro }; box.textContent = p.msg; box.hidden = false; if (p.campo && el[p.campo]) { el[p.campo].setAttribute('aria-invalid', 'true'); el[p.campo].focus(); } return; }
    feito = r; render();
  });
})();
