/* NÚCLEO Pilates — dados, regras e armazenamento (site e área do aluno) */
(function () {
  'use strict';
  var KEY = 'nucleo-pilates:v1';
  var TRIAL_KEY = 'nucleo-pilates:experimental';
  var memory = null;

  var MODS = [
    { id: 'reformer', name: 'Reformer', cap: 4, img: 'reformer', trial: true,
      short: 'A máquina que dá resistência e apoio ao mesmo tempo.',
      note: 'Molas que ajudam no começo e desafiam depois. Ideal para quem quer força sem impacto.' },
    { id: 'solo', name: 'Solo', cap: 8, img: 'solo', trial: true,
      short: 'No tapete, com bola, anel e faixa.',
      note: 'O método na forma original: o próprio corpo como carga. Turmas de até 8 pessoas.' },
    { id: 'aparelhos', name: 'Aparelhos', cap: 3, img: 'aparelhos', trial: true,
      short: 'Cadillac, chair e barrel numa mesma aula.',
      note: 'Para coluna, mobilidade e reabilitação. No máximo 3 alunos por instrutor.' },
    { id: 'particular', name: 'Particular', cap: 1, img: 'particular', trial: false,
      short: 'Uma hora só sua, com plano escrito.',
      note: 'Para gestantes, pós-cirurgia ou quem quer acelerar. Horário combinado com o instrutor.' }
  ];
  var TEACHERS = [
    { id: 'helena', name: 'Helena Duarte', first: 'Helena', img: 'helena', role: 'Fundadora · fisioterapeuta', reg: 'CREFITO-3 000001-F (fictício)',
      bio: 'Abriu o NÚCLEO em 2016 depois de dez anos em clínica de coluna. Cuida das avaliações e das turmas da manhã.' },
    { id: 'rafael', name: 'Rafael Lins', first: 'Rafael', img: 'rafael', role: 'Educador físico · solo e reformer', reg: 'CREF 000002-G/SP (fictício)',
      bio: 'Vem do treinamento esportivo. Turmas com ritmo, contagem e muita atenção ao encaixe.' },
    { id: 'marina', name: 'Marina Costa', first: 'Marina', img: 'marina', role: 'Fisioterapeuta · aparelhos e gestantes', reg: 'CREFITO-3 000003-F (fictício)',
      bio: 'Especialista em pilates para gestação e pós-parto. Fala pouco, corrige muito, ri bastante.' }
  ];

  /* grade semanal: [hora, modalidade, instrutor] */
  var A = [['07:00', 'reformer', 'helena'], ['08:00', 'solo', 'rafael'], ['12:10', 'reformer', 'rafael'], ['17:00', 'aparelhos', 'marina'], ['18:00', 'reformer', 'helena'], ['19:00', 'solo', 'rafael'], ['20:00', 'reformer', 'marina']];
  var B = [['07:00', 'aparelhos', 'helena'], ['08:00', 'reformer', 'marina'], ['12:10', 'solo', 'rafael'], ['17:00', 'reformer', 'rafael'], ['18:00', 'aparelhos', 'marina'], ['19:00', 'reformer', 'helena'], ['20:00', 'solo', 'rafael']];
  var S = [['08:00', 'reformer', 'helena'], ['09:00', 'solo', 'rafael'], ['10:00', 'reformer', 'marina']];
  var WEEK = { 0: [], 1: A, 2: B, 3: A, 4: B, 5: A, 6: S };
  var HOURS = { 0: null, 1: [390, 1260], 2: [390, 1260], 3: [390, 1260], 4: [390, 1260], 5: [390, 1260], 6: [450, 660] };
  var DUR = 55;
  var CANCEL_H = 3;
  var CHECKIN_BEFORE = 30, CHECKIN_AFTER = 10;
  var DAYS_AHEAD = 13;

  /* planos: preço mensal por frequência (1x, 2x, 3x por semana) */
  var PLANS = {
    solo: { name: 'Turmas de solo', price: [190, 290, 370], incl: 'Só turmas de solo' },
    studio: { name: 'Studio completo', price: [280, 450, 590], incl: 'Reformer, aparelhos e solo' },
    particular: { name: 'Particular', price: [640, 1200, 1680], incl: 'Aulas individuais, horário combinado' }
  };
  var TERMS = { mensal: { name: 'Mensal', months: 1, off: 0 }, trimestral: { name: 'Trimestral', months: 3, off: .1 }, semestral: { name: 'Semestral', months: 6, off: .18 } };

  var GOALS = ['Postura', 'Dor nas costas', 'Força', 'Flexibilidade', 'Gestação', 'Condicionamento'];
  var LIMITS = ['Lombar', 'Cervical', 'Joelho', 'Ombro', 'Gestante', 'Pós-cirurgia'];

  var ME = { name: 'Camila Rocha', first: 'Camila', plan: 'studio', freq: 3, term: 'trimestral', since: '2025-03-10', renew: 28, pattern: { 2: '19:00', 4: '18:00' } };

  var WD = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
  var WDS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
  var MON = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  var MONL = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function hm(m) { return pad(Math.floor(m / 60)) + ':' + pad(m % 60); }
  function toMin(s) { var p = s.split(':'); return +p[0] * 60 + +p[1]; }
  function iso(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function parse(s) { var p = s.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function addDays(d, n) { var x = new Date(d); x.setDate(x.getDate() + n); return x; }
  function today() { return iso(new Date()); }
  function nowMin() { var d = new Date(); return d.getHours() * 60 + d.getMinutes(); }
  function money(v) { return 'R$ ' + Math.round(v).toLocaleString('pt-BR'); }
  function money2(v) { return 'R$ ' + v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function digits(s) { return String(s || '').replace(/\D/g, ''); }
  function dayLabel(s, long) {
    var d = parse(s), t = today();
    if (s === t) return 'Hoje';
    if (s === iso(addDays(parse(t), 1))) return 'Amanhã';
    return long ? cap(WD[d.getDay()]) + ', ' + d.getDate() + ' de ' + MONL[d.getMonth()] : cap(WDS[d.getDay()]) + ', ' + d.getDate() + ' ' + MON[d.getMonth()];
  }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  function hash(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rng(seed) { var s = hash(seed) || 1; return function () { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
  function code() { var c = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', r = 'N-'; for (var i = 0; i < 4; i++) r += c[Math.floor(Math.random() * c.length)]; return r; }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function mod(id) { return MODS.filter(function (m) { return m.id === id; })[0]; }
  function teacher(id) { return TEACHERS.filter(function (t) { return t.id === id; })[0]; }

  /* ---------- armazenamento ---------- */
  function read() {
    try { var raw = localStorage.getItem(KEY); return raw ? JSON.parse(raw) : null; } catch (e) { return memory; }
  }
  function write(st) {
    memory = st;
    try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* modo privado */ }
    try { window.dispatchEvent(new CustomEvent('nucleo:change')); } catch (e) { /* */ }
  }
  function fresh() {
    var st = { v: 1, bookings: [], waits: [], notices: [], releases: {} };
    var t = parse(today());
    for (var i = 0; i <= DAYS_AHEAD; i++) {
      var d = addDays(t, i), wd = d.getDay(), h = ME.pattern[wd];
      if (!h) continue;
      var k = iso(d) + 'T' + h;
      if (iso(d) === today() && toMin(h) <= nowMin()) continue;
      st.bookings.push({ id: uid(), key: k, who: 'me', status: 'ok', createdAt: Date.now() - 86400000 * 3 });
    }
    return st;
  }
  function load() {
    var st = read();
    if (!st || st.v !== 1) { st = fresh(); write(st); }
    return st;
  }
  function reset() { var st = fresh(); write(st); try { localStorage.removeItem(TRIAL_KEY); } catch (e) { /* */ } return st; }

  /* ---------- turmas ---------- */
  function seedTaken(k, cap, hour) {
    var r = rng('occ:' + k);
    var peak = hour === '07:00' || hour === '18:00' || hour === '19:00';
    var f = peak ? .6 + r() * .55 : .25 + r() * .6;
    return Math.min(cap, Math.round(cap * f));
  }
  function classesOn(date, st) {
    st = st || load();
    var d = parse(date), list = WEEK[d.getDay()] || [];
    return list.map(function (row) {
      var k = date + 'T' + row[0], m = mod(row[1]);
      var books = st.bookings.filter(function (b) { return b.key === k && (b.status === 'ok' || b.status === 'presente' || b.status === 'perdida'); });
      var seed = Math.min(seedTaken(k, m.cap, row[0]) - ((st.releases && st.releases[k]) || 0), m.cap - books.length);
      var taken = Math.max(0, seed) + books.length;
      var start = toMin(row[0]);
      var mine = books.filter(function (b) { return b.who === 'me'; })[0] || null;
      var trials = books.filter(function (b) { return b.who === 'trial'; });
      var past = date < today() || (date === today() && start <= nowMin());
      return { key: k, date: date, start: start, label: row[0], mod: m.id, teacher: row[2], cap: m.cap, taken: taken, free: m.cap - taken, mine: mine, trials: trials, past: past,
        waiting: st.waits.some(function (w) { return w.key === k; }) };
    });
  }
  function classByKey(k, st) {
    var date = k.split('T')[0];
    return classesOn(date, st).filter(function (c) { return c.key === k; })[0] || null;
  }
  function days(n) { var t = parse(today()), out = []; for (var i = 0; i < (n || DAYS_AHEAD + 1); i++) out.push(iso(addDays(t, i))); return out; }
  function nextFree(modId) {
    var st = load(), ds = days();
    for (var i = 0; i < ds.length; i++) {
      var c = classesOn(ds[i], st).filter(function (x) { return !x.past && x.free > 0 && (!modId ? mod(x.mod).trial : x.mod === modId) && x.start - (ds[i] === today() ? nowMin() : -9999) >= 60; })[0];
      if (c) return c;
    }
    return null;
  }

  /* ---------- aula experimental ---------- */
  function bookTrial(data) {
    var st = load();
    var c = classByKey(data.key, st);
    if (!c || c.past || c.free <= 0) { var e = new Error('Essa turma acabou de lotar. Escolha outro horário.'); e.full = true; throw e; }
    var b = { id: uid(), key: data.key, who: 'trial', status: 'ok', code: code(), name: data.name, phone: digits(data.phone), exp: data.exp, goals: data.goals || [], limits: data.limits || [], note: data.note || '', createdAt: Date.now() };
    st.bookings.push(b);
    write(st);
    try { localStorage.setItem(TRIAL_KEY, b.id); } catch (e2) { /* */ }
    return b;
  }
  function trial() {
    var id; try { id = localStorage.getItem(TRIAL_KEY); } catch (e) { id = null; }
    if (!id) return null;
    return load().bookings.filter(function (b) { return b.id === id; })[0] || null;
  }
  function cancelTrial() {
    var st = load(), t = trial(); if (!t) return;
    st.bookings.forEach(function (b) { if (b.id === t.id) b.status = 'cancelada'; });
    write(st); promote();
  }

  /* ---------- aluna ---------- */
  function history() {
    /* presenças passadas (determinísticas): o padrão da aluna nas últimas 12 semanas, com algumas faltas e sábados */
    var out = [], t = parse(today());
    for (var i = 84; i >= 1; i--) {
      var d = addDays(t, -i), wd = d.getDay(), ds = iso(d), r = rng('hist:' + ds)();
      if (ME.pattern[wd] && r > .14) out.push({ date: ds, key: ds + 'T' + ME.pattern[wd] });
      else if (wd === 6 && r > .8) out.push({ date: ds, key: ds + 'T09:00' });
    }
    return out;
  }
  function monthCredits(st) {
    st = st || load();
    var total = ME.freq * 4, ym = today().slice(0, 7);
    var past = history().filter(function (h) { return h.date.slice(0, 7) === ym; }).length;
    var booked = st.bookings.filter(function (b) { return b.who === 'me' && b.key.slice(0, 7) === ym && (b.status === 'ok' || b.status === 'presente' || b.status === 'perdida'); }).length;
    return { total: total, used: past, booked: booked, left: Math.max(0, total - past - booked) };
  }
  function myBookings(st) {
    st = st || load();
    return st.bookings.filter(function (b) { return b.who === 'me' && (b.status === 'ok' || b.status === 'presente'); })
      .map(function (b) { var c = classByKey(b.key, st); return c ? Object.assign({ booking: b }, c) : null; })
      .filter(Boolean).sort(function (a, b) { return a.key < b.key ? -1 : 1; });
  }
  function err(msg, extra) { var e = new Error(msg); if (extra) Object.assign(e, extra); throw e; }
  function reserve(k) {
    var st = load(), c = classByKey(k, st);
    if (!c || c.past) err('Essa turma já começou.');
    if (c.mine) err('Você já está nessa turma.');
    if (c.free <= 0) err('Turma lotada. Entre na fila de espera.', { full: true });
    if (k.slice(0, 7) === today().slice(0, 7) && monthCredits(st).left <= 0) err('Seus créditos de ' + MONL[parse(today()).getMonth()] + ' acabaram. Aula avulsa: R$ 75 na recepção.', { credits: true });
    st.waits = st.waits.filter(function (w) { return w.key !== k; });
    st.bookings.push({ id: uid(), key: k, who: 'me', status: 'ok', createdAt: Date.now() });
    write(st); return classByKey(k);
  }
  function minutesUntil(c) { var d = parse(c.date), n = new Date(); d.setHours(0, c.start, 0, 0); return Math.round((d - n) / 60000); }
  function cancelMine(k) {
    var st = load(), c = classByKey(k, st);
    if (!c || !c.mine) return null;
    var late = minutesUntil(c) < CANCEL_H * 60;
    st.bookings.forEach(function (b) { if (b.id === c.mine.id) b.status = late ? 'perdida' : 'cancelada'; });
    write(st); promote();
    return { late: late };
  }
  function toggleWait(k) {
    var st = load(), on = st.waits.some(function (w) { return w.key === k; });
    if (on) st.waits = st.waits.filter(function (w) { return w.key !== k; });
    else st.waits.push({ key: k, at: Date.now() });
    write(st); return !on;
  }
  function waitPos(k) {
    /* posição simulada: há sempre 1 pessoa da casa antes na fila de turmas de pico */
    var c = classByKey(k); if (!c) return 1;
    return (c.label === '18:00' || c.label === '19:00' || c.label === '07:00') ? 2 : 1;
  }
  function promote() {
    var st = load(), changed = false;
    st.waits.slice().forEach(function (w) {
      var c = classByKey(w.key, st);
      if (!c || c.past) { st.waits = st.waits.filter(function (x) { return x.key !== w.key; }); changed = true; return; }
      if (c.free > 0 && !c.mine && (w.key.slice(0, 7) !== today().slice(0, 7) || monthCredits(st).left > 0)) {
        st.waits = st.waits.filter(function (x) { return x.key !== w.key; });
        st.bookings.push({ id: uid(), key: w.key, who: 'me', status: 'ok', createdAt: Date.now(), fromWait: true });
        st.notices.push({ id: uid(), key: w.key, at: Date.now(), text: 'Abriu vaga e você entrou na turma.' });
        changed = true;
      }
    });
    if (changed) write(st);
    return changed;
  }
  function dropout(k) {
    /* demonstração: outra aluna desiste e libera uma vaga */
    var st = load(); st.releases = st.releases || {};
    st.releases[k] = (st.releases[k] || 0) + 1;
    write(st); return promote();
  }
  function checkinState(c) {
    var m = minutesUntil(c);
    if (c.date !== today()) return { can: false, opens: null };
    if (m > CHECKIN_BEFORE) return { can: false, opens: hm(c.start - CHECKIN_BEFORE) };
    if (m < -CHECKIN_AFTER) return { can: false, closed: true };
    return { can: true };
  }
  function checkin(k) {
    var st = load(), c = classByKey(k, st);
    if (!c || !c.mine) return false;
    st.bookings.forEach(function (b) { if (b.id === c.mine.id) { b.status = 'presente'; b.checkinAt = Date.now(); } });
    write(st); return true;
  }

  function planPrice(type, freq, term) {
    var p = PLANS[type], t = TERMS[term];
    var month = p.price[freq - 1] * (1 - t.off);
    var full = p.price[freq - 1];
    return { month: month, perClass: month / (freq * 4), total: month * t.months, save: (full - month) * t.months, full: full };
  }

  function icsText(c, title) {
    var d = parse(c.date);
    function stamp(min) { var x = new Date(d); x.setHours(0, min, 0, 0); return x.getFullYear() + pad(x.getMonth() + 1) + pad(x.getDate()) + 'T' + pad(x.getHours()) + pad(x.getMinutes()) + '00'; }
    return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//NUCLEO Pilates demo//PT-BR', 'BEGIN:VEVENT', 'UID:' + c.key + '@nucleo-demo', 'DTSTAMP:' + stamp(c.start), 'DTSTART:' + stamp(c.start), 'DTEND:' + stamp(c.start + DUR),
      'SUMMARY:' + title, 'LOCATION:Rua das Paineiras\\, 77 - Sumaré SP (endereço fictício)', 'DESCRIPTION:Chegue 10 minutos antes. Use meia antiderrapante e roupa confortável.', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  }

  window.Nucleo = {
    KEY: KEY, MODS: MODS, TEACHERS: TEACHERS, WEEK: WEEK, HOURS: HOURS, DUR: DUR, CANCEL_H: CANCEL_H, DAYS_AHEAD: DAYS_AHEAD,
    PLANS: PLANS, TERMS: TERMS, GOALS: GOALS, LIMITS: LIMITS, ME: ME, WD: WD, WDS: WDS, MON: MON, MONL: MONL,
    pad: pad, hm: hm, toMin: toMin, iso: iso, parse: parse, addDays: addDays, today: today, nowMin: nowMin, money: money, money2: money2, digits: digits, dayLabel: dayLabel, cap: cap, rng: rng,
    mod: mod, teacher: teacher, load: load, reset: reset, classesOn: classesOn, classByKey: classByKey, days: days, nextFree: nextFree,
    bookTrial: bookTrial, trial: trial, cancelTrial: cancelTrial,
    history: history, monthCredits: monthCredits, myBookings: myBookings, reserve: reserve, cancelMine: cancelMine, toggleWait: toggleWait, waitPos: waitPos, promote: promote, dropout: dropout,
    minutesUntil: minutesUntil, checkinState: checkinState, checkin: checkin, planPrice: planPrice, icsText: icsText,
    write: write
  };
})();
