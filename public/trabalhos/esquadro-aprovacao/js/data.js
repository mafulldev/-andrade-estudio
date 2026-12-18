/* ESQUADRO: aprovação de projeto por versão para marcenarias sob medida.
   Cada ambiente tem versões do desenho. O cliente aprova uma versão específica por link temporário,
   com identidade conferida por código. A oficina só libera o corte da versão aprovada.
   Indicador do guia: peças refeitas por versão errada. Demonstração: clientes e projetos fictícios. */
(function () {
  'use strict';
  var KEY = 'esquadro-aprovacao:v1';
  var DIA = 864e5;
  var VALIDADE = 7; /* dias de validade do link */
  var memory = null;

  var TIPOS_BASE = { portas: 'Portas', gaveteiro: 'Gaveteiro', pia: 'Pia', cooktop: 'Cooktop', torre: 'Torre quente', nicho: 'Nicho aberto' };
  var TIPOS_AEREO = { portas: 'Portas', basculante: 'Basculante', nicho: 'Nicho', vazio: 'Vão livre' };
  var PAPEIS = { cliente: 'Cliente', arquiteta: 'Arquiteta' };
  var MOTIVOS_REFEITA = ['Versão errada na oficina', 'Medida da obra mudou', 'Defeito na chapa', 'Erro de montagem'];

  function dataBr(ts) { return new Date(ts).toLocaleDateString('pt-BR'); }
  function dataHora(ts) { var d = new Date(ts); return d.toLocaleDateString('pt-BR') + ' às ' + d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }); }
  function hoje0() { var d = new Date(); d.setHours(12, 0, 0, 0); return d.getTime(); }

  /* impressão digital da versão: o que foi aprovado fica identificável */
  function digital(v) {
    var s = JSON.stringify([v.base, v.aereo]), h = 5381;
    for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0;
    return h.toString(16).toUpperCase().padStart(8, '0');
  }
  function token(n) { var c = 'abcdefghjkmnpqrstuvwxyz23456789', s = ''; for (var i = 0; i < (n || 10); i++) s += c[Math.floor(Math.random() * c.length)]; return s; }

  /* ---------- armazenamento ---------- */
  function ler() { try { var raw = localStorage.getItem(KEY); if (raw) return JSON.parse(raw); } catch (x) { return memory; } return memory; }
  var ouvintes = [];
  function gravar(d) { memory = d; try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (x) {} ouvintes.forEach(function (fn) { fn(d); }); }
  function aoMudar(fn) { ouvintes.push(fn); window.addEventListener('storage', function (e) { if (e.key === KEY || e.key === null) fn(db()); }); }
  function db() { var d = ler(); if (!d || d.versao !== 1) { d = semear(); gravar(d); } return d; }

  function projeto(id, d) { return (d || db()).projetos.filter(function (p) { return p.id === id; })[0] || null; }
  function ambiente(pid, aid, d) { var p = projeto(pid, d); return p ? p.ambientes.filter(function (a) { return a.id === aid; })[0] || null : null; }
  function ultima(a) { return a.versoes[a.versoes.length - 1]; }
  function versao(a, n) { return a.versoes.filter(function (v) { return v.n === n; })[0] || null; }
  function porToken(t, d) {
    d = d || db(); var r = null;
    d.projetos.forEach(function (p) { p.ambientes.forEach(function (a) { if (a.link && a.link.token === t) r = { p: p, a: a }; }); });
    return r;
  }

  /* situação do ambiente */
  function estado(a) {
    var u = ultima(a);
    if (a.cortado && a.cortado.n === u.n) return { k: 'cortado', txt: 'Cortado na v' + u.n };
    if (a.aprov && a.aprov.n === u.n) return { k: 'aprovado', txt: 'Aprovado na v' + u.n + ', pronto para corte' };
    if (a.aprov && a.aprov.n < u.n) return { k: 'reaprovar', txt: 'v' + u.n + ' sem aceite (aceite antigo era da v' + a.aprov.n + ')' };
    if (a.pedido && a.pedido.n === u.n) return { k: 'ajuste', txt: 'Cliente pediu ajuste na v' + u.n };
    return { k: 'aguardando', txt: 'Aguardando aceite da v' + u.n };
  }
  function linkValido(a) { return !!(a.link && a.link.expira > Date.now()); }

  /* diferenças entre duas versões, em palavras */
  function diff(va, vb) {
    if (!va) return [];
    var out = [];
    [['base', 'Base', TIPOS_BASE], ['aereo', 'Aéreo', TIPOS_AEREO]].forEach(function (z) {
      var A = va[z[0]], B = vb[z[0]], n = Math.max(A.length, B.length);
      for (var i = 0; i < n; i++) {
        var a = A[i], b = B[i], r = z[1] + ' ' + (i + 1) + ': ';
        if (!a) out.push({ zona: z[0], i: i, txt: r + 'módulo novo, ' + z[2][b.t].toLowerCase() + ' de ' + b.l + ' cm' });
        else if (!b) out.push({ zona: z[0], i: i, txt: r + z[2][a.t].toLowerCase() + ' de ' + a.l + ' cm removido' });
        else if (a.t !== b.t && a.l !== b.l) out.push({ zona: z[0], i: i, txt: r + z[2][a.t].toLowerCase() + ' ' + a.l + ' cm virou ' + z[2][b.t].toLowerCase() + ' ' + b.l + ' cm' });
        else if (a.t !== b.t) out.push({ zona: z[0], i: i, txt: r + z[2][a.t].toLowerCase() + ' virou ' + z[2][b.t].toLowerCase() });
        else if (a.l !== b.l) out.push({ zona: z[0], i: i, txt: r + z[2][b.t].toLowerCase() + ' de ' + a.l + ' para ' + b.l + ' cm' });
      }
    });
    return out;
  }

  /* lista de peças da versão: o que a oficina corta */
  function pecas(v) {
    var L = [];
    function add(mod, nome, q, a, b) { L.push({ mod: mod, nome: nome, q: q, med: a.toLocaleString('pt-BR') + ' × ' + b.toLocaleString('pt-BR') }); }
    v.base.forEach(function (m, i) {
      var id = 'B' + (i + 1), alt = m.t === 'torre' ? 220 : 72, prof = m.t === 'torre' ? 58 : 55, int = Math.round((m.l - 3.6) * 10) / 10;
      add(id, 'Lateral', 2, alt, prof); add(id, 'Base e tampo', m.t === 'torre' ? 4 : 2, int, prof); add(id, 'Fundo', 1, m.l, alt);
      if (m.t === 'gaveteiro') add(id, 'Frente de gaveta', 3, Math.round((m.l - 0.4) * 10) / 10, 23.6);
      else if (m.t === 'nicho') add(id, 'Prateleira', 1, int, prof - 2);
      else if (m.t === 'torre') { add(id, 'Porta', 2, Math.round((m.l - 0.4) * 10) / 10, 60); add(id, 'Prateleira', 2, int, prof - 2); }
      else add(id, 'Porta', m.l > 50 ? 2 : 1, Math.round((m.l > 50 ? m.l / 2 - 0.3 : m.l - 0.4) * 10) / 10, 71.6);
    });
    v.aereo.forEach(function (m, i) {
      if (m.t === 'vazio') return;
      var id = 'A' + (i + 1), int = Math.round((m.l - 3.6) * 10) / 10;
      add(id, 'Lateral', 2, 70, 35); add(id, 'Base e tampo', 2, int, 35); add(id, 'Fundo', 1, m.l, 70);
      if (m.t === 'basculante') add(id, 'Porta basculante', 1, Math.round((m.l - 0.4) * 10) / 10, 34.6);
      else if (m.t === 'portas') add(id, 'Porta', m.l > 50 ? 2 : 1, Math.round((m.l > 50 ? m.l / 2 - 0.3 : m.l - 0.4) * 10) / 10, 69.6);
    });
    return L;
  }

  /* ---------- ações da oficina ---------- */
  function registrar(a, txt, quem) { a.hist.push({ ts: Date.now(), txt: txt, quem: quem || 'Oficina' }); }
  function novaVersao(pid, aid, base, aereo, nota) {
    var d = db(), a = ambiente(pid, aid, d), u = ultima(a);
    var v = { n: u.n + 1, ts: Date.now(), autor: 'Renato (projetista)', nota: nota, base: base, aereo: aereo };
    a.versoes.push(v); a.pedido = null;
    registrar(a, 'Versão ' + v.n + ' desenhada: ' + nota + (a.aprov ? '. O aceite da v' + a.aprov.n + ' não vale para esta versão' : ''), 'Renato');
    gravar(d); return v;
  }
  function gerarLink(pid, aid) {
    var d = db(), a = ambiente(pid, aid, d);
    a.link = { token: token(10), criado: Date.now(), expira: Date.now() + VALIDADE * DIA };
    registrar(a, 'Link de aprovação gerado para a v' + ultima(a).n + ', válido até ' + dataBr(a.link.expira));
    gravar(d); return a.link;
  }
  function liberarCorte(pid, aid) {
    var d = db(), a = ambiente(pid, aid, d), u = ultima(a);
    if (!a.aprov || a.aprov.n !== u.n) return { erro: 'A v' + u.n + ' ainda não foi aprovada. O corte só sai da versão aprovada.' };
    a.cortado = { n: u.n, ts: Date.now(), digital: digital(u) };
    registrar(a, 'Plano de corte da v' + u.n + ' liberado para a oficina (' + digital(u) + ')');
    gravar(d); return { ok: true };
  }
  function registrarRefeita(pid, aid, qtd, motivo) {
    var d = db(), p = projeto(pid, d);
    d.refeitas.push({ ts: Date.now(), proj: pid, amb: aid, qtd: qtd, motivo: motivo, cliente: p.cliente });
    gravar(d);
  }

  /* ---------- ações do cliente (página do link) ---------- */
  function codigoPara(p, quem) { /* na versão real o código vai por e-mail; na demo é fixo e aparece na tela */ return '4821'; }
  function aprovar(t, quem, codigo, conferiu) {
    var d = db(), r = porToken(t, d);
    if (!r) return { erro: 'Link não encontrado.' };
    if (r.a.link.expira < Date.now()) return { erro: 'Este link venceu. Peça um novo à marcenaria.' };
    var ap = r.p.aprovadores.filter(function (x) { return x.id === quem; })[0];
    if (!ap) return { erro: 'Escolha quem está aprovando.', campo: 'quem' };
    if (String(codigo).trim() !== codigoPara(r.p, ap)) return { erro: 'Código não confere. Confira o e-mail de ' + ap.nome.split(' ')[0] + '.', campo: 'codigo' };
    if (!conferiu) return { erro: 'Marque que conferiu as medidas desta versão.', campo: 'conferi' };
    var u = ultima(r.a), ac = 'AC-' + (5100 + d.seq++);
    r.a.aprov = { n: u.n, nome: ap.nome, papel: ap.papel, ts: Date.now(), digital: digital(u), codigo: ac };
    r.a.pedido = null;
    registrar(r.a, 'Versão ' + u.n + ' aprovada por ' + ap.nome + ' (' + PAPEIS[ap.papel].toLowerCase() + '), código conferido. Comprovante ' + ac, ap.nome);
    gravar(d); return { ok: true, aprov: r.a.aprov, p: r.p, a: r.a };
  }
  function pedirAjuste(t, quem, texto) {
    var d = db(), r = porToken(t, d);
    if (!r || r.a.link.expira < Date.now()) return { erro: 'Este link venceu.' };
    var ap = r.p.aprovadores.filter(function (x) { return x.id === quem; })[0];
    if (!ap) return { erro: 'Escolha quem está pedindo o ajuste.', campo: 'quem' };
    if (String(texto || '').trim().length < 5) return { erro: 'Descreva o ajuste.', campo: 'texto' };
    r.a.pedido = { n: ultima(r.a).n, nome: ap.nome, txt: texto.trim(), ts: Date.now() };
    registrar(r.a, 'Ajuste pedido por ' + ap.nome + ': ' + texto.trim(), ap.nome);
    gravar(d); return { ok: true };
  }

  /* indicador: peças refeitas por versão errada, por mês */
  function indicador() {
    var d = db(), meses = [], h = new Date(hoje0());
    for (var k = 7; k >= 0; k--) { var m = new Date(h.getFullYear(), h.getMonth() - k, 1); meses.push({ ini: m.getTime(), fim: new Date(m.getFullYear(), m.getMonth() + 1, 1).getTime(), rot: m.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', ''), errada: 0, outras: 0 }); }
    d.refeitas.forEach(function (r) { meses.forEach(function (m) { if (r.ts >= m.ini && r.ts < m.fim) { if (r.motivo === MOTIVOS_REFEITA[0]) m.errada += r.qtd; else m.outras += r.qtd; } }); });
    var antes = meses.filter(function (m) { return m.ini < d.inicio; }), depois = meses.filter(function (m) { return m.ini >= d.inicio; });
    function media(l) { return l.length ? l.reduce(function (a, m) { return a + m.errada; }, 0) / l.length : 0; }
    return { meses: meses, mediaAntes: media(antes), mediaDepois: media(depois), inicio: d.inicio, custoPeca: d.custoPeca };
  }

  /* ---------- semente ---------- */
  function B(t, l) { return { t: t, l: l }; }
  function semear() {
    var h = hoje0(), agora = Date.now(), d = { versao: 1, seq: 0, custoPeca: 85, projetos: [], refeitas: [] };
    d.inicio = new Date(new Date(h).getFullYear(), new Date(h).getMonth() - 2, 1).getTime();
    function amb(id, nome, versoes, extra) {
      var a = { id: id, nome: nome, versoes: [], aprov: null, cortado: null, pedido: null, link: null, hist: [] };
      versoes.forEach(function (v, i) { var ts = h - (versoes.length - i) * 4 * DIA - 3 * DIA; a.versoes.push({ n: i + 1, ts: ts, autor: 'Renato (projetista)', nota: v[2], base: v[0], aereo: v[1] }); a.hist.push({ ts: ts, txt: 'Versão ' + (i + 1) + ' desenhada: ' + v[2], quem: 'Renato' }); });
      Object.keys(extra || {}).forEach(function (k) { a[k] = extra[k]; });
      return a;
    }
    function ap(a, n, nome, papel, dias) {
      var v = versao(a, n); a.aprov = { n: n, nome: nome, papel: papel, ts: h - dias * DIA + 3.6e6 * 3, digital: digital(v), codigo: 'AC-' + (5000 + d.seq++) };
      a.hist.push({ ts: a.aprov.ts, txt: 'Versão ' + n + ' aprovada por ' + nome + ' (' + PAPEIS[papel].toLowerCase() + '), código conferido. Comprovante ' + a.aprov.codigo, quem: nome });
    }
    function lk(a, diasAtras, tok) { a.link = { token: tok, criado: agora - diasAtras * DIA, expira: agora + (VALIDADE - diasAtras) * DIA }; }

    var coz1 = [[B('torre', 60), B('gaveteiro', 60), B('pia', 120), B('cooktop', 90), B('portas', 40)], [B('vazio', 60), B('portas', 60), B('basculante', 120), B('vazio', 90), B('portas', 40)]];
    var coz2 = [[B('torre', 60), B('gaveteiro', 80), B('pia', 120), B('cooktop', 90), B('portas', 40)], [B('vazio', 60), B('portas', 80), B('basculante', 120), B('vazio', 90), B('portas', 40)]];
    var coz3 = [[B('torre', 60), B('gaveteiro', 80), B('pia', 120), B('cooktop', 70), B('nicho', 30), B('portas', 40)], [B('vazio', 60), B('portas', 80), B('basculante', 120), B('vazio', 70), B('nicho', 30), B('portas', 40)]];
    var prado = { id: 'PR-118', cliente: 'Família Prado', bairro: 'Jardim Bela Vista', aprovadores: [{ id: 'helena', nome: 'Helena Prado', papel: 'cliente', email: 'h•••@prado.example' }, { id: 'lucia', nome: 'Lúcia Faria', papel: 'arquiteta', email: 'l•••@faria.example' }], ambientes: [] };
    var a1 = amb('cozinha', 'Cozinha', [coz1.concat('primeiro desenho'), coz2.concat('gaveteiro passou de 60 para 80 cm'), coz3.concat('cooktop menor e nicho de temperos')]);
    ap(a1, 3, 'Lúcia Faria', 'arquiteta', 1); lk(a1, 2, 'prado7kcoz');
    var a2 = amb('servico', 'Área de serviço', [[[B('portas', 60), B('nicho', 70), B('portas', 50)], [B('portas', 60), B('vazio', 70), B('basculante', 50)], 'primeiro desenho']]);
    lk(a2, 1, 'prado3serv');
    prado.ambientes.push(a1, a2);

    var clin = { id: 'PR-121', cliente: 'Clínica Sorriso Leve', bairro: 'Centro', aprovadores: [{ id: 'renata', nome: 'Renata Lobo', papel: 'cliente', email: 'r•••@sorrisoleve.example' }], ambientes: [] };
    var c1 = amb('recepcao', 'Balcão da recepção', [[[B('gaveteiro', 50), B('portas', 100), B('nicho', 60)], [], 'primeiro desenho'], [[B('gaveteiro', 50), B('portas', 120), B('nicho', 40)], [], 'porta central mais larga para a impressora']]);
    ap(c1, 1, 'Renata Lobo', 'cliente', 6); lk(c1, 1, 'sorriso2rc');
    clin.ambientes.push(c1);

    var moura = { id: 'PR-124', cliente: 'Apartamento Moura', bairro: 'Vila Rehder', aprovadores: [{ id: 'caio', nome: 'Caio Moura', papel: 'cliente', email: 'c•••@moura.example' }], ambientes: [] };
    var m1 = amb('dormitorio', 'Dormitório casal', [[[B('portas', 90), B('gaveteiro', 60), B('portas', 90)], [B('portas', 90), B('portas', 60), B('portas', 90)], 'primeiro desenho'], [[B('portas', 90), B('gaveteiro', 80), B('portas', 90)], [B('portas', 90), B('nicho', 80), B('portas', 90)], 'gaveteiro maior e nicho para TV']]);
    ap(m1, 2, 'Caio Moura', 'cliente', 9); m1.cortado = { n: 2, ts: h - 7 * DIA, digital: digital(versao(m1, 2)) }; m1.hist.push({ ts: m1.cortado.ts, txt: 'Plano de corte da v2 liberado para a oficina (' + m1.cortado.digital + ')', quem: 'Oficina' });
    moura.ambientes.push(m1);

    var lins = { id: 'PR-126', cliente: 'Escritório Moura & Lins', bairro: 'Nova Veneza', aprovadores: [{ id: 'teo', nome: 'Téo Lins', papel: 'cliente', email: 't•••@mouralins.example' }], ambientes: [] };
    var l1 = amb('homeoffice', 'Home office', [[[B('gaveteiro', 45), B('nicho', 120), B('portas', 45)], [B('nicho', 45), B('vazio', 120), B('nicho', 45)], 'primeiro desenho']]);
    l1.link = { token: 'lins9venc', criado: agora - 10 * DIA, expira: agora - 3 * DIA };
    lins.ambientes.push(l1);

    var okada = { id: 'PR-127', cliente: 'Família Okada', bairro: 'Parque Itália', aprovadores: [{ id: 'mei', nome: 'Mei Okada', papel: 'cliente', email: 'm•••@okada.example' }, { id: 'lucia', nome: 'Lúcia Faria', papel: 'arquiteta', email: 'l•••@faria.example' }], ambientes: [] };
    var o1 = amb('banheiro', 'Banheiro suíte', [[[B('portas', 60), B('gaveteiro', 40)], [B('portas', 100)], 'primeiro desenho'], [[B('portas', 70), B('gaveteiro', 40)], [B('portas', 110)], 'cuba maior']]);
    ap(o1, 2, 'Mei Okada', 'cliente', 12); o1.cortado = { n: 2, ts: h - 10 * DIA, digital: digital(versao(o1, 2)) }; o1.hist.push({ ts: o1.cortado.ts, txt: 'Plano de corte da v2 liberado para a oficina (' + o1.cortado.digital + ')', quem: 'Oficina' });
    var o2 = amb('cozinha', 'Cozinha', [coz1.concat('primeiro desenho'), [[B('gaveteiro', 60), B('pia', 120), B('cooktop', 90), B('portas', 60)], [B('portas', 60), B('basculante', 120), B('vazio', 90), B('portas', 60)], 'sem torre quente']]);
    o2.pedido = { n: 2, nome: 'Mei Okada', txt: 'Podemos trocar as portas da direita por gaveteiro?', ts: h - DIA }; o2.hist.push({ ts: o2.pedido.ts, txt: 'Ajuste pedido por Mei Okada: ' + o2.pedido.txt, quem: 'Mei Okada' }); lk(o2, 3, 'okada4coz');
    okada.ambientes.push(o1, o2);

    d.projetos.push(prado, clin, moura, lins, okada);
    d.projetos.forEach(function (p) { p.ambientes.forEach(function (a) { a.hist.sort(function (x, y) { return x.ts - y.ts; }); }); });

    /* retrabalho: antes (planilha e WhatsApp) e depois do ESQUADRO */
    var antes = [11, 9, 13, 10, 12], clientes = ['Família Reis', 'Loja Dona Flor', 'Apto Vidal', 'Família Prado', 'Clínica Sorriso Leve', 'Família Okada'];
    var hd = new Date(h);
    antes.forEach(function (q, k) {
      var m = new Date(hd.getFullYear(), hd.getMonth() - 7 + k, 6).getTime();
      d.refeitas.push({ ts: m, proj: '–', amb: '–', qtd: q, motivo: MOTIVOS_REFEITA[0], cliente: clientes[k % 6] });
      d.refeitas.push({ ts: m + 9 * DIA, proj: '–', amb: '–', qtd: 2 + (k % 3), motivo: MOTIVOS_REFEITA[2 + (k % 2)], cliente: clientes[(k + 2) % 6] });
    });
    [[2, 3, 'Apto Vidal'], [1, 2, 'Loja Dona Flor'], [0, 1, 'Família Reis']].forEach(function (x, k) {
      var m = new Date(hd.getFullYear(), hd.getMonth() - x[0], 8).getTime();
      d.refeitas.push({ ts: Math.min(m, h - DIA), proj: '–', amb: '–', qtd: x[1], motivo: MOTIVOS_REFEITA[0], cliente: x[2] });
      d.refeitas.push({ ts: Math.min(m + 5 * DIA, h - DIA), proj: '–', amb: '–', qtd: 2, motivo: MOTIVOS_REFEITA[1 + k], cliente: clientes[k] });
    });
    return d;
  }
  function restaurar() { gravar(semear()); }
  function pedirDemo(x) { var d = db(); d.pedidos = d.pedidos || []; var p = { id: 'EQ-' + (601 + d.pedidos.length), ts: Date.now(), empresa: x.empresa, nome: x.nome, email: x.email }; d.pedidos.unshift(p); gravar(d); return p; }

  window.ESQUADRO = { KEY: KEY, DIA: DIA, VALIDADE: VALIDADE, TIPOS_BASE: TIPOS_BASE, TIPOS_AEREO: TIPOS_AEREO, PAPEIS: PAPEIS, MOTIVOS_REFEITA: MOTIVOS_REFEITA,
    dataBr: dataBr, dataHora: dataHora, db: db, aoMudar: aoMudar, projeto: projeto, ambiente: ambiente, ultima: ultima, versao: versao, porToken: porToken,
    estado: estado, linkValido: linkValido, diff: diff, pecas: pecas, digital: digital, novaVersao: novaVersao, gerarLink: gerarLink, liberarCorte: liberarCorte,
    registrarRefeita: registrarRefeita, aprovar: aprovar, pedirAjuste: pedirAjuste, codigoPara: codigoPara, indicador: indicador, restaurar: restaurar, pedirDemo: pedirDemo };
})();
