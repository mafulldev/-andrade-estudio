/* DOBRA Embalagens: cálculo de lote, planificação e armazenamento (site e painel).
   Demonstração: empresas, preços e cotações fictícios. Tudo fica no navegador. */
(function () {
  'use strict';
  var KEY = 'dobra-embalagens:v1';
  var memory = null;

  var TIPOS = [
    { id: 'cartucho', nome: 'Cartucho', desc: 'Cartão dobrado com abas de encaixe. Cosmético, remédio, alimento seco.', materiais: ['duplex', 'triplex'] },
    { id: 'correio', nome: 'Caixa de envio', desc: 'Papelão ondulado com abas, para e-commerce e transporte.', materiais: ['ondaE', 'ondaB'] },
    { id: 'maleta', nome: 'Caixa maleta', desc: 'Com alça recortada no próprio papelão. Kits e presentes.', materiais: ['ondaE', 'triplex'] },
    { id: 'tampa', nome: 'Tampa e fundo', desc: 'Duas peças que se encaixam. Presente, calçado, kit premium.', materiais: ['duplex', 'triplex'] }
  ];
  var IMPRESSOES = [
    { id: 'sem', nome: 'Sem impressão' }, { id: '1cor', nome: '1 cor' }, { id: '4cores', nome: '4 cores' }, { id: '4verniz', nome: '4 cores + verniz' }
  ];
  var ACABAMENTOS = [
    { id: 'laminacao', nome: 'Laminação fosca', so: ['cartucho', 'tampa', 'maleta'] },
    { id: 'hot', nome: 'Hot stamping (dourado)', so: ['cartucho', 'tampa'] },
    { id: 'janela', nome: 'Janela de PVC', so: ['cartucho'] }
  ];
  var LOTES = [500, 1000, 2000, 5000];
  var STATUS = [
    { id: 'nova', nome: 'Nova', cor: 'nova' }, { id: 'proposta', nome: 'Proposta enviada', cor: 'proposta' },
    { id: 'aprovada', nome: 'Aprovada com sinal', cor: 'aprovada' }, { id: 'producao', nome: 'Em produção', cor: 'producao' },
    { id: 'entregue', nome: 'Entregue', cor: 'entregue' }, { id: 'perdida', nome: 'Perdida', cor: 'perdida' }
  ];
  var MOTIVOS = ['Preço', 'Prazo', 'Lote mínimo alto', 'Fechou com outra gráfica', 'Projeto cancelado'];
  var CHECKS = [
    { id: 'medida', nome: 'Medida interna confirmada com o cliente' },
    { id: 'arte', nome: 'Arte recebida ou dispensada' },
    { id: 'material', nome: 'Material aguenta o peso do produto' }
  ];

  function tabelaPadrao(diasAtras) {
    return {
      atualizada: Date.now() - (diasAtras || 0) * 864e5,
      materiais: {
        duplex: { nome: 'Papel cartão 300 g', folha: [660, 960], preco: 2.1, faca: 380 },
        triplex: { nome: 'Triplex 350 g', folha: [660, 960], preco: 2.9, faca: 380 },
        ondaE: { nome: 'Ondulado onda E (micro)', folha: [1000, 1400], preco: 4.6, faca: 520 },
        ondaB: { nome: 'Ondulado onda B', folha: [1200, 1600], preco: 6.2, faca: 520 }
      },
      impressao: { sem: [0, 0], '1cor': [0.35, 180], '4cores': [0.9, 480], '4verniz': [1.1, 560] },
      acabamento: { laminacao: { folha: 0.6, fixo: 0 }, hot: { peca: 0.25, fixo: 220 }, janela: { peca: 0.18, fixo: 90 } },
      corte: { peca: 0.08, fixo: 150 },
      margem: 35
    };
  }

  function byId(list, id) { for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i]; return null; }
  function num(v) { var n = parseFloat(String(v).replace(',', '.')); return isFinite(n) ? n : 0; }

  /* ---------- planificação (tamanho da peça aberta, em mm) ---------- */
  function planificar(s) {
    var C = num(s.c), L = num(s.l), A = num(s.a), cola = 15;
    if (s.tipo === 'cartucho') return { pecas: [{ w: 2 * C + 2 * L + cola, h: A + 2 * (L + 15) }] };
    if (s.tipo === 'correio') return { pecas: [{ w: 2 * C + 2 * L + 30, h: A + L }] };
    if (s.tipo === 'maleta') return { pecas: [{ w: 2 * C + 2 * L + 30, h: A + L + 70 }] };
    var t = 30; /* tampa e fundo: duas peças com laterais rebatidas */
    return { pecas: [{ w: C + 2 * A + 20, h: L + 2 * A + 20 }, { w: C + 6 + 2 * t + 20, h: L + 6 + 2 * t + 20 }] };
  }
  function porFolha(peca, folha) {
    var util = [folha[0] - 20, folha[1] - 20], g = 5;
    var a = Math.floor(util[0] / (peca.w + g)) * Math.floor(util[1] / (peca.h + g));
    var b = Math.floor(util[0] / (peca.h + g)) * Math.floor(util[1] / (peca.w + g));
    return Math.max(a, b, 0);
  }

  /* ---------- validação de medida ---------- */
  function validar(s) {
    var erros = [], avisos = [];
    var C = num(s.c), L = num(s.l), A = num(s.a);
    [['c', 'Comprimento', C], ['l', 'Largura', L], ['a', 'Altura', A]].forEach(function (m) {
      if (!m[2]) erros.push({ campo: m[0], txt: m[1] + ' é obrigatório.' });
      else if (m[2] < 30 || m[2] > 800) erros.push({ campo: m[0], txt: m[1] + ' entre 30 e 800 mm.' });
    });
    var tipo = byId(TIPOS, s.tipo);
    if (tipo && tipo.materiais.indexOf(s.material) < 0) erros.push({ campo: 'material', txt: 'Esse material não serve para ' + tipo.nome.toLowerCase() + '.' });
    if (!erros.length) {
      if (L > C) avisos.push('A largura costuma ser a menor medida da boca. Confira se não inverteu comprimento e largura.');
      if (s.tipo === 'cartucho' && (C > 250 || A > 300)) avisos.push('Cartucho desse tamanho fica mole em cartão. Considere triplex ou ondulado.');
      if (num(s.peso) > 5 && s.material === 'ondaE') avisos.push('Mais de 5 kg em onda E pode amassar no transporte. A onda B é a indicada.');
      if (num(s.peso) > 1.5 && (s.material === 'duplex' || s.material === 'triplex')) avisos.push('Acima de 1,5 kg, cartão não segura o fundo. Use papelão ondulado.');
    }
    return { erros: erros, avisos: avisos };
  }

  /* ---------- custo de um lote ---------- */
  function arred2(n) { return Math.round(n * 100) / 100; }
  function calcular(s, qtd, tabela) {
    tabela = tabela || db().tabela;
    var v = validar(s); if (v.erros.length) return { erro: v.erros[0].txt };
    var mat = tabela.materiais[s.material];
    var plan = planificar(s);
    var folhas = 0, pf = [];
    for (var i = 0; i < plan.pecas.length; i++) {
      var n = porFolha(plan.pecas[i], mat.folha);
      if (!n) return { erro: 'A peça aberta (' + Math.round(plan.pecas[i].w) + ' × ' + Math.round(plan.pecas[i].h) + ' mm) não cabe na folha de ' + mat.folha[0] + ' × ' + mat.folha[1] + ' mm. O vendedor técnico avalia dividir em duas partes.', grande: true };
      pf.push(n);
      folhas += Math.ceil(qtd / n * 1.05) + 30; /* 5% de perda e 30 folhas de acerto */
    }
    var imp = tabela.impressao[s.impressao] || [0, 0];
    var faces = plan.pecas.length;
    var itens = [];
    itens.push(['Material: ' + folhas + ' folhas de ' + mat.nome, folhas * mat.preco]);
    if (s.impressao !== 'sem') itens.push(['Impressão ' + byId(IMPRESSOES, s.impressao).nome.toLowerCase() + ' e chapas', folhas * imp[0] + imp[1] * faces]);
    (s.acabamentos || []).forEach(function (id) {
      var a = tabela.acabamento[id], nome = byId(ACABAMENTOS, id).nome;
      if (!a) return;
      itens.push([nome, (a.folha ? a.folha * folhas : 0) + (a.peca ? a.peca * qtd : 0) + a.fixo]);
    });
    if (!s.temFaca) itens.push(['Faca de corte' + (faces > 1 ? ' (2 peças)' : '') + ', fica guardada para o próximo lote', mat.faca * faces]);
    itens.push(['Corte, vinco e colagem', tabela.corte.peca * qtd * faces + tabela.corte.fixo]);
    var custo = itens.reduce(function (t, i) { return t + i[1]; }, 0);
    var margem = s.margem != null ? s.margem : tabela.margem;
    var total = Math.ceil(custo * (1 + margem / 100) / 10) * 10;
    var prazo = 7 + (s.impressao === '4cores' || s.impressao === '4verniz' ? 2 : 0) + ((s.acabamentos || []).indexOf('hot') >= 0 ? 2 : 0) + (qtd > 3000 ? 1 : 0) + (s.temFaca ? -1 : 0);
    return {
      qtd: qtd, total: total, unit: arred2(total / qtd), custo: arred2(custo), margem: margem, prazo: prazo,
      folhas: folhas, porFolha: pf, itens: itens.map(function (i) { return [i[0], arred2(i[1])]; }), plan: plan, avisos: v.avisos
    };
  }
  function brl(n, casas) { return 'R$ ' + Number(n).toLocaleString('pt-BR', { minimumFractionDigits: casas || 0, maximumFractionDigits: casas || 0 }); }

  /* ---------- desenho da planificação (SVG) ---------- */
  function desenho(s) {
    var C = num(s.c) || 150, L = num(s.l) || 100, A = num(s.a) || 60;
    var corte = 'class="d-corte"', vinco = 'class="d-vinco"', txt = function (x, y, t) { return '<text x="' + x + '" y="' + y + '" class="d-rot">' + t + '</text>'; };
    var p = [], w, h;
    if (s.tipo === 'tampa') {
      var X = C + 2 * A, Y = L + 2 * A;
      w = X; h = Y;
      p.push('<path ' + corte + ' d="M' + A + ' 0H' + (A + C) + 'V' + A + 'H' + X + 'V' + (A + L) + 'H' + (A + C) + 'V' + Y + 'H' + A + 'V' + (A + L) + 'H0V' + A + 'H' + A + 'Z"/>');
      p.push('<rect ' + vinco + ' x="' + A + '" y="' + A + '" width="' + C + '" height="' + L + '"/>');
      p.push(txt(A + C / 2, A + L / 2, C + ' × ' + L));
      p.push(txt(A + C / 2, A / 2, A));
      return { svg: p.join(''), w: w, h: h };
    }
    var aba = s.tipo === 'cartucho' ? L + 15 : L / 2;
    var extra = s.tipo === 'maleta' ? 70 : 0;
    var cola = s.tipo === 'cartucho' ? 15 : 30;
    w = cola + 2 * C + 2 * L; h = A + 2 * aba + extra;
    var y0 = aba + extra, xs = [cola, cola + C, cola + C + L, cola + 2 * C + L, w];
    /* contorno */
    var d = 'M0 ' + (y0 + 6) + 'L' + cola + ' ' + y0 + 'V' + (y0 + A) + 'L0 ' + (y0 + A - 6) + 'Z';
    p.push('<path ' + corte + ' d="' + d + '"/>');
    for (var i = 0; i < 4; i++) {
      var x1 = xs[i], x2 = xs[i + 1], larg = x2 - x1, topo = (s.tipo === 'maleta' && (i === 0 || i === 2)) ? y0 - aba - extra : y0 - aba;
      var r = s.tipo === 'cartucho' && (i === 0 || i === 2) ? 10 : 0;
      p.push('<path ' + corte + ' d="M' + x1 + ' ' + y0 + 'V' + (topo + r) + 'Q' + x1 + ' ' + topo + ' ' + (x1 + r) + ' ' + topo + 'H' + (x2 - r) + 'Q' + x2 + ' ' + topo + ' ' + x2 + ' ' + (topo + r) + 'V' + y0 + '"/>');
      p.push('<path ' + corte + ' d="M' + x1 + ' ' + (y0 + A) + 'V' + (y0 + A + aba) + 'H' + x2 + 'V' + (y0 + A) + '"/>');
      p.push('<rect class="d-face' + (i % 2 ? ' d-face--l' : '') + '" x="' + x1 + '" y="' + y0 + '" width="' + larg + '" height="' + A + '"/>');
      if (s.tipo === 'maleta' && (i === 0 || i === 2)) p.push('<rect ' + corte + ' x="' + (x1 + larg / 2 - 45) + '" y="' + (topo + 18) + '" width="90" height="24" rx="12"/>');
    }
    p.push('<path ' + vinco + ' d="M' + cola + ' ' + y0 + 'H' + w + 'M' + cola + ' ' + (y0 + A) + 'H' + w + xs.slice(1, 4).map(function (x) { return 'M' + x + ' ' + (y0 - aba) + 'V' + (y0 + A + aba); }).join('') + '"/>');
    p.push(txt(cola + C / 2, y0 + A / 2, C));
    p.push(txt(cola + C + L / 2, y0 + A / 2, L));
    p.push(txt(cola + C + L + C / 2, y0 + A / 2, C));
    p.push(txt(cola + 2 * C + L + L / 2, y0 + A / 2, L));
    return { svg: p.join(''), w: w, h: h };
  }

  /* ---------- armazenamento ---------- */
  function ler() { try { var raw = localStorage.getItem(KEY); if (raw) return JSON.parse(raw); } catch (e) { if (memory) return memory; } return null; }
  var ouvintes = [];
  function gravar(d) { memory = d; try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) {} ouvintes.forEach(function (fn) { fn(d); }); }
  function aoMudar(fn) { ouvintes.push(fn); window.addEventListener('storage', function (e) { if (e.key === KEY || e.key === null) fn(db()); }); }
  function db() { var d = ler(); if (!d) { d = semear(); gravar(d); } return d; }

  function codigo(lista) {
    var n = 1040 + lista.length;
    while (lista.some(function (c) { return c.id === 'DB-' + n; })) n++;
    return 'DB-' + n;
  }
  function criarCotacao(spec, qtd, contato) {
    var d = db();
    var r = calcular(spec, qtd, d.tabela);
    var c = {
      id: codigo(d.cotacoes), criado: Date.now(), spec: spec, qtd: qtd, calculo: r.erro ? null : r, tabelaDe: d.tabela.atualizada,
      revisao: !!r.erro, motivoRevisao: r.erro || null, contato: contato, status: 'nova', checks: {}, notas: '', motivo: null,
      historico: [{ ts: Date.now(), txt: r.erro ? 'Cotação pedida com medida fora do padrão: revisar' : 'Cotação calculada no site: ' + brl(r.total) }]
    };
    d.cotacoes.unshift(c); gravar(d); return c;
  }
  function atualizar(id, mud, nota) {
    var d = db(), c = d.cotacoes.filter(function (x) { return x.id === id; })[0]; if (!c) return null;
    for (var k in mud) if (Object.prototype.hasOwnProperty.call(mud, k)) c[k] = mud[k];
    if (nota) c.historico.push({ ts: Date.now(), txt: nota });
    gravar(d); return c;
  }
  function salvarTabela(t) { var d = db(); t.atualizada = Date.now(); d.tabela = t; gravar(d); }

  function semear() {
    var tabela = tabelaPadrao(41), agora = Date.now(), H = 3600e3, D = 24 * H;
    var base = [
      ['Cosméticos Flor de Sal', 'Juliana', { tipo: 'cartucho', c: 60, l: 40, a: 140, material: 'triplex', impressao: '4verniz', acabamentos: ['laminacao', 'hot'], peso: 0.2 }, 2000, 'nova', 1.5 * H],
      ['Loja Pé de Vento', 'Marcos', { tipo: 'correio', c: 320, l: 220, a: 120, material: 'ondaE', impressao: '1cor', acabamentos: [], peso: 1.2 }, 1000, 'nova', 5 * H],
      ['Café Serra Alta', 'Bianca', { tipo: 'cartucho', c: 90, l: 60, a: 180, material: 'duplex', impressao: '4cores', acabamentos: ['janela'], peso: 0.25 }, 5000, 'proposta', 1.2 * D],
      ['Kits Bem-Estar', 'Renan', { tipo: 'maleta', c: 280, l: 120, a: 200, material: 'ondaE', impressao: '4cores', acabamentos: [], peso: 1.8 }, 500, 'proposta', 2 * D],
      ['Calçados Trilho', 'Paula', { tipo: 'tampa', c: 300, l: 190, a: 110, material: 'triplex', impressao: '1cor', acabamentos: ['laminacao'], peso: 0.9 }, 2000, 'aprovada', 4 * D],
      ['Peças Motorfix', 'Wagner', { tipo: 'correio', c: 400, l: 300, a: 250, material: 'ondaB', impressao: 'sem', acabamentos: [], peso: 8 }, 1000, 'producao', 7 * D],
      ['Doceria Açúcar Fino', 'Larissa', { tipo: 'tampa', c: 200, l: 200, a: 60, material: 'duplex', impressao: '4cores', acabamentos: ['hot'], peso: 0.4 }, 1000, 'entregue', 16 * D],
      ['Farma Viva', 'Otávio', { tipo: 'cartucho', c: 70, l: 30, a: 110, material: 'duplex', impressao: '4cores', acabamentos: [], peso: 0.1 }, 5000, 'entregue', 22 * D],
      ['Brinquedos Pião', 'Clara', { tipo: 'maleta', c: 350, l: 150, a: 250, material: 'ondaE', impressao: '4cores', acabamentos: [], peso: 1 }, 500, 'perdida', 12 * D, 'Lote mínimo alto'],
      ['Vinhos Encosta', 'Rafael', { tipo: 'correio', c: 260, l: 180, a: 340, material: 'ondaB', impressao: '1cor', acabamentos: [], peso: 9 }, 2000, 'perdida', 18 * D, 'Preço']
    ];
    var cot = base.map(function (b, i) {
      var spec = Object.assign({ temFaca: b[4] === 'entregue' }, b[2]);
      var calc = calcular(spec, b[3], tabela);
      var criado = agora - b[5];
      var hist = [{ ts: criado, txt: 'Cotação calculada no site: ' + brl(calc.total) }];
      var checks = {};
      if (b[4] !== 'nova') { CHECKS.forEach(function (c) { checks[c.id] = true; }); hist.push({ ts: criado + 3 * H, txt: 'Medida conferida e proposta enviada' }); }
      if (['aprovada', 'producao', 'entregue'].indexOf(b[4]) >= 0) hist.push({ ts: criado + D, txt: 'Aprovada com sinal de 50%: ' + brl(calc.total / 2) });
      if (b[4] === 'producao' || b[4] === 'entregue') hist.push({ ts: criado + 2 * D, txt: 'Faca pronta, entrou em produção' });
      if (b[4] === 'entregue') hist.push({ ts: criado + 9 * D, txt: 'Lote entregue' });
      if (b[4] === 'perdida') hist.push({ ts: criado + 2 * D, txt: 'Perdida: ' + b[6] });
      return { id: 'DB-' + (1030 + base.length - i), criado: criado, spec: spec, qtd: b[3], calculo: calc, tabelaDe: tabela.atualizada, revisao: false, motivoRevisao: null,
        contato: { empresa: b[0], nome: b[1], email: b[1].toLowerCase() + '@cliente.example', whats: 'final ' + (2200 + i * 41), obs: '' },
        status: b[4], checks: checks, notas: '', motivo: b[6] || null, historico: hist };
    });
    return { versao: 1, tabela: tabela, cotacoes: cot };
  }
  function restaurar() { gravar(semear()); }

  window.DOBRA = {
    KEY: KEY, TIPOS: TIPOS, IMPRESSOES: IMPRESSOES, ACABAMENTOS: ACABAMENTOS, LOTES: LOTES, STATUS: STATUS, MOTIVOS: MOTIVOS, CHECKS: CHECKS,
    byId: byId, num: num, planificar: planificar, validar: validar, calcular: calcular, desenho: desenho, brl: brl,
    db: db, aoMudar: aoMudar, criarCotacao: criarCotacao, atualizar: atualizar, salvarTabela: salvarTabela, restaurar: restaurar, tabelaPadrao: tabelaPadrao
  };
})();
