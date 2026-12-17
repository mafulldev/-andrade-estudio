/* FAROL Energia Solar: calculadora para galpões, leads e visitas técnicas.
   Demonstração: empresas, contatos e números de premissa fictícios. Tudo fica no navegador.
   Os resultados são estimativas com faixa, nunca garantia: a proposta sai só depois da visita técnica. */
(function () {
  'use strict';
  var KEY = 'farol-energia:v1';
  var memory = null;
  var DIA = 864e5;

  var CIDADES = ['Sumaré', 'Hortolândia', 'Nova Odessa', 'Americana', 'Santa Bárbara d\'Oeste', 'Paulínia', 'Monte Mor', 'Campinas'];
  var TELHADOS = {
    metalico: { nome: 'Telha metálica', extra: 0, nota: 'Fixação direta na terça; a mais comum em galpão.' },
    fibro: { nome: 'Fibrocimento', extra: .06, nota: 'Pede avaliação da estrutura na visita; estrutura de apoio custa mais.' },
    laje: { nome: 'Laje', extra: .1, nota: 'Estrutura com inclinação; mais material.' },
    solo: { nome: 'Solo (terreno ao lado)', extra: .14, nota: 'Estrutura própria e cerca; precisa de terreno livre.' }
  };
  /* premissas técnicas (fixas nesta demonstração) */
  var P = {
    hsp: 4.9,            /* horas de sol pleno, média anual da região de Campinas */
    prMin: .75, prMax: .82, /* desempenho do sistema (perdas de calor, cabos, inversor, sujeira) */
    painelWp: 580, painelM2: 2.6, aproveitamento: .72, /* área útil do telhado */
    minimoKwh: 100,      /* custo de disponibilidade, ligação trifásica */
    fioBMin: .15, fioBMax: .28, /* parcela da energia compensada que ainda paga uso da rede */
    custoKwpMin: 3800, custoKwpMax: 4800,
    degradacao: .005
  };

  /* ---------- cálculo (puro) ---------- */
  function calcular(e, tarifa) {
    var t = tarifa.valor;
    var consumo = e.modo === 'conta' ? Math.round(e.conta / t) : Math.round(e.consumo);
    var alvo = Math.max(0, consumo - P.minimoKwh) * (e.cobertura || 1);
    var kwpIdeal = alvo / (P.hsp * 30 * ((P.prMin + P.prMax) / 2));
    var tel = TELHADOS[e.telhado] || TELHADOS.metalico;
    var cabePaineis = Math.floor(e.area * P.aproveitamento / P.painelM2);
    var paineisIdeal = Math.ceil(kwpIdeal * 1000 / P.painelWp);
    var paineis = Math.max(0, Math.min(paineisIdeal, cabePaineis));
    var kwp = paineis * P.painelWp / 1000;
    var limitadoArea = paineisIdeal > cabePaineis;
    function geracao(pr) { return kwp * P.hsp * 30 * pr; }
    var gerMin = geracao(P.prMin), gerMax = geracao(P.prMax);
    var cobreMin = consumo ? Math.min(1, gerMin / consumo) : 0, cobreMax = consumo ? Math.min(1, gerMax / consumo) : 0;
    /* economia: energia compensada × tarifa, menos a parcela de uso da rede (fio B) */
    var ecoMin = Math.min(gerMin, consumo - P.minimoKwh) * t * (1 - P.fioBMax);
    var ecoMax = Math.min(gerMax, consumo - P.minimoKwh) * t * (1 - P.fioBMin);
    var invMin = kwp * P.custoKwpMin * (1 + tel.extra), invMax = kwp * P.custoKwpMax * (1 + tel.extra);
    var pbMin = ecoMax > 0 ? invMin / (ecoMax * 12) : 0, pbMax = ecoMin > 0 ? invMax / (ecoMin * 12) : 0;
    var memoria = [
      ['Consumo considerado', e.modo === 'conta' ? 'R$ ' + num(e.conta) + ' ÷ R$ ' + t.toFixed(2).replace('.', ',') + '/kWh = ' + num(consumo) + ' kWh/mês' : num(consumo) + ' kWh/mês informados'],
      ['Energia a compensar', '(' + num(consumo) + ' − ' + P.minimoKwh + ' kWh do custo mínimo) × ' + Math.round((e.cobertura || 1) * 100) + '% = ' + num(Math.round(alvo)) + ' kWh/mês'],
      ['Potência ideal', num(Math.round(alvo)) + ' ÷ (' + String(P.hsp).replace('.', ',') + ' h de sol × 30 dias × ' + String((P.prMin + P.prMax) / 2).replace('.', ',') + ' de desempenho) = ' + dec(kwpIdeal) + ' kWp'],
      ['Painéis', 'Ideal: ' + paineisIdeal + ' × ' + P.painelWp + ' Wp. Cabem no telhado: ' + cabePaineis + ' (' + num(e.area) + ' m² × ' + Math.round(P.aproveitamento * 100) + '% de área útil ÷ ' + String(P.painelM2).replace('.', ',') + ' m²). Usados: ' + paineis],
      ['Geração mensal', dec(kwp) + ' kWp × ' + String(P.hsp).replace('.', ',') + ' × 30 × de ' + String(P.prMin).replace('.', ',') + ' a ' + String(P.prMax).replace('.', ',') + ' = ' + num(Math.round(gerMin)) + ' a ' + num(Math.round(gerMax)) + ' kWh'],
      ['Economia mensal', 'Energia compensada × R$ ' + t.toFixed(2).replace('.', ',') + ', menos de ' + Math.round(P.fioBMin * 100) + '% a ' + Math.round(P.fioBMax * 100) + '% de uso da rede = ' + brl(ecoMin) + ' a ' + brl(ecoMax)],
      ['Investimento', dec(kwp) + ' kWp × R$ ' + num(P.custoKwpMin) + ' a ' + num(P.custoKwpMax) + '/kWp' + (tel.extra ? ' + ' + Math.round(tel.extra * 100) + '% de estrutura (' + tel.nome.toLowerCase() + ')' : '') + ' = ' + brl(invMin) + ' a ' + brl(invMax)],
      ['Retorno', 'Investimento ÷ economia anual = ' + dec(pbMin) + ' a ' + dec(pbMax) + ' anos']
    ];
    return { consumo: consumo, kwpIdeal: kwpIdeal, kwp: kwp, paineis: paineis, paineisIdeal: paineisIdeal, cabePaineis: cabePaineis, limitadoArea: limitadoArea,
      areaUsada: Math.round(paineis * P.painelM2 / P.aproveitamento), gerMin: gerMin, gerMax: gerMax, cobreMin: cobreMin, cobreMax: cobreMax,
      ecoMin: ecoMin, ecoMax: ecoMax, invMin: invMin, invMax: invMax, pbMin: pbMin, pbMax: pbMax, telhado: tel, memoria: memoria, tarifa: tarifa };
  }
  function cenarios(e, tarifa) {
    return [.7, 1].map(function (c) { var x = {}; for (var k in e) x[k] = e[k]; x.cobertura = c; return { cobertura: c, r: calcular(x, tarifa) }; });
  }
  /* qualificação por regra: o motivo fica escrito para a equipe e para o cliente */
  function qualificar(e, r) {
    var mot = [];
    if (r.consumo < 1000) mot.push('Consumo abaixo de 1.000 kWh/mês: a FAROL atende galpões a partir dessa faixa.');
    if (CIDADES.indexOf(e.cidade) < 0) mot.push('Cidade fora da região atendida pela equipe de instalação.');
    if (r.cobreMin < .6) mot.push('O telhado comporta menos de 60% do consumo.');
    return { elegivel: !mot.length, motivos: mot };
  }

  /* ---------- formatação ---------- */
  function num(n) { return Math.round(n).toLocaleString('pt-BR'); }
  function dec(n) { return n.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }); }
  function brl(n) { return 'R$ ' + Math.round(n).toLocaleString('pt-BR'); }
  function dataBr(ts) { return new Date(ts).toLocaleDateString('pt-BR'); }
  function diasDesde(ts) { return Math.floor((Date.now() - ts) / DIA); }

  /* ---------- armazenamento ---------- */
  function ler() { try { var raw = localStorage.getItem(KEY); if (raw) return JSON.parse(raw); } catch (x) { if (memory) return memory; } return null; }
  var ouvintes = [];
  function gravar(d) { memory = d; try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (x) {} ouvintes.forEach(function (fn) { fn(d); }); }
  function aoMudar(fn) { ouvintes.push(fn); window.addEventListener('storage', function (ev) { if (ev.key === KEY || ev.key === null) fn(db()); }); }
  function db() { var d = ler(); if (!d || d.versao !== 1) { d = semear(); gravar(d); } return d; }

  function salvarSimulacao(e) { var d = db(); d.ultima = e; gravar(d); }
  function criarLead(dados, e) {
    var d = db(), r = calcular(e, d.tarifa), q = qualificar(e, r);
    var lead = { id: 'FL-' + (2100 + d.leads.length + 1), criado: Date.now(), nome: dados.nome, empresa: dados.empresa, email: dados.email, whats: dados.whats,
      cidade: e.cidade, entrada: e, kwp: r.kwp, consumo: r.consumo, ecoMin: r.ecoMin, ecoMax: r.ecoMax, elegivel: q.elegivel, motivos: q.motivos,
      status: 'novo', visita: null, hist: [{ ts: Date.now(), txt: 'Simulação enviada pelo site (' + dec(r.kwp) + ' kWp)' }] };
    d.leads.unshift(lead); gravar(d); return lead;
  }
  function atualizarLead(id, mud, nota) {
    var d = db(), l = d.leads.filter(function (x) { return x.id === id; })[0]; if (!l) return null;
    for (var k in mud) if (Object.prototype.hasOwnProperty.call(mud, k)) l[k] = mud[k];
    if (nota) l.hist.push({ ts: Date.now(), txt: nota });
    gravar(d); return l;
  }
  function agendarVisita(id, dia, hora) {
    var d = db();
    var ocupado = d.leads.some(function (l) { return l.id !== id && l.visita && l.visita.dia === dia && l.visita.hora === hora && l.status === 'visita'; });
    if (ocupado) return { erro: 'ocupado' };
    return atualizarLead(id, { status: 'visita', visita: { dia: dia, hora: hora } }, 'Visita técnica marcada para ' + dia.split('-').reverse().join('/') + ' às ' + hora);
  }
  function salvarTarifa(valor, ref) { var d = db(); d.tarifa = { valor: valor, ref: ref }; d.tarifaHist.unshift({ valor: valor, ref: ref, ts: Date.now() }); gravar(d); }
  function proporcaoVisitas(d) {
    var v = d.leads.filter(function (l) { return l.visita; });
    return { total: v.length, elegiveis: v.filter(function (l) { return l.elegivel; }).length };
  }

  function semear() {
    var agora = Date.now();
    var tarifa = { valor: .98, ref: agora - 118 * DIA };
    var d = { versao: 1, tarifa: tarifa, tarifaHist: [{ valor: .98, ref: tarifa.ref, ts: tarifa.ref + DIA }, { valor: .93, ref: agora - 300 * DIA, ts: agora - 299 * DIA }], ultima: null, leads: [] };
    var base = [
      ['Rogério Tanaka', 'Tanaka Usinagem', 'Sumaré', { modo: 'consumo', consumo: 6800, area: 1400, telhado: 'metalico' }, 'visita', 2, [5, '08:30']],
      ['Lúcia Ferraz', 'Frio Bom Câmaras', 'Hortolândia', { modo: 'conta', conta: 14200, area: 900, telhado: 'metalico' }, 'proposta', 9, [-4, '10:30']],
      ['Paulo Rezende', 'Rezende Embalagens', 'Americana', { modo: 'consumo', consumo: 3900, area: 380, telhado: 'fibro' }, 'novo', .3, null],
      ['Sandra Moura', 'Ateliê Moura', 'Nova Odessa', { modo: 'conta', conta: 640, area: 120, telhado: 'laje' }, 'novo', 1, null],
      ['Igor Batista', 'Batista Logística', 'Jundiaí', { modo: 'consumo', consumo: 5200, area: 2200, telhado: 'metalico' }, 'perdido', 14, null],
      ['Helena Prado', 'Prado Plásticos', 'Monte Mor', { modo: 'consumo', consumo: 8400, area: 1100, telhado: 'fibro' }, 'visita', 4, [2, '14:00']],
      ['Caio Nunes', 'Nunes Gráfica', 'Paulínia', { modo: 'consumo', consumo: 1200, area: 40, telhado: 'laje' }, 'visita', 6, [1, '16:00']]
    ];
    base.forEach(function (b, i) {
      var e = b[3]; e.cidade = b[2]; e.cobertura = 1;
      var r = calcular(e, tarifa), q = qualificar(e, r), ts = agora - b[5] * DIA;
      var vis = null;
      if (b[6]) { var dv = new Date(agora + b[6][0] * DIA); vis = { dia: dv.toISOString().slice(0, 10), hora: b[6][1] }; }
      var l = { id: 'FL-' + (2101 + i), criado: ts, nome: b[0], empresa: b[1], email: b[0].split(' ')[0].toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '') + '@' + b[1].split(' ')[0].toLowerCase() + '.example', whats: 'final ' + (4100 + i * 137),
        cidade: b[2], entrada: e, kwp: r.kwp, consumo: r.consumo, ecoMin: r.ecoMin, ecoMax: r.ecoMax, elegivel: q.elegivel, motivos: q.motivos,
        status: b[4], visita: vis, hist: [{ ts: ts, txt: 'Simulação enviada pelo site (' + dec(r.kwp) + ' kWp)' }] };
      if (vis) l.hist.push({ ts: ts + 3 * 36e5, txt: 'Visita técnica marcada para ' + vis.dia.split('-').reverse().join('/') + ' às ' + vis.hora });
      if (b[4] === 'proposta') l.hist.push({ ts: ts + 6 * DIA, txt: 'Visita feita; proposta enviada' });
      if (b[4] === 'perdido') l.hist.push({ ts: ts + DIA, txt: 'Fora da região: indicado parceiro local' });
      d.leads.push(l);
    });
    d.leads.sort(function (a, b) { return b.criado - a.criado; });
    return d;
  }
  function restaurar() { gravar(semear()); }

  window.FAROL = { KEY: KEY, CIDADES: CIDADES, TELHADOS: TELHADOS, P: P, calcular: calcular, cenarios: cenarios, qualificar: qualificar,
    num: num, dec: dec, brl: brl, dataBr: dataBr, diasDesde: diasDesde, db: db, aoMudar: aoMudar, salvarSimulacao: salvarSimulacao,
    criarLead: criarLead, atualizarLead: atualizarLead, agendarVisita: agendarVisita, salvarTarifa: salvarTarifa, proporcaoVisitas: proporcaoVisitas, restaurar: restaurar };
})();
