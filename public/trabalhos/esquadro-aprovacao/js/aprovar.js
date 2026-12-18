/* ESQUADRO: página do link do cliente */
(function () {
  'use strict';
  var E = window.ESQUADRO, U = window.ESQUADRO_UI, esc = U.esc;
  var box = document.querySelector('[data-cliente]');
  var t = new URLSearchParams(location.search).get('t') || '';
  var modo = 'aprovar', feito = null;

  function render() {
    var r = E.porToken(t);
    if (!r) { box.innerHTML = '<div class="bloco cartao-aviso"><h1>Link não encontrado</h1><p>Confira se o endereço chegou inteiro ou peça um novo à marcenaria.</p><p class="dica">Na demonstração, abra um link pelo painel da oficina.</p><a class="btn btn--sm" href="app.html">Abrir o painel</a></div>'; return; }
    var p = r.p, a = r.a, u = E.ultima(a), ant = E.versao(a, u.n - 1), mud = E.diff(ant, u);
    if (a.link.expira < Date.now()) { box.innerHTML = '<div class="bloco cartao-aviso"><p class="sobre">' + esc(p.cliente) + ' · ' + esc(a.nome) + '</p><h1>Este link venceu em ' + E.dataBr(a.link.expira) + '</h1><p>Por segurança, cada link vale ' + E.VALIDADE + ' dias. Peça um novo à marcenaria: ele sempre mostra a versão mais recente.</p><p class="dica">Na demonstração, gere um link novo no painel, no ambiente "Home office".</p><a class="btn btn--sm" href="app.html?p=' + p.id + '&a=' + a.id + '">Abrir no painel</a></div>'; return; }
    if (feito) {
      box.innerHTML = '<div class="bloco cartao-aviso comprovante" tabindex="-1" data-foco><p class="sobre">Comprovante ' + esc(feito.codigo) + '</p><h1>Versão ' + feito.n + ' aprovada</h1>' +
        '<dl class="dados"><div><dt>Quem aprovou</dt><dd>' + esc(feito.nome) + ' (' + E.PAPEIS[feito.papel].toLowerCase() + ')</dd></div><div><dt>Quando</dt><dd>' + E.dataHora(feito.ts) + '</dd></div><div><dt>Ambiente</dt><dd>' + esc(p.cliente) + ' · ' + esc(a.nome) + '</dd></div><div><dt>Digital da versão</dt><dd class="mono">' + feito.digital + '</dd></div></dl>' +
        '<p>A digital identifica exatamente este desenho. Se a marcenaria criar outra versão, ela vai precisar de um novo aceite antes do corte.</p><a class="btn btn--sm btn--sec" href="app.html?p=' + p.id + '&a=' + a.id + '">Ver como a oficina recebe</a></div>';
      var fo = box.querySelector('[data-foco]'); if (fo) fo.focus(); return;
    }
    var jaAprov = a.aprov && a.aprov.n === u.n;
    var h = '<div class="cliente-topo"><p class="sobre">' + esc(p.cliente) + ' · ' + esc(p.bairro) + '</p><h1>' + esc(a.nome) + ', versão ' + u.n + '</h1><p class="lead">Desenhada por ' + esc(u.autor) + ' em ' + E.dataBr(u.ts) + ': ' + esc(u.nota) + '. Link válido até ' + E.dataBr(a.link.expira) + '.</p></div>';
    h += '<div class="ap-duas"><div class="bloco"><div class="prancha prancha--plana">' + U.desenho(u, mud, a.nome + ', versão ' + u.n + ', medidas em centímetros') + '</div>' +
      '<p class="legenda-cota"><span class="cota-muda"></span> o que mudou desde a versão ' + (u.n - 1 || '–') + ' · medidas em cm</p>' +
      (mud.length ? '<h2 class="h3">O que mudou desde a versão ' + (u.n - 1) + '</h2><ul class="mudas mudas--lista">' + mud.map(function (m) { return '<li>' + esc(m.txt) + '</li>'; }).join('') + '</ul>' : '<p class="dica">Primeira versão deste ambiente.</p>') + '</div>';
    h += '<div class="bloco">';
    if (jaAprov) h += '<div class="selo-ok"><b>Esta versão já foi aprovada</b><span>por ' + esc(a.aprov.nome) + ' em ' + E.dataHora(a.aprov.ts) + '. Comprovante ' + esc(a.aprov.codigo) + '.</span></div>';
    else {
      h += '<div class="alterna" role="group" aria-label="O que você quer fazer"><button type="button" data-modo="aprovar" aria-pressed="' + (modo === 'aprovar') + '">Aprovar</button><button type="button" data-modo="ajuste" aria-pressed="' + (modo === 'ajuste') + '">Pedir ajuste</button></div>';
      var quem = '<label class="campo"><span>Quem é você</span><select name="quem"><option value="">Escolha</option>' + p.aprovadores.map(function (x) { return '<option value="' + x.id + '">' + esc(x.nome) + ' (' + E.PAPEIS[x.papel].toLowerCase() + ')</option>'; }).join('') + '</select></label>';
      if (modo === 'aprovar') h += '<form class="form form--cliente" data-aprovar novalidate><h2>Aprovar a versão ' + u.n + '</h2>' + quem +
        '<p class="dica" data-email hidden></p><label class="campo"><span>Código de 4 dígitos</span><input name="codigo" inputmode="numeric" maxlength="4" autocomplete="one-time-code"></label>' +
        '<label class="aceite"><input type="checkbox" name="conferi"> <span>Conferi as medidas da versão ' + u.n + ' e autorizo a produção deste desenho.</span></label>' +
        '<p class="erro" data-erro hidden></p><button class="btn">Aprovar versão ' + u.n + '</button></form>';
      else h += '<form class="form form--cliente" data-ajuste novalidate><h2>Pedir ajuste na versão ' + u.n + '</h2>' + quem +
        '<label class="campo"><span>O que precisa mudar</span><textarea name="texto" rows="4" placeholder="Ex.: trocar o nicho por portas"></textarea></label><p class="erro" data-erro hidden></p><button class="btn btn--sec">Enviar pedido de ajuste</button></form>';
    }
    h += '<h2 class="h3">Histórico deste ambiente</h2><ul class="hist">' + a.hist.slice().reverse().slice(0, 6).map(function (x) { return '<li><span>' + E.dataBr(x.ts) + '</span>' + esc(x.txt) + '</li>'; }).join('') + '</ul></div></div>';
    box.innerHTML = h;
  }

  document.addEventListener('click', function (e) { var b = e.target.closest('[data-modo]'); if (b) { modo = b.getAttribute('data-modo'); render(); } });
  document.addEventListener('change', function (e) {
    if (!e.target.matches('select[name="quem"]')) return;
    var r = E.porToken(t), ap = r && r.p.aprovadores.filter(function (x) { return x.id === e.target.value; })[0], m = document.querySelector('[data-email]');
    if (!m) return;
    m.hidden = !ap; if (ap) m.innerHTML = 'Enviamos um código para ' + esc(ap.email) + '. <b>Na demonstração, o código é ' + E.codigoPara(r.p, ap) + '.</b>';
  });
  document.addEventListener('submit', function (e) {
    var f = e.target; e.preventDefault();
    [].forEach.call(f.querySelectorAll('[aria-invalid]'), function (x) { x.removeAttribute('aria-invalid'); });
    var r = f.matches('[data-aprovar]') ? E.aprovar(t, f.elements.quem.value, f.elements.codigo.value, f.elements.conferi.checked) : E.pedirAjuste(t, f.elements.quem.value, f.elements.texto.value);
    var er = f.querySelector('[data-erro]');
    if (r.erro) { er.hidden = false; er.textContent = r.erro; var c = r.campo && f.elements[r.campo]; if (c) { if (c.type !== 'checkbox') c.setAttribute('aria-invalid', 'true'); c.focus(); } return; }
    if (f.matches('[data-aprovar]')) { feito = r.aprov; }
    else { modo = 'aprovar'; box.insertAdjacentHTML('afterbegin', ''); }
    render();
    if (f.matches('[data-ajuste]')) { var n = document.createElement('p'); n.className = 'selo-ok'; n.setAttribute('role', 'status'); n.innerHTML = '<b>Pedido de ajuste enviado.</b><span>A marcenaria desenha uma nova versão e manda outro link.</span>'; box.prepend(n); }
  });
  E.aoMudar(function () { if (!feito) render(); });
  render();
})();
