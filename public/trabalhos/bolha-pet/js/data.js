/* BOLHA Banho e Tosa Móvel: rota da van, reservas, lista de espera por bairro.
   Demonstração: tutores, pets e valores fictícios. Tudo fica no navegador. */
(function () {
  'use strict';
  var KEY = 'bolha-pet:v1';
  var memory = null;

  /* a van roda bairros fixos em cada dia da semana (1 = segunda) */
  var ROTA = {
    1: { dia: 'Segunda', cidade: 'Sumaré', bairros: ['Centro', 'Jardim Nova Veneza', 'Parque Rosa e Silva'] },
    2: { dia: 'Terça', cidade: 'Hortolândia', bairros: ['Jardim Amanda', 'Remanso Campineiro', 'Jardim Santa Clara'] },
    3: { dia: 'Quarta', cidade: 'Nova Odessa', bairros: ['Centro de Nova Odessa', 'Jardim Bela Vista', 'Jardim São Jorge'] },
    4: { dia: 'Quinta', cidade: 'Sumaré', bairros: ['Jardim Bom Retiro', 'Matão', 'Jardim Denadai'] },
    5: { dia: 'Sexta', cidade: 'Campinas', bairros: ['Barão Geraldo', 'Taquaral', 'Cambuí'] },
    6: { dia: 'Sábado', cidade: 'Sumaré', bairros: ['Centro', 'Jardim Nova Veneza'] }
  };
  var HORAS = ['08:00', '09:30', '11:00', '13:30', '15:00', '16:30'];
  var HORAS_SAB = ['08:00', '09:30', '11:00'];
  var PORTES = [
    { id: 'P', nome: 'Pequeno', kg: 'até 10 kg' }, { id: 'M', nome: 'Médio', kg: '10 a 20 kg' },
    { id: 'G', nome: 'Grande', kg: '20 a 35 kg' }, { id: 'GG', nome: 'Gigante', kg: 'mais de 35 kg' }
  ];
  var SERVICOS = [
    { id: 'banho', nome: 'Banho', desc: 'Shampoo neutro, secagem, unhas e ouvidos.', preco: { P: 60, M: 75, G: 95, GG: 120 } },
    { id: 'higienica', nome: 'Banho e tosa higiênica', desc: 'O banho completo mais patas, barriga e região íntima.', preco: { P: 80, M: 95, G: 115, GG: 140 } },
    { id: 'tosa', nome: 'Banho e tosa completa', desc: 'Tosa na máquina ou na tesoura, no padrão que você escolher.', preco: { P: 110, M: 130, G: 165, GG: 210 } }
  ];
  var LONGO = 15, HIDRATACAO = 25, SINAL = 20;
  var STATUS = { sinal: 'Aguardando sinal', confirmada: 'Confirmada', concluida: 'Concluída', cancelada: 'Cancelada' };

  function bairros() {
    var out = [];
    Object.keys(ROTA).forEach(function (k) { ROTA[k].bairros.forEach(function (b) { out.push({ bairro: b, cidade: ROTA[k].cidade, wd: +k }); }); });
    return out;
  }
  function diasDoBairro(bairro) { return Object.keys(ROTA).filter(function (k) { return ROTA[k].bairros.indexOf(bairro) >= 0; }).map(Number); }
  function horasDo(iso) { return deIso(iso).getDay() === 6 ? HORAS_SAB : HORAS; }

  /* ---------- datas ---------- */
  var DS = ['dom.', 'seg.', 'ter.', 'qua.', 'qui.', 'sex.', 'sáb.'];
  function iso(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function deIso(s) { var p = s.split('-'); return new Date(+p[0], +p[1] - 1, +p[2], 12); }
  function rotuloDia(s, longo) { var d = deIso(s); return (longo ? ROTA[d.getDay()].dia + ', ' : DS[d.getDay()] + ' ') + ('0' + d.getDate()).slice(-2) + '/' + ('0' + (d.getMonth() + 1)).slice(-2); }
  function proximasDatas(wds, n) {
    var out = [], d = new Date(); d.setHours(12, 0, 0, 0);
    while (out.length < n) { d.setDate(d.getDate() + 1); if (wds.indexOf(d.getDay()) >= 0) out.push(iso(d)); }
    return out;
  }
  function diasDeRota(n) { return proximasDatas([1, 2, 3, 4, 5, 6], n); }
  function hojeIso() { return iso(new Date()); }

  /* ---------- preço ---------- */
  function preco(r) {
    var s = byId(SERVICOS, r.servico); if (!s) return 0;
    return s.preco[r.porte] + (r.pelagem === 'longa' ? LONGO : 0) + (r.hidratacao ? HIDRATACAO : 0);
  }
  function byId(l, id) { for (var i = 0; i < l.length; i++) if (l[i].id === id) return l[i]; return null; }
  function brl(n) { return 'R$ ' + Math.round(n).toLocaleString('pt-BR'); }

  /* ---------- armazenamento ---------- */
  function ler() { try { var raw = localStorage.getItem(KEY); if (raw) return JSON.parse(raw); } catch (e) { if (memory) return memory; } return null; }
  var ouvintes = [];
  function gravar(d) { memory = d; try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) {} ouvintes.forEach(function (fn) { fn(d); }); }
  function aoMudar(fn) { ouvintes.push(fn); window.addEventListener('storage', function (e) { if (e.key === KEY || e.key === null) fn(db()); }); }
  function db() { var d = ler(); if (!d) { d = semear(); gravar(d); } return d; }

  var LETRAS = 'ACDEFGHJKMNPRTUVWXY3479';
  function codigo(pre, lista) { var c; do { c = pre + '-'; for (var i = 0; i < 4; i++) c += LETRAS[Math.floor(Math.random() * LETRAS.length)]; } while (lista.some(function (x) { return x.id === c; })); return c; }

  function ocupado(d, dia, hora, ignorar) {
    return d.reservas.some(function (r) { return r.id !== ignorar && r.dia === dia && r.hora === hora && r.status !== 'cancelada'; });
  }
  function livres(dia) { var d = db(); return horasDo(dia).filter(function (h) { return !ocupado(d, dia, h); }); }

  /* reserva: a vaga é conferida de novo no momento de gravar (evita dupla reserva entre abas) */
  function reservar(dados) {
    var d = db();
    if (ocupado(d, dados.dia, dados.hora)) return { erro: 'ocupado' };
    var r = Object.assign({}, dados, { id: codigo('BO', d.reservas), criado: Date.now(), preco: preco(dados), status: 'sinal', hist: [{ ts: Date.now(), txt: dados.origem === 'espera' ? 'Vaga oferecida da lista de espera do bairro' : 'Reserva feita pelo site' }] });
    d.reservas.push(r); gravar(d); return { reserva: r };
  }
  function atualizar(id, mud, nota) {
    var d = db(), r = d.reservas.filter(function (x) { return x.id === id; })[0]; if (!r) return null;
    for (var k in mud) if (Object.prototype.hasOwnProperty.call(mud, k)) r[k] = mud[k];
    if (nota) r.hist.push({ ts: Date.now(), txt: nota });
    gravar(d); return r;
  }
  function buscar(id) { return db().reservas.filter(function (r) { return r.id === String(id || '').trim().toUpperCase(); })[0] || null; }
  function entrarEspera(dados) {
    var d = db();
    var e = Object.assign({}, dados, { id: codigo('LE', d.espera), criado: Date.now(), status: 'esperando' });
    d.espera.push(e); gravar(d); return e;
  }
  function esperaDoBairro(bairro, dia) {
    return db().espera.filter(function (e) { return e.status === 'esperando' && e.bairro === bairro && (!e.dia || !dia || e.dia === dia); })
      .sort(function (a, b) { return a.criado - b.criado; });
  }
  /* oferece a vaga liberada ao primeiro da fila do mesmo bairro */
  function oferecerVaga(dia, hora, bairro) {
    var fila = esperaDoBairro(bairro, dia);
    if (!fila.length) return { erro: 'sem fila' };
    var e = fila[0];
    var r = reservar({ dia: dia, hora: hora, bairro: e.bairro, pet: e.pet, porte: e.porte, pelagem: e.pelagem, servico: e.servico, hidratacao: false, tutor: e.tutor, origem: 'espera' });
    if (r.erro) return r;
    var d = db(); var x = d.espera.filter(function (y) { return y.id === e.id; })[0]; x.status = 'atendida'; x.reserva = r.reserva.id; gravar(d);
    return { reserva: r.reserva, espera: e };
  }

  /* ---------- dados de demonstração ---------- */
  function semear() {
    var d = { versao: 1, reservas: [], espera: [] };
    var nomes = [['Thor', 'G', 'curta', 'banho', 'Ana Paula'], ['Mel', 'P', 'longa', 'tosa', 'Rodrigo'], ['Paçoca', 'M', 'curta', 'higienica', 'Carla'], ['Luna', 'P', 'longa', 'higienica', 'Felipe'],
      ['Bob', 'GG', 'curta', 'banho', 'Simone'], ['Nina', 'M', 'longa', 'tosa', 'Gustavo'], ['Fred', 'P', 'curta', 'banho', 'Tatiane'], ['Amora', 'M', 'longa', 'higienica', 'Eduardo'],
      ['Zeca', 'G', 'longa', 'tosa', 'Marina'], ['Pipoca', 'P', 'curta', 'higienica', 'Leandro'], ['Bolinha', 'P', 'longa', 'tosa', 'Viviane'], ['Max', 'G', 'curta', 'banho', 'Henrique'],
      ['Belinha', 'M', 'curta', 'banho', 'Priscila'], ['Toddy', 'M', 'longa', 'higienica', 'Júlio'], ['Lola', 'P', 'longa', 'tosa', 'Camila'], ['Rex', 'GG', 'longa', 'banho', 'Douglas']];
    var ruas = ['Rua das Acácias', 'Rua dos Ipês', 'Avenida das Palmeiras', 'Rua do Sol', 'Rua das Margaridas', 'Rua dos Girassóis', 'Rua Primavera', 'Rua das Orquídeas'];
    var dias = diasDeRota(6), k = 0, agora = Date.now();
    var padrao = [[1, 1, 0, 1, 1, 0], [1, 0, 1, 1, 0, 1], [1, 1, 1, 0, 1, 1]];
    dias.forEach(function (dia, di) {
      var wd = deIso(dia).getDay(), bs = ROTA[wd].bairros, hs = horasDo(dia), p = padrao[di % 3];
      hs.forEach(function (h, hi) {
        if (!p[hi]) return;
        var n = nomes[k % nomes.length]; k++;
        var st = di === 0 && hi === 3 ? 'sinal' : 'confirmada';
        var origem = (di === 1 && hi === 2) || (di === 3 && hi === 0) || (di === 4 && hi === 4) ? 'espera' : 'site';
        var r = { id: 'BO-' + ['K7MA', 'R3XT', 'W9PC', 'H4NE', 'D7QU', 'T3VA', 'M9FK', 'P4YC', 'X7RE', 'G3HW', 'N9TD', 'A4KX', 'F7PM', 'U3CR', 'Y9WH', 'C4NT', 'E7DA', 'J3QF', 'V9MX', 'Q4EK', 'R7WA', 'X3MC', 'K9FT', 'D4PU', 'H7NY', 'T3KA', 'P9XE', 'W4CD', 'M7RU', 'G9VA', 'N4QH', 'A3TK'][k % 32],
          dia: dia, hora: h, bairro: bs[Math.floor(hi / 2) % bs.length], pet: n[0], porte: n[1], pelagem: n[2], servico: n[3], hidratacao: k % 4 === 0,
          tutor: { nome: n[4], whats: 'final ' + (3100 + k * 29), rua: ruas[k % ruas.length], obs: k % 5 === 0 ? 'Fica nervoso com secador' : '' },
          origem: origem, criado: agora - (3 + k) * 3600e3, status: st, hist: [] };
        r.preco = preco(r);
        r.hist.push({ ts: r.criado, txt: origem === 'espera' ? 'Vaga oferecida da lista de espera do bairro' : 'Reserva feita pelo site' });
        if (st === 'confirmada') r.hist.push({ ts: r.criado + 600e3, txt: 'Sinal de ' + brl(SINAL) + ' recebido' });
        d.reservas.push(r);
      });
    });
    /* uma reserva cancelada hoje, com vaga ainda livre e fila no mesmo bairro */
    var c = d.reservas.filter(function (r) { return r.dia === dias[1]; })[1];
    if (c) { c.status = 'cancelada'; c.hist.push({ ts: agora - 2 * 3600e3, txt: 'Cancelada pelo tutor: sinal virou crédito' }); }
    var esperas = [['Kiara', 'M', 'longa', 'tosa', 'Bruno'], ['Biscoito', 'P', 'curta', 'banho', 'Elaine'], ['Duque', 'G', 'curta', 'higienica', 'Roberta'], ['Sol', 'P', 'longa', 'higienica', 'Natália'], ['Pretinha', 'M', 'curta', 'banho', 'Sandro']];
    esperas.forEach(function (e, i) {
      var bairro = c && i < 2 ? c.bairro : bairros()[(i * 4) % bairros().length].bairro;
      d.espera.push({ id: 'LE-' + ['H3KA', 'M7PC', 'R4WE', 'T9XU', 'C3NY'][i], bairro: bairro, dia: null, pet: e[0], porte: e[1], pelagem: e[2], servico: e[3],
        tutor: { nome: e[4], whats: 'final ' + (5200 + i * 53), rua: ruas[(i + 3) % ruas.length], obs: '' }, criado: agora - (30 - i * 5) * 3600e3, status: 'esperando' });
    });
    return d;
  }
  function restaurar() { gravar(semear()); }

  window.BOLHA = {
    KEY: KEY, ROTA: ROTA, HORAS: HORAS, PORTES: PORTES, SERVICOS: SERVICOS, LONGO: LONGO, HIDRATACAO: HIDRATACAO, SINAL: SINAL, STATUS: STATUS,
    bairros: bairros, diasDoBairro: diasDoBairro, horasDo: horasDo, rotuloDia: rotuloDia, proximasDatas: proximasDatas, diasDeRota: diasDeRota, deIso: deIso, hojeIso: hojeIso,
    preco: preco, byId: byId, brl: brl, db: db, aoMudar: aoMudar, livres: livres, reservar: reservar, atualizar: atualizar, buscar: buscar,
    entrarEspera: entrarEspera, esperaDoBairro: esperaDoBairro, oferecerVaga: oferecerVaga, restaurar: restaurar
  };
})();
