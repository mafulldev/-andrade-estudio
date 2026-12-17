/* ALVA Odontologia — recepção: agenda por profissional, sala de espera, fichas e alertas */
(function () {
  'use strict';
  var A = window.Alva;
  var PX = 1.5; /* pixels por minuto na grade */
  var params = new URLSearchParams(location.search);
  var focusId = params.get('id');
  var day = A.today();
  var openId = null;
  var known = {};
  var first = true;

  var grid = document.querySelector('[data-grid]');
  var listEl = document.querySelector('[data-list]');
  var detail = document.getElementById('detalhe');
  var detailEl = detail.querySelector('[data-detail]');

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function hhmm(ts) { var d = new Date(ts); return A.pad(d.getHours()) + ':' + A.pad(d.getMinutes()); }
  function waitMin(a) { return a.arrivedAt ? Math.max(0, Math.round((Date.now() - a.arrivedAt) / 60000)) : 0; }
  function short(name) { var p = name.trim().split(/\s+/); return p[0] + (p[1] ? ' ' + p[1][0] + '.' : ''); }
  function maskPhone(d) { d = A.digits(d); if (d.length < 10) return ''; return '(' + d.slice(0, 2) + ') ' + d.slice(2, d.length - 4) + '-' + d.slice(-4); }

  if (focusId) { var fa = A.find(focusId); if (fa) day = fa.date; }

  /* ---------- números ---------- */
  function renderStats(appts) {
    var active = appts.filter(function (a) { return a.status !== 'cancelada'; });
    var waiting = active.filter(function (a) { return a.status === 'chegou'; });
    var fichas = active.filter(function (a) { return a.ficha; }).length;
    var revenue = active.filter(function (a) { return a.status !== 'faltou'; }).reduce(function (s, a) { return s + A.treatment(a.treatment).price; }, 0);
    var site = active.filter(function (a) { return a.source === 'site'; }).length;
    var avg = waiting.length ? Math.round(waiting.reduce(function (s, a) { return s + waitMin(a); }, 0) / waiting.length) : 0;
    document.querySelector('[data-stats]').innerHTML =
      '<div class="stat"><span>Consultas</span><b>' + active.length + '</b><small>' + active.filter(function (a) { return a.status === 'concluida'; }).length + ' concluídas</small></div>' +
      '<div class="stat"><span>Na recepção</span><b>' + waiting.length + '</b><small>' + (waiting.length ? 'espera média ' + avg + ' min' : 'ninguém esperando') + '</small></div>' +
      '<div class="stat"><span>Fichas recebidas</span><b>' + fichas + '<small style="font-size:.5em"> / ' + active.length + '</small></b><small>' + (active.length ? Math.round(fichas / active.length * 100) : 0) + '% antes de chegar</small></div>' +
      '<div class="stat' + (site ? ' stat--hot' : '') + '"><span>Vindas do site</span><b>' + site + '</b><small>' + (site ? 'previsto ' + A.money(revenue) : 'previsto ' + A.money(revenue)) + '</small></div>';
  }

  /* ---------- cartão de consulta ---------- */
  function apptHtml(a, inGrid) {
    var tr = A.treatment(a.treatment);
    var fl = A.flags(a);
    var cls = 'appt appt--' + a.status + (a.source === 'site' ? ' is-site' : '') + (a.id === focusId ? ' is-focus' : '') + (!first && !known[a.id] ? ' is-new' : '');
    if (inGrid && a.dur <= 30) cls += ' appt--short';
    var style = inGrid ? ' style="top:' + ((a.start - gridStart) * PX + 1) + 'px;height:' + (a.dur * PX - 3) + 'px"' : '';
    var st = A.status(a.status);
    return '<button type="button" class="' + cls + '"' + style + ' data-open="' + a.id + '" aria-label="' + A.hm(a.start) + ', ' + esc(a.name) + ', ' + tr.name + ', ' + st.name + (a.ficha ? '' : ', ficha pendente') + (fl.length ? ', ' + fl.length + ' alertas' : '') + '">' +
      (inGrid ? '' : '<span class="appt__time">' + A.hm(a.start) + '</span>') +
      '<span class="appt__top"><span>' + (inGrid ? A.hm(a.start) + '–' + A.hm(a.start + a.dur) : A.dentist(a.dentist).first) + '</span><span class="appt__icons">' + (fl.length ? '<i class="dot-flag" title="Alertas na ficha"></i>' : '') + '<i class="dot-ficha' + (a.ficha ? '' : ' is-missing') + '" title="' + (a.ficha ? 'Ficha recebida' : 'Ficha pendente') + '"></i></span></span>' +
      '<span class="appt__name">' + esc(short(a.name)) + (a.source === 'site' ? '<span class="tag-site">site</span>' : '') + '</span>' +
      '<span class="appt__what">' + tr.short + ' · ' + st.name + '</span></button>';
  }

  var gridStart = 480;
  function render() {
    var st = A.load();
    var appts = A.dayAppts(st, day);
    var all = st.appts.filter(function (a) { return a.date === day; });
    var d = A.parse(day), wd = d.getDay(), h = A.HOURS[wd];
    document.querySelector('[data-day-label]').textContent = A.dayLabel(day, true);
    document.querySelector('[data-day-today]').hidden = day === A.today();
    renderStats(all);

    var dens = h ? A.DENTISTS.filter(function (x) { return x.days.indexOf(wd) >= 0 || appts.some(function (a) { return a.dentist === x.id; }); }) : [];
    if (!h || !dens.length) {
      grid.style.setProperty('--cols', 1);
      grid.innerHTML = '<p class="grid__off">Consultório fechado neste dia.</p>';
      listEl.innerHTML = '<li><p class="grid__off">Consultório fechado neste dia.</p></li>';
    } else {
      gridStart = h[0];
      var total = (h[1] - h[0]) * PX;
      grid.style.setProperty('--cols', dens.length);
      grid.style.setProperty('--hour', (60 * PX) + 'px');
      var times = '';
      for (var t = h[0]; t <= h[1]; t += 60) times += '<span style="top:' + ((t - h[0]) * PX) + 'px">' + A.hm(t) + '</span>';
      var nowM = A.nowMin();
      var nowLine = day === A.today() && nowM >= h[0] && nowM <= h[1] ? '<i class="grid__now" style="top:' + ((nowM - h[0]) * PX) + 'px"></i>' : '';
      var lunch = wd !== 6 ? '<div class="grid__lunch" style="top:' + ((720 - h[0]) * PX) + 'px;height:' + (90 * PX) + 'px">almoço</div>' : '';
      grid.innerHTML = '<div class="grid__corner"></div>' + dens.map(function (x) {
        return '<div class="grid__head"><img src="img/' + x.img + '-sm.webp" alt=""><div><b>' + x.name + '</b><small>' + appts.filter(function (a) { return a.dentist === x.id; }).length + ' consultas</small></div></div>';
      }).join('') +
        '<div class="grid__times" style="height:' + total + 'px">' + times + '</div>' + dens.map(function (x) {
          return '<div class="grid__col" style="height:' + total + 'px">' + lunch + appts.filter(function (a) { return a.dentist === x.id; }).map(function (a) { return apptHtml(a, true); }).join('') + nowLine + '</div>';
        }).join('');
      listEl.innerHTML = appts.length ? appts.map(function (a) { return '<li>' + apptHtml(a, false) + '</li>'; }).join('') : '<li><p class="grid__off">Nenhuma consulta.</p></li>';
    }

    /* lateral */
    var waiting = appts.filter(function (a) { return a.status === 'chegou'; });
    document.querySelector('[data-waiting]').innerHTML = waiting.length ? waiting.map(function (a) {
      var w = waitMin(a);
      return '<li><button type="button" data-open="' + a.id + '"><b>' + esc(short(a.name)) + '</b><span class="wait serif' + (w >= 15 ? ' is-late' : '') + '">' + w + '<small style="font-size:12px"> min</small></span><small>' + A.hm(a.start) + ' · ' + A.dentist(a.dentist).first + '</small></button></li>';
    }).join('') : '<li class="mini__empty">Sala de espera vazia.</li>';
    var alerts = appts.filter(function (a) { return A.flags(a).length && a.status !== 'concluida' && a.status !== 'faltou'; });
    document.querySelector('[data-alerts]').innerHTML = alerts.length ? alerts.map(function (a) {
      return '<li><button type="button" data-open="' + a.id + '"><b>' + A.hm(a.start) + ' · ' + esc(short(a.name)) + '</b><small>' + A.dentist(a.dentist).name + '</small><span class="chips">' + A.flags(a).map(function (f) { return '<span class="chip chip--' + f.tone + '">' + esc(f.label) + '</span>'; }).join('') + '</span></button></li>';
    }).join('') : '<li class="mini__empty">Nenhum alerta para as próximas consultas.</li>';
    var pend = appts.filter(function (a) { return !a.ficha && (a.status === 'agendada' || a.status === 'confirmada'); });
    document.querySelector('[data-pending]').innerHTML = pend.length ? pend.map(function (a) {
      return '<li><button type="button" data-open="' + a.id + '"><b>' + A.hm(a.start) + ' · ' + esc(short(a.name)) + '</b><small>' + A.treatment(a.treatment).short + '</small></button></li>';
    }).join('') : '<li class="mini__empty">Todas as fichas recebidas.</li>';

    st.appts.forEach(function (a) { known[a.id] = true; });
    first = false;
    if (openId && detail.open) renderDetail(openId);
  }

  /* ---------- detalhe ---------- */
  var NEXT = {
    agendada: [{ to: 'confirmada', label: 'Confirmar presença', cls: 'btn--line' }, { to: 'chegou', label: 'Paciente chegou', cls: 'btn--dark' }],
    confirmada: [{ to: 'chegou', label: 'Paciente chegou', cls: 'btn--dark' }],
    chegou: [{ to: 'atendimento', label: 'Chamar para o atendimento', cls: 'btn--dark' }],
    atendimento: [{ to: 'concluida', label: 'Concluir atendimento', cls: 'btn--dark' }]
  };
  function renderDetail(id) {
    var a = A.find(id); if (!a) return;
    var tr = A.treatment(a.treatment), den = A.dentist(a.dentist), st = A.status(a.status);
    var fl = A.flags(a), f = a.ficha;
    var acts = (NEXT[a.status] || []).filter(function (x) { return a.date === A.today() || x.to === 'confirmada'; });
    var later = a.date !== A.today() && (a.status === 'agendada' || a.status === 'confirmada');
    var msg = 'Olá, ' + a.name.split(' ')[0] + '! Aqui é a recepção da ALVA. Sua consulta (' + tr.short.toLowerCase() + ') é ' + A.dayLabel(a.date, true).toLowerCase() + ' às ' + A.hm(a.start) + '. ' + (f ? 'Podemos confirmar?' : 'Pode preencher a ficha pré-consulta pelo site antes de vir?');
    detailEl.innerHTML =
      '<header class="sheet__head"><div><p class="eyebrow">' + a.code + ' · ' + (a.source === 'site' ? 'marcada pelo site' : 'marcada na recepção') + '</p><h2 id="d-title">' + esc(a.name) + '</h2></div><button type="button" class="icon-btn" data-close aria-label="Fechar">✕</button></header>' +
      '<p class="sheet__sub"><span class="chip chip--' + st.tone + '">' + st.name + '</span> ' + (a.status === 'chegou' ? ' · esperando há ' + waitMin(a) + ' min' : '') + '</p>' +
      '<div class="info"><b>Consulta</b><dl><dt>Quando</dt><dd>' + A.dayLabel(a.date, true) + ', ' + A.hm(a.start) + '–' + A.hm(a.start + a.dur) + '</dd><dt>O quê</dt><dd>' + tr.name + '</dd><dt>Com</dt><dd>' + den.name + '</dd><dt>Paciente</dt><dd>' + (a.first ? 'Primeira vez' : 'Já é paciente') + ' · ' + (a.payment === 'reembolso' ? 'Reembolso' : 'Particular') + '</dd>' + (maskPhone(a.phone) ? '<dt>WhatsApp</dt><dd>' + maskPhone(a.phone) + '</dd>' : '') + '</dl></div>' +
      (fl.length ? '<div class="info info--alert"><b>Atenção</b><div class="chips">' + fl.map(function (x) { return '<span class="chip chip--' + x.tone + '">' + esc(x.label) + '</span>'; }).join('') + '</div></div>' : '') +
      (f ? '<div class="info"><b>Ficha pré-consulta · recebida ' + hhmm(f.at) + '</b><dl>' +
        '<dt>Queixa</dt><dd>' + esc(f.queixa) + '</dd>' +
        '<dt>Ansiedade</dt><dd>' + (f.ansiedade ? f.ansiedade + ' de 5' : 'não informou') + '</dd>' +
        '<dt>Alergia</dt><dd>' + (f.alergia ? esc(f.alergia) : 'nenhuma') + '</dd>' +
        '<dt>Remédios</dt><dd>' + (f.meds ? esc(f.meds) : 'nenhum') + '</dd>' +
        '<dt>Condições</dt><dd>' + (f.condicoes && f.condicoes.length ? f.condicoes.map(function (c) { return A.CONDITIONS.filter(function (x) { return x.id === c; })[0].name; }).join(', ') : 'nenhuma') + '</dd>' +
        '<dt>Última visita</dt><dd>' + (f.ultima || 'não informou') + '</dd>' +
        (f.prefs && f.prefs.length ? '<dt>Prefere</dt><dd>' + f.prefs.map(function (p) { return A.PREFS.filter(function (x) { return x.id === p; })[0].name; }).join('; ') + '</dd>' : '') +
        '</dl></div>' : '<div class="info"><b>Ficha pré-consulta</b>Ainda não preenchida.</div>') +
      '<div class="actions">' +
      (later ? '<p class="sheet__sub">Chegada e atendimento ficam disponíveis no dia da consulta.</p>' : '') +
      (acts.length ? '<div class="actions__row">' + acts.map(function (x) { return '<button type="button" class="btn ' + x.cls + '" data-to="' + x.to + '">' + x.label + '</button>'; }).join('') + '</div>' : '') +
      (a.status === 'agendada' || a.status === 'confirmada' ? '<a class="btn btn--line" href="https://wa.me/?text=' + encodeURIComponent(msg) + '" target="_blank" rel="noopener">' + (f ? 'Mensagem de confirmação' : 'Pedir a ficha') + ' no WhatsApp ↗</a>' : '') +
      (a.status === 'agendada' || a.status === 'confirmada' ? '<div class="actions__row"><button type="button" class="danger" data-to="faltou">Marcar falta</button><button type="button" class="danger" data-to="cancelada">Cancelar consulta</button></div>' : '') +
      '</div>' +
      '<ul class="hist" aria-label="Histórico">' + a.history.map(function (x) { var s = A.status(x.status); return '<li>' + new Date(x.at).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) + ' · ' + (s ? s.name : x.status) + '</li>'; }).join('') + '</ul>';
  }
  function openDetail(id) { openId = id; renderDetail(id); if (!detail.open) detail.showModal(); var c = detailEl.querySelector('[data-close]'); if (c) c.focus(); }

  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-open]');
    if (t && !t.closest('dialog')) { openDetail(t.getAttribute('data-open')); return; }
    if ((t = e.target.closest('[data-day-step]'))) { day = A.iso(A.addDays(A.parse(day), +t.getAttribute('data-day-step'))); render(); return; }
    if (e.target.closest('[data-day-today]')) { day = A.today(); render(); return; }
    if (e.target.closest('[data-reset]')) {
      if (!window.confirm('Restaurar a agenda de demonstração? Consultas marcadas pelo site serão apagadas deste navegador.')) return;
      A.reset(); known = {}; first = true; render(); toast('Demonstração restaurada.');
    }
  });
  detail.addEventListener('click', function (e) {
    if (e.target === detail || e.target.closest('[data-close]')) { detail.close(); return; }
    var t = e.target.closest('[data-to]');
    if (!t) return;
    var to = t.getAttribute('data-to');
    if ((to === 'cancelada' || to === 'faltou') && !window.confirm(to === 'cancelada' ? 'Cancelar esta consulta? O horário volta a ficar livre no site.' : 'Marcar falta para esta consulta?')) return;
    A.update(openId, { status: to });
    render();
    var a = A.find(openId);
    toast(short(a.name) + ': ' + A.status(to).name.toLowerCase());
    if (to === 'cancelada' || to === 'concluida' || to === 'faltou') setTimeout(function () { detail.close(); }, 500);
  });
  detail.addEventListener('close', function () { openId = null; });

  /* ---------- tempo real ---------- */
  var toastEl = document.querySelector('[data-dtoast]'), tt;
  function toast(m) { toastEl.textContent = m; toastEl.classList.add('is-on'); clearTimeout(tt); tt = setTimeout(function () { toastEl.classList.remove('is-on'); }, 3600); }
  window.addEventListener('storage', function (e) {
    if (e.key !== A.KEY) return;
    var st = A.load();
    var fresh = st.appts.filter(function (a) { return !known[a.id]; });
    var withFicha = st.appts.filter(function (a) { return a.ficha && known[a.id] === true && !fichaSeen[a.id]; });
    if (fresh.length) { var n = fresh[fresh.length - 1]; toast('Nova consulta pelo site: ' + short(n.name) + ', ' + A.dayLabel(n.date).toLowerCase() + ' ' + A.hm(n.start)); }
    else if (withFicha.length) toast('Ficha recebida: ' + short(withFicha[0].name));
    markFichas(st);
    render();
  });
  var fichaSeen = {};
  function markFichas(st) { st.appts.forEach(function (a) { if (a.ficha) fichaSeen[a.id] = true; }); }
  markFichas(A.load());
  setInterval(render, 60000);

  render();
  if (focusId && A.find(focusId)) {
    var el = document.querySelector('.grid [data-open="' + focusId + '"]');
    if (el && el.offsetParent) el.scrollIntoView({ block: 'center', inline: 'nearest' });
    openDetail(focusId);
  }
})();
