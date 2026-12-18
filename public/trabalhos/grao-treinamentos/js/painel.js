/* GRÃO: painel da rede (tempo até concluir, pessoas por loja, cadastro, revisão das aulas) */
(function () {
  'use strict';
  var G = window.GRAO;
  var $ = function (s) { return document.querySelector(s); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function hora(ts) { var d = new Date(ts); return d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }) + ' ' + d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }); }
  var PARADO = 5, filtro = '', revendo = null, novoId = null;

  function ultima(p) { var ts = [p.inicio]; Object.keys(p.prog).forEach(function (k) { if (p.prog[k].em) ts.push(p.prog[k].em); }); return Math.max.apply(null, ts); }
  function pessoas(d) { return d.pessoas.filter(function (p) { return !filtro || p.loja === filtro; }); }

  function lojas() {
    $('[data-lojas]').innerHTML = [['', 'Todas as lojas']].concat(G.LOJAS.map(function (l) { return [l.id, l.nome]; })).map(function (l) {
      return '<button type="button" data-loja="' + l[0] + '" aria-pressed="' + (filtro === l[0]) + '">' + l[1] + '</button>';
    }).join('');
  }
  function numeros(d) {
    var ps = pessoas(d), tt = G.tempoTrilha(filtro), em = ps.filter(function (p) { return !G.situacao(p).concluida; });
    var par = em.filter(function (p) { return Date.now() - ultima(p) >= PARADO * G.DIA; });
    var rev = G.MODULOS.filter(function (m) { return G.revisao(m.id).vencida; });
    $('[data-numeros]').innerHTML =
      '<div class="numero numero--destaque"><p>Tempo até concluir a trilha</p><b>' + (tt ? tt.mediana + (tt.mediana === 1 ? ' dia' : ' dias') : 'sem dado') + '</b><small>' + (tt ? 'mediana de ' + tt.n + (tt.n === 1 ? ' pessoa que concluiu' : ' pessoas que concluíram') : 'ninguém concluiu ainda') + '</small></div>' +
      '<div class="numero"><p>Em treinamento</p><b>' + em.length + '</b><small>de ' + ps.length + ' cadastradas</small></div>' +
      '<div class="numero' + (par.length ? ' numero--alerta' : '') + '"><p>Paradas há ' + PARADO + '+ dias</p><b>' + par.length + '</b><small>' + (par.length ? esc(par.map(function (p) { return p.nome.split(' ')[0]; }).join(', ')) : 'ninguém parado') + '</small></div>' +
      '<div class="numero' + (rev.length ? ' numero--alerta' : '') + '"><p>Aulas para revisar</p><b>' + rev.length + '</b><small>sem revisão há mais de 90 dias</small></div>';
  }
  function tabela(d) {
    var ps = pessoas(d).slice().sort(function (a, b) { return G.situacao(a).pct - G.situacao(b).pct || a.inicio - b.inicio; });
    $('[data-pessoas]').innerHTML = '<thead><tr><th>Pessoa</th><th>Loja</th><th>Progresso</th><th>Dias</th><th>Última atividade</th><th>Código</th></tr></thead><tbody>' + ps.map(function (p) {
      var s = G.situacao(p), u = ultima(p), parado = !s.concluida && Date.now() - u >= PARADO * G.DIA;
      var nota = s.concluida ? '<span class="tag tag--ok">Concluiu em ' + s.dias + (s.dias === 1 ? ' dia' : ' dias') + '</span>' : parado ? '<span class="tag tag--ref">Parada</span>' : s.proximo ? '<span class="dica">Agora: ' + esc(s.proximo.titulo) + '</span>' : '';
      return '<tr' + (p.id === novoId ? ' class="novo-lin"' : '') + '><td><b>' + esc(p.nome) + '</b><br><small class="dica">' + G.CARGOS[p.cargo] + '</small></td><td>' + esc(G.loja(p.loja).nome) + '</td>' +
        '<td class="td-prog"><div class="barra" role="progressbar" aria-label="Progresso de ' + esc(p.nome) + '" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + s.pct + '"><span style="width:' + s.pct + '%"></span></div><small>' + s.feitos + ' de ' + s.total + ' aulas</small> ' + nota + '</td>' +
        '<td>' + s.dias + '</td><td>' + G.dataBr(u) + '</td><td class="mono">' + p.codigo + '</td></tr>';
    }).join('') + '</tbody>';
  }
  function aulas() {
    $('[data-aulas]').innerHTML = G.MODULOS.map(function (m) {
      var r = G.revisao(m.id), pend = r.vencida;
      return '<li class="aula' + (pend ? ' aula--venc' : '') + '"><div class="aula__l1"><h3>' + esc(m.titulo) + '</h3>' + (pend ? '<span class="tag tag--ref">Revisão vencida</span>' : '<span class="tag tag--ok">Em dia</span>') + '</div>' +
        '<p class="dica">Revisor: ' + esc(m.revisor) + ' · última revisão em ' + G.dataBr(r.em) + ' (há ' + r.dias + ' dias) por ' + esc(r.por) + (r.nota ? ' · "' + esc(r.nota) + '"' : '') + '</p>' +
        (revendo === m.id ? '<form class="rev" data-rev="' + m.id + '"><label class="campo campo--pn"><span>O que mudou na aula? (opcional)</span><input name="nota" autocomplete="off" placeholder="Nada mudou"></label><div class="acoes"><button class="btn btn--sm">Confirmar revisão por ' + esc(m.revisor) + '</button><button type="button" class="btn btn--sec btn--sm" data-rev-cancel>Cancelar</button></div></form>'
          : '<button type="button" class="btn btn--sm ' + (pend ? '' : 'btn--sec') + '" data-revisar="' + m.id + '">Marcar como revisada</button>') + '</li>';
    }).join('');
  }
  function log(d) {
    $('[data-log]').innerHTML = d.log.filter(function (l) { return !filtro || !l.loja || l.loja === filtro; }).slice(0, 10).map(function (l) { return '<li><span>' + hora(l.ts) + '</span>' + esc(l.txt) + '</li>'; }).join('') || '<li class="dica">Nada ainda.</li>';
  }
  function render() { var d = G.db(); lojas(); numeros(d); tabela(d); aulas(); log(d); }

  $('[data-sel-loja]').innerHTML = G.LOJAS.map(function (l) { return '<option value="' + l.id + '">' + l.nome + '</option>'; }).join('');
  $('[data-novo]').addEventListener('submit', function (e) {
    e.preventDefault();
    var f = e.target.elements, er = $('[data-novo-erro]');
    if (f.nome.value.trim().length < 3) { er.hidden = false; er.textContent = 'Escreva o nome do novato.'; f.nome.setAttribute('aria-invalid', 'true'); f.nome.focus(); return; }
    er.hidden = true; f.nome.removeAttribute('aria-invalid');
    if (filtro && filtro !== f.loja.value) filtro = f.loja.value;
    var p = G.cadastrar(f.nome.value, f.loja.value, f.cargo.value); novoId = p.id; f.nome.value = ''; render();
    aviso('Código de ' + p.nome.split(' ')[0] + ': ' + p.codigo + '. Entregue no primeiro dia.');
  });
  document.addEventListener('submit', function (e) {
    if (!e.target.matches('[data-rev]')) return;
    e.preventDefault();
    var id = e.target.getAttribute('data-rev'), m = G.mod(id);
    revendo = null; G.revisar(id, m.revisor, e.target.elements.nota.value.trim());
    aviso('Aula "' + m.titulo + '" revisada.');
  });
  document.addEventListener('click', function (e) {
    var b;
    if ((b = e.target.closest('[data-loja]'))) { filtro = b.getAttribute('data-loja'); render(); return; }
    if ((b = e.target.closest('[data-revisar]'))) { revendo = b.getAttribute('data-revisar'); aulas(); var inp = document.querySelector('[data-rev] input'); if (inp) inp.focus(); return; }
    if (e.target.closest('[data-rev-cancel]')) { revendo = null; aulas(); return; }
    if (e.target.closest('[data-restaurar]')) { G.restaurar(); filtro = ''; revendo = null; novoId = null; aviso('Demonstração restaurada.'); }
  });

  var tEl = document.createElement('div'); tEl.className = 'toast'; tEl.setAttribute('role', 'status'); document.body.appendChild(tEl);
  var tT;
  function aviso(m) { tEl.textContent = m; tEl.classList.add('on'); clearTimeout(tT); tT = setTimeout(function () { tEl.classList.remove('on'); }, 4500); }

  G.aoMudar(render);
  render();
})();
