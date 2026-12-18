/* MOLDE: painel do instalador */
(function () {
  'use strict';
  var M = window.MOLDE, U = window.MOLDE_UI, esc = U.esc;
  var $ = function (s) { return document.querySelector(s); };
  var view = 'biblioteca', filtro = 'todos', filtroSt = 'todas', atual = null;
  var ST = { rascunho: 'Rascunho', enviada: 'Enviada', aceita: 'Aceita', recusada: 'Recusada' };
  function pct(x) { return Math.round(x * 100) + '%'; }

  function numeros() {
    var i = M.indicador();
    $('[data-numeros]').innerHTML =
      '<div class="numero numero--destaque"><p>Modelos reutilizados em 30 dias</p><b>' + i.reutilizados + ' de ' + i.modelos + '</b><small>usados duas vezes ou mais</small></div>' +
      '<div class="numero"><p>Propostas</p><b>' + i.propostas + '</b><small>' + i.aceitas + ' aceitas</small></div>' +
      '<div class="numero"><p>Taxa de aceite</p><b>' + pct(i.taxa) + '</b><small>das que tiveram resposta</small></div>' +
      '<div class="numero"><p>Tempo para montar</p><b>' + Math.round(i.minutos) + ' min</b><small>média, do modelo ao envio</small></div>';
  }

  function biblioteca() {
    var i = M.indicador(), nov = M.novidades().map(function (m) { return m.id; });
    $('[data-chips]').innerHTML = [['todos', 'Todos']].concat(Object.keys(M.OFICIOS).map(function (k) { return [k, M.OFICIOS[k]]; })).map(function (c) { return '<button type="button" data-filtro="' + c[0] + '" aria-pressed="' + (filtro === c[0]) + '">' + c[1] + '</button>'; }).join('');
    $('[data-bib]').innerHTML = M.MODELOS.filter(function (m) { return filtro === 'todos' || m.oficio === filtro; }).map(function (m) {
      var ref = m.itens.reduce(function (s, x) { return s + (x.opcional ? 0 : x.qtd * x.preco); }, 0), u = i.uso30[m.id] || 0;
      return '<li class="cartao"><div class="cartao__topo"><span class="of of--' + m.oficio + '">' + esc(M.OFICIOS[m.oficio]) + '</span>' + (nov.indexOf(m.id) >= 0 ? '<span class="novo">Revisado</span>' : '') + '</div>' +
        '<b class="cartao__nome">' + esc(m.nome) + '</b><p class="dica">' + esc(m.usoTipico) + '</p>' +
        '<p class="cartao__rev"><b>Rev. ' + m.rev + '</b> ' + esc(m.mudou) + '</p>' +
        '<p class="cartao__pe"><span>' + m.itens.length + ' itens · a partir de ' + M.brl0(ref) + '</span><span>' + (u ? 'usado ' + u + 'x em 30 dias' : 'sem uso em 30 dias') + '</span></p>' +
        '<button type="button" class="btn btn--sm" data-usar="' + m.id + '">Usar este modelo</button></li>';
    }).join('');
  }

  function montar() {
    $('[data-montar-vazio]').hidden = !!atual; $('[data-montar]').hidden = !atual;
    if (!atual) return;
    var m = M.modelo(atual.modelo);
    $('[data-m-titulo]').textContent = (atual.id ? atual.id + ' · ' : '') + m.nome;
    $('[data-m-rev]').textContent = 'Modelo na revisão ' + atual.rev + '. ' + m.mudou;
    if (document.activeElement && document.activeElement.closest && document.activeElement.closest('[data-montar] .bloco')) { previa(); return; }
    $('[data-f="cliente"]').value = atual.cliente; $('[data-f="bairro"]').value = atual.bairro;
    ['prazo', 'garantia', 'pagamento'].forEach(function (k) { $('[data-c="' + k + '"]').value = atual.cond[k]; });
    itens(); previa();
  }
  function itens() {
    $('[data-itens]').innerHTML = '<div class="it it--cab" aria-hidden="true"><span></span><span>Item</span><span>Qtd.</span><span>Preço un.</span><span>Total</span></div>' + atual.itens.map(function (x, i) {
      return '<div class="it' + (x.incluido ? '' : ' it--off') + '"><label class="it__inc"><input type="checkbox" data-inc="' + i + '"' + (x.incluido ? ' checked' : '') + '><span class="sr">Incluir</span></label>' +
        '<label class="it__desc"><span class="sr">Descrição</span><input data-it="' + i + '|desc" value="' + esc(x.desc) + '">' + (x.opcional ? '<small>opcional</small>' : '') + '</label>' +
        '<label><span class="sr">Quantidade</span><input data-it="' + i + '|qtd" type="number" min="0" step="any" inputmode="decimal" value="' + x.qtd + '"></label>' +
        '<label><span class="sr">Preço unitário</span><input data-it="' + i + '|preco" type="number" min="0" step="0.01" inputmode="decimal" value="' + x.preco + '"></label>' +
        '<span class="it__tot" data-tot="' + i + '">' + M.brl(x.incluido ? x.qtd * x.preco : 0) + '</span></div>';
    }).join('');
  }
  function previa() {
    $('[data-previa]').innerHTML = U.folha(atual, M.db().licenca);
    atual.itens.forEach(function (x, i) { var t = document.querySelector('[data-tot="' + i + '"]'); if (t) t.textContent = M.brl(x.incluido ? x.qtd * x.preco : 0); });
  }

  function propostas() {
    var d = M.db();
    $('[data-chips-st]').innerHTML = [['todas', 'Todas']].concat(Object.keys(ST).map(function (k) { return [k, ST[k]]; })).map(function (c) {
      var n = c[0] === 'todas' ? d.propostas.length : d.propostas.filter(function (p) { return p.status === c[0]; }).length;
      return '<button type="button" data-filtro-st="' + c[0] + '" aria-pressed="' + (filtroSt === c[0]) + '">' + c[1] + ' <span>' + n + '</span></button>';
    }).join('');
    $('[data-props]').innerHTML = d.propostas.filter(function (p) { return filtroSt === 'todas' || p.status === filtroSt; }).map(function (p) {
      var m = M.modelo(p.modelo), velha = p.rev !== m.rev;
      return '<li class="prop"><div class="prop__a"><span class="mono">' + p.id + '</span><b>' + esc(p.cliente) + '</b><span class="dica">' + esc(m.nome) + (p.bairro ? ' · ' + esc(p.bairro) : '') + '</span>' + (velha ? '<span class="dica velha">Rev. ' + p.rev + ', o modelo já está na ' + m.rev + '</span>' : '') + '</div>' +
        '<div class="prop__b"><b>' + M.brl(M.valor(p)) + '</b><span class="st st--' + p.status + '">' + ST[p.status] + '</span><span class="dica">' + M.dataBr(p.criada) + ' · ' + esc(p.por) + '</span></div>' +
        '<div class="prop__acoes">' + (p.status === 'enviada' ? '<button type="button" data-st="' + p.id + '|aceita">Aceita</button><button type="button" data-st="' + p.id + '|recusada">Recusada</button>' : '') +
        (p.status === 'rascunho' ? '<button type="button" data-abrir="' + p.id + '">Continuar</button>' : '') +
        '<button type="button" data-dup="' + p.id + '">Usar de novo</button></div></li>';
    }).join('') || '<li class="dica">Nenhuma proposta nesta situação.</li>';
  }

  function licenca() {
    var d = M.db(), i = M.indicador(), max = Math.max.apply(null, M.MODELOS.map(function (m) { return i.uso30[m.id] || 0; }).concat(1));
    $('[data-reuso]').innerHTML = '<ul class="barras">' + M.MODELOS.slice().sort(function (a, b) { return (i.uso30[b.id] || 0) - (i.uso30[a.id] || 0); }).map(function (m) {
      var u = i.uso30[m.id] || 0;
      return '<li><span class="barras__rot">' + esc(m.nome) + '</span><span class="barra"><span class="' + (u >= 2 ? 'quente' : '') + '" style="width:' + Math.round(u / max * 100) + '%"></span></span><b>' + u + '</b></li>';
    }).join('') + '</ul>' +
      (i.nunca.length ? '<p class="dica">Nunca usado pela licença: ' + i.nunca.map(function (m) { return esc(m.nome); }).join(', ') + '. Um sinal para revisar o modelo ou tirar da biblioteca.</p>' : '');
    $('[data-lic-id]').textContent = d.licenca.id;
    $('[data-lic-sub]').textContent = 'Plano de equipe desde ' + M.dataBr(d.licenca.desde) + ' · ' + d.licenca.assentos.length + ' de ' + M.MAX_ASSENTOS + ' lugares em uso.';
    $('[data-assentos]').innerHTML = d.licenca.assentos.map(function (a) { return '<li><span><b>' + esc(a.nome) + '</b> <span class="dica">' + esc(a.papel) + '</span></span>' + (a.papel === 'Titular' ? '' : '<button type="button" class="link" data-tirar="' + esc(a.nome) + '">Tirar</button>') + '</li>'; }).join('');
    $('[data-downloads]').innerHTML = d.downloads.slice(0, 8).map(function (x) { return '<li><span class="mono">' + x.proposta + '</span><span>' + x.formato + ' · ' + esc(x.por) + '</span><span class="dica">' + M.dataBr(x.ts) + '</span></li>'; }).join('');
  }

  function render() {
    numeros();
    document.querySelectorAll('[data-view]').forEach(function (v) { v.hidden = v.getAttribute('data-view') !== view; });
    document.querySelectorAll('.ap-abas [data-ir]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-ir') === view)); });
    if (view === 'biblioteca') biblioteca();
    if (view === 'montar') montar();
    if (view === 'propostas') propostas();
    if (view === 'licenca') licenca();
  }
  function ir(v) { view = v; render(); window.scrollTo(0, 0); }

  document.addEventListener('click', function (e) {
    var b;
    if ((b = e.target.closest('[data-ir]'))) { ir(b.getAttribute('data-ir')); return; }
    if ((b = e.target.closest('[data-filtro]'))) { filtro = b.getAttribute('data-filtro'); render(); return; }
    if ((b = e.target.closest('[data-filtro-st]'))) { filtroSt = b.getAttribute('data-filtro-st'); render(); return; }
    if ((b = e.target.closest('[data-usar]'))) { var mid = b.getAttribute('data-usar'); atual = M.nova(mid); M.marcarVisto(mid); $('[data-m-erro]').hidden = true; ir('montar'); $('[data-f="cliente"]').focus(); return; }
    if ((b = e.target.closest('[data-add-item]'))) { atual.itens.push({ desc: '', un: 'un', qtd: 1, preco: 0, opcional: false, incluido: true }); itens(); previa(); var ins = document.querySelectorAll('[data-it$="|desc"]'); ins[ins.length - 1].focus(); return; }
    if ((b = e.target.closest('[data-salvar]'))) {
      var st = b.getAttribute('data-salvar'), r = M.salvar(atual, st), er = $('[data-m-erro]');
      document.querySelectorAll('[aria-invalid]').forEach(function (x) { x.removeAttribute('aria-invalid'); });
      if (r.erro) { er.hidden = false; er.textContent = r.erro; if (r.campo === 'cliente') { $('[data-f="cliente"]').setAttribute('aria-invalid', 'true'); $('[data-f="cliente"]').focus(); } return; }
      er.hidden = true; var id = r.proposta.id; atual = null; filtroSt = 'todas';
      aviso(st === 'enviada' ? id + ' enviada ao cliente, com o rodapé da licença.' : id + ' salva como rascunho.'); ir('propostas'); return;
    }
    if ((b = e.target.closest('[data-st]'))) { var p = b.getAttribute('data-st').split('|'); M.status(p[0], p[1]); aviso(p[0] + ' marcada como ' + ST[p[1]].toLowerCase() + '.'); return; }
    if ((b = e.target.closest('[data-dup]'))) { atual = M.duplicar(b.getAttribute('data-dup')); $('[data-m-erro]').hidden = true; ir('montar'); $('[data-f="cliente"]').focus(); aviso('Cópia aberta. Escreva o nome do novo cliente.'); return; }
    if ((b = e.target.closest('[data-abrir]'))) { var id2 = b.getAttribute('data-abrir'); atual = JSON.parse(JSON.stringify(M.db().propostas.filter(function (x) { return x.id === id2; })[0])); ir('montar'); return; }
    if ((b = e.target.closest('[data-tirar]'))) { M.tirarAssento(b.getAttribute('data-tirar')); aviso('Lugar liberado na licença.'); return; }
    if (e.target.closest('[data-restaurar]')) { M.restaurar(); atual = null; filtro = 'todos'; filtroSt = 'todas'; ir('biblioteca'); aviso('Demonstração restaurada.'); }
  });
  document.addEventListener('input', function (e) {
    var t = e.target, a;
    if (!atual) return;
    if ((a = t.getAttribute('data-f'))) { atual[a] = t.value; previa(); return; }
    if ((a = t.getAttribute('data-c'))) { atual.cond[a] = t.value; previa(); return; }
    if ((a = t.getAttribute('data-it'))) { var p = a.split('|'), x = atual.itens[+p[0]]; x[p[1]] = p[1] === 'desc' ? t.value : parseFloat(t.value); previa(); return; }
  });
  document.addEventListener('change', function (e) {
    var t = e.target, a;
    if (atual && (a = t.getAttribute('data-inc')) !== null) { atual.itens[+a].incluido = t.checked; t.closest('.it').classList.toggle('it--off', !t.checked); previa(); }
  });
  document.addEventListener('submit', function (e) {
    var f = e.target; if (!f.matches('[data-assento]')) return; e.preventDefault();
    var r = M.addAssento(f.elements.nome.value), er = $('[data-erro-ass]');
    er.hidden = !r.erro; er.textContent = r.erro || '';
    if (r.erro) { f.elements.nome.setAttribute('aria-invalid', 'true'); f.elements.nome.focus(); return; }
    f.elements.nome.removeAttribute('aria-invalid'); f.elements.nome.value = ''; aviso('Pessoa incluída na licença.');
  });

  var tEl = document.createElement('div'); tEl.className = 'toast'; tEl.setAttribute('role', 'status'); document.body.appendChild(tEl);
  var tT;
  function aviso(m) { tEl.textContent = m; tEl.classList.add('on'); clearTimeout(tT); tT = setTimeout(function () { tEl.classList.remove('on'); }, 3500); }

  M.aoMudar(render);
  render();
})();
