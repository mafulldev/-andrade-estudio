/* BIELA Oficina Mecânica — dados, regras e armazenamento (site, acompanhamento e painel) */
(function () {
  'use strict';
  var KEY = 'biela-oficina:v1';
  var MINE_KEY = 'biela-oficina:minhas';
  var memory = null;

  var DIAG = 120; /* diagnóstico, abatido se aprovar o serviço */
  var STAGES = [
    { id: 'agendado', name: 'Agendado', client: 'Esperando seu carro', short: 'Agendado' },
    { id: 'recebido', name: 'Recebido', client: 'Carro recebido na oficina', short: 'No pátio' },
    { id: 'diagnostico', name: 'Em diagnóstico', client: 'Mecânico avaliando', short: 'Diagnóstico' },
    { id: 'aprovacao', name: 'Aguardando aprovação', client: 'Orçamento pronto: aprove item por item', short: 'Aprovação' },
    { id: 'servico', name: 'Em serviço', client: 'Mãos na massa', short: 'Serviço' },
    { id: 'teste', name: 'Teste de rodagem', client: 'Testando na rua', short: 'Teste' },
    { id: 'pronto', name: 'Pronto para retirar', client: 'Pode buscar', short: 'Pronto' },
    { id: 'entregue', name: 'Entregue', client: 'Entregue', short: 'Entregue' }
  ];
  var TYPES = [
    { id: 'hatch', name: 'Hatch ou compacto', f: 1 },
    { id: 'seda', name: 'Sedã', f: 1.1 },
    { id: 'suv', name: 'SUV', f: 1.2 },
    { id: 'picape', name: 'Picape', f: 1.3 }
  ];
  var MAKES = ['Chevrolet', 'Fiat', 'Volkswagen', 'Ford', 'Hyundai', 'Toyota', 'Honda', 'Renault', 'Jeep', 'Nissan', 'Outra'];
  var ZONES = [
    { id: 'motor', name: 'Motor' }, { id: 'rodas', name: 'Rodas e freios' }, { id: 'suspensao', name: 'Suspensão' },
    { id: 'painel', name: 'Painel e elétrica' }, { id: 'escape', name: 'Escapamento' }, { id: 'ar', name: 'Ar-condicionado' }
  ];
  var LIGHTS = [
    { id: 'injecao', name: 'Injeção (motor)', sev: 'warn' }, { id: 'oleo', name: 'Pressão do óleo', sev: 'stop' },
    { id: 'bateria', name: 'Bateria', sev: 'warn' }, { id: 'temperatura', name: 'Temperatura', sev: 'stop' },
    { id: 'freio', name: 'Freio', sev: 'stop' }, { id: 'abs', name: 'ABS', sev: 'warn' }, { id: 'airbag', name: 'Airbag', sev: 'warn' }
  ];
  /* catálogo de itens (preço base de peça + mão de obra) */
  var CAT = {
    pastilha: { name: 'Pastilhas de freio dianteiras', peca: 180, mao: 90 },
    disco: { name: 'Par de discos de freio', peca: 320, mao: 60 },
    fluido: { name: 'Fluido de freio e sangria', peca: 60, mao: 80 },
    velas: { name: 'Jogo de velas', peca: 120, mao: 60 },
    bobina: { name: 'Bobina de ignição', peca: 340, mao: 50 },
    bicos: { name: 'Limpeza dos bicos injetores', peca: 0, mao: 220 },
    scanner: { name: 'Leitura por scanner e teste de sensores', peca: 0, mao: 0, note: 'incluído no diagnóstico' },
    termostatica: { name: 'Válvula termostática', peca: 150, mao: 90 },
    aditivo: { name: 'Troca do aditivo do radiador', peca: 70, mao: 50 },
    bomba: { name: 'Bomba d\'água', peca: 380, mao: 160 },
    gas: { name: 'Carga de gás do ar-condicionado', peca: 140, mao: 80 },
    filtrocabine: { name: 'Filtro de cabine', peca: 60, mao: 20 },
    amortecedor: { name: 'Par de amortecedores dianteiros', peca: 640, mao: 180 },
    buchas: { name: 'Buchas da bandeja', peca: 110, mao: 90 },
    bieleta: { name: 'Par de bieletas', peca: 110, mao: 50 },
    alinhamento: { name: 'Alinhamento', peca: 0, mao: 90 },
    balanceamento: { name: 'Balanceamento das 4 rodas', peca: 0, mao: 80 },
    bateria: { name: 'Bateria 60Ah', peca: 480, mao: 0 },
    alternador: { name: 'Teste e reparo do alternador', peca: 0, mao: 180 },
    oleo: { name: 'Óleo do motor (4 litros)', peca: 220, mao: 40 },
    filtrooleo: { name: 'Filtro de óleo', peca: 45, mao: 0 },
    filtroar: { name: 'Filtro de ar do motor', peca: 70, mao: 0 },
    correia: { name: 'Correia do alternador', peca: 120, mao: 70 },
    escape: { name: 'Coxim e abraçadeira do escapamento', peca: 90, mao: 70 }
  };
  var SYMPTOMS = [
    { id: 'freio-barulho', name: 'Barulho ou trepidação ao frear', zone: 'rodas', items: ['pastilha', 'disco'], range: [180, 700] },
    { id: 'freio-pedal', name: 'Pedal de freio baixo ou mole', zone: 'rodas', items: ['fluido', 'pastilha'], range: [140, 600] },
    { id: 'motor-falha', name: 'Motor falhando ou sem força', zone: 'motor', items: ['velas', 'bobina', 'bicos'], range: [200, 900] },
    { id: 'luz-injecao', name: 'Luz da injeção acesa', zone: 'painel', items: ['scanner', 'velas'], range: [120, 800] },
    { id: 'esquenta', name: 'Temperatura subindo', zone: 'motor', items: ['termostatica', 'aditivo', 'bomba'], range: [200, 1100] },
    { id: 'ar', name: 'Ar-condicionado sem gelar', zone: 'ar', items: ['gas', 'filtrocabine'], range: [180, 950] },
    { id: 'suspensao', name: 'Barulho em buraco ou lombada', zone: 'suspensao', items: ['bieleta', 'buchas', 'amortecedor'], range: [250, 1600] },
    { id: 'direcao', name: 'Volante puxando ou tremendo', zone: 'suspensao', items: ['alinhamento', 'balanceamento'], range: [120, 420] },
    { id: 'bateria', name: 'Carro não pega ou bateria fraca', zone: 'painel', items: ['bateria', 'alternador'], range: [80, 700] },
    { id: 'escape', name: 'Ronco alto ou cheiro de fumaça', zone: 'escape', items: ['escape'], range: [150, 900] },
    { id: 'revisao', name: 'Revisão e troca de óleo', zone: 'motor', items: ['oleo', 'filtrooleo', 'filtroar'], range: [280, 520] }
  ];
  var WHEN = ['Sempre', 'Partida a frio', 'Ao frear', 'Em curva', 'Em buraco', 'Acima de 80 km/h', 'Com o ar ligado'];
  var TEAM = [
    { id: 'ana', name: 'Ana Ribeiro', first: 'Ana', img: 'ana', role: 'Dona · injeção e elétrica', bio: 'Abriu a BIELA em 2009 depois de doze anos em concessionária. Lê scanner como quem lê jornal.' },
    { id: 'jorge', name: 'Jorge Batista', first: 'Jorge', img: 'jorge', role: 'Motor e câmbio', bio: 'Trinta anos de motor aberto. Só troca peça que mostrou estar ruim, e guarda a velha para você ver.' },
    { id: 'paulo', name: 'Paulo Mendes', first: 'Paulo', img: 'paulo', role: 'Suspensão e freios', bio: 'Cuida do que segura o carro no chão. Faz o teste de rodagem de todos os carros antes de entregar.' }
  ];
  var BAYS = [{ id: 1, name: 'Box 1', kind: 'Elevador' }, { id: 2, name: 'Box 2', kind: 'Elevador' }, { id: 3, name: 'Box 3', kind: 'Alinhamento' }];
  /* horários de entrega do carro: 3 carros por horário */
  var SLOTS = { 1: ['07:30', '08:00', '08:30', '09:00', '13:30', '14:00'], 2: null, 3: null, 4: null, 5: null, 6: ['08:00', '08:30', '09:00', '10:00'], 0: [] };
  [2, 3, 4, 5].forEach(function (d) { SLOTS[d] = SLOTS[1]; });
  var SLOT_CAP = 3;
  var DAYS_AHEAD = 10;
  var HOURS = { 0: null, 1: [450, 1080], 2: [450, 1080], 3: [450, 1080], 4: [450, 1080], 5: [450, 1080], 6: [480, 720] };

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
  function digits(s) { return String(s || '').replace(/\D/g, ''); }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  function dayLabel(s, long) {
    var d = parse(s), t = today();
    if (s === t) return 'Hoje';
    if (s === iso(addDays(parse(t), 1))) return 'Amanhã';
    if (s === iso(addDays(parse(t), -1))) return 'Ontem';
    return long ? cap(WD[d.getDay()]) + ', ' + d.getDate() + ' de ' + MONL[d.getMonth()] : cap(WDS[d.getDay()]) + ', ' + d.getDate() + ' ' + MON[d.getMonth()];
  }
  function ago(ts) {
    var m = Math.max(0, Math.round((Date.now() - ts) / 60000));
    if (m < 1) return 'agora';
    if (m < 60) return 'há ' + m + ' min';
    var h = Math.floor(m / 60);
    if (h < 24) return 'há ' + h + 'h' + (m % 60 ? pad(m % 60) : '');
    return 'há ' + Math.round(h / 24) + (Math.round(h / 24) === 1 ? ' dia' : ' dias');
  }
  function hash(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rng(seed) { var s = hash(seed) || 1; return function () { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function newCode(st) { var c = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', r; do { r = 'BI-'; for (var i = 0; i < 4; i++) r += c[Math.floor(Math.random() * c.length)]; } while (st && st.orders.some(function (o) { return o.code === r; })); return r; }
  function stage(id) { return STAGES.filter(function (s) { return s.id === id; })[0]; }
  function stageIdx(id) { for (var i = 0; i < STAGES.length; i++) if (STAGES[i].id === id) return i; return -1; }
  function symptom(id) { return SYMPTOMS.filter(function (s) { return s.id === id; })[0]; }
  function type(id) { return TYPES.filter(function (t) { return t.id === id; })[0] || TYPES[0]; }
  function light(id) { return LIGHTS.filter(function (l) { return l.id === id; })[0]; }
  function zone(id) { return ZONES.filter(function (z) { return z.id === id; })[0]; }
  function member(id) { return TEAM.filter(function (t) { return t.id === id; })[0]; }

  /* ---------- estimativa ---------- */
  function estimate(symIds, typeId) {
    var f = type(typeId).f, lo = 0, hi = 0, items = [];
    symIds.forEach(function (id, i) {
      var s = symptom(id); if (!s) return;
      lo = i === 0 ? s.range[0] : Math.max(lo, s.range[0]) + s.range[0] * .4;
      hi += s.range[1];
      s.items.forEach(function (k) { if (items.indexOf(k) < 0) items.push(k); });
    });
    if (!symIds.length) { lo = DIAG; hi = DIAG; }
    var round = function (v) { return Math.round(v / 10) * 10; };
    return { min: round(lo * f), max: round(hi * f), items: items, diag: DIAG };
  }
  function itemPrice(k, typeId) {
    var c = CAT[k], f = type(typeId).f;
    return { peca: Math.round(c.peca * f / 5) * 5, mao: Math.round(c.mao * (f > 1 ? 1 + (f - 1) / 2 : 1) / 5) * 5 };
  }
  function makeItem(k, typeId, urgency) {
    var p = itemPrice(k, typeId);
    return { id: uid(), key: k, name: CAT[k].name, peca: p.peca, mao: p.mao, urgency: urgency || 'agora', status: 'proposto', note: CAT[k].note || '' };
  }
  function totals(o) {
    var t = { proposto: 0, aprovado: 0, recusado: 0, all: 0, pending: 0 };
    (o.items || []).forEach(function (it) { var v = it.peca + it.mao; t.all += v; t[it.status] += v; if (it.status === 'proposto') t.pending++; });
    t.diag = DIAG;
    t.toPay = t.aprovado > 0 ? t.aprovado : (o.items && o.items.length ? DIAG : 0);
    return t;
  }

  /* ---------- armazenamento ---------- */
  function read() { try { var raw = localStorage.getItem(KEY); return raw ? JSON.parse(raw) : null; } catch (e) { return memory; } }
  function write(st) {
    memory = st;
    try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {
      /* foto grande demais: guarda sem fotos do cliente */
      try { var lite = JSON.parse(JSON.stringify(st)); lite.orders.forEach(function (o) { if (o.photo && o.photo.length > 200000) o.photo = null; }); localStorage.setItem(KEY, JSON.stringify(lite)); } catch (e2) { /* */ }
    }
    try { window.dispatchEvent(new CustomEvent('biela:change')); } catch (e) { /* */ }
  }

  var SEED = [
    { who: 'Renata Alves', phone: '19987001122', make: 'Fiat', model: 'Argo', year: 2020, km: 61000, type: 'hatch', plate: 'FKR·3A17', sym: ['freio-barulho'], stage: 'servico', bay: 1, mech: 'paulo', h: 5, approved: [1, 1], photos: ['freio'] },
    { who: 'Marcos Tavares', phone: '19991234455', make: 'Toyota', model: 'Corolla', year: 2018, km: 98000, type: 'seda', plate: 'EQT·8B42', sym: ['revisao', 'direcao'], stage: 'teste', bay: 3, mech: 'paulo', h: 7, approved: [1, 1, 1, 1, 0], photos: ['oleo'] },
    { who: 'Luciana Prado', phone: '19998887766', make: 'Hyundai', model: 'Creta', year: 2021, km: 44000, type: 'suv', plate: 'GHP·1C08', sym: ['ar'], stage: 'aprovacao', bay: null, mech: 'ana', h: 3, photos: ['motor'] },
    { who: 'Edson Ferraz', phone: '19993322110', make: 'Volkswagen', model: 'Saveiro', year: 2016, km: 152000, type: 'picape', plate: 'DMV·5D91', sym: ['esquenta'], stage: 'diagnostico', bay: 2, mech: 'jorge', h: 2, photos: [] },
    { who: 'Patrícia Gomes', phone: '19990001234', make: 'Chevrolet', model: 'Onix', year: 2019, km: 73000, type: 'hatch', plate: 'FLW·2E55', sym: ['bateria'], stage: 'pronto', bay: null, mech: 'ana', h: 8, approved: [1, 0], photos: ['scanner'] },
    { who: 'Rogério Nunes', phone: '19992221133', make: 'Renault', model: 'Duster', year: 2017, km: 121000, type: 'suv', plate: 'EZK·7F20', sym: ['suspensao'], stage: 'recebido', bay: null, mech: null, h: 1, photos: [] },
    { who: 'Bianca Moraes', phone: '19994445566', make: 'Honda', model: 'Fit', year: 2015, km: 139000, type: 'hatch', plate: 'DTS·4G63', sym: ['motor-falha', 'luz-injecao'], stage: 'agendado', bay: null, mech: null, h: -20, photos: [] }
  ];
  function fresh() {
    var st = { v: 1, orders: [], read: {} }, now = Date.now();
    SEED.forEach(function (s, i) {
      var t0 = now - s.h * 3600000 - 15 * 60000 * i;
      var o = {
        id: 'seed' + i, code: 'BI-' + (['7K2M', '3PQ8', '9TRA', '5HXC', '2NWE', '8DJF', '4VLB'][i]), seed: true, source: i % 2 ? 'balcao' : 'site', createdAt: t0 - 1200000,
        customer: { name: s.who, phone: s.phone }, car: { make: s.make, model: s.model, year: s.year, km: s.km, type: s.type, plate: s.plate },
        symptoms: s.sym, zones: s.sym.map(function (x) { return symptom(x).zone; }), lights: s.sym.indexOf('luz-injecao') >= 0 ? ['injecao'] : s.sym.indexOf('bateria') >= 0 ? ['bateria'] : [],
        when: [], note: '', photo: null, dropoff: null, stage: s.stage, bay: s.bay, mech: s.mech, items: [], photos: s.photos, log: [], eta: null, rating: null
      };
      if (s.stage === 'agendado') {
        var d = addDays(new Date(), 1); if (d.getDay() === 0) d = addDays(d, 1);
        o.dropoff = { date: iso(d), time: '08:00' };
        o.createdAt = now - 3 * 3600000;
      }
      var idx = stageIdx(s.stage), steps = Math.max(1, idx);
      for (var k = 1; k <= idx; k++) o.log.push({ at: t0 + (k - 1) * (Math.max(1, s.h) * 3600000 / steps), stage: STAGES[k].id });
      if (idx >= stageIdx('aprovacao')) {
        var est = estimate(s.sym, s.type);
        o.items = est.items.filter(function (k2) { return CAT[k2].peca + CAT[k2].mao > 0; }).map(function (k2, j) {
          var it = makeItem(k2, s.type, j > 1 ? 'pode esperar' : 'agora');
          it.id = o.id + 'i' + j;
          if (s.approved) it.status = s.approved[j] === 0 ? 'recusado' : 'aprovado';
          return it;
        });
        o.mechNote = MECH_NOTES[s.sym[0]] || '';
      }
      if (idx >= stageIdx('servico')) o.eta = etaAhead(90);
      st.orders.push(o);
    });
    return st;
  }
  var MECH_NOTES = {
    'freio-barulho': 'Pastilhas no metal e discos abaixo da espessura mínima. Fotos anexas. Recomendo trocar os dois agora.',
    'revisao': 'Óleo vencido há 4 mil km. Pneus dianteiros com desgaste irregular: alinhamento resolve. Filtro de ar pode esperar a próxima.',
    'ar': 'Sistema com pressão baixa, sem vazamento aparente no teste. Carga de gás e filtro de cabine devem resolver.',
    'esquenta': 'Válvula termostática travada fechada. Bomba d\'água com folga leve: dá para esperar, mas fica o aviso.',
    'bateria': 'Bateria com 38% da capacidade. Alternador carregando normal. Troca só da bateria.',
    'suspensao': 'Bieletas com folga dos dois lados. Amortecedores ainda seguram.',
    'motor-falha': 'Vela do cilindro 3 carbonizada e bobina falhando no teste.'
  };
  function load() { var st = read(); if (!st || st.v !== 1) { st = fresh(); write(st); } return st; }
  function reset() { var st = fresh(); write(st); try { localStorage.removeItem(MINE_KEY); } catch (e) { /* */ } return st; }
  function order(code, st) { st = st || load(); code = String(code || '').toUpperCase().trim(); return st.orders.filter(function (o) { return o.code === code; })[0] || null; }
  function update(code, fn) { var st = load(), o = order(code, st); if (!o) return null; fn(o, st); write(st); return o; }

  /* ---------- horários de entrega ---------- */
  function slotsOn(date, st) {
    st = st || load();
    var d = parse(date), list = SLOTS[d.getDay()] || [];
    return list.map(function (t) {
      var seed = Math.floor(rng('slot:' + date + t)() * (SLOT_CAP + .6));
      var real = st.orders.filter(function (o) { return o.dropoff && o.dropoff.date === date && o.dropoff.time === t && !o.seed; }).length;
      var taken = Math.min(SLOT_CAP, seed + real);
      var past = date < today() || (date === today() && toMin(t) - 60 <= nowMin());
      return { date: date, time: t, taken: taken, free: SLOT_CAP - taken, past: past };
    });
  }
  function days(n) { var t = parse(today()), out = []; for (var i = 0; i < (n || DAYS_AHEAD); i++) out.push(iso(addDays(t, i))); return out; }
  function nextSlot() {
    var st = load(), ds = days();
    for (var i = 0; i < ds.length; i++) { var s = slotsOn(ds[i], st).filter(function (x) { return !x.past && x.free > 0; })[0]; if (s) return s; }
    return null;
  }
  function openNow() {
    var d = new Date(), h = HOURS[d.getDay()], m = nowMin();
    return !!h && m >= h[0] && m < h[1];
  }

  /* ---------- pedidos do site ---------- */
  function createOrder(data) {
    var st = load();
    var s = slotsOn(data.dropoff.date, st).filter(function (x) { return x.time === data.dropoff.time; })[0];
    if (!s || s.past || s.free <= 0) { var e = new Error('Esse horário acabou de lotar. Escolha outro.'); e.taken = true; throw e; }
    var est = estimate(data.symptoms, data.car.type);
    var o = {
      id: uid(), code: newCode(st), source: 'site', createdAt: Date.now(),
      customer: { name: data.name, phone: digits(data.phone) }, car: data.car, symptoms: data.symptoms, zones: data.zones || [], lights: data.lights || [], when: data.when || [],
      note: data.note || '', photo: data.photo || null, dropoff: data.dropoff, stage: 'agendado', bay: null, mech: null, items: [], photos: [],
      log: [{ at: Date.now(), stage: 'agendado' }], eta: null, rating: null, estimate: { min: est.min, max: est.max }
    };
    st.orders.push(o);
    write(st);
    try { var mine = JSON.parse(localStorage.getItem(MINE_KEY) || '[]'); mine.push(o.code); localStorage.setItem(MINE_KEY, JSON.stringify(mine)); } catch (e2) { /* */ }
    return o;
  }
  function mine() { try { return JSON.parse(localStorage.getItem(MINE_KEY) || '[]').map(function (c) { return order(c); }).filter(Boolean); } catch (e) { return []; } }
  function find(code, phoneEnd) {
    var o = order(code); if (!o) return null;
    if (phoneEnd && o.customer.phone.slice(-4) !== digits(phoneEnd)) return null;
    return o;
  }

  /* ---------- fluxo da oficina ---------- */
  function setStage(code, id, extra) {
    return update(code, function (o) {
      o.stage = id; o.log.push({ at: Date.now(), stage: id });
      if (id === 'diagnostico' && !o.mech) o.mech = o.symptoms.some(function (s) { return /freio|suspensao|direcao/.test(s); }) ? 'paulo' : o.symptoms.some(function (s) { return /luz|bateria|ar/.test(s); }) ? 'ana' : 'jorge';
      if ((id === 'diagnostico' || id === 'servico') && !o.bay) o.bay = freeBay();
      if (id === 'pronto' || id === 'entregue') o.bay = null;
      if (id === 'servico' && !o.eta) o.eta = etaAhead(120);
      if (extra) Object.assign(o, extra);
    });
  }
  /* previsão dentro do horário de funcionamento; depois do fechamento passa para o próximo dia útil */
  function etaAhead(mins) {
    var d = new Date(), t = nowMin() + mins;
    for (var i = 0; i < 8; i++) {
      var h = HOURS[d.getDay()];
      if (h) { var start = Math.max(t, h[0] + 90); if (start <= h[1]) return { date: iso(d), time: hm(Math.ceil(start / 30) * 30) }; }
      d = addDays(d, 1); t = 0;
    }
    return { date: today(), time: '17:00' };
  }
  function freeBay() {
    var used = load().orders.filter(function (o) { return o.bay && o.stage !== 'entregue' && o.stage !== 'pronto'; }).map(function (o) { return o.bay; });
    for (var i = 1; i <= 3; i++) if (used.indexOf(i) < 0) return i;
    return null;
  }
  function nextStage(id) { var i = stageIdx(id); return i >= 0 && i < STAGES.length - 1 ? STAGES[i + 1].id : null; }
  function addItem(code, key, urgency) { return update(code, function (o) { o.items.push(makeItem(key, o.car.type, urgency)); }); }
  function removeItem(code, itemId) { return update(code, function (o) { o.items = o.items.filter(function (i) { return i.id !== itemId; }); }); }
  function setItem(code, itemId, status) {
    return update(code, function (o) {
      o.items.forEach(function (i) { if (i.id === itemId) i.status = status; });
      if (!o.items.some(function (i) { return i.status === 'proposto'; })) { o.answeredAt = Date.now(); o.answered = true; }
    });
  }
  function sendBudget(code, note) { return setStage(code, 'aprovacao', { mechNote: note || '', budgetAt: Date.now(), answered: false }); }
  /* demonstração: a oficina avança sozinha um passo, preenchendo o orçamento quando precisa */
  function simulate(code) {
    var o = order(code); if (!o) return null;
    var nx = nextStage(o.stage); if (!nx) return o;
    if (o.stage === 'aprovacao' && totals(o).pending) return o;
    if (nx === 'aprovacao' && !o.items.length) {
      var est = estimate(o.symptoms, o.car.type);
      update(code, function (x) {
        x.items = est.items.filter(function (k) { return CAT[k].peca + CAT[k].mao > 0; }).map(function (k, j) { return makeItem(k, x.car.type, j > 1 ? 'pode esperar' : 'agora'); });
        if (!x.items.length) x.items = [makeItem('scanner', x.car.type)];
        x.photos = [{ rodas: 'freio', motor: 'motor', suspensao: 'elevador', painel: 'scanner', ar: 'motor', escape: 'elevador' }[x.zones[0] || 'motor'] || 'motor'];
      });
      return sendBudget(code, MECH_NOTES[o.symptoms[0]] || 'Avaliação concluída. Itens separados entre o que é urgente e o que pode esperar.');
    }
    return setStage(code, nx);
  }
  function rate(code, n) { return update(code, function (o) { o.rating = n; }); }
  function markRead(code) { var st = load(); st.read = st.read || {}; st.read[code] = Date.now(); write(st); }

  function waText(o) {
    var t = totals(o), first = o.customer.name.split(' ')[0];
    if (o.stage === 'aprovacao') return 'Oi, ' + first + '! Aqui é da BIELA. O orçamento do seu ' + o.car.model + ' está pronto para aprovar item por item: ' + location.origin + location.pathname.replace(/[^/]*$/, '') + 'acompanhar.html?os=' + o.code;
    if (o.stage === 'pronto') return 'Oi, ' + first + '! Seu ' + o.car.model + ' está pronto. Total aprovado: ' + money(t.aprovado) + '. Pode buscar até as 18h. Código ' + o.code + '.';
    return 'Oi, ' + first + '! Atualização do seu ' + o.car.model + ' (' + o.code + '): ' + stage(o.stage).client.toLowerCase() + '.';
  }

  window.Biela = {
    KEY: KEY, DIAG: DIAG, STAGES: STAGES, TYPES: TYPES, MAKES: MAKES, ZONES: ZONES, LIGHTS: LIGHTS, CAT: CAT, SYMPTOMS: SYMPTOMS, WHEN: WHEN, TEAM: TEAM, BAYS: BAYS, SLOTS: SLOTS, SLOT_CAP: SLOT_CAP, DAYS_AHEAD: DAYS_AHEAD, HOURS: HOURS,
    WD: WD, WDS: WDS, MON: MON, MONL: MONL,
    pad: pad, hm: hm, toMin: toMin, iso: iso, parse: parse, addDays: addDays, today: today, nowMin: nowMin, money: money, digits: digits, cap: cap, dayLabel: dayLabel, ago: ago, rng: rng,
    stage: stage, stageIdx: stageIdx, symptom: symptom, type: type, light: light, zone: zone, member: member,
    estimate: estimate, itemPrice: itemPrice, totals: totals,
    etaAhead: etaAhead, load: load, reset: reset, write: write, order: order, slotsOn: slotsOn, days: days, nextSlot: nextSlot, openNow: openNow,
    createOrder: createOrder, mine: mine, find: find,
    setStage: setStage, nextStage: nextStage, addItem: addItem, removeItem: removeItem, setItem: setItem, sendBudget: sendBudget, simulate: simulate, rate: rate, markRead: markRead, freeBay: freeBay, waText: waText
  };
})();
