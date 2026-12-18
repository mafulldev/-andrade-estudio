/* SERPENTINA: mural do técnico */
(function () {
  'use strict';
  var S = window.SERPENTINA, U = window.SERPENTINA_UI, esc = U.esc;
  var $ = function (s) { return document.querySelector(s); };
  var minhas = [], aberta = null, enviada = {};

  $('[data-cert]').insertAdjacentHTML('beforeend', Object.keys(S.CERTS).map(function (k) { return '<option value="' + k + '">' + esc(S.CERTS[k]) + '</option>'; }).join(''));
  $('[data-minhas]').innerHTML = Object.keys(S.CERTS).map(function (k) { return '<label class="marca"><input type="checkbox" value="' + k + '"> ' + esc(S.CERTS[k]) + '</label>'; }).join('');
  $('[data-alerta]').elements.cidade.insertAdjacentHTML('beforeend', Object.keys(S.CIDADES).map(function (k) { var c = S.CIDADES[k]; return '<option value="' + k + '">' + esc(c.nome) + (c.ativa ? '' : ' (lista de espera)') + '</option>'; }).join(''));

  function formCand(v) {
    var turmas = S.TURMAS.map(function (t) { var e = S.ESCOLAS.filter(function (x) { return x.id === t.escola; })[0]; return '<option value="' + t.id + '">' + esc(t.nome) + ' · ' + esc(e.nome) + '</option>'; }).join('');
    return '<form class="cand-form" data-cand="' + v.id + '" novalidate><h4>Candidatar-se</h4>' +
      '<div class="grade2"><label class="campo"><span>Nome completo</span><input name="nome" autocomplete="name"></label><label class="campo"><span>Final do celular (4 números)</span><input name="tel" inputmode="numeric" maxlength="4" placeholder="Ex.: 4821"></label></div>' +
      '<label class="campo"><span>Turma (se estuda ou estudou numa escola parceira)</span><select name="turma"><option value="">Não sou de turma parceira</option>' + turmas + '</select></label>' +
      '<p class="dica">As certificações enviadas são as marcadas em "Minhas certificações".</p>' +
      '<label class="aceite"><input type="checkbox" name="aceite"> <span>Aceito que ' + esc(v.empresa) + ' receba meu nome, turma e certificações.</span></label>' +
      '<p class="erro" data-erro-cand hidden></p><button class="btn btn--sm">Enviar candidatura</button></form>';
  }
  function render() {
    var lista = S.mural({ busca: $('[data-busca]').value, cert: $('[data-cert]').value });
    $('[data-contagem]').textContent = lista.length + (lista.length === 1 ? ' vaga aberta' : ' vagas abertas') + (minhas.length ? ', ' + lista.filter(function (v) { return !S.faltam(minhas, v.certs).length; }).length + ' com todas as suas certificações' : '');
    $('[data-vagas]').innerHTML = lista.length ? lista.map(function (v) {
      var f = minhas.length ? S.faltam(minhas, v.certs) : null;
      var acao = '<div class="vaga__acao">' + (f ? (f.length ? '<p class="falta">Falta: ' + f.map(function (c) { return esc(S.CERTS[c]); }).join(', ') + '</p>' : '<p class="tem">Você tem todas as certificações pedidas.</p>') : '') +
        (enviada[v.id] ? '<p class="tem" role="status">' + esc(enviada[v.id]) + '</p>' : aberta === v.id ? formCand(v) : '<button type="button" class="btn btn--sm" data-abrir="' + v.id + '">Candidatar-se</button>') + '</div>';
      return U.vaga(v, { tem: minhas.length ? minhas : null, acao: acao });
    }).join('') : '<p class="vazio">Nenhuma vaga com esse filtro. Crie um alerta ao lado e receba a próxima.</p>';
  }
  $('[data-busca]').addEventListener('input', render);
  $('[data-cert]').addEventListener('change', render);
  $('[data-minhas]').addEventListener('change', function () { minhas = [].map.call(document.querySelectorAll('[data-minhas] input:checked'), function (i) { return i.value; }); render(); });
  document.addEventListener('click', function (e) { var b = e.target.closest('[data-abrir]'); if (b) { aberta = b.dataset.abrir; render(); var f = document.querySelector('[data-cand="' + aberta + '"] input'); if (f) f.focus(); } });
  document.addEventListener('submit', function (e) {
    var f = e.target.closest('[data-cand]'); if (!f) return;
    e.preventDefault();
    var el = f.elements, r = S.candidatar(f.dataset.cand, { nome: el.nome.value, tel: el.tel.value, turma: el.turma.value, certs: minhas, aceite: el.aceite.checked });
    var box = f.querySelector('[data-erro-cand]');
    [el.nome, el.tel].forEach(function (x) { x.removeAttribute('aria-invalid'); });
    if (r.erros || r.erro) {
      var p = r.erros ? r.erros[0] : { msg: r.erro };
      box.textContent = p.msg; box.hidden = false;
      if (p.campo === 'certs') { document.querySelector('[data-minhas] input').focus(); } else if (el[p.campo]) { if (p.campo !== 'aceite') el[p.campo].setAttribute('aria-invalid', 'true'); el[p.campo].focus(); }
      return;
    }
    enviada[r.vaga.id] = 'Candidatura enviada para ' + r.vaga.empresa + '. ' + (r.faltam.length ? 'Você aparece depois de quem tem todas as certificações; falta ' + r.faltam.map(function (c) { return S.CERTS[c]; }).join(', ') + '.' : 'Você tem tudo o que a vaga pede e aparece entre os primeiros.');
    aberta = null; render();
  });
  var fa = $('[data-alerta]');
  fa.addEventListener('submit', function (e) {
    e.preventDefault();
    var el = fa.elements, r = S.criarAlerta({ email: el.email.value, cidade: el.cidade.value, certs: minhas }), box = $('[data-erro-alerta]');
    [el.email, el.cidade].forEach(function (x) { x.removeAttribute('aria-invalid'); });
    if (r.erros) { box.textContent = r.erros[0].msg; box.hidden = false; el[r.erros[0].campo].setAttribute('aria-invalid', 'true'); el[r.erros[0].campo].focus(); return; }
    box.hidden = true;
    var ok = $('[data-ok-alerta]');
    ok.innerHTML = r.espera ? '<h3>Você está na lista de espera.</h3><p>' + esc(r.cidade.nome) + ' ainda não tem turma parceira. Avisamos quando a cidade abrir; ' + r.fila + ' pessoas esperando.</p>'
      : '<h3>Alerta criado.</h3><p>' + (r.alerta.certs.length ? 'Certificações: ' + r.alerta.certs.map(function (c) { return esc(S.CERTS[c]); }).join(', ') + '. ' : 'Todas as vagas da cidade. ') + r.agora + (r.agora === 1 ? ' vaga aberta combina' : ' vagas abertas combinam') + ' agora. Na demonstração nenhum e-mail é enviado.</p>';
    ok.hidden = false; ok.focus();
  });
  S.aoMudar(render);
  render();
})();
