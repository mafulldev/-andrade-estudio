/* LASTRO: painel do escritório (matriz de pendências, conferência, cobrança, auditoria) */
(function () {
  'use strict';
  var L = window.LASTRO;
  var $ = function (s) { return document.querySelector(s); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  var cs = L.competencias();
  var sel = { emp: 'e1', comp: cs[1] };
  var recusando = null;
  var dlg = $('#recusa');

  function abertos(empId, c) { return L.itensDaEmpresa(empId, c).filter(function (i) { return i.status === 'pendente' || i.status === 'recusado'; }); }

  function numeros(d) {
    var aConferir = d.itens.filter(function (i) { return i.status === 'enviado'; }).length;
    var atrasados = d.itens.filter(function (i) { return (i.status === 'pendente' || i.status === 'recusado') && L.atrasado(i.comp); }).length;
    var vencida = cs.filter(function (c) { return L.atrasado(c); }).pop();
    var emDia = vencida ? d.empresas.filter(function (e) { return !abertos(e.id, vencida).length; }).length : d.empresas.length;
    var mes = new Date(); mes.setDate(1); mes.setHours(0, 0, 0, 0);
    var cobr = d.cobrancas.filter(function (c) { return c.ts >= mes.getTime(); }).length;
    $('[data-numeros]').innerHTML = [
      ['Para conferir', String(aConferir), 'envios esperando a equipe'],
      ['Pendências vencidas', String(atrasados), 'documentos fora do prazo'],
      ['Empresas em dia', emDia + ' de ' + d.empresas.length, vencida ? 'no mês de ' + L.rotuloComp(vencida, true) : 'sem mês vencido'],
      ['Cobranças manuais', String(cobr), 'neste mês (meta: cair a cada mês)']
    ].map(function (n) { return '<div class="numero"><p>' + n[0] + '</p><b>' + n[1] + '</b><small>' + n[2] + '</small></div>'; }).join('');
  }

  function matriz(d) {
    $('[data-matriz]').innerHTML = '<thead><tr><th scope="col">Empresa</th>' + cs.map(function (c) { return '<th scope="col">' + L.rotuloComp(c, true) + '<small>prazo ' + L.rotuloPrazo(c) + '</small></th>'; }).join('') + '</tr></thead><tbody>' +
      d.empresas.map(function (e) {
        return '<tr><th scope="row"><b>' + esc(e.nome) + '</b><small>' + L.REGIMES[e.regime] + '</small></th>' + cs.map(function (c) {
          var it = L.itensDaEmpresa(e.id, c), ok = it.filter(function (i) { return i.status === 'aceito' || i.status === 'sem'; }).length;
          var conf = it.filter(function (i) { return i.status === 'enviado'; }).length, ab = abertos(e.id, c).length;
          var cls = ab ? (L.atrasado(c) ? 'cel--atraso' : 'cel--aberto') : conf ? 'cel--conferir' : 'cel--ok';
          var on = sel.emp === e.id && sel.comp === c;
          return '<td><button type="button" class="cel ' + cls + '" data-cel="' + e.id + '|' + c + '" aria-pressed="' + on + '"><b>' + ok + '/' + it.length + '</b><small>' +
            (ab ? ab + (ab === 1 ? ' em aberto' : ' em aberto') : conf ? conf + ' para conferir' : 'fechado') + '</small></button></td>';
        }).join('') + '</tr>';
      }).join('') + '</tbody>';
  }

  function conferencia() {
    var e = L.empresa(sel.emp), itens = L.itensDaEmpresa(sel.emp, sel.comp);
    $('[data-conf-tit]').textContent = e.nome + ' · ' + L.rotuloComp(sel.comp);
    $('[data-conf-sub]').textContent = 'Código ' + e.codigo + ' · contato ' + e.contato;
    $('[data-conf]').innerHTML = itens.map(function (i) {
      return '<li class="doc doc--' + i.status + '"><div class="doc__txt"><p class="doc__nome">' + esc(i.nome) + ' <span class="st st--' + i.status + '">' + L.STATUS[i.status] + '</span></p>' +
        (i.arquivos.length ? '<ul class="arqs">' + i.arquivos.map(function (a) { return '<li>' + esc(a.nome) + ' <small>' + L.kb(a.tam) + '</small></li>'; }).join('') + '</ul>' : '') +
        (i.status === 'recusado' ? '<p class="motivo">Motivo enviado: ' + esc(i.motivo) + '</p>' : '') + '</div>' +
        (i.status === 'enviado' || i.status === 'sem' ? '<div class="doc__acoes"><button type="button" class="btn btn--sm" data-aceitar="' + i.id + '">Aceitar</button><button type="button" class="btn btn--sm btn--ghost" data-recusar="' + i.id + '">Recusar</button></div>' : '') + '</li>';
    }).join('');
    var txt = L.textoCobranca(sel.emp, sel.comp);
    $('[data-cobranca]').hidden = !txt;
    $('[data-cobranca-txt]').value = txt;
  }

  function trilha(d) {
    var f = $('[data-filtro]').value;
    var lista = d.trilha.filter(function (t) { return !f || t.empresa === f; }).sort(function (a, b) { return b.ts - a.ts; }).slice(0, 25);
    $('[data-trilha]').innerHTML = lista.map(function (t) {
      var e = t.empresa ? L.empresa(t.empresa) : null;
      return '<li><span>' + L.dataHora(t.ts) + '</span><b>' + (t.quem === 'cliente' ? esc(e ? e.contato + ' (' + e.nome + ')' : 'Cliente') : 'Escritório') + '</b> ' + esc(t.txt) + '</li>';
    }).join('') || '<li class="vazio">Nada registrado.</li>';
  }

  function tudo() { var d = L.db(); numeros(d); matriz(d); conferencia(); trilha(d); }

  var d0 = L.db();
  $('[data-filtro]').innerHTML += d0.empresas.map(function (e) { return '<option value="' + e.id + '">' + esc(e.nome) + '</option>'; }).join('');
  $('[data-filtro]').addEventListener('change', function () { trilha(L.db()); });

  document.addEventListener('click', function (ev) {
    var b;
    if ((b = ev.target.closest('[data-cel]'))) { var p = b.getAttribute('data-cel').split('|'); sel = { emp: p[0], comp: p[1] }; tudo(); if (innerWidth < 1080) $('[data-conf-bloco]').scrollIntoView({ behavior: 'smooth' }); return; }
    if ((b = ev.target.closest('[data-aceitar]'))) { L.conferir(b.getAttribute('data-aceitar'), true); aviso('Documento aceito. A empresa vê no portal.'); return; }
    if ((b = ev.target.closest('[data-recusar]'))) {
      recusando = b.getAttribute('data-recusar');
      var it = L.db().itens.filter(function (i) { return i.id === recusando; })[0];
      $('[data-recusa-doc]').textContent = it.nome + ' · ' + L.empresa(it.empresa).nome;
      $('[data-recusa]').elements.motivo.value = ''; $('[data-recusa-erro]').hidden = true;
      dlg.showModal(); $('[data-recusa]').elements.motivo.focus(); return;
    }
    if (ev.target.closest('[data-fechar]') || ev.target === dlg) { dlg.close(); return; }
    if (ev.target.closest('[data-copiar]')) {
      var txt = $('[data-cobranca-txt]').value, n = (txt.match(/•/g) || []).length;
      var feito = function () { L.registrarCobranca(sel.emp, sel.comp, n); aviso('Cobrança copiada. Nada foi enviado: cole no canal da empresa.'); };
      if (navigator.clipboard) navigator.clipboard.writeText(txt).then(feito, feito); else { $('[data-cobranca-txt]').select(); feito(); }
      return;
    }
    if (ev.target.closest('[data-isolamento]')) {
      var r = L.testarIsolamento();
      aviso(r.ok ? 'Separação conferida: nenhuma das ' + r.empresas + ' empresas vê dados de outra.' : 'Falha: ' + r.falhas.join('; '));
      return;
    }
    if (ev.target.closest('[data-restaurar]')) { L.restaurar(); aviso('Demonstração restaurada.'); }
  });
  $('[data-recusa]').addEventListener('submit', function (ev) {
    var m = ev.target.elements.motivo.value.trim();
    if (m.length < 4) { ev.preventDefault(); $('[data-recusa-erro]').hidden = false; return; }
    L.conferir(recusando, false, m); recusando = null;
    aviso('Recusado. O motivo já aparece no portal da empresa.');
  });

  var tEl = document.createElement('div'); tEl.className = 'toast'; tEl.setAttribute('role', 'status'); document.body.appendChild(tEl);
  var tT;
  function aviso(m) { tEl.textContent = m; tEl.classList.add('on'); clearTimeout(tT); tT = setTimeout(function () { tEl.classList.remove('on'); }, 4200); }

  L.aoMudar(tudo);
  tudo();
})();
