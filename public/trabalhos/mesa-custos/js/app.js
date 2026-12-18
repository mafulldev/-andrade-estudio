/* MESA: área do membro e da organização */
(function () {
  'use strict';
  var M = window.MESA;
  var $ = function (s) { return document.querySelector(s); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var view = 'encontros', casoSel = null, marcados = {};

  function toast(t) { var el = $('.toast'); if (!el) { el = document.createElement('div'); el.className = 'toast'; el.setAttribute('role', 'status'); document.body.appendChild(el); } el.textContent = t; el.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(function () { el.classList.remove('on'); }, 3400); }

  function numeros() {
    var r = M.retorno(), p = M.proximo(), ro = M.rodizio(), d = M.db();
    $('[data-quem]').textContent = M.eu().nome;
    $('[data-numeros]').innerHTML =
      '<div class="numero numero--destaque"><p>Voltam ao segundo encontro</p><b>' + M.pct(r.taxa) + '</b><small>' + r.voltaram + ' de ' + r.novos + ' novos membros</small></div>' +
      '<div class="numero"><p>Próxima mesa</p><b>' + p.inscritos.length + ' de ' + M.VAGAS + '</b><small>' + M.dataLonga(p.quando) + '</small></div>' +
      '<div class="numero"><p>Presença média</p><b>' + M.presencaMedia().toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + '</b><small>pessoas por encontro</small></div>' +
      '<div class="numero' + (ro.maiorPct > 0.4 ? ' numero--alerta' : '') + '"><p>Maior fatia de um moderador</p><b>' + M.pct(ro.maiorPct) + '</b><small>' + esc(ro.maior) + ' · limite saudável 40%</small></div>';
  }

  function encontros() {
    var d = M.db(), futuros = d.encontros.filter(function (e) { return e.quando > Date.now(); }), eu = d.eu;
    $('[data-proximos]').innerHTML = futuros.map(function (e, i) {
      var c = e.caso ? M.caso(e.caso) : null, dentro = e.inscritos.indexOf(eu) >= 0, cheio = e.inscritos.length >= M.VAGAS;
      return '<li class="enc' + (dentro ? ' enc--dentro' : '') + '"><div class="enc__topo"><b>' + M.dataLonga(e.quando) + '</b><span class="st st--' + (dentro ? 'ok' : cheio ? 'cheio' : 'livre') + '">' + (dentro ? 'Você está na lista' : cheio ? 'Mesa cheia' : (M.VAGAS - e.inscritos.length) + ' lugares') + '</span></div>' +
        '<p>' + (c ? esc(c.titulo) : 'Caso a publicar na segunda-feira') + '</p><p class="dica">Moderação: ' + esc(e.mod || 'a definir no rodízio') + ' · ' + e.inscritos.length + ' de ' + M.VAGAS + ' na lista</p>' +
        '<div class="acoes">' + (dentro ? (i === 0 ? '<span class="sala">Sala: link enviado por e-mail na quinta, às 18h</span>' : '') + '<button type="button" class="link" data-cancelar="' + e.id + '">Sair da lista</button>' : '<button type="button" class="btn btn--sm" data-inscrever="' + e.id + '">Entrar na lista</button>') +
        (c && i === 0 ? '<button type="button" class="btn btn--sm btn--sec" data-abrir-caso="' + c.id + '">Montar meu escopo</button>' : '') + '</div></li>';
    }).join('');
    var ps = d.encontros.filter(function (e) { return e.quando < Date.now(); }).reverse();
    $('[data-anteriores]').innerHTML = '<thead><tr><th>Data</th><th>Caso</th><th>Moderação</th><th class="num">Presentes</th></tr></thead><tbody>' + ps.map(function (e) {
      return '<tr><td>' + M.dataCurta(e.quando) + '</td><td>' + esc(M.caso(e.caso).titulo) + '</td><td>' + esc(e.mod) + '</td><td class="num">' + e.presentes.length + (e.presentes.indexOf(d.eu) >= 0 ? ' · você' : '') + '</td></tr>';
    }).join('') + '</tbody>';
  }

  function caso() {
    if (!casoSel) casoSel = M.proximo().caso || M.CASOS[0].id;
    var sel = $('[data-caso-sel]'), p = M.proximo();
    sel.innerHTML = M.CASOS.map(function (c) { return '<option value="' + c.id + '">' + esc(c.titulo) + (c.id === p.caso ? ' (próxima mesa)' : ' (arquivo)') + '</option>'; }).join('');
    sel.value = casoSel;
    var c = M.caso(casoSel), ent = M.entrega(casoSel), mk = marcados[casoSel] || (ent ? ent.marcados.slice() : []);
    marcados[casoSel] = mk;
    var h = '<p class="caso__resumo">' + esc(c.resumo) + '</p><ul class="itens">' + c.itens.map(function (it) {
      var cls = '', nota = '';
      if (ent) {
        var marc = ent.marcados.indexOf(it[0]) >= 0;
        if (it[2] && marc) { cls = 'it--certo'; nota = 'Entra. Você marcou.'; }
        else if (it[2]) { cls = 'it--faltou'; nota = 'Entra e ficou de fora. ' + it[3] + '% dos membros também esqueceram.'; }
        else if (marc) { cls = 'it--sobrou'; nota = 'Não entra: o cliente não pediu. Cobrar isso tira competitividade.'; }
        else { cls = 'it--neutro'; nota = 'Não entra. Você deixou de fora.'; }
      }
      return '<li class="it ' + cls + '"><label class="marca"><input type="checkbox" data-item="' + it[0] + '"' + (mk.indexOf(it[0]) >= 0 ? ' checked' : '') + (ent ? ' disabled' : '') + '> ' + esc(it[1]) + '</label>' + (nota ? '<small>' + nota + '</small>' : '') + '</li>';
    }).join('') + '</ul>';
    if (ent) h += '<div class="placar"><b>' + ent.certos + ' de ' + ent.total + '</b><span>itens do escopo encontrados' + (ent.sobrou.length ? ' · ' + ent.sobrou.length + (ent.sobrou.length === 1 ? ' item a mais' : ' itens a mais') : '') + '</span></div><div class="acoes"><button type="button" class="btn btn--sm btn--sec" data-refazer>Refazer este caso</button></div>';
    else h += '<p class="erro" data-erro-ent hidden></p><div class="acoes"><button type="button" class="btn btn--sm" data-entregar>Entregar meu escopo</button><span class="dica">' + mk.length + (mk.length === 1 ? ' item marcado' : ' itens marcados') + '</span></div>';
    $('[data-caso]').innerHTML = h;
    $('[data-esq]').innerHTML = M.maisEsquecidos().map(function (x) { return '<li><span class="esq__pct">' + x.pct + '%</span><span><b>' + esc(x.item) + '</b><small>' + esc(x.caso.titulo) + '</small></span></li>'; }).join('');
  }

  function rodizio() {
    var d = M.db(), ro = M.rodizio(), fut = d.encontros.filter(function (e) { return e.quando > Date.now(); });
    $('[data-escala]').innerHTML = fut.map(function (e) {
      return '<li class="enc"><div class="enc__topo"><b>' + M.dataLonga(e.quando) + '</b><span class="st st--' + (e.mod ? 'ok' : 'cheio') + '">' + esc(e.mod || 'Sem moderação') + '</span></div>' +
        '<div class="esc-form"><label class="campo"><span>Moderação</span><select data-mod-sel="' + e.id + '"><option value="">Escolha</option>' + M.MODERADORES.map(function (m) { return '<option' + (m === e.mod ? ' selected' : '') + '>' + esc(m) + '</option>'; }).join('') + '</select></label>' +
        '<button type="button" class="btn btn--sm btn--sec" data-designar="' + e.id + '">Salvar</button><button type="button" class="btn btn--sm" data-sortear="' + e.id + '">Sortear</button></div><p class="erro" data-erro-mod="' + e.id + '" hidden></p></li>';
    }).join('');
    $('[data-cache]').textContent = 'Cachê de ' + M.brl(M.CACHE_MOD) + ' por mesa moderada. ' + M.PATROCINIO.nome + ' paga ' + M.PATROCINIO.o_que.toLowerCase().replace('paga o ', 'o ') + '.';
    var max = Math.max.apply(null, M.MODERADORES.map(function (m) { return ro.contagem[m]; }));
    $('[data-rod]').innerHTML = M.MODERADORES.map(function (m) { var n = ro.contagem[m]; return '<div class="rod__lin"><span>' + esc(m) + '</span><span class="barra"><span style="width:' + (n / max * 100).toFixed(0) + '%"></span></span><b>' + n + '</b></div>'; }).join('');
    $('[data-pagar]').innerHTML = ro.aPagar.length ? '<div class="pagar"><p><b>' + ro.aPagar.length + (ro.aPagar.length === 1 ? ' mesa com cachê a pagar' : ' mesas com cachê a pagar') + ': ' + M.brl(ro.valorAPagar) + '</b></p><p class="dica">' + ro.aPagar.map(function (e) { return esc(e.mod) + ' (' + M.dataCurta(e.quando) + ')'; }).join(', ') + '</p><button type="button" class="btn btn--sm" data-pagar-btn>Marcar como pagos</button></div>' : '<p class="tem">Nenhum cachê pendente.</p>';
  }

  function retorno() {
    var r = M.retorno();
    $('[data-coortes]').innerHTML = '<thead><tr><th>Primeiro encontro em</th><th class="num">Novos</th><th class="num">Voltaram</th><th>Taxa</th></tr></thead><tbody>' + r.coortes.map(function (c) {
      return '<tr><td>' + c.mes + '</td><td class="num">' + c.novos + '</td><td class="num">' + c.voltaram + '</td><td><span class="taxa"><span class="barra"><span style="width:' + (c.voltaram / c.novos * 100).toFixed(0) + '%"></span></span><b>' + M.pct(c.voltaram / c.novos) + '</b></span></td></tr>';
    }).join('') + '</tbody><tfoot><tr><td><b>Total</b></td><td class="num">' + r.novos + '</td><td class="num">' + r.voltaram + '</td><td><b>' + M.pct(r.taxa) + '</b></td></tr></tfoot>';
    $('[data-patro]').innerHTML = '<p><b>' + esc(M.PATROCINIO.nome) + '</b></p><p>' + esc(M.PATROCINIO.o_que) + ' (' + M.brl(2 * M.CACHE_MOD) + ' por mês).</p><p class="dica">Aparece no rodapé de todo caso e no convite de cada mesa.</p>';
  }

  function render() {
    numeros();
    document.querySelectorAll('[data-view]').forEach(function (s) { s.hidden = s.dataset.view !== view; });
    document.querySelectorAll('[data-ir]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.ir === view)); });
    ({ encontros: encontros, caso: caso, rodizio: rodizio, retorno: retorno })[view]();
  }
  function ir(v) { view = v; render(); window.scrollTo({ top: 0, behavior: 'instant' }); }

  document.addEventListener('click', function (e) {
    var t = e.target.closest('button'); if (!t) return;
    var ds = t.dataset;
    if (ds.ir) ir(ds.ir);
    else if (t.hasAttribute('data-restaurar')) { casoSel = null; marcados = {}; M.restaurar(); toast('Demonstração restaurada.'); }
    else if (ds.inscrever) { var r = M.inscrever(ds.inscrever); toast(r.erro || 'Seu nome entrou na lista de ' + M.dataLonga(r.e.quando) + '.'); }
    else if (ds.cancelar) { var e2 = M.cancelar(ds.cancelar); toast('Você saiu da lista de ' + M.dataLonga(e2.quando) + '. O lugar volta para a mesa.'); }
    else if (ds.abrirCaso) { casoSel = ds.abrirCaso; ir('caso'); }
    else if (t.hasAttribute('data-entregar')) {
      var r2 = M.entregar(casoSel, marcados[casoSel] || []);
      if (r2.erro) { var b = $('[data-erro-ent]'); b.textContent = r2.erro; b.hidden = false; return; }
      toast('Escopo entregue: ' + r2.ent.certos + ' de ' + r2.ent.total + ' itens encontrados.');
    }
    else if (t.hasAttribute('data-refazer')) { marcados[casoSel] = []; M.refazer(casoSel); }
    else if (ds.designar || ds.sortear) {
      var id = ds.designar || ds.sortear, r3 = ds.sortear ? M.sortear(id) : M.designar(id, document.querySelector('[data-mod-sel="' + id + '"]').value);
      if (r3.erro) { var b2 = document.querySelector('[data-erro-mod="' + id + '"]'); b2.textContent = r3.erro; b2.hidden = false; return; }
      toast(r3.e.mod + ' modera a mesa de ' + M.dataLonga(r3.e.quando) + '.');
    }
    else if (t.hasAttribute('data-pagar-btn')) { var n = M.pagar(); toast(n + (n === 1 ? ' cachê marcado como pago.' : ' cachês marcados como pagos.')); }
  });
  document.addEventListener('change', function (e) {
    var i = e.target.closest('[data-item]');
    if (i) { var mk = marcados[casoSel] || (marcados[casoSel] = []), k = i.dataset.item, pos = mk.indexOf(k); if (i.checked && pos < 0) mk.push(k); if (!i.checked && pos >= 0) mk.splice(pos, 1); var dc = document.querySelector('[data-caso] .acoes .dica'); if (dc) dc.textContent = mk.length + (mk.length === 1 ? ' item marcado' : ' itens marcados'); }
    if (e.target.matches('[data-caso-sel]')) { casoSel = e.target.value; caso(); }
  });
  M.aoMudar(render);
  render();
})();
