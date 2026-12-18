/* ISOTERMA: pedidos exclusivos de piso para câmara fria, vendidos por território.
   Quem precisa do piso descreve a obra e autoriza o contato; a operação confere intenção
   (critérios de crédito), confirma e-mail, barra duplicados e manda o pedido a um único aplicador
   do território, dentro da cota do plano. O aplicador aceita ou recusa e informa o fechamento.
   Indicador: pedidos aceitos e margem por território.
   Demonstração: empresas, pessoas e valores fictícios. */
(function () {
  'use strict';
  var KEY = 'isoterma-leads:v1';
  var DIA = 864e5;
  var memory = null;
  var CODIGO = '4821';
  var AUTORIZACAO = { versao: 'v2', texto: 'Autorizo a ISOTERMA a enviar este pedido a um único aplicador de piso da minha região, que vai me contatar sobre este orçamento. Posso cancelar a autorização a qualquer momento pelo e-mail de confirmação.' };

  var TERRITORIOS = [
    { id: 'campinas', nome: 'Campinas e região', cidades: ['Campinas', 'Sumaré', 'Hortolândia', 'Paulínia', 'Jundiaí'] },
    { id: 'sorocaba', nome: 'Sorocaba e região', cidades: ['Sorocaba', 'Itu', 'Votorantim'] },
    { id: 'vale', nome: 'Vale do Paraíba', cidades: ['São José dos Campos', 'Taubaté', 'Jacareí'] },
    { id: 'ribeirao', nome: 'Ribeirão Preto e região', cidades: ['Ribeirão Preto', 'Sertãozinho'] }
  ];
  var TIPOS = { resfriado: 'Resfriados, 0 a 5 °C', congelado: 'Congelados, -18 a -25 °C', climatizado: 'Climatizada, 10 a 18 °C' };
  var PRAZOS = { ja: 'Em até 30 dias', tri: 'De 1 a 3 meses', sem: 'De 3 a 6 meses', pesq: 'Só pesquisando preço' };
  var SITUACOES = { nova: 'Câmara nova', reforma: 'Reforma do piso atual', ampliacao: 'Ampliação' };
  var MOTIVOS_DESC = ['Sem intenção de compra', 'Fora da especialidade (não é câmara fria)', 'Dados de contato não conferem', 'Área pequena demais para piso industrial'];
  var MOTIVOS_REC = ['Sem agenda no prazo pedido', 'Cliente não respondeu em 3 tentativas', 'Obra fora do tipo que fazemos'];

  function brl(n) { return 'R$ ' + Number(n).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function brl0(n) { return 'R$ ' + Math.round(n).toLocaleString('pt-BR'); }
  function dataBr(ts) { return new Date(ts).toLocaleDateString('pt-BR'); }
  function horaBr(ts) { return new Date(ts).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }); }
  function hoje0() { var d = new Date(); d.setHours(12, 0, 0, 0); return d.getTime(); }
  function territorioDe(cidade) { return (TERRITORIOS.filter(function (t) { return t.cidades.indexOf(cidade) >= 0; })[0] || {}).id || null; }
  function terr(id) { return TERRITORIOS.filter(function (t) { return t.id === id; })[0]; }

  /* critérios de crédito: a nota que separa pedido com intenção de curiosidade */
  function nota(p) {
    var it = [];
    function c(txt, pts) { it.push({ txt: txt, pts: pts }); }
    if (p.area >= 50) c('Área de ' + p.area + ' m², piso industrial', 2); else if (p.area >= 20) c('Área de ' + p.area + ' m²', 1); else c('Área de ' + p.area + ' m², pequena', -1);
    if (p.prazo === 'ja' || p.prazo === 'tri') c('Prazo: ' + PRAZOS[p.prazo].toLowerCase(), 2); else if (p.prazo === 'pesq') c('Só pesquisando preço', -3);
    if (p.projeto) c('Tem projeto de refrigeração', 1);
    if (p.empresa) c('Empresa informada', 1);
    if (p.verif && p.verif.email) c('E-mail confirmado com código', 2); else c('E-mail não confirmado', -1);
    if (p.tipo === 'congelado') c('Câmara de congelados', 1);
    var pts = it.reduce(function (s, x) { return s + x.pts; }, 0);
    return { pts: pts, itens: it, faixa: pts >= 6 ? 'alta' : pts >= 3 ? 'revisar' : 'baixa' };
  }

  /* ---------- armazenamento ---------- */
  function ler() { try { var raw = localStorage.getItem(KEY); if (raw) return JSON.parse(raw); } catch (x) { return memory; } return memory; }
  var ouvintes = [];
  function gravar(d) { memory = d; try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (x) {} ouvintes.forEach(function (fn) { fn(d); }); }
  function aoMudar(fn) { ouvintes.push(fn); window.addEventListener('storage', function (e) { if (e.key === KEY || e.key === null) fn(db()); }); }
  function db() { var d = ler(); if (!d || d.versao !== 1) { d = semear(); gravar(d); } return d; }

  function duplicado(d, p) {
    var lim = (p.ts || Date.now()) - 90 * DIA;
    var o = d.pedidos.filter(function (x) { return x.id !== p.id && x.ts >= lim && x.ts <= (p.ts || Date.now()) && x.status !== 'revogado' && (x.email.toLowerCase() === p.email.toLowerCase() || (x.telFinal === p.telFinal && x.cidade === p.cidade)); })[0];
    return o ? o.id : null;
  }

  /* ---------- semente ---------- */
  var EMPRESAS = ['Frigorífico Serra Verde', 'Laticínios Boa Nata', 'Distribuidora Polar', 'Sorveteria Gelato Mio', 'Hortifruti Campo Limpo', 'Açougue Boi de Ouro', 'Pescados Maré Alta', 'Farmácia Fórmula Viva', 'Cervejaria Lúpulo Bravo', 'Restaurante Brasa Viva', 'Doceria Açúcar Fino', 'Atacadão Vale Sul', 'Polpas Fruta Pura', 'Frios Bom Corte', 'Cozinha Industrial Prato Feito', 'Mercado Estrela', 'Granja Recanto', 'Peixaria Rio Claro'];
  var PESSOAS = ['Renato Lima', 'Cláudia Mendes', 'Fábio Arruda', 'Juliana Costa', 'Sérgio Takeda', 'Patrícia Rocha', 'Eduardo Faria', 'Lúcia Barros', 'André Pires', 'Mônica Vidal', 'Tiago Moreira', 'Aline Duarte'];
  function semear() {
    var h = hoje0(), d = { versao: 1, seq: 3140, pedidos: [], pedidosTeste: [],
      planos: { campinas: { aplicador: 'Polifrio Pisos Industriais', cota: 8, extra: 0, desde: h - 300 * DIA }, sorocaba: { aplicador: 'Termopiso Sorocaba', cota: 6, extra: 0, desde: h - 150 * DIA }, vale: { aplicador: 'Gelopiso Vale', cota: 6, extra: 2, desde: h - 90 * DIA }, ribeirao: null } };
    var cidades = ['Campinas', 'Sumaré', 'Sorocaba', 'São José dos Campos', 'Hortolândia', 'Itu', 'Paulínia', 'Taubaté', 'Ribeirão Preto', 'Jundiaí', 'Votorantim', 'Jacareí', 'Campinas', 'Sertãozinho'];
    var tipos = ['resfriado', 'congelado', 'resfriado', 'climatizado', 'congelado', 'resfriado'];
    var prazos = ['tri', 'ja', 'sem', 'tri', 'pesq', 'ja', 'tri'];
    var sit = ['nova', 'reforma', 'nova', 'ampliacao', 'reforma'];
    var areas = [85, 140, 36, 220, 18, 64, 120, 48, 300, 26, 72, 160];
    for (var i = 0; i < 42; i++) {
      var cid = cidades[i % cidades.length], ts = h - (42 - i) * 1.35 * DIA - 3600e3 * (i % 9);
      var p = { id: 'IS-' + (d.seq - 42 + i + 1), ts: ts, nome: PESSOAS[i % PESSOAS.length], empresa: i % 7 === 4 ? '' : EMPRESAS[i % EMPRESAS.length], email: PESSOAS[i % PESSOAS.length].split(' ')[0].toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '') + (i + 3) + '@cliente.example',
        telFinal: String(4100 + (i * 37) % 900), cidade: cid, territorio: territorioDe(cid), tipo: tipos[i % tipos.length], area: areas[i % areas.length], situacao: sit[i % sit.length], prazo: prazos[i % prazos.length], projeto: i % 3 !== 1,
        obs: ['Piso atual trincado perto da porta, com gelo acumulado.', 'Câmara nova em galpão alugado, já com painéis comprados.', 'Precisamos de piso com isolamento e rampa para paleteira.', 'Queremos saber prazo e se dá para fazer sem parar a operação.', ''][i % 5],
        autorizacao: { ts: ts, versao: AUTORIZACAO.versao, canal: 'Formulário do site' }, verif: { email: i % 6 !== 2, emailTs: ts + 600e3 }, status: 'novo', hist: [] };
      d.pedidos.push(p);
    }
    /* duplicados: o mesmo contato pedindo de novo */
    [[30, 12], [36, 20], [40, 33]].forEach(function (par) { var a = d.pedidos[par[0]], b = d.pedidos[par[1]]; a.email = b.email; a.nome = b.nome; a.cidade = b.cidade; a.territorio = b.territorio; a.telFinal = b.telFinal; });
    /* histórico: os mais antigos já passaram pelo funil */
    d.pedidos.forEach(function (p, i) {
      if (i >= 32) return;
      var n = nota(p), dup = duplicado(d, p), t = d.planos[p.territorio];
      if (dup) { p.status = 'descartado'; p.duplicadoDe = dup; p.motivo = 'Duplicado de ' + dup; return; }
      if (n.faixa === 'baixa') { p.status = 'descartado'; p.motivo = p.prazo === 'pesq' ? MOTIVOS_DESC[0] : MOTIVOS_DESC[3]; return; }
      if (!t) { p.status = 'aprovado'; p.semAplicador = true; return; }
      p.status = 'enviado'; p.enviadoTs = p.ts + 0.3 * DIA; p.aplicador = t.aplicador;
      var r = (i * 7) % 10;
      if (r < 7) { p.status = 'aceito'; p.aceitoTs = p.enviadoTs + 0.5 * DIA;
        if (i < 26) { if (r < 5) { p.status = 'fechado'; p.valor = Math.round(p.area * (p.tipo === 'congelado' ? 410 : 330) / 100) * 100; p.margem = [22, 28, 18, 25, 31][i % 5]; } else { p.status = 'perdido'; p.motivoPerda = 'Cliente fechou com outra empresa pelo preço'; } } }
      else if (r < 9) { p.status = 'recusado'; p.motivo = MOTIVOS_REC[i % MOTIVOS_REC.length]; }
    });
    d.pedidos.reverse();
    return d;
  }
  function restaurar() { gravar(semear()); }

  /* ---------- pedido público ---------- */
  function conferirPedido(x) {
    if (!x.nome || x.nome.trim().length < 3) return { campo: 'nome', erro: 'Escreva seu nome completo.' };
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(x.email || '')) return { campo: 'email', erro: 'Confira o e-mail: é por ele que confirmamos o pedido.' };
    if (!/^\d{4}$/.test(x.telFinal || '')) return { campo: 'telFinal', erro: 'Escreva os 4 últimos números do telefone.' };
    if (!x.cidade) return { campo: 'cidade', erro: 'Escolha a cidade da obra.' };
    if (!x.tipo) return { campo: 'tipo', erro: 'Escolha o tipo de câmara.' };
    if (!(x.area >= 1)) return { campo: 'area', erro: 'Informe a área aproximada do piso em m².' };
    if (!x.prazo) return { campo: 'prazo', erro: 'Escolha quando pretende fazer a obra.' };
    if (!x.aceite) return { campo: 'aceite', erro: 'Sem a sua autorização não podemos enviar o pedido a um aplicador.' };
    return null;
  }
  function criarPedido(x) {
    var e = conferirPedido(x); if (e) return e;
    var d = db(); d.seq++;
    var p = { id: 'IS-' + d.seq, ts: Date.now(), nome: x.nome.trim(), empresa: (x.empresa || '').trim(), email: x.email.trim(), telFinal: x.telFinal, cidade: x.cidade, territorio: territorioDe(x.cidade), tipo: x.tipo, area: +x.area, situacao: x.situacao || 'nova', prazo: x.prazo, projeto: !!x.projeto, obs: (x.obs || '').trim(),
      autorizacao: { ts: Date.now(), versao: AUTORIZACAO.versao, canal: 'Formulário do site' }, verif: { email: false }, status: 'novo', hist: [] };
    d.pedidos.unshift(p); gravar(d); return { pedido: p };
  }
  function confirmarEmail(id, codigo) {
    var d = db(), p = d.pedidos.filter(function (x) { return x.id === id; })[0];
    if (!p) return { erro: 'Pedido não encontrado.' };
    if (String(codigo).trim() !== CODIGO) return { erro: 'Código errado. Confira o e-mail que enviamos.' };
    p.verif.email = true; p.verif.emailTs = Date.now(); gravar(d); return { pedido: p };
  }
  function revogar(id) {
    var d = db(), p = d.pedidos.filter(function (x) { return x.id === id; })[0];
    p.status = 'revogado'; p.nome = 'Removido a pedido do titular'; p.empresa = ''; p.email = '-'; p.telFinal = '----'; p.obs = ''; p.revogadoTs = Date.now();
    gravar(d); return p;
  }

  /* ---------- operação ---------- */
  function cotaMes(tid) {
    var d = db(), pl = d.planos[tid]; if (!pl) return null;
    var ini = new Date(); ini.setDate(1); ini.setHours(0, 0, 0, 0);
    var usados = d.pedidos.filter(function (p) { return p.territorio === tid && p.enviadoTs && p.enviadoTs >= ini.getTime() && !p.creditado; }).length;
    return { usados: usados, limite: pl.cota + pl.extra, livre: Math.max(0, pl.cota + pl.extra - usados) };
  }
  function enviar(id) {
    var d = db(), p = d.pedidos.filter(function (x) { return x.id === id; })[0], pl = d.planos[p.territorio];
    if (!p.verif.email) return { erro: 'Confirme o e-mail do cliente antes de enviar. Pedido sem confirmação não vai para o aplicador.' };
    var dup = duplicado(d, p); if (dup) return { erro: 'Este contato já pediu em ' + dup + '. Descarte como duplicado para o aplicador não pagar duas vezes.' };
    if (!pl) { p.status = 'aprovado'; p.semAplicador = true; gravar(d); return { aviso: 'Território sem aplicador. O pedido ficou aprovado e aguardando a venda do território.' } }
    var c = cotaMes(p.territorio);
    if (c.livre <= 0) return { erro: 'A cota de ' + c.limite + ' pedidos de ' + pl.aplicador + ' acabou este mês. Libere cota extra ou espere o próximo mês.' };
    p.status = 'enviado'; p.enviadoTs = Date.now(); p.aplicador = pl.aplicador; gravar(d); return { pedido: p };
  }
  function descartar(id, motivo) {
    if (!motivo) return { erro: 'Escolha o motivo do descarte.' };
    var d = db(), p = d.pedidos.filter(function (x) { return x.id === id; })[0];
    var dup = duplicado(d, p);
    p.status = 'descartado'; p.motivo = motivo === 'dup' ? 'Duplicado de ' + dup : motivo; if (motivo === 'dup') p.duplicadoDe = dup; gravar(d); return { pedido: p };
  }
  function cotaExtra(tid, n) { var d = db(); d.planos[tid].extra += n; gravar(d); }
  function venderTerritorio(tid, aplicador) {
    var a = String(aplicador || '').trim(); if (a.length < 3) return { erro: 'Escreva o nome da empresa aplicadora.' };
    var d = db(); d.planos[tid] = { aplicador: a, cota: 6, extra: 0, desde: Date.now() };
    var parados = d.pedidos.filter(function (p) { return p.territorio === tid && p.status === 'aprovado'; });
    parados.forEach(function (p) { p.status = 'enviado'; p.enviadoTs = Date.now(); p.aplicador = a; delete p.semAplicador; });
    gravar(d); return { enviados: parados.length };
  }
  /* lado do aplicador */
  function aceitar(id) { var d = db(), p = d.pedidos.filter(function (x) { return x.id === id; })[0]; p.status = 'aceito'; p.aceitoTs = Date.now(); gravar(d); }
  function recusar(id, motivo) {
    if (!motivo) return { erro: 'Escolha o motivo da recusa.' };
    var d = db(), p = d.pedidos.filter(function (x) { return x.id === id; })[0];
    p.status = 'recusado'; p.motivo = motivo;
    if (motivo === MOTIVOS_REC[1]) p.creditado = true; /* contato que não responde volta como crédito na cota */
    gravar(d); return { pedido: p, creditado: !!p.creditado };
  }
  function fechar(id, valor, margem) {
    valor = +valor; margem = +margem;
    if (!(valor > 0)) return { erro: 'Informe o valor fechado da obra.' };
    if (!(margem > 0 && margem < 80)) return { erro: 'Margem precisa estar entre 1% e 79%.' };
    var d = db(), p = d.pedidos.filter(function (x) { return x.id === id; })[0]; p.status = 'fechado'; p.valor = valor; p.margem = margem; gravar(d); return { pedido: p };
  }
  function perder(id) { var d = db(), p = d.pedidos.filter(function (x) { return x.id === id; })[0]; p.status = 'perdido'; p.motivoPerda = 'Cliente não seguiu com a obra'; gravar(d); }

  /* indicador: pedidos aceitos e margem por território */
  function resultado() {
    var d = db();
    return TERRITORIOS.map(function (t) {
      var ps = d.pedidos.filter(function (p) { return p.territorio === t.id; }), env = ps.filter(function (p) { return p.enviadoTs; });
      var ace = env.filter(function (p) { return ['aceito', 'fechado', 'perdido'].indexOf(p.status) >= 0; }), fec = env.filter(function (p) { return p.status === 'fechado'; });
      var margem = fec.reduce(function (s, p) { return s + p.valor * p.margem / 100; }, 0), pl = d.planos[t.id];
      var meses = pl ? Math.max(1, Math.round((Date.now() - pl.desde) / (30 * DIA))) : 0;
      return { t: t, plano: pl, recebidos: ps.length, enviados: env.length, aceitos: ace.length, taxa: env.length ? ace.length / env.length : 0, fechados: fec.length, valor: fec.reduce(function (s, p) { return s + p.valor; }, 0), margem: margem,
        descartados: ps.filter(function (p) { return p.status === 'descartado'; }).length, parados: ps.filter(function (p) { return p.status === 'aprovado'; }).length, custoAceito: ace.length && pl ? Math.min(meses, 2) * 780 / ace.length : 0 };
    });
  }
  function pedirTeste(x) { var d = db(); var p = { id: 'TR-' + (811 + d.pedidosTeste.length), ts: Date.now(), empresa: x.empresa, territorio: x.territorio, email: x.email }; d.pedidosTeste.unshift(p); gravar(d); return p; }

  window.ISOTERMA = { KEY: KEY, CODIGO: CODIGO, AUTORIZACAO: AUTORIZACAO, TERRITORIOS: TERRITORIOS, TIPOS: TIPOS, PRAZOS: PRAZOS, SITUACOES: SITUACOES, MOTIVOS_DESC: MOTIVOS_DESC, MOTIVOS_REC: MOTIVOS_REC,
    brl: brl, brl0: brl0, dataBr: dataBr, horaBr: horaBr, db: db, aoMudar: aoMudar, terr: terr, territorioDe: territorioDe, nota: nota, duplicado: function (p) { return duplicado(db(), p); },
    conferirPedido: conferirPedido, criarPedido: criarPedido, confirmarEmail: confirmarEmail, revogar: revogar, cotaMes: cotaMes, enviar: enviar, descartar: descartar, cotaExtra: cotaExtra, venderTerritorio: venderTerritorio,
    aceitar: aceitar, recusar: recusar, fechar: fechar, perder: perder, resultado: resultado, restaurar: restaurar, pedirTeste: pedirTeste };
})();
