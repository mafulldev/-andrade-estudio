/* GRÃO Café · Escola de turno: trilha de treinamento para novatos da rede, com aula, quiz e conclusão por loja.
   Demonstração: rede, lojas, pessoas e notas fictícias. Tudo fica no navegador. */
(function () {
  'use strict';
  var KEY = 'grao-treinamentos:v1';
  var DIA = 864e5;
  var NOTA_MIN = 80;
  var REVISAO_DIAS = 90; /* cada aula é revista a cada trimestre */
  var memory = null;

  var LOJAS = [
    { id: 'centro', nome: 'Loja Centro', gerente: 'Sônia Ramos' },
    { id: 'parque', nome: 'Loja Parque', gerente: 'Caio Fernandes' },
    { id: 'estacao', nome: 'Loja Estação', gerente: 'Lívia Torres' }
  ];
  var CARGOS = { atendente: 'Atendente', barista: 'Barista' };

  var MODULOS = [
    { id: 'm1', titulo: 'Higiene e segurança dos alimentos', min: 12, cargos: ['atendente', 'barista'], revisor: 'Lívia Torres',
      passos: [
        ['Mãos', 'Lave as mãos por 20 segundos ao chegar, depois de mexer em dinheiro, no lixo ou no celular, e sempre que trocar de tarefa.'],
        ['Geladeira', 'Leite, frios e recheios ficam a 5 °C ou menos. Confira o termômetro na abertura e anote na planilha da porta.'],
        ['Etiquetas', 'Todo pote aberto ganha etiqueta com o nome do produto, a data de abertura e a validade. O que vence primeiro sai primeiro.'],
        ['Uniforme', 'Cabelo preso e coberto, unhas curtas e sem adornos nas mãos. Avental só dentro da loja.']
      ],
      quiz: [
        { p: 'Por quanto tempo você deve lavar as mãos?', o: ['5 segundos', '20 segundos', '1 minuto'], c: 1, porque: 'Vinte segundos com sabão tiram a sujeira e a maior parte dos germes.' },
        { p: 'Qual a temperatura máxima da geladeira do leite?', o: ['5 °C', '10 °C', '15 °C'], c: 0, porque: 'Acima de 5 °C as bactérias se multiplicam rápido.' },
        { p: 'Dois potes de calda abertos: qual sai primeiro?', o: ['O mais novo', 'O que vence primeiro', 'Tanto faz'], c: 1, porque: 'O que vence primeiro sai primeiro, para nada passar da validade.' },
        { p: 'Você pegou no celular. O que faz antes de voltar ao balcão?', o: ['Passa álcool no avental', 'Lava as mãos', 'Nada, se foi rápido'], c: 1, porque: 'O celular é uma das superfícies mais sujas do dia.' }
      ] },
    { id: 'm2', titulo: 'Espresso e leite vaporizado', min: 18, cargos: ['barista'], revisor: 'Caio Fernandes',
      passos: [
        ['Dose', 'Use 18 g de café moído para a dose dupla. Nivele e compacte com força firme e reta.'],
        ['Extração', 'A dose sai em 25 a 30 segundos. Mais rápido fica aguado e azedo; mais lento, amargo.'],
        ['Leite', 'Vaporize até 60 a 65 °C, a jarra fica quente demais para segurar por mais de 2 segundos. Acima disso o leite queima.'],
        ['Limpeza', 'Purgue e limpe o bico de vapor logo depois de cada uso. Leite seco entope o bico.']
      ],
      quiz: [
        { p: 'Quanto café vai na dose dupla?', o: ['9 g', '18 g', '30 g'], c: 1, porque: 'A receita da casa usa 18 g para a dose dupla.' },
        { p: 'A dose saiu em 15 segundos. O que aconteceu?', o: ['Moagem grossa demais', 'Moagem fina demais', 'Está certo'], c: 0, porque: 'Moagem grossa deixa a água passar rápido e o café sai aguado.' },
        { p: 'Até que temperatura vaporizar o leite?', o: ['40 a 45 °C', '60 a 65 °C', '80 a 85 °C'], c: 1, porque: 'Entre 60 e 65 °C o leite fica doce e cremoso sem queimar.' },
        { p: 'Quando limpar o bico de vapor?', o: ['No fim do turno', 'Depois de cada uso', 'Uma vez por semana'], c: 1, porque: 'Leite seco entope o bico e estraga o próximo pedido.' }
      ] },
    { id: 'm3', titulo: 'Caixa e atendimento', min: 15, cargos: ['atendente', 'barista'], revisor: 'Sônia Ramos',
      passos: [
        ['Recepção', 'Cumprimente em até 10 segundos, mesmo ocupado: um "já te atendo" segura a fila.'],
        ['Pix', 'Só entregue o pedido depois de ver o Pix confirmado no aplicativo da loja. Comprovante na tela do cliente não basta.'],
        ['Troco', 'Diga o valor recebido em voz alta e conte o troco na frente do cliente.'],
        ['Reclamação', 'Ouça até o fim, peça desculpas e refaça o pedido. Se passar de R$ 50, chame o gerente.']
      ],
      quiz: [
        { p: 'O cliente mostra o comprovante do Pix no celular. Você entrega?', o: ['Sim, o comprovante basta', 'Só depois de ver no aplicativo da loja', 'Sim, se for cliente conhecido'], c: 1, porque: 'Comprovante pode ser falso ou o Pix pode ser agendado. Vale o que entrou no aplicativo.' },
        { p: 'Em quanto tempo cumprimentar quem chega?', o: ['Até 10 segundos', 'Quando terminar o pedido atual', 'Só quando chegar ao caixa'], c: 0, porque: 'Um cumprimento rápido faz a pessoa esperar em vez de ir embora.' },
        { p: 'Uma reclamação pede devolução de R$ 80. O que fazer?', o: ['Devolver na hora', 'Chamar o gerente', 'Dizer que não pode'], c: 1, porque: 'Acima de R$ 50 a decisão é do gerente.' }
      ] },
    { id: 'm4', titulo: 'Abertura e fechamento', min: 10, cargos: ['atendente', 'barista'], revisor: 'Sônia Ramos',
      passos: [
        ['Abertura', 'Ligue a máquina 30 minutos antes de abrir, confira as temperaturas e faça uma dose de teste.'],
        ['Fundo de caixa', 'Conte o fundo de troco com o gerente e assinem juntos a folha do dia.'],
        ['Fechamento', 'Faça a retrolavagem da máquina, guarde o leite aberto na geladeira com etiqueta e descarte o que venceu.'],
        ['Saída', 'Confira gás, luzes e alarme. Ninguém sai sozinho da loja depois das 22 h.']
      ],
      quiz: [
        { p: 'Quanto tempo antes de abrir ligar a máquina?', o: ['5 minutos', '30 minutos', '2 horas'], c: 1, porque: 'A caldeira precisa de cerca de 30 minutos para estabilizar.' },
        { p: 'Quem confere o fundo de caixa?', o: ['Quem abre, sozinho', 'Quem abre, com o gerente', 'Ninguém, é sempre o mesmo valor'], c: 1, porque: 'Conferir em dupla evita diferença sem explicação.' },
        { p: 'O que fazer com leite aberto no fechamento?', o: ['Jogar fora sempre', 'Guardar na geladeira com etiqueta', 'Deixar na bancada até amanhã'], c: 1, porque: 'Com etiqueta e na geladeira ele vale até a validade da etiqueta.' }
      ] }
  ];

  function mod(id) { return MODULOS.filter(function (m) { return m.id === id; })[0] || null; }
  function loja(id) { return LOJAS.filter(function (l) { return l.id === id; })[0] || null; }
  function trilha(cargo) { return MODULOS.filter(function (m) { return m.cargos.indexOf(cargo) >= 0; }); }
  function dataBr(ts) { return new Date(ts).toLocaleDateString('pt-BR'); }
  function dias(ms) { return Math.max(0, Math.round(ms / DIA)); }

  /* ---------- armazenamento ---------- */
  function ler() { try { var raw = localStorage.getItem(KEY); if (raw) return JSON.parse(raw); } catch (x) { if (memory) return memory; } return null; }
  var ouvintes = [];
  function gravar(d) { memory = d; try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (x) {} ouvintes.forEach(function (fn) { fn(d); }); }
  function aoMudar(fn) { ouvintes.push(fn); window.addEventListener('storage', function (e) { if (e.key === KEY || e.key === null) fn(db()); }); }
  function db() { var d = ler(); if (!d || d.versao !== 1) { d = semear(); gravar(d); } return d; }

  function pessoa(id, d) { d = d || db(); return d.pessoas.filter(function (p) { return p.id === id; })[0] || null; }
  function porCodigo(cod) { cod = String(cod || '').trim().toUpperCase(); return db().pessoas.filter(function (p) { return p.codigo === cod; })[0] || null; }
  function situacao(p) {
    var t = trilha(p.cargo), feitos = t.filter(function (m) { return p.prog[m.id] && p.prog[m.id].ok; });
    var fim = feitos.length === t.length ? Math.max.apply(null, feitos.map(function (m) { return p.prog[m.id].em; })) : null;
    return { total: t.length, feitos: feitos.length, pct: Math.round(feitos.length / t.length * 100), concluida: !!fim, fim: fim, dias: fim ? dias(fim - p.inicio) : dias(Date.now() - p.inicio),
      proximo: t.filter(function (m) { return !(p.prog[m.id] && p.prog[m.id].ok); })[0] || null };
  }
  function liberado(p, modId) {
    var t = trilha(p.cargo), i = t.map(function (m) { return m.id; }).indexOf(modId);
    return i === 0 || (i > 0 && p.prog[t[i - 1].id] && p.prog[t[i - 1].id].ok);
  }
  function responder(pid, modId, respostas) {
    var d = db(), p = pessoa(pid, d), m = mod(modId);
    if (!p || !m || !liberado(p, modId)) return { erro: 'bloqueado' };
    var certas = 0, erradas = [];
    m.quiz.forEach(function (q, i) { if (respostas[i] === q.c) certas++; else erradas.push(i); });
    var nota = Math.round(certas / m.quiz.length * 100), ok = nota >= NOTA_MIN;
    var pr = p.prog[modId] || (p.prog[modId] = { tent: 0, ok: false });
    pr.tent++; pr.nota = Math.max(pr.nota || 0, nota);
    if (ok && !pr.ok) { pr.ok = true; pr.em = Date.now(); }
    d.log.unshift({ ts: Date.now(), loja: p.loja, txt: p.nome + ' fez o quiz de "' + m.titulo + '": ' + nota + '%' + (ok ? ', aprovado' : ', vai refazer') });
    gravar(d);
    return { nota: nota, ok: ok, erradas: erradas, tentativas: pr.tent, situacao: situacao(p) };
  }
  function cadastrar(nome, lojaId, cargo) {
    var d = db(), base = nome.trim().split(/\s+/)[0].normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().slice(0, 6);
    var cod; do { cod = base + '-' + (1000 + Math.floor(Math.random() * 9000)); } while (d.pessoas.some(function (x) { return x.codigo === cod; }));
    var p = { id: 'p' + (d.pessoas.length + 1) + '-' + Date.now().toString(36), nome: nome.trim(), loja: lojaId, cargo: cargo, codigo: cod, inicio: Date.now(), prog: {} };
    d.pessoas.push(p); d.log.unshift({ ts: Date.now(), loja: lojaId, txt: p.nome + ' entrou na trilha de ' + CARGOS[cargo].toLowerCase() });
    gravar(d); return p;
  }
  function revisar(modId, quem, nota) {
    var d = db(); d.revisoes[modId] = { em: Date.now(), por: quem, nota: nota || '' };
    d.log.unshift({ ts: Date.now(), loja: null, txt: quem + ' revisou a aula "' + mod(modId).titulo + '"' + (nota ? ': ' + nota : '') });
    gravar(d);
  }
  function revisao(modId) { var r = db().revisoes[modId]; return { em: r.em, por: r.por, nota: r.nota, dias: dias(Date.now() - r.em), vencida: Date.now() - r.em > REVISAO_DIAS * DIA }; }

  /* indicador do guia: tempo até concluir a trilha (mediana, em dias) */
  function tempoTrilha(lojaId) {
    var ds = db().pessoas.filter(function (p) { return !lojaId || p.loja === lojaId; }).map(situacao).filter(function (s) { return s.concluida; }).map(function (s) { return s.dias; }).sort(function (a, b) { return a - b; });
    if (!ds.length) return null;
    var m = Math.floor(ds.length / 2);
    return { mediana: ds.length % 2 ? ds[m] : Math.round((ds[m - 1] + ds[m]) / 2), n: ds.length };
  }

  function semear() {
    var agora = Date.now(), d = { versao: 1, pessoas: [], revisoes: {}, log: [] };
    /* nome, loja, cargo, código, dias desde o início, [módulos concluídos: dia em que concluiu (contado do início), nota, tentativas] */
    var P = [
      ['Ana Beatriz', 'centro', 'atendente', 'ANA-2207', 20, [[2, 100, 1], [4, 100, 1], [6, 100, 2]]],
      ['Bruno Costa', 'centro', 'barista', 'BRUNO-4410', 30, [[1, 100, 1], [5, 75, 2], [8, 100, 1], [9, 100, 1]]],
      ['Carla Mendes', 'centro', 'atendente', 'CARLA-1186', 4, [[1, 100, 1]]],
      ['Davi Rocha', 'parque', 'barista', 'DAVI-3092', 26, [[3, 100, 1], [12, 100, 3], [16, 100, 1], [19, 100, 1]]],
      ['Elisa Prado', 'parque', 'atendente', 'ELISA-5530', 12, []],
      ['Felipe Nunes', 'estacao', 'barista', 'FELIPE-7714', 9, [[2, 100, 1], [7, 100, 2]]],
      ['Gabriela Luz', 'estacao', 'atendente', 'GABRIE-6621', 18, [[1, 75, 2], [3, 100, 1], [5, 100, 1]]]
    ];
    P.forEach(function (x, i) {
      var ini = agora - x[4] * DIA, p = { id: 'p' + (i + 1), nome: x[0], loja: x[1], cargo: x[2], codigo: x[3], inicio: ini, prog: {} };
      var t = trilha(x[2]);
      x[5].forEach(function (f, k) { p.prog[t[k].id] = { ok: true, em: ini + f[0] * DIA + 3600e3 * (9 + k), nota: f[1], tent: f[2] }; d.log.push({ ts: ini + f[0] * DIA, loja: x[1], txt: x[0] + ' concluiu "' + t[k].titulo + '" com ' + f[1] + '%' }); });
      if (x[0] === 'Elisa Prado') p.prog.m1 = { ok: false, nota: 50, tent: 1 };
      d.pessoas.push(p);
    });
    d.revisoes = { m1: { em: agora - 40 * DIA, por: 'Lívia Torres', nota: '' }, m2: { em: agora - 126 * DIA, por: 'Caio Fernandes', nota: '' }, m3: { em: agora - 64 * DIA, por: 'Sônia Ramos', nota: 'Pix: conferir no aplicativo' }, m4: { em: agora - 97 * DIA, por: 'Sônia Ramos', nota: '' } };
    d.log.sort(function (a, b) { return b.ts - a.ts; });
    return d;
  }
  function restaurar() { gravar(semear()); }

  window.GRAO = { KEY: KEY, DIA: DIA, NOTA_MIN: NOTA_MIN, REVISAO_DIAS: REVISAO_DIAS, LOJAS: LOJAS, CARGOS: CARGOS, MODULOS: MODULOS,
    mod: mod, loja: loja, trilha: trilha, dataBr: dataBr, db: db, aoMudar: aoMudar, pessoa: pessoa, porCodigo: porCodigo, situacao: situacao,
    liberado: liberado, responder: responder, cadastrar: cadastrar, revisar: revisar, revisao: revisao, tempoTrilha: tempoTrilha, restaurar: restaurar };
})();
