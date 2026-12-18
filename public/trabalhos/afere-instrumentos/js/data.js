/* AFERE: aluguel de instrumentos de medição calibrados, por região.
   O laboratório ou a empresa procura o instrumento e as datas; só aparece unidade livre e com certificado
   de calibração válido até a devolução. Pedido sem oferta vai para a conciliação manual da região.
   Indicador: pedidos atendidos dentro do prazo.
   Demonstração: locadoras, instrumentos, certificados e pedidos fictícios. Nenhum pagamento é feito. */
(function () {
  'use strict';
  var KEY = 'afere-instrumentos:v1';
  var DIA = 864e5;
  var memory = null;

  var TIPOS = {
    multimetro: 'Multímetro true RMS CAT IV', alicate: 'Alicate amperímetro 1000 A', megometro: 'Megômetro 5 kV', termovisor: 'Câmera termográfica',
    analisador: 'Analisador de energia trifásico', luximetro: 'Luxímetro', torquimetro: 'Torquímetro 20 a 100 N·m', manifold: 'Manifold digital de refrigeração'
  };
  var REGIOES = { campinas: 'Campinas', jundiai: 'Jundiaí', sorocaba: 'Sorocaba', piracicaba: 'Piracicaba' };
  var VIZINHAS = { campinas: ['jundiai', 'piracicaba'], jundiai: ['campinas', 'sorocaba'], sorocaba: ['jundiai'], piracicaba: ['campinas'] };
  var LOCADORAS = [
    { id: 'mb', nome: 'MedeBem Locações', regiao: 'campinas', bairro: 'Jardim Chapadão', eu: true },
    { id: 'pr', nome: 'Precisa Instrumentos', regiao: 'campinas', bairro: 'Taquaral' },
    { id: 'vo', nome: 'Volt Aluguel de Instrumentos', regiao: 'jundiai', bairro: 'Vila Arens' },
    { id: 'af', nome: 'Aferi Locadora', regiao: 'sorocaba', bairro: 'Jardim Vergueiro' }
  ];
  var MOTIVOS = ['Unidade em manutenção', 'Certificado em renovação', 'Prazo de entrega curto demais'];

  function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function hoje() { var d = new Date(); d.setHours(0, 0, 0, 0); return d.getTime(); }
  function dia(n) { return hoje() + n * DIA; }
  function idx(ts) { return Math.round((ts - hoje()) / DIA); }
  function brl(n) { return 'R$ ' + Math.round(n).toLocaleString('pt-BR'); }
  function dataCurta(ts) { return new Date(ts).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }); }
  function dataLonga(ts) { return new Date(ts).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' }); }
  function semana(ts) { return new Date(ts).toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', ''); }
  function lerData(s) { var m = String(s || '').match(/^(\d{4})-(\d{2})-(\d{2})$/); if (!m) return NaN; var d = new Date(+m[1], +m[2] - 1, +m[3]); return d.getTime(); }
  function iso(ts) { var d = new Date(ts); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }

  function ler() { try { var raw = localStorage.getItem(KEY); if (raw) return JSON.parse(raw); } catch (x) { return memory; } return memory; }
  var ouvintes = [];
  function gravar(d) { memory = d; try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (x) {} ouvintes.forEach(function (fn) { fn(d); }); }
  function aoMudar(fn) { ouvintes.push(fn); window.addEventListener('storage', function (e) { if (e.key === KEY || e.key === null) fn(db()); }); }
  function db() { var d = ler(); if (!d || d.versao !== 1 || d.base !== hoje()) { d = semear(); gravar(d); } return d; }

  function semear() {
    var r = mulberry(350), d = { versao: 1, base: hoje(), seq: 2600, unidades: [], pedidos: [], conciliacoes: [] };
    var catalogo = {
      mb: [['multimetro', 85, 3], ['alicate', 70, 2], ['megometro', 260, 1], ['termovisor', 390, 1], ['analisador', 480, 1], ['luximetro', 45, 1]],
      pr: [['multimetro', 80, 2], ['alicate', 65, 1], ['torquimetro', 120, 2], ['manifold', 150, 1]],
      vo: [['megometro', 240, 1], ['analisador', 450, 1], ['termovisor', 360, 1], ['multimetro', 75, 1]],
      af: [['multimetro', 70, 1], ['luximetro', 40, 1], ['torquimetro', 110, 1]]
    };
    Object.keys(catalogo).forEach(function (lid) {
      catalogo[lid].forEach(function (c) {
        for (var k = 0; k < c[2]; k++) {
          var val = 20 + Math.floor(r() * 220);
          if (lid === 'mb' && c[0] === 'termovisor') val = 9;
          if (lid === 'mb' && c[0] === 'megometro') val = 160;
          d.unidades.push({ id: lid + '-' + c[0] + '-' + (k + 1), locadora: lid, tipo: c[0], serie: lid.toUpperCase() + '-' + (1000 + Math.floor(r() * 8999)), preco: c[1], calib: dia(val), cert: 'RBC ' + (2000 + Math.floor(r() * 7000)) + '/26', bloqueios: [] });
        }
      });
    });
    var LABS = ['Laboratório Voltare', 'Elétrica Ponte Alta', 'Manutenção Predial Horto', 'Instaladora Faísca', 'Engenharia Lumen', 'Usina Santa Bárbara (manutenção)', 'Clima Certo Serviços', 'Hospital Jardim das Flores (engenharia clínica)'];
    var tipos = Object.keys(TIPOS);
    /* histórico: 60 dias de pedidos */
    for (var i = 0; i < 46; i++) {
      var off = -58 + Math.floor(i * 1.25), reg = i % 5 === 3 ? 'piracicaba' : i % 7 === 2 ? 'jundiai' : 'campinas', tp = tipos[Math.floor(r() * tipos.length)];
      var ini = dia(off + 2 + Math.floor(r() * 3)), fim = ini + (2 + Math.floor(r() * 6)) * DIA;
      var p = { id: 'PD-' + (++d.seq), lab: LABS[i % LABS.length], email: 'compras' + (i % LABS.length) + '@cliente.example', tipo: tp, regiao: reg, ini: ini, fim: fim, criado: dia(off), status: 'devolvido', unidade: null, noPrazo: true };
      var u = d.unidades.filter(function (x) { return x.tipo === tp && regiaoDe(x) === reg; })[0];
      if (!u) { p.status = r() < 0.5 ? 'perdido' : 'devolvido'; p.noPrazo = false; p.conciliado = p.status === 'devolvido'; if (p.conciliado) u = d.unidades.filter(function (x) { return x.tipo === tp; })[0]; }
      else if (r() < 0.12) p.noPrazo = false;
      if (u) { p.unidade = u.id; }
      if (p.status === 'perdido') { p.unidade = null; p.motivo = 'Sem instrumento na região'; }
      d.pedidos.push(p);
    }
    /* pedidos em aberto e reservas futuras */
    function reserva(uid, a, b, lab, st) {
      var u = porId(d.unidades, uid), p = { id: 'PD-' + (++d.seq), lab: lab, email: 'lab' + d.seq + '@cliente.example', tipo: u.tipo, regiao: regiaoDe(u), ini: dia(a), fim: dia(b), criado: dia(Math.min(a - 3, -1)), status: st, unidade: uid, noPrazo: null };
      d.pedidos.push(p); return p;
    }
    reserva('mb-multimetro-1', -2, 3, 'Elétrica Ponte Alta', 'em uso');
    reserva('mb-multimetro-2', 4, 8, 'Instaladora Faísca', 'confirmado');
    reserva('mb-megometro-1', 2, 5, 'Usina Santa Bárbara (manutenção)', 'confirmado');
    reserva('mb-analisador-1', 6, 13, 'Engenharia Lumen', 'confirmado');
    reserva('mb-alicate-1', 1, 2, 'Clima Certo Serviços', 'aguardando');
    reserva('mb-termovisor-1', 3, 6, 'Hospital Jardim das Flores (engenharia clínica)', 'aguardando');
    d.unidades.filter(function (u) { return u.id === 'mb-luximetro-1'; })[0].bloqueios.push({ ini: dia(9), fim: dia(12), motivo: 'Calibração anual no laboratório' });
    /* pedidos sem oferta para a conciliação */
    [['Manutenção Predial Horto', 'manifold', 'piracicaba', 2, 4], ['Usina Santa Bárbara (manutenção)', 'megometro', 'piracicaba', 5, 9], ['Engenharia Lumen', 'torquimetro', 'jundiai', 3, 5]].forEach(function (x) {
      d.pedidos.push({ id: 'PD-' + (++d.seq), lab: x[0], email: 'lab' + d.seq + '@cliente.example', tipo: x[1], regiao: x[2], ini: dia(x[3]), fim: dia(x[4]), criado: dia(-1), status: 'sem oferta', unidade: null, noPrazo: null });
    });
    return d;
  }
  function restaurar() { gravar(semear()); }

  function porId(arr, id) { return arr.filter(function (x) { return x.id === id; })[0]; }
  function locadora(id) { return porId(LOCADORAS, id); }
  function regiaoDe(u) { return locadora(u.locadora).regiao; }
  function ocupado(d, u, ini, fim, ignorar) {
    var ped = d.pedidos.some(function (p) { return p.unidade === u.id && p.id !== ignorar && ['aguardando', 'confirmado', 'em uso'].indexOf(p.status) >= 0 && p.ini < fim + DIA && ini < p.fim + DIA; });
    var bl = u.bloqueios.some(function (b) { return b.ini <= fim && ini <= b.fim; });
    return ped || bl;
  }

  /* busca do cliente: livre e com certificado válido até a devolução */
  function conferirBusca(x) {
    var e = [], ini = lerData(x.ini), fim = lerData(x.fim);
    if (!TIPOS[x.tipo]) e.push({ campo: 'tipo', msg: 'Escolha o instrumento.' });
    if (!REGIOES[x.regiao]) e.push({ campo: 'regiao', msg: 'Escolha a região de retirada.' });
    if (isNaN(ini)) e.push({ campo: 'ini', msg: 'Informe a data de retirada.' });
    else if (ini < dia(1)) e.push({ campo: 'ini', msg: 'A retirada precisa ser a partir de amanhã.' });
    if (isNaN(fim)) e.push({ campo: 'fim', msg: 'Informe a data de devolução.' });
    else if (!isNaN(ini) && fim < ini) e.push({ campo: 'fim', msg: 'A devolução não pode ser antes da retirada.' });
    else if (!isNaN(ini) && (fim - ini) / DIA > 30) e.push({ campo: 'fim', msg: 'Aluguel de até 30 dias. Para mais, fale com a locadora.' });
    return { erros: e, ini: ini, fim: fim };
  }
  function buscar(x) {
    var c = conferirBusca(x); if (c.erros.length) return { erros: c.erros };
    var d = db(), dias = Math.round((c.fim - c.ini) / DIA) + 1, viz = VIZINHAS[x.regiao];
    var todas = d.unidades.filter(function (u) { return u.tipo === x.tipo && (regiaoDe(u) === x.regiao || viz.indexOf(regiaoDe(u)) >= 0); });
    var res = todas.map(function (u) {
      var motivo = ocupado(d, u, c.ini, c.fim) ? 'ocupada' : u.calib < c.fim ? 'calibracao' : null;
      return { u: u, loc: locadora(u.locadora), vizinha: regiaoDe(u) !== x.regiao, total: u.preco * dias, dias: dias, motivo: motivo };
    }).sort(function (a, b) { return (!!a.motivo - !!b.motivo) || (a.vizinha - b.vizinha) || a.total - b.total; });
    return { ok: true, ini: c.ini, fim: c.fim, dias: dias, livres: res.filter(function (x) { return !x.motivo; }), barradas: res.filter(function (x) { return x.motivo; }) };
  }
  function pedir(x) {
    var e = [];
    if (String(x.lab || '').trim().length < 3) e.push({ campo: 'lab', msg: 'Escreva o nome do laboratório ou da empresa.' });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(x.email || '').trim())) e.push({ campo: 'email', msg: 'Confira o e-mail.' });
    if (e.length) return { erros: e };
    var d = db(), c = conferirBusca(x); if (c.erros.length) return { erros: c.erros };
    var u = x.unidade ? porId(d.unidades, x.unidade) : null;
    if (u && (ocupado(d, u, c.ini, c.fim) || u.calib < c.fim)) return { erro: 'Esta unidade deixou de estar disponível. Faça a busca de novo.' };
    var p = { id: 'PD-' + (++d.seq), lab: String(x.lab).trim(), email: String(x.email).trim(), tipo: x.tipo, regiao: x.regiao, ini: c.ini, fim: c.fim, criado: Date.now(), status: u ? 'aguardando' : 'sem oferta', unidade: u ? u.id : null, noPrazo: null };
    d.pedidos.push(p); gravar(d);
    return { ok: true, p: p, loc: u ? locadora(u.locadora) : null };
  }

  /* painel da locadora */
  function minhas() { return db().unidades.filter(function (u) { return locadora(u.locadora).eu; }); }
  function agenda(dias) {
    var d = db();
    return minhas().map(function (u) {
      var cel = [];
      for (var k = 0; k < dias; k++) {
        var t = dia(k), p = d.pedidos.filter(function (x) { return x.unidade === u.id && ['aguardando', 'confirmado', 'em uso'].indexOf(x.status) >= 0 && x.ini <= t && t <= x.fim; })[0];
        var b = u.bloqueios.filter(function (x) { return x.ini <= t && t <= x.fim; })[0];
        cel.push({ t: t, p: p || null, b: b || null, vencido: u.calib < t });
      }
      return { u: u, cel: cel };
    });
  }
  function pedidosDaLocadora() { var ids = minhas().map(function (u) { return u.id; }); return db().pedidos.filter(function (p) { return ids.indexOf(p.unidade) >= 0; }); }
  function mudar(pid, st, extra) {
    var d = db(), p = porId(d.pedidos, pid);
    if (!p) return { erro: 'Pedido não encontrado.' };
    if (st === 'recusado' && !(extra && extra.motivo)) return { erro: 'Escolha o motivo da recusa. O pedido volta para a conciliação da região.' };
    if (st === 'recusado') { p.status = 'sem oferta'; p.recusas = (p.recusas || []).concat([{ unidade: p.unidade, motivo: extra.motivo }]); p.unidade = null; }
    else if (st === 'em uso') { p.status = 'em uso'; p.noPrazo = Date.now() <= p.ini + DIA; p.entregue = Date.now(); }
    else if (st === 'devolvido') { p.status = 'devolvido'; if (p.noPrazo == null) p.noPrazo = true; }
    else p.status = st;
    gravar(d); return { ok: true, p: p };
  }
  function bloquear(uid, ini, fim, motivo) {
    var d = db(), u = porId(d.unidades, uid), a = lerData(ini), b = lerData(fim);
    if (!u) return { erro: 'Escolha o instrumento.' };
    if (isNaN(a) || isNaN(b) || b < a) return { erro: 'Confira as datas do bloqueio.' };
    if (!String(motivo || '').trim()) return { erro: 'Diga o motivo do bloqueio (ex.: calibração anual).' };
    if (d.pedidos.some(function (p) { return p.unidade === uid && ['aguardando', 'confirmado', 'em uso'].indexOf(p.status) >= 0 && p.ini <= b && a <= p.fim; })) return { erro: 'Há reserva nessas datas. Recuse ou remaneje o pedido antes de bloquear.' };
    u.bloqueios.push({ ini: a, fim: b, motivo: String(motivo).trim() });
    if (/calibra/i.test(motivo)) u.calib = Math.max(u.calib, b + 365 * DIA);
    gravar(d); return { ok: true, u: u };
  }

  /* conciliação manual: pedido sem oferta recebe uma unidade de outra região ou de locadora que não estava no filtro */
  function semOferta() { return db().pedidos.filter(function (p) { return p.status === 'sem oferta'; }).sort(function (a, b) { return a.ini - b.ini; }); }
  function candidatas(pid) {
    var d = db(), p = porId(d.pedidos, pid), recusadas = (p.recusas || []).map(function (x) { return x.unidade; });
    return d.unidades.filter(function (u) { return u.tipo === p.tipo && recusadas.indexOf(u.id) < 0; }).map(function (u) {
      var motivo = ocupado(d, u, p.ini, p.fim) ? 'ocupada nas datas' : u.calib < p.fim ? 'certificado vence em ' + dataCurta(u.calib) : null;
      return { u: u, loc: locadora(u.locadora), regiao: REGIOES[regiaoDe(u)], mesma: regiaoDe(u) === p.regiao, motivo: motivo };
    }).sort(function (a, b) { return (!!a.motivo - !!b.motivo) || (b.mesma - a.mesma); });
  }
  function conciliar(pid, uid, frete) {
    var d = db(), p = porId(d.pedidos, pid), u = porId(d.unidades, uid);
    if (!p || p.status !== 'sem oferta') return { erro: 'Este pedido já foi resolvido.' };
    if (!u || ocupado(d, u, p.ini, p.fim) || u.calib < p.fim) return { erro: 'Esta unidade não serve para as datas do pedido.' };
    p.status = 'aguardando'; p.unidade = u.id; p.conciliado = true; p.frete = regiaoDe(u) !== p.regiao ? (+frete || 0) : 0;
    d.conciliacoes.unshift({ ts: Date.now(), pedido: p.id, unidade: u.id }); gravar(d);
    return { ok: true, p: p, loc: locadora(u.locadora) };
  }
  function perder(pid) { var d = db(), p = porId(d.pedidos, pid); p.status = 'perdido'; p.motivo = 'Sem instrumento disponível'; gravar(d); return p; }

  function indicador() {
    var d = db(), fechados = d.pedidos.filter(function (p) { return ['devolvido', 'perdido', 'em uso'].indexOf(p.status) >= 0 && p.noPrazo != null || p.status === 'perdido'; });
    var noPrazo = fechados.filter(function (p) { return p.noPrazo === true && p.status !== 'perdido'; }).length;
    var porRegiao = Object.keys(REGIOES).map(function (k) {
      var ps = fechados.filter(function (p) { return p.regiao === k; }), ok = ps.filter(function (p) { return p.noPrazo === true && p.status !== 'perdido'; }).length;
      var oferta = d.unidades.filter(function (u) { return regiaoDe(u) === k; }).length, abertos = d.pedidos.filter(function (p) { return p.regiao === k && p.status === 'sem oferta'; }).length;
      return { id: k, nome: REGIOES[k], pedidos: ps.length, noPrazo: ok, taxa: ps.length ? ok / ps.length : 0, oferta: oferta, semOferta: abertos, perdidos: ps.filter(function (p) { return p.status === 'perdido'; }).length };
    });
    return { total: fechados.length, noPrazo: noPrazo, taxa: fechados.length ? noPrazo / fechados.length : 0, porRegiao: porRegiao, conciliados: d.pedidos.filter(function (p) { return p.conciliado; }).length };
  }
  function pedirTeste(x) { var d = db(); d.testes = d.testes || []; var p = { id: 'AF-' + (901 + d.testes.length), ts: Date.now(), locadora: x.locadora, regiao: x.regiao, email: x.email, instrumentos: x.instrumentos }; d.testes.unshift(p); gravar(d); return p; }

  window.AFERE = { KEY: KEY, DIA: DIA, TIPOS: TIPOS, REGIOES: REGIOES, LOCADORAS: LOCADORAS, MOTIVOS: MOTIVOS, brl: brl, dataCurta: dataCurta, dataLonga: dataLonga, semana: semana, dia: dia, idx: idx, iso: iso, hoje: hoje,
    db: db, aoMudar: aoMudar, restaurar: restaurar, locadora: locadora, regiaoDe: regiaoDe, buscar: buscar, pedir: pedir, minhas: minhas, agenda: agenda, pedidosDaLocadora: pedidosDaLocadora,
    mudar: mudar, bloquear: bloquear, semOferta: semOferta, candidatas: candidatas, conciliar: conciliar, perder: perder, indicador: indicador, pedirTeste: pedirTeste };
})();
