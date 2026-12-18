/* TRAMA: radar de editais de uniforme escolar.
   Lê o trecho de cada item, extrai tecido, composição e gramatura, cruza com o perfil da confecção
   e só alerta o que ela consegue produzir. Mede a precisão dos alertas e confere uma amostra na fonte.
   Demonstração: órgãos, cidades e editais fictícios. Na versão real a fonte é o PNCP. */
(function () {
  'use strict';
  var KEY = 'trama-editais:v1';
  var DIA = 864e5;
  var memory = null;

  var TECIDOS = {
    malhapv: { nome: 'Malha PV', chaves: ['malha pv', 'poliviscose', 'poliéster e viscose', 'poliester e viscose'] },
    malhapa: { nome: 'Malha PA (algodão)', chaves: ['malha 100% algodão', 'meia malha algodão', 'malha penteada'] },
    brim: { nome: 'Brim', chaves: ['brim'] },
    tactel: { nome: 'Tactel', chaves: ['tactel', 'microfibra'] },
    moletom: { nome: 'Moletom', chaves: ['moletom', 'moletinho'] },
    helanca: { nome: 'Helanca', chaves: ['helanca'] }
  };
  var UFS = ['SP', 'MG', 'PR', 'RJ', 'GO', 'MS', 'SC'];
  var PERFIL0 = {
    tecidos: { malhapv: [160, 180], brim: [240, 280], moletom: [280, 320] },
    ufs: ['SP', 'MG'], prazoMin: 30, pecasMin: 500, pecasMax: 20000, folga: 3
  };

  function dataBr(ts) { return new Date(ts).toLocaleDateString('pt-BR'); }
  function brl(n) { return 'R$ ' + Number(n).toLocaleString('pt-BR', { maximumFractionDigits: 0 }); }
  function hoje0() { var d = new Date(); d.setHours(12, 0, 0, 0); return d.getTime(); }
  function dias(ts) { return Math.round((ts - hoje0()) / DIA); }

  /* ---------- extração do trecho do edital ---------- */
  function extrair(txt) {
    var t = String(txt || ''), low = t.toLowerCase(), r = { tecido: null, gram: null, comp: null, achados: [] };
    Object.keys(TECIDOS).some(function (k) {
      return TECIDOS[k].chaves.some(function (c) { var i = low.indexOf(c); if (i >= 0) { r.tecido = k; r.achados.push([i, i + c.length]); return true; } return false; });
    });
    var g = t.match(/(\d{2,3})(?:[,.]\d+)?\s*(?:g\/m²|g\/m2|gr\/m²|gr\/m2|g\s*\/\s*m²|gramas por metro quadrado|grs?\.?\s*\/\s*m2|g\/m\b)/i);
    if (g) { r.gram = +g[1]; r.achados.push([g.index, g.index + g[0].length]); }
    var c = t.match(/(\d{1,3}\s*%\s*(?:de\s+)?[a-zà-ú]+(?:\s*(?:e|,|\/)\s*\d{1,3}\s*%\s*(?:de\s+)?[a-zà-ú]+)*)/i);
    if (c) { r.comp = c[1].replace(/\s+/g, ' '); r.achados.push([c.index, c.index + c[0].length]); }
    if (!r.tecido && /algod/i.test(t) && /malha/i.test(t)) r.tecido = 'malhapa';
    return r;
  }

  /* ---------- armazenamento ---------- */
  function ler() { try { var raw = localStorage.getItem(KEY); if (raw) return JSON.parse(raw); } catch (x) { return memory; } return memory; }
  var ouvintes = [];
  function gravar(d) { memory = d; try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (x) {} ouvintes.forEach(function (fn) { fn(d); }); }
  function aoMudar(fn) { ouvintes.push(fn); window.addEventListener('storage', function (e) { if (e.key === KEY || e.key === null) fn(db()); }); }
  function db() { var d = ler(); if (!d || d.versao !== 1) { d = semear(); gravar(d); } return d; }
  function lote(id, d) { return (d || db()).lotes.filter(function (l) { return l.id === id; })[0] || null; }

  /* ---------- aderência ao perfil ---------- */
  function aderencia(l, p) {
    p = p || db().perfil;
    var fora = [], quase = [], x = l.ext, faixa = x.tecido && p.tecidos[x.tecido];
    if (!x.tecido) fora.push('tecido não identificado no texto');
    else if (!faixa) fora.push(TECIDOS[x.tecido].nome + ' não está no seu perfil');
    else if (x.gram == null) quase.push('gramatura não informada no item');
    else if (x.gram < faixa[0] || x.gram > faixa[1]) {
      var lim = x.gram < faixa[0] ? faixa[0] : faixa[1];
      if (Math.abs(x.gram - lim) / lim <= 0.05) quase.push(x.gram + ' g/m², perto da sua faixa ' + faixa[0] + '–' + faixa[1]);
      else fora.push(x.gram + ' g/m², fora da faixa ' + faixa[0] + '–' + faixa[1]);
    }
    if (p.ufs.indexOf(l.uf) < 0) fora.push(l.uf + ' fora das UFs atendidas');
    if (l.prazo < p.prazoMin) fora.push('entrega em ' + l.prazo + ' dias, abaixo do seu mínimo de ' + p.prazoMin);
    if (l.pecas < p.pecasMin) fora.push(l.pecas.toLocaleString('pt-BR') + ' peças, abaixo do lote mínimo');
    if (l.pecas > p.pecasMax) fora.push(l.pecas.toLocaleString('pt-BR') + ' peças, acima da capacidade');
    if (dias(l.sessao) < p.folga) { var ds = Math.max(0, dias(l.sessao)); fora.push((ds === 0 ? 'sessão hoje' : 'sessão em ' + ds + (ds === 1 ? ' dia' : ' dias')) + ', sem tempo para proposta'); }
    return { nivel: fora.length ? 'fora' : quase.length ? 'parcial' : 'aderente', motivos: fora.concat(quase) };
  }
  function boletim() {
    var d = db(), out = { aderente: [], parcial: [], fora: [], motivosFora: {} };
    d.lotes.forEach(function (l) {
      var a = aderencia(l, d.perfil); l._a = a; out[a.nivel].push(l);
      if (a.nivel === 'fora') { var m0 = a.motivos[0], m = /perfil$/.test(m0) ? 'Tecido que você não produz' : /g\/m²/.test(m0) ? 'Gramatura fora da sua faixa' : /UFs/.test(m0) ? 'Fora das UFs atendidas' : /entrega/.test(m0) ? 'Prazo de entrega curto demais' : /mínimo/.test(m0) ? 'Lote abaixo do mínimo' : /capacidade/.test(m0) ? 'Lote acima da capacidade' : /sessão/.test(m0) ? 'Sessão sem tempo para proposta' : 'Tecido não identificado'; out.motivosFora[m] = (out.motivosFora[m] || 0) + 1; }
    });
    ['aderente', 'parcial'].forEach(function (k) { out[k].sort(function (a, b) { return a.sessao - b.sessao; }); });
    return out;
  }

  /* indicador do guia: precisão dos alertas (relevante / avaliados) e perdas na amostra */
  function precisao() {
    var d = db(), av = 0, rel = 0;
    d.lotes.forEach(function (l) { var a = aderencia(l, d.perfil); if (a.nivel === 'fora' || !l.aval) return; av++; if (l.aval === 'sim') rel++; });
    var am = d.amostra, omit = am.itens.filter(function (i) { return !i.capturado; });
    return { avaliados: av, relevantes: rel, taxa: av ? rel / av : 0, amostra: am.itens.length, omitidos: omit.length, perda: am.itens.length ? omit.length / am.itens.length : 0, avisadas: omit.filter(function (i) { return i.avisado; }).length };
  }
  function avaliar(id, v) { var d = db(), l = lote(id, d); if (!l) return; l.aval = l.aval === v ? null : v; gravar(d); }
  function salvarPerfil(p) { var d = db(); d.perfil = p; d.log.unshift({ ts: Date.now(), txt: 'Perfil atualizado: ' + Object.keys(p.tecidos).map(function (k) { return TECIDOS[k].nome + ' ' + p.tecidos[k][0] + '–' + p.tecidos[k][1]; }).join(', ') + ' · ' + p.ufs.join(', ') }); gravar(d); }
  function avisarFalha(n) {
    var d = db(), it = d.amostra.itens.filter(function (i) { return i.n === n; })[0]; if (!it || it.avisado) return null;
    it.avisado = Date.now(); d.log.unshift({ ts: Date.now(), txt: 'Falha avisada aos assinantes: ' + it.edital + ' (' + it.motivo + ')' }); gravar(d); return it;
  }
  function conferirAmostra() {
    /* sorteia mais 10 editais da fonte para conferir; na demo, todos capturados */
    var d = db(), base = d.amostra.itens.length;
    for (var i = 0; i < 10; i++) d.amostra.itens.push({ n: base + i + 1, edital: 'PE ' + (300 + base + i) + '/2026', orgao: ORGAOS[(base + i) % ORGAOS.length][0], capturado: true });
    d.amostra.ts = Date.now(); d.log.unshift({ ts: Date.now(), txt: 'Amostra conferida na fonte: mais 10 editais, nenhum omitido' }); gravar(d);
  }

  /* ---------- semente ---------- */
  var ORGAOS = [
    ['Prefeitura de Vale Azul', 'SP'], ['Prefeitura de Serra Clara', 'MG'], ['Prefeitura de Rio Manso', 'SP'], ['Secretaria de Educação de Campo Novo', 'PR'],
    ['Prefeitura de Lagoa Dourada', 'MG'], ['Prefeitura de Santa Aurora', 'SP'], ['Prefeitura de Pedra Branca', 'GO'], ['Consórcio Escolar do Vale Verde', 'SP'],
    ['Prefeitura de Porto Alegre do Sul', 'SC'], ['Prefeitura de Três Pontes', 'MG'], ['Prefeitura de Boa Esperança do Leste', 'RJ'], ['Prefeitura de Ouro Fino Velho', 'MG']
  ];
  var ITENS = [
    ['Camiseta manga curta', 'Camiseta em malha PV, composição 67% poliéster e 33% viscose, gramatura mínima de 170 g/m², gola careca em ribana, estampa do brasão em silk.'],
    ['Calça escolar', 'Calça em brim 100% algodão, gramatura de 260 g/m², cós com elástico, cor azul marinho.'],
    ['Agasalho (blusa)', 'Blusa de moletom flanelado, 50% algodão e 50% poliéster, 300 gr/m2, com capuz e punhos em ribana.'],
    ['Bermuda', 'Bermuda em tactel, 100% poliamida, cor azul royal, com elástico na cintura.'],
    ['Camiseta regata', 'Regata em malha penteada 100% algodão, 150 g/m2, cor branca.'],
    ['Camiseta manga longa', 'Camiseta em poliviscose 65% poliéster e 35% viscose com gramatura de 185 gramas por metro quadrado.'],
    ['Calça de helanca', 'Calça em helanca colegial, 100% poliéster, faixa lateral, gramatura 280 g/m².'],
    ['Jaqueta', 'Jaqueta em brim pesado 100% algodão de 320 g/m², forro em tactel.'],
    ['Camiseta educação física', 'Camiseta em malha PV com 167 g/m², composição 67% poliéster e 33% viscose, manga raglan.'],
    ['Short-saia', 'Short-saia em tactel, cor azul marinho, tamanhos 4 a 16.'],
    ['Camiseta', 'Camiseta em malha poliéster e viscose, gramatura conforme anexo II do termo de referência.'],
    ['Moletom calça', 'Calça de moletom 50% algodão e 50% poliéster, 290 g/m², punho na barra.']
  ];
  function semear() {
    var h = hoje0(), d = { versao: 1, perfil: JSON.parse(JSON.stringify(PERFIL0)), lotes: [], amostra: { ts: h - 2 * DIA, itens: [] }, log: [] };
    for (var i = 0; i < 34; i++) {
      var o = ORGAOS[i % ORGAOS.length], it = ITENS[(i * 5) % ITENS.length];
      var pecas = [800, 2400, 6000, 12000, 300, 26000, 4500, 1500][i % 8], prazo = [45, 30, 60, 20, 40, 35][Math.floor(i / 2) % 6];
      var l = { id: 'L' + (101 + i), edital: 'PE ' + String(40 + i * 3).padStart(3, '0') + '/2026', orgao: o[0], uf: o[1], item: it[0], trecho: it[1], pecas: pecas, prazo: prazo,
        sessao: h + (1 + (i * 7) % 26) * DIA, publicado: h - ((i * 3) % 9) * DIA, valor: Math.round(pecas * [18, 42, 55, 24, 16, 30, 38, 70, 19, 26, 18, 40][(i * 5) % ITENS.length]), aval: null };
      l.ext = extrair(l.trecho);
      d.lotes.push(l);
    }
    /* avaliações anteriores do analista */
    var a = aderencia, perfil = d.perfil, n = 0;
    d.lotes.forEach(function (l) { var r = a(l, perfil); if (r.nivel !== 'fora' && n < 11) { l.aval = n % 6 === 4 ? 'nao' : 'sim'; n++; } });
    /* amostra semanal: 50 editais conferidos manualmente na fonte, 2 omitidos */
    for (var k = 1; k <= 50; k++) d.amostra.itens.push({ n: k, edital: 'PE ' + (200 + k) + '/2026', orgao: ORGAOS[k % ORGAOS.length][0], capturado: true });
    d.amostra.itens[16].capturado = false; d.amostra.itens[16].motivo = 'gramatura só no anexo em PDF escaneado';
    d.amostra.itens[38].capturado = false; d.amostra.itens[38].motivo = 'item publicado como "fardamento", palavra fora do dicionário';
    d.amostra.itens[38].avisado = h - DIA;
    d.log.push({ ts: h - DIA, txt: 'Falha avisada aos assinantes: ' + d.amostra.itens[38].edital + ' (palavra "fardamento" incluída no dicionário)' });
    return d;
  }
  function restaurar() { gravar(semear()); }
  function pedirPiloto(x) { var d = db(); d.pilotos = d.pilotos || []; var p = { id: 'TR-' + (401 + d.pilotos.length), ts: Date.now(), empresa: x.empresa, nome: x.nome, email: x.email }; d.pilotos.unshift(p); gravar(d); return p; }

  window.TRAMA = { KEY: KEY, DIA: DIA, TECIDOS: TECIDOS, UFS: UFS, dataBr: dataBr, brl: brl, dias: dias, hoje0: hoje0, db: db, aoMudar: aoMudar, lote: lote,
    extrair: extrair, aderencia: aderencia, boletim: boletim, precisao: precisao, avaliar: avaliar, salvarPerfil: salvarPerfil, avisarFalha: avisarFalha,
    conferirAmostra: conferirAmostra, restaurar: restaurar, pedirPiloto: pedirPiloto };
})();
