/* VEIO Irrigação: catálogo de recompra para lojistas (distribuidor regional).
   Demonstração: lojas, fazendas, códigos e preços fictícios. Tudo fica no navegador. */
(function () {
  'use strict';
  var KEY = 'veio-irrigacao:v1';
  var memory = null;

  var CATS = [
    { id: 'tubo', nome: 'Tubos e mangueiras', curto: 'Tubo' },
    { id: 'conector', nome: 'Conectores', curto: 'Conector' },
    { id: 'registro', nome: 'Registros', curto: 'Registro' },
    { id: 'gotejador', nome: 'Gotejadores', curto: 'Gotejador' },
    { id: 'aspersor', nome: 'Aspersores', curto: 'Aspersor' },
    { id: 'filtro', nome: 'Filtros', curto: 'Filtro' }
  ];
  var DIAMS = [16, 20, 25, 32, 50];
  var ENCAIXES = { inicial: 'Inicial (sai da linha principal)', uniao: 'União (emenda reta)', cotovelo: 'Cotovelo 90°', te: 'Tê (divide em dois)', fim: 'Fim de linha', rosca: 'Adaptador com rosca' };

  /* código: VE + categoria + diâmetro + variação */
  var SKUS = [
    { sku: 'VE-TG16-100', cat: 'tubo', nome: 'Tubo gotejador 16 mm, gotas a cada 30 cm', diam: 16, emb: 1, un: 'rolo 100 m', preco: 189, estoque: 42 },
    { sku: 'VE-TP16-100', cat: 'tubo', nome: 'Mangueira cega 16 mm', diam: 16, emb: 1, un: 'rolo 100 m', preco: 96, estoque: 60 },
    { sku: 'VE-TP20-100', cat: 'tubo', nome: 'Tubo PE 20 mm', diam: 20, emb: 1, un: 'rolo 100 m', preco: 138, estoque: 25 },
    { sku: 'VE-TP25-100', cat: 'tubo', nome: 'Tubo PE 25 mm', diam: 25, emb: 1, un: 'rolo 100 m', preco: 189, estoque: 18 },
    { sku: 'VE-TP32-100', cat: 'tubo', nome: 'Tubo PE 32 mm, linha principal', diam: 32, emb: 1, un: 'rolo 100 m', preco: 268, estoque: 9 },
    { sku: 'VE-TP50-050', cat: 'tubo', nome: 'Tubo PE 50 mm, adutora', diam: 50, emb: 1, un: 'rolo 50 m', preco: 412, estoque: 4 },
    { sku: 'VE-CN16-IN', cat: 'conector', nome: 'Conector inicial 16 mm com borracha', diam: 16, encaixe: 'inicial', emb: 50, un: 'peça', preco: 1.1, estoque: 1800 },
    { sku: 'VE-CN16-UN', cat: 'conector', nome: 'União 16 mm', diam: 16, encaixe: 'uniao', emb: 50, un: 'peça', preco: .78, estoque: 2400 },
    { sku: 'VE-CN16-CT', cat: 'conector', nome: 'Cotovelo 16 mm', diam: 16, encaixe: 'cotovelo', emb: 50, un: 'peça', preco: .92, estoque: 900 },
    { sku: 'VE-CN16-TE', cat: 'conector', nome: 'Tê 16 mm', diam: 16, encaixe: 'te', emb: 50, un: 'peça', preco: 1.05, estoque: 1100 },
    { sku: 'VE-CN16-FL', cat: 'conector', nome: 'Final de linha 16 mm (oito)', diam: 16, encaixe: 'fim', emb: 50, un: 'peça', preco: .55, estoque: 3000 },
    { sku: 'VE-CN20-UN', cat: 'conector', nome: 'União 20 mm', diam: 20, encaixe: 'uniao', emb: 25, un: 'peça', preco: 1.9, estoque: 400 },
    { sku: 'VE-CN20-TE', cat: 'conector', nome: 'Tê 20 mm', diam: 20, encaixe: 'te', emb: 25, un: 'peça', preco: 2.4, estoque: 260 },
    { sku: 'VE-CN25-UN', cat: 'conector', nome: 'União 25 mm', diam: 25, encaixe: 'uniao', emb: 25, un: 'peça', preco: 2.7, estoque: 300 },
    { sku: 'VE-CN25-R34', cat: 'conector', nome: 'Adaptador 25 mm × rosca 3/4"', diam: 25, encaixe: 'rosca', rosca: '3/4"', emb: 25, un: 'peça', preco: 3.2, estoque: 180 },
    { sku: 'VE-CN32-UN', cat: 'conector', nome: 'União 32 mm', diam: 32, encaixe: 'uniao', emb: 10, un: 'peça', preco: 5.8, estoque: 140 },
    { sku: 'VE-CN32-TE', cat: 'conector', nome: 'Tê 32 mm', diam: 32, encaixe: 'te', emb: 10, un: 'peça', preco: 7.4, estoque: 90 },
    { sku: 'VE-CN32-R1', cat: 'conector', nome: 'Adaptador 32 mm × rosca 1"', diam: 32, encaixe: 'rosca', rosca: '1"', emb: 10, un: 'peça', preco: 6.9, estoque: 0 },
    { sku: 'VE-RG16', cat: 'registro', nome: 'Registro on-line 16 mm', diam: 16, emb: 25, un: 'peça', preco: 2.3, estoque: 700 },
    { sku: 'VE-RG25', cat: 'registro', nome: 'Registro esfera 25 mm', diam: 25, emb: 10, un: 'peça', preco: 14.5, estoque: 80 },
    { sku: 'VE-RG32', cat: 'registro', nome: 'Registro esfera 32 mm', diam: 32, emb: 5, un: 'peça', preco: 21.9, estoque: 35 },
    { sku: 'VE-GT2L', cat: 'gotejador', nome: 'Gotejador autocompensante 2 L/h', diam: 16, emb: 100, un: 'peça', preco: .42, estoque: 9000 },
    { sku: 'VE-GT4L', cat: 'gotejador', nome: 'Gotejador autocompensante 4 L/h', diam: 16, emb: 100, un: 'peça', preco: .45, estoque: 6000 },
    { sku: 'VE-AS-MICRO', cat: 'aspersor', nome: 'Microaspersor 360° com haste', diam: 16, emb: 20, un: 'peça', preco: 3.9, estoque: 520 },
    { sku: 'VE-AS-SET', cat: 'aspersor', nome: 'Aspersor setorial rosca 1/2"', diam: 25, rosca: '1/2"', emb: 10, un: 'peça', preco: 18.7, estoque: 64 },
    { sku: 'VE-FD34', cat: 'filtro', nome: 'Filtro de disco 3/4" 120 mesh', diam: 25, rosca: '3/4"', emb: 1, un: 'peça', preco: 48, estoque: 27 },
    { sku: 'VE-FD1', cat: 'filtro', nome: 'Filtro de disco 1" 120 mesh', diam: 32, rosca: '1"', emb: 1, un: 'peça', preco: 69, estoque: 12 }
  ];
  var BASE_EST = {}; SKUS.forEach(function (p) { BASE_EST[p.sku] = p.estoque; });
  var STATUS = { novo: 'Novo', revisao: 'Revisão técnica', separacao: 'Em separação', enviado: 'Enviado' };

  function porSku(s) { for (var i = 0; i < SKUS.length; i++) if (SKUS[i].sku === s) return SKUS[i]; return null; }
  function brl(n) { return 'R$ ' + n.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function norm(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }

  /* busca por código (com ou sem hífen) e por palavras do nome */
  function buscar(q, cat) {
    var t = norm(q).trim(), cod = t.replace(/[^a-z0-9]/g, '');
    var palavras = t.split(/\s+/).filter(Boolean);
    return SKUS.filter(function (p) {
      if (cat && p.cat !== cat) return false;
      if (!t) return true;
      if (cod.length >= 3 && norm(p.sku).replace(/[^a-z0-9]/g, '').indexOf(cod) >= 0) return true;
      var alvo = norm(p.nome + ' ' + p.diam + 'mm ' + p.diam + ' mm ' + (p.rosca || ''));
      return palavras.every(function (w) { return alvo.indexOf(w) >= 0; });
    });
  }
  /* identificação guiada: categoria → diâmetro → encaixe */
  function identificar(cat, diam, encaixe) {
    return SKUS.filter(function (p) { return p.cat === cat && (!diam || p.diam === diam) && (!encaixe || p.encaixe === encaixe); });
  }
  function encaixesDe(cat, diam) {
    var m = {}; SKUS.forEach(function (p) { if (p.cat === cat && p.diam === diam && p.encaixe) m[p.encaixe] = 1; }); return Object.keys(m);
  }
  function diamsDe(cat) { var m = {}; SKUS.forEach(function (p) { if (p.cat === cat) m[p.diam] = 1; }); return Object.keys(m).map(Number).sort(function (a, b) { return a - b; }); }

  /* conferência de especificação: o que costuma virar devolução */
  function conferir(itens, historicoDiams) {
    var av = [], tubos = {}, pecas = {};
    itens.forEach(function (it) { var p = porSku(it.sku); if (!p) return; if (p.cat === 'tubo') tubos[p.diam] = 1; else if (p.cat === 'conector' || p.cat === 'registro') pecas[p.diam] = (pecas[p.diam] || []).concat(p.sku); });
    Object.keys(pecas).forEach(function (d) {
      if (!tubos[d] && !(historicoDiams || []).some(function (h) { return h === +d; }))
        av.push({ tipo: 'diametro', sku: pecas[d][0], txt: 'Conexões de ' + d + ' mm sem tubo de ' + d + ' mm no pedido nem nas compras desta lista. Confira o diâmetro.' });
    });
    itens.forEach(function (it) {
      var p = porSku(it.sku); if (!p) return;
      if (it.qtd % p.emb) av.push({ tipo: 'embalagem', sku: p.sku, txt: p.sku + ' vem em pacote de ' + p.emb + '. ' + it.qtd + ' vira ' + (Math.ceil(it.qtd / p.emb) * p.emb) + '.' });
      if (p.estoque < it.qtd) av.push({ tipo: 'estoque', sku: p.sku, txt: p.sku + ': ' + (p.estoque ? 'só ' + p.estoque + ' em estoque, o resto sai em encomenda.' : 'sem estoque, sai em encomenda de 7 dias.') });
      if (p.cat === 'gotejador' && !tubos[16] && (historicoDiams || []).indexOf(16) < 0) av.push({ tipo: 'diametro', sku: p.sku, txt: 'Gotejador ' + p.sku + ' é para linha de 16 mm. Não há tubo de 16 mm no pedido.' });
    });
    return av;
  }
  function total(itens) { return itens.reduce(function (s, it) { var p = porSku(it.sku); return s + (p ? p.preco * it.qtd : 0); }, 0); }

  /* ---------- armazenamento ---------- */
  function ler() { try { var raw = localStorage.getItem(KEY); if (raw) return JSON.parse(raw); } catch (e) { if (memory) return memory; } return null; }
  var ouvintes = [];
  function gravar(d) { memory = d; try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) {} ouvintes.forEach(function (fn) { fn(d); }); }
  function aoMudar(fn) { ouvintes.push(fn); window.addEventListener('storage', function (e) { if (e.key === KEY || e.key === null) fn(db()); }); }
  function db() { var d = ler(); if (!d || d.versao !== 1) { d = semear(); gravar(d); } aplicarEstoque(d); return d; }
  function aplicarEstoque(d) { SKUS.forEach(function (p) { p.estoque = d.estoque && d.estoque[p.sku] != null ? d.estoque[p.sku] : BASE_EST[p.sku]; }); }

  function salvarCarrinho(itens) { var d = db(); d.carrinho = itens; gravar(d); }
  function salvarLista(lista) {
    var d = db(), i = d.listas.findIndex(function (l) { return l.id === lista.id; });
    if (i >= 0) d.listas[i] = lista; else { lista.id = 'L' + Date.now().toString(36); d.listas.push(lista); }
    gravar(d); return lista;
  }
  function enviarPedido(listaId, itens, obs) {
    var d = db(), lista = d.listas.filter(function (l) { return l.id === listaId; })[0];
    var hist = lista ? lista.diams || [] : [];
    var av = conferir(itens, hist).filter(function (a) { return a.tipo === 'diametro'; });
    var n = 1000 + d.pedidos.length + 1;
    var ped = { id: 'PV-' + n, loja: d.loja.nome, lista: lista ? lista.nome : 'Sem lista', listaId: listaId || null, itens: itens.map(function (x) { return { sku: x.sku, qtd: Math.ceil(x.qtd / porSku(x.sku).emb) * porSku(x.sku).emb }; }), obs: obs || '', criado: Date.now(), status: av.length ? 'revisao' : 'novo', avisos: av.map(function (a) { return a.txt; }), correcoes: [], hist: [{ ts: Date.now(), txt: 'Pedido enviado pelo catálogo' + (av.length ? ' com alerta de especificação' : '') }] };
    ped.total = total(ped.itens);
    d.pedidos.unshift(ped); d.carrinho = [];
    if (lista) { lista.ultimo = ped.id; lista.itens = ped.itens.slice(); lista.diams = uniq((lista.diams || []).concat(ped.itens.map(function (x) { var p = porSku(x.sku); return p.cat === 'tubo' ? p.diam : null; }).filter(Boolean))); }
    gravar(d); return ped;
  }
  function uniq(a) { return a.filter(function (x, i) { return a.indexOf(x) === i; }); }
  function atualizarPedido(id, mud, nota) {
    var d = db(), p = d.pedidos.filter(function (x) { return x.id === id; })[0]; if (!p) return null;
    for (var k in mud) if (Object.prototype.hasOwnProperty.call(mud, k)) p[k] = mud[k];
    if (nota) p.hist.push({ ts: Date.now(), txt: nota });
    p.total = total(p.itens);
    if (mud.status === 'separacao') p.itens.forEach(function (it) { d.estoque[it.sku] = Math.max(0, (d.estoque[it.sku] != null ? d.estoque[it.sku] : porSku(it.sku).estoque) - it.qtd); });
    gravar(d); return p;
  }
  function trocarSku(id, de, para) {
    var d = db(), p = d.pedidos.filter(function (x) { return x.id === id; })[0]; if (!p) return null;
    p.itens.forEach(function (it) { if (it.sku === de) { var e = porSku(para).emb; it.sku = para; it.qtd = Math.ceil(it.qtd / e) * e; } });
    p.correcoes.push({ de: de, para: para, ts: Date.now() });
    p.hist.push({ ts: Date.now(), txt: 'SKU corrigido: ' + de + ' → ' + para });
    p.total = total(p.itens); gravar(d); return p;
  }
  function ajustarEstoque(sku, n) { var d = db(); d.estoque[sku] = Math.max(0, Math.round(n)); gravar(d); }

  function semear() {
    var agora = Date.now(), H = 3600e3, D = 24 * H;
    var d = { versao: 1, loja: { nome: 'Agropecuária Campo Firme', cidade: 'Holambra' }, carrinho: [], estoque: {},
      listas: [
        { id: 'L1', nome: 'Sítio Boa Vista · gotejo do café', diams: [16, 32], itens: [{ sku: 'VE-TG16-100', qtd: 12 }, { sku: 'VE-CN16-IN', qtd: 300 }, { sku: 'VE-CN16-FL', qtd: 300 }, { sku: 'VE-CN32-TE', qtd: 10 }, { sku: 'VE-RG16', qtd: 50 }], ultimo: 'PV-1006' },
        { id: 'L2', nome: 'Chácara Santa Luzia · horta', diams: [16, 25], itens: [{ sku: 'VE-TP16-100', qtd: 3 }, { sku: 'VE-AS-MICRO', qtd: 60 }, { sku: 'VE-CN16-TE', qtd: 50 }, { sku: 'VE-FD34', qtd: 2 }], ultimo: 'PV-1004' },
        { id: 'L3', nome: 'Balcão da loja · reposição', diams: [16, 20, 25], itens: [{ sku: 'VE-CN16-UN', qtd: 200 }, { sku: 'VE-CN20-UN', qtd: 50 }, { sku: 'VE-CN25-UN', qtd: 50 }, { sku: 'VE-GT2L', qtd: 500 }], ultimo: 'PV-1005' }
      ],
      pedidos: [] };
    var base = [
      ['PV-1001', 'Chácara Santa Luzia · horta', 'L2', [['VE-TP16-100', 2], ['VE-AS-MICRO', 40]], 'enviado', 30, []],
      ['PV-1002', 'Balcão da loja · reposição', 'L3', [['VE-CN16-UN', 100], ['VE-CN25-UN', 25]], 'enviado', 25, []],
      ['PV-1003', 'Sítio Boa Vista · gotejo do café', 'L1', [['VE-TG16-100', 10], ['VE-CN16-IN', 250], ['VE-CN20-TE', 25]], 'enviado', 19, [['VE-CN20-TE', 'VE-CN32-TE']]],
      ['PV-1004', 'Chácara Santa Luzia · horta', 'L2', [['VE-TP16-100', 3], ['VE-AS-MICRO', 60], ['VE-CN16-TE', 50], ['VE-FD34', 2]], 'enviado', 12, []],
      ['PV-1005', 'Balcão da loja · reposição', 'L3', [['VE-CN16-UN', 200], ['VE-CN20-UN', 50], ['VE-GT2L', 500]], 'separacao', 3, []],
      ['PV-1006', 'Sítio Boa Vista · gotejo do café', 'L1', [['VE-TG16-100', 12], ['VE-CN16-IN', 300], ['VE-CN16-FL', 300], ['VE-CN32-TE', 10], ['VE-RG16', 50]], 'novo', .2, []],
      ['PV-1007', 'Sem lista', null, [['VE-CN25-R34', 25], ['VE-RG32', 5]], 'revisao', .1, []]
    ];
    base.forEach(function (b) {
      var p = { id: b[0], loja: d.loja.nome, lista: b[1], listaId: b[2], itens: b[3].map(function (x) { return { sku: x[0], qtd: x[1] }; }), obs: '', criado: agora - b[5] * D, status: b[4], avisos: [], correcoes: [], hist: [{ ts: agora - b[5] * D, txt: 'Pedido enviado pelo catálogo' }] };
      b[6].forEach(function (c) { p.itens.forEach(function (it) { if (it.sku === c[0]) it.sku = c[1]; }); p.correcoes.push({ de: c[0], para: c[1], ts: p.criado + 2 * H }); p.hist.push({ ts: p.criado + 2 * H, txt: 'SKU corrigido: ' + c[0] + ' → ' + c[1] }); });
      if (b[0] === 'PV-1007') { p.avisos = ['Conexões de 25 mm sem tubo de 25 mm no pedido nem nas compras desta lista. Confira o diâmetro.', 'Conexões de 32 mm sem tubo de 32 mm no pedido nem nas compras desta lista. Confira o diâmetro.']; p.obs = 'Para a bomba do poço, cliente trouxe a peça velha.'; }
      p.total = total(p.itens);
      d.pedidos.unshift(p);
    });
    return d;
  }
  function restaurar() { gravar(semear()); }

  window.VEIO = {
    KEY: KEY, CATS: CATS, DIAMS: DIAMS, ENCAIXES: ENCAIXES, SKUS: SKUS, STATUS: STATUS,
    porSku: porSku, brl: brl, buscar: buscar, identificar: identificar, encaixesDe: encaixesDe, diamsDe: diamsDe,
    conferir: conferir, total: total, db: db, aoMudar: aoMudar, salvarCarrinho: salvarCarrinho, salvarLista: salvarLista,
    enviarPedido: enviarPedido, atualizarPedido: atualizarPedido, trocarSku: trocarSku, ajustarEstoque: ajustarEstoque, restaurar: restaurar
  };
})();
