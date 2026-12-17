/* RISCO Barbearia — fluxo de agendamento e "Meus horários" */
(function () {
  'use strict';
  var R = window.Risco;
  var dialog = document.getElementById('booking');
  var body = dialog.querySelector('[data-bk-body]');
  var summaryEl = dialog.querySelector('[data-bk-summary]');
  var progressEl = dialog.querySelector('[data-bk-progress]');
  var stepsEl = dialog.querySelector('[data-bk-steps]');
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var BARBER_IMG = { davi: 'davi', rafa: 'rafael', leo: 'leo' };
  var backBtn = dialog.querySelector('[data-bk-back]');

  var st = {};
  var lastTrigger = null;
  var lastStep = 0;

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function open(pre) {
    st = { step: 1, serviceId: null, barberId: null, date: null, start: null, name: '', phone: '', note: '', error: '', booking: null };
    if (pre.service) { st.serviceId = pre.service; st.step = 2; }
    if (pre.barber) { st.barberId = pre.barber; if (st.serviceId) st.step = 3; }
    try { var saved = JSON.parse(localStorage.getItem('risco-barbearia:cliente') || 'null'); if (saved) { st.name = saved.name || ''; st.phone = saved.phone || ''; } } catch (e) { }
    lastStep = 0;
    dialog.classList.remove('is-closing');
    render();
    if (typeof dialog.showModal === 'function') dialog.showModal(); else dialog.setAttribute('open', '');
    document.body.style.overflow = 'hidden';
  }

  /* fecha com a gaveta deslizando para fora */
  function animatedClose(d) {
    if (!d.open || d.classList.contains('is-closing')) return;
    if (reduceMotion) { d.close(); return; }
    d.classList.add('is-closing');
    setTimeout(function () { d.classList.remove('is-closing'); d.close(); }, 430);
  }
  function close() { animatedClose(dialog); }
  dialog.addEventListener('cancel', function (e) { e.preventDefault(); close(); });
  dialog.addEventListener('close', function () {
    document.body.style.overflow = '';
    if (lastTrigger && document.contains(lastTrigger)) lastTrigger.focus();
  });
  dialog.addEventListener('click', function (e) { if (e.target === dialog) close(); });
  dialog.querySelector('[data-bk-close]').addEventListener('click', close);
  backBtn.addEventListener('click', function () {
    if (st.step > 1 && st.step < 5) { st.step -= 1; st.error = ''; render(); }
  });

  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-book]');
    if (!t) return;
    lastTrigger = t;
    open({ service: t.getAttribute('data-service'), barber: t.getAttribute('data-barber') });
  });

  /* ---------- render ---------- */
  function render() {
    var step = st.step;
    progressEl.textContent = step < 5 ? 'Etapa ' + step + ' de 4' : 'Confirmado';
    stepsEl.querySelectorAll('i').forEach(function (bar, i) {
      bar.className = i + 1 < step || step === 5 ? 'is-done' : (i + 1 === step ? 'is-now' : '');
    });
    backBtn.style.visibility = step === 1 || step === 5 ? 'hidden' : '';
    body.innerHTML = [null, stepService, stepBarber, stepTime, stepDetails, stepDone][step]();
    if (step !== lastStep) {
      body.classList.remove('step-fwd', 'step-back');
      void body.offsetWidth;
      body.classList.add(step > lastStep ? 'step-fwd' : 'step-back');
    }
    lastStep = step;
    renderSummary();
    body.scrollTop = 0;
    var h = body.querySelector('.drawer__title');
    if (h) h.focus({ preventScroll: true });
    if (step === 3) bindTime();
    if (step === 4) bindDetails();
    if (step === 5) bindDone();
  }

  function renderSummary() {
    if (st.step === 5 || !st.serviceId) { summaryEl.innerHTML = ''; return; }
    var s = R.service(st.serviceId);
    var chips = ['<span class="summary__chip">' + s.name + ' · ' + s.dur + ' min</span>'];
    if (st.barberId) chips.push('<span class="summary__chip">' + (st.barberId === 'any' ? 'Sem preferência' : R.barber(st.barberId).short) + '</span>');
    if (st.date && st.start != null && st.step > 3) chips.push('<span class="summary__chip">' + R.dateLabel(st.date) + ' · ' + R.minToTime(st.start) + '</span>');
    summaryEl.innerHTML = '<div class="summary">' + chips.join('') + '<span class="summary__total">' + R.money(s.price) + '</span></div>';
  }

  function title(t, sub) {
    return '<h2 class="drawer__title" id="bk-title" tabindex="-1">' + t + '</h2>' + (sub ? '<p class="drawer__sub">' + sub + '</p>' : '');
  }

  function stepService() {
    return title('Qual serviço?', 'Preço e duração já aparecem aqui.') +
      '<div class="choice-list">' + R.SERVICES.map(function (s) {
        return '<button type="button" class="choice" data-pick-service="' + s.id + '" aria-pressed="' + (st.serviceId === s.id) + '">' +
          '<span class="choice__title">' + s.name + '</span><span class="choice__meta">' + s.dur + ' min · ' + s.desc + '</span>' +
          '<span class="choice__side">' + R.money(s.price) + '</span></button>';
      }).join('') + '</div>';
  }

  function stepBarber() {
    var opts = [{ id: 'any', name: 'Sem preferência', role: 'O barbeiro livre mais cedo' }].concat(R.BARBERS);
    return title('Quem corta?', 'Escolha um barbeiro ou deixe com a gente.') +
      '<div class="choice-list">' + opts.map(function (b) {
        var photo = BARBER_IMG[b.id]
          ? '<span class="choice__photo" aria-hidden="true"><img src="img/' + BARBER_IMG[b.id] + '-sm.webp" alt=""></span>'
          : '<span class="choice__photo choice__photo--any" aria-hidden="true">★</span>';
        return '<button type="button" class="choice choice--photo" data-pick-barber="' + b.id + '" aria-pressed="' + (st.barberId === b.id) + '">' + photo +
          '<span class="choice__title">' + b.name + '</span><span class="choice__meta">' + b.role + '</span>' +
          '<span class="choice__arrow" aria-hidden="true">→</span></button>';
      }).join('') + '</div>';
  }

  function stepTime() {
    var state = R.load();
    var dur = R.service(st.serviceId).dur;
    var base = new Date();
    var days = [];
    for (var i = 0; i < 14; i++) {
      var key = R.toKey(R.addDays(base, i));
      days.push({ key: key, count: R.slots(state, key, dur, st.barberId).length });
    }
    if (!st.date || !days.some(function (d) { return d.key === st.date && d.count; })) {
      var first = days.filter(function (d) { return d.count; })[0];
      st.date = first ? first.key : days[0].key;
    }
    var chips = days.map(function (d) {
      var dt = R.fromKey(d.key);
      var label = R.dateLabel(d.key) + (d.count ? ', ' + d.count + ' horários livres' : ', sem horários');
      return '<button type="button" class="date-chip" data-pick-date="' + d.key + '" aria-pressed="' + (st.date === d.key) + '"' + (d.count ? '' : ' disabled') + ' aria-label="' + label + '">' +
        '<small>' + R.WEEKDAYS[dt.getDay()] + '</small><b>' + dt.getDate() + '</b></button>';
    }).join('');

    var slots = R.slots(state, st.date, dur, st.barberId);
    var groups = [['Manhã', 0, 12 * 60], ['Tarde', 12 * 60, 18 * 60], ['Noite', 18 * 60, 24 * 60]];
    var slotsHtml = slots.length ? groups.map(function (g) {
      var inG = slots.filter(function (s) { return s.start >= g[1] && s.start < g[2]; });
      if (!inG.length) return '';
      return '<div class="slot-group"><h3>' + g[0] + '</h3><div class="slots">' + inG.map(function (s) {
        return '<button type="button" class="slot" data-pick-slot="' + s.start + '" aria-pressed="' + (st.start === s.start) + '">' + R.minToTime(s.start) + '</button>';
      }).join('') + '</div></div>';
    }).join('') : '<div class="empty"><strong>Sem horários neste dia.</strong>Escolha outra data acima.</div>';

    var who = st.barberId === 'any' ? 'qualquer barbeiro' : R.barber(st.barberId).short;
    return title('Que horas?', 'Horários livres com ' + who + ' para ' + R.service(st.serviceId).name.toLowerCase() + ' (' + dur + ' min).') +
      (st.error ? '<p class="alert" role="alert">' + esc(st.error) + '</p>' : '') +
      '<div class="dates" role="group" aria-label="Escolha o dia">' + chips + '</div>' +
      '<p class="date-label">' + R.dateLabel(st.date) + '</p>' + slotsHtml;
  }

  function bindTime() {
    var sel = body.querySelector('.date-chip[aria-pressed="true"]');
    if (sel) sel.scrollIntoView({ block: 'nearest', inline: 'center' });
  }

  function stepDetails() {
    return title('Seus dados', 'Para a barbearia saber quem vem e avisar se algo mudar.') +
      (st.error ? '<p class="alert" role="alert">' + esc(st.error) + '</p>' : '') +
      '<form class="form" data-details novalidate>' +
      '<label class="field"><span>Nome</span><input name="name" autocomplete="name" required minlength="2" value="' + esc(st.name) + '"><small class="field__error" data-err="name"></small></label>' +
      '<label class="field"><span>WhatsApp</span><input name="phone" type="tel" inputmode="tel" autocomplete="tel" required placeholder="(19) 98765-4321" value="' + esc(maskPhone(st.phone)) + '"><small class="field__hint">Usado para lembrar do horário e para você encontrar seus agendamentos.</small><small class="field__error" data-err="phone"></small></label>' +
      '<label class="field"><span>Observação <em style="font-style:normal;font-weight:400">(opcional)</em></span><textarea name="note" rows="2" maxlength="200" placeholder="Ex.: quero manter o comprimento em cima">' + esc(st.note) + '</textarea></label>' +
      '<p class="privacy-note">Demonstração: seus dados ficam salvos apenas neste navegador e não são enviados a ninguém.</p>' +
      '<button class="btn btn--signal btn--lg btn--block" type="submit">Confirmar agendamento</button>' +
      '</form>';
  }

  function maskPhone(v) {
    var d = R.digits(v).slice(0, 11);
    if (d.length <= 2) return d.length ? '(' + d : '';
    if (d.length <= 6) return '(' + d.slice(0, 2) + ') ' + d.slice(2);
    if (d.length <= 10) return '(' + d.slice(0, 2) + ') ' + d.slice(2, 6) + '-' + d.slice(6);
    return '(' + d.slice(0, 2) + ') ' + d.slice(2, 7) + '-' + d.slice(7);
  }

  function bindDetails() {
    var form = body.querySelector('[data-details]');
    var phone = form.elements.phone;
    phone.addEventListener('input', function () { phone.value = maskPhone(phone.value); });
    form.addEventListener('input', function (e) {
      var f = e.target.closest('.field');
      if (f && f.hasAttribute('data-invalid')) setErr(form, e.target.name, '');
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      st.name = form.elements.name.value;
      st.phone = phone.value;
      st.note = form.elements.note.value;
      var ok = true;
      setErr(form, 'name', st.name.trim().length < 2 ? 'Digite seu nome.' : '');
      if (st.name.trim().length < 2) ok = false;
      var pd = R.digits(st.phone);
      var phoneErr = pd.length < 10 || pd.length > 11 ? 'Digite um WhatsApp com DDD, ex.: (19) 98765-4321.' : '';
      setErr(form, 'phone', phoneErr);
      if (phoneErr) ok = false;
      if (!ok) { var bad = form.querySelector('[data-invalid] input'); if (bad) bad.focus(); return; }
      try {
        st.booking = R.createBooking({ date: st.date, start: st.start, dur: R.service(st.serviceId).dur, serviceId: st.serviceId, barberId: st.barberId, name: st.name, phone: st.phone, note: st.note });
        try { localStorage.setItem('risco-barbearia:cliente', JSON.stringify({ name: st.name.trim(), phone: R.digits(st.phone) })); } catch (err) { }
        st.error = '';
        st.step = 5;
        document.dispatchEvent(new CustomEvent('risco:changed'));
      } catch (err) {
        st.error = err.message;
        st.start = null;
        st.step = 3;
      }
      render();
    });
  }

  function setErr(form, name, msg) {
    var el = form.querySelector('[data-err="' + name + '"]');
    el.textContent = msg;
    var field = el.closest('.field');
    if (msg) { field.setAttribute('data-invalid', ''); field.querySelector('input').setAttribute('aria-invalid', 'true'); }
    else { field.removeAttribute('data-invalid'); field.querySelector('input').removeAttribute('aria-invalid'); }
  }

  function stepDone() {
    var b = st.booking;
    var s = R.service(b.serviceId);
    return '<div class="done">' +
      '<svg class="done__mark" viewBox="0 0 76 76" aria-hidden="true"><circle cx="38" cy="38" r="38"/><path d="M24 39l9 9 19-20"/></svg>' +
      title('Marcado<em>.</em>', 'Te esperamos ' + R.dateLabel(b.date) + ' às ' + R.minToTime(b.start) + '. Chegue 5 minutos antes.') +
      '<dl class="ticket">' +
      '<div><dt>Código</dt><dd class="done__code">' + b.code + '</dd></div>' +
      '<div><dt>Serviço</dt><dd>' + s.name + ' · ' + s.dur + ' min</dd></div>' +
      '<div><dt>Barbeiro</dt><dd>' + R.barber(b.barberId).name + '</dd></div>' +
      '<div><dt>Quando</dt><dd>' + R.dateLabel(b.date) + ' · ' + R.minToTime(b.start) + '</dd></div>' +
      '<div><dt>Valor</dt><dd>' + R.money(s.price) + ' (pago no local)</dd></div>' +
      '<div><dt>Nome</dt><dd>' + esc(b.name) + '</dd></div>' +
      '</dl>' +
      '<div class="done__actions">' +
      '<button type="button" class="btn btn--ink btn--block" data-ics>Adicionar à minha agenda</button>' +
      '<a class="btn btn--outline-ink btn--block" href="painel.html?d=' + b.date + '&amp;id=' + b.id + '" target="_blank" rel="noopener">Ver como a barbearia recebeu ↗</a>' +
      '<button type="button" class="btn btn--block done__close" data-bk-finish>Fechar</button>' +
      '</div>' +
      '<div class="pitch"><strong>Isso foi uma demonstração.</strong><span>Esse agendamento já apareceu no painel do barbeiro. Seu negócio pode ter um sistema assim, com a sua marca.</span>' +
      '<a href="/" target="_blank" rel="noopener">Falar com ANDRADE, Estúdio digital ↗</a></div>' +
      '</div>';
  }

  function bindDone() {
    body.querySelector('[data-bk-finish]').addEventListener('click', close);
    body.querySelector('[data-ics]').addEventListener('click', function () { downloadIcs(st.booking); });
  }

  function downloadIcs(b) {
    var s = R.service(b.serviceId);
    var d = b.date.replace(/-/g, '');
    function t(m) { return d + 'T' + R.pad(Math.floor(m / 60)) + R.pad(m % 60) + '00'; }
    var ics = [
      'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//RISCO Barbearia (demo)//PT-BR', 'BEGIN:VEVENT',
      'UID:' + b.id + '@risco-demo', 'DTSTAMP:' + new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z',
      'DTSTART:' + t(b.start), 'DTEND:' + t(b.start + b.dur),
      'SUMMARY:' + s.name + ' na RISCO Barbearia', 'DESCRIPTION:Código ' + b.code + ' com ' + R.barber(b.barberId).name + '. Demonstração.',
      'LOCATION:Rua das Palmeiras 120\\, Campinas (endereço fictício)', 'END:VEVENT', 'END:VCALENDAR'
    ].join('\r\n');
    var url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }));
    var a = document.createElement('a');
    a.href = url; a.download = 'risco-' + b.code + '.ics';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  /* ---------- cliques das escolhas ---------- */
  body.addEventListener('click', function (e) {
    var t;
    if ((t = e.target.closest('[data-pick-service]'))) {
      st.serviceId = t.getAttribute('data-pick-service'); st.start = null;
      st.step = st.barberId ? 3 : 2; render();
    } else if ((t = e.target.closest('[data-pick-barber]'))) {
      st.barberId = t.getAttribute('data-pick-barber'); st.start = null; st.step = 3; render();
    } else if ((t = e.target.closest('[data-pick-date]'))) {
      st.date = t.getAttribute('data-pick-date'); st.start = null; st.error = ''; render();
    } else if ((t = e.target.closest('[data-pick-slot]'))) {
      st.start = Number(t.getAttribute('data-pick-slot')); st.error = ''; st.step = 4; render();
    }
  });

  /* =========================================================
     Meus horários
     ========================================================= */
  var mine = document.getElementById('mine');
  var mineForm = mine.querySelector('[data-mine-form]');
  var mineResults = mine.querySelector('[data-mine-results]');

  document.addEventListener('click', function (e) {
    if (!e.target.closest('[data-open-mine]')) return;
    try { var saved = JSON.parse(localStorage.getItem('risco-barbearia:cliente') || 'null'); if (saved) mineForm.elements.phone.value = maskPhone(saved.phone); } catch (err) { }
    mineResults.innerHTML = '';
    mine.showModal();
    if (mineForm.elements.phone.value) showMine();
  });
  mine.querySelector('[data-mine-close]').addEventListener('click', function () { animatedClose(mine); });
  mine.addEventListener('click', function (e) { if (e.target === mine) animatedClose(mine); });
  mine.addEventListener('cancel', function (e) { e.preventDefault(); animatedClose(mine); });
  mineForm.elements.phone.addEventListener('input', function (e) { e.target.value = maskPhone(e.target.value); });
  mineForm.addEventListener('submit', function (e) { e.preventDefault(); showMine(); });

  function showMine() {
    var list = R.findByPhone(mineForm.elements.phone.value);
    if (!list.length) {
      mineResults.innerHTML = '<div class="empty" style="margin-top:18px"><strong>Nenhum horário futuro com esse número.</strong>Confira o número ou marque um horário agora.</div>';
      return;
    }
    mineResults.innerHTML = '<div style="margin-top:12px">' + list.map(function (b) {
      var s = R.service(b.serviceId);
      return '<div class="mine-item"><div class="mine-item__row"><strong>' + R.dateLabel(b.date) + ' · ' + R.minToTime(b.start) + '</strong><span>' + b.code + '</span></div>' +
        '<div class="mine-item__row"><span>' + s.name + ' com ' + R.barber(b.barberId).short + '</span><button type="button" data-cancel="' + b.id + '">Cancelar</button></div></div>';
    }).join('') + '</div>';
  }
  mineResults.addEventListener('click', function (e) {
    var t = e.target.closest('[data-cancel]');
    if (!t) return;
    if (!window.confirm('Cancelar este horário? Ele volta a ficar livre para outras pessoas.')) return;
    R.update(t.getAttribute('data-cancel'), { status: 'cancelado', canceledBy: 'cliente' });
    document.dispatchEvent(new CustomEvent('risco:changed'));
    showMine();
  });
})();
