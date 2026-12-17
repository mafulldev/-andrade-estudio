/* ALVA Odontologia — agendamento em 5 etapas + ficha pré-consulta + "Minha consulta" */
(function () {
  'use strict';
  var A = window.Alva;
  var CLIENT_KEY = 'alva-odonto:cliente';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var dialog = document.getElementById('agendar');
  var body = dialog.querySelector('[data-bk-body]');
  var foot = dialog.querySelector('[data-bk-foot]');
  var backBtn = dialog.querySelector('[data-bk-back]');
  var countEl = dialog.querySelector('[data-bk-count]');
  var barEl = dialog.querySelector('[data-bk-bar]');
  var mine = document.getElementById('minha');
  var mineBody = mine.querySelector('[data-mine-body]');

  var st;
  function client() { try { return JSON.parse(localStorage.getItem(CLIENT_KEY) || '{}'); } catch (e) { return {}; } }
  function fresh(treatment) {
    var c = client();
    return { step: treatment ? 2 : 1, dir: 1, treatment: treatment || null, dentist: 'any', date: null, start: null,
      name: c.name || '', phone: c.phone || '', email: c.email || '', first: null, payment: 'particular',
      appt: null, ficha: { queixa: '', ansiedade: 0, alergia: null, alergiaQual: '', meds: '', condicoes: [], ultima: '', prefs: [] }, error: '', fichaOnly: false };
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function maskPhone(v) {
    var d = A.digits(v).slice(0, 11);
    if (d.length <= 2) return d.length ? '(' + d : '';
    if (d.length <= 6) return '(' + d.slice(0, 2) + ') ' + d.slice(2);
    if (d.length <= 10) return '(' + d.slice(0, 2) + ') ' + d.slice(2, 6) + '-' + d.slice(6);
    return '(' + d.slice(0, 2) + ') ' + d.slice(2, 7) + '-' + d.slice(7);
  }
  function title(t, sub) { return '<h2 class="drawer__title serif" id="bk-title" tabindex="-1">' + t + '</h2>' + (sub ? '<p class="drawer__sub">' + sub + '</p>' : ''); }
  function errBox() { return st.error ? '<p class="alert" role="alert">' + esc(st.error) + '</p>' : ''; }

  /* ---------- etapas ---------- */
  function vTreatment() {
    return title('O que você <em>precisa</em>?', 'Se não tiver certeza, escolha a avaliação. A gente descobre junto.') + errBox() +
      '<div class="opts" role="group" aria-label="Tratamento">' + A.TREATMENTS.map(function (t) {
        return '<button type="button" class="opt opt--img" data-treat="' + t.id + '" aria-pressed="' + (st.treatment === t.id) + '">' +
          '<img src="img/' + t.img + '-sm.webp" alt="" loading="lazy"><span><b>' + t.name + '</b><small>' + t.dur + ' min · ' + t.priceLabel + '</small></span><i aria-hidden="true"></i></button>';
      }).join('') + '</div>';
  }
  function vDentist() {
    var tr = A.treatment(st.treatment);
    var list = A.DENTISTS.filter(function (d) { return tr.who.indexOf(d.id) >= 0; });
    return title('Com <em>quem</em>?', tr.name + ' · ' + tr.dur + ' min') + errBox() +
      '<div class="opts" role="group" aria-label="Profissional">' +
      (list.length > 1 ? '<button type="button" class="opt" data-dent="any" aria-pressed="' + (st.dentist === 'any') + '"><span class="opt__mono serif" aria-hidden="true">✳</span><span><b>Primeiro horário livre</b><small>Mostramos a agenda de ' + list.map(function (d) { return d.first; }).join(', ').replace(/, ([^,]*)$/, ' e $1') + ' juntos</small></span><i aria-hidden="true"></i></button>' : '') +
      list.map(function (d) {
        return '<button type="button" class="opt opt--img opt--round" data-dent="' + d.id + '" aria-pressed="' + (st.dentist === d.id) + '"><img src="img/' + d.img + '-sm.webp" alt=""><span><b>' + d.name + '</b><small>' + d.role + ' · atende ' + d.days.map(function (x) { return A.WDS[x]; }).join(', ') + '</small></span><i aria-hidden="true"></i></button>';
      }).join('') + '</div>';
  }
  function vWhen() {
    var ds = A.days(st.treatment, st.dentist);
    if (!st.date || !ds.some(function (d) { return d.date === st.date && d.count; })) {
      var first = ds.filter(function (d) { return d.count; })[0];
      st.date = first ? first.date : null; st.start = null;
    }
    var sl = st.date ? A.slots(st.date, st.treatment, st.dentist) : [];
    if (st.start != null && !sl.some(function (s) { return s.start === st.start; })) st.start = null;
    var am = sl.filter(function (s) { return s.start < 720; }), pm = sl.filter(function (s) { return s.start >= 720; });
    function group(name, arr) {
      if (!arr.length) return '';
      return '<p class="group-label">' + name + '</p><div class="slots">' + arr.map(function (s) {
        return '<button type="button" class="slot" data-slot="' + s.start + '" aria-pressed="' + (st.start === s.start) + '">' + s.label + '</button>';
      }).join('') + '</div>';
    }
    return title('Quando fica <em>bom</em>?', A.treatment(st.treatment).name + (st.dentist !== 'any' ? ' com ' + A.dentist(st.dentist).name : '')) + errBox() +
      '<div class="days" role="group" aria-label="Dia" data-days>' + ds.map(function (d) {
        var dt = A.parse(d.date);
        return '<button type="button" class="day" data-day="' + d.date + '" aria-pressed="' + (st.date === d.date) + '"' + (d.count ? '' : ' disabled') + ' aria-label="' + A.dayLabel(d.date, true) + (d.count ? ', ' + d.count + ' horários' : ', sem horários') + '">' +
          '<small>' + (d.date === A.today() ? 'hoje' : A.WDS[dt.getDay()]) + '</small><b class="serif">' + dt.getDate() + '</b><small>' + A.MON[dt.getMonth()] + '</small></button>';
      }).join('') + '</div>' +
      (st.date ? '<p class="when-label serif">' + A.dayLabel(st.date, true) + '</p>' + group('Manhã', am) + group('Tarde', pm) : '<p class="empty">Sem horários nas próximas três semanas.</p>');
  }
  function vYou() {
    return title('Quase lá. <em>Quem</em> vem?', 'Usamos o WhatsApp só para confirmar a consulta.') + errBox() +
      '<form class="form" data-you novalidate>' +
      '<label class="field"><span>Nome completo</span><input class="input" name="name" autocomplete="name" value="' + esc(st.name) + '" required><em class="err" data-err="name"></em></label>' +
      '<label class="field"><span>WhatsApp</span><input class="input" name="phone" type="tel" inputmode="tel" autocomplete="tel" placeholder="(19) 98765-4321" value="' + esc(maskPhone(st.phone)) + '" required><em class="err" data-err="phone"></em></label>' +
      '<label class="field"><span>E-mail <small>(opcional)</small></span><input class="input" name="email" type="email" autocomplete="email" value="' + esc(st.email) + '"><em class="err" data-err="email"></em></label>' +
      '<fieldset class="field"><legend>É sua primeira vez na ALVA?</legend><div class="seg" data-err-wrap="first">' +
      '<button type="button" data-first="1" aria-pressed="' + (st.first === true) + '">Sim, primeira vez</button><button type="button" data-first="0" aria-pressed="' + (st.first === false) + '">Já sou paciente</button></div><em class="err" data-err="first"></em></fieldset>' +
      '<fieldset class="field"><legend>Como prefere pagar?</legend><div class="seg">' +
      '<button type="button" data-pay="particular" aria-pressed="' + (st.payment === 'particular') + '">Particular</button><button type="button" data-pay="reembolso" aria-pressed="' + (st.payment === 'reembolso') + '">Reembolso do plano</button></div></fieldset>' +
      '</form>' + summary();
  }
  function summary() {
    var tr = A.treatment(st.treatment);
    var den = st.dentist === 'any' ? null : A.dentist(st.dentist);
    return '<div class="summary"><p class="group-label">Resumo</p><p><b>' + tr.name + '</b>' + (den ? ' com ' + den.name : '') + '</p><p>' + A.dayLabel(st.date, true) + ' às ' + A.hm(st.start) + ' · ' + tr.dur + ' min</p><p class="muted">' + tr.priceLabel + '</p></div>';
  }
  function vFicha() {
    var f = st.ficha;
    var a = st.appt;
    return title('Ficha <em>pré-consulta</em>', 'Dois minutos agora, menos tempo na recepção. ' + (A.dentist(a.dentist).name.indexOf('Dra.') === 0 ? 'A ' : 'O ') + A.dentist(a.dentist).name.split(' ').slice(0, 2).join(' ') + ' lê antes de você chegar.') +
      '<p class="note">Demonstração: não use dados reais de saúde. As respostas ficam só neste navegador.</p>' + errBox() +
      '<form class="form" data-ficha novalidate>' +
      '<label class="field"><span>O que te traz aqui?</span><textarea class="input" name="queixa" maxlength="280" placeholder="Ex.: sensibilidade ao tomar gelado">' + esc(f.queixa) + '</textarea><em class="err" data-err="queixa"></em></label>' +
      '<fieldset class="field"><legend>Quanto você fica nervoso(a) no dentista?</legend><div class="scale" role="group">' + [1, 2, 3, 4, 5].map(function (n) {
        return '<button type="button" data-anx="' + n + '" aria-pressed="' + (f.ansiedade === n) + '"><b class="serif">' + n + '</b><small>' + ['nada', 'pouco', 'um tanto', 'bastante', 'muito'][n - 1] + '</small></button>';
      }).join('') + '</div></fieldset>' +
      '<fieldset class="field"><legend>Tem alguma alergia?</legend><div class="seg"><button type="button" data-alergia="0" aria-pressed="' + (f.alergia === false) + '">Não</button><button type="button" data-alergia="1" aria-pressed="' + (f.alergia === true) + '">Sim</button></div>' +
      (f.alergia ? '<input class="input" name="alergiaQual" placeholder="A quê? Ex.: dipirona, látex" value="' + esc(f.alergiaQual) + '" style="margin-top:8px">' : '') + '<em class="err" data-err="alergia"></em></fieldset>' +
      '<label class="field"><span>Remédios que toma hoje <small>(opcional)</small></span><input class="input" name="meds" placeholder="Nome e dose, se souber" value="' + esc(f.meds) + '"></label>' +
      '<fieldset class="field"><legend>Alguma destas condições?</legend><div class="chips-pick">' + A.CONDITIONS.map(function (c) {
        return '<button type="button" data-cond="' + c.id + '" aria-pressed="' + (f.condicoes.indexOf(c.id) >= 0) + '">' + c.name + '</button>';
      }).join('') + '<button type="button" data-cond="none" aria-pressed="' + (f.condicoes.length === 0 && f.noCond === true) + '">Nenhuma</button></div></fieldset>' +
      '<fieldset class="field"><legend>Última ida ao dentista</legend><div class="chips-pick">' + A.LAST_VISIT.map(function (l) {
        return '<button type="button" data-last="' + esc(l) + '" aria-pressed="' + (f.ultima === l) + '">' + l + '</button>';
      }).join('') + '</div></fieldset>' +
      '<fieldset class="field"><legend>Para você ficar à vontade <small>(opcional)</small></legend><div class="chips-pick">' + A.PREFS.map(function (p) {
        return '<button type="button" data-pref="' + p.id + '" aria-pressed="' + (f.prefs.indexOf(p.id) >= 0) + '">' + p.name + '</button>';
      }).join('') + '</div></fieldset>' +
      '</form>';
  }
  function vDone() {
    var a = A.find(st.appt.id) || st.appt;
    var tr = A.treatment(a.treatment), den = A.dentist(a.dentist);
    return '<div class="done">' +
      '<svg class="done__mark" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="30"/><path d="M19 33l9 9 17-19"/></svg>' +
      title('Até <em>' + (a.date === A.today() ? 'hoje' : a.date === A.iso(A.addDays(new Date(), 1)) ? 'amanhã' : 'logo mais') + '</em>, ' + esc(a.name.split(' ')[0]) + '.', 'Consulta marcada. Guarde o código.') +
      '<p class="done__code serif">' + a.code + '</p>' +
      '<dl class="done__list"><div><dt>Tratamento</dt><dd>' + tr.name + '</dd></div><div><dt>Com</dt><dd>' + den.name + '</dd></div><div><dt>Quando</dt><dd>' + A.dayLabel(a.date, true) + ', ' + A.hm(a.start) + '</dd></div><div><dt>Ficha</dt><dd>' + (a.ficha ? '<span class="chip">Recebida</span>' : '<span class="chip chip--warn">Pendente</span>') + '</dd></div></dl>' +
      (a.ficha ? '' : '<button type="button" class="btn btn--line btn--block" data-goto-ficha>Preencher a ficha agora</button>') +
      '<div class="done__actions"><button type="button" class="btn btn--dark btn--block" data-ics>Adicionar à minha agenda</button>' +
      '<a class="btn btn--line btn--block" href="recepcao.html?id=' + a.id + '" target="_blank" rel="noopener">Ver como a recepção recebeu ↗</a></div>' +
      '<div class="pitch"><p class="group-label">Gostou deste agendamento?</p><p>Este site é uma demonstração. A ANDRADE cria sites assim, com agenda e ficha de verdade, para clínicas e consultórios.</p><a href="/" target="_blank" rel="noopener">Conhecer a ANDRADE ↗</a></div>' +
      '</div>';
  }

  var VIEWS = [null, vTreatment, vDentist, vWhen, vYou, vFicha, vDone];
  function footHtml() {
    if (st.step === 1 || st.step === 2) return '<p class="foot-hint">Toque numa opção para seguir.</p>';
    if (st.step === 3) return '<button type="button" class="btn btn--dark btn--block" data-next' + (st.start == null ? ' disabled' : '') + '>' + (st.start == null ? 'Escolha um horário' : 'Continuar com ' + A.hm(st.start)) + ' <span class="arrow" aria-hidden="true">→</span></button>';
    if (st.step === 4) return '<button type="button" class="btn btn--dark btn--block" data-next>Confirmar consulta <span class="arrow" aria-hidden="true">→</span></button>';
    if (st.step === 5) return '<button type="button" class="btn btn--dark btn--block" data-next>Enviar ficha <span class="arrow" aria-hidden="true">→</span></button>' + (st.fichaOnly ? '' : '<button type="button" class="link-btn foot-skip" data-skip>Preencher depois</button>');
    return '<button type="button" class="btn btn--line btn--block" data-bk-close>Fechar</button>';
  }

  function render(focus) {
    var view = VIEWS[st.step]();
    body.innerHTML = '<div class="pane ' + (reduce ? '' : st.dir > 0 ? 'step-fwd' : 'step-back') + '">' + view + '</div>';
    foot.innerHTML = footHtml();
    var n = Math.min(st.step, 5);
    countEl.textContent = A.pad(n);
    barEl.style.transform = 'scaleX(' + (st.step >= 6 ? 1 : n / 5) + ')';
    backBtn.style.visibility = (st.step >= 2 && st.step <= 4) ? 'visible' : 'hidden';
    dialog.classList.toggle('is-done', st.step === 6);
    if (st.step === 3) {
      var sel = body.querySelector('.day[aria-pressed="true"]');
      if (sel) sel.scrollIntoView({ block: 'nearest', inline: 'center' });
    }
    if (focus !== false) { var t = body.querySelector('#bk-title'); if (t) t.focus({ preventScroll: true }); }
    body.scrollTop = 0;
  }
  function go(step, dir) { st.step = step; st.dir = dir || 1; st.error = ''; render(); }

  function open(treatment, step) {
    st = fresh(treatment && A.treatment(treatment) ? treatment : null);
    if (step === 5) { var last = A.last(); if (last) { st.appt = last; st.fichaOnly = true; st.step = 5; st.name = last.name; } }
    render(false);
    dialog.classList.remove('is-closing');
    if (!dialog.open) dialog.showModal();
    var t = body.querySelector('#bk-title'); if (t) t.focus({ preventScroll: true });
  }
  window.AlvaBook = open;

  function animatedClose(d) {
    if (!d.open || d.classList.contains('is-closing')) return;
    if (reduce) { d.close(); return; }
    d.classList.add('is-closing');
    setTimeout(function () { d.classList.remove('is-closing'); d.close(); }, 420);
  }

  /* ---------- validação ---------- */
  function setErr(form, name, msg) {
    var el = form.querySelector('[data-err="' + name + '"]');
    if (el) el.textContent = msg;
    var input = form.elements[name];
    var f = el && el.closest('.field');
    if (f) { if (msg) f.setAttribute('data-invalid', ''); else f.removeAttribute('data-invalid'); }
    if (input && input.setAttribute) { if (msg) input.setAttribute('aria-invalid', 'true'); else input.removeAttribute('aria-invalid'); }
  }
  function readYou() {
    var form = body.querySelector('[data-you]');
    if (!form) return;
    st.name = form.elements.name.value; st.phone = A.digits(form.elements.phone.value); st.email = form.elements.email.value;
  }
  function validateYou() {
    readYou();
    var form = body.querySelector('[data-you]');
    var bad = null;
    ['name', 'phone', 'email', 'first'].forEach(function (k) { setErr(form, k, ''); });
    if (st.name.trim().split(/\s+/).length < 2) { setErr(form, 'name', 'Digite nome e sobrenome.'); bad = bad || form.elements.name; }
    if (st.phone.length < 10 || st.phone.length > 11) { setErr(form, 'phone', 'Digite o WhatsApp com DDD.'); bad = bad || form.elements.phone; }
    if (st.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(st.email.trim())) { setErr(form, 'email', 'Confira o e-mail.'); bad = bad || form.elements.email; }
    if (st.first === null) { setErr(form, 'first', 'Escolha uma opção.'); bad = bad || form.querySelector('[data-first]'); }
    if (bad) { bad.focus(); return false; }
    return true;
  }
  function readFicha() {
    var form = body.querySelector('[data-ficha]');
    if (!form) return;
    st.ficha.queixa = form.elements.queixa.value;
    st.ficha.meds = form.elements.meds.value;
    if (form.elements.alergiaQual) st.ficha.alergiaQual = form.elements.alergiaQual.value;
  }
  function validateFicha() {
    readFicha();
    var form = body.querySelector('[data-ficha]');
    var f = st.ficha, bad = null;
    setErr(form, 'queixa', ''); setErr(form, 'alergia', '');
    if (f.queixa.trim().length < 3) { setErr(form, 'queixa', 'Conte em poucas palavras.'); bad = bad || form.elements.queixa; }
    if (f.alergia === null) { setErr(form, 'alergia', 'Responda sim ou não.'); bad = bad || form.querySelector('[data-alergia]'); }
    else if (f.alergia && f.alergiaQual.trim().length < 2) { setErr(form, 'alergia', 'Diga a que você tem alergia.'); bad = bad || form.elements.alergiaQual; }
    if (bad) { bad.focus(); return false; }
    return true;
  }

  function confirm() {
    if (!validateYou()) return;
    try {
      var a = A.book({ treatment: st.treatment, dentist: st.dentist, date: st.date, start: st.start, name: st.name, phone: st.phone, email: st.email, first: st.first, payment: st.payment });
      try { localStorage.setItem(CLIENT_KEY, JSON.stringify({ name: st.name.trim(), phone: st.phone, email: st.email.trim() })); } catch (e) { }
      st.appt = a;
      updateMineBtn();
      go(5, 1);
      toast('Horário reservado: ' + A.dayLabel(a.date) + ', ' + A.hm(a.start));
    } catch (err) {
      if (err.taken) { st.start = null; st.step = 3; st.dir = -1; st.error = err.message; render(); st.error = ''; }
      else { st.error = err.message; render(); }
    }
  }
  function sendFicha() {
    if (!validateFicha()) return;
    var f = st.ficha;
    var data = { queixa: f.queixa.trim(), ansiedade: f.ansiedade || 0, alergia: f.alergia ? f.alergiaQual.trim() : '', meds: f.meds.trim(), condicoes: f.condicoes.slice(), ultima: f.ultima, prefs: f.prefs.slice(), at: Date.now() };
    st.appt = A.update(st.appt.id, { ficha: data });
    go(6, 1);
  }

  function downloadIcs() {
    var a = A.find(st.appt.id);
    var blob = new Blob([A.icsText(a)], { type: 'text/calendar' });
    var url = URL.createObjectURL(blob);
    var link = document.createElement('a');
    link.href = url; link.download = 'alva-consulta-' + a.code + '.ics';
    document.body.appendChild(link); link.click(); link.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
  }

  /* ---------- eventos ---------- */
  dialog.addEventListener('click', function (e) {
    var t;
    if (e.target === dialog || e.target.closest('[data-bk-close]')) { animatedClose(dialog); return; }
    if (e.target.closest('[data-bk-back]')) { if (st.step === 4) readYou(); if (st.step > 1 && st.step <= 4) go(st.step - 1, -1); return; }
    if ((t = e.target.closest('[data-treat]'))) {
      st.treatment = t.getAttribute('data-treat');
      var tr = A.treatment(st.treatment);
      if (st.dentist !== 'any' && tr.who.indexOf(st.dentist) < 0) st.dentist = 'any';
      st.date = null; st.start = null;
      if (tr.who.length === 1) { st.dentist = tr.who[0]; go(3, 1); } else go(2, 1);
      return;
    }
    if ((t = e.target.closest('[data-dent]'))) { st.dentist = t.getAttribute('data-dent'); st.date = null; st.start = null; go(3, 1); return; }
    if ((t = e.target.closest('[data-day]'))) {
      var sx = body.querySelector('[data-days]').scrollLeft;
      st.date = t.getAttribute('data-day'); st.start = null; st.dir = 1; render(false);
      body.querySelector('.pane').classList.remove('step-fwd');
      body.querySelector('[data-days]').scrollLeft = sx;
      var again = body.querySelector('[data-day="' + st.date + '"]'); if (again) again.focus();
      return;
    }
    if ((t = e.target.closest('[data-slot]'))) {
      st.start = +t.getAttribute('data-slot');
      body.querySelectorAll('[data-slot]').forEach(function (b) { b.setAttribute('aria-pressed', String(b === t)); });
      foot.innerHTML = footHtml();
      return;
    }
    if ((t = e.target.closest('[data-first]'))) { st.first = t.getAttribute('data-first') === '1'; pressIn(t, '[data-first]'); setErr(body.querySelector('[data-you]'), 'first', ''); return; }
    if ((t = e.target.closest('[data-pay]'))) { st.payment = t.getAttribute('data-pay'); pressIn(t, '[data-pay]'); return; }
    if ((t = e.target.closest('[data-anx]'))) { st.ficha.ansiedade = +t.getAttribute('data-anx'); pressIn(t, '[data-anx]'); return; }
    if ((t = e.target.closest('[data-alergia]'))) {
      readFicha(); st.ficha.alergia = t.getAttribute('data-alergia') === '1'; rerenderKeep();
      if (st.ficha.alergia) { var q = body.querySelector('[name="alergiaQual"]'); if (q) q.focus(); }
      return;
    }
    if ((t = e.target.closest('[data-cond]'))) {
      var c = t.getAttribute('data-cond'), list = st.ficha.condicoes;
      if (c === 'none') { st.ficha.condicoes = []; st.ficha.noCond = true; }
      else { st.ficha.noCond = false; var i = list.indexOf(c); if (i >= 0) list.splice(i, 1); else list.push(c); }
      body.querySelectorAll('[data-cond]').forEach(function (b) { var id = b.getAttribute('data-cond'); b.setAttribute('aria-pressed', String(id === 'none' ? (st.ficha.noCond === true && !st.ficha.condicoes.length) : st.ficha.condicoes.indexOf(id) >= 0)); });
      return;
    }
    if ((t = e.target.closest('[data-last]'))) { st.ficha.ultima = t.getAttribute('data-last'); pressIn(t, '[data-last]'); return; }
    if ((t = e.target.closest('[data-pref]'))) {
      var p = t.getAttribute('data-pref'), pl = st.ficha.prefs, j = pl.indexOf(p);
      if (j >= 0) pl.splice(j, 1); else pl.push(p);
      t.setAttribute('aria-pressed', String(j < 0));
      return;
    }
    if (e.target.closest('[data-next]')) {
      if (st.step === 3 && st.start != null) go(4, 1);
      else if (st.step === 4) confirm();
      else if (st.step === 5) sendFicha();
      return;
    }
    if (e.target.closest('[data-skip]')) { go(6, 1); return; }
    if (e.target.closest('[data-goto-ficha]')) { st.fichaOnly = true; go(5, -1); return; }
    if (e.target.closest('[data-ics]')) { downloadIcs(); return; }
  });
  function pressIn(btn, sel) { btn.parentNode.querySelectorAll(sel).forEach(function (b) { b.setAttribute('aria-pressed', String(b === btn)); }); }
  function rerenderKeep() { var y = body.scrollTop; render(false); body.querySelector('.pane').classList.remove('step-fwd', 'step-back'); body.scrollTop = y; }

  dialog.addEventListener('input', function (e) {
    if (e.target.name === 'phone') e.target.value = maskPhone(e.target.value);
    var f = e.target.closest('.field'); if (f && f.hasAttribute('data-invalid')) { f.removeAttribute('data-invalid'); var er = f.querySelector('.err'); if (er) er.textContent = ''; }
  });
  dialog.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && e.target.tagName === 'INPUT') { e.preventDefault(); var n = foot.querySelector('[data-next]'); if (n && !n.disabled) n.click(); }
  });
  dialog.addEventListener('cancel', function (e) { e.preventDefault(); animatedClose(dialog); });

  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-book]');
    if (!b || b.closest('dialog')) return;
    open(b.getAttribute('data-book') || null);
  });

  /* ---------- minha consulta ---------- */
  function mineHtml() {
    var a = A.last();
    if (!a) return '<h2 class="drawer__title serif" id="mine-title">Nenhuma consulta</h2><p class="drawer__sub">Quando você agendar, ela aparece aqui.</p>';
    var tr = A.treatment(a.treatment), den = A.dentist(a.dentist), s = A.status(a.status);
    var steps = ['agendada', 'confirmada', 'chegou', 'atendimento', 'concluida'];
    var idx = steps.indexOf(a.status);
    var off = a.status === 'cancelada' || a.status === 'faltou';
    return '<h2 class="drawer__title serif" id="mine-title" tabindex="-1">' + tr.name + '</h2>' +
      '<p class="drawer__sub">' + den.name + ' · ' + A.dayLabel(a.date, true) + ', ' + A.hm(a.start) + '</p>' +
      '<p class="done__code serif">' + a.code + '</p>' +
      (off ? '<p class="alert">' + (a.status === 'cancelada' ? 'Consulta cancelada.' : 'Marcada como falta.') + '</p>' :
        '<ol class="track">' + ['Agendada', 'Confirmada pela recepção', 'Você chegou', 'Em atendimento', 'Concluída'].map(function (name, i) {
          var h = a.history.filter(function (x) { return x.status === steps[i]; }).pop();
          return '<li class="' + (i < idx ? 'is-past' : i === idx ? 'is-now' : '') + '"><b>' + name + '</b><small>' + (h ? new Date(h.at).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : i < idx ? '—' : 'aguardando') + '</small></li>';
        }).join('') + '</ol>') +
      '<div class="info"><b>Ficha pré-consulta</b>' + (a.ficha ? 'Recebida. Obrigado!' : 'Ainda não preenchida.') + '</div>' +
      (!a.ficha && !off ? '<button type="button" class="btn btn--dark btn--block" data-mine-ficha>Preencher a ficha</button>' : '') +
      (!off && (a.status === 'agendada' || a.status === 'confirmada') ? '<div class="cancel" data-cancel-wrap><button type="button" class="link-btn" data-mine-cancel>Cancelar consulta</button></div>' : '') +
      '<p class="muted small">Teste ao vivo: abra a <a href="recepcao.html?id=' + a.id + '" target="_blank" rel="noopener">visão da recepção</a> em outra aba e mude o status. Esta tela acompanha sozinha.</p>';
  }
  function openMine() { mineBody.innerHTML = mineHtml(); mine.classList.remove('is-closing'); if (!mine.open) mine.showModal(); var t = mineBody.querySelector('#mine-title'); if (t) t.focus({ preventScroll: true }); }
  mine.addEventListener('click', function (e) {
    if (e.target === mine || e.target.closest('[data-mine-close]')) { animatedClose(mine); return; }
    if (e.target.closest('[data-mine-ficha]')) { animatedClose(mine); setTimeout(function () { open(null, 5); }, reduce ? 0 : 430); return; }
    if (e.target.closest('[data-mine-cancel]')) {
      e.target.closest('[data-cancel-wrap]').innerHTML = '<p>Cancelar mesmo? O horário fica livre para outra pessoa.</p><div class="seg"><button type="button" data-mine-cancel-yes>Sim, cancelar</button><button type="button" data-mine-cancel-no>Manter</button></div>';
      mineBody.querySelector('[data-mine-cancel-no]').focus();
      return;
    }
    if (e.target.closest('[data-mine-cancel-no]')) { mineBody.innerHTML = mineHtml(); return; }
    if (e.target.closest('[data-mine-cancel-yes]')) { var a = A.last(); A.update(a.id, { status: 'cancelada' }); mineBody.innerHTML = mineHtml(); updateMineBtn(); toast('Consulta cancelada.'); return; }
  });
  mine.addEventListener('cancel', function (e) { e.preventDefault(); animatedClose(mine); });
  document.addEventListener('click', function (e) { if (e.target.closest('[data-open-mine]')) openMine(); });

  function updateMineBtn() {
    var a = A.last();
    document.querySelectorAll('[data-open-mine]').forEach(function (b) { b.hidden = !a || a.status === 'cancelada' || a.date < A.today(); });
  }
  updateMineBtn();

  /* ---------- avisos ---------- */
  var toastEl = document.querySelector('[data-toast]'), tt;
  function toast(msg) { toastEl.textContent = msg; toastEl.classList.add('is-on'); clearTimeout(tt); tt = setTimeout(function () { toastEl.classList.remove('is-on'); }, 3600); }
  window.AlvaToast = toast;

  var known = (A.last() || {}).status || null;
  window.addEventListener('storage', function (e) {
    if (e.key !== A.KEY) return;
    var a = A.last();
    if (a && known && a.status !== known) toast('Sua consulta: ' + A.status(a.status).name.toLowerCase());
    known = a ? a.status : null;
    if (mine.open) mineBody.innerHTML = mineHtml();
    if (dialog.open && st && st.step === 3) rerenderKeep();
    updateMineBtn();
  });
  document.addEventListener('alva:data', function () { var a = A.last(); known = a ? a.status : null; });
})();
