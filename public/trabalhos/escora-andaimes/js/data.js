/* ESCORA: diretório regional de locação de andaimes. A obra pede cotação a até 3 locadoras, acompanha cada resposta
   e o dono do diretório mede pedidos aceitos por anunciante, concentração de tráfego e contratos transferíveis.
   Demonstração: locadoras, obras e números fictícios. Tudo fica no navegador. */
(function () {
  'use strict';
  var KEY = 'escora-andaimes:v1';
  var DIA = 864e5;
  var PLANO = 390; /* mensalidade do anunciante patrocinador */
  var memory = null;

  var CIDADES = ['Sumaré', 'Hortolândia', 'Campinas', 'Nova Odessa', 'Americana'];
  var TIPOS = {
    fachadeiro: { nome: 'Andaime fachadeiro', un: 'm² de fachada', desc: 'Para reboco, pintura e pastilha em fachada.' },
    tubular: { nome: 'Andaime tubular (torre)', un: 'torres', desc: 'Torre com rodízio para forro, pintura interna e telhado baixo.' },
    escora: { nome: 'Escora metálica', un: 'escoras', desc: 'Para segurar laje e viga durante a cura do concreto.' },
    plataforma: { nome: 'Plataforma e guarda-corpo', un: 'conjuntos', desc: 'Piso metálico e proteção de borda para trabalho em altura.' }
  };
  var FONTES = { google: 'Busca no Google', indicacao: 'Indicação', instagram: 'Instagram', direto: 'Acesso direto' };
  var ST = { enviado: 'Enviado', visto: 'Visto', cotado: 'Cotou', recusado: 'Recusou', fechado: 'Fechou' };

  /* anunciantes: plano patrocinador aparece primeiro, sempre com o selo "Patrocinado" */
  var LOC0 = [
    { id: 'alcada', nome: 'Alçada Andaimes', bairro: 'Jardim Nova Veneza, Sumaré', cidades: ['Sumaré', 'Hortolândia', 'Nova Odessa'], tipos: ['fachadeiro', 'tubular', 'plataforma'], patrocinio: true, desde: 300, contrato: 'direto', transferivel: true, entrega: 'Entrega e montagem em 24 h' },
    { id: 'prumo', nome: 'Prumo Certo Locações', bairro: 'Vila Industrial, Campinas', cidades: ['Campinas', 'Sumaré', 'Hortolândia'], tipos: ['fachadeiro', 'tubular', 'escora', 'plataforma'], patrocinio: true, desde: 210, contrato: 'direto', transferivel: true, entrega: 'Montagem com técnico com NR-35' },
    { id: 'viga', nome: 'Viga Leve Equipamentos', bairro: 'Centro, Americana', cidades: ['Americana', 'Nova Odessa', 'Sumaré'], tipos: ['tubular', 'escora'], patrocinio: true, desde: 150, contrato: 'direto', transferivel: false, entrega: 'Retirada no balcão com desconto' },
    { id: 'escorao', nome: 'Escorão Locadora', bairro: 'Parque Itália, Campinas', cidades: ['Campinas', 'Hortolândia'], tipos: ['escora', 'plataforma'], patrocinio: false, desde: 90, contrato: 'plataforma', transferivel: false, entrega: 'Escoras a partir de 20 unidades' },
    { id: 'patamar', nome: 'Patamar Andaimes', bairro: 'Jardim Amanda, Hortolândia', cidades: ['Hortolândia', 'Sumaré'], tipos: ['fachadeiro', 'tubular'], patrocinio: false, desde: 60, contrato: 'plataforma', transferivel: false, entrega: 'Atende obra pequena a partir de 1 torre' }
  ];

  function dataBr(ts) { return new Date(ts).toLocaleDateString('pt-BR'); }
  function brl(n) { return 'R$ ' + Math.round(n).toLocaleString('pt-BR'); }

  /* ---------- armazenamento ---------- */
  function ler() { try { var raw = localStorage.getItem(KEY); if (raw) return JSON.parse(raw); } catch (x) { if (memory) return memory; } return null; }
  var ouvintes = [];
  function gravar(d) { memory = d; try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (x) {} ouvintes.forEach(function (fn) { fn(d); }); }
  function aoMudar(fn) { ouvintes.push(fn); window.addEventListener('storage', function (e) { if (e.key === KEY || e.key === null) fn(db()); }); }
  function db() { var d = ler(); if (!d || d.versao !== 1) { d = semear(); gravar(d); } return d; }

  function loc(id, d) { return (d || db()).locadoras.filter(function (l) { return l.id === id; })[0] || null; }
  /* quem atende: cidade e tipo; patrocinadores primeiro, depois quem responde mais rápido */
  function atendem(cidade, tipo) {
    var d = db();
    return d.locadoras.filter(function (l) { return l.ativa && l.cidades.indexOf(cidade) >= 0 && l.tipos.indexOf(tipo) >= 0; })
      .map(function (l) { return { l: l, resp: respostaMedia(l.id, d) }; })
      .sort(function (a, b) { return (b.l.patrocinio - a.l.patrocinio) || ((a.resp == null ? 99 : a.resp) - (b.resp == null ? 99 : b.resp)); });
  }
  /* horas médias até a primeira resposta (cotou ou recusou) */
  function respostaMedia(id, d) {
    var hs = []; (d || db()).pedidos.forEach(function (p) { p.envios.forEach(function (e) { if (e.loc === id && e.resp) hs.push((e.resp - p.ts) / 36e5); }); });
    if (!hs.length) return null; return Math.round(hs.reduce(function (a, b) { return a + b; }, 0) / hs.length);
  }

  function pedir(x) {
    var d = db(), n = 'OB-' + (5100 + d.pedidos.length + 1);
    var p = { id: n, ts: Date.now(), obra: { cidade: x.cidade, bairro: x.bairro, tipo: x.tipo, qtd: x.qtd, dias: x.dias, inicio: x.inicio }, contato: { nome: x.nome, whats: x.whats }, fonte: x.fonte || 'direto',
      envios: x.locs.map(function (id) { return { loc: id, status: 'enviado', ts: Date.now() }; }) };
    d.pedidos.unshift(p); gravar(d); return p;
  }
  function buscar(cod) { cod = String(cod || '').trim().toUpperCase(); return db().pedidos.filter(function (p) { return p.id === cod; })[0] || null; }
  /* resposta da locadora: visto, cotado (com valor), recusado (com motivo), fechado */
  function responder(pid, locId, status, extra) {
    var d = db(), p = d.pedidos.filter(function (x) { return x.id === pid; })[0]; if (!p) return null;
    var e = p.envios.filter(function (x) { return x.loc === locId; })[0]; if (!e) return { erro: 'acesso' };
    e.status = status; e.ts = Date.now();
    if ((status === 'cotado' || status === 'recusado') && !e.resp) e.resp = Date.now();
    if (status === 'cotado') e.valor = extra;
    if (status === 'recusado') e.motivo = extra;
    gravar(d); return p;
  }

  /* indicador do guia: pedidos aceitos por anunciante (cotou ou fechou, sobre os recebidos) */
  function aceitos(dias) {
    var d = db(), lim = Date.now() - (dias || 30) * DIA, out = {};
    d.locadoras.forEach(function (l) { out[l.id] = { loc: l, recebidos: 0, aceitos: 0, fechados: 0, semResposta: 0 }; });
    d.pedidos.forEach(function (p) {
      if (p.ts < lim) return;
      p.envios.forEach(function (e) { var o = out[e.loc]; if (!o) return; o.recebidos++; if (e.status === 'cotado' || e.status === 'fechado') o.aceitos++; if (e.status === 'fechado') o.fechados++; if (e.status === 'enviado' || e.status === 'visto') o.semResposta++; });
    });
    return Object.keys(out).map(function (k) { return out[k]; });
  }
  function fontes(dias) {
    var d = db(), lim = Date.now() - (dias || 30) * DIA, c = {}, n = 0;
    d.pedidos.forEach(function (p) { if (p.ts < lim) return; c[p.fonte] = (c[p.fonte] || 0) + 1; n++; });
    return { total: n, por: Object.keys(FONTES).map(function (k) { return { k: k, nome: FONTES[k], n: c[k] || 0, pct: n ? Math.round((c[k] || 0) / n * 100) : 0 }; }).sort(function (a, b) { return b.n - a.n; }) };
  }
  function receita() { return db().locadoras.filter(function (l) { return l.ativa && l.patrocinio; }).length * PLANO; }
  function alternarContrato(id) {
    var d = db(), l = loc(id, d); l.contrato = l.contrato === 'direto' ? 'plataforma' : 'direto'; if (l.contrato !== 'direto') l.transferivel = false;
    d.log.unshift({ ts: Date.now(), txt: l.nome + ': contrato ' + (l.contrato === 'direto' ? 'direto assinado' : 'voltou a ser só o aceite do site') }); gravar(d);
  }
  function alternarTransferivel(id) {
    var d = db(), l = loc(id, d); if (l.contrato !== 'direto') return false; l.transferivel = !l.transferivel;
    d.log.unshift({ ts: Date.now(), txt: l.nome + ': cláusula de transferência ' + (l.transferivel ? 'incluída' : 'retirada') }); gravar(d); return true;
  }

  function semear() {
    var agora = Date.now(), d = { versao: 1, locadoras: [], pedidos: [], log: [] };
    LOC0.forEach(function (l) { var c = JSON.parse(JSON.stringify(l)); c.ativa = true; c.desde = agora - l.desde * DIA; d.locadoras.push(c); });
    var nomes = ['Construtora Ipê', 'Reforma Lima', 'Obra do Sr. Antônio', 'Pinturas Silva', 'Condomínio Flores', 'Eng. Carla Mota', 'Igreja Vila Rica', 'Galpão Rodrigues', 'Clínica Bem Viver', 'Escola Pequeno Passo', 'Mercado Bom Preço', 'Residencial Aurora', 'Oficina Pistão', 'Padaria Trigo Fino', 'Casa da Rua 9', 'Loja Central'];
    var bairros = { 'Sumaré': ['Centro', 'Nova Veneza', 'Maria Antonieta', 'Parque Rosa e Silva'], 'Hortolândia': ['Jardim Amanda', 'Rosolém', 'Centro'], 'Campinas': ['Cambuí', 'Taquaral', 'Ouro Verde'], 'Nova Odessa': ['Centro', 'Jardim Santa Rosa'], 'Americana': ['Centro', 'Vila Galo'] };
    var fts = ['google', 'google', 'google', 'indicacao', 'google', 'instagram', 'google', 'direto', 'google', 'indicacao', 'google', 'google'];
    var tps = ['fachadeiro', 'tubular', 'escora', 'fachadeiro', 'plataforma', 'tubular', 'escora', 'fachadeiro'];
    var ordem = ['Sumaré', 'Sumaré', 'Campinas', 'Hortolândia', 'Sumaré', 'Americana', 'Campinas', 'Nova Odessa', 'Hortolândia', 'Sumaré'];
    var Q = { fachadeiro: [120, 240, 400], tubular: [2, 4, 6], escora: [40, 80, 150], plataforma: [3, 6, 10] };
    var VAL = { fachadeiro: 9, tubular: 180, escora: 3.2, plataforma: 95 }; /* por unidade, por 30 dias */
    for (var i = 0; i < 34; i++) {
      var cid = ordem[i % ordem.length], tp = tps[i % tps.length], bs = bairros[cid], ts = agora - ((i * 53) % 58 + 0.4) * DIA - (i % 5) * 36e5;
      var cand = d.locadoras.filter(function (l) { return l.cidades.indexOf(cid) >= 0 && l.tipos.indexOf(tp) >= 0; });
      if (!cand.length) { tp = 'tubular'; cand = d.locadoras.filter(function (l) { return l.cidades.indexOf(cid) >= 0 && l.tipos.indexOf(tp) >= 0; }); }
      var qtd = Q[tp][i % 3], dias = [30, 60, 90][i % 3];
      var p = { id: 'OB-' + (5100 - 34 + i + 1), ts: ts, obra: { cidade: cid, bairro: bs[i % bs.length], tipo: tp, qtd: qtd, dias: dias, inicio: ts + (5 + i % 10) * DIA }, contato: { nome: nomes[i % nomes.length], whats: 'final ' + (2100 + i * 37) }, fonte: fts[i % fts.length], envios: [] };
      cand.slice(0, 3).forEach(function (l, k) {
        var e = { loc: l.id, status: 'enviado', ts: ts }, r = (i * 7 + k * 3) % 10;
        var lento = l.id === 'patamar' || l.id === 'escorao';
        if (agora - ts > 2 * DIA || r < 6) {
          if (lento && r > 3) e.status = r > 6 ? 'visto' : 'enviado';
          else if (r === 9 || (lento && r === 3)) { e.status = 'recusado'; e.motivo = 'Sem material para essa data'; e.resp = ts + (3 + k * 2) * 36e5; }
          else { e.status = (r < 3 && agora - ts > 10 * DIA) ? 'fechado' : 'cotado'; e.valor = Math.round(qtd * VAL[tp] * (dias / 30) * (0.9 + k * 0.08)); e.resp = ts + ((l.patrocinio ? 2 : 9) + k * 3 + r % 3) * 36e5; }
        }
        p.envios.push(e);
      });
      d.pedidos.push(p);
    }
    d.pedidos.sort(function (a, b) { return b.ts - a.ts; });
    d.log.push({ ts: agora - 45 * DIA, txt: 'Viga Leve Equipamentos assinou contrato direto, ainda sem cláusula de transferência' });
    return d;
  }
  function restaurar() { gravar(semear()); }

  window.ESCORA = { KEY: KEY, DIA: DIA, PLANO: PLANO, CIDADES: CIDADES, TIPOS: TIPOS, FONTES: FONTES, ST: ST, dataBr: dataBr, brl: brl, db: db, aoMudar: aoMudar,
    loc: loc, atendem: atendem, respostaMedia: respostaMedia, pedir: pedir, buscar: buscar, responder: responder, aceitos: aceitos, fontes: fontes, receita: receita,
    alternarContrato: alternarContrato, alternarTransferivel: alternarTransferivel, restaurar: restaurar };
})();
