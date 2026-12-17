/* BIELA — orçamento guiado em 4 etapas (carro, problema, foto, estimativa e horário) */
(function () {
  'use strict';
  var B = window.Biela;
  var CLIENT_KEY = 'biela-oficina:cliente';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var dlg = document.getElementById('orcamento');
  var body = dlg.querySelector('[data-q-body]'), foot = dlg.querySelector('[data-q-foot]');
  var backBtn = dlg.querySelector('[data-q-back]'), countEl = dlg.querySelector('[data-q-count]'), barEl = dlg.querySelector('[data-q-bar]');
  var YEARS = []; for (var y = new Date().getFullYear() + 1; y >= 1995; y--) YEARS.push(y);
  var ICON = {
    hatch: '<path d="M8 34 L8 26 Q9 22 14 21 L24 20 Q30 12 38 11 L52 11 Q58 12 62 20 L70 22 Q74 24 74 28 L74 34 Z"/><circle cx="22" cy="35" r="6"/><circle cx="60" cy="35" r="6"/>',
    seda: '<path d="M4 34 L4 28 Q5 24 10 23 L24 21 Q32 13 42 12 L54 12 Q60 13 66 21 L74 23 Q78 25 78 29 L78 34 Z"/><circle cx="20" cy="35" r="6"/><circle cx="64" cy="35" r="6"/>',
    suv: '<path d="M6 34 L6 22 Q7 17 13 16 L22 15 Q27 8 36 8 L58 8 Q64 9 68 16 L74 18 Q78 20 78 25 L78 34 Z"/><circle cx="21" cy="35" r="6.5"/><circle cx="63" cy="35" r="6.5"/>',
    picape: '<path d="M4 34 L4 24 L42 24 L42 12 Q43 9 48 9 L60 9 Q65 10 68 17 L74 19 Q78 21 78 26 L78 34 Z"/><circle cx="18" cy="35" r="6.5"/><circle cx="64" cy="35" r="6.5"/>'
  };
  var LIGHT_ICON = {
    injecao: '<path d="M6 12h3V9h4V7h6l2 3h3v-2h2v10h-2v-2h-3l-2 3H11l-2-2H6z"/>',
    oleo: '<path d="M4 15l4-4 4 2 10-4 3 2-11 7H6z"/><path d="M26 14q0 3-1.5 3T23 14l1.5-3z"/>',
    bateria: '<rect x="5" y="9" width="22" height="13" rx="1"/><path d="M9 7h3M20 7h3M9 15h4M20 13v4M18 15h4"/>',
    temperatura: '<path d="M16 4v12"/><circle cx="16" cy="20" r="4"/><path d="M16 8h4M16 12h4M5 26q3-2 5 0t6 0 5 0 6 0"/>',
    freio: '<circle cx="16" cy="16" r="8"/><path d="M6 8q-3 8 0 16M26 8q3 8 0 16M16 11v6M16 20v1"/>',
    abs: '<circle cx="16" cy="16" r="10"/><text x="16" y="19.5" text-anchor="middle" font-size="9" font-family="monospace" stroke="none" fill="currentColor">ABS</text>',
    airbag: '<circle cx="12" cy="8" r="3"/><path d="M12 12v8l6 6M8 16l4-2M18 14a5 5 0 1 1 6 6"/>'
  };
  var st;

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function maskPhone(v) {
    var d = B.digits(v).slice(0, 11);
    if (d.length <= 2) return d.length ? '(' + d : '';
    if (d.length <= 6) return '(' + d.slice(0, 2) + ') ' + d.slice(2);
    if (d.length <= 10) return '(' + d.slice(0, 2) + ') ' + d.slice(2, 6) + '-' + d.slice(6);
    return '(' + d.slice(0, 2) + ') ' + d.slice(2, 7) + '-' + d.slice(7);
  }
  function client() { try { return JSON.parse(localStorage.getItem(CLIENT_KEY) || '{}'); } catch (e) { return {}; } }
  function fresh(zone, sym) {
    var c = client();
    return { step: 1, dir: 1, car: c.car || { type: null, make: '', model: '', year: '', km: '' }, zone: zone || null, symptoms: sym ? [sym] : [], when: [], lights: [], photo: null, note: '',
      date: null, time: null, name: c.name || '', phone: c.phone || '', order: null, error: '' };
  }
  function title(t, sub) { return '<h2 class="drawer__title" id="q-title" tabindex="-1">' + t + '</h2>' + (sub ? '<p class="drawer__sub">' + sub + '</p>' : ''); }
  function errBox() { return st.error ? '<p class="alert" role="alert">' + esc(st.error) + '</p>' : ''; }

  /* ---------- etapas ---------- */
  function vCar() {
    return title('Qual é <em>o carro?</em>', 'Ajuda a estimar peça e mão de obra.') + errBox() +
      '<form class="form" data-car novalidate>' +
      '<fieldset class="field"><legend>Tipo</legend><div class="types">' + B.TYPES.map(function (t) {
        return '<button type="button" class="type" data-type="' + t.id + '" aria-pressed="' + (st.car.type === t.id) + '"><svg viewBox="0 0 82 44" aria-hidden="true">' + ICON[t.id] + '</svg><span>' + t.name + '</span></button>';
      }).join('') + '</div><em class="err" data-err="type"></em></fieldset>' +
      '<div class="row2"><label class="field"><span>Marca</span><select class="input" name="make"><option value="">Escolha</option>' + B.MAKES.map(function (m) { return '<option' + (st.car.make === m ? ' selected' : '') + '>' + m + '</option>'; }).join('') + '</select><em class="err" data-err="make"></em></label>' +
      '<label class="field"><span>Modelo</span><input class="input" name="model" placeholder="Ex.: Onix, HB20, Gol" value="' + esc(st.car.model) + '" autocomplete="off"><em class="err" data-err="model"></em></label></div>' +
      '<div class="row2"><label class="field"><span>Ano</span><select class="input" name="year"><option value="">Escolha</option>' + YEARS.map(function (y2) { return '<option' + (+st.car.year === y2 ? ' selected' : '') + '>' + y2 + '</option>'; }).join('') + '</select><em class="err" data-err="year"></em></label>' +
      '<label class="field"><span>Quilometragem <small>(opcional)</small></span><input class="input mono" name="km" inputmode="numeric" placeholder="Ex.: 85.000" value="' + esc(st.car.km ? Number(st.car.km).toLocaleString('pt-BR') : '') + '"></label></div>' +
      '</form>';
  }
  function vProblem() {
    var list = B.SYMPTOMS.filter(function (s) { return !st.zone || s.zone === st.zone || st.symptoms.indexOf(s.id) >= 0; });
    return title('O que ele <em>está fazendo?</em>', 'Marque um ou mais. Pode tocar numa parte do carro para filtrar.') + errBox() +
      '<div class="zones" role="group" aria-label="Parte do carro"><button type="button" data-zone-f="" aria-pressed="' + !st.zone + '">Tudo</button>' + B.ZONES.map(function (z) {
        return '<button type="button" data-zone-f="' + z.id + '" aria-pressed="' + (st.zone === z.id) + '">' + z.name + '</button>';
      }).join('') + '</div>' +
      '<ul class="syms" role="group" aria-label="Sintomas">' + list.map(function (s) {
        var on = st.symptoms.indexOf(s.id) >= 0;
        return '<li><button type="button" class="sym" data-sym="' + s.id + '" aria-pressed="' + on + '"><i aria-hidden="true"></i><span>' + s.name + '</span><small class="mono">' + B.money(s.range[0]) + '+</small></button></li>';
      }).join('') + '</ul><em class="err" data-err="sym"></em>' +
      '<fieldset class="field"><legend>Quando acontece? <small>(opcional)</small></legend><div class="chips">' + B.WHEN.map(function (w) {
        return '<button type="button" data-when="' + w + '" aria-pressed="' + (st.when.indexOf(w) >= 0) + '">' + w + '</button>';
      }).join('') + '</div></fieldset>' +
      '<fieldset class="field"><legend>Alguma luz acesa no painel? <small>(opcional)</small></legend><div class="lights">' + B.LIGHTS.map(function (l) {
        return '<button type="button" class="light light--' + l.sev + '" data-light="' + l.id + '" aria-pressed="' + (st.lights.indexOf(l.id) >= 0) + '" title="' + l.name + '"><svg viewBox="0 0 32 32" aria-hidden="true">' + LIGHT_ICON[l.id] + '</svg><span>' + l.name + '</span></button>';
      }).join('') + '</div></fieldset>' +
      (st.lights.some(function (l) { return B.light(l).sev === 'stop'; }) ? '<p class="note">Luz vermelha de óleo, temperatura ou freio: evite rodar com o carro. Se precisar, a gente indica um guincho.</p>' : '');
  }
  function vPhoto() {
    return title('Uma foto <em>ajuda muito.</em>', 'Do painel aceso, de um vazamento, de onde faz barulho. É opcional.') + errBox() +
      '<div class="photo' + (st.photo ? ' has-photo' : '') + '">' +
      (st.photo ? '<img src="' + st.photo + '" alt="Sua foto"><button type="button" class="btn btn--line btn--sm" data-photo-rm>Trocar foto</button>'
        : '<label class="photo__drop"><input type="file" accept="image/*" capture="environment" data-photo class="sr-only"><svg viewBox="0 0 40 40" aria-hidden="true"><path d="M6 13h7l3-4h8l3 4h7v19H6z" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="20" cy="22" r="6" fill="none" stroke="currentColor" stroke-width="2"/></svg><b>Tirar ou escolher foto</b><small>JPG ou PNG. A foto é reduzida antes de enviar.</small></label>') +
      '</div><p class="photo__status" data-photo-status aria-live="polite"></p>' +
      '<label class="field"><span>Quer contar mais? <small>(opcional)</small></span><textarea class="input" name="note" maxlength="300" placeholder="Ex.: começou depois que passei num buraco; piora com o motor frio">' + esc(st.note) + '</textarea></label>' +
      '<p class="note note--quiet">Demonstração: a foto e o texto ficam só neste navegador.</p>';
  }
  function vSlot() {
    var est = B.estimate(st.symptoms, st.car.type);
    var ds = B.days().filter(function (d) { return B.slotsOn(d).some(function (s) { return !s.past && s.free > 0; }); });
    if (!st.date || ds.indexOf(st.date) < 0) st.date = ds[0] || null;
    var slots = st.date ? B.slotsOn(st.date) : [];
    return title('Estimativa e <em>horário.</em>') + errBox() +
      '<div class="est"><p class="mono est__k">Faixa para ' + esc(st.car.model || 'seu carro') + ' · ' + B.type(st.car.type).name.toLowerCase() + '</p>' +
      '<p class="est__v"><b data-count-to="' + est.min + '">' + B.money(est.min) + '</b><span>a</span><b data-count-to="' + est.max + '">' + B.money(est.max) + '</b></p>' +
      '<ul class="est__items">' + est.items.slice(0, 5).map(function (k) { return '<li>' + B.CAT[k].name + '</li>'; }).join('') + '</ul>' +
      '<p class="est__note">O valor certo sai do diagnóstico (' + B.money(B.DIAG) + ', abatido se aprovar algum item). Você aprova cada item antes da troca.</p></div>' +
      '<p class="group-label">Quando você deixa o carro?</p>' +
      '<div class="days" role="group" aria-label="Dia" data-days>' + B.days().map(function (d) {
        var dt = B.parse(d), ok = ds.indexOf(d) >= 0;
        return '<button type="button" class="day" data-day="' + d + '" aria-pressed="' + (st.date === d) + '"' + (ok ? '' : ' disabled') + ' aria-label="' + B.dayLabel(d, true) + (ok ? '' : ', fechado ou lotado') + '"><small>' + (d === B.today() ? 'hoje' : B.WDS[dt.getDay()]) + '</small><b>' + dt.getDate() + '</b></button>';
      }).join('') + '</div>' +
      '<div class="slots" role="group" aria-label="Horário">' + slots.map(function (s) {
        var off = s.past || s.free <= 0;
        return '<button type="button" class="slot" data-time="' + s.time + '" aria-pressed="' + (st.time === s.time) + '"' + (off ? ' disabled' : '') + '><b class="mono">' + s.time + '</b><small>' + (s.past ? 'passou' : s.free <= 0 ? 'lotado' : s.free === 1 ? '1 vaga' : s.free + ' vagas') + '</small></button>';
      }).join('') + '</div><em class="err" data-err="slot"></em>' +
      '<form class="form" data-you novalidate><div class="row2">' +
      '<label class="field"><span>Seu nome</span><input class="input" name="name" autocomplete="name" value="' + esc(st.name) + '"><em class="err" data-err="name"></em></label>' +
      '<label class="field"><span>WhatsApp</span><input class="input mono" name="phone" type="tel" inputmode="tel" autocomplete="tel" placeholder="(19) 98765-4321" value="' + esc(maskPhone(st.phone)) + '"><em class="err" data-err="phone"></em></label>' +
      '</div></form>';
  }
  function vDone() {
    var o = st.order;
    return '<div class="done">' +
      '<svg class="done__mark" viewBox="0 0 64 64" aria-hidden="true"><rect x="4" y="4" width="56" height="56" rx="10"/><path d="M19 33l9 9 17-19"/></svg>' +
      title('Agendado, <em>' + esc(o.customer.name.split(' ')[0]) + '.</em>', 'Guarde o código: é com ele que você acompanha tudo.') +
      '<p class="done__code mono">' + o.code + '</p>' +
      '<dl class="done__list"><div><dt>Carro</dt><dd>' + esc((o.car.make !== 'Outra' ? o.car.make + ' ' : '') + o.car.model + ' ' + o.car.year) + '</dd></div>' +
      '<div><dt>Deixar</dt><dd>' + B.dayLabel(o.dropoff.date, true) + ', ' + o.dropoff.time + '</dd></div>' +
      '<div><dt>Estimativa</dt><dd class="mono">' + B.money(o.estimate.min) + ' a ' + B.money(o.estimate.max) + '</dd></div>' +
      '<div><dt>Onde</dt><dd>Rua dos Torneiros, 320 (fictício)</dd></div></dl>' +
      '<div class="done__actions"><a class="btn btn--signal btn--block" href="acompanhar.html?os=' + o.code + '">Acompanhar agora <span class="arrow">→</span></a>' +
      '<a class="btn btn--line btn--block" href="painel.html?os=' + o.code + '" target="_blank" rel="noopener">Ver chegando no painel da oficina ↗</a></div>' +
      '<p class="done__tip">Dica da demonstração: abra o painel em outra aba, envie um orçamento por lá e aprove item por item no acompanhamento.</p>' +
      '<div class="pitch"><p class="mono">Gostou deste orçamento?</p><p>Este site é uma demonstração. A ANDRADE cria sites assim, com orçamento, acompanhamento e painel de verdade, para oficinas e serviços locais.</p><a href="/" target="_blank" rel="noopener">Conhecer a ANDRADE ↗</a></div></div>';
  }
  var VIEWS = [null, vCar, vProblem, vPhoto, vSlot, vDone];
  function footHtml() {
    if (st.step === 5) return '<button type="button" class="btn btn--line btn--block" data-q-close>Fechar</button>';
    var label = ['', 'Continuar', 'Continuar', st.photo || st.note ? 'Continuar' : 'Pular e ver estimativa', 'Agendar'][st.step];
    var extra = st.step === 2 ? '<span class="foot-count mono">' + st.symptoms.length + ' marcado' + (st.symptoms.length === 1 ? '' : 's') + '</span>' : st.step === 4 && st.time ? '<span class="foot-count mono">' + B.dayLabel(st.date).toLowerCase() + ' ' + st.time + '</span>' : '';
    return extra + '<button type="button" class="btn btn--signal" data-q-next>' + label + ' <span class="arrow" aria-hidden="true">→</span></button>';
  }
  function render(focus) {
    body.innerHTML = '<div class="pane ' + (reduce ? '' : st.dir > 0 ? 'step-fwd' : 'step-back') + '">' + VIEWS[st.step]() + '</div>';
    foot.innerHTML = footHtml();
    countEl.textContent = B.pad(Math.min(st.step, 4));
    barEl.style.transform = 'scaleX(' + Math.min(st.step, 4) / 4 + ')';
    backBtn.style.visibility = st.step > 1 && st.step < 5 ? 'visible' : 'hidden';
    if (st.step === 4) { countUp(); var sel = body.querySelector('.day[aria-pressed="true"]'); if (sel) { var dd = sel.parentElement; dd.scrollLeft = sel.offsetLeft - dd.offsetLeft - (dd.clientWidth - sel.offsetWidth) / 2; } }
    if (focus !== false) { var t = body.querySelector('#q-title'); if (t) t.focus({ preventScroll: true }); }
    body.scrollTop = 0;
  }
  function soft() { var p = body.querySelector('.pane'); if (p) p.classList.remove('step-fwd', 'step-back'); }
  function rerender() { var y = body.scrollTop; render(false); soft(); body.scrollTop = y; }
  function go(step, dir) { st.step = step; st.dir = dir || 1; st.error = ''; render(); }
  function countUp() {
    if (reduce) return;
    body.querySelectorAll('[data-count-to]').forEach(function (b) {
      var to = +b.getAttribute('data-count-to'), t0 = performance.now();
      (function tick(t) { var p = Math.min(1, (t - t0) / 900), e = 1 - Math.pow(1 - p, 3); b.textContent = B.money(to * e); if (p < 1) requestAnimationFrame(tick); })(t0);
    });
  }

  function open(zone, sym) {
    st = fresh(zone, sym);
    if (st.car.type && st.car.model && st.car.year && (zone || sym)) st.step = 2;
    render(false);
    dlg.classList.remove('is-closing');
    if (!dlg.open) dlg.showModal();
    var t = body.querySelector('#q-title'); if (t) t.focus({ preventScroll: true });
  }
  window.BielaQuote = open;
  function close() {
    if (!dlg.open || dlg.classList.contains('is-closing')) return;
    if (reduce) { dlg.close(); return; }
    dlg.classList.add('is-closing');
    setTimeout(function () { dlg.classList.remove('is-closing'); dlg.close(); }, 420);
  }

  /* ---------- validação ---------- */
  function setErr(name, msg) {
    var e = body.querySelector('[data-err="' + name + '"]'); if (!e) return;
    e.textContent = msg;
    var f = e.closest('.field'); if (f) { if (msg) f.setAttribute('data-invalid', ''); else f.removeAttribute('data-invalid'); }
  }
  function readCar() {
    var f = body.querySelector('[data-car]'); if (!f) return;
    st.car.make = f.elements.make.value; st.car.model = f.elements.model.value.trim(); st.car.year = f.elements.year.value; st.car.km = B.digits(f.elements.km.value);
  }
  function validateCar() {
    readCar(); var f = body.querySelector('[data-car]'), bad = null;
    ['type', 'make', 'model', 'year'].forEach(function (k) { setErr(k, ''); });
    if (!st.car.type) { setErr('type', 'Escolha o tipo.'); bad = bad || body.querySelector('[data-type]'); }
    if (!st.car.make) { setErr('make', 'Escolha a marca.'); bad = bad || f.elements.make; }
    if (st.car.model.length < 2) { setErr('model', 'Digite o modelo.'); bad = bad || f.elements.model; }
    if (!st.car.year) { setErr('year', 'Escolha o ano.'); bad = bad || f.elements.year; }
    if (bad) { bad.focus(); return false; }
    return true;
  }
  function readYou() { var f = body.querySelector('[data-you]'); if (!f) return; st.name = f.elements.name.value.trim(); st.phone = B.digits(f.elements.phone.value); }
  function validateSlot() {
    readYou(); var f = body.querySelector('[data-you]'), bad = null;
    ['slot', 'name', 'phone'].forEach(function (k) { setErr(k, ''); });
    if (!st.time) { setErr('slot', 'Escolha um horário.'); bad = bad || body.querySelector('.slot:not([disabled])'); }
    if (st.name.split(/\s+/).filter(Boolean).length < 2) { setErr('name', 'Digite nome e sobrenome.'); bad = bad || f.elements.name; }
    if (st.phone.length < 10 || st.phone.length > 11) { setErr('phone', 'Digite o WhatsApp com DDD.'); bad = bad || f.elements.phone; }
    if (bad) { bad.focus(); return false; }
    return true;
  }
  function confirm() {
    if (!validateSlot()) return;
    try {
      st.order = B.createOrder({ name: st.name, phone: st.phone, car: { make: st.car.make, model: st.car.model, year: +st.car.year, km: st.car.km ? +st.car.km : null, type: st.car.type, plate: '' },
        symptoms: st.symptoms, zones: st.symptoms.map(function (s) { return B.symptom(s).zone; }), lights: st.lights, when: st.when, note: st.note.trim(), photo: st.photo, dropoff: { date: st.date, time: st.time } });
      try { localStorage.setItem(CLIENT_KEY, JSON.stringify({ name: st.name, phone: st.phone, car: st.car })); } catch (e) { /* */ }
      go(5, 1);
    } catch (err) {
      if (err.taken) { st.time = null; st.error = err.message; rerender(); st.error = ''; var s = body.querySelector('.slot:not([disabled])'); if (s) s.focus(); }
      else { st.error = err.message; rerender(); }
    }
  }
  /* foto: reduz para no máximo 900 px antes de guardar */
  function readPhoto(file) {
    var status = body.querySelector('[data-photo-status]');
    if (!file || !/^image\//.test(file.type)) { if (status) status.textContent = 'Esse arquivo não é uma imagem.'; return; }
    if (status) status.textContent = 'Preparando a foto…';
    var url = URL.createObjectURL(file), img = new Image();
    img.onload = function () {
      var max = 900, k = Math.min(1, max / Math.max(img.width, img.height));
      var c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      st.photo = c.toDataURL('image/jpeg', .72);
      URL.revokeObjectURL(url);
      readNote(); rerender();
      var s2 = body.querySelector('[data-photo-status]'); if (s2) s2.textContent = 'Foto pronta (' + Math.round(st.photo.length * .75 / 1024) + ' KB).';
    };
    img.onerror = function () { if (status) status.textContent = 'Não consegui abrir essa imagem. Tente outra.'; URL.revokeObjectURL(url); };
    img.src = url;
  }
  function readNote() { var n = body.querySelector('[name="note"]'); if (n) st.note = n.value; }

  /* ---------- eventos ---------- */
  function toggle(arr, v) { var i = arr.indexOf(v); if (i >= 0) arr.splice(i, 1); else arr.push(v); return i < 0; }
  dlg.addEventListener('click', function (e) {
    var b;
    if (e.target === dlg || e.target.closest('[data-q-close]')) { close(); return; }
    if (e.target.closest('[data-q-back]')) { if (st.step === 1) return; if (st.step === 3) readNote(); if (st.step === 4) readYou(); go(st.step - 1, -1); return; }
    if ((b = e.target.closest('[data-type]'))) { readCar(); st.car.type = b.getAttribute('data-type'); body.querySelectorAll('[data-type]').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); }); setErr('type', ''); return; }
    if ((b = e.target.closest('[data-zone-f]'))) { st.zone = b.getAttribute('data-zone-f') || null; rerender(); var z = body.querySelector('[data-zone-f="' + (st.zone || '') + '"]'); if (z) z.focus(); return; }
    if ((b = e.target.closest('[data-sym]'))) { b.setAttribute('aria-pressed', String(toggle(st.symptoms, b.getAttribute('data-sym')))); setErr('sym', ''); foot.innerHTML = footHtml(); return; }
    if ((b = e.target.closest('[data-when]'))) { b.setAttribute('aria-pressed', String(toggle(st.when, b.getAttribute('data-when')))); return; }
    if ((b = e.target.closest('[data-light]'))) { toggle(st.lights, b.getAttribute('data-light')); rerender(); var l = body.querySelector('[data-light="' + b.getAttribute('data-light') + '"]'); if (l) l.focus(); return; }
    if (e.target.closest('[data-photo-rm]')) { st.photo = null; readNote(); rerender(); return; }
    if ((b = e.target.closest('[data-day]'))) { readYou(); var sx = body.querySelector('[data-days]').scrollLeft; st.date = b.getAttribute('data-day'); st.time = null; rerender(); body.querySelector('[data-days]').scrollLeft = sx; body.querySelector('[data-day="' + st.date + '"]').focus(); return; }
    if ((b = e.target.closest('[data-time]'))) { st.time = b.getAttribute('data-time'); body.querySelectorAll('[data-time]').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); }); setErr('slot', ''); foot.innerHTML = footHtml(); return; }
    if (e.target.closest('[data-q-next]')) {
      if (st.step === 1) { if (validateCar()) go(2, 1); }
      else if (st.step === 2) { if (!st.symptoms.length) { setErr('sym', 'Marque pelo menos um sintoma. Se não souber, escolha "Revisão".'); var s = body.querySelector('[data-sym]'); if (s) s.focus(); } else go(3, 1); }
      else if (st.step === 3) { readNote(); go(4, 1); }
      else if (st.step === 4) confirm();
    }
  });
  dlg.addEventListener('change', function (e) { if (e.target.matches('[data-photo]')) readPhoto(e.target.files && e.target.files[0]); });
  dlg.addEventListener('input', function (e) {
    if (e.target.name === 'phone') e.target.value = maskPhone(e.target.value);
    if (e.target.name === 'km') { var d = B.digits(e.target.value).slice(0, 7); e.target.value = d ? Number(d).toLocaleString('pt-BR') : ''; }
    var f = e.target.closest('.field'); if (f && f.hasAttribute('data-invalid')) { f.removeAttribute('data-invalid'); var er = f.querySelector('.err'); if (er) er.textContent = ''; }
  });
  dlg.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.tagName === 'INPUT') { e.preventDefault(); var n = foot.querySelector('[data-q-next]'); if (n) n.click(); } });
  dlg.addEventListener('cancel', function (e) { e.preventDefault(); close(); });

  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-quote]');
    if (!b || b.closest('dialog')) return;
    open(b.getAttribute('data-quote-zone') || null, b.getAttribute('data-quote-sym') || null);
  });
})();
