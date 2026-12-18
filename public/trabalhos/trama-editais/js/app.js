/* TRAMA: o radar (boletim, perfil, leitura de trecho e conferência) */
(function () {
  'use strict';
  var T = window.TRAMA, U = window.TRAMA_UI, esc = U.esc;
  var $ = function (s) { return document.querySelector(s); };
  function hora(ts) { var d = new Date(ts); return d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }); }
  var view = 'boletim', filtro = 'todos';

  function numeros(b, p) {
    $('[data-numeros]').innerHTML =
      '<div class="numero numero--destaque"><p>Precisão dos alertas</p><b>' + Math.round(p.taxa * 100) + '%</b><small>' + p.relevantes + ' de ' + p.avaliados + ' avaliados serviram</small></div>' +
      '<div class="numero"><p>Servem</p><b>' + b.aderente.length + '</b><small>' + T.brl(b.aderente.reduce(function (a, l) { return a + l.valor; }, 0)) + ' estimados</small></div>' +
      '<div class="numero"><p>Quase</p><b>' + b.parcial.length + '</b><small>conferir o motivo</small></div>' +
      '<div class="numero' + (p.omitidos > p.avisadas ? ' numero--alerta' : '') + '"><p>Perdas na amostra</p><b>' + (p.perda * 100).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + '%</b><small>' + p.omitidos + ' de ' + p.amostra + ' editais conferidos</small></div>';
  }
  function boletim(b) {
    var pf = T.db().perfil;
    $('[data-perfil-resumo]').textContent = Object.keys(pf.tecidos).map(function (k) { return T.TECIDOS[k].nome + ' ' + pf.tecidos[k][0] + '–' + pf.tecidos[k][1] + ' g/m²'; }).join(' · ') + ' · ' + pf.ufs.join(', ') + ' · entrega a partir de ' + pf.prazoMin + ' dias';
    $('[data-filtros]').innerHTML = [['todos', 'Servem e quase', b.aderente.length + b.parcial.length], ['aderente', 'Servem', b.aderente.length], ['parcial', 'Quase', b.parcial.length]].map(function (f) {
      return '<button type="button" data-filtro="' + f[0] + '" aria-pressed="' + (filtro === f[0]) + '">' + f[1] + ' <span>' + f[2] + '</span></button>';
    }).join('');
    var l = filtro === 'todos' ? b.aderente.concat(b.parcial) : b[filtro];
    $('[data-lotes]').innerHTML = l.map(function (x) { return U.cartao(x, true); }).join('') || '<p class="dica">Nenhum item hoje para este perfil. Confira os descartados abaixo.</p>';
    $('[data-desc-sum]').textContent = b.fora.length + ' itens descartados hoje, com o motivo';
    $('[data-desc-mot]').innerHTML = Object.keys(b.motivosFora).sort(function (a, c) { return b.motivosFora[c] - b.motivosFora[a]; }).map(function (k) { return '<li><span>' + esc(k) + '</span><b>' + b.motivosFora[k] + '</b></li>'; }).join('');
    $('[data-desc-lista]').innerHTML = b.fora.map(function (x) { return U.cartao(x, false); }).join('');
  }
  function perfil() {
    var pf = T.db().perfil;
    $('[data-tecidos]').innerHTML = Object.keys(T.TECIDOS).map(function (k) {
      var on = !!pf.tecidos[k], f = pf.tecidos[k] || [150, 200];
      return '<div class="tec__linha"><label class="chk"><input type="checkbox" name="tec" value="' + k + '"' + (on ? ' checked' : '') + '> ' + T.TECIDOS[k].nome + '</label>' +
        '<label class="campo campo--mini"><span>de</span><input type="number" inputmode="numeric" name="min-' + k + '" value="' + f[0] + '" aria-label="' + T.TECIDOS[k].nome + ': gramatura mínima"></label>' +
        '<label class="campo campo--mini"><span>até</span><input type="number" inputmode="numeric" name="max-' + k + '" value="' + f[1] + '" aria-label="' + T.TECIDOS[k].nome + ': gramatura máxima"></label></div>';
    }).join('');
    $('[data-ufs]').innerHTML = T.UFS.map(function (u) { return '<label class="chk"><input type="checkbox" name="uf" value="' + u + '"' + (pf.ufs.indexOf(u) >= 0 ? ' checked' : '') + '> ' + u + '</label>'; }).join('');
    var f = $('[data-perfil]').elements; f.prazoMin.value = pf.prazoMin; f.pecasMin.value = pf.pecasMin; f.pecasMax.value = pf.pecasMax;
  }
  function qualidade(p) {
    var d = T.db();
    $('[data-precisao]').innerHTML = '<b>' + Math.round(p.taxa * 100) + '%</b><span>' + p.relevantes + ' de ' + p.avaliados + ' alertas avaliados serviram</span>';
    $('[data-avaliados]').innerHTML = d.lotes.filter(function (l) { return l.aval && T.aderencia(l, d.perfil).nivel !== 'fora'; }).map(function (l) {
      return '<li><span class="selo selo--' + (l.aval === 'sim' ? 'aderente' : 'fora') + '">' + (l.aval === 'sim' ? 'Serviu' : 'Não serviu') + '</span> ' + esc(l.item) + ' · ' + esc(l.orgao) + '</li>';
    }).join('') || '<li class="dica">Nenhum alerta avaliado ainda.</li>';
    $('[data-perda]').innerHTML = '<b>' + p.omitidos + ' de ' + p.amostra + '</b><span>editais da amostra que o radar não capturou (' + (p.perda * 100).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + '%)</span>';
    $('[data-omitidos]').innerHTML = d.amostra.itens.filter(function (i) { return !i.capturado; }).map(function (i) {
      return '<li><div><b>' + esc(i.edital) + ' · ' + esc(i.orgao) + '</b><span>' + esc(i.motivo) + '</span></div>' + (i.avisado ? '<span class="selo selo--aderente">Avisado em ' + hora(i.avisado) + '</span>' : '<button type="button" class="btn btn--sm" data-avisar="' + i.n + '">Avisar assinantes</button>') + '</li>';
    }).join('');
    $('[data-log]').innerHTML = d.log.slice(0, 6).map(function (l) { return '<li><span>' + hora(l.ts) + '</span>' + esc(l.txt) + '</li>'; }).join('');
  }
  function render() {
    var b = T.boletim(), p = T.precisao();
    numeros(b, p);
    document.querySelectorAll('[data-view]').forEach(function (v) { v.hidden = v.getAttribute('data-view') !== view; });
    document.querySelectorAll('[data-ir]').forEach(function (x) { x.setAttribute('aria-pressed', String(x.getAttribute('data-ir') === view)); });
    if (view === 'boletim') boletim(b);
    if (view === 'perfil') perfil();
    if (view === 'qualidade') qualidade(p);
  }
  function ler() {
    var t = $('[data-trecho]').value.trim(), out = $('[data-leitura]');
    if (t.length < 10) { out.innerHTML = '<p class="erro">Cole o trecho do item, com pelo menos uma frase.</p>'; $('[data-trecho]').focus(); return; }
    var x = T.extrair(t), pf = T.db().perfil, faixa = x.tecido && pf.tecidos[x.tecido], veredito;
    if (!x.tecido) veredito = ['fora', 'Tecido não identificado: o item vai para revisão manual.'];
    else if (!faixa) veredito = ['fora', T.TECIDOS[x.tecido].nome + ' não está no perfil da Fio Firme.'];
    else if (x.gram == null) veredito = ['parcial', 'Gramatura não escrita no item: alerta como "quase" e pede para conferir o anexo.'];
    else if (x.gram >= faixa[0] && x.gram <= faixa[1]) veredito = ['aderente', x.gram + ' g/m² cabe na faixa ' + faixa[0] + '–' + faixa[1] + '.'];
    else veredito = [Math.abs(x.gram - (x.gram < faixa[0] ? faixa[0] : faixa[1])) / faixa[0] <= 0.05 ? 'parcial' : 'fora', x.gram + ' g/m² fora da faixa ' + faixa[0] + '–' + faixa[1] + '.'];
    out.innerHTML = '<div class="bloco__topo"><h2>O que a TRAMA entendeu</h2></div><p class="lote__trecho">' + U.marcar(t, x.achados) + '</p>' +
      '<dl class="lote__dados"><div><dt>Tecido</dt><dd>' + (x.tecido ? T.TECIDOS[x.tecido].nome : 'não achado') + '</dd></div><div><dt>Gramatura</dt><dd>' + (x.gram ? x.gram + ' g/m²' : 'não achada') + '</dd></div><div><dt>Composição</dt><dd>' + esc(x.comp || 'não achada') + '</dd></div></dl>' +
      '<p class="veredito veredito--' + veredito[0] + '"><span class="selo selo--' + veredito[0] + '">' + ({ aderente: 'Serve', parcial: 'Quase', fora: 'Não serve' })[veredito[0]] + '</span> ' + esc(veredito[1]) + '</p>';
  }

  document.addEventListener('click', function (e) {
    var b;
    if ((b = e.target.closest('[data-ir]'))) { view = b.getAttribute('data-ir'); render(); return; }
    if ((b = e.target.closest('[data-filtro]'))) { filtro = b.getAttribute('data-filtro'); render(); return; }
    if ((b = e.target.closest('[data-aval]'))) { var a = b.getAttribute('data-aval').split('|'); T.avaliar(a[0], a[1]); return; }
    if ((b = e.target.closest('[data-ex]'))) { $('[data-trecho]').value = b.getAttribute('data-ex'); ler(); return; }
    if (e.target.closest('[data-ler]')) { ler(); return; }
    if ((b = e.target.closest('[data-avisar]'))) { var it = T.avisarFalha(+b.getAttribute('data-avisar')); if (it) aviso('Aviso registrado para os assinantes: ' + it.edital + '. Na demonstração, nenhum e-mail sai.'); return; }
    if (e.target.closest('[data-conferir]')) { T.conferirAmostra(); aviso('Mais 10 editais conferidos na fonte. Nenhum omitido.'); return; }
    if (e.target.closest('[data-restaurar]')) { T.restaurar(); view = 'boletim'; filtro = 'todos'; aviso('Demonstração restaurada.'); }
  });
  document.addEventListener('submit', function (e) {
    if (!e.target.matches('[data-perfil]')) return;
    e.preventDefault();
    var f = e.target, el = f.elements, er = $('[data-perfil-erro]'), tec = {}, msg = '';
    [].forEach.call(f.querySelectorAll('[aria-invalid]'), function (x) { x.removeAttribute('aria-invalid'); });
    [].forEach.call(f.querySelectorAll('input[name="tec"]:checked'), function (c) {
      var mi = el['min-' + c.value], ma = el['max-' + c.value];
      if (!msg && !(+mi.value > 0 && +ma.value >= +mi.value)) { msg = T.TECIDOS[c.value].nome + ': a gramatura máxima precisa ser maior que a mínima.'; ma.setAttribute('aria-invalid', 'true'); ma.focus(); }
      tec[c.value] = [+mi.value, +ma.value];
    });
    var ufs = [].map.call(f.querySelectorAll('input[name="uf"]:checked'), function (c) { return c.value; });
    if (!msg && !Object.keys(tec).length) msg = 'Marque pelo menos um tecido.';
    if (!msg && !ufs.length) msg = 'Marque pelo menos uma UF.';
    if (!msg && !(+el.prazoMin.value > 0)) { msg = 'Informe o prazo mínimo de entrega.'; el.prazoMin.setAttribute('aria-invalid', 'true'); el.prazoMin.focus(); }
    if (!msg && !(+el.pecasMax.value >= +el.pecasMin.value && +el.pecasMin.value > 0)) { msg = 'O lote máximo precisa ser maior que o mínimo.'; el.pecasMax.setAttribute('aria-invalid', 'true'); el.pecasMax.focus(); }
    er.hidden = !msg; er.textContent = msg;
    if (msg) return;
    var antes = T.boletim(); antes = antes.aderente.length + antes.parcial.length;
    T.salvarPerfil({ tecidos: tec, ufs: ufs, prazoMin: +el.prazoMin.value, pecasMin: +el.pecasMin.value, pecasMax: +el.pecasMax.value, folga: 3 });
    var dep = T.boletim(); dep = dep.aderente.length + dep.parcial.length;
    view = 'boletim'; render(); aviso('Perfil salvo. Alertas: ' + antes + ' → ' + dep + '.');
  });

  var tEl = document.createElement('div'); tEl.className = 'toast'; tEl.setAttribute('role', 'status'); document.body.appendChild(tEl);
  var tT;
  function aviso(m) { tEl.textContent = m; tEl.classList.add('on'); clearTimeout(tT); tT = setTimeout(function () { tEl.classList.remove('on'); }, 3500); }

  T.aoMudar(render);
  render();
})();
