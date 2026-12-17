/* LASTRO: portal da empresa. Só lê dados pelo código da sessão. */
(function () {
  'use strict';
  var L = window.LASTRO;
  var $ = function (s) { return document.querySelector(s); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  var cod = decodeURIComponent(location.hash.slice(1) || '');
  try { cod = cod || sessionStorage.getItem('lastro-sessao') || ''; } catch (x) {}
  var emp = L.empresaPorCodigo(cod);
  if (!emp) { location.replace('index.html#acesso'); return; }
  try { sessionStorage.setItem('lastro-sessao', emp.codigo); } catch (x) {}

  var cs = L.competencias();
  /* abre no mês mais antigo que ainda tem pendência */
  var comp = cs.filter(function (c) { return L.itensDaEmpresa(emp.id, c).some(function (i) { return i.status === 'pendente' || i.status === 'recusado'; }); })[0] || cs[cs.length - 1];

  $('[data-quem]').innerHTML = '<b>' + esc(emp.nome) + '</b><small>' + L.REGIMES[emp.regime] + ' · ' + esc(emp.bairro) + '</small>';
  $('[data-sair]').addEventListener('click', function () { try { sessionStorage.removeItem('lastro-sessao'); } catch (x) {} location.href = 'index.html'; });

  function abertos(c) { return L.itensDaEmpresa(emp.id, c).filter(function (i) { return i.status === 'pendente' || i.status === 'recusado'; }).length; }

  function render() {
    $('[data-comps]').innerHTML = cs.map(function (c) {
      var n = abertos(c);
      return '<button type="button" data-comp="' + c + '" aria-pressed="' + (c === comp) + '">' + L.rotuloComp(c, true) + '<span class="' + (n && L.atrasado(c) ? 'n n--atraso' : 'n') + '">' + (n ? n + ' em aberto' : 'completo') + '</span></button>';
    }).join('');
    var itens = L.itensDaEmpresa(emp.id, comp);
    var feitos = itens.filter(function (i) { return i.status === 'aceito' || i.status === 'sem'; }).length;
    var n = abertos(comp), atraso = L.atrasado(comp);
    $('[data-mes-tit]').textContent = 'Documentos de ' + L.rotuloComp(comp);
    $('[data-mes-sub]').innerHTML = (n ? (atraso ? '<span class="atraso">Prazo vencido em ' + L.rotuloPrazo(comp) + '.</span> ' : 'Prazo: ' + L.rotuloPrazo(comp) + '. ') + n + (n === 1 ? ' item em aberto' : ' itens em aberto') : 'Mês completo do seu lado.') + ' · ' + feitos + ' de ' + itens.length + ' conferidos';
    $('[data-barra]').style.width = Math.round(feitos / itens.length * 100) + '%';
    $('[data-docs]').innerHTML = itens.map(function (i) {
      var doc = L.DOCS[emp.regime].filter(function (x) { return x.id === i.doc; })[0];
      var podeEnviar = i.status === 'pendente' || i.status === 'recusado' || i.status === 'enviado';
      return '<li class="doc doc--' + i.status + '"><div class="doc__txt"><p class="doc__nome">' + esc(i.nome) + ' <span class="st st--' + i.status + '">' + L.STATUS[i.status] + '</span></p>' +
        '<p class="dica">' + esc(doc ? doc.dica : '') + '</p>' +
        (i.status === 'recusado' ? '<p class="motivo">Voltou para correção: ' + esc(i.motivo) + '</p>' : '') +
        (i.arquivos.length ? '<ul class="arqs">' + i.arquivos.map(function (a) { return '<li>' + esc(a.nome) + ' <small>' + L.kb(a.tam) + '</small></li>'; }).join('') + '</ul>' : '') + '</div>' +
        (podeEnviar ? '<div class="doc__acoes"><label class="btn btn--sm"><input type="file" multiple data-enviar="' + i.id + '" class="sr">' + (i.arquivos.length ? 'Enviar mais' : 'Enviar arquivo') + '</label>' +
          (i.status === 'pendente' ? '<button type="button" class="btn btn--sm btn--ghost" data-sem="' + i.id + '">Sem movimento</button>' : '') + '</div>' : '') + '</li>';
    }).join('');
    $('[data-trilha]').innerHTML = L.trilhaDaEmpresa(emp.id).slice(0, 12).map(function (t) {
      return '<li><span>' + L.dataHora(t.ts) + '</span><b>' + (t.quem === 'cliente' ? emp.contato : 'Escritório') + '</b> ' + esc(t.txt) + '</li>';
    }).join('');
  }

  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-comp]');
    if (b) { comp = b.getAttribute('data-comp'); render(); return; }
    b = e.target.closest('[data-sem]');
    if (b) { L.semMovimento(emp.id, b.getAttribute('data-sem')); aviso('Marcado como sem movimento. O escritório confere.'); }
  });
  document.addEventListener('change', function (e) {
    var inp = e.target.closest('[data-enviar]'); if (!inp || !inp.files.length) return;
    var arqs = Array.prototype.map.call(inp.files, function (f) { return { nome: f.name, tam: f.size, tipo: f.type }; });
    var r = L.enviar(emp.id, inp.getAttribute('data-enviar'), arqs);
    aviso(r.erro ? 'Não foi possível enviar.' : arqs.length + (arqs.length === 1 ? ' arquivo enviado' : ' arquivos enviados') + '. O escritório confere em até 1 dia útil.');
  });

  var tEl = document.createElement('div'); tEl.className = 'toast'; tEl.setAttribute('role', 'status'); document.body.appendChild(tEl);
  var tT;
  function aviso(m) { tEl.textContent = m; tEl.classList.add('on'); clearTimeout(tT); tT = setTimeout(function () { tEl.classList.remove('on'); }, 4000); }

  L.aoMudar(render);
  render();
})();
