/* MESA: clube técnico de orçamentistas industriais.
   Toda semana um caso fictício: cada membro monta o escopo antes do encontro e a mesa revisa em par.
   O moderador muda a cada encontro (rodízio remunerado), para o clube não depender de um anfitrião.
   Indicador: membros que voltam ao segundo encontro.
   Demonstração: membros, casos e encontros fictícios. Nenhuma cobrança, nenhum vídeo real. */
(function () {
  'use strict';
  var KEY = 'mesa-custos:v1';
  var DIA = 864e5;
  var VAGAS = 14;
  var CACHE_MOD = 180;
  var memory = null;

  var CASOS = [
    { id: 'k14', titulo: 'Troca de ponte rolante de 10 t em galpão de usinagem', resumo: 'A metalúrgica quer trocar a ponte rolante antiga por uma nova, de mesma capacidade, sem mudar o galpão. Produção para no máximo um fim de semana.',
      itens: [
        ['rem', 'Remoção da ponte antiga', true, 18], ['viga', 'Laudo e reforço da viga de rolamento', true, 61], ['ele', 'Nova alimentação elétrica (barramento blindado)', true, 34],
        ['pta', 'Plataforma elevatória e andaimes', true, 22], ['noite', 'Adicional de fim de semana e noturno da equipe', true, 47], ['teste', 'Teste de carga e ART', true, 29],
        ['guind', 'Guindaste para içamento e frete', true, 12], ['suc', 'Crédito da sucata da ponte antiga', true, 70],
        ['piso', 'Troca do piso do galpão', false, 9], ['pint', 'Pintura das paredes internas', false, 6], ['clima', 'Projeto de climatização', false, 3], ['lic', 'Renovação da licença ambiental', false, 14]
      ] },
    { id: 'k13', titulo: 'Linha de ar comprimido para nova célula de solda', resumo: 'Uma célula com 4 robôs de solda vai ocupar um canto livre da fábrica. O compressor atual tem folga de 30%.',
      itens: [
        ['tubo', 'Tubulação em alumínio com conexões', true, 8], ['dreno', 'Drenos e filtros na ponta de consumo', true, 43], ['seca', 'Secador ou verificação do ponto de orvalho', true, 52],
        ['valv', 'Válvulas de bloqueio por ramal', true, 25], ['supor', 'Suportes e fixação na estrutura', true, 31], ['teste', 'Teste de estanqueidade', true, 38],
        ['parada', 'Janela de parada para interligar na rede existente', true, 57], ['comp', 'Compressor novo', false, 27], ['robo', 'Programação dos robôs', false, 5], ['piso', 'Demarcação de piso da célula', false, 11]
      ] },
    { id: 'k12', titulo: 'Retrofit da iluminação de um centro de distribuição', resumo: 'Trocar 420 luminárias de vapor metálico por LED, com o galpão operando em dois turnos.',
      itens: [
        ['lum', 'Luminárias LED e drivers', true, 2], ['plat', 'Plataforma elevatória com operador', true, 19], ['turno', 'Trabalho fora do horário dos turnos', true, 48], ['desc', 'Descarte das lâmpadas antigas (resíduo perigoso)', true, 66],
        ['circ', 'Revisão dos circuitos e disjuntores', true, 35], ['medi', 'Medição de iluminância antes e depois', true, 54], ['telh', 'Troca de telhas translúcidas', false, 10], ['spda', 'Projeto de para-raios', false, 7]
      ] }
  ];
  var MEMBROS = ['Lívia Couto', 'Sílvia Moraes', 'Otávio Rezende', 'Marina Queiroz', 'Rafael Bittencourt', 'Cláudio Assis', 'Tatiane Lobo', 'Henrique Paiva', 'Denise Tavares', 'Fernando Quintela',
    'Aline Carvalho', 'Jorge Albuquerque', 'Priscila Neves', 'Roberto Siqueira', 'Camila Brandão', 'Leonardo Fontes', 'Viviane Rangel', 'Mauro Pimentel', 'Sabrina Ventura', 'Gilberto Saraiva',
    'Débora Linhares', 'Ivan Medeiros', 'Kátia Moura', 'Nelson Prates', 'Bianca Leal', 'Ulisses Aguiar', 'Elaine Rocha', 'Wagner Toledo', 'Yara Peixoto', 'Celso Arantes', 'Lúcia Barreto', 'Marcelo Torres', 'Paula Ribas', 'Sandro Viana'];
  var AREAS = ['Orçamentos de montagem', 'Custos industriais', 'Engenharia de propostas', 'Suprimentos', 'Manutenção'];
  var MODERADORES = ['Sílvia Moraes', 'Otávio Rezende', 'Marina Queiroz', 'Rafael Bittencourt', 'Denise Tavares', 'Fernando Quintela'];
  var PATROCINIO = { nome: 'Editora Técnica Prumo', o_que: 'Paga o cachê de 2 moderações por mês', declarado: true };

  function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function brl(n) { return 'R$ ' + Math.round(n).toLocaleString('pt-BR'); }
  function pct(x) { return Math.round(x * 100) + '%'; }
  function quinta(off) { var d = new Date(); d.setHours(19, 0, 0, 0); var diff = (4 - d.getDay() + 7) % 7; if (diff === 0 && Date.now() > d.getTime()) diff = 7; d.setDate(d.getDate() + diff + off * 7); return d.getTime(); }
  function dataLonga(ts) { return new Date(ts).toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: 'short' }).replace('.', '') + ', 19h'; }
  function dataCurta(ts) { return new Date(ts).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }); }
  function mesNome(ts) { return new Date(ts).toLocaleDateString('pt-BR', { month: 'short', year: '2-digit' }).replace('.', ''); }

  function ler() { try { var raw = localStorage.getItem(KEY); if (raw) return JSON.parse(raw); } catch (x) { return memory; } return memory; }
  var ouvintes = [];
  function gravar(d) { memory = d; try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (x) {} ouvintes.forEach(function (fn) { fn(d); }); }
  function aoMudar(fn) { ouvintes.push(fn); window.addEventListener('storage', function (e) { if (e.key === KEY || e.key === null) fn(db()); }); }
  function db() { var d = ler(); if (!d || d.versao !== 1) { d = semear(); gravar(d); } return d; }

  function semear() {
    var r = mulberry(1190), d = { versao: 1, eu: 'm0', membros: [], encontros: [], entregas: [], pedidos: [] };
    MEMBROS.forEach(function (n, i) { d.membros.push({ id: 'm' + i, nome: n, area: AREAS[i % AREAS.length], desde: quinta(-16 + Math.floor(i / 3)) - 2 * DIA, ativo: true }); });
    d.membros[0].desde = quinta(-11) - 2 * DIA;
    var casosPassados = ['k12', 'k13'];
    var modIdx = [0, 1, 2, 3, 4, 5, 0, 2, 1, 3, 4, 5, 1, 0];
    for (var k = -14; k <= 2; k++) {
      var e = { id: 'e' + (k + 15), quando: quinta(k), caso: k < 0 ? casosPassados[(k + 14) % 2] : 'k14', mod: k < 0 ? MODERADORES[modIdx[k + 14]] : (k === 0 ? 'Marina Queiroz' : null), presentes: [], inscritos: [], pago: k < -2 };
      if (k === 0) e.caso = 'k14';
      if (k > 0) e.caso = null;
      d.encontros.push(e);
    }
    /* presença: membros novos vão ao primeiro encontro depois de entrar; ~70% voltam */
    d.membros.forEach(function (m, i) {
      var futuros = d.encontros.filter(function (e) { return e.quando > m.desde && e.quando < Date.now(); });
      if (!futuros.length) return;
      futuros[0].presentes.push(m.id);
      var volta = r() < 0.72 || i === 0 || MODERADORES.indexOf(m.nome) >= 0;
      if (volta) futuros.slice(1).forEach(function (e) { if (r() < 0.42 || MODERADORES.indexOf(m.nome) >= 0) e.presentes.push(m.id); });
    });
    d.encontros.forEach(function (e) { e.presentes = e.presentes.filter(function (id, j, a) { return a.indexOf(id) === j; }).slice(0, VAGAS); });
    var prox = proximo(d);
    for (var j = 1; j <= 11; j++) prox.inscritos.push('m' + j);
    return d;
  }
  function restaurar() { gravar(semear()); }

  function porId(arr, id) { return arr.filter(function (x) { return x.id === id; })[0]; }
  function proximo(d) { d = d || db(); return d.encontros.filter(function (e) { return e.quando > Date.now(); })[0]; }
  function caso(id) { return porId(CASOS, id); }
  function membro(id) { return porId(db().membros, id); }
  function eu() { var d = db(); return porId(d.membros, d.eu); }

  function inscrever(eid) {
    var d = db(), e = porId(d.encontros, eid);
    if (!e || e.quando < Date.now()) return { erro: 'Este encontro já aconteceu.' };
    if (e.inscritos.indexOf(d.eu) >= 0) return { erro: 'Seu nome já está na lista deste encontro.' };
    if (e.inscritos.length >= VAGAS) return { erro: 'A mesa está cheia (' + VAGAS + ' lugares). Entre na lista do próximo.' };
    e.inscritos.push(d.eu); gravar(d); return { ok: true, e: e };
  }
  function cancelar(eid) { var d = db(), e = porId(d.encontros, eid); e.inscritos = e.inscritos.filter(function (x) { return x !== d.eu; }); gravar(d); return e; }

  /* exercício: o membro marca o que entra no orçamento; compara com o gabarito da mesa */
  function entregar(casoId, marcados) {
    var c = caso(casoId);
    if (!marcados.length) return { erro: 'Marque o que entra no orçamento antes de entregar.' };
    var faltou = c.itens.filter(function (it) { return it[2] && marcados.indexOf(it[0]) < 0; });
    var sobrou = c.itens.filter(function (it) { return !it[2] && marcados.indexOf(it[0]) >= 0; });
    var certos = c.itens.filter(function (it) { return it[2]; }).length - faltou.length;
    var d = db(); d.entregas = d.entregas.filter(function (x) { return x.caso !== casoId; });
    var ent = { caso: casoId, ts: Date.now(), marcados: marcados.slice(), faltou: faltou.map(function (i) { return i[0]; }), sobrou: sobrou.map(function (i) { return i[0]; }), certos: certos, total: certos + faltou.length };
    d.entregas.push(ent); gravar(d);
    return { ok: true, ent: ent, faltou: faltou, sobrou: sobrou };
  }
  function refazer(casoId) { var d = db(); d.entregas = d.entregas.filter(function (x) { return x.caso !== casoId; }); gravar(d); }
  function entrega(casoId) { return db().entregas.filter(function (x) { return x.caso === casoId; })[0]; }
  function maisEsquecidos() {
    var t = [];
    CASOS.forEach(function (c) { c.itens.forEach(function (it) { if (it[2]) t.push({ caso: c, item: it[1], pct: it[3] }); }); });
    return t.sort(function (a, b) { return b.pct - a.pct; }).slice(0, 6);
  }

  /* rodízio de moderadores */
  function anteriorDe(d, e) { var i = d.encontros.indexOf(e); for (var j = i - 1; j >= 0; j--) if (d.encontros[j].mod) return d.encontros[j].mod; return null; }
  function contagem(d) {
    var c = {}; MODERADORES.forEach(function (m) { c[m] = 0; });
    d.encontros.forEach(function (e) { if (e.mod && c[e.mod] != null) c[e.mod]++; });
    return c;
  }
  function designar(eid, nome) {
    var d = db(), e = porId(d.encontros, eid);
    if (!e || e.quando < Date.now()) return { erro: 'Só encontros futuros recebem moderador.' };
    if (MODERADORES.indexOf(nome) < 0) return { erro: 'Escolha um moderador do rodízio.' };
    var ant = anteriorDe(d, e), i = d.encontros.indexOf(e), prox = d.encontros[i + 1];
    if (ant === nome || (prox && prox.mod === nome)) return { erro: nome + ' modera um encontro vizinho. O rodízio não deixa a mesma pessoa em duas semanas seguidas.' };
    e.mod = nome; gravar(d); return { ok: true, e: e };
  }
  function sortear(eid) {
    var d = db(), e = porId(d.encontros, eid), i = d.encontros.indexOf(e), c = contagem(d), ant = anteriorDe(d, e), prox = d.encontros[i + 1];
    var op = MODERADORES.filter(function (m) { return m !== ant && !(prox && prox.mod === m); }).sort(function (a, b) { return c[a] - c[b] || MODERADORES.indexOf(a) - MODERADORES.indexOf(b); });
    return designar(eid, op[0]);
  }
  function rodizio() {
    var d = db(), c = contagem(d), tot = Object.keys(c).reduce(function (s, k) { return s + c[k]; }, 0), max = Object.keys(c).sort(function (a, b) { return c[b] - c[a]; })[0];
    var pagar = d.encontros.filter(function (e) { return e.mod && e.quando < Date.now() && !e.pago; });
    return { contagem: c, total: tot, maior: max, maiorPct: tot ? c[max] / tot : 0, aPagar: pagar, valorAPagar: pagar.length * CACHE_MOD };
  }
  function pagar() { var d = db(), n = 0; d.encontros.forEach(function (e) { if (e.mod && e.quando < Date.now() && !e.pago) { e.pago = true; n++; } }); gravar(d); return n; }

  /* indicador: voltou ao segundo encontro */
  function retorno() {
    var d = db(), coortes = {}, ate = Date.now();
    d.membros.forEach(function (m) {
      var foi = d.encontros.filter(function (e) { return e.quando < ate && e.presentes.indexOf(m.id) >= 0; });
      if (!foi.length) return;
      var teveOutro = d.encontros.some(function (e) { return e.quando > foi[0].quando && e.quando < ate; });
      if (!teveOutro) return;
      var k = mesNome(foi[0].quando), c = coortes[k] || (coortes[k] = { mes: k, ts: foi[0].quando, novos: 0, voltaram: 0 });
      c.novos++; if (foi.length >= 2) c.voltaram++;
    });
    var lista = Object.keys(coortes).map(function (k) { return coortes[k]; }).sort(function (a, b) { return a.ts - b.ts; });
    var n = lista.reduce(function (s, c) { return s + c.novos; }, 0), v = lista.reduce(function (s, c) { return s + c.voltaram; }, 0);
    return { coortes: lista, novos: n, voltaram: v, taxa: n ? v / n : 0 };
  }
  function presencaMedia() { var d = db(), ps = d.encontros.filter(function (e) { return e.quando < Date.now(); }); return ps.reduce(function (s, e) { return s + e.presentes.length; }, 0) / Math.max(1, ps.length); }

  function entrar(x) {
    var e = [];
    if (String(x.nome || '').trim().length < 3) e.push({ campo: 'nome', msg: 'Escreva seu nome.' });
    if (!x.area) e.push({ campo: 'area', msg: 'Escolha a sua área.' });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(x.email || '').trim())) e.push({ campo: 'email', msg: 'Confira o e-mail.' });
    if (!x.aceite) e.push({ campo: 'aceite', msg: 'Precisamos do seu aceite às regras da mesa.' });
    if (e.length) return { erros: e };
    var d = db(), p = { id: 'ME-' + (701 + d.pedidos.length), ts: Date.now(), nome: String(x.nome).trim(), area: x.area, email: String(x.email).trim() };
    d.pedidos.unshift(p); gravar(d);
    return { ok: true, p: p, encontro: proximo(d) };
  }

  window.MESA = { KEY: KEY, VAGAS: VAGAS, CACHE_MOD: CACHE_MOD, CASOS: CASOS, AREAS: AREAS, MODERADORES: MODERADORES, PATROCINIO: PATROCINIO,
    brl: brl, pct: pct, dataLonga: dataLonga, dataCurta: dataCurta, db: db, aoMudar: aoMudar, restaurar: restaurar, proximo: proximo, caso: caso, membro: membro, eu: eu,
    inscrever: inscrever, cancelar: cancelar, entregar: entregar, entrega: entrega, refazer: refazer, maisEsquecidos: maisEsquecidos, designar: designar, sortear: sortear, rodizio: rodizio, pagar: pagar,
    retorno: retorno, presencaMedia: presencaMedia, entrar: entrar };
})();
