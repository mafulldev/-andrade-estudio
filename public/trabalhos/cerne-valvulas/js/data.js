/* CERNE Válvulas: site em 3 idiomas para exportação. Ficha técnica no idioma do importador, pedido de amostra
   e interesse por país. Os termos técnicos vêm de um glossário que o engenheiro aprova.
   Demonstração: empresa, produtos, importadores e números fictícios. Tudo fica no navegador. */
(function () {
  'use strict';
  var KEY = 'cerne-valvulas:v1';
  var DIA = 864e5;
  var memory = null;
  var IDIOMAS = { pt: 'Português', en: 'English', es: 'Español' };

  /* glossário inicial: termo em português, tradução proposta, situação (ok = aprovado pelo engenheiro) */
  var GLOSS0 = {
    corpo: { pt: 'Corpo', en: ['Body', 'ok'], es: ['Cuerpo', 'ok'] },
    sede: { pt: 'Sede', en: ['Seat', 'ok'], es: ['Asiento', 'ok'] },
    haste: { pt: 'Haste', en: ['Stem', 'ok'], es: ['Vástago', 'ok'] },
    disco: { pt: 'Disco', en: ['Disc', 'ok'], es: ['Disco', 'ok'] },
    portinhola: { pt: 'Portinhola', en: ['Swing disc', 'ok'], es: ['Portezuela', 'pend'] },
    conexao: { pt: 'Conexão', en: ['End connection', 'ok'], es: ['Conexión', 'ok'] },
    dn: { pt: 'Diâmetro nominal', en: ['Nominal size', 'ok'], es: ['Diámetro nominal', 'ok'] },
    pressao: { pt: 'Pressão nominal', en: ['Pressure rating', 'ok'], es: ['Presión nominal', 'ok'] },
    temperatura: { pt: 'Temperatura de trabalho', en: ['Operating temperature', 'ok'], es: ['Temperatura de trabajo', 'ok'] },
    acionamento: { pt: 'Acionamento', en: ['Operation', 'ok'], es: ['Accionamiento', 'ok'] },
    alavanca: { pt: 'Alavanca', en: ['Lever', 'ok'], es: ['Palanca', 'ok'] },
    volante: { pt: 'Volante', en: ['Handwheel', 'ok'], es: ['Volante', 'ok'] },
    redutor: { pt: 'Redutor manual', en: ['Gear operator', 'pend'], es: ['Reductor manual', 'ok'] },
    flangeada: { pt: 'Flangeada', en: ['Flanged', 'ok'], es: ['Bridada', 'ok'] },
    rosca: { pt: 'Rosca', en: ['Threaded', 'ok'], es: ['Roscada', 'ok'] },
    wafer: { pt: 'Wafer (entre flanges)', en: ['Wafer', 'ok'], es: ['Tipo wafer', 'ok'] },
    inox: { pt: 'Aço inoxidável', en: ['Stainless steel', 'ok'], es: ['Acero inoxidable', 'ok'] },
    carbono: { pt: 'Aço carbono', en: ['Carbon steel', 'ok'], es: ['Acero al carbono', 'ok'] },
    nodular: { pt: 'Ferro fundido nodular', en: ['Ductile iron', 'ok'], es: ['Hierro dúctil', 'ok'] },
    plena: { pt: 'Passagem plena', en: ['Full bore', 'ok'], es: ['Paso total', 'ok'] },
    ascendente: { pt: 'Haste ascendente', en: ['Rising stem', 'ok'], es: ['Vástago ascendente', 'ok'] }
  };

  /* especificações: [chave do glossário do rótulo, valor] — valor é texto livre ou {g: chave} para um termo do glossário */
  var PRODUTOS = [
    { id: 'esf', cod: 'CV-310', desenho: 'esfera',
      nome: { pt: 'Válvula esfera tripartida', en: 'Three-piece ball valve', es: 'Válvula de bola tres piezas' },
      uso: { pt: 'Água, óleo, ar e produtos químicos leves em linhas de processo.', en: 'Water, oil, air and mild chemicals in process lines.', es: 'Agua, aceite, aire y químicos suaves en líneas de proceso.' },
      specs: [['dn', '15 – 100 mm (1/2" – 4")'], ['pressao', 'PN 40'], ['corpo', { g: 'inox', extra: ' CF8M (AISI 316)' }], ['sede', 'PTFE'], ['conexao', [{ g: 'rosca' }, ' BSP / NPT']], ['acionamento', { g: 'alavanca' }], ['temperatura', { pt: '−20 °C a 200 °C', en: '−20 °C to 200 °C', es: '−20 °C a 200 °C' }], [null, { g: 'plena' }]] },
    { id: 'gav', cod: 'CV-520', desenho: 'gaveta',
      nome: { pt: 'Válvula gaveta', en: 'Gate valve', es: 'Válvula de compuerta' },
      uso: { pt: 'Bloqueio total em linhas de vapor, água e óleo, sem controle de vazão.', en: 'Full shut-off on steam, water and oil lines, not for throttling.', es: 'Bloqueo total en líneas de vapor, agua y aceite, sin regulación de caudal.' },
      specs: [['dn', '50 – 300 mm (2" – 12")'], ['pressao', { pt: 'ASME Classe 150', en: 'ASME Class 150', es: 'ASME Clase 150' }], ['corpo', { g: 'carbono', extra: ' ASTM A216 WCB' }], ['haste', { g: 'ascendente' }], ['conexao', [{ g: 'flangeada' }, ' ASME B16.5']], ['acionamento', { g: 'volante' }], ['temperatura', { pt: '−29 °C a 425 °C', en: '−29 °C to 425 °C', es: '−29 °C a 425 °C' }]] },
    { id: 'bor', cod: 'CV-640', desenho: 'borboleta',
      nome: { pt: 'Válvula borboleta', en: 'Butterfly valve', es: 'Válvula mariposa' },
      uso: { pt: 'Saneamento, irrigação e ar condicionado central, de 2" a 24".', en: 'Water treatment, irrigation and HVAC, from 2" to 24".', es: 'Saneamiento, riego y climatización central, de 2" a 24".' },
      specs: [['dn', '50 – 600 mm (2" – 24")'], ['pressao', 'PN 16'], ['corpo', { g: 'nodular' }], ['disco', { g: 'inox', extra: ' AISI 304' }], ['sede', 'EPDM'], ['conexao', { g: 'wafer' }], ['acionamento', [{ g: 'alavanca' }, ' / ', { g: 'redutor' }]], ['temperatura', { pt: '−10 °C a 110 °C', en: '−10 °C to 110 °C', es: '−10 °C a 110 °C' }]] },
    { id: 'ret', cod: 'CV-730', desenho: 'retencao',
      nome: { pt: 'Válvula de retenção', en: 'Swing check valve', es: 'Válvula de retención' },
      uso: { pt: 'Impede o retorno do fluxo na saída de bombas e em recalque.', en: 'Prevents backflow at pump discharge and in rising mains.', es: 'Impide el retorno del flujo a la salida de bombas.' },
      specs: [['dn', '50 – 300 mm (2" – 12")'], ['pressao', 'PN 16'], ['corpo', { g: 'carbono', extra: ' ASTM A216 WCB' }], ['portinhola', { g: 'inox', extra: ' AISI 316' }], ['conexao', [{ g: 'flangeada' }, ' ASME B16.5']], ['temperatura', { pt: '−29 °C a 300 °C', en: '−29 °C to 300 °C', es: '−29 °C a 300 °C' }]] }
  ];

  var PAISES = {
    AR: { pt: 'Argentina', en: 'Argentina', es: 'Argentina' }, CL: { pt: 'Chile', en: 'Chile', es: 'Chile' }, PY: { pt: 'Paraguai', en: 'Paraguay', es: 'Paraguay' },
    UY: { pt: 'Uruguai', en: 'Uruguay', es: 'Uruguay' }, PE: { pt: 'Peru', en: 'Peru', es: 'Perú' }, CO: { pt: 'Colômbia', en: 'Colombia', es: 'Colombia' },
    MX: { pt: 'México', en: 'Mexico', es: 'México' }, US: { pt: 'Estados Unidos', en: 'United States', es: 'Estados Unidos' },
    PT: { pt: 'Portugal', en: 'Portugal', es: 'Portugal' }, AO: { pt: 'Angola', en: 'Angola', es: 'Angola' }, ZA: { pt: 'África do Sul', en: 'South Africa', es: 'Sudáfrica' }
  };
  /* território de cada representante (distribuição por território) */
  var TERRITORIOS = [
    { id: 'cone', nome: { pt: 'Cone Sul', en: 'the Southern Cone', es: 'el Cono Sur' }, rep: 'Helena Dutra', paises: ['AR', 'CL', 'PY', 'UY'] },
    { id: 'andes', nome: { pt: 'Andes e México', en: 'the Andes and Mexico', es: 'los Andes y México' }, rep: 'Rafael Ortiz', paises: ['PE', 'CO', 'MX'] },
    { id: 'norte', nome: { pt: 'América do Norte e Europa', en: 'North America and Europe', es: 'América del Norte y Europa' }, rep: 'Marcos Vidal', paises: ['US', 'PT'] },
    { id: 'africa', nome: { pt: 'África', en: 'Africa', es: 'África' }, rep: 'Marcos Vidal', paises: ['AO', 'ZA'] }
  ];
  var STATUS = { nova: 'Nova', enviada: 'Amostra enviada', teste: 'Em teste', pedido: 'Virou pedido', perdida: 'Perdida' };

  function produto(id) { return PRODUTOS.filter(function (p) { return p.id === id; })[0] || null; }
  function territorio(pais) { return TERRITORIOS.filter(function (t) { return t.paises.indexOf(pais) >= 0; })[0] || null; }
  function dataBr(ts) { return new Date(ts).toLocaleDateString('pt-BR'); }

  /* ---------- armazenamento ---------- */
  function ler() { try { var raw = localStorage.getItem(KEY); if (raw) return JSON.parse(raw); } catch (x) { if (memory) return memory; } return null; }
  var ouvintes = [];
  function gravar(d) { memory = d; try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (x) {} ouvintes.forEach(function (fn) { fn(d); }); }
  function aoMudar(fn) { ouvintes.push(fn); window.addEventListener('storage', function (e) { if (e.key === KEY || e.key === null) fn(db()); }); }
  function db() { var d = ler(); if (!d || d.versao !== 1) { d = semear(); gravar(d); } return d; }

  /* termo no idioma: { txt, pend } — pendente mostra a proposta marcada para revisão */
  function termo(chave, lang, d) {
    var g = (d || db()).gloss[chave]; if (!g) return { txt: chave, pend: false };
    if (lang === 'pt') return { txt: g.pt, pend: false };
    return { txt: g[lang][0], pend: g[lang][1] !== 'ok' };
  }
  function valor(v, lang, d) {
    if (v == null) return { txt: '', pend: false };
    if (typeof v === 'string') return { txt: v, pend: false };
    if (v.pt) return { txt: v[lang] || v.pt, pend: false };
    if (Array.isArray(v)) return v.reduce(function (acc, x) { var r = valor(x, lang, d); return { txt: acc.txt + r.txt, pend: acc.pend || r.pend }; }, { txt: '', pend: false });
    var t = termo(v.g, lang, d); return { txt: t.txt + (v.extra || ''), pend: t.pend };
  }
  /* linhas da ficha já traduzidas */
  function ficha(pid, lang) {
    var d = db(), p = produto(pid);
    return p.specs.map(function (s) {
      var rot = s[0] ? termo(s[0], lang, d) : { txt: '', pend: false }, v = valor(s[1], lang, d);
      return { rotulo: rot.txt, valor: v.txt, pend: rot.pend || v.pend };
    });
  }
  function aprovarTermo(chave, lang, texto) {
    var d = db(), g = d.gloss[chave], antes = g[lang][0];
    g[lang] = [String(texto || antes).trim() || antes, 'ok'];
    d.log.unshift({ ts: Date.now(), txt: 'Engenharia aprovou "' + g.pt + '" em ' + IDIOMAS[lang] + ': ' + g[lang][0] + (antes !== g[lang][0] ? ' (era ' + antes + ')' : '') });
    gravar(d);
  }
  function termosPendentes() { var d = db(), n = 0; Object.keys(d.gloss).forEach(function (k) { ['en', 'es'].forEach(function (l) { if (d.gloss[k][l][1] !== 'ok') n++; }); }); return n; }

  function registrarDownload(pid, lang) { var d = db(); d.downloads.push({ ts: Date.now(), p: pid, lang: lang }); gravar(d); }
  function pedirAmostra(x) {
    var d = db(), n = 'AM-' + (240 + d.amostras.length + 1), t = territorio(x.pais);
    var a = { id: n, ts: Date.now(), empresa: x.empresa, contato: x.contato, email: x.email, pais: x.pais, lang: x.lang, p: x.p, qtd: x.qtd, uso: x.uso, status: 'nova', rep: t ? t.rep : 'Marcos Vidal',
      hist: [{ ts: Date.now(), txt: 'Pedido recebido pelo site em ' + IDIOMAS[x.lang] }] };
    d.amostras.unshift(a); gravar(d); return a;
  }
  function atualizarAmostra(id, status) {
    var d = db(), a = d.amostras.filter(function (x) { return x.id === id; })[0]; if (!a) return null;
    a.status = status; a.hist.push({ ts: Date.now(), txt: STATUS[status] }); gravar(d); return a;
  }
  /* indicador do guia: amostras solicitadas por mercado */
  function porPais(dias) {
    var d = db(), lim = Date.now() - (dias || 9999) * DIA, c = {};
    d.amostras.forEach(function (a) { if (a.ts < lim) return; var k = a.pais; c[k] = c[k] || { pais: k, total: 0, pedido: 0 }; c[k].total++; if (a.status === 'pedido') c[k].pedido++; });
    return Object.keys(c).map(function (k) { return c[k]; }).sort(function (a, b) { return b.total - a.total || a.pais.localeCompare(b.pais); });
  }
  function downloadsPorIdioma(dias) { var d = db(), lim = Date.now() - (dias || 9999) * DIA, c = { pt: 0, en: 0, es: 0 }; d.downloads.forEach(function (x) { if (x.ts >= lim) c[x.lang]++; }); return c; }

  function semear() {
    var agora = Date.now(), d = { versao: 1, gloss: {}, downloads: [], amostras: [], log: [] };
    Object.keys(GLOSS0).forEach(function (k) { var g = GLOSS0[k]; d.gloss[k] = { pt: g.pt, en: g.en.slice(), es: g.es.slice() }; });
    var A = [
      ['Hidráulica del Plata', 'Martín Ruiz', 'AR', 'es', 'esf', 20, 'Planta de alimentos', 'pedido', 74],
      ['Aguas Andinas Servicios', 'Paula Soto', 'CL', 'es', 'bor', 10, 'Saneamiento', 'teste', 41],
      ['Riego Guaraní', 'Diego Benítez', 'PY', 'es', 'bor', 6, 'Riego', 'enviada', 22],
      ['Ferretería Industrial Norte', 'Lucía Gómez', 'AR', 'es', 'gav', 4, 'Distribución', 'nova', 3],
      ['Petroquímica Sur', 'Jorge Vera', 'AR', 'es', 'ret', 8, 'Bombas de proceso', 'perdida', 88],
      ['Procesos Lima', 'Ana Quispe', 'PE', 'es', 'esf', 12, 'Minería', 'teste', 30],
      ['Bomba & Válvula SA', 'Carlos Méndez', 'MX', 'es', 'ret', 10, 'Estaciones de bombeo', 'nova', 1],
      ['Gulf Process Supply', 'Emily Carter', 'US', 'en', 'gav', 5, 'Refinery maintenance', 'enviada', 15],
      ['Lusoflux', 'Rui Almeida', 'PT', 'pt', 'esf', 15, 'Indústria de bebidas', 'pedido', 60],
      ['Andes Riego', 'Felipe Rojas', 'CL', 'es', 'esf', 10, 'Riego', 'nova', 5],
      ['Kwanza Águas', 'Nádia Lopes', 'AO', 'pt', 'bor', 8, 'Saneamento', 'teste', 26]
    ];
    A.forEach(function (x, i) {
      var ts = agora - x[8] * DIA, t = territorio(x[2]);
      var a = { id: 'AM-' + (240 + A.length - i), ts: ts, empresa: x[0], contato: x[1], email: x[1].split(' ')[0].toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '') + '@importador.example', pais: x[2], lang: x[3], p: x[4], qtd: x[5], uso: x[6], status: x[7], rep: t.rep,
        hist: [{ ts: ts, txt: 'Pedido recebido pelo site em ' + IDIOMAS[x[3]] }] };
      if (x[7] !== 'nova') a.hist.push({ ts: ts + 3 * DIA, txt: STATUS.enviada });
      if (x[7] === 'teste' || x[7] === 'pedido') a.hist.push({ ts: ts + 12 * DIA, txt: STATUS.teste });
      if (x[7] === 'pedido') a.hist.push({ ts: ts + 40 * DIA, txt: STATUS.pedido });
      if (x[7] === 'perdida') a.hist.push({ ts: ts + 50 * DIA, txt: 'Perdida: escolheu fornecedor local' });
      d.amostras.push(a);
    });
    d.amostras.sort(function (a, b) { return b.ts - a.ts; });
    var langs = ['es', 'es', 'es', 'en', 'pt', 'es', 'en', 'es', 'pt', 'es', 'es', 'en'], ps = ['esf', 'bor', 'gav', 'ret'];
    for (var i = 0; i < 64; i++) d.downloads.push({ ts: agora - ((i * 37) % 88 + 1) * DIA, p: ps[i % 4], lang: langs[i % langs.length] });
    d.log.push({ ts: agora - 20 * DIA, txt: 'Engenharia aprovou "Passagem plena" em Español: Paso total (era Pasaje pleno)' });
    return d;
  }
  function restaurar() { gravar(semear()); }

  window.CERNE = { KEY: KEY, DIA: DIA, IDIOMAS: IDIOMAS, PRODUTOS: PRODUTOS, PAISES: PAISES, TERRITORIOS: TERRITORIOS, STATUS: STATUS,
    produto: produto, territorio: territorio, dataBr: dataBr, db: db, aoMudar: aoMudar, termo: termo, ficha: ficha, aprovarTermo: aprovarTermo,
    termosPendentes: termosPendentes, registrarDownload: registrarDownload, pedirAmostra: pedirAmostra, atualizarAmostra: atualizarAmostra,
    porPais: porPais, downloadsPorIdioma: downloadsPorIdioma, restaurar: restaurar };
})();
