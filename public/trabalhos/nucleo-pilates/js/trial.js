/* NÚCLEO Pilates — aula experimental em 4 etapas + "Minha aula" */
(function () {
  'use strict';
  var N = window.Nucleo;
  var CLIENT_KEY = 'nucleo-pilates:cliente';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var dialog = document.getElementById('experimental');
  var body = dialog.querySelector('[data-tr-body]');
  var foot = dialog.querySelector('[data-tr-foot]');
  var backBtn = dialog.querySelector('[data-tr-back]');
  var countEl = dialog.querySelector('[data-tr-count]');
  var barEl = dialog.querySelector('[data-tr-bar]');
  var mine = document.getElementById('minha');
  var mineBody = mine.querySelector('[data-mine-body]');
  var EXP = [['nunca', 'Nunca fiz'], ['ja', 'Já fiz'], ['pratico', 'Pratico hoje']];

  var st;
  function client() { try { return JSON.parse(localStorage.getItem(CLIENT_KEY) || '{}'); } catch (e) { return {}; } }
  function fresh(modId, key) {
    var c = client();
    return { step: 1, dir: 1, mod: modId || null, date: key ? key.split('T')[0] : null, key: key || null, name: c.name || '', phone: c.phone || '', exp: null, goals: [], limits: [], noLimit: false, note: '', booking: null, error: '' };
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function maskPhone(v) {
    var d = N.digits(v).slice(0, 11);
    if (d.length <= 2) return d.length ? '(' + d : '';
    if (d.length <= 6) return '(' + d.slice(0, 2) + ') ' + d.slice(2);
    if (d.length <= 10) return '(' + d.slice(0, 2) + ') ' + d.slice(2, 6) + '-' + d.slice(6);
    return '(' + d.slice(0, 2) + ') ' + d.slice(2, 7) + '-' + d.slice(7);
  }
  function title(t, sub) { return '<h2 class="drawer__title" id="tr-title" tabindex="-1">' + t + '</h2>' + (sub ? '<p class="drawer__sub">' + sub + '</p>' : ''); }
  function errBox() { return st.error ? '<p class="alert" role="alert">' + esc(st.error) + '</p>' : ''; }
  function activeTrial() { var t = N.trial(); if (!t || t.status !== 'ok') return null; var c = N.classByKey(t.key); return c && !c.past ? t : null; }
  function trialClasses(date) {
    return N.classesOn(date).filter(function (c) {
      return !c.past && c.free > 0 && N.mod(c.mod).trial && (!st.mod || st.mod === 'any' || c.mod === st.mod) &&
        (date !== N.today() || c.start - N.nowMin() >= 60);
    });
  }

  /* ---------- etapas ---------- */
  function vMod() {
    return title('Por onde quer <em>começar</em>?', 'A aula experimental é sem custo, uma por pessoa.') + errBox() +
      '<div class="opts" role="group" aria-label="Modalidade">' + N.MODS.filter(function (m) { return m.trial; }).map(function (m) {
        return '<button type="button" class="opt" data-mod="' + m.id + '" aria-pressed="' + (st.mod === m.id) + '"><img src="img/' + m.img + '-sm.webp" alt="" loading="lazy"><span><b>' + m.name + '</b><small>' + m.short + ' Até ' + m.cap + ' alunos.</small></span><i aria-hidden="true"></i></button>';
      }).join('') +
      '<button type="button" class="opt" data-mod="any" aria-pressed="' + (st.mod === 'any') + '"><span class="opt__mono" aria-hidden="true">◎</span><span><b>Me indica</b><small>Mostramos todas as turmas com vaga. Na aula a gente orienta.</small></span><i aria-hidden="true"></i></button>' +
      '</div>';
  }
  function vWhen() {
    var ds = N.days().filter(function (d) { return trialClasses(d).length; });
    if (!st.date || ds.indexOf(st.date) < 0) { st.date = ds[0] || null; }
    var list = st.date ? trialClasses(st.date) : [];
    if (st.key && !list.some(function (c) { return c.key === st.key; })) st.key = null;
    var all = N.days();
    var modName = st.mod && st.mod !== 'any' ? N.mod(st.mod).name : 'Todas as modalidades';
    return title('Qual <em>turma</em>?', modName + ' · próximas duas semanas') + errBox() +
      '<div class="days" role="group" aria-label="Dia" data-days>' + all.map(function (d) {
        var dt = N.parse(d), ok = ds.indexOf(d) >= 0;
        return '<button type="button" class="day" data-day="' + d + '" aria-pressed="' + (st.date === d) + '"' + (ok ? '' : ' disabled') + ' aria-label="' + N.dayLabel(d, true) + (ok ? '' : ', sem vagas') + '">' +
          '<small>' + (d === N.today() ? 'hoje' : N.WDS[dt.getDay()]) + '</small><b>' + dt.getDate() + '</b><small>' + N.MON[dt.getMonth()] + '</small></button>';
      }).join('') + '</div>' +
      (st.date ? '<p class="when-label">' + N.dayLabel(st.date, true) + '</p><div class="slot-row">' + list.map(function (c) {
        return '<button type="button" class="slot" data-key="' + c.key + '" aria-pressed="' + (st.key === c.key) + '"><b>' + c.label + '</b><small>' + N.mod(c.mod).name + ' · ' + N.teacher(c.teacher).first + ' · ' + (c.free === 1 ? 'última vaga' : c.free + ' vagas') + '</small></button>';
      }).join('') + '</div>' : '<p class="empty">Sem vagas para experimental nas próximas duas semanas.</p>');
  }
  function vYou() {
    return title('Quem vem <em>treinar</em>?', 'Usamos o WhatsApp só para confirmar a aula.') + errBox() +
      '<form class="form" data-you novalidate>' +
      '<label class="field"><span>Nome completo</span><input class="input" name="name" autocomplete="name" value="' + esc(st.name) + '" required><em class="err" data-err="name"></em></label>' +
      '<label class="field"><span>WhatsApp</span><input class="input" name="phone" type="tel" inputmode="tel" autocomplete="tel" placeholder="(19) 98765-4321" value="' + esc(maskPhone(st.phone)) + '" required><em class="err" data-err="phone"></em></label>' +
      '<fieldset class="field"><legend>Já fez pilates?</legend><div class="seg">' + EXP.map(function (x) {
        return '<button type="button" data-exp="' + x[0] + '" aria-pressed="' + (st.exp === x[0]) + '">' + x[1] + '</button>';
      }).join('') + '</div><em class="err" data-err="exp"></em></fieldset>' +
      '</form>' + summary();
  }
  function summary() {
    var c = N.classByKey(st.key); if (!c) return '';
    return '<div class="summary"><p class="group-label">Sua aula</p><p><b>' + N.mod(c.mod).name + '</b> com ' + N.teacher(c.teacher).name + '</p><p>' + N.dayLabel(c.date, true) + ' às ' + c.label + ' · 55 min</p><p class="muted">Sem custo · chegue 10 minutos antes</p></div>';
  }
  function vBody() {
    return title('Conta do seu <em>corpo</em>.', 'O instrutor lê antes da aula e adapta os exercícios.') +
      '<p class="note">Demonstração: não use dados reais de saúde. As respostas ficam só neste navegador.</p>' + errBox() +
      '<form class="form" data-body novalidate>' +
      '<fieldset class="field"><legend>O que você busca? <small>(escolha uma ou mais)</small></legend><div class="chips-pick">' + N.GOALS.map(function (g) {
        return '<button type="button" data-goal="' + esc(g) + '" aria-pressed="' + (st.goals.indexOf(g) >= 0) + '">' + g + '</button>';
      }).join('') + '</div><em class="err" data-err="goals"></em></fieldset>' +
      '<fieldset class="field"><legend>Alguma dor ou restrição?</legend><div class="chips-pick">' + N.LIMITS.map(function (l) {
        return '<button type="button" data-limit="' + esc(l) + '" aria-pressed="' + (st.limits.indexOf(l) >= 0) + '">' + l + '</button>';
      }).join('') + '<button type="button" data-limit="none" aria-pressed="' + (st.noLimit && !st.limits.length) + '">Nenhuma</button></div><em class="err" data-err="limits"></em></fieldset>' +
      '<label class="field"><span>Quer contar mais alguma coisa? <small>(opcional)</small></span><textarea class="input" name="note" maxlength="240" placeholder="Ex.: hérnia de disco em 2022, já liberada">' + esc(st.note) + '</textarea></label>' +
      '</form>';
  }
  function vDone() {
    var b = st.booking, c = N.classByKey(b.key), t = N.teacher(c.teacher);
    return '<div class="done">' +
      '<svg class="done__mark" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="30"/><path d="M19 33l9 9 17-19"/></svg>' +
      title('Te esperamos, <em>' + esc(b.name.split(' ')[0]) + '</em>.', 'Aula experimental confirmada. Guarde o código.') +
      '<p class="done__code">' + b.code + '</p>' +
      '<dl class="done__list"><div><dt>Modalidade</dt><dd>' + N.mod(c.mod).name + '</dd></div><div><dt>Com</dt><dd>' + t.name + '</dd></div><div><dt>Quando</dt><dd>' + N.dayLabel(c.date, true) + ', ' + c.label + '</dd></div><div><dt>Valor</dt><dd>Sem custo</dd></div></dl>' +
      '<div class="info"><b>O que levar</b><ul class="bring"><li>Meia antiderrapante (vendemos na recepção)</li><li>Roupa confortável, sem zíper</li><li>Chegue 10 minutos antes para a avaliação</li></ul></div>' +
      '<div class="done__actions"><button type="button" class="btn btn--dark btn--block" data-ics>Adicionar à minha agenda</button>' +
      '<button type="button" class="btn btn--line btn--block" data-see-grade>Ver minha vaga na grade</button></div>' +
      '<div class="pitch"><p class="group-label">Gostou deste agendamento?</p><p>Este site é uma demonstração. A ANDRADE cria sites assim, com grade, vagas e área do aluno de verdade, para studios e academias.</p><a href="/" target="_blank" rel="noopener">Conhecer a ANDRADE ↗</a></div>' +
      '</div>';
  }
  function vHas() {
    var t = activeTrial(), c = N.classByKey(t.key);
    return title('Você já tem <em>uma aula</em> marcada.', 'A experimental é uma por pessoa.') +
      '<div class="summary"><p class="group-label">' + t.code + '</p><p><b>' + N.mod(c.mod).name + '</b> com ' + N.teacher(c.teacher).name + '</p><p>' + N.dayLabel(c.date, true) + ' às ' + c.label + '</p></div>';
  }

  var VIEWS = [vHas, vMod, vWhen, vYou, vBody, vDone];
  function footHtml() {
    if (st.step === 0) return '<button type="button" class="btn btn--dark btn--block" data-goto-mine>Ver ou cancelar minha aula</button>';
    if (st.step === 1) return '<p class="foot-hint">Toque numa opção para seguir.</p>';
    if (st.step === 2) return '<button type="button" class="btn btn--dark btn--block" data-next' + (st.key ? '' : ' disabled') + '>' + (st.key ? 'Continuar com ' + st.key.split('T')[1] : 'Escolha uma turma') + ' <span class="arrow" aria-hidden="true">→</span></button>';
    if (st.step === 3) return '<button type="button" class="btn btn--dark btn--block" data-next>Continuar <span class="arrow" aria-hidden="true">→</span></button>';
    if (st.step === 4) return '<button type="button" class="btn btn--dark btn--block" data-next>Confirmar aula experimental <span class="arrow" aria-hidden="true">→</span></button>';
    return '<button type="button" class="btn btn--line btn--block" data-tr-close>Fechar</button>';
  }
  function render(focus) {
    body.innerHTML = '<div class="pane ' + (reduce ? '' : st.dir > 0 ? 'step-fwd' : 'step-back') + '">' + VIEWS[st.step]() + '</div>';
    foot.innerHTML = footHtml();
    var n = Math.max(1, Math.min(st.step, 4));
    countEl.textContent = N.pad(n);
    barEl.style.transform = 'scaleX(' + (st.step >= 5 || st.step === 0 ? 1 : n / 4) + ')';
    backBtn.style.visibility = (st.step >= 2 && st.step <= 4) ? 'visible' : 'hidden';
    if (st.step === 2) { var sel = body.querySelector('.day[aria-pressed="true"]'); if (sel) sel.scrollIntoView({ block: 'nearest', inline: 'center' }); }
    if (focus !== false) { var t = body.querySelector('#tr-title'); if (t) t.focus({ preventScroll: true }); }
    body.scrollTop = 0;
  }
  function go(step, dir) { st.step = step; st.dir = dir || 1; st.error = ''; render(); }

  function open(modId, key) {
    st = fresh(modId, key);
    if (activeTrial()) st.step = 0;
    else if (key) { var c = N.classByKey(key); if (c && c.free > 0 && !c.past) { st.mod = c.mod; st.step = 3; } else { st.key = null; st.step = 2; } }
    else if (modId) st.step = 2;
    render(false);
    dialog.classList.remove('is-closing');
    if (!dialog.open) dialog.showModal();
    var t = body.querySelector('#tr-title'); if (t) t.focus({ preventScroll: true });
  }
  window.NucleoTrial = open;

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
    var f = el && el.closest('.field');
    if (f) { if (msg) f.setAttribute('data-invalid', ''); else f.removeAttribute('data-invalid'); }
    var input = form.elements[name];
    if (input && input.setAttribute) { if (msg) input.setAttribute('aria-invalid', 'true'); else input.removeAttribute('aria-invalid'); }
  }
  function readYou() { var f = body.querySelector('[data-you]'); if (!f) return; st.name = f.elements.name.value; st.phone = N.digits(f.elements.phone.value); }
  function validateYou() {
    readYou();
    var f = body.querySelector('[data-you]'), bad = null;
    ['name', 'phone', 'exp'].forEach(function (k) { setErr(f, k, ''); });
    if (st.name.trim().split(/\s+/).length < 2) { setErr(f, 'name', 'Digite nome e sobrenome.'); bad = bad || f.elements.name; }
    if (st.phone.length < 10 || st.phone.length > 11) { setErr(f, 'phone', 'Digite o WhatsApp com DDD.'); bad = bad || f.elements.phone; }
    if (!st.exp) { setErr(f, 'exp', 'Escolha uma opção.'); bad = bad || f.querySelector('[data-exp]'); }
    if (bad) { bad.focus(); return false; }
    return true;
  }
  function readBody() { var f = body.querySelector('[data-body]'); if (f) st.note = f.elements.note.value; }
  function validateBody() {
    readBody();
    var f = body.querySelector('[data-body]'), bad = null;
    setErr(f, 'goals', ''); setErr(f, 'limits', '');
    if (!st.goals.length) { setErr(f, 'goals', 'Escolha pelo menos um objetivo.'); bad = bad || f.querySelector('[data-goal]'); }
    if (!st.limits.length && !st.noLimit) { setErr(f, 'limits', 'Marque uma restrição ou "Nenhuma".'); bad = bad || f.querySelector('[data-limit]'); }
    if (bad) { bad.focus(); return false; }
    return true;
  }
  function confirm() {
    if (!validateBody()) return;
    try {
      var b = N.bookTrial({ key: st.key, name: st.name.trim(), phone: st.phone, exp: st.exp, goals: st.goals.slice(), limits: st.noLimit ? [] : st.limits.slice(), note: st.note.trim() });
      try { localStorage.setItem(CLIENT_KEY, JSON.stringify({ name: st.name.trim(), phone: st.phone })); } catch (e) { /* */ }
      st.booking = b;
      updateMineBtn();
      go(5, 1);
    } catch (err) {
      if (err.full) { st.key = null; st.step = 2; st.dir = -1; st.error = err.message; render(); st.error = ''; }
      else { st.error = err.message; render(); }
    }
  }
  function downloadIcs(b) {
    var c = N.classByKey(b.key);
    var blob = new Blob([N.icsText(c, 'Aula experimental de ' + N.mod(c.mod).name.toLowerCase() + ' · NÚCLEO')], { type: 'text/calendar' });
    var url = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = url; a.download = 'nucleo-experimental-' + b.code + '.ics';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
  }

  /* ---------- eventos ---------- */
  function pressIn(btn, sel) { btn.parentNode.querySelectorAll(sel).forEach(function (b) { b.setAttribute('aria-pressed', String(b === btn)); }); }
  dialog.addEventListener('click', function (e) {
    var t;
    if (e.target === dialog || e.target.closest('[data-tr-close]')) { animatedClose(dialog); return; }
    if (e.target.closest('[data-tr-back]')) { if (st.step === 3) readYou(); if (st.step === 4) readBody(); if (st.step > 1 && st.step <= 4) go(st.step - 1, -1); return; }
    if ((t = e.target.closest('[data-mod]'))) { st.mod = t.getAttribute('data-mod'); st.date = null; st.key = null; go(2, 1); return; }
    if ((t = e.target.closest('[data-day]'))) {
      var sx = body.querySelector('[data-days]').scrollLeft;
      st.date = t.getAttribute('data-day'); st.key = null; render(false);
      body.querySelector('.pane').classList.remove('step-fwd');
      body.querySelector('[data-days]').scrollLeft = sx;
      var again = body.querySelector('[data-day="' + st.date + '"]'); if (again) again.focus();
      return;
    }
    if ((t = e.target.closest('[data-key]'))) { st.key = t.getAttribute('data-key'); pressIn(t, '[data-key]'); foot.innerHTML = footHtml(); return; }
    if ((t = e.target.closest('[data-exp]'))) { st.exp = t.getAttribute('data-exp'); pressIn(t, '[data-exp]'); setErr(body.querySelector('[data-you]'), 'exp', ''); return; }
    if ((t = e.target.closest('[data-goal]'))) {
      var g = t.getAttribute('data-goal'), i = st.goals.indexOf(g);
      if (i >= 0) st.goals.splice(i, 1); else st.goals.push(g);
      t.setAttribute('aria-pressed', String(i < 0)); setErr(body.querySelector('[data-body]'), 'goals', '');
      return;
    }
    if ((t = e.target.closest('[data-limit]'))) {
      var l = t.getAttribute('data-limit');
      if (l === 'none') { st.limits = []; st.noLimit = true; }
      else { st.noLimit = false; var j = st.limits.indexOf(l); if (j >= 0) st.limits.splice(j, 1); else st.limits.push(l); }
      body.querySelectorAll('[data-limit]').forEach(function (b) { var id = b.getAttribute('data-limit'); b.setAttribute('aria-pressed', String(id === 'none' ? (st.noLimit && !st.limits.length) : st.limits.indexOf(id) >= 0)); });
      setErr(body.querySelector('[data-body]'), 'limits', '');
      return;
    }
    if (e.target.closest('[data-next]')) {
      if (st.step === 2 && st.key) go(3, 1);
      else if (st.step === 3) { if (validateYou()) go(4, 1); }
      else if (st.step === 4) confirm();
      return;
    }
    if (e.target.closest('[data-ics]')) { downloadIcs(st.booking); return; }
    if (e.target.closest('[data-see-grade]')) {
      var key = st.booking.key;
      animatedClose(dialog);
      setTimeout(function () {
        var day = document.querySelector('[data-gday="' + key.split('T')[0] + '"]');
        if (day) day.click();
        var g = document.getElementById('grade');
        if (window.NucleoLenis) window.NucleoLenis.scrollTo(g, { offset: -20 }); else g.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
      }, reduce ? 0 : 450);
      return;
    }
    if (e.target.closest('[data-goto-mine]')) { animatedClose(dialog); setTimeout(openMine, reduce ? 0 : 430); return; }
  });
  dialog.addEventListener('input', function (e) {
    if (e.target.name === 'phone') e.target.value = maskPhone(e.target.value);
    var f = e.target.closest('.field'); if (f && f.hasAttribute('data-invalid')) { f.removeAttribute('data-invalid'); var er = f.querySelector('.err'); if (er) er.textContent = ''; }
  });
  dialog.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && e.target.tagName === 'INPUT') { e.preventDefault(); var n = foot.querySelector('[data-next]'); if (n && !n.disabled) n.click(); }
  });
  dialog.addEventListener('cancel', function (e) { e.preventDefault(); animatedClose(dialog); });

  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-trial], [data-trial-key]');
    if (!b || b.closest('dialog')) return;
    open(b.getAttribute('data-trial') || null, b.getAttribute('data-trial-key') || null);
  });

  /* ---------- minha aula ---------- */
  function mineHtml() {
    var t = N.trial();
    if (!t) return '<h2 class="drawer__title" id="mine-title">Nenhuma aula</h2><p class="drawer__sub">Quando você agendar, ela aparece aqui.</p>';
    var c = N.classByKey(t.key), m = N.mod(c.mod), te = N.teacher(c.teacher);
    var off = t.status === 'cancelada';
    var mins = N.minutesUntil(c);
    var left = mins > 1440 ? 'Faltam ' + Math.ceil(mins / 1440) + ' dias' : mins > 60 ? 'Faltam ' + Math.floor(mins / 60) + 'h' + N.pad(mins % 60) : mins > 0 ? 'Começa em ' + mins + ' min' : 'Aula já começou';
    return '<h2 class="drawer__title" id="mine-title" tabindex="-1">' + m.name + ' <em>experimental</em></h2>' +
      '<p class="drawer__sub">' + te.name + ' · ' + N.dayLabel(c.date, true) + ', ' + c.label + '</p>' +
      '<p class="done__code">' + t.code + '</p>' +
      (off ? '<p class="alert">Aula cancelada. A vaga voltou para a grade.</p>' : '<div class="info"><b>' + left + '</b>Chegue 10 minutos antes. A turma tem ' + c.taken + ' de ' + c.cap + ' vagas ocupadas, contando a sua.</div>') +
      '<div class="info"><b>Seu objetivo</b>' + esc((t.goals || []).join(', ') || '—') + (t.limits && t.limits.length ? '<br>Atenção a: ' + esc(t.limits.join(', ')) : '') + '</div>' +
      (!off && mins > 0 ? '<div class="cancel" data-cancel-wrap><button type="button" class="link-btn" data-mine-cancel>Cancelar aula experimental</button></div>' : '') +
      '<p class="muted small">Teste ao vivo: abra a <a href="aluno.html" target="_blank" rel="noopener">área do aluno</a> em outra aba. A vaga que você ocupou aparece lá na hora.</p>';
  }
  function openMine() { mineBody.innerHTML = mineHtml(); mine.classList.remove('is-closing'); if (!mine.open) mine.showModal(); var t = mineBody.querySelector('#mine-title'); if (t) t.focus({ preventScroll: true }); }
  mine.addEventListener('click', function (e) {
    if (e.target === mine || e.target.closest('[data-mine-close]')) { animatedClose(mine); return; }
    if (e.target.closest('[data-mine-cancel]')) {
      e.target.closest('[data-cancel-wrap]').innerHTML = '<p>Cancelar mesmo? A vaga volta para a grade.</p><div class="seg"><button type="button" data-mine-cancel-yes>Sim, cancelar</button><button type="button" data-mine-cancel-no>Manter</button></div>';
      mineBody.querySelector('[data-mine-cancel-no]').focus();
      return;
    }
    if (e.target.closest('[data-mine-cancel-no]')) { mineBody.innerHTML = mineHtml(); return; }
    if (e.target.closest('[data-mine-cancel-yes]')) { N.cancelTrial(); mineBody.innerHTML = mineHtml(); updateMineBtn(); toast('Aula experimental cancelada.'); return; }
  });
  mine.addEventListener('cancel', function (e) { e.preventDefault(); animatedClose(mine); });
  document.addEventListener('click', function (e) { if (e.target.closest('[data-open-mine]')) openMine(); });

  function updateMineBtn() { var t = activeTrial(); document.querySelectorAll('[data-open-mine]').forEach(function (b) { b.hidden = !t; }); }
  updateMineBtn();

  /* ---------- avisos ---------- */
  var toastEl = document.querySelector('[data-toast]'), tt;
  function toast(msg) { toastEl.textContent = msg; toastEl.classList.add('is-on'); clearTimeout(tt); tt = setTimeout(function () { toastEl.classList.remove('is-on'); }, 3600); }
  window.NucleoToast = toast;
  window.addEventListener('storage', function (e) {
    if (e.key !== N.KEY) return;
    if (mine.open) mineBody.innerHTML = mineHtml();
    if (dialog.open && st && st.step === 2) { var y = body.scrollTop; render(false); body.querySelector('.pane').classList.remove('step-fwd', 'step-back'); body.scrollTop = y; }
    updateMineBtn();
  });
})();
