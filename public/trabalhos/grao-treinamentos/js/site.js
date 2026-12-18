/* GRÃO: portal do novato (entrar por código, trilha, aula, quiz com correção, certificado) */
(function () {
  'use strict';
  var G = window.GRAO;
  var $ = function (s) { return document.querySelector(s); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var SESS = 'grao-sessao';
  var eu = null, atual = null, view = 'entrar';

  function mostrar(v, foco) {
    view = v;
    document.querySelectorAll('[data-view]').forEach(function (s) { s.hidden = s.getAttribute('data-view') !== v; });
    $('[data-quem]').hidden = !eu;
    if (eu) $('[data-quem-nome]').textContent = eu.nome.split(' ')[0] + ' · ' + G.loja(eu.loja).nome;
    scrollTo(0, 0);
    if (foco === false) return;
    var alvo = foco || document.querySelector('[data-view="' + v + '"] h1');
    if (alvo) { alvo.setAttribute('tabindex', '-1'); alvo.focus({ preventScroll: true }); }
  }
  function entrar(p) {
    eu = p; try { sessionStorage.setItem(SESS, p.id); } catch (x) {}
    renderTrilha(); mostrar('trilha');
  }

  function icone(i) {
    var cores = ['#E9B872', '#7FB89A', '#E58C6A', '#9FB4D9'];
    return '<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="22" fill="' + cores[i % 4] + '"/><text x="24" y="31" text-anchor="middle" font-family="DM Serif Display, Georgia, serif" font-size="22" fill="#3B2A20">' + (i + 1) + '</text></svg>';
  }

  function renderTrilha() {
    eu = G.pessoa(eu.id); var s = G.situacao(eu), t = G.trilha(eu.cargo);
    $('[data-tr-sobre]').textContent = G.CARGOS[eu.cargo] + ' · ' + G.loja(eu.loja).nome + ' · começou em ' + G.dataBr(eu.inicio);
    $('[data-tr-tit]').textContent = s.concluida ? 'Trilha concluída, ' + eu.nome.split(' ')[0] + '.' : 'Olá, ' + eu.nome.split(' ')[0] + '. Faltam ' + (s.total - s.feitos) + (s.total - s.feitos === 1 ? ' aula.' : ' aulas.');
    $('[data-tr-prog]').innerHTML = '<p><b>' + s.feitos + ' de ' + s.total + '</b> aulas</p><div class="barra" role="progressbar" aria-label="Progresso da trilha" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + s.pct + '"><span style="width:' + s.pct + '%"></span></div>' +
      (s.concluida ? '<button type="button" class="btn btn--sm" data-cert-ver>Ver certificado</button>' : '');
    $('[data-mods]').innerHTML = t.map(function (m, i) {
      var pr = eu.prog[m.id], ok = pr && pr.ok, lib = G.liberado(eu, m.id);
      var estado = ok ? '<span class="tag tag--ok">Concluída · ' + pr.nota + '%</span>' : lib ? (pr ? '<span class="tag tag--ref">Refazer quiz · última nota ' + pr.nota + '%</span>' : '<span class="tag">Liberada</span>') : '<span class="tag tag--bloq">Conclua a aula anterior</span>';
      return '<li class="mod' + (ok ? ' mod--ok' : lib ? ' mod--lib' : ' mod--bloq') + '">' + icone(i) + '<div class="mod__txt"><h2>' + esc(m.titulo) + '</h2><p class="dica">' + m.min + ' min · ' + m.passos.length + ' passos · ' + m.quiz.length + ' perguntas</p>' + estado + '</div>' +
        (lib ? '<button type="button" class="btn ' + (ok ? 'btn--sec ' : '') + 'btn--sm" data-aula="' + m.id + '">' + (ok ? 'Rever' : pr ? 'Continuar' : 'Começar') + '<span class="sr"> a aula ' + esc(m.titulo) + '</span></button>' : '') + '</li>';
    }).join('');
  }

  function renderAula(id) {
    atual = G.mod(id);
    var i = G.trilha(eu.cargo).map(function (m) { return m.id; }).indexOf(id);
    $('[data-aula-sobre]').textContent = 'Aula ' + (i + 1) + ' · ' + atual.min + ' min';
    $('[data-aula-tit]').textContent = atual.titulo;
    $('[data-passos]').innerHTML = atual.passos.map(function (p, k) { return '<li class="passo">' + icone(k) + '<div><h2>' + esc(p[0]) + '</h2><p>' + esc(p[1]) + '</p></div></li>'; }).join('');
    $('[data-aula-nq]').textContent = atual.quiz.length;
  }
  function renderQuiz() {
    $('[data-quiz-tit]').textContent = atual.titulo;
    $('[data-resultado]').hidden = true;
    var f = $('[data-quiz]'); f.hidden = false;
    f.innerHTML = atual.quiz.map(function (q, i) {
      return '<fieldset class="perg" data-perg="' + i + '"><legend><span class="perg__n">' + (i + 1) + '</span>' + esc(q.p) + '</legend>' + q.o.map(function (o, k) {
        return '<label class="op"><input type="radio" name="q' + i + '" value="' + k + '"> <span>' + esc(o) + '</span></label>';
      }).join('') + '<p class="erro" data-perg-erro hidden>Escolha uma resposta.</p></fieldset>';
    }).join('') + '<button class="btn">Ver minha nota</button>';
  }
  function corrigir(e) {
    e.preventDefault();
    var f = e.target, resp = [], falta = null;
    atual.quiz.forEach(function (q, i) {
      var m = f.querySelector('input[name="q' + i + '"]:checked'), fs = f.querySelector('[data-perg="' + i + '"]');
      fs.querySelector('[data-perg-erro]').hidden = !!m; fs.classList.toggle('perg--falta', !m);
      if (!m && falta === null) falta = fs;
      resp.push(m ? +m.value : -1);
    });
    if (falta) { falta.querySelector('input').focus(); return; }
    var r = G.responder(eu.id, atual.id, resp);
    if (r.erro) return;
    eu = G.pessoa(eu.id);
    var t = G.trilha(eu.cargo), i = t.map(function (m) { return m.id; }).indexOf(atual.id), prox = t[i + 1];
    var h = '<div class="nota ' + (r.ok ? 'nota--ok' : 'nota--nao') + '"><b>' + r.nota + '%</b><div><h2>' + (r.ok ? 'Aprovado nesta aula.' : 'Ainda não: precisa de 80%.') + '</h2><p>' + (r.ok ? (prox ? 'A aula "' + esc(prox.titulo) + '" foi liberada.' : 'Você concluiu a trilha em ' + r.situacao.dias + (r.situacao.dias === 1 ? ' dia' : ' dias') + '. O gerente já vê no painel.') : 'Leia as correções e refaça. Você pode tentar quantas vezes precisar.') + '</p></div></div>';
    if (r.erradas.length) h += '<h3 class="det-h3">O que revisar</h3><ul class="correcoes">' + r.erradas.map(function (k) { var q = atual.quiz[k]; return '<li><p><b>' + esc(q.p) + '</b></p><p>Resposta certa: ' + esc(q.o[q.c]) + '</p><p class="dica">' + esc(q.porque) + '</p></li>'; }).join('') + '</ul>';
    h += '<div class="acoes">' + (r.ok ? (prox ? '<button type="button" class="btn" data-aula="' + prox.id + '">Ir para a próxima aula</button>' : '<button type="button" class="btn" data-cert-ver>Ver certificado</button>') + '<button type="button" class="btn btn--sec" data-ir="trilha">Voltar à trilha</button>'
      : '<button type="button" class="btn" data-refazer>Refazer o quiz</button><button type="button" class="btn btn--sec" data-ir="aula">Rever a aula</button>') + '</div>';
    f.hidden = true;
    var res = $('[data-resultado]'); res.innerHTML = h; res.hidden = false; res.focus();
  }
  function renderCert() {
    eu = G.pessoa(eu.id); var s = G.situacao(eu), l = G.loja(eu.loja);
    $('[data-cert]').innerHTML = '<p class="sobre">GRÃO Café · Escola de turno</p><h1>Certificado de conclusão</h1><p class="cert__nome">' + esc(eu.nome) + '</p>' +
      '<p>concluiu a trilha de <b>' + G.CARGOS[eu.cargo].toLowerCase() + '</b> na ' + esc(l.nome) + ' em ' + s.dias + (s.dias === 1 ? ' dia' : ' dias') + ', de ' + G.dataBr(eu.inicio) + ' a ' + G.dataBr(s.fim) + '.</p>' +
      '<table class="cert__tab"><thead><tr><th>Aula</th><th>Nota</th><th>Concluída em</th></tr></thead><tbody>' + G.trilha(eu.cargo).map(function (m) { var p = eu.prog[m.id]; return '<tr><td>' + esc(m.titulo) + '</td><td>' + p.nota + '%</td><td>' + G.dataBr(p.em) + '</td></tr>'; }).join('') + '</tbody></table>' +
      '<div class="cert__ass"><div><span></span><p>' + esc(l.gerente) + '<br><small>Gerente da ' + esc(l.nome) + '</small></p></div><p class="mono">Registro ' + eu.codigo + '</p></div>';
  }

  $('[data-entrar]').addEventListener('submit', function (e) {
    e.preventDefault();
    var inp = e.target.elements.cod, p = G.porCodigo(inp.value), er = $('[data-erro]');
    if (!p) { er.hidden = false; er.textContent = inp.value.trim() ? 'Código não encontrado. Confira com o gerente da sua loja.' : 'Digite o código de acesso.'; inp.setAttribute('aria-invalid', 'true'); inp.focus(); return; }
    er.hidden = true; inp.removeAttribute('aria-invalid'); inp.value = ''; entrar(p);
  });
  $('[data-quiz]').addEventListener('submit', corrigir);
  $('[data-quiz]').addEventListener('change', function (e) { var fs = e.target.closest('.perg'); if (fs) { fs.classList.remove('perg--falta'); fs.querySelector('[data-perg-erro]').hidden = true; } });

  document.addEventListener('click', function (e) {
    var b;
    if ((b = e.target.closest('[data-cod]'))) { var f = $('[data-entrar]'); f.elements.cod.value = b.getAttribute('data-cod'); f.requestSubmit(); return; }
    if ((b = e.target.closest('[data-aula]'))) { renderAula(b.getAttribute('data-aula')); mostrar('aula'); return; }
    if (e.target.closest('[data-ir-quiz]') || e.target.closest('[data-refazer]')) { renderQuiz(); mostrar('quiz'); return; }
    if ((b = e.target.closest('[data-ir]'))) { var v = b.getAttribute('data-ir'); if (v === 'trilha') renderTrilha(); mostrar(v); return; }
    if (e.target.closest('[data-cert-ver]')) { renderCert(); mostrar('cert', $('.cert h1')); return; }
    if (e.target.closest('[data-imprimir]')) { window.print(); return; }
    if (e.target.closest('[data-sair]')) { eu = null; try { sessionStorage.removeItem(SESS); } catch (x) {} mostrar('entrar'); }
  });

  G.aoMudar(function () { if (eu && view === 'trilha') renderTrilha(); });
  var salvo = null; try { salvo = sessionStorage.getItem(SESS); } catch (x) {}
  var p0 = salvo && G.pessoa(salvo);
  if (p0) { eu = p0; renderTrilha(); mostrar('trilha'); } else mostrar('entrar', false);
})();
