/* ESQUINA Mercadinho — dados e regras do negócio (fictícios), pedidos e persistência.
   Tudo fica salvo só neste navegador (localStorage), com reserva em memória. */
(function () {
  'use strict';
  var STORAGE_KEY = 'esquina-mercadinho:v1';
  var CLIENT_KEY = 'esquina-mercadinho:cliente';

  var CATEGORIES = [
    { id: 'horti', name: 'Hortifrúti', tone: 'banana' },
    { id: 'padaria', name: 'Padaria e frios', tone: 'pink' },
    { id: 'mercearia', name: 'Mercearia', tone: 'leaf' },
    { id: 'bebidas', name: 'Bebidas', tone: 'sky' }
  ];

  /* unit: como o preço é cobrado. step: quanto cada toque no "+" adiciona. */
  var PRODUCTS = [
    { id: 'banana', cat: 'horti', name: 'Banana prata', unit: 'kg', step: 0.5, price: 4.99, was: 6.99, note: 'Madura no ponto' },
    { id: 'tomate', cat: 'horti', name: 'Tomate italiano', unit: 'kg', step: 0.5, price: 8.49, note: 'Firme, para salada ou molho' },
    { id: 'abacate', cat: 'horti', name: 'Abacate', unit: 'un', step: 1, price: 4.50, note: 'Unidade média' },
    { id: 'limao', cat: 'horti', name: 'Limão taiti', unit: 'kg', step: 0.5, price: 5.99, note: 'Suculento' },
    { id: 'laranja', cat: 'horti', name: 'Laranja pera', unit: 'kg', step: 1, price: 4.99, note: 'Boa para suco' },
    { id: 'alface', cat: 'horti', name: 'Alface crespa', unit: 'un', step: 1, price: 3.50, note: 'Do produtor de Hortolândia' },
    { id: 'pao', cat: 'padaria', name: 'Pão francês', unit: 'pct 6 un', step: 1, price: 5.40, note: 'Sai às 7h e às 17h' },
    { id: 'queijo', cat: 'padaria', name: 'Queijo minas padrão', unit: '500 g', step: 1, price: 24.90, note: 'Fatiado na hora, se quiser' },
    { id: 'ovos', cat: 'padaria', name: 'Ovos caipira', unit: 'dúzia', step: 1, price: 15.90, note: 'Granja de Monte Mor' },
    { id: 'leite', cat: 'padaria', name: 'Leite fresco integral', unit: '1 L', step: 1, price: 6.49, note: 'Garrafa retornável' },
    { id: 'cafe', cat: 'mercearia', name: 'Café em grãos', unit: '500 g', step: 1, price: 29.90, was: 34.90, note: 'Torra média, moemos na hora' },
    { id: 'arroz', cat: 'mercearia', name: 'Arroz branco tipo 1', unit: '5 kg', step: 1, price: 27.90, note: 'Grão longo' },
    { id: 'feijao', cat: 'mercearia', name: 'Feijão preto', unit: '1 kg', step: 1, price: 8.79, note: 'Safra nova' },
    { id: 'azeite', cat: 'mercearia', name: 'Azeite extravirgem', unit: '500 ml', step: 1, price: 39.90, note: 'Acidez até 0,5%' },
    { id: 'macarrao', cat: 'mercearia', name: 'Macarrão parafuso', unit: '500 g', step: 1, price: 5.49, note: 'Sêmola de grano duro' },
    { id: 'suco', cat: 'bebidas', name: 'Suco de laranja natural', unit: '1 L', step: 1, price: 9.90, was: 12.90, note: 'Espremido de manhã' },
    { id: 'cerveja', cat: 'bebidas', name: 'Cerveja pilsen long neck', unit: '355 ml', step: 1, price: 5.99, note: 'Gelada. Venda para maiores de 18' },
    { id: 'agua', cat: 'bebidas', name: 'Água mineral sem gás', unit: '1,5 L', step: 1, price: 3.49, note: 'Fonte de Amparo' }
  ];

  var AREAS = [
    { id: 'centro', name: 'Centro', fee: 5 },
    { id: 'primavera', name: 'Jardim Primavera', fee: 5 },
    { id: 'veneza', name: 'Nova Veneza', fee: 8 },
    { id: 'matao', name: 'Matão', fee: 8 },
    { id: 'picerno', name: 'Picerno', fee: 10 }
  ];

  var RULES = {
    freeShippingFrom: 120,
    minDelivery: 30,
    prepMinutes: 45,
    /* dia da semana (0 = domingo): [abre, fecha] em minutos */
    hours: { 0: [7 * 60, 13 * 60], 1: [7 * 60, 21 * 60], 2: [7 * 60, 21 * 60], 3: [7 * 60, 21 * 60], 4: [7 * 60, 21 * 60], 5: [7 * 60, 21 * 60], 6: [7 * 60, 21 * 60] }
  };

  var PAYMENTS = [
    { id: 'pix', name: 'Pix na entrega', hint: 'O entregador mostra o QR code' },
    { id: 'cartao', name: 'Cartão na entrega', hint: 'Débito ou crédito, maquininha' },
    { id: 'dinheiro', name: 'Dinheiro', hint: 'Diga se precisa de troco' }
  ];

  var STATUS = [
    { id: 'novo', name: 'Recebido', short: 'Novo' },
    { id: 'separando', name: 'Separando seus itens', short: 'Separando' },
    { id: 'saiu', name: 'Saiu para entrega', short: 'A caminho', pickup: 'Pronto para retirar' },
    { id: 'entregue', name: 'Entregue', short: 'Concluído', pickup: 'Retirado' }
  ];

  /* ---------- utilidades ---------- */
  function pad(n) { return String(n).padStart(2, '0'); }
  function money(v) { return 'R$ ' + v.toFixed(2).replace('.', ','); }
  function qtyLabel(p, q) {
    if (p.unit === 'kg') return String(q).replace('.', ',') + ' kg';
    if (p.unit === 'un') return q + ' un';
    return q + ' × ' + p.unit;
  }
  function qtyShort(p, q) { return p.unit === 'kg' ? String(q).replace('.', ',') + ' kg' : String(q); }
  function product(id) { return PRODUCTS.filter(function (p) { return p.id === id; })[0]; }
  function area(id) { return AREAS.filter(function (a) { return a.id === id; })[0]; }
  function category(id) { return CATEGORIES.filter(function (c) { return c.id === id; })[0]; }
  function payment(id) { return PAYMENTS.filter(function (p) { return p.id === id; })[0]; }
  function payLabel(o) { var n = payment(o.payment).name; return o.mode === 'retirada' ? n.replace('na entrega', 'na retirada') : n; }
  function digits(v) { return String(v || '').replace(/\D/g, ''); }
  function minToTime(m) { return pad(Math.floor(m / 60)) + ':' + pad(m % 60); }
  function todayKey(d) { d = d || new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function nowMin(d) { d = d || new Date(); return d.getHours() * 60 + d.getMinutes(); }

  /* ---------- horário e janelas de entrega ---------- */
  function isOpen(d) {
    d = d || new Date();
    var h = RULES.hours[d.getDay()];
    var m = nowMin(d);
    return !!h && m >= h[0] && m < h[1];
  }
  function openLabel(d) {
    d = d || new Date();
    var h = RULES.hours[d.getDay()];
    if (isOpen(d)) return 'Aberto agora · até ' + minToTime(h[1]);
    var m = nowMin(d);
    if (h && m < h[0]) return 'Fechado · abre hoje às ' + minToTime(h[0]);
    var t = new Date(d); t.setDate(t.getDate() + 1);
    return 'Fechado · abre amanhã às ' + minToTime(RULES.hours[t.getDay()][0]);
  }
  /* Janelas de 1 hora: hoje (a partir de agora + preparo) e amanhã. */
  function windows(d) {
    d = d || new Date();
    var out = [];
    for (var k = 0; k < 2; k++) {
      var day = new Date(d); day.setDate(day.getDate() + k);
      var h = RULES.hours[day.getDay()];
      var start = h[0] + 60;
      if (k === 0) start = Math.max(start, Math.ceil((nowMin(d) + RULES.prepMinutes) / 60) * 60);
      for (var m = start; m + 60 <= h[1]; m += 60) {
        out.push({ id: todayKey(day) + '@' + m, day: k === 0 ? 'Hoje' : 'Amanhã', label: minToTime(m) + '–' + minToTime(m + 60) });
      }
    }
    return out;
  }

  /* ---------- carrinho e totais ---------- */
  function totals(cart, mode, areaId) {
    var sub = 0, saved = 0, count = 0;
    Object.keys(cart).forEach(function (id) {
      var p = product(id); var q = cart[id];
      if (!p || !q) return;
      sub += p.price * q;
      if (p.was) saved += (p.was - p.price) * q;
      count += p.unit === 'kg' ? 1 : q;
    });
    sub = Math.round(sub * 100) / 100;
    var fee = 0;
    if (mode === 'entrega') {
      var a = area(areaId);
      fee = sub >= RULES.freeShippingFrom ? 0 : (a ? a.fee : 0);
    }
    return { sub: sub, fee: fee, total: Math.round((sub + fee) * 100) / 100, saved: Math.round(saved * 100) / 100, count: count, missingFree: Math.max(0, RULES.freeShippingFrom - sub), missingMin: Math.max(0, RULES.minDelivery - sub) };
  }

  /* ---------- persistência ---------- */
  var memory = null;
  function read() {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null'); } catch (e) { return memory; }
  }
  function save(state) {
    memory = state;
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) { }
  }
  function code() {
    var c = 'ACDEFGHJKMNPQRTUVWXY34679', s = 'E-';
    for (var i = 0; i < 4; i++) s += c[Math.floor(Math.random() * c.length)];
    return s;
  }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }

  function seedOrders() {
    var now = Date.now();
    var people = [
      ['Marina S.', 'centro', 'Rua Floriano Peixoto, 210', { banana: 1, leite: 2, pao: 1, ovos: 1 }, 'pix', 'entregue', 190],
      ['Seu Antônio', 'primavera', 'Rua das Acácias, 45', { arroz: 1, feijao: 2, cafe: 1, macarrao: 3 }, 'dinheiro', 'entregue', 150],
      ['Juliana R.', null, null, { queijo: 1, pao: 2, suco: 1 }, 'cartao', 'entregue', 120],
      ['Carlos M.', 'veneza', 'Av. Rebouças, 1020, ap. 32', { cerveja: 12, limao: 1, agua: 4 }, 'cartao', 'saiu', 38],
      ['Patrícia L.', 'matao', 'Rua Ipê Roxo, 77', { tomate: 1.5, alface: 2, abacate: 2, azeite: 1 }, 'pix', 'separando', 16],
      ['Rafael T.', 'centro', 'Rua Treze de Maio, 330', { pao: 2, leite: 1, banana: 1, cafe: 1 }, 'pix', 'novo', 4]
    ];
    return people.map(function (p) {
      var o = {
        id: uid(), code: code(), createdAt: now - p[6] * 60000, name: p[0], phone: '', mode: p[1] ? 'entrega' : 'retirada',
        area: p[1], address: p[2] || '', items: p[3], payment: p[4], change: '', slot: 'asap', note: '', status: p[5], source: 'demo', picked: {}
      };
      if (p[5] !== 'novo') Object.keys(o.items).forEach(function (k) { o.picked[k] = true; });
      o.history = [{ status: 'novo', at: o.createdAt }];
      var idx = ['novo', 'separando', 'saiu', 'entregue'].indexOf(p[5]);
      for (var i = 1; i <= idx; i++) o.history.push({ status: ['novo', 'separando', 'saiu', 'entregue'][i], at: o.createdAt + i * 12 * 60000 });
      return o;
    });
  }

  function load() {
    var st = read();
    var today = todayKey();
    if (!st || st.v !== 1) st = { v: 1, day: today, orders: seedOrders(), stock: {} };
    if (st.day !== today) {
      st.day = today;
      st.orders = seedOrders().concat(st.orders.filter(function (o) { return o.source === 'site' && todayKey(new Date(o.createdAt)) === today; }));
    }
    save(st);
    return st;
  }
  function reset() { var st = { v: 1, day: todayKey(), orders: seedOrders(), stock: {} }; save(st); return st; }

  function inStock(st, id) { return st.stock[id] !== false; }

  function createOrder(data) {
    var st = load();
    var missing = Object.keys(data.items).filter(function (id) { return !inStock(st, id); });
    if (missing.length) {
      var err = new Error('Acabou de esgotar: ' + missing.map(function (id) { return product(id).name; }).join(', ') + '. Tiramos do seu carrinho.');
      err.missing = missing;
      throw err;
    }
    var o = {
      id: uid(), code: code(), createdAt: Date.now(), name: data.name.trim(), phone: digits(data.phone), mode: data.mode,
      area: data.mode === 'entrega' ? data.area : null, address: data.mode === 'entrega' ? data.address.trim() : '',
      items: data.items, payment: data.payment, change: data.change || '', slot: data.slot, note: (data.note || '').trim(),
      status: 'novo', source: 'site', picked: {}, history: [{ status: 'novo', at: Date.now() }]
    };
    st.orders.push(o);
    save(st);
    return o;
  }
  function update(id, patch) {
    var st = load();
    var o = st.orders.filter(function (x) { return x.id === id; })[0];
    if (!o) return null;
    if (patch.status && patch.status !== o.status) o.history.push({ status: patch.status, at: Date.now() });
    Object.keys(patch).forEach(function (k) { o[k] = patch[k]; });
    save(st);
    return o;
  }
  function find(id) { return load().orders.filter(function (o) { return o.id === id; })[0]; }
  function setStock(id, available) { var st = load(); if (available) delete st.stock[id]; else st.stock[id] = false; save(st); }

  function orderTotals(o) { return totals(o.items, o.mode, o.area); }
  function slotLabel(slot) {
    if (!slot || slot === 'asap') return 'O quanto antes';
    var parts = slot.split('@');
    var m = Number(parts[1]);
    return (parts[0] === todayKey() ? 'Hoje' : 'Amanhã') + ', ' + minToTime(m) + '–' + minToTime(m + 60);
  }

  /* Mensagem que vai para o WhatsApp do mercado */
  function whatsappText(o) {
    var t = orderTotals(o);
    var lines = ['*Pedido ' + o.code + '* · ESQUINA Mercadinho', ''];
    Object.keys(o.items).forEach(function (id) {
      var p = product(id);
      lines.push('• ' + qtyLabel(p, o.items[id]) + ' ' + p.name + ' — ' + money(p.price * o.items[id]));
    });
    lines.push('', 'Subtotal: ' + money(t.sub));
    if (o.mode === 'entrega') lines.push('Entrega: ' + (t.fee ? money(t.fee) : 'grátis'));
    lines.push('*Total: ' + money(t.total) + '*', '');
    lines.push(o.mode === 'entrega' ? 'Entregar em: ' + o.address + ' · ' + area(o.area).name : 'Vou retirar na loja');
    lines.push('Quando: ' + slotLabel(o.slot));
    lines.push('Pagamento: ' + payLabel(o) + (o.payment === 'dinheiro' && o.change ? ' (troco para ' + o.change + ')' : ''));
    if (o.note) lines.push('Obs.: ' + o.note);
    lines.push('', 'Nome: ' + o.name);
    return lines.join('\n');
  }

  window.Esquina = {
    STORAGE_KEY: STORAGE_KEY, CLIENT_KEY: CLIENT_KEY, CATEGORIES: CATEGORIES, PRODUCTS: PRODUCTS, AREAS: AREAS, RULES: RULES, PAYMENTS: PAYMENTS, STATUS: STATUS,
    pad: pad, money: money, qtyLabel: qtyLabel, qtyShort: qtyShort, product: product, area: area, category: category, payment: payment, payLabel: payLabel, digits: digits, minToTime: minToTime, todayKey: todayKey,
    isOpen: isOpen, openLabel: openLabel, windows: windows, totals: totals, load: load, save: save, reset: reset, inStock: inStock,
    createOrder: createOrder, update: update, find: find, setStock: setStock, orderTotals: orderTotals, slotLabel: slotLabel, whatsappText: whatsappText
  };
})();
