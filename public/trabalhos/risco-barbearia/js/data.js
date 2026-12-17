/*
  RISCO Barbearia — dados e regras de agenda.
  Demonstração: tudo fica salvo no navegador (localStorage). Nada é enviado a servidores.
  Usado pelo site (index.html) e pelo painel do barbeiro (painel.html).
*/
(function (global) {
  'use strict';

  var STORAGE_KEY = 'risco-barbearia:v1';

  var SERVICES = [
    { id: 'corte', name: 'Corte', desc: 'Máquina e tesoura, acabamento na navalha e finalização.', price: 55, dur: 40 },
    { id: 'barba', name: 'Barba', desc: 'Toalha quente, navalha e balm. Contorno no lugar.', price: 40, dur: 30 },
    { id: 'combo', name: 'Corte + Barba', desc: 'O ritual completo, sem pressa.', price: 85, dur: 70 },
    { id: 'pigmentacao', name: 'Pigmentação', desc: 'Disfarça falhas na barba ou no desenho do corte.', price: 35, dur: 20 },
    { id: 'sobrancelha', name: 'Sobrancelha', desc: 'Alinhamento discreto na navalha.', price: 20, dur: 10 }
  ];

  // days: 0 = domingo … 6 = sábado
  var BARBERS = [
    { id: 'davi', name: 'Davi Rocha', short: 'Davi', initials: 'DR', role: 'Degradê e fade', days: [1, 2, 3, 4, 5, 6] },
    { id: 'rafa', name: 'Rafael Lima', short: 'Rafa', initials: 'RL', role: 'Barba e navalha', days: [2, 3, 4, 5, 6] },
    { id: 'leo', name: 'Léo Martins', short: 'Léo', initials: 'LM', role: 'Tesoura e cortes clássicos', days: [1, 2, 3, 4, 5] }
  ];

  var HOURS = { open: 9 * 60, step: 30, closedDays: [0] };
  var WEEKDAYS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
  var WEEKDAYS_LONG = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
  var MONTHS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

  /* ---------- utilitários de data ---------- */
  function pad(n) { return String(n).padStart(2, '0'); }
  function toKey(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function fromKey(k) { var p = k.split('-').map(Number); return new Date(p[0], p[1] - 1, p[2]); }
  function addDays(d, n) { var x = new Date(d); x.setDate(x.getDate() + n); return x; }
  function todayKey() { return toKey(new Date()); }
  function minToTime(m) { return pad(Math.floor(m / 60)) + ':' + pad(m % 60); }
  function nowMinutes() { var n = new Date(); return n.getHours() * 60 + n.getMinutes(); }
  function closeFor(day) { return day === 6 ? 17 * 60 : 19 * 60; }
  function isOpenDay(day) { return HOURS.closedDays.indexOf(day) === -1; }
  function money(v) { return 'R$ ' + v.toFixed(0); }
  function digits(s) { return String(s || '').replace(/\D/g, ''); }

  function dateLabel(key) {
    var d = fromKey(key);
    var t = todayKey();
    if (key === t) return 'hoje, ' + d.getDate() + ' ' + MONTHS[d.getMonth()];
    if (key === toKey(addDays(fromKey(t), 1))) return 'amanhã, ' + d.getDate() + ' ' + MONTHS[d.getMonth()];
    return WEEKDAYS_LONG[d.getDay()] + ', ' + d.getDate() + ' ' + MONTHS[d.getMonth()];
  }

  function service(id) { return SERVICES.filter(function (s) { return s.id === id; })[0]; }
  function barber(id) { return BARBERS.filter(function (b) { return b.id === id; })[0]; }

  /* ---------- persistência ---------- */
  var memoryState = null; // usado se o navegador bloquear o localStorage

  function load() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) { if (memoryState) return memoryState; }
    var s = seed();
    save(s);
    return s;
  }

  function save(state) {
    memoryState = state;
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) { /* modo memória */ }
  }

  function reset() { var s = seed(); save(s); return s; }

  /* ---------- dados de demonstração ---------- */
  function rng(seedNum) { // gerador simples e determinístico
    var a = seedNum >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  var DEMO_NAMES = ['Carlos M.', 'Bruno S.', 'Thiago R.', 'Gabriel A.', 'Lucas P.', 'Mateus F.', 'André L.', 'Felipe C.',
    'Rodrigo N.', 'Vinícius T.', 'Caio B.', 'Gustavo O.', 'Henrique D.', 'Pedro V.', 'Igor K.', 'Diego M.'];

  function seed() {
    var state = { version: 1, bookings: [], blocks: [], seededAt: new Date().toISOString() };
    var base = new Date(); base.setHours(0, 0, 0, 0);
    var rand = rng(base.getDate() * 97 + base.getMonth() * 13 + 7);
    var nowM = nowMinutes();

    for (var i = 0; i < 7; i++) {
      var d = addDays(base, i);
      var day = d.getDay();
      if (!isOpenDay(day)) continue;
      var key = toKey(d);
      BARBERS.forEach(function (b) {
        if (b.days.indexOf(day) === -1) return;
        var m = HOURS.open;
        var close = closeFor(day);
        while (m < close) {
          var occupy = rand() < (i === 0 ? 0.42 : 0.34);
          var s = SERVICES[Math.floor(rand() * SERVICES.length)];
          if (occupy && m + s.dur <= close) {
            var isPast = i === 0 && m + s.dur <= nowM;
            state.bookings.push({
              id: uid(), code: code(), date: key, start: m, dur: s.dur,
              serviceId: s.id, barberId: b.id,
              name: DEMO_NAMES[Math.floor(rand() * DEMO_NAMES.length)], phone: '', note: '',
              status: isPast ? (rand() < 0.88 ? 'concluido' : 'faltou') : 'confirmado',
              createdAt: new Date().toISOString(), seed: true
            });
            m += Math.ceil(s.dur / HOURS.step) * HOURS.step;
          } else {
            m += HOURS.step;
          }
        }
      });
      // um intervalo de almoço por barbeiro, para o painel mostrar bloqueios
      BARBERS.forEach(function (b) {
        if (b.days.indexOf(day) === -1) return;
        var lunch = 12 * 60 + (b.id === 'rafa' ? 60 : b.id === 'leo' ? 30 : 0);
        var clash = state.bookings.some(function (x) {
          return x.date === key && x.barberId === b.id && x.status !== 'cancelado' && x.start < lunch + 60 && x.start + x.dur > lunch;
        });
        if (!clash) state.blocks.push({ id: uid(), date: key, barberId: b.id, start: lunch, dur: 60, reason: 'Almoço' });
      });
    }
    return state;
  }

  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
  function code() {
    var chars = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', out = 'R-';
    for (var i = 0; i < 4; i++) out += chars[Math.floor(Math.random() * chars.length)];
    return out;
  }

  /* ---------- regras de disponibilidade ---------- */
  function busyRanges(state, date, barberId, ignoreId) {
    var r = [];
    state.bookings.forEach(function (b) {
      if (b.date === date && b.barberId === barberId && b.status !== 'cancelado' && b.id !== ignoreId) r.push([b.start, b.start + b.dur]);
    });
    state.blocks.forEach(function (x) {
      if (x.date === date && x.barberId === barberId) r.push([x.start, x.start + x.dur]);
    });
    return r;
  }

  function isFree(state, date, barberId, start, dur) {
    var b = barber(barberId);
    var day = fromKey(date).getDay();
    if (!b || !isOpenDay(day) || b.days.indexOf(day) === -1) return false;
    if (start < HOURS.open || start + dur > closeFor(day)) return false;
    if (date < todayKey()) return false;
    if (date === todayKey() && start < nowMinutes() + 15) return false;
    return busyRanges(state, date, barberId).every(function (r) { return start + dur <= r[0] || start >= r[1]; });
  }

  function slots(state, date, dur, barberId) {
    var day = fromKey(date).getDay();
    if (!isOpenDay(day)) return [];
    var ids = barberId === 'any' ? BARBERS.map(function (b) { return b.id; }) : [barberId];
    var out = [];
    for (var m = HOURS.open; m + dur <= closeFor(day); m += HOURS.step) {
      var free = ids.filter(function (id) { return isFree(state, date, id, m, dur); });
      if (free.length) out.push({ start: m, barbers: free });
    }
    return out;
  }

  function nextFree(state, dur) {
    var base = new Date();
    for (var i = 0; i < 14; i++) {
      var key = toKey(addDays(base, i));
      var s = slots(state, key, dur, 'any');
      if (s.length) return { date: key, start: s[0].start, barberId: s[0].barbers[0] };
    }
    return null;
  }

  function dayCount(state, date, barberId) {
    return state.bookings.filter(function (b) { return b.date === date && b.barberId === barberId && b.status !== 'cancelado'; }).length;
  }

  /* ---------- operações ---------- */
  function createBooking(data) {
    var state = load();
    var barberId = data.barberId;
    if (barberId === 'any') {
      var options = BARBERS.filter(function (b) { return isFree(state, data.date, b.id, data.start, data.dur); });
      if (!options.length) throw new Error('Esse horário acabou de ser ocupado. Escolha outro.');
      options.sort(function (a, b) { return dayCount(state, data.date, a.id) - dayCount(state, data.date, b.id); });
      barberId = options[0].id;
    } else if (!isFree(state, data.date, barberId, data.start, data.dur)) {
      throw new Error('Esse horário acabou de ser ocupado. Escolha outro.');
    }
    var booking = {
      id: uid(), code: code(), date: data.date, start: data.start, dur: data.dur,
      serviceId: data.serviceId, barberId: barberId,
      name: data.name.trim(), phone: digits(data.phone), note: (data.note || '').trim(),
      status: 'confirmado', createdAt: new Date().toISOString(), seed: false
    };
    state.bookings.push(booking);
    save(state);
    return booking;
  }

  function update(id, patch) {
    var state = load();
    state.bookings.forEach(function (b) { if (b.id === id) Object.assign(b, patch); });
    save(state);
  }

  function addBlock(date, barberId, start, dur, reason) {
    var state = load();
    var conflict = state.bookings.some(function (b) {
      return b.date === date && b.barberId === barberId && b.status !== 'cancelado' && start < b.start + b.dur && start + dur > b.start;
    });
    if (conflict) throw new Error('Já existe um agendamento nesse intervalo. Remarque ou cancele antes de bloquear.');
    state.blocks.push({ id: uid(), date: date, barberId: barberId, start: start, dur: dur, reason: reason || 'Bloqueado' });
    save(state);
  }

  function removeBlock(id) {
    var state = load();
    state.blocks = state.blocks.filter(function (x) { return x.id !== id; });
    save(state);
  }

  function findByPhone(phone) {
    var p = digits(phone);
    var t = todayKey();
    return load().bookings.filter(function (b) {
      return !b.seed && b.phone === p && b.status === 'confirmado' && b.date >= t;
    }).sort(function (a, b) { return (a.date + a.start).localeCompare(b.date + b.start); });
  }

  global.Risco = {
    STORAGE_KEY: STORAGE_KEY, SERVICES: SERVICES, BARBERS: BARBERS, HOURS: HOURS,
    WEEKDAYS: WEEKDAYS, MONTHS: MONTHS,
    pad: pad, toKey: toKey, fromKey: fromKey, addDays: addDays, todayKey: todayKey,
    minToTime: minToTime, closeFor: closeFor, isOpenDay: isOpenDay, money: money, digits: digits,
    dateLabel: dateLabel, service: service, barber: barber,
    load: load, save: save, reset: reset,
    isFree: isFree, slots: slots, nextFree: nextFree,
    createBooking: createBooking, update: update, addBlock: addBlock, removeBlock: removeBlock,
    findByPhone: findByPhone
  };
})(window);
