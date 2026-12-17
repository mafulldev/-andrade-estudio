/* ALVA Odontologia — dados, regras e persistência (demonstração, marca fictícia) */
(function () {
  'use strict';
  var KEY = 'alva-odonto:v1';
  var LAST_KEY = 'alva-odonto:ultima';

  var TREATMENTS = [
    { id: 'avaliacao', name: 'Avaliação completa', short: 'Avaliação', dur: 60, price: 180, priceLabel: 'R$ 180', note: 'Conversa, exame, fotos e plano por escrito. O valor é abatido se você seguir com o tratamento.', img: 'conversa', who: ['livia', 'caio', 'bruno'] },
    { id: 'limpeza', name: 'Limpeza e prevenção', short: 'Limpeza', dur: 60, price: 260, priceLabel: 'R$ 260', note: 'Remoção de tártaro, polimento e orientação de escovação, sem pressa.', img: 'exame', who: ['livia', 'bruno'] },
    { id: 'clareamento', name: 'Clareamento', short: 'Clareamento', dur: 60, price: 890, priceLabel: 'a partir de R$ 890', note: 'Combinado: consultório e moldeira para casa. Tom escolhido com você, sem exagero.', img: 'labios', who: ['livia'] },
    { id: 'alinhadores', name: 'Alinhadores invisíveis', short: 'Alinhadores', dur: 60, price: 0, priceLabel: 'consulta sem custo', note: 'Escaneamento 3D e simulação do resultado antes de qualquer decisão.', img: 'espelho', who: ['bruno'] },
    { id: 'implantes', name: 'Implantes', short: 'Implantes', dur: 60, price: 220, priceLabel: 'planejamento R$ 220', note: 'Tomografia, planejamento digital e cirurgia guiada. Você sabe cada passo antes.', img: 'implante', who: ['caio'] },
    { id: 'urgencia', name: 'Urgência e dor', short: 'Urgência', dur: 30, price: 220, priceLabel: 'R$ 220', note: 'Dor, dente quebrado ou inchaço. Encaixe no mesmo dia, quando houver horário.', img: 'instrumentos', who: ['livia', 'caio'] }
  ];

  var DENTISTS = [
    { id: 'livia', name: 'Dra. Lívia Moretti', first: 'Lívia', role: 'Clínica geral e estética', cro: 'CRO-SP 00001 (fictício)', days: [1, 2, 3, 4, 5], img: 'livia', bio: 'Cuida do sorriso como um todo: prevenção, restaurações e clareamento.' },
    { id: 'caio', name: 'Dr. Caio Teixeira', first: 'Caio', role: 'Implantes e reabilitação', cro: 'CRO-SP 00002 (fictício)', days: [2, 4, 6], img: 'caio', bio: 'Planejamento digital e cirurgia guiada para devolver dentes com segurança.' },
    { id: 'bruno', name: 'Dr. Bruno Salles', first: 'Bruno', role: 'Ortodontia e alinhadores', cro: 'CRO-SP 00003 (fictício)', days: [1, 3, 5, 6], img: 'bruno', bio: 'Alinhadores e aparelhos com simulação 3D antes do primeiro passo.' }
  ];

  /* seg a sex 8h–19h, sáb 8h–12h, almoço 12h–13h30 (dias úteis) */
  var HOURS = { 0: null, 1: [480, 1140], 2: [480, 1140], 3: [480, 1140], 4: [480, 1140], 5: [480, 1140], 6: [480, 720] };
  var LUNCH = [720, 810];
  var STEP = 30;
  var LEAD = 60; /* antecedência mínima em minutos */
  var DAYS_AHEAD = 21;

  var STATUS = [
    { id: 'agendada', name: 'Agendada', tone: 'muted' },
    { id: 'confirmada', name: 'Confirmada', tone: 'ok' },
    { id: 'chegou', name: 'Na recepção', tone: 'warn' },
    { id: 'atendimento', name: 'Em atendimento', tone: 'live' },
    { id: 'concluida', name: 'Concluída', tone: 'done' },
    { id: 'faltou', name: 'Faltou', tone: 'bad' },
    { id: 'cancelada', name: 'Cancelada', tone: 'bad' }
  ];

  var CONDITIONS = [
    { id: 'diabetes', name: 'Diabetes' },
    { id: 'hipertensao', name: 'Pressão alta' },
    { id: 'cardio', name: 'Problema no coração' },
    { id: 'anticoag', name: 'Usa anticoagulante' },
    { id: 'gestante', name: 'Gestante' }
  ];
  var PREFS = [
    { id: 'musica', name: 'Gosto de música durante o atendimento' },
    { id: 'pausas', name: 'Prefiro pausas combinadas' },
    { id: 'explicar', name: 'Quero que expliquem cada passo' },
    { id: 'topica', name: 'Anestesia tópica antes da agulha' }
  ];
  var LAST_VISIT = ['Menos de 6 meses', '6 meses a 1 ano', '1 a 3 anos', 'Mais de 3 anos'];

  /* ---------- utilitários ---------- */
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function hm(min) { return pad(Math.floor(min / 60)) + ':' + pad(min % 60); }
  function iso(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function parse(s) { var p = s.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function addDays(d, n) { var x = new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); return x; }
  function today() { return iso(new Date()); }
  function nowMin() { var d = new Date(); return d.getHours() * 60 + d.getMinutes(); }
  function money(v) { return 'R$ ' + v.toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
  function digits(s) { return String(s || '').replace(/\D/g, ''); }
  var WD = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
  var WDS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
  var MON = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  function dayLabel(s, long) {
    var d = parse(s), t = today();
    var rel = s === t ? 'Hoje' : s === iso(addDays(new Date(), 1)) ? 'Amanhã' : null;
    var base = d.getDate() + ' ' + MON[d.getMonth()];
    if (long) return (rel ? rel + ', ' : WD[d.getDay()].replace(/^./, function (c) { return c.toUpperCase(); }) + ', ') + base;
    return rel ? rel + ' · ' + base : WDS[d.getDay()] + ' · ' + base;
  }
  function treatment(id) { return TREATMENTS.filter(function (t) { return t.id === id; })[0]; }
  function dentist(id) { return DENTISTS.filter(function (d) { return d.id === id; })[0]; }
  function status(id) { return STATUS.filter(function (s) { return s.id === id; })[0]; }
  function code() { var c = 'ACDEFHJKMNPRTVWXY3479', s = ''; for (var i = 0; i < 4; i++) s += c[Math.floor(Math.random() * c.length)]; return 'A-' + s; }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }

  /* ---------- persistência ---------- */
  var mem = null;
  function read() {
    try { var raw = localStorage.getItem(KEY); return raw ? JSON.parse(raw) : null; } catch (e) { return mem; }
  }
  function write(st) {
    mem = st;
    try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { }
    document.dispatchEvent(new CustomEvent('alva:data'));
  }

  /* gerador pseudoaleatório estável por dia */
  function rng(seed) { var s = 0; for (var i = 0; i < seed.length; i++) s = (s * 31 + seed.charCodeAt(i)) >>> 0; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

  var DEMO_NAMES = ['Mariana Costa', 'João Pereira', 'Beatriz Lima', 'Rodrigo Faria', 'Camila Souza', 'André Martins', 'Fernanda Rocha', 'Lucas Tavares', 'Patrícia Nunes', 'Gustavo Hidalgo', 'Juliana Alves', 'Thiago Barros', 'Renata Dias', 'Felipe Ramos', 'Aline Prado', 'Marcos Vieira'];
  var QUEIXAS = ['Sensibilidade ao tomar gelado', 'Quero clarear para o casamento', 'Dente da frente lascou', 'Gengiva sangra ao escovar', 'Faz tempo que não vou ao dentista', 'Quero corrigir dentes tortos sem aparelho fixo', 'Perdi um dente há dois anos', 'Dor ao mastigar do lado direito'];

  function seedDay(dateStr, appts) {
    var r = rng('alva' + dateStr);
    var d = parse(dateStr), wd = d.getDay();
    if (!HOURS[wd]) return;
    var isToday = dateStr === today();
    var now = nowMin();
    DENTISTS.forEach(function (den) {
      if (den.days.indexOf(wd) < 0) return;
      var t = HOURS[wd][0];
      while (t < HOURS[wd][1]) {
        if (t >= LUNCH[0] && t < LUNCH[1] && wd !== 6) { t = LUNCH[1]; continue; }
        var opts = TREATMENTS.filter(function (x) { return x.who.indexOf(den.id) >= 0; });
        var tr = opts[Math.floor(r() * opts.length)];
        var busy = r() < (isToday ? 0.62 : 0.45);
        if (busy && t + tr.dur <= HOURS[wd][1] && !(wd !== 6 && t < LUNCH[0] && t + tr.dur > LUNCH[0])) {
          var name = DEMO_NAMES[Math.floor(r() * DEMO_NAMES.length)];
          var st = 'agendada';
          if (isToday) {
            if (t + tr.dur <= now) st = r() < 0.12 ? 'faltou' : 'concluida';
            else if (t <= now) st = 'atendimento';
            else if (t - now <= 25) st = r() < 0.6 ? 'chegou' : 'confirmada';
            else st = r() < 0.7 ? 'confirmada' : 'agendada';
          } else st = r() < 0.4 ? 'confirmada' : 'agendada';
          var hasFicha = r() < 0.62;
          var ficha = null;
          if (hasFicha) {
            var conds = CONDITIONS.filter(function () { return r() < 0.12; }).map(function (c) { return c.id; });
            ficha = {
              queixa: QUEIXAS[Math.floor(r() * QUEIXAS.length)],
              ansiedade: 1 + Math.floor(r() * 5),
              alergia: r() < 0.18 ? (r() < 0.5 ? 'Dipirona' : 'Látex') : '',
              meds: r() < 0.25 ? 'Losartana 50 mg' : '',
              condicoes: conds,
              ultima: LAST_VISIT[Math.floor(r() * LAST_VISIT.length)],
              prefs: PREFS.filter(function () { return r() < 0.3; }).map(function (p) { return p.id; }),
              at: Date.now() - 86400000
            };
          }
          var created = Date.now() - Math.floor(r() * 9 + 1) * 86400000;
          var arrivedAt = st === 'chegou' ? Date.now() - Math.floor(r() * 12 + 2) * 60000 : null;
          appts.push({
            id: 'demo-' + dateStr + '-' + den.id + '-' + t, code: 'A-' + [0, 1, 2, 3].map(function () { return 'ACDEFHJKMNPRTVWXY3479'[Math.floor(r() * 21)]; }).join(''),
            treatment: tr.id, dentist: den.id, date: dateStr, start: t, dur: tr.dur,
            name: name, phone: '', email: '', first: r() < 0.35, payment: r() < 0.3 ? 'reembolso' : 'particular',
            status: st, arrivedAt: arrivedAt, source: 'demo', ficha: ficha, createdAt: created,
            history: [{ status: 'agendada', at: created }]
          });
          t += tr.dur;
          if (r() < 0.3) t += STEP;
        } else t += STEP;
      }
    });
  }

  function load() {
    var st = read();
    var t = today();
    if (!st || st.v !== 1 || st.seededFor !== t) {
      var keep = st && st.appts ? st.appts.filter(function (a) { return a.source === 'site' && a.date >= t; }) : [];
      var appts = [];
      for (var i = 0; i < 7; i++) seedDay(iso(addDays(new Date(), i)), appts);
      appts = appts.filter(function (a) { return !keep.some(function (k) { return k.dentist === a.dentist && k.date === a.date && k.start < a.start + a.dur && a.start < k.start + k.dur && k.status !== 'cancelada'; }); });
      st = { v: 1, seededFor: t, appts: appts.concat(keep) };
      write(st);
    }
    return st;
  }
  function reset() { try { localStorage.removeItem(KEY); localStorage.removeItem(LAST_KEY); } catch (e) { } mem = null; return load(); }

  /* ---------- agenda ---------- */
  function dayAppts(st, dateStr, dentistId) {
    return st.appts.filter(function (a) { return a.date === dateStr && (!dentistId || a.dentist === dentistId) && a.status !== 'cancelada'; })
      .sort(function (a, b) { return a.start - b.start; });
  }
  function freeFor(st, dateStr, dentistId, start, dur) {
    return !dayAppts(st, dateStr, dentistId).some(function (a) { return a.start < start + dur && start < a.start + a.dur; });
  }
  /* horários livres para um tratamento, de um profissional ou de qualquer um */
  function slots(dateStr, treatmentId, dentistId) {
    var st = load();
    var tr = treatment(treatmentId);
    var d = parse(dateStr), wd = d.getDay(), h = HOURS[wd];
    if (!h) return [];
    var list = dentistId && dentistId !== 'any' ? [dentist(dentistId)] : DENTISTS.filter(function (x) { return tr.who.indexOf(x.id) >= 0; });
    list = list.filter(function (x) { return x.days.indexOf(wd) >= 0 && tr.who.indexOf(x.id) >= 0; });
    var min = dateStr === today() ? nowMin() + LEAD : 0;
    if (dateStr < today()) return [];
    var out = [];
    for (var t = h[0]; t + tr.dur <= h[1]; t += STEP) {
      if (t < min) continue;
      if (wd !== 6 && t < LUNCH[1] && t + tr.dur > LUNCH[0]) continue;
      var free = list.filter(function (x) { return freeFor(st, dateStr, x.id, t, tr.dur); });
      if (free.length) {
        free.sort(function (a, b) { return dayAppts(st, dateStr, a.id).length - dayAppts(st, dateStr, b.id).length; });
        out.push({ start: t, label: hm(t), dentist: free[0].id, count: free.length });
      }
    }
    return out;
  }
  function days(treatmentId, dentistId) {
    var out = [];
    for (var i = 0; i < DAYS_AHEAD; i++) {
      var s = iso(addDays(new Date(), i));
      var n = slots(s, treatmentId, dentistId).length;
      out.push({ date: s, count: n });
    }
    return out;
  }
  function nextFree(treatmentId, dentistId) {
    for (var i = 0; i < DAYS_AHEAD; i++) {
      var s = iso(addDays(new Date(), i));
      var sl = slots(s, treatmentId || 'avaliacao', dentistId);
      if (sl.length) return { date: s, slot: sl[0] };
    }
    return null;
  }

  function book(data) {
    var st = load();
    var tr = treatment(data.treatment);
    var den = data.dentist;
    if (!den || den === 'any') {
      var sl = slots(data.date, data.treatment, 'any').filter(function (x) { return x.start === data.start; })[0];
      if (!sl) { var e = new Error('Esse horário acabou de ser ocupado. Escolha outro.'); e.taken = true; throw e; }
      den = sl.dentist;
    } else if (!freeFor(st, data.date, den, data.start, tr.dur)) {
      var e2 = new Error('Esse horário acabou de ser ocupado. Escolha outro.'); e2.taken = true; throw e2;
    }
    var a = {
      id: uid(), code: code(), treatment: tr.id, dentist: den, date: data.date, start: data.start, dur: tr.dur,
      name: data.name.trim(), phone: data.phone, email: (data.email || '').trim(), first: !!data.first, payment: data.payment || 'particular',
      status: 'agendada', arrivedAt: null, source: 'site', ficha: data.ficha || null, createdAt: Date.now(),
      history: [{ status: 'agendada', at: Date.now() }]
    };
    st.appts.push(a);
    write(st);
    try { localStorage.setItem(LAST_KEY, a.id); } catch (x) { }
    return a;
  }
  function find(id) { return load().appts.filter(function (a) { return a.id === id; })[0] || null; }
  function update(id, patch) {
    var st = load();
    var a = st.appts.filter(function (x) { return x.id === id; })[0];
    if (!a) return null;
    if (patch.status && patch.status !== a.status) {
      a.history.push({ status: patch.status, at: Date.now() });
      if (patch.status === 'chegou') a.arrivedAt = Date.now();
    }
    Object.keys(patch).forEach(function (k) { a[k] = patch[k]; });
    write(st);
    return a;
  }
  function lastId() { try { return localStorage.getItem(LAST_KEY); } catch (e) { return null; } }
  function last() { var id = lastId(); return id ? find(id) : null; }

  /* alertas clínicos que a recepção precisa ver */
  function flags(a) {
    var f = [];
    if (!a.ficha) return f;
    if (a.ficha.alergia) f.push({ id: 'alergia', label: 'Alergia: ' + a.ficha.alergia, tone: 'bad' });
    (a.ficha.condicoes || []).forEach(function (c) {
      var n = CONDITIONS.filter(function (x) { return x.id === c; })[0];
      if (n) f.push({ id: c, label: n.name, tone: c === 'gestante' || c === 'anticoag' || c === 'cardio' ? 'bad' : 'warn' });
    });
    if (a.ficha.ansiedade >= 4) f.push({ id: 'ansiedade', label: 'Ansiedade ' + a.ficha.ansiedade + '/5', tone: 'warn' });
    return f;
  }

  function icsText(a) {
    var tr = treatment(a.treatment), den = dentist(a.dentist);
    var d = parse(a.date);
    function stamp(min) { return d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + 'T' + pad(Math.floor(min / 60)) + pad(min % 60) + '00'; }
    return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//ALVA Odontologia demo//PT', 'BEGIN:VEVENT',
      'UID:' + a.id + '@alva-demo', 'DTSTART:' + stamp(a.start), 'DTEND:' + stamp(a.start + a.dur),
      'SUMMARY:' + tr.name + ' · ALVA Odontologia', 'DESCRIPTION:Com ' + den.name + '. Código ' + a.code + '. Demonstração: marca fictícia.',
      'LOCATION:Rua dos Ipês Brancos\\, 214 · Sumaré SP (endereço fictício)', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  }

  window.Alva = {
    KEY: KEY, LAST_KEY: LAST_KEY, TREATMENTS: TREATMENTS, DENTISTS: DENTISTS, HOURS: HOURS, STATUS: STATUS,
    CONDITIONS: CONDITIONS, PREFS: PREFS, LAST_VISIT: LAST_VISIT,
    pad: pad, hm: hm, iso: iso, parse: parse, addDays: addDays, today: today, nowMin: nowMin, money: money, digits: digits, dayLabel: dayLabel,
    WD: WD, WDS: WDS, MON: MON,
    treatment: treatment, dentist: dentist, status: status,
    load: load, reset: reset, dayAppts: dayAppts, slots: slots, days: days, nextFree: nextFree,
    book: book, find: find, update: update, last: last, lastId: lastId, flags: flags, icsText: icsText
  };
})();
