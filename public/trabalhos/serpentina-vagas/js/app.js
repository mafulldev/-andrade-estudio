/* SERPENTINA: painel do recrutador */
(function () {
  'use strict';
  var S = window.SERPENTINA, U = window.SERPENTINA_UI, esc = U.esc;
  var $ = function (s) { return document.querySelector(s); };
  var view = 'vagas', vagaSel = null, recusando = null;
  var ETAPA = { nova: 'Nova', entrevista: 'Entrevista', contratado: 'Contratado', recusado: 'Recusado' };
  var ST = { ativa: 'Ativa', expirada: 'Expirada', encerrada: 'Encerrada' };

  function toast(t) { var el = $('.toast'); if (!el) { el = document.createElement('div'); el.className = 'toast'; el.setAttribute('role', 'status'); document.body.appendChild(el); } el.textContent = t; el.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(function () { el.classList.remove('on'); }, 3400); }
  function n1(x) { return x.toLocaleString('pt-BR', { maximumFractionDigits: 1 }); }

  $('[data-certs-pub]').innerHTML = Object.keys(S.CERTS).map(function (k) { return '<label class="marca"><input type="checkbox" name="certs" value="' + k + '"> ' + esc(S.CERTS[k]) + '</label>'; }).join('');
  $('[data-publicar]').elements.cidade.innerHTML = Object.keys(S.CIDADES).map(function (k) { return '<option value="' + k + '">' + esc(S.CIDADES[k].nome) + (S.CIDADES[k].ativa ? '' : ' (lista de espera)') + '</option>'; }).join('');

  function numeros() {
    var i = S.indicador(), at = S.ativasProprias(), novas = S.db().candidaturas.filter(function (a) { return a.etapa === 'nova' && at.some(function (v) { return v.id === a.vaga; }); }).length;
    $('[data-numeros]').innerHTML =
      '<div class="numero numero--destaque"><p>Entrevistas por vaga paga</p><b>' + n1(i.porVaga) + '</b><small>' + i.entrevistas + ' entrevistas em ' + i.vagas + ' vagas</small></div>' +
      '<div class="numero"><p>Vagas ativas</p><b>' + at.length + ' de ' + S.LIMITE_ATIVAS + '</b><small>no plano mensal</small></div>' +
      '<div class="numero' + (novas ? ' numero--alerta' : '') + '"><p>Candidaturas novas</p><b>' + novas + '</b><small>esperando triagem</small></div>' +
      '<div class="numero"><p>Contratados</p><b>' + i.contratados + '</b><small>desde a primeira vaga</small></div>';
  }
  function vagas() {
    var d = S.db(), own = d.vagas.filter(function (v) { return v.propria; }).sort(function (a, b) { return (a.status === 'ativa' ? 0 : a.status === 'expirada' ? 1 : 2) - (b.status === 'ativa' ? 0 : b.status === 'expirada' ? 1 : 2) || b.criada - a.criada; });
    $('[data-limite]').textContent = S.ativasProprias().length + ' de ' + S.LIMITE_ATIVAS + ' vagas ativas no plano.';
    $('[data-minhas-vagas]').innerHTML = own.map(function (v) {
      var aps = d.candidaturas.filter(function (a) { return a.vaga === v.id; }).length, dias = S.diasRestantes(v);
      return '<li class="mv mv--' + v.status + '"><div class="mv__topo"><b>' + esc(v.titulo) + '</b><span class="st st--' + v.status + '">' + ST[v.status] + (v.status === 'ativa' ? ' · ' + dias + (dias === 1 ? ' dia' : ' dias') : '') + '</span></div>' +
        '<p class="dica">' + v.id + ' · ' + U.faixa(v) + ' · ' + aps + (aps === 1 ? ' candidatura' : ' candidaturas') + (v.destaque ? ' · destaque' : '') + '</p>' + U.chips(v.certs) +
        '<div class="acoes">' + (aps ? '<button type="button" class="btn btn--sm btn--sec" data-ver="' + v.id + '">Ver candidatos</button>' : '') +
        (v.status === 'ativa' ? '<button type="button" class="link" data-encerrar="' + v.id + '">Encerrar</button><button type="button" class="link link--neutro" data-vencer="' + v.id + '">Simular 30 dias</button>' : '') +
        (v.status === 'expirada' ? '<button type="button" class="btn btn--sm" data-renovar="' + v.id + '">Renovar por 30 dias</button>' : '') + '</div></li>';
    }).join('');
  }
  function candidatos() {
    var d = S.db(), own = d.vagas.filter(function (v) { return v.propria && d.candidaturas.some(function (a) { return a.vaga === v.id; }); });
    if (!vagaSel || !own.some(function (v) { return v.id === vagaSel; })) vagaSel = (own.filter(function (v) { return v.status === 'ativa'; })[0] || own[0] || {}).id;
    var sel = $('[data-vaga-sel]');
    sel.innerHTML = own.map(function (v) { return '<option value="' + v.id + '">' + esc(v.titulo) + ' (' + ST[v.status].toLowerCase() + ')</option>'; }).join('');
    sel.value = vagaSel;
    if (!vagaSel) { $('[data-cands]').innerHTML = '<li class="vazio">Nenhuma candidatura ainda.</li>'; return; }
    $('[data-cands]').innerHTML = S.candidaturasDe(vagaSel).map(function (x) {
      var t = x.c.turma ? S.TURMAS.filter(function (y) { return y.id === x.c.turma; })[0] : null, a = x.ap;
      var acoes = a.etapa === 'nova' ? '<button type="button" class="btn btn--sm" data-etapa="entrevista" data-ap="' + a.id + '">Chamar para entrevista</button><button type="button" class="link" data-recusar="' + a.id + '">Recusar</button>'
        : a.etapa === 'entrevista' ? '<button type="button" class="btn btn--sm" data-etapa="contratado" data-ap="' + a.id + '">Contratar</button><button type="button" class="link" data-recusar="' + a.id + '">Recusar</button>' : '';
      var rec = recusando === a.id ? '<div class="recusa"><label class="campo"><span>Motivo</span><select data-motivo="' + a.id + '"><option value="">Escolha</option>' + S.MOTIVOS.map(function (m) { return '<option>' + esc(m) + '</option>'; }).join('') + '</select></label><p class="erro" data-erro-rec="' + a.id + '" hidden></p><button type="button" class="btn btn--sm btn--sec" data-confirmar-rec="' + a.id + '">Confirmar recusa</button></div>' : '';
      return '<li class="cand' + (x.faltam.length ? ' cand--falta' : '') + '"><div class="cand__topo"><b>' + esc(x.c.nome) + '</b><span class="st st--' + a.etapa + '">' + ETAPA[a.etapa] + '</span></div>' +
        '<p class="dica">' + (t ? 'Turma ' + esc(t.nome) + ' · forma em ' + esc(t.formam) : x.c.anos + (x.c.anos === 1 ? ' ano' : ' anos') + ' de experiência') + ' · ' + esc(x.c.bairro || 'Campinas') + ' · celular final ' + esc(x.c.tel) + '</p>' +
        U.chips(S.db().vagas.filter(function (v) { return v.id === vagaSel; })[0].certs, x.c.certs) +
        (x.faltam.length ? '<p class="falta">Falta: ' + x.faltam.map(function (c) { return esc(S.CERTS[c]); }).join(', ') + '</p>' : '<p class="tem">Tem todas as certificações pedidas.</p>') +
        (a.motivo ? '<p class="dica">Motivo: ' + esc(a.motivo) + '</p>' : '') + '<div class="acoes">' + acoes + '</div>' + rec + '</li>';
    }).join('');
  }
  function base() {
    $('[data-cidades]').innerHTML = S.liquidez().map(function (c) {
      return '<li class="cid' + (c.ativa ? '' : ' cid--espera') + '"><div class="cand__topo"><b>' + esc(c.nome) + '</b><span class="st st--' + (c.ativa ? 'ativa' : 'expirada') + '">' + (c.ativa ? 'Aberta' : 'Lista de espera') + '</span></div><p class="dica">' +
        (c.ativa ? c.candidatos + ' técnicos, ' + c.deTurma + ' de turmas parceiras · ' + c.alertas + ' alertas ativos' : c.espera + ' técnicos e empresas esperando · abre quando houver uma turma parceira') + '</p></li>';
    }).join('');
    $('[data-turmas]').innerHTML = '<thead><tr><th>Turma</th><th>Escola</th><th>Forma em</th><th class="num">No mural</th><th class="num">Entrevistas</th><th class="num">Contratados</th></tr></thead><tbody>' +
      S.turmas().map(function (t) { return '<tr><td>' + esc(t.t.nome) + '</td><td>' + esc(t.escola.nome) + '</td><td>' + esc(t.t.formam) + '</td><td class="num">' + t.cadastrados + '</td><td class="num">' + t.ent + '</td><td class="num">' + t.contratados + '</td></tr>'; }).join('') + '</tbody>';
    var d = S.db();
    $('[data-disparos]').innerHTML = d.disparos.length ? d.disparos.map(function (x) {
      var v = d.vagas.filter(function (y) { return y.id === x.vaga; })[0];
      return '<li><b>' + esc(v.titulo) + '</b> · ' + x.alertas + (x.alertas === 1 ? ' alerta' : ' alertas') + (x.turmas.length ? ' e as turmas ' + x.turmas.map(function (id) { return esc(S.TURMAS.filter(function (t) { return t.id === id; })[0].nome); }).join(', ') : ', nenhuma turma com o perfil completo') + ' · ' + new Date(x.ts).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) + '</li>';
    }).join('') : '<li class="vazio">Publique uma vaga para ver quem receberia o alerta.</li>';
  }
  function resultado() {
    var i = S.indicador();
    $('[data-resultado]').innerHTML = '<thead><tr><th>Vaga</th><th>Publicada</th><th>Situação</th><th class="num">Candidaturas</th><th class="num">Com tudo</th><th class="num">Entrevistas</th><th>Contratou</th></tr></thead><tbody>' +
      i.linhas.slice().reverse().map(function (l) { return '<tr><td>' + esc(l.v.titulo) + '</td><td>' + S.dataCurta(l.v.criada) + '</td><td>' + ST[l.v.status] + '</td><td class="num">' + l.cand + '</td><td class="num">' + l.compat + '</td><td class="num"><b>' + l.ent + '</b></td><td>' + (l.contratado ? 'Sim' : '—') + '</td></tr>'; }).join('') +
      '</tbody><tfoot><tr><td colspan="5"><b>Entrevistas por vaga paga</b></td><td class="num"><b>' + n1(i.porVaga) + '</b></td><td></td></tr></tfoot>';
  }
  function render() {
    numeros();
    document.querySelectorAll('[data-view]').forEach(function (s) { s.hidden = s.dataset.view !== view; });
    document.querySelectorAll('[data-ir]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.ir === view)); });
    ({ vagas: vagas, candidatos: candidatos, base: base, resultado: resultado })[view]();
  }
  function ir(v) { view = v; render(); window.scrollTo({ top: 0, behavior: 'instant' }); }

  document.addEventListener('click', function (e) {
    var t = e.target.closest('button'); if (!t) return;
    var ds = t.dataset;
    if (ds.ir) ir(ds.ir);
    else if (t.hasAttribute('data-restaurar')) { vagaSel = null; recusando = null; S.restaurar(); toast('Demonstração restaurada.'); }
    else if (ds.ver) { vagaSel = ds.ver; ir('candidatos'); }
    else if (ds.encerrar) { var v = S.encerrar(ds.encerrar); toast(v.titulo + ' encerrada. Sai do mural agora.'); }
    else if (ds.vencer) { var v2 = S.vencer(ds.vencer); toast(v2.titulo + ' passou dos 30 dias e expirou sozinha.'); }
    else if (ds.renovar) { var r = S.renovar(ds.renovar); toast(r.erro || r.vaga.titulo + ' voltou ao mural por 30 dias.'); }
    else if (ds.etapa) { S.mover(ds.ap, ds.etapa); recusando = null; toast(ds.etapa === 'entrevista' ? 'Entrevista marcada. Conta no indicador.' : 'Contratação registrada.'); }
    else if (ds.recusar) { recusando = ds.recusar; candidatos(); var s = document.querySelector('[data-motivo="' + recusando + '"]'); if (s) s.focus(); }
    else if (ds.confirmarRec) {
      var id = ds.confirmarRec, m = document.querySelector('[data-motivo="' + id + '"]').value, r2 = S.mover(id, 'recusado', m);
      if (r2.erro) { var b = document.querySelector('[data-erro-rec="' + id + '"]'); b.textContent = r2.erro; b.hidden = false; return; }
      recusando = null; toast('Recusa registrada com o motivo.');
    }
  });
  $('[data-vaga-sel]').addEventListener('change', function (e) { vagaSel = e.target.value; recusando = null; candidatos(); });
  var fp = $('[data-publicar]');
  fp.addEventListener('submit', function (e) {
    e.preventDefault();
    var el = fp.elements, certs = [].map.call(fp.querySelectorAll('[name="certs"]:checked'), function (i) { return i.value; });
    var r = S.publicar({ titulo: el.titulo.value, certs: certs, min: el.min.value, max: el.max.value, cidade: el.cidade.value, turno: el.turno.value, destaque: el.destaque.checked });
    var box = $('[data-erro-pub]');
    [el.titulo, el.min, el.max, el.cidade].forEach(function (x) { x.removeAttribute('aria-invalid'); });
    if (r.erros || r.erro) {
      var p = r.erros ? r.erros[0] : { msg: r.erro }; box.textContent = p.msg; box.hidden = false;
      if (p.campo === 'certs') fp.querySelector('[name="certs"]').focus(); else if (p.campo && el[p.campo]) { el[p.campo].setAttribute('aria-invalid', 'true'); el[p.campo].focus(); }
      return;
    }
    box.hidden = true; fp.reset();
    toast('Publicada. ' + r.alertas + (r.alertas === 1 ? ' alerta' : ' alertas') + ' e ' + r.turmas.length + (r.turmas.length === 1 ? ' turma receberiam' : ' turmas receberiam') + ' o aviso.');
  });
  S.aoMudar(render);
  render();
})();
