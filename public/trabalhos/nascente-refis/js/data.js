/* NASCENTE Refis: loja de refis com compatibilidade por aparelho, lembrete de troca e kits recorrentes.
   Demonstração: marcas, modelos, clientes e preços fictícios. Tudo fica no navegador. */
(function () {
  'use strict';
  var KEY = 'nascente-refis:v1';
  var DIA = 864e5;
  var memory = null;

  var TIPOS = {
    bancada: 'Purificador de bancada',
    gelado: 'Purificador refrigerado',
    torneira: 'Filtro de torneira',
    talha: 'Filtro de barro (talha)'
  };
  var ENCAIXES = {
    rosca: 'Rosca (gira para tirar)',
    baioneta: 'Engate rápido (gira ¼ e puxa)',
    vela: 'Vela (rosca embaixo da vela)',
    cartucho: 'Cartucho de torneira'
  };
  /* marcas fictícias */
  var APARELHOS = [
    { id: 'cl200', marca: 'Clarim', modelo: 'C-200', tipo: 'bancada', encaixe: 'rosca' },
    { id: 'cl300', marca: 'Clarim', modelo: 'C-300 Gelada', tipo: 'gelado', encaixe: 'baioneta' },
    { id: 'clslim', marca: 'Clarim', modelo: 'C-Slim', tipo: 'bancada', encaixe: 'baioneta' },
    { id: 'flcomp', marca: 'Fontelar', modelo: 'Compacto', tipo: 'bancada', encaixe: 'rosca' },
    { id: 'flinox', marca: 'Fontelar', modelo: 'Premium Inox', tipo: 'gelado', encaixe: 'baioneta' },
    { id: 'bl10', marca: 'Brisa Lar', modelo: 'BL 10', tipo: 'torneira', encaixe: 'cartucho' },
    { id: 'bltor', marca: 'Brisa Lar', modelo: 'BL Torneira Gourmet', tipo: 'torneira', encaixe: 'cartucho' },
    { id: 'vmtalha', marca: 'Vela Mestra', modelo: 'Talha 6 L', tipo: 'talha', encaixe: 'vela' },
    { id: 'vmtalha10', marca: 'Vela Mestra', modelo: 'Talha 10 L', tipo: 'talha', encaixe: 'vela' }
  ];
  var REFIS = [
    { id: 'NR-R01', nome: 'Refil rosca padrão', encaixe: 'rosca', cm: 25, litros: 3000, meses: 6, preco: 69.9, estoque: 140, desc: 'Carvão ativado e polipropileno. Tira cloro, gosto e partículas.' },
    { id: 'NR-R02', nome: 'Refil rosca alta vazão', encaixe: 'rosca', cm: 25, litros: 4500, meses: 6, preco: 89.9, estoque: 60, desc: 'Mesmo encaixe do padrão, com mais carvão: dura mais em casa com 5 ou mais pessoas.' },
    { id: 'NR-B01', nome: 'Refil engate rápido', encaixe: 'baioneta', cm: 22, litros: 3000, meses: 6, preco: 94.9, estoque: 85, desc: 'Gira um quarto de volta e sai. Retém bactérias até 0,5 micra.' },
    { id: 'NR-B02', nome: 'Refil engate rápido slim', encaixe: 'baioneta', cm: 18, litros: 2000, meses: 4, preco: 84.9, estoque: 22, desc: 'Versão curta para aparelhos finos. Não serve nos modelos gelados.' },
    { id: 'NR-T01', nome: 'Cartucho de torneira', encaixe: 'cartucho', cm: 9, litros: 1200, meses: 3, preco: 39.9, estoque: 200, desc: 'Troca sem ferramenta. Ideal para cozinha com uso diário.' },
    { id: 'NR-V01', nome: 'Vela cerâmica tripla ação', encaixe: 'vela', cm: 16, litros: 1500, meses: 6, preco: 34.9, estoque: 0, desc: 'Cerâmica, carvão e prata coloidal. Use duas velas na talha de 10 L.' }
  ];
  /* compatibilidade inicial (editável no painel) */
  var COMPAT0 = {
    cl200: ['NR-R01', 'NR-R02'], cl300: ['NR-B01'], clslim: ['NR-B01', 'NR-B02'], flcomp: ['NR-R01', 'NR-R02'], flinox: ['NR-B01'],
    bl10: ['NR-T01'], bltor: ['NR-T01'], vmtalha: ['NR-V01'], vmtalha10: ['NR-V01']
  };
  var BASE_EST = {}; REFIS.forEach(function (r) { BASE_EST[r.id] = r.estoque; });
  var STATUS = { pago: 'Pago', enviado: 'Enviado', entregue: 'Entregue', devolvido: 'Devolvido' };

  function brl(n) { return 'R$ ' + n.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function dataBr(ts) { return new Date(ts).toLocaleDateString('pt-BR'); }
  function aparelho(id) { return APARELHOS.filter(function (a) { return a.id === id; })[0] || null; }
  function refil(id) { return REFIS.filter(function (r) { return r.id === id; })[0] || null; }

  /* ---------- armazenamento ---------- */
  function ler() { try { var raw = localStorage.getItem(KEY); if (raw) return JSON.parse(raw); } catch (x) { if (memory) return memory; } return null; }
  var ouvintes = [];
  function gravar(d) { memory = d; try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (x) {} ouvintes.forEach(function (fn) { fn(d); }); }
  function aoMudar(fn) { ouvintes.push(fn); window.addEventListener('storage', function (e) { if (e.key === KEY || e.key === null) fn(db()); }); }
  function db() { var d = ler(); if (!d || d.versao !== 1) { d = semear(); gravar(d); } aplicar(d); return d; }
  function aplicar(d) { REFIS.forEach(function (r) { r.estoque = d.estoque[r.id] != null ? d.estoque[r.id] : BASE_EST[r.id]; }); }

  function compativeis(apId) { var d = db(); return (d.compat[apId] || []).map(refil).filter(Boolean); }
  function serve(apId, refId) { return (db().compat[apId] || []).indexOf(refId) >= 0; }
  function alternarCompat(apId, refId) {
    var d = db(), l = d.compat[apId] || (d.compat[apId] = []), i = l.indexOf(refId);
    if (i >= 0) l.splice(i, 1); else l.push(refId);
    d.log.unshift({ ts: Date.now(), txt: (i >= 0 ? 'Removida' : 'Incluída') + ' compatibilidade ' + refId + ' × ' + aparelho(apId).marca + ' ' + aparelho(apId).modelo });
    gravar(d); return i < 0;
  }
  function porEncaixe(tipo, encaixe) {
    var aps = APARELHOS.filter(function (a) { return a.tipo === tipo && (!encaixe || a.encaixe === encaixe); });
    var d = db(), ids = {};
    aps.forEach(function (a) { (d.compat[a.id] || []).forEach(function (r) { ids[r] = 1; }); });
    return { aparelhos: aps, refis: Object.keys(ids).map(refil) };
  }
  /* quando trocar: o que vier primeiro, prazo do fabricante ou litros */
  function proximaTroca(refId, pessoas, desde) {
    var r = refil(refId), litrosDia = Math.max(1, pessoas) * 2.5;
    var diasLitros = r.litros / litrosDia, diasPrazo = r.meses * 30.4;
    var dias = Math.round(Math.min(diasLitros, diasPrazo));
    return { dias: dias, data: (desde || Date.now()) + dias * DIA, porLitros: diasLitros < diasPrazo, litrosDia: litrosDia };
  }

  function fecharPedido(dados) {
    var d = db(), n = 3000 + d.pedidos.length + 1;
    var itens = dados.itens.map(function (i) { return { ref: i.ref, qtd: i.qtd, ap: i.ap }; });
    var total = itens.reduce(function (s, i) { return s + refil(i.ref).preco * i.qtd; }, 0);
    var desconto = dados.kit ? Math.round(total * .1 * 100) / 100 : 0;
    var cliente = d.clientes.filter(function (c) { return c.email === dados.email; })[0];
    if (!cliente) { cliente = { id: 'C' + (d.clientes.length + 1), nome: dados.nome, email: dados.email, whats: dados.whats, ap: dados.ap, pessoas: dados.pessoas }; d.clientes.push(cliente); }
    var troca = proximaTroca(itens[0].ref, dados.pessoas);
    var p = { id: 'NS-' + n, criado: Date.now(), cliente: cliente.id, nome: dados.nome, bairro: dados.bairro, itens: itens, total: total - desconto, desconto: desconto,
      kit: dados.kit ? { meses: dados.kit } : null, lembrete: dados.lembrete ? troca.data : null, status: 'pago', hist: [{ ts: Date.now(), txt: 'Pedido pago (Pix de demonstração)' }] };
    itens.forEach(function (i) { d.estoque[i.ref] = Math.max(0, (d.estoque[i.ref] != null ? d.estoque[i.ref] : refil(i.ref).estoque) - i.qtd); });
    d.pedidos.unshift(p); gravar(d); return p;
  }
  function buscar(cod) { cod = String(cod || '').trim().toUpperCase(); return db().pedidos.filter(function (p) { return p.id === cod; })[0] || null; }
  function atualizar(id, mud, nota) {
    var d = db(), p = d.pedidos.filter(function (x) { return x.id === id; })[0]; if (!p) return null;
    for (var k in mud) if (Object.prototype.hasOwnProperty.call(mud, k)) p[k] = mud[k];
    if (nota) p.hist.push({ ts: Date.now(), txt: nota });
    gravar(d); return p;
  }
  function ajustarEstoque(id, n) { var d = db(); d.estoque[id] = Math.max(0, Math.round(n)); gravar(d); }
  function marcarLembrete(id) { return atualizar(id, { lembreteFeito: Date.now() }, 'Lembrete de troca copiado pela equipe'); }

  function pedidosDe(d, cid) { return d.pedidos.filter(function (p) { return p.cliente === cid && p.status !== 'devolvido'; }).sort(function (a, b) { return a.criado - b.criado; }); }
  function clienteDe(d, cid) { return d.clientes.filter(function (c) { return c.id === cid; })[0]; }
  /* indicador do guia: dos clientes cuja primeira troca já venceu, quantos compraram de novo até 90 dias depois dela */
  function recompra90(d) {
    d = d || db(); var agora = Date.now(), base = 0, voltou = 0;
    d.clientes.forEach(function (c) {
      var ps = pedidosDe(d, c.id); if (!ps.length) return;
      var troca = proximaTroca(ps[0].itens[0].ref, c.pessoas, ps[0].criado).data;
      if (troca > agora) return;
      base++;
      if (ps.some(function (p, i) { return i > 0 && p.criado <= troca + 90 * DIA; })) voltou++;
    });
    return { base: base, voltou: voltou };
  }
  /* clientes sem kit cuja troca vence em até `dias` (ou já venceu) */
  function trocas(dias) {
    var d = db(), agora = Date.now(), out = [];
    d.clientes.forEach(function (c) {
      var ps = pedidosDe(d, c.id); if (!ps.length) return;
      var u = ps[ps.length - 1]; if (u.kit) return;
      var t = proximaTroca(u.itens[0].ref, c.pessoas, u.criado);
      if (t.data - agora <= dias * DIA) out.push({ cliente: c, pedido: u, ref: u.itens[0].ref, data: t.data, atraso: Math.floor((agora - t.data) / DIA) });
    });
    return out.sort(function (a, b) { return a.data - b.data; });
  }
  function kits() {
    var d = db(), out = [];
    d.clientes.forEach(function (c) {
      var ps = pedidosDe(d, c.id), u = ps[ps.length - 1];
      if (u && u.kit) out.push({ cliente: c, pedido: u, proximo: u.criado + u.kit.meses * 30.4 * DIA });
    });
    return out.sort(function (a, b) { return a.proximo - b.proximo; });
  }
  function devolver(id, motivo, tirar) {
    var d = db(), p = d.pedidos.filter(function (x) { return x.id === id; })[0]; if (!p) return null;
    var rot = { incompativel: 'Não encaixou no aparelho', defeito: 'Chegou com defeito', desistiu: 'Cliente desistiu' }[motivo];
    p.status = 'devolvido'; p.motivoTipo = motivo; p.motivo = rot;
    p.hist.push({ ts: Date.now(), txt: 'Devolvido. ' + rot + (motivo === 'defeito' ? '. Peça descartada.' : '. Peça voltou ao estoque.') });
    if (motivo !== 'defeito') p.itens.forEach(function (i) { d.estoque[i.ref] = (d.estoque[i.ref] != null ? d.estoque[i.ref] : BASE_EST[i.ref]) + i.qtd; });
    if (tirar && motivo === 'incompativel') p.itens.forEach(function (i) {
      var l = i.ap && d.compat[i.ap]; if (!l) return; var k = l.indexOf(i.ref);
      if (k >= 0) { l.splice(k, 1); var a = aparelho(i.ap); d.log.unshift({ ts: Date.now(), txt: 'Removida compatibilidade ' + i.ref + ' × ' + a.marca + ' ' + a.modelo + ' após devolução do ' + p.id }); }
    });
    gravar(d); return p;
  }

  function semear() {
    var agora = Date.now(), d = { versao: 1, compat: JSON.parse(JSON.stringify(COMPAT0)), estoque: {}, clientes: [], pedidos: [], log: [] };
    var cl = [
      ['Renata Alves', 'Jardim Bela Vista', 'cl200', 4], ['Marcos Lima', 'Centro', 'cl300', 2], ['Joana Prado', 'Vila Rica', 'bl10', 3],
      ['Otávio Reis', 'Jardim Paulista', 'flinox', 5], ['Célia Moraes', 'Parque Real', 'vmtalha', 2], ['Diego Sales', 'Nova Veneza', 'clslim', 1],
      ['Paula Nunes', 'Jardim Santa Clara', 'bl10', 2]
    ];
    cl.forEach(function (c, i) { d.clientes.push({ id: 'C' + (i + 1), nome: c[0], email: c[0].split(' ')[0].toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '') + '@cliente.example', whats: 'final ' + (3110 + i * 211), ap: c[2], pessoas: c[3], bairro: c[1] }); });
    var ped = [
      [1, 'NR-R01', 2, 200, 'entregue', null], [1, 'NR-R01', 1, 50, 'entregue', null], [2, 'NR-B01', 1, 200, 'entregue', 6],
      [2, 'NR-B01', 1, 12, 'enviado', 6], [3, 'NR-T01', 3, 140, 'entregue', null], [4, 'NR-B02', 1, 166, 'devolvido', null],
      [4, 'NR-B01', 1, 160, 'entregue', null], [5, 'NR-V01', 2, 210, 'entregue', null], [5, 'NR-V01', 2, 15, 'entregue', null],
      [6, 'NR-B02', 1, 2, 'pago', 4], [7, 'NR-T01', 2, 80, 'entregue', null], [1, 'NR-R02', 1, 1, 'pago', null]
    ];
    ped.forEach(function (p, i) {
      var c = d.clientes[p[0] - 1], ts = agora - p[3] * DIA, r = refil(p[1]);
      var total = r.preco * p[2], desc = p[5] ? Math.round(total * 10) / 100 : 0;
      var o = { id: 'NS-' + (3001 + i), criado: ts, cliente: c.id, nome: c.nome, bairro: c.bairro, itens: [{ ref: p[1], qtd: p[2], ap: c.ap }], total: total - desc, desconto: desc,
        kit: p[5] ? { meses: p[5] } : null, lembrete: proximaTroca(p[1], c.pessoas, ts).data, status: p[4], hist: [{ ts: ts, txt: 'Pedido pago (Pix de demonstração)' }] };
      if (p[4] === 'devolvido') { o.motivoTipo = 'incompativel'; o.motivo = 'Não encaixou no aparelho'; o.hist.push({ ts: ts + 6 * DIA, txt: 'Devolvido. Comprou o slim para o Premium Inox.' }); }
      d.pedidos.push(o);
    });
    d.pedidos.sort(function (a, b) { return b.criado - a.criado; });
    d.log.push({ ts: agora - 160 * DIA, txt: 'Removida compatibilidade NR-B02 × Fontelar Premium Inox após devolução' });
    return d;
  }
  function restaurar() { gravar(semear()); }

  window.NASCENTE = { KEY: KEY, TIPOS: TIPOS, ENCAIXES: ENCAIXES, APARELHOS: APARELHOS, REFIS: REFIS, STATUS: STATUS, DIA: DIA,
    brl: brl, dataBr: dataBr, aparelho: aparelho, refil: refil, db: db, aoMudar: aoMudar, compativeis: compativeis, serve: serve,
    alternarCompat: alternarCompat, porEncaixe: porEncaixe, proximaTroca: proximaTroca, fecharPedido: fecharPedido, buscar: buscar,
    atualizar: atualizar, ajustarEstoque: ajustarEstoque, marcarLembrete: marcarLembrete, recompra90: recompra90, trocas: trocas, kits: kits, devolver: devolver, restaurar: restaurar };
})();
