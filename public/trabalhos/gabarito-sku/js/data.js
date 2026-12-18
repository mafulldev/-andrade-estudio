/* GABARITO: validação de catálogos industriais para integradores de ERP.
   Recebe o catálogo do fornecedor (CSV ou API por lote), acha unidade, código, EAN, NCM e preço
   inconsistentes, corrige o que é seguro corrigir e pede decisão no resto (caixa versus unidade).
   Cobra por linha com franquia, cota por chave e cache: linha idêntica já validada não consome crédito.
   Demonstração: fornecedores, chaves e catálogos fictícios. */
(function () {
  'use strict';
  var KEY = 'gabarito-sku:v1';
  var DIA = 864e5;
  var FRANQUIA = 50000, EXCEDENTE = 4; /* R$ por mil linhas além da franquia */
  var memory = null;

  var UNIDADES = { UN: ['UN', 'UND', 'UNID', 'UNIDADE', 'PC1', 'PÇ', 'PECA', 'PEÇA'], CX: ['CX', 'CXA', 'CAIXA'], PC: ['PC', 'PCT', 'PACOTE'], M: ['M', 'MT', 'MTS', 'METRO'], KG: ['KG', 'KGS', 'QUILO'], RL: ['RL', 'ROLO'] };
  var COLUNAS = ['sku', 'descricao', 'unidade', 'preco', 'ean', 'ncm'];

  function brl(n) { return 'R$ ' + Number(n).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function dataBr(ts) { return new Date(ts).toLocaleDateString('pt-BR'); }
  function hoje0() { var d = new Date(); d.setHours(12, 0, 0, 0); return d.getTime(); }

  /* ---------- regras ---------- */
  function normUnidade(u) {
    var s = String(u || '').trim().toUpperCase();
    for (var k in UNIDADES) if (UNIDADES[k].indexOf(s) >= 0) return k;
    return null;
  }
  function gtinOk(code) {
    if (!/^\d{8}$|^\d{12,14}$/.test(code)) return false;
    var d = code.split('').map(Number), chk = d.pop(), soma = 0;
    d.reverse().forEach(function (n, i) { soma += n * (i % 2 === 0 ? 3 : 1); });
    return (10 - (soma % 10)) % 10 === chk;
  }
  function lerPreco(p) {
    var s = String(p == null ? '' : p).replace(/R\$\s*/i, '').trim();
    if (!s) return NaN;
    if (/,\d{1,2}$/.test(s)) s = s.replace(/\./g, '').replace(',', '.');
    return /^\d+(\.\d+)?$/.test(s) ? +s : NaN;
  }
  function embalagem(desc) {
    var m = String(desc || '').match(/\b(cx|caixa|pct|pacote|emb)\.?\s*(?:c\/|com|de)?\s*(\d{2,4})\b/i);
    return m ? { tipo: /^p/i.test(m[1]) ? 'PC' : 'CX', fator: +m[2], txt: m[0] } : null;
  }

  /* valida uma linha; devolve achados com correção sugerida */
  function validar(l, vistos) {
    var a = [], out = { sku: String(l.sku || '').trim(), descricao: String(l.descricao || '').trim(), unidade: String(l.unidade || '').trim(), preco: l.preco, ean: String(l.ean || '').replace(/\s/g, ''), ncm: String(l.ncm || '').trim(), fator: l.fator || 1 };
    function ach(campo, nivel, txt, fix) { a.push({ campo: campo, nivel: nivel, txt: txt, fix: fix || null }); }
    if (!out.sku) ach('sku', 'erro', 'SKU vazio');
    else if (vistos[out.sku.toUpperCase()]) ach('sku', 'erro', 'SKU repetido (linha ' + vistos[out.sku.toUpperCase()] + ')');
    if (out.descricao.length < 4) ach('descricao', 'erro', 'Descrição vazia ou curta demais');
    var u = normUnidade(out.unidade);
    if (!u) ach('unidade', 'erro', 'Unidade "' + (out.unidade || 'vazia') + '" desconhecida');
    else if (u !== out.unidade) ach('unidade', 'auto', 'Unidade "' + out.unidade + '" padronizada para ' + u, { unidade: u });
    var p = lerPreco(out.preco);
    if (isNaN(p) || p <= 0) ach('preco', 'erro', 'Preço "' + (out.preco === '' || out.preco == null ? 'vazio' : out.preco) + '" ilegível ou zero');
    else if (/[,R$]/.test(String(out.preco))) ach('preco', 'auto', 'Preço "' + out.preco + '" lido como ' + p.toFixed(2), { preco: p });
    var emb = embalagem(out.descricao);
    if (emb && u === 'UN' && out.fator === 1) {
      ach('unidade', 'decidir', 'A descrição diz "' + emb.txt + '", mas a unidade é UN. O ERP vai entender 1 unidade pelo preço da embalagem inteira.', { unidade: emb.tipo, fator: emb.fator });
    }
    if (out.ean) {
      var e = out.ean.replace(/\D/g, '');
      if (e !== out.ean) ach('ean', 'auto', 'EAN com caracteres extras limpo', { ean: e });
      if (!gtinOk(e)) ach('ean', 'decidir', 'EAN ' + e + ' com dígito verificador errado ou tamanho inválido. Corrigir na origem ou enviar sem EAN.', { ean: '' });
    }
    if (out.ncm) {
      var n = out.ncm.replace(/\D/g, '');
      if (n.length !== 8) ach('ncm', 'erro', 'NCM "' + out.ncm + '" precisa de 8 dígitos');
      else if (n !== out.ncm) ach('ncm', 'auto', 'NCM "' + out.ncm + '" sem pontos: ' + n, { ncm: n });
    } else ach('ncm', 'erro', 'NCM vazio: o ERP fiscal rejeita');
    var nivel = a.some(function (x) { return x.nivel === 'erro'; }) ? 'invalida' : a.some(function (x) { return x.nivel === 'decidir'; }) ? 'decidir' : a.length ? 'corrigida' : 'valida';
    return { orig: l, achados: a, nivel: nivel, sku: out.sku };
  }

  /* aplica correções automáticas e as decisões aceitas */
  function corrigir(r, aceitas) {
    var l = JSON.parse(JSON.stringify(r.orig)); l.fator = l.fator || 1;
    r.achados.forEach(function (x, i) { if (!x.fix) return; if (x.nivel === 'auto' || (x.nivel === 'decidir' && aceitas && aceitas[i])) Object.keys(x.fix).forEach(function (k) { l[k] = x.fix[k]; }); });
    return l;
  }
  function validarLote(linhas, decisoes) {
    var vistos = {}, res = [];
    linhas.forEach(function (l, i) {
      var r = validar(l, vistos);
      r.n = i + 1;
      if (r.sku) vistos[r.sku.toUpperCase()] = vistos[r.sku.toUpperCase()] || r.n;
      var dec = decisoes && decisoes[r.n];
      if (r.nivel !== 'invalida') {
        var c = corrigir(r, dec), r2 = validar(c, {});
        var pend = r.achados.some(function (x, j) { return x.nivel === 'decidir' && !(dec && j in dec); });
        r.final = c; r.depois = pend ? 'decidir' : r2.nivel === 'invalida' ? 'invalida' : 'valida';
      } else r.depois = 'invalida';
      res.push(r);
    });
    var cont = function (k, campo) { return res.filter(function (r) { return r[campo] === k; }).length; };
    return { linhas: res, total: res.length, validasAntes: cont('valida', 'nivel'), validasDepois: cont('valida', 'depois'), decidir: cont('decidir', 'depois'), invalidas: cont('invalida', 'depois') };
  }

  /* ---------- CSV ---------- */
  function lerCsv(txt) {
    var ls = String(txt || '').replace(/\r/g, '').split('\n').filter(function (x) { return x.trim(); });
    if (ls.length < 2) return { erro: 'Cole o catálogo com a linha de títulos e pelo menos uma linha.' };
    var sep = ls[0].indexOf(';') >= 0 ? ';' : ',', cab = ls[0].split(sep).map(function (c) { return c.trim().toLowerCase().replace('descrição', 'descricao').replace('preço', 'preco'); });
    var falta = ['sku', 'descricao', 'unidade', 'preco'].filter(function (c) { return cab.indexOf(c) < 0; });
    if (falta.length) return { erro: 'Faltam colunas: ' + falta.join(', ') + '.' };
    return { linhas: ls.slice(1).map(function (l) { var p = l.split(sep), o = {}; cab.forEach(function (c, i) { o[c] = (p[i] || '').trim(); }); return o; }) };
  }

  /* ---------- armazenamento ---------- */
  function ler() { try { var raw = localStorage.getItem(KEY); if (raw) return JSON.parse(raw); } catch (x) { return memory; } return memory; }
  var ouvintes = [];
  function gravar(d) { memory = d; try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (x) {} ouvintes.forEach(function (fn) { fn(d); }); }
  function aoMudar(fn) { ouvintes.push(fn); window.addEventListener('storage', function (e) { if (e.key === KEY || e.key === null) fn(db()); }); }
  function db() { var d = ler(); if (!d || d.versao !== 1) { d = semear(); gravar(d); } return d; }

  /* impressão da linha para o cache */
  function hash(l) { var s = COLUNAS.map(function (c) { return String(l[c] || '').trim().toUpperCase(); }).join('|'), h = 5381; for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0; return h.toString(36); }

  /* chamada de API simulada: conta créditos por chave, respeita a cota, cache de 30 dias */
  function chamar(chaveId, corpo, origem) {
    var d = db(), k = d.chaves.filter(function (c) { return c.id === chaveId; })[0];
    if (!k || !k.ativa) return { status: 401, corpo: { erro: 'chave_invalida', mensagem: 'Chave revogada ou inexistente.' } };
    var linhas = corpo && corpo.linhas;
    if (!Array.isArray(linhas) || !linhas.length) return { status: 400, corpo: { erro: 'corpo_invalido', mensagem: 'Envie {"linhas": [ ... ]} com pelo menos uma linha.' } };
    if (linhas.length > 5000) return { status: 413, corpo: { erro: 'lote_grande', mensagem: 'Até 5.000 linhas por lote.' } };
    var agora = Date.now(), novas = 0, cache = 0;
    linhas.forEach(function (l) { var h = hash(l); if (d.cache[h] && agora - d.cache[h] < 30 * DIA) cache++; else { novas++; d.cache[h] = agora; } });
    if (k.cota && k.usoMes + novas > k.cota) return { status: 429, corpo: { erro: 'cota_excedida', mensagem: 'Esta chave tem cota de ' + k.cota.toLocaleString('pt-BR') + ' linhas no mês. Usadas: ' + k.usoMes.toLocaleString('pt-BR') + '.' } };
    var r = validarLote(linhas);
    k.usoMes += novas; k.ultima = agora;
    var lote = { id: 'LT-' + (8800 + d.lotes.length), ts: agora, chave: k.id, origem: origem || 'API', fornecedor: corpo.fornecedor || 'Lote via API', linhas: r.total, cobradas: novas, cache: cache, validasAntes: r.validasAntes, validasDepois: r.validasDepois, decidir: r.decidir };
    d.lotes.unshift(lote);
    gravar(d);
    return { status: 200, lote: lote, corpo: { lote: lote.id, linhas: r.total, creditos_usados: novas, em_cache: cache,
      resumo: { validas_antes: r.validasAntes, validas_depois: r.validasDepois, pedem_decisao: r.decidir, invalidas: r.invalidas },
      resultado: r.linhas.slice(0, 5).map(function (x) { return { linha: x.n, sku: x.sku, situacao: x.depois, achados: x.achados.map(function (a) { return a.campo + ': ' + a.txt; }) }; }) } };
  }
  function uso() {
    var d = db(), mes = d.chaves.reduce(function (s, k) { return s + k.usoMes; }, 0);
    return { mes: mes, franquia: FRANQUIA, excedente: Math.max(0, mes - FRANQUIA), custoExcedente: Math.max(0, mes - FRANQUIA) / 1000 * EXCEDENTE };
  }
  function indicador() {
    var d = db(), l = d.lotes, tot = l.reduce(function (s, x) { return s + x.linhas; }, 0);
    return { lotes: l.length, linhas: tot, antes: l.reduce(function (s, x) { return s + x.validasAntes; }, 0) / (tot || 1), depois: l.reduce(function (s, x) { return s + x.validasDepois; }, 0) / (tot || 1), cache: l.reduce(function (s, x) { return s + x.cache; }, 0) / (tot || 1) };
  }
  function novaChave(nome, cota) {
    var d = db(), c = 'abcdefghjkmnpqrstuvwxyz23456789', s = '';
    for (var i = 0; i < 24; i++) s += c[Math.floor(Math.random() * c.length)];
    var k = { id: 'k' + (d.chaves.length + 1), nome: nome, prefixo: 'gb_demo_' + s.slice(0, 4), cota: cota || 0, usoMes: 0, ativa: true, criada: Date.now(), ultima: null };
    d.chaves.push(k); gravar(d); return { chave: k, segredo: 'gb_demo_' + s };
  }
  function revogar(id) { var d = db(); d.chaves.forEach(function (k) { if (k.id === id) k.ativa = false; }); gravar(d); }
  function registrarLote(fornecedor, r) {
    var d = db();
    d.lotes.unshift({ id: 'LT-' + (8800 + d.lotes.length), ts: Date.now(), chave: 'painel', origem: 'CSV no painel', fornecedor: fornecedor, linhas: r.total, cobradas: r.total, cache: 0, validasAntes: r.validasAntes, validasDepois: r.validasDepois, decidir: r.decidir });
    d.chaves[0].usoMes += r.total; gravar(d);
  }

  /* ---------- semente ---------- */
  var CSV_EXEMPLO = [
    'sku;descricao;unidade;preco;ean;ncm',
    'MF-1001;Parafuso sextavado M8x30 zincado CX C/100;UN;48,90;7891234567895;7318.15.00',
    'MF-1002;Parafuso sextavado M10x40 zincado;UND;1,35;7891234567901;73181500',
    'MF-1003;Porca sextavada M8 zincada caixa com 500;CX;62.00;7891234567918;73181600',
    'MF-1004;Arruela lisa 8mm zincada PCT 200;UN;19,80;7891234567925;7318.22.00',
    'MF-1005;Bucha nylon S8 com anel;Unid;0,18;7891234567932;39269090',
    'MF-1006;Barra roscada 3/8 1 metro;MT;R$ 12,40;7891234567949;73181900',
    'MF-1007;Rebite pop 4,0x10 alumínio CX 1000;UN;54,00;78912345679;76169900',
    'MF-1008;Abraçadeira nylon 200mm preta pct c/ 100;PC;14,50;7891234567963;39269090',
    'MF-1001;Parafuso sextavado M8x30 zincado CX C/100;UN;48,90;7891234567895;7318.15.00',
    'MF-1010;Fita isolante 19mm x 20m;RL;6,90;7891234567987;',
    'MF-1011;Chumbador parabolt 3/8x3;UN;0;7891234567994;73181500',
    'MF-1012;Disco de corte 7 pol inox;UN;8.75;7891234568007;68042211'
  ].join('\n');
  function semear() {
    var h = hoje0(), d = { versao: 1, chaves: [], lotes: [], cache: {} };
    d.chaves.push({ id: 'k1', nome: 'Ponte ERP · produção', prefixo: 'gb_demo_p7q2', cota: 0, usoMes: 31480, ativa: true, criada: h - 120 * DIA, ultima: h - 3600e3 });
    d.chaves.push({ id: 'k2', nome: 'Ponte ERP · homologação', prefixo: 'gb_demo_h4m9', cota: 2000, usoMes: 1640, ativa: true, criada: h - 60 * DIA, ultima: h - 2 * DIA });
    d.chaves.push({ id: 'k3', nome: 'Script antigo do estagiário', prefixo: 'gb_demo_x8c1', cota: 500, usoMes: 0, ativa: false, criada: h - 200 * DIA, ultima: h - 95 * DIA });
    var forn = ['Metalfix Fixadores', 'Elétrica Ponto Sul', 'Tintas Serra Azul', 'Hidráulica Vale Norte', 'Ferramentas Kawa', 'Borrachas Itatiba'];
    for (var i = 0; i < 16; i++) {
      var lin = [1200, 340, 4800, 2250, 760, 3100, 980, 5000][i % 8], ant = [0.61, 0.48, 0.72, 0.55, 0.66, 0.52, 0.7, 0.58][i % 8], dep = [0.95, 0.91, 0.97, 0.93, 0.96, 0.9, 0.98, 0.94][i % 8], cache = i % 3 === 0 ? Math.round(lin * 0.22) : Math.round(lin * 0.05);
      d.lotes.push({ id: 'LT-' + (8784 - i), ts: h - i * 1.7 * DIA - 3600e3 * (i % 5), chave: i % 4 === 3 ? 'k2' : 'k1', origem: i % 5 === 2 ? 'CSV no painel' : 'API', fornecedor: forn[i % forn.length], linhas: lin, cobradas: lin - cache, cache: cache, validasAntes: Math.round(lin * ant), validasDepois: Math.round(lin * dep), decidir: Math.round(lin * (1 - dep) * 0.6) });
    }
    return d;
  }
  function restaurar() { gravar(semear()); }
  function pedirTeste(x) { var d = db(); d.pedidos = d.pedidos || []; var p = { id: 'GB-' + (201 + d.pedidos.length), ts: Date.now(), empresa: x.empresa, nome: x.nome, email: x.email }; d.pedidos.unshift(p); gravar(d); return p; }

  window.GABARITO = { KEY: KEY, FRANQUIA: FRANQUIA, EXCEDENTE: EXCEDENTE, COLUNAS: COLUNAS, CSV_EXEMPLO: CSV_EXEMPLO, brl: brl, dataBr: dataBr, db: db, aoMudar: aoMudar,
    gtinOk: gtinOk, normUnidade: normUnidade, lerPreco: lerPreco, embalagem: embalagem, validarLote: validarLote, lerCsv: lerCsv, chamar: chamar, uso: uso, indicador: indicador,
    novaChave: novaChave, revogar: revogar, registrarLote: registrarLote, restaurar: restaurar, pedirTeste: pedirTeste };
})();
