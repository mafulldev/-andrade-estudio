/* ALÍSIO Climatização: dados, regras e armazenamento (site e painel).
   Demonstração: empresas, pedidos e valores fictícios. Tudo fica no navegador. */
(function () {
  'use strict';
  var KEY = 'alisio-clima:v1';
  var memory = null;

  var SERVICOS = [
    { id: 'instalacao', nome: 'Instalação', desc: 'Split, piso-teto ou cassete, com suporte, dreno e teste de vazamento.', unidade: 'por aparelho' },
    { id: 'preventiva', nome: 'Manutenção preventiva', desc: 'Limpeza de filtros e serpentina, medição de gás e de corrente.', unidade: 'por aparelho' },
    { id: 'reparo', nome: 'Reparo', desc: 'Não gela, pinga, faz barulho ou desarma o disjuntor.', unidade: 'por aparelho' },
    { id: 'higienizacao', nome: 'Higienização completa', desc: 'Desmontagem, lavagem e bactericida, sem molhar o ambiente.', unidade: 'por aparelho' }
  ];
  var BASE = { instalacao: [450, 650], preventiva: [180, 260], reparo: [250, 900], higienizacao: [220, 320] };
  var CAPACIDADES = [
    { id: 'ate12', nome: 'Até 12 mil BTUs', f: 1 },
    { id: '18a24', nome: '18 a 24 mil BTUs', f: 1.35 },
    { id: '30mais', nome: '30 mil BTUs ou mais', f: 1.9 },
    { id: 'naosei', nome: 'Não sei', f: 1.35 }
  ];
  var LOCAIS = ['Loja', 'Escritório', 'Restaurante ou bar', 'Clínica ou consultório', 'Academia', 'Galpão ou indústria', 'Outro'];
  var URGENCIAS = [
    { id: 'parado', nome: 'Parado agora', desc: 'Visita em até 1 dia útil, com taxa de urgência de R$ 120.', dias: 1, taxa: 120 },
    { id: 'semana', nome: 'Nesta semana', desc: 'Visita em até 5 dias úteis.', dias: 5, taxa: 0 },
    { id: 'planejado', nome: 'Com calma', desc: 'Qualquer data nos próximos 10 dias úteis.', dias: 10, taxa: 0 }
  ];
  var AREAS = [
    { id: 'norte', equipe: 'Equipe Norte', cidades: 'Sumaré, Hortolândia e Nova Odessa', faixas: [[13170, 13189], [13380, 13389]] },
    { id: 'sul', equipe: 'Equipe Sul', cidades: 'Campinas', faixas: [[13000, 13139]] }
  ];
  var TURNOS = [{ id: 'manha', nome: 'Manhã', horas: '8h às 12h' }, { id: 'tarde', nome: 'Tarde', horas: '13h às 17h' }];
  var CAP_TURNO = 2;
  var STATUS = [
    { id: 'novo', nome: 'Novos', curto: 'Novo' },
    { id: 'revisao', nome: 'Em revisão', curto: 'Revisão' },
    { id: 'visita', nome: 'Visita confirmada', curto: 'Visita' },
    { id: 'proposta', nome: 'Proposta enviada', curto: 'Proposta' },
    { id: 'fechado', nome: 'Fechados', curto: 'Fechado' },
    { id: 'perdido', nome: 'Perdidos', curto: 'Perdido' }
  ];
  var ORIGENS = ['Google', 'Indicação', 'Instagram', 'Já é cliente'];
  var MOTIVOS = ['Preço', 'Fora da área', 'Fechou com outra empresa', 'Desistiu do serviço', 'Sem resposta'];

  function byId(list, id) { for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i]; return null; }

  /* ---------- CEP e área ---------- */
  function soDigitos(s) { return String(s || '').replace(/\D/g, ''); }
  function cepValido(cep) { return soDigitos(cep).length === 8; }
  function areaDoCep(cep) {
    var d = soDigitos(cep);
    if (d.length !== 8) return null;
    var p = parseInt(d.slice(0, 5), 10);
    for (var i = 0; i < AREAS.length; i++) {
      var f = AREAS[i].faixas;
      for (var j = 0; j < f.length; j++) if (p >= f[j][0] && p <= f[j][1]) return AREAS[i];
    }
    return null;
  }
  function formatarCep(v) { var d = soDigitos(v).slice(0, 8); return d.length > 5 ? d.slice(0, 5) + '-' + d.slice(5) : d; }

  /* ---------- estimativa ---------- */
  function arred(n) { return Math.round(n / 10) * 10; }
  function estimar(p) {
    var b = BASE[p.servico]; if (!b) return null;
    var cap = byId(CAPACIDADES, p.capacidade) || CAPACIDADES[0];
    var q = Math.max(1, p.qtd || 1);
    var desconto = q >= 5 ? 0.9 : 1;
    var urg = byId(URGENCIAS, p.urgencia);
    var taxa = urg ? urg.taxa : 0;
    var min = b[0] * cap.f * q * desconto + taxa;
    var max = b[1] * cap.f * q * desconto + taxa;
    if (p.servico === 'reparo') { min = b[0] * cap.f + (q - 1) * 120 + taxa; max = b[1] * cap.f + (q - 1) * 380 + taxa; }
    return { min: arred(min), max: arred(max), desconto: desconto < 1, taxa: taxa };
  }
  function aPartirDe(servico) { return BASE[servico][0]; }
  function brl(n) { return 'R$ ' + Math.round(n).toLocaleString('pt-BR'); }

  /* ---------- datas ---------- */
  var DIAS = ['dom.', 'seg.', 'ter.', 'qua.', 'qui.', 'sex.', 'sáb.'];
  function iso(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function deIso(s) { var p = s.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function diasUteis(n, desde) {
    var out = [], d = desde ? new Date(desde) : new Date();
    d.setHours(12, 0, 0, 0);
    while (out.length < n) { d.setDate(d.getDate() + 1); if (d.getDay() !== 0 && d.getDay() !== 6) out.push(iso(d)); }
    return out;
  }
  function rotuloDia(s) { var d = deIso(s); return DIAS[d.getDay()] + ' ' + ('0' + d.getDate()).slice(-2) + '/' + ('0' + (d.getMonth() + 1)).slice(-2); }
  function rotuloJanela(j) { if (!j) return 'Sem data'; var t = byId(TURNOS, j.turno); return rotuloDia(j.dia) + ', ' + (t ? t.nome.toLowerCase() + ' (' + t.horas + ')' : ''); }
  function haQuanto(ts) {
    var m = Math.round((Date.now() - ts) / 60000);
    if (m < 1) return 'agora'; if (m < 60) return 'há ' + m + ' min';
    var h = Math.round(m / 60); if (h < 24) return 'há ' + h + ' h';
    var d = Math.round(h / 24); return 'há ' + d + (d === 1 ? ' dia' : ' dias');
  }

  /* ---------- armazenamento ---------- */
  function ler() {
    try { var raw = localStorage.getItem(KEY); if (raw) return JSON.parse(raw); } catch (e) { if (memory) return memory; }
    return null;
  }
  function gravar(db) {
    memory = db;
    try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) {}
    ouvintes.forEach(function (fn) { fn(db); });
  }
  var ouvintes = [];
  function aoMudar(fn) {
    ouvintes.push(fn);
    window.addEventListener('storage', function (e) { if (e.key === KEY || e.key === null) fn(db()); });
  }
  function db() { var d = ler(); if (!d) { d = semear(); gravar(d); } return d; }

  var LETRAS = 'ACDEFGHJKMNPQRTUVWXY3479';
  function novoCodigo(existentes) {
    var c;
    do { c = 'AL-'; for (var i = 0; i < 4; i++) c += LETRAS[Math.floor(Math.random() * LETRAS.length)]; }
    while (existentes.some(function (p) { return p.id === c; }));
    return c;
  }

  function ocupacao(d, area, dia, turno, ignorarId) {
    return d.pedidos.filter(function (p) {
      return p.id !== ignorarId && p.area === area && p.janela && p.janela.dia === dia && p.janela.turno === turno &&
        (p.status === 'novo' || p.status === 'visita');
    }).length;
  }
  function vagas(area, dia, turno, ignorarId) { return Math.max(0, CAP_TURNO - ocupacao(db(), area, dia, turno, ignorarId)); }

  function criarPedido(dados) {
    var d = db();
    var area = areaDoCep(dados.cep);
    if (area && dados.janela && vagas(area.id, dados.janela.dia, dados.janela.turno) < 1) return { erro: 'lotado' };
    var p = {
      id: novoCodigo(d.pedidos), criado: Date.now(), servico: dados.servico, cep: formatarCep(dados.cep), bairro: dados.bairro,
      area: area ? area.id : null, fora: !area, qtd: dados.qtd, capacidade: dados.capacidade, local: dados.local, urgencia: dados.urgencia,
      janela: area ? dados.janela : null, nome: dados.nome, empresa: dados.empresa, whats: dados.whats, origem: dados.origem,
      status: area ? 'novo' : 'revisao', faixa: estimar(dados), valor: null, motivo: null, notas: '',
      historico: [{ ts: Date.now(), txt: area ? 'Pedido recebido pelo site com visita pedida' : 'Pedido fora da área: enviado para revisão' }]
    };
    d.pedidos.unshift(p);
    gravar(d);
    return { pedido: p };
  }

  function atualizar(id, mudanca, nota) {
    var d = db();
    var p = d.pedidos.filter(function (x) { return x.id === id; })[0];
    if (!p) return null;
    for (var k in mudanca) if (Object.prototype.hasOwnProperty.call(mudanca, k)) p[k] = mudanca[k];
    if (nota) p.historico.push({ ts: Date.now(), txt: nota });
    gravar(d);
    return p;
  }

  /* ---------- dados de demonstração ---------- */
  function semear() {
    var agora = Date.now(), H = 3600000, D = 24 * H;
    var proximos = diasUteis(6);
    var passados = (function () { var out = [], d = new Date(); d.setHours(12, 0, 0, 0); while (out.length < 12) { d.setDate(d.getDate() - 1); if (d.getDay() !== 0 && d.getDay() !== 6) out.push(iso(d)); } return out; })();
    var base = [
      ['Padaria Trigal', 'Rosa', 'instalacao', '13171-210', 'Centro', 'norte', 3, '18a24', 'Loja', 'semana', 'Google', 'visita', { dia: proximos[0], turno: 'manha' }, null, 2 * H],
      ['Ótica Visão Clara', 'Daniel', 'preventiva', '13184-020', 'Jardim Amanda', 'norte', 2, 'ate12', 'Loja', 'planejado', 'Indicação', 'novo', { dia: proximos[1], turno: 'tarde' }, null, 40 * 60000],
      ['Clínica Respira', 'Lúcia', 'higienizacao', '13040-115', 'Vila Industrial', 'sul', 6, 'ate12', 'Clínica ou consultório', 'semana', 'Google', 'novo', { dia: proximos[2], turno: 'manha' }, null, 3 * H],
      ['Studio Eixo', 'Caio', 'reparo', '13175-500', 'Nova Veneza', 'norte', 1, '18a24', 'Academia', 'parado', 'Instagram', 'visita', { dia: proximos[0], turno: 'tarde' }, null, 5 * H],
      ['Mercado Bom Preço', 'Sérgio', 'instalacao', '13472-100', 'Centro', null, 4, '30mais', 'Loja', 'semana', 'Google', 'revisao', null, null, 7 * H],
      ['Escritório Nunes Contábil', 'Patrícia', 'preventiva', '13020-050', 'Cambuí', 'sul', 8, 'ate12', 'Escritório', 'planejado', 'Já é cliente', 'proposta', null, 1740, 2 * D],
      ['Restaurante Brasa Viva', 'Otávio', 'reparo', '13177-080', 'Jardim Bom Retiro', 'norte', 2, '30mais', 'Restaurante ou bar', 'parado', 'Google', 'fechado', null, 1380, 3 * D],
      ['Pet Shop Focinho', 'Aline', 'higienizacao', '13183-300', 'Remanso Campineiro', 'norte', 2, 'ate12', 'Loja', 'semana', 'Instagram', 'fechado', null, 520, 4 * D],
      ['Academia Ritmo', 'Hugo', 'instalacao', '13385-010', 'Jardim Bela Vista', 'norte', 5, '18a24', 'Academia', 'planejado', 'Indicação', 'proposta', null, 3980, 5 * D],
      ['Laboratório Vital', 'Renata', 'preventiva', '13025-200', 'Guanabara', 'sul', 12, '18a24', 'Clínica ou consultório', 'planejado', 'Google', 'fechado', null, 3240, 6 * D],
      ['Loja Tecido Fino', 'Marta', 'instalacao', '13176-400', 'Centro', 'norte', 2, 'ate12', 'Loja', 'semana', 'Google', 'perdido', null, null, 8 * D, 'Preço'],
      ['Galpão Rota Log', 'Fábio', 'reparo', '13190-000', 'Centro', null, 3, '30mais', 'Galpão ou indústria', 'parado', 'Google', 'perdido', null, null, 9 * D, 'Fora da área'],
      ['Café do Largo', 'Bruna', 'higienizacao', '13013-000', 'Centro', 'sul', 1, 'ate12', 'Restaurante ou bar', 'semana', 'Instagram', 'fechado', null, 260, 11 * D],
      ['Consultório Dra. Sato', 'Akemi', 'instalacao', '13186-110', 'Jardim do Bosque', 'norte', 1, '18a24', 'Clínica ou consultório', 'planejado', 'Indicação', 'perdido', null, null, 13 * D, 'Fechou com outra empresa'],
      ['Farmácia Saúde Já', 'Vítor', 'preventiva', '13180-090', 'Parque Rosa e Silva', 'norte', 4, 'ate12', 'Loja', 'planejado', 'Já é cliente', 'fechado', null, 760, 15 * D],
      ['Coworking Ponte', 'Ingrid', 'reparo', '13034-300', 'Taquaral', 'sul', 1, 'naosei', 'Escritório', 'semana', 'Google', 'visita', { dia: proximos[3], turno: 'manha' }, null, 26 * H]
    ];
    var pedidos = [];
    base.forEach(function (b, i) {
      var dados = { servico: b[2], qtd: b[6], capacidade: b[7], urgencia: b[9] };
      var criado = agora - b[14];
      var hist = [{ ts: criado, txt: b[5] ? 'Pedido recebido pelo site com visita pedida' : 'Pedido fora da área: enviado para revisão' }];
      var st = b[11];
      var janela = b[12];
      if (!janela && st !== 'revisao' && b[5]) janela = { dia: passados[Math.min(11, Math.floor(b[14] / D))], turno: i % 2 ? 'tarde' : 'manha' };
      if (st === 'visita') hist.push({ ts: criado + 30 * 60000, txt: 'Visita confirmada com o cliente' });
      if (st === 'proposta' || st === 'fechado' || (st === 'perdido' && b[5])) hist.push({ ts: criado + 0.6 * D, txt: 'Visita feita e proposta enviada' });
      if (st === 'fechado') hist.push({ ts: criado + 1.5 * D, txt: 'Serviço fechado: ' + brl(b[13]) });
      if (st === 'perdido') hist.push({ ts: criado + 2 * D, txt: 'Marcado como perdido: ' + b[15] });
      pedidos.push({
        id: 'AL-' + ['7KQM', 'R3TD', 'W9HC', 'P4XA', 'N7EV', 'C3GU', 'J9RF', 'M4DT', 'X7KA', 'F3QW', 'T9CE', 'H4NP', 'V7MX', 'D3AK', 'Q9WU', 'G4TR'][i],
        criado: criado, servico: b[2], cep: b[3], bairro: b[4], area: b[5], fora: !b[5], qtd: b[6], capacidade: b[7], local: b[8], urgencia: b[9],
        janela: janela, nome: b[1], empresa: b[0], whats: 'final ' + (4100 + i * 37), origem: b[10], status: st, faixa: estimar(dados),
        valor: st === 'fechado' || st === 'proposta' ? b[13] : null, motivo: b[15] || null, notas: '', historico: hist
      });
    });
    return { versao: 1, pedidos: pedidos };
  }

  function restaurar() { gravar(semear()); }

  window.ALISIO = {
    KEY: KEY, SERVICOS: SERVICOS, CAPACIDADES: CAPACIDADES, LOCAIS: LOCAIS, URGENCIAS: URGENCIAS, AREAS: AREAS, TURNOS: TURNOS,
    STATUS: STATUS, ORIGENS: ORIGENS, MOTIVOS: MOTIVOS, CAP_TURNO: CAP_TURNO,
    byId: byId, soDigitos: soDigitos, cepValido: cepValido, areaDoCep: areaDoCep, formatarCep: formatarCep, estimar: estimar,
    aPartirDe: aPartirDe, brl: brl, diasUteis: diasUteis, rotuloDia: rotuloDia, rotuloJanela: rotuloJanela, haQuanto: haQuanto,
    db: db, aoMudar: aoMudar, vagas: vagas, criarPedido: criarPedido, atualizar: atualizar, restaurar: restaurar
  };
})();
