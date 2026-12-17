/* FAROL: painel da equipe (leads qualificados por regra, visitas, tarifa) */
(function () {
  'use strict';
  var F = window.FAROL;
  var $ = function (s) { return document.querySelector(s); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function quando(ts) { var d = new Date(ts); return d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }) + ' ' + d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }); }
  function diaBr(iso) { var p = iso.split('-'); return p[2] + '/' + p[1]; }
  var ST = { novo: 'Novo', visita: 'Visita marcada', proposta: 'Proposta enviada', perdido: 'Encerrado' };
  var HORAS = ['08:30', '10:30', '14:00', '16:00'];
  var aba = 'novo', sel = null, vistos = null;
  var ABAS = [['novo', 'Novos'], ['visita', 'Visita marcada'], ['proposta', 'Proposta'], ['perdido', 'Encerrados'], ['todos', 'Todos']];

  function numeros(d) {
    var pv = F.proporcaoVisitas(d), el = d.leads.filter(function (l) { return l.elegivel; }).length;
    var mes = new Date(); mes.setDate(1); mes.setHours(0, 0, 0, 0);
    $('[data-numeros]').innerHTML = [
      ['Visitas com lead elegível', pv.total ? Math.round(pv.elegiveis / pv.total * 100) + '%' : '–', pv.elegiveis + ' de ' + pv.total + ' visitas (meta: 90%)'],
      ['Novos para qualificar', String(d.leads.filter(function (l) { return l.status === 'novo'; }).length), 'responder em até 1 dia útil'],
      ['Leads elegíveis', el + ' de ' + d.leads.length, 'pela regra de consumo, região e telhado'],
      ['Potência em visita', F.dec(d.leads.filter(function (l) { return l.status === 'visita'; }).reduce(function (s, l) { return s + l.kwp; }, 0)) + ' kWp', 'somando as visitas marcadas']
    ].map(function (n) { return '<div class="numero"><p>' + n[0] + '</p><b>' + n[1] + '</b><small>' + n[2] + '</small></div>'; }).join('');
    var dias = F.diasDesde(d.tarifa.ref), al = $('[data-tarifa-alerta]');
    al.hidden = dias <= 90;
    al.innerHTML = '<b>Tarifa com ' + dias + ' dias.</b> A referência é de ' + F.dataBr(d.tarifa.ref) + ' e a calculadora do site ainda usa esse valor. Confira o reajuste da distribuidora e atualize abaixo.';
  }

  function lista(d) {
    $('[data-abas]').innerHTML = ABAS.map(function (a) {
      var n = a[0] === 'todos' ? d.leads.length : d.leads.filter(function (l) { return l.status === a[0]; }).length;
      return '<button type="button" data-aba="' + a[0] + '" aria-pressed="' + (a[0] === aba) + '">' + a[1] + ' <span>' + n + '</span></button>';
    }).join('');
    var ls = d.leads.filter(function (l) { return aba === 'todos' || l.status === aba; });
    if (!sel || !d.leads.some(function (l) { return l.id === sel; })) sel = (ls[0] || d.leads[0]).id;
    $('[data-leads]').innerHTML = ls.map(function (l) {
      return '<li><button type="button" class="ld" data-lead="' + l.id + '" aria-pressed="' + (l.id === sel) + '"><span class="ld__l1"><b>' + esc(l.empresa) + '</b><span class="el ' + (l.elegivel ? 'el--sim' : 'el--nao') + '">' + (l.elegivel ? 'Elegível' : 'Fora da regra') + '</span></span>' +
        '<span class="ld__l2">' + esc(l.cidade) + ' · ' + F.num(l.consumo) + ' kWh/mês · ' + F.dec(l.kwp) + ' kWp</span><span class="ld__l3">' + l.id + ' · ' + quando(l.criado) + (l.visita && l.status === 'visita' ? ' · visita ' + diaBr(l.visita.dia) + ' ' + l.visita.hora : '') + '</span></button></li>';
    }).join('') || '<li class="vazio">Nada nesta aba.</li>';
  }

  function proximosDias() {
    var out = [], d = new Date(); d.setHours(12, 0, 0, 0);
    while (out.length < 8) { d.setDate(d.getDate() + 1); if (d.getDay() !== 0 && d.getDay() !== 6) out.push(d.toISOString().slice(0, 10)); }
    return out;
  }

  function detalhe(d) {
    var l = d.leads.filter(function (x) { return x.id === sel; })[0]; if (!l) { $('[data-det]').innerHTML = ''; return; }
    var e = l.entrada, r = F.calcular(e, d.tarifa);
    $('[data-det-tit]').textContent = l.empresa;
    $('[data-det-sub]').textContent = l.id + ' · ' + ST[l.status];
    var html = '<div class="qual ' + (l.elegivel ? 'qual--sim' : 'qual--nao') + '"><b>' + (l.elegivel ? 'Elegível pela regra' : 'Fora da regra') + '</b>' +
      (l.motivos.length ? '<ul>' + l.motivos.map(function (m) { return '<li>' + esc(m) + '</li>'; }).join('') + '</ul>' : '<p>Consumo a partir de 1.000 kWh, cidade atendida e telhado cobrindo 60% ou mais.</p>') + '</div>' +
      '<dl class="ficha-dl"><div><dt>Contato</dt><dd>' + esc(l.nome) + '<br><small>' + esc(l.email) + ' · WhatsApp ' + esc(l.whats) + '</small></dd></div>' +
      '<div><dt>Informado</dt><dd>' + (e.modo === 'conta' ? 'Conta de R$ ' + F.num(e.conta) : F.num(e.consumo) + ' kWh/mês') + ' · ' + F.num(e.area) + ' m² · ' + F.TELHADOS[e.telhado].nome + '</dd></div>' +
      '<div><dt>Estimativa hoje</dt><dd>' + F.dec(r.kwp) + ' kWp · ' + r.paineis + ' painéis · economia ' + F.brl(r.ecoMin) + ' a ' + F.brl(r.ecoMax) + '/mês</dd></div></dl>';
    if (l.status === 'novo' || l.status === 'visita') {
      var dias = proximosDias(), ocup = {};
      d.leads.forEach(function (x) { if (x.status === 'visita' && x.visita && x.id !== l.id) ocup[x.visita.dia + ' ' + x.visita.hora] = x.empresa; });
      html += '<form class="agendar" data-agendar><h3>' + (l.status === 'visita' ? 'Remarcar visita' : 'Marcar visita técnica') + '</h3>' +
        (!l.elegivel ? '<p class="aviso-nao">Lead fora da regra. Marque só se a equipe decidir que vale a visita: ela conta no indicador.</p>' : '') +
        '<div class="agendar__linha"><label class="campo"><span>Dia</span><select name="dia">' + dias.map(function (x) { return '<option value="' + x + '"' + (l.visita && l.visita.dia === x ? ' selected' : '') + '>' + new Date(x + 'T12:00').toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit' }) + '</option>'; }).join('') + '</select></label>' +
        '<label class="campo"><span>Horário</span><select name="hora">' + HORAS.map(function (h) { return '<option' + (l.visita && l.visita.hora === h ? ' selected' : '') + '>' + h + '</option>'; }).join('') + '</select></label></div>' +
        '<p class="dica" data-ocupado></p><button class="btn">' + (l.status === 'visita' ? 'Remarcar' : 'Marcar visita') + '</button></form>';
    }
    html += '<div class="det-acoes">' + (l.status === 'visita' ? '<button type="button" class="btn btn--sm" data-mudar="proposta">Visita feita, proposta enviada</button>' : '') +
      (l.status !== 'perdido' ? '<button type="button" class="btn btn--sm btn--ghost" data-mudar="perdido">Encerrar</button>' : '<button type="button" class="btn btn--sm btn--ghost" data-mudar="novo">Reabrir</button>') + '</div>' +
      '<h3 class="det-h3">Histórico</h3><ol class="hist">' + l.hist.slice().reverse().map(function (h) { return '<li><span>' + quando(h.ts) + '</span> ' + esc(h.txt) + '</li>'; }).join('') + '</ol>';
    $('[data-det]').innerHTML = html;
    var f = $('[data-agendar]');
    if (f) {
      var ver = function () { var k = f.elements.dia.value + ' ' + f.elements.hora.value; $('[data-ocupado]').textContent = ocupHorario(d, l.id, k) ? 'Horário já ocupado: ' + ocupHorario(d, l.id, k) + '.' : 'Horário livre.'; };
      f.addEventListener('change', ver); ver();
    }
  }
  function ocupHorario(d, id, k) { var x = d.leads.filter(function (y) { return y.id !== id && y.status === 'visita' && y.visita && (y.visita.dia + ' ' + y.visita.hora) === k; })[0]; return x ? x.empresa : ''; }

  function agenda(d) {
    var hoje = new Date().toISOString().slice(0, 10);
    var vs = d.leads.filter(function (l) { return l.status === 'visita' && l.visita && l.visita.dia >= hoje; }).sort(function (a, b) { return (a.visita.dia + a.visita.hora) < (b.visita.dia + b.visita.hora) ? -1 : 1; });
    $('[data-agenda]').innerHTML = vs.map(function (l) {
      return '<li><span class="ag__quando"><b>' + diaBr(l.visita.dia) + '</b> ' + l.visita.hora + '</span><span><b>' + esc(l.empresa) + '</b><br><small>' + esc(l.cidade) + ' · ' + F.dec(l.kwp) + ' kWp' + (l.elegivel ? '' : ' · fora da regra') + '</small></span></li>';
    }).join('') || '<li class="vazio">Nenhuma visita marcada.</li>';
  }

  function tarifa(d) {
    var f = $('[data-tarifa]');
    if (!f.contains(document.activeElement)) { f.elements.valor.value = d.tarifa.valor.toFixed(2); f.elements.ref.value = new Date(d.tarifa.ref).toISOString().slice(0, 10); }
    $('[data-tarifa-hist]').innerHTML = d.tarifaHist.slice(0, 4).map(function (t) { return '<li><span>' + F.dataBr(t.ref) + '</span> R$ ' + t.valor.toFixed(2).replace('.', ',') + '/kWh</li>'; }).join('');
  }

  function tudo() {
    var d = F.db();
    if (vistos) d.leads.forEach(function (l) { if (!vistos[l.id]) aviso('Simulação nova: ' + l.empresa + (l.elegivel ? ' (elegível)' : ' (fora da regra)')); });
    vistos = {}; d.leads.forEach(function (l) { vistos[l.id] = 1; });
    numeros(d); lista(d); detalhe(d); agenda(d); tarifa(d);
  }

  document.addEventListener('click', function (e) {
    var b;
    if ((b = e.target.closest('[data-aba]'))) { aba = b.getAttribute('data-aba'); sel = null; tudo(); return; }
    if ((b = e.target.closest('[data-lead]'))) { sel = b.getAttribute('data-lead'); tudo(); if (innerWidth < 1000) $('[data-det-bloco]').scrollIntoView({ behavior: 'smooth' }); return; }
    if ((b = e.target.closest('[data-mudar]'))) {
      var st = b.getAttribute('data-mudar');
      F.atualizarLead(sel, { status: st }, st === 'proposta' ? 'Visita feita; proposta enviada' : st === 'perdido' ? 'Encerrado pela equipe' : 'Reaberto pela equipe');
      aviso(ST[st] + '.'); return;
    }
    if (e.target.closest('[data-restaurar]')) { F.restaurar(); vistos = null; sel = null; aba = 'novo'; tudo(); aviso('Demonstração restaurada.'); }
  });
  document.addEventListener('submit', function (e) {
    if (e.target.matches('[data-agendar]')) {
      e.preventDefault();
      var r = F.agendarVisita(sel, e.target.elements.dia.value, e.target.elements.hora.value);
      aviso(r && r.erro ? 'Esse horário já tem visita. Escolha outro.' : 'Visita marcada. Avise o cliente pelo canal combinado.');
      return;
    }
    if (e.target.matches('[data-tarifa]')) {
      e.preventDefault();
      var v = +e.target.elements.valor.value, ref = new Date(e.target.elements.ref.value + 'T12:00').getTime();
      if (!(v > .3 && v < 3) || !ref) { aviso('Confira o valor e a data.'); return; }
      document.activeElement.blur();
      F.salvarTarifa(v, ref);
      aviso('Tarifa salva. A calculadora do site já usa R$ ' + v.toFixed(2).replace('.', ',') + '.');
    }
  });

  var tEl = document.createElement('div'); tEl.className = 'toast'; tEl.setAttribute('role', 'status'); document.body.appendChild(tEl);
  var tT;
  function aviso(m) { tEl.textContent = m; tEl.classList.add('on'); clearTimeout(tT); tT = setTimeout(function () { tEl.classList.remove('on'); }, 3800); }

  F.aoMudar(tudo);
  tudo();
})();
