/* NASCENTE: painel da loja (pedidos, devolução, trocas a vencer, compatibilidade, estoque) */
(function () {
  'use strict';
  var N = window.NASCENTE;
  var $ = function (s) { return document.querySelector(s); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function hora(ts) { var d = new Date(ts); return d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }) + ' ' + d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }); }
  var filtro = 'todos', sel = null;

  function numeros(d) {
    var r = N.recompra90(d), tr = N.trocas(30).filter(function (t) { return !t.pedido.lembreteFeito; });
    var envia = d.pedidos.filter(function (p) { return p.status === 'pago'; }).length;
    var dev = d.pedidos.filter(function (p) { return p.motivoTipo === 'incompativel'; }).length;
    var pct = r.base ? Math.round(r.voltou / r.base * 100) : 0;
    $('[data-numeros]').innerHTML =
      '<div class="numero numero--destaque"><p>Recompra até 90 dias da troca</p><b>' + pct + '%</b><small>' + r.voltou + ' de ' + r.base + ' clientes com a troca vencida</small></div>' +
      '<div class="numero"><p>Pedidos a enviar</p><b>' + envia + '</b><small>pagos, ainda sem envio</small></div>' +
      '<div class="numero"><p>Trocas para avisar</p><b>' + tr.length + '</b><small>vencidas ou em até 30 dias</small></div>' +
      '<div class="numero"><p>Devoluções por encaixe</p><b>' + dev + '</b><small>cada uma pede revisar a tabela</small></div>';
  }

  function abas(d) {
    var c = { todos: d.pedidos.length };
    Object.keys(N.STATUS).forEach(function (k) { c[k] = d.pedidos.filter(function (p) { return p.status === k; }).length; });
    $('[data-abas]').innerHTML = [['todos', 'Todos']].concat(Object.keys(N.STATUS).map(function (k) { return [k, N.STATUS[k]]; })).map(function (a) {
      return '<button type="button" data-aba="' + a[0] + '" aria-pressed="' + (filtro === a[0]) + '">' + a[1] + ' <span>' + c[a[0]] + '</span></button>';
    }).join('');
  }
  function lista(d) {
    var ps = d.pedidos.filter(function (p) { return filtro === 'todos' || p.status === filtro; });
    $('[data-peds]').innerHTML = ps.map(function (p) {
      return '<li><button type="button" class="ped" data-ped="' + p.id + '" aria-pressed="' + (sel === p.id) + '"><span class="ped__l1"><b>' + p.id + '</b><span class="st st--' + p.status + '">' + N.STATUS[p.status] + '</span></span>' +
        '<span class="ped__l2">' + esc(p.nome) + (p.kit ? ' · kit' : '') + '</span><span class="ped__l3">' + N.dataBr(p.criado) + ' · ' + p.itens.map(function (i) { return i.qtd + '× ' + i.ref; }).join(', ') + ' · ' + N.brl(p.total) + '</span></button></li>';
    }).join('') || '<li class="vazio">Nenhum pedido neste filtro.</li>';
  }
  function detalhe(d) {
    var p = d.pedidos.filter(function (x) { return x.id === sel; })[0];
    if (!p) { $('[data-det-tit]').textContent = 'Pedido'; $('[data-det-sub]').textContent = ''; $('[data-det]').innerHTML = '<p class="vazio">Escolha um pedido na lista.</p>'; return; }
    var c = d.clientes.filter(function (x) { return x.id === p.cliente; })[0] || {};
    $('[data-det-tit]').textContent = p.id;
    $('[data-det-sub]').textContent = N.STATUS[p.status] + ' · ' + N.dataBr(p.criado);
    var h = '';
    if (p.status === 'devolvido') h += '<ul class="alertas"><li>' + esc(p.motivo) + '</li></ul>';
    h += '<dl class="dados"><div><dt>Cliente</dt><dd>' + esc(p.nome) + '</dd></div><div><dt>WhatsApp</dt><dd>' + esc(c.whats || '') + '</dd></div><div><dt>Entrega</dt><dd>' + esc(p.bairro) + '</dd></div>' +
      '<div><dt>Pessoas na casa</dt><dd>' + (c.pessoas || '') + '</dd></div><div><dt>Kit</dt><dd>' + (p.kit ? 'a cada ' + p.kit.meses + ' meses' : 'não') + '</dd></div><div><dt>Próxima troca</dt><dd>' + (p.lembrete ? N.dataBr(p.lembrete) : 'sem lembrete') + '</dd></div></dl>';
    h += '<div class="tabela-wrap"><table class="tabela"><thead><tr><th>Refil</th><th>Para o aparelho</th><th>Qtd.</th><th>Valor</th></tr></thead><tbody>' + p.itens.map(function (i) {
      var r = N.refil(i.ref), a = i.ap ? N.aparelho(i.ap) : null, ok = !a || N.serve(i.ap, i.ref);
      return '<tr><td><b>' + r.id + '</b> ' + esc(r.nome) + '</td><td>' + (a ? esc(a.marca + ' ' + a.modelo) + (ok ? '' : ' <span class="falta">fora da tabela</span>') : '<span class="falta">não informado</span>') + '</td><td>' + i.qtd + '</td><td>' + N.brl(r.preco * i.qtd) + '</td></tr>';
    }).join('') + '</tbody><tfoot><tr><td colspan="3">' + (p.desconto ? 'Desconto do kit −' + N.brl(p.desconto) : 'Total') + '</td><td><b>' + N.brl(p.total) + '</b></td></tr></tfoot></table></div>';
    var ac = [];
    if (p.status === 'pago') ac.push('<button type="button" class="btn" data-mover="enviado">Marcar como enviado</button>');
    if (p.status === 'enviado') ac.push('<button type="button" class="btn" data-mover="entregue">Marcar como entregue</button>');
    if (p.status === 'enviado' || p.status === 'entregue') ac.push('<button type="button" class="btn btn--sec" data-devolver>Registrar devolução</button>');
    if (ac.length) h += '<div class="acoes">' + ac.join('') + '</div>';
    h += '<h3 class="det-h3">Histórico</h3><ul class="hist">' + p.hist.slice().reverse().map(function (x) { return '<li><span>' + hora(x.ts) + '</span>' + esc(x.txt) + '</li>'; }).join('') + '</ul>';
    $('[data-det]').innerHTML = h;
  }

  function mensagem(t) {
    var a = N.aparelho(t.cliente.ap), r = N.refil(t.ref), nome = t.cliente.nome.split(' ')[0];
    return 'Oi, ' + nome + '! Aqui é da NASCENTE Refis. Pelo uso de ' + t.cliente.pessoas + (t.cliente.pessoas === 1 ? ' pessoa' : ' pessoas') + ', o refil do seu ' + a.marca + ' ' + a.modelo +
      (t.atraso > 0 ? ' venceu em ' + N.dataBr(t.data) : ' vence em ' + N.dataBr(t.data)) + '. O ' + r.nome + ' sai por ' + N.brl(r.preco) + ' e chega em 1 dia útil. Quer que eu separe?';
  }
  function lembretes() {
    var tr = N.trocas(30), ks = N.kits();
    $('[data-lembretes]').innerHTML = tr.map(function (t) {
      var feito = t.pedido.lembreteFeito, quando = t.atraso > 0 ? 'venceu há ' + t.atraso + (t.atraso === 1 ? ' dia' : ' dias') : t.atraso === 0 ? 'vence hoje' : 'vence em ' + (-t.atraso) + (t.atraso === -1 ? ' dia' : ' dias');
      return '<li class="lem' + (t.atraso > 0 ? ' lem--atraso' : '') + '"><div class="lem__topo"><p><b>' + esc(t.cliente.nome) + '</b> · ' + esc(N.refil(t.ref).nome) + '</p><span class="st ' + (t.atraso > 0 ? 'st--devolvido' : 'st--pago') + '">' + quando + '</span></div>' +
        '<p class="msg">' + esc(mensagem(t)) + '</p>' +
        (feito ? '<p class="dica">Avisado em ' + hora(feito) + '.</p>' : '<button type="button" class="btn btn--sm" data-copiar="' + t.pedido.id + '">Copiar mensagem</button>') + '</li>';
    }).join('') + ks.map(function (k) {
      return '<li class="lem lem--kit"><div class="lem__topo"><p><b>' + esc(k.cliente.nome) + '</b> · kit a cada ' + k.pedido.kit.meses + ' meses</p><span class="st st--entregue">kit</span></div><p class="dica">Próximo envio automático em ' + N.dataBr(k.proximo) + '. Não precisa avisar.</p></li>';
    }).join('') || '<li class="vazio">Nenhuma troca nos próximos 30 dias.</li>';
  }

  function compat(d) {
    var h = '<thead><tr><th>Aparelho</th>' + N.REFIS.map(function (r) { return '<th title="' + esc(r.nome) + '">' + r.id + '</th>'; }).join('') + '</tr></thead><tbody>';
    N.APARELHOS.forEach(function (a) {
      h += '<tr><td><b>' + esc(a.marca) + '</b> ' + esc(a.modelo) + '<br><small class="dica">' + N.ENCAIXES[a.encaixe] + '</small></td>' + N.REFIS.map(function (r) {
        var on = (d.compat[a.id] || []).indexOf(r.id) >= 0, outro = r.encaixe !== a.encaixe;
        return '<td class="cel-comp"><input type="checkbox" data-comp="' + a.id + '|' + r.id + '"' + (on ? ' checked' : '') + (outro && !on ? ' disabled' : '') + ' aria-label="' + esc(r.nome + ' serve no ' + a.marca + ' ' + a.modelo) + (outro ? ' (encaixe diferente)' : '') + '"></td>';
      }).join('') + '</tr>';
    });
    $('[data-compat]').innerHTML = h + '</tbody>';
    $('[data-log]').innerHTML = d.log.slice(0, 6).map(function (l) { return '<li><span>' + hora(l.ts) + '</span>' + esc(l.txt) + '</li>'; }).join('') || '<li class="vazio">Nenhuma mudança ainda.</li>';
  }
  function estoque() {
    $('[data-estoque]').innerHTML = '<thead><tr><th>Código</th><th>Refil</th><th>Preço</th><th>Em estoque</th></tr></thead><tbody>' + N.REFIS.map(function (r) {
      return '<tr' + (r.estoque <= 0 ? ' class="zerado"' : '') + '><td><b>' + r.id + '</b></td><td>' + esc(r.nome) + '</td><td>' + N.brl(r.preco) + '</td><td><label class="sr" for="e-' + r.id + '">Estoque de ' + esc(r.nome) + '</label><input id="e-' + r.id + '" type="number" min="0" inputmode="numeric" value="' + r.estoque + '" data-est="' + r.id + '"></td></tr>';
    }).join('') + '</tbody>';
  }

  function render() { var d = N.db(); numeros(d); abas(d); lista(d); detalhe(d); lembretes(); compat(d); estoque(); }

  var dlg = $('[data-devol]');
  document.addEventListener('click', function (e) {
    var b;
    if ((b = e.target.closest('[data-aba]'))) { filtro = b.getAttribute('data-aba'); render(); return; }
    if ((b = e.target.closest('[data-ped]'))) { sel = b.getAttribute('data-ped'); render(); if (innerWidth < 1000) $('[data-det-tit]').scrollIntoView({ behavior: 'smooth' }); return; }
    if ((b = e.target.closest('[data-mover]'))) { var st = b.getAttribute('data-mover'); N.atualizar(sel, { status: st }, st === 'enviado' ? 'Saiu para entrega' : 'Entregue ao cliente'); aviso(sel + ': ' + N.STATUS[st].toLowerCase() + '.'); return; }
    if (e.target.closest('[data-devolver]')) {
      var p = N.buscar(sel), i = p.itens[0], a = i.ap ? N.aparelho(i.ap) : null;
      $('[data-devol-sub]').textContent = p.id + ' · ' + p.nome;
      $('[data-devol-par]').textContent = a ? N.refil(i.ref).nome + ' × ' + a.marca + ' ' + a.modelo : 'Pedido sem aparelho informado';
      $('[data-devol-tirar]').hidden = !a;
      $('[data-devol-form]').reset(); dlg.showModal(); return;
    }
    if ((b = e.target.closest('[data-copiar]'))) {
      var id = b.getAttribute('data-copiar'), t = N.trocas(30).filter(function (x) { return x.pedido.id === id; })[0];
      var txt = mensagem(t);
      try { navigator.clipboard.writeText(txt).catch(function () {}); } catch (x) {}
      N.marcarLembrete(id); aviso('Mensagem copiada. Cole no WhatsApp de ' + t.cliente.nome.split(' ')[0] + '.'); return;
    }
    if (e.target.closest('[data-restaurar]')) { N.restaurar(); sel = null; filtro = 'todos'; aviso('Demonstração restaurada.'); }
  });
  $('[data-devol-form]').addEventListener('change', function (e) { if (e.target.name === 'motivo') $('[data-devol-tirar]').querySelector('input').checked = e.target.value === 'incompativel'; });
  dlg.addEventListener('close', function () {
    if (dlg.returnValue !== 'ok') return;
    var f = $('[data-devol-form]').elements, m = f.motivo.value;
    N.devolver(sel, m, f.tirar.checked && !$('[data-devol-tirar]').hidden);
    aviso(sel + ' devolvido.' + (m === 'incompativel' && f.tirar.checked ? ' Combinação tirada da tabela.' : ''));
  });
  document.addEventListener('change', function (e) {
    var t = e.target;
    if (t.matches('[data-comp]')) { var par = t.getAttribute('data-comp').split('|'); var on = N.alternarCompat(par[0], par[1]); aviso(on ? 'Combinação liberada na loja.' : 'Combinação tirada da loja.'); }
    if (t.matches('[data-est]')) { N.ajustarEstoque(t.getAttribute('data-est'), +t.value || 0); aviso('Estoque atualizado.'); }
  });

  var tEl = document.createElement('div'); tEl.className = 'toast'; tEl.setAttribute('role', 'status'); document.body.appendChild(tEl);
  var tT;
  function aviso(m) { tEl.textContent = m; tEl.classList.add('on'); clearTimeout(tT); tT = setTimeout(function () { tEl.classList.remove('on'); }, 3200); }

  N.aoMudar(render);
  render();
})();
