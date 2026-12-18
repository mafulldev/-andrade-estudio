/* PÁTIO: indicadores de tempo parado para redes de oficinas de frota.
   Cada ordem de serviço é dividida em diagnóstico, espera por peça, espera por mão de obra e execução.
   A rede compara unidades sem expor clientes (placa vira código), só quando a unidade tem base mínima
   comparável no mês, e mede as horas improdutivas recuperadas desde a adoção.
   Demonstração: rede, unidades e ordens de serviço fictícias. */
(function () {
  'use strict';
  var KEY = 'patio-indicadores:v1';
  var DIA = 864e5;
  var BASE_MIN = 30;
  var memory = null;

  var UNIDADES = [
    { id: 'cps', nome: 'Campinas', end: 'Rodovia Anhanguera, Jardim Santa Mônica' },
    { id: 'sum', nome: 'Sumaré', end: 'Avenida Rebouças, Jardim Nova Veneza' },
    { id: 'lim', nome: 'Limeira', end: 'Avenida Major José Levy Sobrinho, Vila Cidade Jardim' },
    { id: 'jun', nome: 'Jundiaí', end: 'Avenida Antônio Frederico Ozanam, Vila Rio Branco' },
    { id: 'pir', nome: 'Piracicaba', end: 'Avenida Dois Córregos, Vila Rezende' }
  ];
  var TIPOS = { freio: 'Freios', motor: 'Motor', suspensao: 'Suspensão', eletrica: 'Elétrica', revisao: 'Revisão preventiva' };
  var ADOCAO = 3; /* meses 0 a 2 antes do PÁTIO, 3 a 5 depois */

  function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function hash(s) { var h = 5381; for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0; return h.toString(16).toUpperCase().slice(-4); }
  function anon(placa) { return 'Veículo ' + hash(String(placa).toUpperCase().replace(/[^A-Z0-9]/g, '')); }
  function h1(n) { return Number(n).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }); }
  function int(n) { return Math.round(n).toLocaleString('pt-BR'); }
  function mesNome(ts) { return new Date(ts).toLocaleDateString('pt-BR', { month: 'short', year: '2-digit' }).replace('.', ''); }
  function inicioMes(off) { var d = new Date(); d.setDate(1); d.setHours(0, 0, 0, 0); d.setMonth(d.getMonth() - off); return d.getTime(); }

  /* ---------- armazenamento ---------- */
  function ler() { try { var raw = localStorage.getItem(KEY); if (raw) return JSON.parse(raw); } catch (x) { return memory; } return memory; }
  var ouvintes = [];
  function gravar(d) { memory = d; try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (x) {} ouvintes.forEach(function (fn) { fn(d); }); }
  function aoMudar(fn) { ouvintes.push(fn); window.addEventListener('storage', function (e) { if (e.key === KEY || e.key === null) fn(db()); }); }
  function db() { var d = ler(); if (!d || d.versao !== 1) { d = semear(); gravar(d); } return d; }

  /* perfil de cada unidade: OS por mês e médias de espera antes e depois */
  var PERFIL = {
    cps: { os: [52, 55, 58, 54, 57, 60], peca: [14, 9.5], mo: [6, 4] },
    sum: { os: [41, 44, 40, 43, 46, 45], peca: [26, 23], mo: [5, 4.6] },
    lim: { os: [22, 19, 24, 21, 26, 18], peca: [12, 10], mo: [7, 6] },
    jun: { os: [38, 36, 40, 39, 42, 44], peca: [12, 10.5], mo: [12, 5.5] },
    pir: { os: [33, 35, 31, 34, 36, 38], peca: [10, 8.5], mo: [4, 3.6] }
  };
  function semear() {
    var r = mulberry(20261218), d = { versao: 1, os: [], seq: 41000, importacoes: [], pedidos: [] }, tipos = Object.keys(TIPOS);
    for (var m = 0; m < 6; m++) {
      var ini = inicioMes(5 - m), fim = m === 5 ? Date.now() : inicioMes(4 - m);
      UNIDADES.forEach(function (u) {
        var p = PERFIL[u.id], depois = m >= ADOCAO ? 1 : 0;
        for (var k = 0; k < p.os[m]; k++) {
          var tp = tipos[Math.floor(r() * tipos.length)], fator = tp === 'revisao' ? 0.4 : tp === 'motor' ? 1.5 : 1;
          var peca = Math.max(0, p.peca[depois] * fator * (0.4 + r() * 1.2)), mo = Math.max(0, p.mo[depois] * (0.3 + r() * 1.4));
          if (tp === 'revisao' && r() < 0.6) peca = 0;
          d.seq++;
          d.os.push({ id: 'OS-' + d.seq, un: u.id, tipo: tp, entrada: ini + r() * (fim - ini) * 0.95, diag: +(0.5 + r() * 2.5).toFixed(1), peca: +peca.toFixed(1), mo: +mo.toFixed(1), exec: +((2 + r() * 6) * fator).toFixed(1), veiculo: anon('ABC' + Math.floor(r() * 9000 + 1000)) });
        }
      });
    }
    return d;
  }
  function restaurar() { gravar(semear()); }

  function improd(o) { return o.peca + o.mo; }
  function total(o) { return o.diag + o.peca + o.mo + o.exec; }
  function media(arr, fn) { return arr.length ? arr.reduce(function (s, x) { return s + fn(x); }, 0) / arr.length : 0; }
  function mediana(arr, fn) { if (!arr.length) return 0; var v = arr.map(fn).sort(function (a, b) { return a - b; }), m = Math.floor(v.length / 2); return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2; }
  function mesDe(ts) { for (var m = 0; m < 6; m++) { if (ts >= inicioMes(5 - m) && (m === 5 || ts < inicioMes(4 - m))) return m; } return -1; }

  /* painel do mês: só compara unidades com base mínima */
  function painel(mes) {
    var d = db(); if (mes == null) mes = 5;
    var linhas = UNIDADES.map(function (u) {
      var os = d.os.filter(function (o) { return o.un === u.id && mesDe(o.entrada) === mes; });
      return { u: u, n: os.length, base: os.length >= BASE_MIN, parado: mediana(os, total), peca: media(os, function (o) { return o.peca; }), mo: media(os, function (o) { return o.mo; }), diag: media(os, function (o) { return o.diag; }), exec: media(os, function (o) { return o.exec; }) };
    });
    var comp = linhas.filter(function (l) { return l.base; }), rede = { peca: media(comp, function (l) { return l.peca; }), mo: media(comp, function (l) { return l.mo; }), parado: mediana(comp, function (l) { return l.parado; }) };
    linhas.forEach(function (l) {
      l.desvio = l.base && rede.parado ? (l.parado - rede.parado) / rede.parado : null;
      l.causa = !l.base ? null : (l.peca - rede.peca) > (l.mo - rede.mo) ? 'peca' : 'mo';
      l.alerta = l.desvio != null && l.desvio > 0.15;
    });
    return { mes: mes, linhas: linhas, rede: rede, comparaveis: comp.length };
  }
  /* indicador: horas improdutivas recuperadas desde a adoção */
  function recuperadas() {
    var d = db();
    var por = UNIDADES.map(function (u) {
      var antes = d.os.filter(function (o) { return o.un === u.id && mesDe(o.entrada) >= 0 && mesDe(o.entrada) < ADOCAO; }), dep = d.os.filter(function (o) { return o.un === u.id && mesDe(o.entrada) >= ADOCAO; });
      var base = antes.length / ADOCAO >= BASE_MIN && dep.length / (6 - ADOCAO) >= BASE_MIN;
      var a = media(antes, improd), b = media(dep, improd);
      return { u: u, base: base, antes: a, depois: b, os: dep.length, horas: base ? Math.max(0, (a - b) * dep.length) : 0, pecaA: media(antes, function (o) { return o.peca; }), pecaD: media(dep, function (o) { return o.peca; }), moA: media(antes, function (o) { return o.mo; }), moD: media(dep, function (o) { return o.mo; }) };
    });
    return { por: por, horas: por.reduce(function (s, x) { return s + x.horas; }, 0) };
  }
  function coortes() {
    var d = db();
    return { meses: [0, 1, 2, 3, 4, 5].map(function (m) { return mesNome(inicioMes(5 - m)); }), linhas: UNIDADES.map(function (u) {
      return { u: u, cel: [0, 1, 2, 3, 4, 5].map(function (m) { var os = d.os.filter(function (o) { return o.un === u.id && mesDe(o.entrada) === m; }); return { n: os.length, v: media(os, improd), base: os.length >= BASE_MIN }; }) };
    }) };
  }

  /* ---------- CSV ---------- */
  var COLS = ['os', 'unidade', 'tipo', 'entrada', 'diagnostico_h', 'espera_peca_h', 'espera_mo_h', 'execucao_h', 'placa'];
  function num(s) { s = String(s || '').trim().replace(',', '.'); return /^\d+(\.\d+)?$/.test(s) ? +s : NaN; }
  function lerData(s) { var m = String(s || '').trim().match(/^(\d{2})\/(\d{2})\/(\d{4})$/); if (!m) return NaN; var t = new Date(+m[3], +m[2] - 1, +m[1], 12).getTime(); return new Date(t).getDate() === +m[1] ? t : NaN; }
  function previaCsv(txt) {
    var ls = String(txt || '').replace(/\r/g, '').split('\n').filter(function (x) { return x.trim(); });
    if (ls.length < 2) return { erro: 'Cole a planilha com a linha de títulos e pelo menos uma ordem de serviço.' };
    var sep = ls[0].indexOf(';') >= 0 ? ';' : ',', cab = ls[0].split(sep).map(function (c) { return c.trim().toLowerCase(); });
    var falta = COLS.filter(function (c) { return c !== 'placa' && cab.indexOf(c) < 0; });
    if (falta.length) return { erro: 'Faltam colunas: ' + falta.join(', ') + '.' };
    var d = db(), ids = {}; d.os.forEach(function (o) { ids[o.id] = 1; });
    var uns = {}; UNIDADES.forEach(function (u) { uns[u.nome.toLowerCase()] = u.id; uns[u.id] = u.id; });
    var linhas = ls.slice(1).map(function (l, i) {
      var p = l.split(sep), o = {}; cab.forEach(function (c, j) { o[c] = (p[j] || '').trim(); });
      var erros = [], un = uns[(o.unidade || '').toLowerCase()], ent = lerData(o.entrada), tp = (o.tipo || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      var t = Object.keys(TIPOS).filter(function (k) { return k === tp || TIPOS[k].toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '') === tp; })[0];
      if (!o.os) erros.push('sem número de OS'); else if (ids[o.os]) erros.push('OS já importada');
      if (!un) erros.push('unidade "' + (o.unidade || 'vazia') + '" desconhecida');
      if (!t) erros.push('tipo "' + (o.tipo || 'vazio') + '" desconhecido');
      if (isNaN(ent)) erros.push('data "' + (o.entrada || 'vazia') + '" inválida'); else if (ent > Date.now()) erros.push('data no futuro');
      var hs = ['diagnostico_h', 'espera_peca_h', 'espera_mo_h', 'execucao_h'].map(function (c) { return num(o[c]); });
      if (hs.some(isNaN)) erros.push('horas ilegíveis');
      if (!erros.length && o.os) ids[o.os] = 1;
      return { n: i + 2, os: o.os, erros: erros, reg: erros.length ? null : { id: o.os, un: un, tipo: t, entrada: ent, diag: hs[0], peca: hs[1], mo: hs[2], exec: hs[3], veiculo: o.placa ? anon(o.placa) : 'Veículo sem placa' }, placa: o.placa };
    });
    return { linhas: linhas, ok: linhas.filter(function (l) { return l.reg; }).length };
  }
  function importar(prev, origem) {
    var d = db(), regs = prev.linhas.filter(function (l) { return l.reg; }).map(function (l) { return l.reg; });
    regs.forEach(function (r) { d.os.push(r); });
    d.importacoes.unshift({ ts: Date.now(), origem: origem || 'CSV colado', ok: regs.length, rejeitadas: prev.linhas.length - regs.length });
    gravar(d); return regs.length;
  }
  var CSV_EXEMPLO = ['os;unidade;tipo;entrada;diagnostico_h;espera_peca_h;espera_mo_h;execucao_h;placa',
    'OS-90001;Limeira;freios;DATA1;1,5;8;3;4;FRT2B41', 'OS-90002;Limeira;motor;DATA2;2;20,5;6;9;FRT7C12', 'OS-90003;Limeira;revisão preventiva;DATA1;0,5;0;2;3;GHT1A90',
    'OS-90004;Limeira;elétrica;DATA2;1;4;1,5;2,5;', 'OS-90005;Lime;freios;DATA1;1;6;2;3;JKL4D21', 'OS-90006;Limeira;suspensão;31/02/2026;1;9;2;5;KLM9E33', 'OS-41010;Campinas;freios;DATA1;1;5;2;3;MNP3F11'].join('\n');
  function csvExemplo() { var a = new Date(Date.now() - 2 * DIA), b = new Date(Date.now() - DIA); function f(x) { return ('0' + x.getDate()).slice(-2) + '/' + ('0' + (x.getMonth() + 1)).slice(-2) + '/' + x.getFullYear(); } return CSV_EXEMPLO.replace(/DATA1/g, f(a)).replace(/DATA2/g, f(b)); }

  function relatorio(anonimo) {
    var p = painel(), r = recuperadas(), LETRAS = 'ABCDE';
    var nome = function (u, i) { return anonimo ? 'Unidade ' + LETRAS[i] : u.nome; };
    var t = ['Rede Via Pesada · tempo parado em ' + mesNome(inicioMes(0)), 'Unidades comparáveis (' + BASE_MIN + ' OS ou mais no mês): ' + p.comparaveis + ' de ' + UNIDADES.length, ''];
    p.linhas.forEach(function (l, i) { t.push(nome(l.u, i) + ': ' + (l.base ? 'mediana ' + h1(l.parado) + ' h parado, espera por peça ' + h1(l.peca) + ' h, por mão de obra ' + h1(l.mo) + ' h' + (l.alerta ? ' · ACIMA DA REDE (' + Math.round(l.desvio * 100) + '%, causa: ' + (l.causa === 'peca' ? 'peça' : 'mão de obra') + ')' : '') : 'fora da comparação, ' + l.n + ' OS no mês')); });
    t.push('', 'Horas improdutivas recuperadas desde a adoção: ' + int(r.horas) + ' h');
    t.push('Clientes e placas não aparecem neste relatório.');
    return t.join('\n');
  }
  function pedirTeste(x) { var d = db(); var p = { id: 'PT-' + (301 + d.pedidos.length), ts: Date.now(), rede: x.rede, unidades: x.unidades, email: x.email }; d.pedidos.unshift(p); gravar(d); return p; }

  window.PATIO = { KEY: KEY, BASE_MIN: BASE_MIN, UNIDADES: UNIDADES, TIPOS: TIPOS, ADOCAO: ADOCAO, h1: h1, int: int, db: db, aoMudar: aoMudar, painel: painel, recuperadas: recuperadas, coortes: coortes,
    previaCsv: previaCsv, importar: importar, csvExemplo: csvExemplo, relatorio: relatorio, restaurar: restaurar, pedirTeste: pedirTeste, anon: anon, mesNome: mesNome, inicioMes: inicioMes };
})();
