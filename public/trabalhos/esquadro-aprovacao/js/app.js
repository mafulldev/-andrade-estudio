/* ESQUADRO: painel da oficina (projetos, versões, links, corte e peças refeitas) */
(function () {
  'use strict';
  var E = window.ESQUADRO, U = window.ESQUADRO_UI, esc = U.esc;
  var $ = function (s) { return document.querySelector(s); };
  var q = new URLSearchParams(location.search);
  var view = 'projetos', sel = { p: q.get('p') || 'PR-121', a: q.get('a') || 'recepcao' }, verN = null, editando = null, corteSel = null;

  function todos() { var l = []; E.db().projetos.forEach(function (p) { p.ambientes.forEach(function (a) { l.push({ p: p, a: a, st: E.estado(a) }); }); }); return l; }
  function urlLink(a) { return 'aprovar.html?t=' + a.link.token; }

  function numeros() {
    var l = todos(), cont = function (k) { return l.filter(function (x) { return x.st.k === k; }).length; }, i = E.indicador();
    $('[data-numeros]').innerHTML =
      '<div class="numero numero--destaque"><p>Peças refeitas por versão errada</p><b>' + i.mediaDepois.toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + '/mês</b><small>antes: ' + Math.round(i.mediaAntes) + '/mês com PDF e WhatsApp</small></div>' +
      '<div class="numero' + (cont('aguardando') + cont('reaprovar') ? ' numero--alerta' : '') + '"><p>Esperando aceite</p><b>' + (cont('aguardando') + cont('reaprovar')) + '</b><small>' + cont('reaprovar') + ' com versão nova depois do aceite</small></div>' +
      '<div class="numero' + (cont('ajuste') ? ' numero--alerta' : '') + '"><p>Ajustes pedidos</p><b>' + cont('ajuste') + '</b><small>pelo link do cliente</small></div>' +
      '<div class="numero"><p>Prontos para corte</p><b>' + cont('aprovado') + '</b><small>' + cont('cortado') + ' já cortados</small></div>';
  }

  /* ---------- projetos ---------- */
  function lista() {
    $('[data-lista]').innerHTML = E.db().projetos.map(function (p) {
      return '<div class="proj"><p class="proj__nome"><b>' + esc(p.cliente) + '</b> <span class="mono">' + p.id + ' · ' + esc(p.bairro) + '</span></p><ul class="itens">' + p.ambientes.map(function (a) {
        var st = E.estado(a), on = sel.p === p.id && sel.a === a.id;
        return '<li><button type="button" class="item" data-sel="' + p.id + '|' + a.id + '" aria-pressed="' + on + '"><span class="item__l1"><b>' + esc(a.nome) + '</b><span class="estado estado--' + st.k + '">' + U.ESTADOS[st.k] + '</span></span><span class="item__l2">' + esc(st.txt) + '</span></button></li>';
      }).join('') + '</ul></div>';
    }).join('');
  }
  function linhaModulo(z, m, i) {
    var tipos = z === 'base' ? E.TIPOS_BASE : E.TIPOS_AEREO;
    return '<div class="mod-linha" data-z="' + z + '"><span class="mono">' + (z === 'base' ? 'B' : 'A') + (i + 1) + '</span><select aria-label="Tipo do módulo ' + (i + 1) + '">' + Object.keys(tipos).map(function (k) { return '<option value="' + k + '"' + (m.t === k ? ' selected' : '') + '>' + tipos[k] + '</option>'; }).join('') + '</select>' +
      '<label class="mod-l"><input type="number" min="20" max="240" step="5" value="' + m.l + '" aria-label="Largura do módulo ' + (i + 1) + ' em cm" inputmode="numeric"><span>cm</span></label><button type="button" class="mod-x" data-tirar aria-label="Tirar módulo ' + (i + 1) + '">×</button></div>';
  }
  function detalhe() {
    var p = E.projeto(sel.p), a = E.ambiente(sel.p, sel.a), el = $('[data-det]');
    if (!a) { el.innerHTML = '<p class="dica">Escolha um ambiente.</p>'; return; }
    var u = E.ultima(a), n = verN && E.versao(a, verN) ? verN : u.n, v = E.versao(a, n), ant = E.versao(a, n - 1), mud = E.diff(ant, v), st = E.estado(a);
    var h = '<div class="det__topo"><p class="mono">' + p.id + ' · ' + esc(p.cliente) + '</p><h2>' + esc(a.nome) + '</h2><p><span class="estado estado--' + st.k + '">' + U.ESTADOS[st.k] + '</span> ' + esc(st.txt) + '</p></div>';
    h += '<div class="versoes" role="group" aria-label="Versões">' + a.versoes.map(function (x) {
      var marca = a.aprov && a.aprov.n === x.n ? ' ✓' : '';
      return '<button type="button" data-ver="' + x.n + '" aria-pressed="' + (x.n === n) + '">v' + x.n + marca + '</button>';
    }).join('') + '</div>';
    h += '<div class="prancha prancha--plana">' + U.desenho(v, mud, a.nome + ', versão ' + v.n) + '</div>';
    h += '<p class="ver-info">v' + v.n + ' · ' + esc(v.autor) + ' · ' + E.dataBr(v.ts) + ' · ' + esc(v.nota) + ' · digital <span class="mono">' + E.digital(v) + '</span>' + (n !== u.n ? ' · <b class="sem">versão antiga, não vai para o corte</b>' : '') + '</p>';
    if (mud.length) h += '<ul class="mudas mudas--lista">' + mud.map(function (m) { return '<li>' + esc(m.txt) + '</li>'; }).join('') + '</ul>';
    if (a.pedido && a.pedido.n === u.n) h += '<div class="aviso"><p><b>' + esc(a.pedido.nome) + ' pediu ajuste em ' + E.dataBr(a.pedido.ts) + ':</b> “' + esc(a.pedido.txt) + '”</p></div>';
    /* aceite e link */
    h += '<div class="caixas"><div class="caixa"><h3>Aceite</h3>' + (a.aprov ? '<p><b>v' + a.aprov.n + '</b> por ' + esc(a.aprov.nome) + ' (' + E.PAPEIS[a.aprov.papel].toLowerCase() + ')</p><p class="dica">' + E.dataHora(a.aprov.ts) + ' · ' + esc(a.aprov.codigo) + ' · digital <span class="mono">' + a.aprov.digital + '</span></p>' + (a.aprov.n !== u.n ? '<p class="sem">Não vale para a v' + u.n + '.</p>' : '') : '<p class="dica">Nenhuma versão aprovada ainda.</p>') + '</div>';
    h += '<div class="caixa"><h3>Link do cliente</h3>';
    if (a.link && E.linkValido(a)) h += '<p class="dica">Válido até ' + E.dataBr(a.link.expira) + ' · mostra sempre a versão mais recente.</p><div class="acoes"><a class="btn btn--sm btn--sec" href="' + urlLink(a) + '">Abrir como cliente</a><button type="button" class="btn btn--sm btn--sec" data-copiar>Copiar link</button></div>';
    else h += '<p class="dica">' + (a.link ? '<span class="sem">Venceu em ' + E.dataBr(a.link.expira) + '.</span> ' : 'Nenhum link enviado. ') + 'Gere um novo para a v' + u.n + '.</p><button type="button" class="btn btn--sm" data-link>Gerar link de 7 dias</button>';
    h += '</div></div>';
    /* corte */
    var pode = a.aprov && a.aprov.n === u.n && !(a.cortado && a.cortado.n === u.n);
    h += '<div class="corte-linha">' + (a.cortado && a.cortado.n === u.n ? '<p><b>Cortado</b> em ' + E.dataBr(a.cortado.ts) + ' a partir da v' + a.cortado.n + '.</p>' :
      '<button type="button" class="btn" data-liberar' + (pode ? '' : ' disabled aria-describedby="corte-motivo"') + '>Liberar plano de corte da v' + u.n + '</button>' + (pode ? '' : '<p class="dica" id="corte-motivo">Travado: a v' + u.n + ' ainda não tem aceite.</p>')) + '</div>';
    /* nova versão */
    if (!(a.cortado && a.cortado.n === u.n)) {
      if (!editando) h += '<button type="button" class="btn btn--sm btn--sec" data-editar>Desenhar a v' + (u.n + 1) + ' a partir da v' + u.n + '</button>';
      else h += '<form class="det__form" data-nova novalidate><h3>Nova versão: v' + (u.n + 1) + '</h3><p class="dica">Mude tipo e largura dos módulos. Ao salvar, o aceite atual deixa de valer para o corte.</p>' +
        '<fieldset class="mods"><legend>Base</legend><div data-mods="base">' + editando.base.map(function (m, i) { return linhaModulo('base', m, i); }).join('') + '</div><button type="button" class="link" data-mais="base">+ módulo de base</button></fieldset>' +
        '<fieldset class="mods"><legend>Aéreo</legend><div data-mods="aereo">' + editando.aereo.map(function (m, i) { return linhaModulo('aereo', m, i); }).join('') + '</div><button type="button" class="link" data-mais="aereo">+ módulo aéreo</button></fieldset>' +
        '<label class="campo"><span>O que mudou e por quê</span><input name="nota" placeholder="Ex.: gaveteiro maior a pedido da cliente"></label><p class="erro" data-erro-nova hidden></p>' +
        '<div class="acoes"><button class="btn btn--sm">Salvar v' + (u.n + 1) + '</button><button type="button" class="btn btn--sm btn--sec" data-cancelar>Cancelar</button></div></form>';
    }
    h += '<h3 class="h3">Histórico</h3><ul class="hist">' + a.hist.slice().reverse().map(function (x) { return '<li><span>' + E.dataBr(x.ts) + '</span>' + esc(x.txt) + '</li>'; }).join('') + '</ul>';
    el.innerHTML = h;
  }
  function lerEditor() {
    var out = { base: [], aereo: [] };
    ['base', 'aereo'].forEach(function (z) {
      [].forEach.call(document.querySelectorAll('[data-mods="' + z + '"] .mod-linha'), function (r) { out[z].push({ t: r.querySelector('select').value, l: +r.querySelector('input').value }); });
    });
    return out;
  }

  /* ---------- corte ---------- */
  function corte() {
    var l = todos(), fila = l.filter(function (x) { return x.st.k === 'aprovado' || x.st.k === 'cortado'; }), trav = l.filter(function (x) { return x.st.k !== 'aprovado' && x.st.k !== 'cortado'; });
    if (!corteSel || !fila.some(function (x) { return x.p.id + '|' + x.a.id === corteSel; })) corteSel = fila.length ? fila[0].p.id + '|' + fila[0].a.id : null;
    $('[data-fila-corte]').innerHTML = '<ul class="itens">' + fila.map(function (x) {
      var k = x.p.id + '|' + x.a.id;
      return '<li><button type="button" class="item" data-corte="' + k + '" aria-pressed="' + (corteSel === k) + '"><span class="item__l1"><b>' + esc(x.p.cliente) + ' · ' + esc(x.a.nome) + '</b><span class="estado estado--' + x.st.k + '">' + U.ESTADOS[x.st.k] + '</span></span><span class="item__l2">v' + E.ultima(x.a).n + ' aprovada por ' + esc(x.a.aprov.nome) + '</span></button></li>';
    }).join('') + '</ul>';
    $('[data-travados]').innerHTML = trav.map(function (x) { return '<li><b>' + esc(x.p.cliente) + ' · ' + esc(x.a.nome) + '</b><span>' + esc(x.st.txt) + '</span></li>'; }).join('') || '<li class="dica">Nada travado.</li>';
    var el = $('[data-plano]');
    if (!corteSel) { el.innerHTML = '<p class="dica">Nenhum ambiente aprovado.</p>'; return; }
    var k = corteSel.split('|'), p = E.projeto(k[0]), a = E.ambiente(k[0], k[1]), v = E.versao(a, a.aprov.n), pc = E.pecas(v), tot = pc.reduce(function (s, x) { return s + x.q; }, 0);
    el.innerHTML = '<div class="bloco__topo"><h2>Plano de corte · ' + esc(p.cliente) + ', ' + esc(a.nome) + '</h2><p>Versão ' + v.n + ' aprovada por ' + esc(a.aprov.nome) + ' em ' + E.dataBr(a.aprov.ts) + ' · digital <span class="mono">' + a.aprov.digital + '</span> · ' + tot + ' peças em MDF 18 mm, medidas em cm.</p></div>' +
      '<div class="prancha prancha--plana prancha--mini">' + U.desenho(v, [], a.nome + ', versão aprovada ' + v.n) + '</div>' +
      '<div class="tabela-wrap"><table class="tabela"><thead><tr><th>Módulo</th><th>Peça</th><th>Qtd.</th><th>Medida (cm)</th></tr></thead><tbody>' + pc.map(function (x) { return '<tr><td class="mono">' + x.mod + '</td><td>' + x.nome + '</td><td class="num">' + x.q + '</td><td class="num">' + x.med + '</td></tr>'; }).join('') + '</tbody></table></div>' +
      (a.cortado && a.cortado.n === v.n ? '<p class="dica">Cortado em ' + E.dataBr(a.cortado.ts) + '.</p>' : '<button type="button" class="btn btn--sm" data-liberar-corte="' + corteSel + '">Marcar como enviado à seccionadora</button>');
  }

  /* ---------- peças refeitas ---------- */
  function resultado() {
    var i = E.indicador(), max = Math.max.apply(null, i.meses.map(function (m) { return m.errada + m.outras; })) || 1;
    $('[data-res-sub]').textContent = 'Média de ' + Math.round(i.mediaAntes) + ' por mês antes do ESQUADRO e ' + i.mediaDepois.toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' depois. Cada peça custa em média R$ ' + i.custoPeca + ' de chapa e mão de obra.';
    $('[data-barras]').innerHTML = i.meses.map(function (m) {
      var ini = m.ini === i.inicio;
      return '<div class="barra-col' + (ini ? ' barra-col--ini' : '') + '"><span class="barra-num">' + m.errada + '</span><span class="barra-pilha" style="height:' + Math.round((m.errada + m.outras) / max * 100) + '%"><span class="barra-v barra-v--outras" style="flex:' + m.outras + '"></span><span class="barra-v barra-v--errada" style="flex:' + m.errada + '"></span></span><span class="barra-rot">' + m.rot + '</span></div>';
    }).join('');
    var economia = Math.max(0, (i.mediaAntes - i.mediaDepois) * i.custoPeca);
    $('[data-quebra]').innerHTML = '<div><dt>Antes, por mês</dt><dd>' + Math.round(i.mediaAntes) + '</dd></div><div><dt>Depois, por mês</dt><dd>' + i.mediaDepois.toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + '</dd></div><div><dt>Economia por mês</dt><dd>R$ ' + Math.round(economia).toLocaleString('pt-BR') + '</dd></div><div><dt>Mensalidade</dt><dd>R$ 219</dd></div>';
    var s = $('[data-amb-sel]');
    if (!s.options.length) {
      s.innerHTML = todos().map(function (x) { return '<option value="' + x.p.id + '|' + x.a.id + '">' + esc(x.p.cliente) + ' · ' + esc(x.a.nome) + '</option>'; }).join('');
      $('[data-refeita]').elements.motivo.innerHTML = E.MOTIVOS_REFEITA.map(function (m) { return '<option>' + m + '</option>'; }).join('');
    }
    $('[data-ultimas]').innerHTML = E.db().refeitas.slice().sort(function (a, b) { return b.ts - a.ts; }).slice(0, 6).map(function (r) { return '<li><span>' + E.dataBr(r.ts) + '</span>' + r.qtd + (r.qtd === 1 ? ' peça' : ' peças') + ' · ' + esc(r.cliente) + ' · ' + esc(r.motivo) + '</li>'; }).join('');
  }

  function render() {
    numeros();
    document.querySelectorAll('[data-view]').forEach(function (v) { v.hidden = v.getAttribute('data-view') !== view; });
    document.querySelectorAll('[data-ir]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-ir') === view)); });
    if (view === 'projetos') { lista(); detalhe(); }
    if (view === 'corte') corte();
    if (view === 'resultado') resultado();
  }

  document.addEventListener('click', function (e) {
    var b;
    if ((b = e.target.closest('[data-ir]'))) { view = b.getAttribute('data-ir'); render(); return; }
    if ((b = e.target.closest('[data-sel]'))) { var k = b.getAttribute('data-sel').split('|'); sel = { p: k[0], a: k[1] }; verN = null; editando = null; render(); if (innerWidth < 1000) $('[data-det]').scrollIntoView({ behavior: 'smooth' }); return; }
    if ((b = e.target.closest('[data-ver]'))) { verN = +b.getAttribute('data-ver'); render(); return; }
    if (e.target.closest('[data-link]')) { var lk = E.gerarLink(sel.p, sel.a); aviso('Link gerado, válido até ' + E.dataBr(lk.expira) + '. Na versão real ele vai por e-mail ao cliente.'); return; }
    if (e.target.closest('[data-copiar]')) { var a = E.ambiente(sel.p, sel.a), url = new URL(urlLink(a), location.href).href; if (navigator.clipboard) navigator.clipboard.writeText(url).catch(function () {}); aviso('Link copiado.'); return; }
    if (e.target.closest('[data-liberar]')) { var r = E.liberarCorte(sel.p, sel.a); aviso(r.erro || 'Plano de corte liberado. Ele está na aba Corte.'); return; }
    if ((b = e.target.closest('[data-liberar-corte]'))) { var kk = b.getAttribute('data-liberar-corte').split('|'), r2 = E.liberarCorte(kk[0], kk[1]); aviso(r2.erro || 'Enviado à seccionadora.'); return; }
    if ((b = e.target.closest('[data-corte]'))) { corteSel = b.getAttribute('data-corte'); render(); return; }
    if (e.target.closest('[data-editar]')) { var u = E.ultima(E.ambiente(sel.p, sel.a)); editando = JSON.parse(JSON.stringify({ base: u.base, aereo: u.aereo })); render(); return; }
    if (e.target.closest('[data-cancelar]')) { editando = null; render(); return; }
    if ((b = e.target.closest('[data-mais]'))) { editando = lerEditor(); editando[b.getAttribute('data-mais')].push({ t: 'portas', l: 40 }); render(); return; }
    if ((b = e.target.closest('[data-tirar]'))) { var linha = b.closest('.mod-linha'); linha.parentNode.removeChild(linha); editando = lerEditor(); render(); return; }
    if (e.target.closest('[data-restaurar]')) { E.restaurar(); sel = { p: 'PR-121', a: 'recepcao' }; verN = null; editando = null; corteSel = null; view = 'projetos'; aviso('Demonstração restaurada.'); }
  });
  document.addEventListener('submit', function (e) {
    var f = e.target; e.preventDefault();
    if (f.matches('[data-nova]')) {
      var m = lerEditor(), nota = f.elements.nota.value.trim(), er = f.querySelector('[data-erro-nova]'), msg = '';
      if (!m.base.length) msg = 'Deixe pelo menos um módulo de base.';
      else if (m.base.concat(m.aereo).some(function (x) { return !(x.l >= 20 && x.l <= 240); })) msg = 'Cada módulo precisa ter entre 20 e 240 cm.';
      else if (!E.diff(E.ultima(E.ambiente(sel.p, sel.a)), { base: m.base, aereo: m.aereo }).length) msg = 'Nada mudou em relação à versão atual.';
      else if (nota.length < 4) { msg = 'Escreva o que mudou: é isso que o cliente lê no link.'; f.elements.nota.setAttribute('aria-invalid', 'true'); f.elements.nota.focus(); }
      er.hidden = !msg; er.textContent = msg; if (msg) return;
      editando = null; verN = null; var v = E.novaVersao(sel.p, sel.a, m.base, m.aereo, nota); aviso('v' + v.n + ' salva. O corte fica travado até o novo aceite.'); return;
    }
    if (f.matches('[data-refeita]')) {
      var qt = +f.elements.qtd.value, ee = f.querySelector('[data-erro-ref]');
      if (!(qt >= 1 && qt <= 99)) { ee.hidden = false; ee.textContent = 'Informe de 1 a 99 peças.'; f.elements.qtd.focus(); return; }
      ee.hidden = true; var k = f.elements.amb.value.split('|'); E.registrarRefeita(k[0], k[1], qt, f.elements.motivo.value); aviso(qt + (qt === 1 ? ' peça registrada.' : ' peças registradas.'));
    }
  });
  document.addEventListener('change', function (e) { if (e.target.closest('[data-mods]')) editando = lerEditor(); });

  var tEl = document.createElement('div'); tEl.className = 'toast'; tEl.setAttribute('role', 'status'); document.body.appendChild(tEl);
  var tT;
  function aviso(m) { tEl.textContent = m; tEl.classList.add('on'); clearTimeout(tT); tT = setTimeout(function () { tEl.classList.remove('on'); }, 3500); }

  E.aoMudar(render);
  render();
})();
