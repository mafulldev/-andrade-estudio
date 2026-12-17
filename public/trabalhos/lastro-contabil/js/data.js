/* LASTRO Contabilidade: portal de documentos por competência.
   Demonstração: empresas, códigos e arquivos fictícios. Nenhum arquivo sai do navegador:
   o portal guarda só nome, tipo e tamanho. Tudo fica no localStorage. */
(function () {
  'use strict';
  var KEY = 'lastro-contabil:v1';
  var memory = null;

  /* documentos pedidos por regime */
  var DOCS = {
    simples: [
      { id: 'extrato', nome: 'Extrato bancário do mês', dica: 'PDF ou OFX de todas as contas da empresa.' },
      { id: 'saidas', nome: 'Notas fiscais emitidas', dica: 'XML ou relatório do emissor.' },
      { id: 'entradas', nome: 'Notas de compra', dica: 'XML das notas de fornecedores.' },
      { id: 'folha', nome: 'Ponto e variáveis da folha', dica: 'Horas extras, faltas, admissões e demissões.' },
      { id: 'despesas', nome: 'Recibos de despesas', dica: 'Aluguel, energia, internet e serviços.' }
    ],
    presumido: [
      { id: 'extrato', nome: 'Extrato bancário do mês', dica: 'PDF ou OFX de todas as contas da empresa.' },
      { id: 'saidas', nome: 'Notas fiscais emitidas', dica: 'XML ou relatório do emissor.' },
      { id: 'entradas', nome: 'Notas de compra', dica: 'XML das notas de fornecedores.' },
      { id: 'estoque', nome: 'Posição de estoque', dica: 'Relatório do sistema no último dia do mês.' },
      { id: 'folha', nome: 'Ponto e variáveis da folha', dica: 'Horas extras, faltas, admissões e demissões.' },
      { id: 'despesas', nome: 'Recibos de despesas', dica: 'Aluguel, energia, internet e serviços.' }
    ],
    mei: [
      { id: 'extrato', nome: 'Extrato bancário do mês', dica: 'PDF da conta usada no negócio.' },
      { id: 'saidas', nome: 'Notas fiscais emitidas', dica: 'Ou o total vendido sem nota, se houver.' }
    ]
  };
  var REGIMES = { simples: 'Simples Nacional', presumido: 'Lucro Presumido', mei: 'MEI' };
  var STATUS = { pendente: 'Pendente', enviado: 'Para conferir', aceito: 'Aceito', recusado: 'Recusado', sem: 'Sem movimento' };
  var MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

  /* ---------- competências ---------- */
  function comp(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2); }
  function competencias() { var out = [], d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - 2); for (var i = 0; i < 3; i++) { out.push(comp(d)); d.setMonth(d.getMonth() + 1); } return out; }
  function rotuloComp(c, curto) { var p = c.split('-'); var m = MESES[+p[1] - 1]; return curto ? m.slice(0, 3) + '/' + p[0].slice(2) : m + ' de ' + p[0]; }
  /* documentos da competência M vencem no dia 10 do mês seguinte */
  function prazo(c) { var p = c.split('-'); return new Date(+p[0], +p[1], 10, 23, 59); }
  function rotuloPrazo(c) { var d = prazo(c); return ('0' + d.getDate()).slice(-2) + '/' + ('0' + (d.getMonth() + 1)).slice(-2); }
  function atrasado(c) { return Date.now() > prazo(c).getTime(); }

  /* ---------- armazenamento ---------- */
  function ler() { try { var raw = localStorage.getItem(KEY); if (raw) return JSON.parse(raw); } catch (e) { if (memory) return memory; } return null; }
  var ouvintes = [];
  function gravar(d) { memory = d; try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) {} ouvintes.forEach(function (fn) { fn(d); }); }
  function aoMudar(fn) { ouvintes.push(fn); window.addEventListener('storage', function (e) { if (e.key === KEY || e.key === null) fn(db()); }); }
  function db() { var d = ler(); if (!d || d.versao !== 1) { d = semear(); gravar(d); } return d; }

  function empresaPorCodigo(cod) {
    var c = String(cod || '').trim().toUpperCase().replace(/\s+/g, '');
    return db().empresas.filter(function (e) { return e.codigo === c; })[0] || null;
  }
  function empresa(id) { return db().empresas.filter(function (e) { return e.id === id; })[0] || null; }

  /* ---------- isolamento: o portal só lê por aqui ---------- */
  function itensDaEmpresa(empId, c) {
    return db().itens.filter(function (i) { return i.empresa === empId && (!c || i.comp === c); });
  }
  function trilhaDaEmpresa(empId) {
    return db().trilha.filter(function (t) { return t.empresa === empId; }).sort(function (a, b) { return b.ts - a.ts; });
  }
  /* confere, para cada empresa, que o portal não devolve nada de outra */
  function testarIsolamento() {
    var d = db(), falhas = [];
    d.empresas.forEach(function (e) {
      itensDaEmpresa(e.id).forEach(function (i) { if (i.empresa !== e.id) falhas.push(e.nome + ' viu item de outra empresa'); });
      trilhaDaEmpresa(e.id).forEach(function (t) { if (t.empresa !== e.id) falhas.push(e.nome + ' viu registro de outra empresa'); });
      if (empresaPorCodigo(e.codigo).id !== e.id) falhas.push('código de ' + e.nome + ' abre outra empresa');
    });
    registrar(d, null, 'escritorio', 'Teste de isolamento: ' + (falhas.length ? falhas.length + ' falha(s)' : 'nenhuma empresa vê dados de outra'));
    gravar(d);
    return { ok: !falhas.length, falhas: falhas, empresas: d.empresas.length };
  }

  function registrar(d, empId, quem, txt, itemId) { d.trilha.push({ id: 't' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), ts: Date.now(), empresa: empId, quem: quem, txt: txt, item: itemId || null }); }
  function item(d, id) { return d.itens.filter(function (i) { return i.id === id; })[0]; }

  /* ---------- ações do cliente ---------- */
  function enviar(empId, itemId, arquivos) {
    var d = db(), i = item(d, itemId);
    if (!i || i.empresa !== empId) return { erro: 'acesso' };
    if (i.status === 'aceito') return { erro: 'aceito' };
    var lista = arquivos.map(function (f) { return { nome: String(f.nome).slice(0, 120), tam: f.tam || 0, tipo: f.tipo || '' }; });
    i.arquivos = (i.arquivos || []).concat(lista);
    i.status = 'enviado'; i.motivo = ''; i.atualizado = Date.now();
    registrar(d, empId, 'cliente', 'Enviou ' + lista.length + (lista.length === 1 ? ' arquivo' : ' arquivos') + ' em "' + i.nome + '" (' + rotuloComp(i.comp, true) + ')', i.id);
    gravar(d); return { item: i };
  }
  function semMovimento(empId, itemId) {
    var d = db(), i = item(d, itemId);
    if (!i || i.empresa !== empId) return { erro: 'acesso' };
    i.status = 'sem'; i.atualizado = Date.now();
    registrar(d, empId, 'cliente', 'Declarou sem movimento em "' + i.nome + '" (' + rotuloComp(i.comp, true) + ')', i.id);
    gravar(d); return { item: i };
  }
  /* ---------- ações do escritório ---------- */
  function conferir(itemId, aceitar, motivo) {
    var d = db(), i = item(d, itemId); if (!i) return null;
    i.status = aceitar ? 'aceito' : 'recusado'; i.motivo = aceitar ? '' : String(motivo || '').slice(0, 200); i.atualizado = Date.now();
    registrar(d, i.empresa, 'escritorio', (aceitar ? 'Aceitou "' : 'Recusou "') + i.nome + '" (' + rotuloComp(i.comp, true) + ')' + (aceitar ? '' : ': ' + i.motivo), i.id);
    gravar(d); return i;
  }
  function textoCobranca(empId, c) {
    var e = empresa(empId), abertos = itensDaEmpresa(empId, c).filter(function (i) { return i.status === 'pendente' || i.status === 'recusado'; });
    if (!abertos.length) return '';
    return 'Olá, ' + e.contato + '. Para fecharmos ' + rotuloComp(c) + ' da ' + e.nome + ', faltam:\n' +
      abertos.map(function (i) { return '• ' + i.nome + (i.status === 'recusado' ? ' (reenviar: ' + i.motivo + ')' : ''); }).join('\n') +
      '\nO prazo é ' + rotuloPrazo(c) + '. É só enviar pelo portal LASTRO com o código da empresa.';
  }
  function registrarCobranca(empId, c, n) {
    var d = db(); d.cobrancas.push({ ts: Date.now(), empresa: empId, comp: c, itens: n });
    registrar(d, empId, 'escritorio', 'Copiou a cobrança de ' + n + (n === 1 ? ' pendência' : ' pendências') + ' de ' + rotuloComp(c, true));
    gravar(d);
  }

  /* ---------- dados de demonstração ---------- */
  function semear() {
    var cs = competencias(), agora = Date.now(), H = 3600e3;
    var d = { versao: 1, empresas: [
      { id: 'e1', nome: 'Padaria Trigo Fino', regime: 'simples', codigo: 'TRIGO-2041', contato: 'Marta', bairro: 'Centro, Sumaré' },
      { id: 'e2', nome: 'Oficina Pistão', regime: 'presumido', codigo: 'PISTAO-7720', contato: 'Renato', bairro: 'Jardim Nova Veneza, Sumaré' },
      { id: 'e3', nome: 'Ateliê Linha Solta', regime: 'mei', codigo: 'LINHA-3318', contato: 'Bia', bairro: 'Remanso Campineiro, Hortolândia' }
    ], itens: [], trilha: [], cobrancas: [] };
    /* estado por competência: 0 = mês fechado, 1 = mês vencido, 2 = mês corrente */
    var plano = {
      e1: [['aceito', 'aceito', 'aceito', 'aceito', 'aceito'], ['aceito', 'aceito', 'enviado', 'pendente', 'recusado'], ['enviado', 'pendente', 'pendente', 'pendente', 'pendente']],
      e2: [['aceito', 'aceito', 'aceito', 'aceito', 'aceito', 'aceito'], ['aceito', 'aceito', 'aceito', 'enviado', 'aceito', 'aceito'], ['pendente', 'pendente', 'enviado', 'pendente', 'pendente', 'pendente']],
      e3: [['aceito', 'aceito'], ['enviado', 'sem'], ['pendente', 'pendente']]
    };
    var nomesArq = { extrato: 'extrato-conta-corrente.pdf', saidas: 'notas-emitidas.zip', entradas: 'xml-fornecedores.zip', folha: 'ponto-funcionarios.xlsx', despesas: 'recibos-despesas.pdf', estoque: 'posicao-estoque.csv' };
    d.empresas.forEach(function (e) {
      cs.forEach(function (c, ci) {
        DOCS[e.regime].forEach(function (doc, di) {
          var st = plano[e.id][ci][di], ts = agora - (3 - ci) * 20 * 24 * H + di * H;
          var it = { id: e.id + '-' + c + '-' + doc.id, empresa: e.id, comp: c, doc: doc.id, nome: doc.nome, status: st, arquivos: [], motivo: '', atualizado: ts };
          if (st !== 'pendente' && st !== 'sem') it.arquivos.push({ nome: nomesArq[doc.id], tam: 180000 + di * 93000, tipo: '' });
          if (st === 'recusado') it.motivo = 'Faltam os recibos da segunda quinzena';
          d.itens.push(it);
          if (it.arquivos.length) d.trilha.push({ id: 's' + d.trilha.length, ts: ts, empresa: e.id, quem: 'cliente', txt: 'Enviou 1 arquivo em "' + doc.nome + '" (' + rotuloComp(c, true) + ')', item: it.id });
          if (st === 'sem') d.trilha.push({ id: 's' + d.trilha.length, ts: ts, empresa: e.id, quem: 'cliente', txt: 'Declarou sem movimento em "' + doc.nome + '" (' + rotuloComp(c, true) + ')', item: it.id });
          if (st === 'aceito' || st === 'recusado') d.trilha.push({ id: 's' + d.trilha.length, ts: ts + 5 * H, empresa: e.id, quem: 'escritorio', txt: (st === 'aceito' ? 'Aceitou "' : 'Recusou "') + doc.nome + '" (' + rotuloComp(c, true) + ')' + (st === 'recusado' ? ': ' + it.motivo : ''), item: it.id });
        });
      });
    });
    d.cobrancas.push({ ts: agora - 6 * 24 * H, empresa: 'e1', comp: cs[1], itens: 2 });
    d.cobrancas.push({ ts: agora - 4 * 24 * H, empresa: 'e2', comp: cs[1], itens: 1 });
    return d;
  }
  function restaurar() { gravar(semear()); }

  function kb(n) { return n > 1048576 ? (n / 1048576).toFixed(1).replace('.', ',') + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB'; }
  function dataHora(ts) { var d = new Date(ts); return ('0' + d.getDate()).slice(-2) + '/' + ('0' + (d.getMonth() + 1)).slice(-2) + ' ' + ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); }

  window.LASTRO = {
    KEY: KEY, DOCS: DOCS, REGIMES: REGIMES, STATUS: STATUS,
    competencias: competencias, rotuloComp: rotuloComp, rotuloPrazo: rotuloPrazo, atrasado: atrasado,
    db: db, aoMudar: aoMudar, empresaPorCodigo: empresaPorCodigo, empresa: empresa,
    itensDaEmpresa: itensDaEmpresa, trilhaDaEmpresa: trilhaDaEmpresa, testarIsolamento: testarIsolamento,
    enviar: enviar, semMovimento: semMovimento, conferir: conferir, textoCobranca: textoCobranca, registrarCobranca: registrarCobranca,
    restaurar: restaurar, kb: kb, dataHora: dataHora
  };
})();
