/* DOBRA Embalagens: painel do vendedor técnico */
(function () {
  'use strict';
  var D = window.DOBRA;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function haQuanto(ts) { var m = Math.round((Date.now() - ts) / 60000); if (m < 60) return m < 1 ? 'agora' : 'há ' + m + ' min'; var h = Math.round(m / 60); if (h < 24) return 'há ' + h + ' h'; var d = Math.round(h / 24); return 'há ' + d + (d === 1 ? ' dia' : ' dias'); }
  function dataCurta(ts) { return new Date(ts).toLocaleDateString('pt-BR'); }
  var aba = 'abertas', aberto = null, novos = {}, manterCorpo = false;

  function tipoNome(s) { return D.byId(D.TIPOS, s.tipo).nome; }
  function specTxt(c) { var s = c.spec; return tipoNome(s) + ' ' + s.c + ' × ' + s.l + ' × ' + s.a + ' mm · ' + c.qtd.toLocaleString('pt-BR') + ' un.'; }
  function total(c) { return c.calculo ? c.calculo.total : 0; }

  /* ---------- abas ---------- */
  var ABAS = [['abertas', 'Abertas', ['nova', 'proposta']], ['producao', 'Produção', ['aprovada', 'producao']], ['fechadas', 'Encerradas', ['entregue', 'perdida']], ['todas', 'Todas', null]];
  function abas(db) {
    $('[data-abas]').innerHTML = ABAS.map(function (a) {
      var n = db.cotacoes.filter(function (c) { return !a[2] || a[2].indexOf(c.status) >= 0; }).length;
      return '<button type="button" data-aba="' + a[0] + '" aria-pressed="' + (a[0] === aba) + '">' + a[1] + ' <span>' + n + '</span></button>';
    }).join('');
  }

  /* ---------- números e alerta da tabela ---------- */
  function numeros(db) {
    var lim = Date.now() - 30 * 864e5, cs = db.cotacoes.filter(function (c) { return c.criado >= lim; });
    var abertas = cs.filter(function (c) { return c.status === 'proposta'; });
    var ganhas = cs.filter(function (c) { return ['aprovada', 'producao', 'entregue'].indexOf(c.status) >= 0; });
    var decididas = ganhas.length + cs.filter(function (c) { return c.status === 'perdida'; }).length;
    var ticket = ganhas.length ? ganhas.reduce(function (s, c) { return s + total(c); }, 0) / ganhas.length : 0;
    $('[data-numeros]').innerHTML = [
      ['Cotações', cs.length, 'nos últimos 30 dias'],
      ['Esperando proposta', cs.filter(function (c) { return c.status === 'nova'; }).length, 'responder em até 1 dia útil'],
      ['Em proposta', D.brl(abertas.reduce(function (s, c) { return s + total(c); }, 0)), abertas.length + ' propostas abertas'],
      ['Aprovação', (decididas ? Math.round(ganhas.length / decididas * 100) : 0) + '%', 'ticket médio ' + D.brl(ticket)]
    ].map(function (n) { return '<div class="numero"><p>' + n[0] + '</p><b>' + n[1] + '</b><small>' + n[2] + '</small></div>'; }).join('');
    var dias = Math.floor((Date.now() - db.tabela.atualizada) / 864e5);
    var al = $('[data-alerta-tabela]');
    al.hidden = dias <= 30;
    al.innerHTML = '<b>Tabela de preços parada há ' + dias + ' dias.</b> Papel e papelão mudam de preço todo mês. Confira os valores ao lado antes de mandar propostas.';
    $('[data-tab-data]').textContent = 'Atualizada em ' + dataCurta(db.tabela.atualizada) + (dias > 30 ? ' · desatualizada' : '');
  }

  /* ---------- fila ---------- */
  function fila(db) {
    var a = ABAS.filter(function (x) { return x[0] === aba; })[0];
    var cs = db.cotacoes.filter(function (c) { return !a[2] || a[2].indexOf(c.status) >= 0; });
    $('[data-fila]').innerHTML = cs.length ? '<ul>' + cs.map(function (c) {
      var st = D.byId(D.STATUS, c.status);
      var velha = c.status === 'nova' && c.calculo && c.tabelaDe < db.tabela.atualizada;
      return '<li><button type="button" class="linha' + (novos[c.id] ? ' linha--nova' : '') + '" data-abrir="' + c.id + '">' +
        '<span class="linha__cod mono">' + c.id + '</span>' +
        '<span class="linha__cli"><b>' + esc(c.contato.empresa) + '</b><small>' + specTxt(c) + '</small></span>' +
        '<span class="linha__val">' + (c.calculo ? D.brl(total(c)) : '<em>revisar</em>') + '<small>' + haQuanto(c.criado) + '</small></span>' +
        '<span class="st st--' + st.cor + '">' + st.nome + '</span>' +
        (c.revisao ? '<span class="etq etq--alerta">medida fora do padrão</span>' : '') +
        (velha ? '<span class="etq">tabela antiga</span>' : '') +
        '</button></li>';
    }).join('') + '</ul>' : '<p class="vazio">Nenhuma cotação aqui.</p>';
  }

  /* ---------- tabela de preços ---------- */
  function tabela(db) {
    var t = db.tabela, f = $('[data-tabela]');
    if (f.contains(document.activeElement)) return;
    var linhas = Object.keys(t.materiais).map(function (k) {
      var m = t.materiais[k];
      return '<label class="tl"><span>' + m.nome + '<small>folha ' + m.folha[0] + ' × ' + m.folha[1] + ' mm</small></span><span class="tl__in">R$ <input data-mat="' + k + '" inputmode="decimal" value="' + m.preco.toFixed(2).replace('.', ',') + '"></span></label>';
    }).join('');
    f.innerHTML = '<p class="tl__tit">Preço por folha</p>' + linhas +
      '<label class="tl"><span>Impressão 4 cores<small>por folha</small></span><span class="tl__in">R$ <input data-imp="4cores" inputmode="decimal" value="' + t.impressao['4cores'][0].toFixed(2).replace('.', ',') + '"></span></label>' +
      '<label class="tl"><span>Margem padrão<small>sobre o custo</small></span><span class="tl__in"><input data-margem inputmode="numeric" value="' + t.margem + '"> %</span></label>' +
      '<div class="tl__acoes"><button type="submit" class="btn btn--sm">Salvar tabela de hoje</button><button type="button" class="btn btn--sm btn--ghost" data-reajuste>+8% no papel</button></div>';
  }
  $('[data-tabela]').addEventListener('submit', function (e) {
    e.preventDefault();
    var t = JSON.parse(JSON.stringify(D.db().tabela));
    $$('[data-mat]').forEach(function (i) { var v = D.num(i.value); if (v > 0) t.materiais[i.getAttribute('data-mat')].preco = v; });
    var imp = D.num($('[data-imp]').value); if (imp > 0) t.impressao['4cores'][0] = imp;
    var mg = D.num($('[data-margem]').value); if (mg >= 0 && mg < 200) t.margem = mg;
    document.activeElement.blur();
    D.salvarTabela(t);
    aviso('Tabela salva. Cotações novas já usam os preços de hoje.');
  });
  $('[data-tabela]').addEventListener('click', function (e) {
    if (!e.target.closest('[data-reajuste]')) return;
    $$('[data-mat]').forEach(function (i) { i.value = (D.num(i.value) * 1.08).toFixed(2).replace('.', ','); });
    aviso('Reajuste aplicado nos campos. Clique em salvar para valer.');
  });

  function tudo() { var db = D.db(); abas(db); numeros(db); fila(db); tabela(db); if (aberto) ficha(aberto, true); }

  /* ---------- ficha ---------- */
  var dlg = $('#ficha');
  function desenhoMini(s) { var d = D.desenho(s), m = 16; return '<svg class="planta planta--mini" viewBox="' + (-m) + ' ' + (-m) + ' ' + (d.w + 2 * m) + ' ' + (d.h + 2 * m) + '" style="--esc:' + (Math.max(d.w, d.h) / 300) + '" role="img" aria-label="Planificação">' + d.svg + '</svg>'; }
  function ficha(id, silencioso) {
    var db = D.db(), c = db.cotacoes.filter(function (x) { return x.id === id; })[0];
    if (!c) { fechar(); return; }
    aberto = id; delete novos[id];
    var st = D.byId(D.STATUS, c.status), s = c.spec, k = c.calculo, mat = db.tabela.materiais[s.material];
    var acabs = (s.acabamentos || []).map(function (a) { return D.byId(D.ACABAMENTOS, a).nome; }).join(', ') || 'nenhum';
    $('[data-ficha-topo]').innerHTML = '<p class="mono">' + c.id + ' · ' + st.nome + '</p><h2 id="ficha-titulo">' + esc(c.contato.empresa) + '</h2><p>' + esc(c.contato.nome) + ' · ' + esc(c.contato.email) + ' · WhatsApp ' + esc(c.contato.whats) + '</p>';
    var aberta = c.status === 'nova' || c.status === 'proposta';
    var html = desenhoMini(s) +
      '<dl class="ficha__dados"><dt>Caixa</dt><dd>' + specTxt(c) + '</dd><dt>Material</dt><dd>' + mat.nome + ', produto de ' + String(s.peso).replace('.', ',') + ' kg</dd>' +
      '<dt>Impressão</dt><dd>' + D.byId(D.IMPRESSOES, s.impressao).nome + ' · acabamento: ' + acabs + '</dd><dt>Faca</dt><dd>' + (s.temFaca ? 'já existe no estoque' : 'nova, entra no preço') + '</dd>' +
      (c.contato.obs ? '<dt>Observação</dt><dd>' + esc(c.contato.obs) + '</dd>' : '') + '</dl>';
    if (c.revisao) html += '<div class="msg msg--erro">' + esc(c.motivoRevisao) + '</div>';
    if (k) {
      if (k.avisos && k.avisos.length) html += k.avisos.map(function (a) { return '<div class="msg">' + a + '</div>'; }).join('');
      html += '<table class="conta-tab"><caption>Conta do lote · tabela de ' + dataCurta(c.tabelaDe) + '</caption><tbody>' +
        k.itens.map(function (i) { return '<tr><td>' + i[0] + '</td><td>' + D.brl(i[1], 2) + '</td></tr>'; }).join('') +
        '<tr><td>Margem (' + k.margem + '%)</td><td>' + D.brl(k.total - k.custo, 2) + '</td></tr><tr class="total"><td>Total · ' + D.brl(k.unit, 2) + ' por caixa · ' + k.prazo + ' dias úteis</td><td>' + D.brl(k.total) + '</td></tr></tbody></table>';
    }
    if (aberta) {
      html += '<div class="ajuste"><label class="campo"><span>Lote</span><input data-f-qtd inputmode="numeric" value="' + c.qtd + '"></label>' +
        '<label class="campo"><span>Margem %</span><input data-f-margem inputmode="numeric" value="' + (k ? k.margem : db.tabela.margem) + '"></label>' +
        '<button type="button" class="btn btn--sm btn--ghost" data-acao="recalcular">Recalcular com a tabela de hoje</button></div>';
      html += '<fieldset class="conferencia"><legend>Conferência antes da proposta</legend>' + D.CHECKS.map(function (ch) {
        return '<label class="check"><input type="checkbox" data-check="' + ch.id + '"' + (c.checks[ch.id] ? ' checked' : '') + '><span>' + ch.nome + '</span></label>';
      }).join('') + '</fieldset>';
      html += '<label class="campo"><span>Se perder, o motivo</span><select data-f-motivo>' + D.MOTIVOS.map(function (m) { return '<option>' + m + '</option>'; }).join('') + '</select></label>';
    }
    if (c.status === 'perdida') html += '<p class="msg msg--erro">Perdida: ' + esc(c.motivo) + '</p>';
    html += '<label class="campo"><span>Anotações</span><textarea data-f-notas rows="2" placeholder="Ex.: cliente quer prova física antes">' + esc(c.notas) + '</textarea></label>' +
      '<h3 class="ficha__sub">Histórico</h3><ol class="historico">' + c.historico.slice().reverse().map(function (h) { return '<li><span>' + haQuanto(h.ts) + '</span>' + esc(h.txt) + '</li>'; }).join('') + '</ol>';
    if (!(silencioso && manterCorpo)) $('[data-ficha-corpo]').innerHTML = html;
    var conferido = D.CHECKS.every(function (ch) { return c.checks[ch.id]; });
    var acoes = {
      nova: [['proposta', 'Enviar proposta', !conferido || !k], ['perder', 'Perdida', false, 'ghost']],
      proposta: [['aprovar', 'Aprovada com sinal de 50%', !k], ['proposta', 'Reenviar proposta', !conferido || !k, 'ghost'], ['perder', 'Perdida', false, 'ghost']],
      aprovada: [['produzir', 'Faca pronta: iniciar produção']],
      producao: [['entregar', 'Marcar como entregue']],
      entregue: [['repetir', 'Criar recompra com a mesma faca', false, 'ghost']],
      perdida: [['reabrir', 'Reabrir', false, 'ghost']]
    }[c.status];
    $('[data-ficha-acoes]').innerHTML = acoes.map(function (a) { return '<button type="button" class="btn' + (a[3] ? ' btn--ghost' : '') + '" data-acao="' + a[0] + '"' + (a[2] ? ' disabled' : '') + '>' + a[1] + '</button>'; }).join('') +
      (c.status === 'nova' && !conferido ? '<p class="dica">Marque a conferência para liberar a proposta.</p>' : '');
    if (!silencioso && !dlg.open) { if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', ''); }
  }
  function fechar() { aberto = null; if (dlg.open) dlg.close(); }

  dlg.addEventListener('change', function (e) {
    if (!aberto) return;
    var c = D.db().cotacoes.filter(function (x) { return x.id === aberto; })[0];
    manterCorpo = true;
    if (e.target.matches('[data-check]')) { var ch = Object.assign({}, c.checks); ch[e.target.getAttribute('data-check')] = e.target.checked; D.atualizar(aberto, { checks: ch }); }
    if (e.target.matches('[data-f-notas]')) D.atualizar(aberto, { notas: e.target.value });
    manterCorpo = false;
  });
  dlg.addEventListener('click', function (e) {
    if (e.target === dlg || e.target.closest('[data-fechar]')) { fechar(); return; }
    var b = e.target.closest('[data-acao]'); if (!b || !aberto || b.disabled) return;
    var id = aberto, a = b.getAttribute('data-acao'), db = D.db(), c = db.cotacoes.filter(function (x) { return x.id === id; })[0];
    if (a === 'recalcular') {
      var q = parseInt($('[data-f-qtd]').value.replace(/\D/g, ''), 10) || c.qtd, mg = D.num($('[data-f-margem]').value);
      if (q < 100) { aviso('Lote mínimo de 100 caixas para recalcular.'); return; }
      var spec = Object.assign({}, c.spec, { margem: mg });
      var r = D.calcular(spec, q, db.tabela);
      if (r.erro) { aviso(r.erro); return; }
      D.atualizar(id, { qtd: q, spec: spec, calculo: r, tabelaDe: db.tabela.atualizada, revisao: false }, 'Recalculada: ' + q.toLocaleString('pt-BR') + ' un., margem ' + mg + '%, total ' + D.brl(r.total));
    } else if (a === 'proposta') {
      D.atualizar(id, { status: 'proposta' }, 'Proposta enviada por e-mail com prova digital: ' + D.brl(total(c)));
    } else if (a === 'aprovar') {
      D.atualizar(id, { status: 'aprovada' }, 'Aprovada com sinal de 50%: ' + D.brl(total(c) / 2));
    } else if (a === 'produzir') {
      D.atualizar(id, { status: 'producao' }, 'Faca pronta, entrou em produção');
    } else if (a === 'entregar') {
      D.atualizar(id, { status: 'entregue' }, 'Lote entregue. Faca guardada para recompra');
    } else if (a === 'perder') {
      var m = $('[data-f-motivo]').value; D.atualizar(id, { status: 'perdida', motivo: m }, 'Perdida: ' + m);
    } else if (a === 'reabrir') {
      D.atualizar(id, { status: 'nova', motivo: null }, 'Cotação reaberta');
    } else if (a === 'repetir') {
      var s2 = Object.assign({}, c.spec, { temFaca: true }); delete s2.margem;
      var nova = D.criarCotacao(s2, c.qtd, c.contato);
      D.atualizar(nova.id, {}, 'Recompra criada a partir de ' + c.id + ', faca já existe');
      fechar(); ficha(nova.id); aviso('Recompra ' + nova.id + ' criada, sem custo de faca.'); return;
    }
    aviso('Cotação ' + id + ' atualizada.');
  });
  dlg.addEventListener('close', function () { aberto = null; });

  document.addEventListener('click', function (e) {
    var ab = e.target.closest('[data-aba]'); if (ab) { aba = ab.getAttribute('data-aba'); tudo(); return; }
    var b = e.target.closest('[data-abrir]'); if (b) ficha(b.getAttribute('data-abrir'));
  });
  $('[data-restaurar]').addEventListener('click', function () { fechar(); D.restaurar(); aviso('Demonstração restaurada.'); });

  var conhecidos = D.db().cotacoes.map(function (c) { return c.id; });
  D.aoMudar(function (db) {
    db.cotacoes.forEach(function (c) { if (conhecidos.indexOf(c.id) < 0) { conhecidos.push(c.id); novos[c.id] = true; if (c.id !== aberto) aviso('Nova cotação do site: ' + c.contato.empresa); } });
    tudo();
  });

  var tEl = document.createElement('div'); tEl.className = 'toast'; tEl.setAttribute('role', 'status'); document.body.appendChild(tEl);
  var tT;
  function aviso(m) { tEl.textContent = m; tEl.classList.add('on'); clearTimeout(tT); tT = setTimeout(function () { tEl.classList.remove('on'); }, 3800); }

  tudo();
  var alvo = location.hash.slice(1);
  if (alvo && D.db().cotacoes.some(function (c) { return c.id === alvo; })) ficha(alvo);
})();
