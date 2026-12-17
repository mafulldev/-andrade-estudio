/* NÚCLEO Pilates — área do aluno (demonstração, aluna fictícia) */
(function () {
  'use strict';
  var N = window.Nucleo;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s) { return document.querySelector(s); };
  var el = {
    hello: $('[data-hello]'), plan: $('[data-plan]'), next: $('[data-next]'), credits: $('[data-credits]'), streak: $('[data-streak]'),
    filters: $('[data-filters]'), days: $('[data-days]'), list: $('[data-list]'), mine: $('[data-mine]'), waits: $('[data-waits]'),
    heat: $('[data-heat]'), stats: $('[data-stats]'), notes: $('[data-notes]'), toast: $('[data-toast]'),
    sheet: document.getElementById('confirmar'), sheetBody: $('[data-confirm]')
  };
  var ME = N.ME;
  var view = { day: null, mod: 'all' };
  var prevFree = {};
  var seenNotices = {};
  N.load().notices.forEach(function (n) { seenNotices[n.id] = true; });

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function plural(n, a, b) { return n + ' ' + (n === 1 ? a : b); }
  function untilText(m) {
    if (m <= 0) return 'agora';
    if (m < 60) return 'em ' + m + ' min';
    if (m < 1440) return 'em ' + Math.floor(m / 60) + 'h' + (m % 60 ? N.pad(m % 60) : '');
    return 'em ' + plural(Math.round(m / 1440), 'dia', 'dias');
  }

  /* ---------- topo ---------- */
  function renderHead() {
    var h = new Date().getHours();
    var greet = h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite';
    el.hello.innerHTML = greet + ', <em>' + ME.first + '</em>.';
    var p = N.PLANS[ME.plan], price = N.planPrice(ME.plan, ME.freq, ME.term);
    el.plan.textContent = p.name + ' · ' + ME.freq + 'x por semana · ' + N.TERMS[ME.term].name.toLowerCase() + ' · ' + N.money(price.month) + '/mês · renova dia ' + ME.renew;
  }

  /* ---------- próxima aula ---------- */
  function nextClass() {
    return N.myBookings().filter(function (c) {
      if (!c.past) return true;
      return c.date === N.today() && N.minutesUntil(c) >= -N.DUR && c.booking.status !== 'cancelada';
    })[0] || null;
  }
  function renderNext() {
    var c = nextClass();
    if (!c) {
      el.next.className = 'card card--next is-empty';
      el.next.innerHTML = '<div><p class="card__label">Próxima aula</p><p class="next__title">Nada <em>marcado</em>.</p><p class="next__meta">Escolha uma turma na grade abaixo.</p><a class="btn btn--light btn--sm" href="#semana">Ver grade</a></div>';
      return;
    }
    el.next.className = 'card card--next';
    var m = N.mod(c.mod), t = N.teacher(c.teacher), mins = N.minutesUntil(c), ci = N.checkinState(c);
    var act;
    if (c.booking.status === 'presente') act = '<span class="next__ok">✓ Presença confirmada</span><span class="next__hint">Boa aula. Chegue com 5 min para encaixar a respiração.</span>';
    else if (ci.can) act = '<button type="button" class="btn btn--light" data-checkin="' + c.key + '">Fazer check-in <span class="arrow" aria-hidden="true">→</span></button><span class="next__hint">Check-in aberto até 10 min depois do início.</span>';
    else if (ci.closed) act = '<span class="next__hint">Check-in encerrado.</span>';
    else act = '<span class="next__hint">' + (ci.opens ? 'Check-in abre às ' + ci.opens + '.' : 'Check-in abre 30 min antes da aula.') + '</span>' +
      '<button type="button" class="link-btn" data-cancel="' + c.key + '">Cancelar aula</button>';
    el.next.innerHTML = '<div class="next__arch"><img src="img/' + m.img + '-sm.webp" alt=""></div>' +
      '<div><p class="card__label">Próxima aula · ' + (mins > 0 ? untilText(mins) : 'em andamento') + '</p>' +
      '<p class="next__title">' + m.name + ' <em>' + (c.date === N.today() ? 'hoje' : N.dayLabel(c.date).toLowerCase()) + ', ' + c.label + '</em></p>' +
      '<p class="next__meta">Com ' + t.name + ' · ' + c.taken + ' de ' + c.cap + ' vagas ocupadas</p>' +
      '<div class="next__actions">' + act + '</div></div>';
  }

  /* ---------- créditos e constância ---------- */
  function renderCredits() {
    var cr = N.monthCredits(), r = 44, circ = 2 * Math.PI * r;
    var usedPart = (cr.total - cr.left) / cr.total;
    var monthName = N.MONL[N.parse(N.today()).getMonth()];
    el.credits.innerHTML = '<p class="card__label">Créditos de ' + monthName + '</p><div class="ring">' +
      '<svg viewBox="0 0 104 104" aria-hidden="true"><circle class="ring__bg" cx="52" cy="52" r="' + r + '"/><circle class="ring__fg" cx="52" cy="52" r="' + r + '" stroke-dasharray="' + circ.toFixed(1) + '" stroke-dashoffset="' + circ.toFixed(1) + '" data-ring="' + (circ * (1 - usedPart)).toFixed(1) + '"/></svg>' +
      '<div><b>' + cr.left + '</b><small>de ' + cr.total + ' livres<br>' + cr.used + ' feitas · ' + cr.booked + ' reservadas</small></div></div>';
    var fg = el.credits.querySelector('[data-ring]');
    requestAnimationFrame(function () { requestAnimationFrame(function () { fg.style.strokeDashoffset = fg.getAttribute('data-ring'); }); });
  }
  function weeksCount() {
    /* presenças por semana (segunda a sábado), da mais antiga para a atual */
    var t = N.parse(N.today()), monday = N.addDays(t, -((t.getDay() + 6) % 7)), hist = history2(), out = [];
    for (var w = 11; w >= 0; w--) {
      var s = N.iso(N.addDays(monday, -7 * w)), e = N.iso(N.addDays(monday, -7 * w + 6));
      out.push(hist.filter(function (h) { return h.date >= s && h.date <= e; }).length);
    }
    return out;
  }
  function history2() {
    var st = N.load(), extra = st.bookings.filter(function (b) { return b.who === 'me' && b.status === 'presente'; }).map(function (b) { return { date: b.key.split('T')[0], key: b.key }; });
    return N.history().concat(extra);
  }
  function renderStreak() {
    var w = weeksCount(), streak = 0;
    for (var i = w.length - 2; i >= 0; i--) { if (w[i] >= 2) streak++; else break; }
    if (w[w.length - 1] >= 2) streak++;
    el.streak.innerHTML = '<p class="card__label">Constância</p><b>' + streak + '</b><p>' + (streak === 1 ? 'semana seguida' : 'semanas seguidas') + ' com 2 aulas ou mais.</p>' +
      '<div class="flames" aria-hidden="true">' + w.map(function (n) { return '<i class="' + (n >= 2 ? 'is-on' : '') + '"></i>'; }).join('') + '</div>';
  }

  /* ---------- grade ---------- */
  function renderFilters() {
    var opts = [['all', 'Todas']].concat(N.MODS.filter(function (m) { return m.id !== 'particular'; }).map(function (m) { return [m.id, m.name]; }));
    el.filters.innerHTML = opts.map(function (o) { return '<button type="button" data-filter="' + o[0] + '" aria-pressed="' + (view.mod === o[0]) + '">' + o[1] + '</button>'; }).join('');
  }
  function visibleDays() {
    return N.days().filter(function (d) { return N.classesOn(d).some(function (c) { return !c.past; }); });
  }
  function renderDays() {
    var ds = visibleDays();
    if (!view.day || ds.indexOf(view.day) < 0) view.day = ds[0];
    var mineDays = {}; N.myBookings().forEach(function (c) { mineDays[c.date] = true; });
    el.days.innerHTML = ds.map(function (d) {
      var dt = N.parse(d), sel = d === view.day;
      return '<button type="button" class="aday' + (mineDays[d] ? ' has-mine' : '') + '" role="tab" data-day="' + d + '" aria-selected="' + sel + '" tabindex="' + (sel ? 0 : -1) + '" aria-label="' + N.dayLabel(d, true) + (mineDays[d] ? ', você tem aula' : '') + '">' +
        '<small>' + (d === N.today() ? 'hoje' : N.WDS[dt.getDay()]) + '</small><b>' + dt.getDate() + '</b></button>';
    }).join('');
  }
  function dotsHtml(c) {
    var out = '';
    for (var i = 0; i < c.cap; i++) {
      var cls = i < c.taken ? (c.mine && i === c.taken - 1 ? 'dot dot--me' : 'dot dot--on') : 'dot';
      out += '<i class="' + cls + '"></i>';
    }
    return '<span class="dots" aria-hidden="true">' + out + '</span>';
  }
  function actionHtml(c) {
    if (c.past) return '<span class="arow__spots">' + (c.mine ? (c.mine.status === 'presente' ? 'Você foi ✓' : 'Encerrada') : 'Encerrada') + '</span>';
    if (c.mine) {
      if (c.mine.status === 'presente') return '<span class="booked booked--ok">✓ Presente</span>';
      return '<span class="booked">Reservada ✓</span><button type="button" class="link-btn is-danger" data-cancel="' + c.key + '">Cancelar</button>';
    }
    if (c.free > 0) return '<button type="button" class="btn btn--line btn--sm" data-reserve="' + c.key + '">Reservar</button>';
    if (c.waiting) return '<button type="button" class="btn btn--line btn--sm" data-wait="' + c.key + '">Sair da fila</button>' +
      '<span class="arow__spots">Você é ' + N.waitPos(c.key) + 'º na fila</span>' +
      '<button type="button" class="tag-demo" data-dropout="' + c.key + '" title="Demonstração: outra aluna desiste">Simular desistência</button>';
    return '<button type="button" class="btn btn--line btn--sm" data-wait="' + c.key + '">Entrar na fila</button>';
  }
  function renderList() {
    var cls = N.classesOn(view.day).filter(function (c) { return view.mod === 'all' || c.mod === view.mod; });
    if (!cls.length) { el.list.innerHTML = '<li class="a-empty">Nenhuma turma dessa modalidade neste dia.</li>'; return; }
    el.list.innerHTML = cls.map(function (c) {
      var m = N.mod(c.mod), t = N.teacher(c.teacher);
      var spots = c.free <= 0 ? '<span class="is-low">lotada</span>' : c.free === 1 ? '<span class="is-low">última vaga</span>' : '<span>' + c.free + ' vagas</span>';
      var flash = prevFree[c.key] != null && prevFree[c.key] !== c.free;
      prevFree[c.key] = c.free;
      return '<li class="arow' + (c.mine ? ' is-mine' : '') + (c.past ? ' is-past' : '') + (flash && !reduce ? ' is-flash' : '') + '" data-row="' + c.key + '">' +
        '<span class="arow__time">' + c.label + '</span>' +
        '<span class="arow__what"><b>' + m.name + '</b><small>com ' + t.first + ' · 55 min</small></span>' +
        '<span class="arow__spots">' + dotsHtml(c) + spots + '</span>' +
        '<span class="arow__act">' + actionHtml(c) + '</span></li>';
    }).join('');
  }

  /* ---------- lateral ---------- */
  function miniDate(d) { var dt = N.parse(d); return '<span class="mini__date"><small>' + (d === N.today() ? 'hoje' : N.WDS[dt.getDay()]) + '</small><b>' + dt.getDate() + '</b></span>'; }
  function renderSide() {
    var mine = N.myBookings().filter(function (c) { return !c.past; });
    el.mine.innerHTML = mine.length ? mine.map(function (c) {
      return '<li>' + miniDate(c.date) + '<span><strong>' + c.label + ' · ' + N.mod(c.mod).name + '</strong><span>com ' + N.teacher(c.teacher).first + (c.booking.fromWait ? ' · veio da fila' : '') + '</span></span></li>';
    }).join('') : '<li class="mini__empty">Nenhuma reserva nas próximas duas semanas.</li>';
    var st = N.load();
    var waits = st.waits.map(function (w) { return N.classByKey(w.key, st); }).filter(Boolean);
    el.waits.innerHTML = waits.length ? waits.map(function (c) {
      return '<li>' + miniDate(c.date) + '<span><strong>' + c.label + ' · ' + N.mod(c.mod).name + '</strong><span>' + N.waitPos(c.key) + 'º na fila · entra sozinha se abrir vaga</span></span></li>';
    }).join('') : '<li class="mini__empty">Você não está em nenhuma fila. Turmas lotadas mostram o botão "Entrar na fila".</li>';
  }

  /* ---------- progresso ---------- */
  var NOTES = [
    ['helena', 'Coluna bem mais estável no hundred. Próximo passo: subir a mola no footwork.'],
    ['rafael', 'Respiração está encaixando sozinha. Cuidado para não travar o ombro no teaser.'],
    ['marina', 'Mobilidade de quadril melhorou muito desde outubro. Mantém o alongamento em casa.']
  ];
  function renderProgress() {
    var hist = history2(), set = {}; hist.forEach(function (h) { set[h.date] = true; });
    var fut = {}; N.myBookings().forEach(function (c) { if (!c.past) fut[c.date] = true; });
    var t = N.parse(N.today()), monday = N.addDays(t, -((t.getDay() + 6) % 7)), start = N.addDays(monday, -77);
    var labels = ['seg', 'ter', 'qua', 'qui', 'sex', 'sáb'], cells = '';
    for (var r = 0; r < 6; r++) {
      cells += '<span class="heat__wd" style="grid-row:' + (r + 1) + '">' + labels[r] + '</span>';
      for (var w = 0; w < 12; w++) {
        var d = N.addDays(start, w * 7 + r), ds = N.iso(d);
        var cls = set[ds] ? 'is-on' : ds > N.today() && fut[ds] ? 'is-future' : '';
        if (ds === N.today()) cls += ' is-today';
        cells += '<span class="heat__cell ' + cls + '" style="grid-row:' + (r + 1) + ';grid-column:' + (w + 2) + '" title="' + N.dayLabel(ds) + (set[ds] ? ' · presente' : '') + '"></span>';
      }
    }
    var lastM = -1;
    for (var w2 = 0; w2 < 12; w2++) {
      var m = N.addDays(start, w2 * 7).getMonth();
      if (m !== lastM) { cells += '<span class="heat__month" style="grid-row:7;grid-column:' + (w2 + 2) + ' / span 3">' + N.MON[m] + '</span>'; lastM = m; }
    }
    el.heat.innerHTML = cells;

    var weeks = weeksCount(), total = hist.length;
    var avg = (weeks.slice(0, 11).reduce(function (a, b) { return a + b; }, 0) / 11).toFixed(1).replace('.', ',');
    var byMod = {}; hist.forEach(function (h) { var c = N.classByKey(h.key); var id = c ? c.mod : 'solo'; byMod[id] = (byMod[id] || 0) + 1; });
    var max = Math.max.apply(null, Object.keys(byMod).map(function (k) { return byMod[k]; }).concat([1]));
    el.stats.innerHTML = '<div><b>' + total + '</b><span>aulas em 12 semanas</span></div><div><b>' + avg + '</b><span>aulas por semana, em média</span></div><div><b>' + Math.round(total * 55 / 60) + 'h</b><span>de pilates no tapete e na máquina</span></div>' +
      '<div class="bars">' + N.MODS.filter(function (m2) { return byMod[m2.id]; }).map(function (m2) {
        return '<div><span>' + m2.name + '</span><i style="width:' + Math.round(byMod[m2.id] / max * 100) + '%"></i><span>' + byMod[m2.id] + '</span></div>';
      }).join('') + '</div>';

    el.notes.innerHTML = NOTES.map(function (n, i) {
      var tc = N.teacher(n[0]), d = N.addDays(t, -(i * 9 + 3));
      return '<li><span class="notes__who"><img src="img/' + tc.img + '-sm.webp" alt=""><span><b>' + tc.name + '</b><br>' + N.dayLabel(N.iso(d)) + '</span></span><p>“' + n[1] + '”</p></li>';
    }).join('');
  }

  function renderAll() { renderHead(); renderNext(); renderCredits(); renderStreak(); renderDays(); renderList(); renderSide(); renderProgress(); }
  function renderLive() { renderNext(); renderCredits(); renderStreak(); renderDays(); renderList(); renderSide(); }

  /* ---------- avisos ---------- */
  var tt;
  function toast(msg) { el.toast.textContent = msg; el.toast.classList.add('is-on'); clearTimeout(tt); tt = setTimeout(function () { el.toast.classList.remove('is-on'); }, 4200); }
  function checkNotices() {
    N.load().notices.forEach(function (n) {
      if (seenNotices[n.id]) return;
      seenNotices[n.id] = true;
      var c = N.classByKey(n.key);
      toast(n.text + (c ? ' ' + N.mod(c.mod).name + ', ' + N.dayLabel(c.date).toLowerCase() + ' às ' + c.label + '.' : ''));
    });
  }

  /* ---------- folha de confirmação ---------- */
  var sheetAction = null, sheetReturn = null;
  function openSheet(html, action) {
    sheetAction = action; sheetReturn = document.activeElement;
    el.sheetBody.innerHTML = html;
    if (!el.sheet.open) el.sheet.showModal();
    var keep = el.sheetBody.querySelector('[data-sheet-no]'); if (keep) keep.focus();
  }
  function closeSheet() { if (el.sheet.open) el.sheet.close(); sheetAction = null; if (sheetReturn && document.contains(sheetReturn)) sheetReturn.focus(); }
  el.sheet.addEventListener('click', function (e) {
    if (e.target === el.sheet || e.target.closest('[data-sheet-no]')) { closeSheet(); return; }
    if (e.target.closest('[data-sheet-yes]')) { var a = sheetAction; closeSheet(); if (a) a(); }
  });
  function askCancel(k) {
    var c = N.classByKey(k); if (!c) return;
    var mins = N.minutesUntil(c), late = mins < N.CANCEL_H * 60;
    openSheet('<h2 id="cf-title">Cancelar ' + N.mod(c.mod).name.toLowerCase() + ' <em>' + N.dayLabel(c.date).toLowerCase() + ', ' + c.label + '</em>?</h2>' +
      (late ? '<p class="alert">Faltam menos de 3 horas. Se cancelar agora, a aula é descontada dos seus créditos.</p>' : '<p>Faltam ' + untilText(mins).replace('em ', '') + '. A aula volta como crédito e a vaga é liberada para a fila.</p>') +
      '<div class="sheet__actions"><button type="button" class="btn btn--line" data-sheet-no>Manter</button><button type="button" class="btn btn--danger" data-sheet-yes>' + (late ? 'Cancelar mesmo assim' : 'Cancelar aula') + '</button></div>',
    function () {
      var r = N.cancelMine(k);
      renderLive(); checkNotices();
      toast(r && r.late ? 'Aula cancelada. Como faltavam menos de 3 horas, o crédito foi descontado.' : 'Aula cancelada. O crédito voltou.');
    });
  }

  /* ---------- eventos ---------- */
  document.addEventListener('click', function (e) {
    var b;
    if ((b = e.target.closest('[data-day]')) && el.days.contains(b)) { view.day = b.getAttribute('data-day'); renderDays(); renderList(); el.days.querySelector('[aria-selected="true"]').focus(); return; }
    if ((b = e.target.closest('[data-filter]'))) { view.mod = b.getAttribute('data-filter'); renderFilters(); renderList(); return; }
    if ((b = e.target.closest('[data-reserve]'))) {
      var k = b.getAttribute('data-reserve');
      try { var c = N.reserve(k); renderLive(); toast('Reservado: ' + N.mod(c.mod).name + ', ' + N.dayLabel(c.date).toLowerCase() + ' às ' + c.label + '.'); }
      catch (err) { renderLive(); toast(err.message); }
      return;
    }
    if ((b = e.target.closest('[data-cancel]'))) { askCancel(b.getAttribute('data-cancel')); return; }
    if ((b = e.target.closest('[data-wait]'))) {
      var on = N.toggleWait(b.getAttribute('data-wait'));
      renderLive();
      toast(on ? 'Você entrou na fila. Se abrir vaga, a reserva é feita sozinha e um crédito é usado.' : 'Você saiu da fila.');
      return;
    }
    if ((b = e.target.closest('[data-dropout]'))) {
      var got = N.dropout(b.getAttribute('data-dropout'));
      renderLive(); checkNotices();
      if (!got) toast('Uma vaga abriu, mas você está sem créditos neste mês.');
      return;
    }
    if ((b = e.target.closest('[data-checkin]'))) { N.checkin(b.getAttribute('data-checkin')); renderLive(); renderProgress(); toast('Check-in feito. Boa aula, ' + ME.first + '!'); return; }
    if (e.target.closest('[data-reset]')) {
      openSheet('<h2 id="cf-title">Restaurar a <em>demonstração</em>?</h2><p>Apaga as reservas, filas e a aula experimental feitas neste navegador e volta ao estado inicial.</p>' +
        '<div class="sheet__actions"><button type="button" class="btn btn--line" data-sheet-no>Voltar</button><button type="button" class="btn btn--dark" data-sheet-yes>Restaurar</button></div>',
      function () { N.reset(); prevFree = {}; N.load().notices.forEach(function (n) { seenNotices[n.id] = true; }); renderAll(); toast('Demonstração restaurada.'); });
    }
  });
  el.days.addEventListener('keydown', function (e) {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    var ds = visibleDays(), i = ds.indexOf(view.day) + (e.key === 'ArrowRight' ? 1 : -1);
    if (i < 0 || i >= ds.length) return;
    e.preventDefault(); view.day = ds[i]; renderDays(); renderList(); el.days.querySelector('[aria-selected="true"]').focus();
  });
  window.addEventListener('storage', function (e) { if (e.key === N.KEY || e.key === null) { renderLive(); checkNotices(); } });
  setInterval(function () { renderNext(); renderList(); }, 60000);

  N.promote();
  renderFilters();
  renderAll();
  checkNotices();
})();
