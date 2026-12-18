/* SERPENTINA: vagas para técnicos de refrigeração, por certificação.
   Começa em uma cidade só (Campinas), com as turmas das escolas técnicas parceiras alimentando a base.
   A vaga paga expira sozinha em 30 dias; o candidato cria alerta por certificação e cidade.
   Indicador: entrevistas por vaga paga.
   Demonstração: empresas, escolas, turmas, vagas e candidatos fictícios. Nenhum alerta é enviado. */
(function () {
  'use strict';
  var KEY = 'serpentina-vagas:v1';
  var DIA = 864e5;
  var VALIDADE = 30;
  var LIMITE_ATIVAS = 3;
  var memory = null;

  var CERTS = { nr10: 'NR-10', nr35: 'NR-35', pmoc: 'PMOC', inflam: 'Fluidos inflamáveis (R-290)', vrf: 'VRF', camara: 'Câmara fria', brasagem: 'Brasagem' };
  var CIDADES = {
    campinas: { nome: 'Campinas e região', ativa: true },
    sorocaba: { nome: 'Sorocaba e região', ativa: false },
    ribeirao: { nome: 'Ribeirão Preto e região', ativa: false }
  };
  var ESCOLAS = [
    { id: 'polo', nome: 'Escola Técnica Polo Frio', bairro: 'Vila Industrial' },
    { id: 'clima', nome: 'Centro de Formação Climatec', bairro: 'Jardim do Trevo' }
  ];
  var TURMAS = [
    { id: 't1', escola: 'polo', nome: 'Refrigeração comercial · noite', formam: 'dez/26', alunos: 14 },
    { id: 't2', escola: 'polo', nome: 'Ar-condicionado split e VRF', formam: 'nov/26', alunos: 11 },
    { id: 't3', escola: 'clima', nome: 'Câmaras frias e PMOC', formam: 'out/26', alunos: 9 },
    { id: 't4', escola: 'clima', nome: 'Instalador de split · sábado', formam: 'fev/27', alunos: 12 }
  ];
  var EMPRESA = { nome: 'Climatiza Bandeirantes', plano: 'Recrutador mensal', preco: 290 };
  var MOTIVOS = ['Sem a certificação pedida', 'Sem disponibilidade no horário', 'Pretensão acima da faixa', 'Não compareceu à entrevista'];

  function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function brl(n) { return 'R$ ' + Math.round(n).toLocaleString('pt-BR'); }
  function dataCurta(ts) { return new Date(ts).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }); }
  function semAcento(s) { return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); }

  function ler() { try { var raw = localStorage.getItem(KEY); if (raw) return JSON.parse(raw); } catch (x) { return memory; } return memory; }
  var ouvintes = [];
  function gravar(d) { memory = d; try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (x) {} ouvintes.forEach(function (fn) { fn(d); }); }
  function aoMudar(fn) { ouvintes.push(fn); window.addEventListener('storage', function (e) { if (e.key === KEY || e.key === null) fn(db()); }); }
  function db() { var d = ler(); if (!d || d.versao !== 1) { d = semear(); gravar(d); } expirar(d); return d; }

  var NOMES = ['Diego Ramos', 'Paulo Henrique Lima', 'Renata Moura', 'Caio Fernandes', 'Wesley Santos', 'Juliana Prado', 'Marcos Vieira', 'Tiago Nunes', 'Bruna Alves', 'Rafael Costa', 'Leandro Dias', 'Felipe Rocha', 'André Souza', 'Gustavo Melo', 'Igor Batista', 'Patrícia Gomes', 'Rodrigo Teixeira', 'Lucas Martins', 'Vinícius Araújo', 'Eduardo Pires', 'Matheus Cardoso', 'Daniel Freitas', 'Jéssica Ribeiro', 'Sérgio Barros', 'Otávio Campos', 'Fábio Correia', 'Henrique Lopes', 'Alex Monteiro', 'Robson Cunha', 'Carla Mendes', 'Júlio Castro', 'Murilo Reis', 'Natália Farias', 'Ricardo Sales', 'Everton Duarte', 'Samuel Azevedo', 'Bruno Pacheco', 'Kevin Moreira'];
  var BAIRROS = ['Vila Industrial', 'Jardim Proença', 'Taquaral', 'Barão Geraldo', 'Jardim Nova Europa', 'Centro', 'Parque Itália', 'Jardim Aurélia', 'Swift', 'Ponte Preta'];

  function semear() {
    var r = mulberry(8080), agora = Date.now(), ks = Object.keys(CERTS);
    var d = { versao: 1, espera: { sorocaba: 17, ribeirao: 9 }, seq: 410, vagas: [], candidatos: [], candidaturas: [], alertas: [], disparos: [], pedidos: [] };
    NOMES.forEach(function (n, i) {
      var tur = i < 30 ? TURMAS[i % 4] : null, certs = ['nr10'];
      if (tur && tur.id === 't2') certs.push('vrf', 'nr35');
      if (tur && tur.id === 't3') certs.push('camara', 'pmoc');
      if (tur && tur.id === 't1') certs.push('brasagem', 'camara');
      if (tur && tur.id === 't4') certs.push('nr35');
      if (r() < 0.4) certs.push('inflam');
      if (r() < 0.25) certs.push('brasagem');
      if (!tur && r() < 0.5) certs.push('pmoc', 'nr35');
      certs = certs.filter(function (c, j) { return certs.indexOf(c) === j; });
      d.candidatos.push({ id: 'c' + i, nome: n, bairro: BAIRROS[i % BAIRROS.length], cidade: 'campinas', certs: certs, turma: tur ? tur.id : null, tel: String(4100 + Math.floor(r() * 5800)), anos: tur ? 0 : 1 + Math.floor(r() * 9) });
    });
    function vaga(o) { d.seq++; o.id = 'VG-' + d.seq; o.cidade = 'campinas'; o.expira = o.criada + VALIDADE * DIA; o.status = o.status || 'ativa'; o.destaque = !!o.destaque; d.vagas.push(o); return o; }
    /* vagas pagas da empresa demo: 4 encerradas e 3 ativas */
    var hist = [
      { titulo: 'Técnico de manutenção PMOC', certs: ['nr10', 'pmoc'], min: 3200, max: 3900, dias: 150, ent: 3, contratou: true },
      { titulo: 'Instalador de split', certs: ['nr10', 'nr35'], min: 2600, max: 3100, dias: 118, ent: 2, contratou: true },
      { titulo: 'Técnico de VRF', certs: ['nr10', 'vrf', 'nr35'], min: 4200, max: 5200, dias: 84, ent: 2, contratou: false },
      { titulo: 'Técnico de câmara fria', certs: ['nr10', 'camara'], min: 3500, max: 4300, dias: 52, ent: 3, contratou: true }
    ];
    hist.forEach(function (h, k) {
      var v = vaga({ empresa: EMPRESA.nome, propria: true, titulo: h.titulo, certs: h.certs, min: h.min, max: h.max, turno: 'Comercial', bairro: 'Jardim do Trevo', criada: agora - h.dias * DIA, status: 'encerrada' });
      var pool = d.candidatos.filter(function (c) { return h.certs.every(function (x) { return c.certs.indexOf(x) >= 0; }); });
      pool.slice(k, k + 5).forEach(function (c, j) {
        d.candidaturas.push({ id: 'ap' + d.candidaturas.length, vaga: v.id, cand: c.id, ts: v.criada + (j + 1) * DIA, etapa: j < h.ent ? (j === 0 && h.contratou ? 'contratado' : 'entrevista') : 'recusado', motivo: j < h.ent ? null : MOTIVOS[j % MOTIVOS.length] });
      });
    });
    var a1 = vaga({ empresa: EMPRESA.nome, propria: true, titulo: 'Técnico de refrigeração comercial', certs: ['nr10', 'camara', 'brasagem'], min: 3400, max: 4100, turno: 'Comercial', bairro: 'Jardim do Trevo', criada: agora - 12 * DIA, destaque: true });
    var a2 = vaga({ empresa: EMPRESA.nome, propria: true, titulo: 'Instalador de split com R-290', certs: ['nr10', 'nr35', 'inflam'], min: 2800, max: 3300, turno: 'Comercial', bairro: 'Jardim do Trevo', criada: agora - 6 * DIA });
    vaga({ empresa: EMPRESA.nome, propria: true, titulo: 'Auxiliar de manutenção PMOC', certs: ['nr10'], min: 2100, max: 2500, turno: 'Comercial', bairro: 'Jardim do Trevo', criada: agora - 27 * DIA });
    [[a1, ['nr10', 'camara', 'brasagem'], 6, 2], [a2, ['nr10', 'nr35', 'inflam'], 4, 1]].forEach(function (x) {
      var pool = d.candidatos.filter(function (c) { return x[1].every(function (k) { return c.certs.indexOf(k) >= 0; }); });
      var extra = d.candidatos.filter(function (c) { return pool.indexOf(c) < 0; }).slice(0, 2);
      pool.slice(0, x[2]).concat(extra).forEach(function (c, j) {
        d.candidaturas.push({ id: 'ap' + d.candidaturas.length, vaga: x[0].id, cand: c.id, ts: x[0].criada + (j + 1) * DIA * 0.6, etapa: j < x[3] ? 'entrevista' : 'nova', motivo: null });
      });
    });
    /* vagas de outras empresas no mural */
    [['Frio Paulista Manutenção', 'Técnico de câmara fria (plantão)', ['nr10', 'camara', 'nr35'], 3800, 4600, 'Escala 12x36', 'Ponte Preta', 9, true],
     ['Gelar Serviços', 'Técnico de VRF pleno', ['nr10', 'vrf', 'nr35'], 4500, 5600, 'Comercial', 'Barão Geraldo', 3, false],
     ['Arcon Instalações', 'Instalador de split', ['nr10', 'nr35'], 2600, 3000, 'Comercial', 'Swift', 15, false],
     ['Climaplan Engenharia', 'Técnico PMOC para shopping', ['nr10', 'pmoc'], 3300, 3800, 'Noturno', 'Parque Itália', 20, false],
     ['Brisa Fria Comercial', 'Ajudante de refrigeração', ['nr10'], 1900, 2300, 'Comercial', 'Centro', 33, false]
    ].forEach(function (x) { vaga({ empresa: x[0], propria: false, titulo: x[1], certs: x[2], min: x[3], max: x[4], turno: x[5], bairro: x[6], criada: agora - x[7] * DIA, destaque: x[8] }); });
    d.alertas = [
      { id: 'al1', email: 'tecnico.vrf@aluno.example', certs: ['vrf'], cidade: 'campinas', ts: agora - 40 * DIA, confirmado: true },
      { id: 'al2', email: 'camara.fria@aluno.example', certs: ['camara'], cidade: 'campinas', ts: agora - 30 * DIA, confirmado: true },
      { id: 'al3', email: 'split.r290@aluno.example', certs: ['inflam'], cidade: 'campinas', ts: agora - 22 * DIA, confirmado: true },
      { id: 'al4', email: 'pmoc.noite@aluno.example', certs: ['pmoc'], cidade: 'campinas', ts: agora - 14 * DIA, confirmado: true },
      { id: 'al5', email: 'iniciante@aluno.example', certs: [], cidade: 'campinas', ts: agora - 8 * DIA, confirmado: true }
    ];
    return d;
  }
  function restaurar() { gravar(semear()); }

  function expirar(d) {
    var mudou = false, agora = Date.now();
    d.vagas.forEach(function (v) { if (v.status === 'ativa' && v.expira < agora) { v.status = 'expirada'; mudou = true; } });
    if (mudou) gravar(d);
  }
  function diasRestantes(v) { return Math.max(0, Math.ceil((v.expira - Date.now()) / DIA)); }
  function porId(arr, id) { return arr.filter(function (x) { return x.id === id; })[0]; }
  function candidato(id) { return porId(db().candidatos, id); }
  function faltam(certsTem, certsPede) { return certsPede.filter(function (c) { return certsTem.indexOf(c) < 0; }); }

  function mural(f) {
    f = f || {};
    var q = semAcento(f.busca);
    return db().vagas.filter(function (v) {
      return v.status === 'ativa' && (!f.cert || v.certs.indexOf(f.cert) >= 0) && (!q || semAcento(v.titulo + ' ' + v.empresa + ' ' + v.bairro).indexOf(q) >= 0);
    }).sort(function (a, b) { return (b.destaque - a.destaque) || (b.criada - a.criada); });
  }
  function candidaturasDe(vagaId) {
    var d = db(), v = porId(d.vagas, vagaId);
    return d.candidaturas.filter(function (a) { return a.vaga === vagaId; }).map(function (a) { var c = porId(d.candidatos, a.cand); return { ap: a, c: c, faltam: faltam(c.certs, v.certs) }; })
      .sort(function (a, b) { return a.faltam.length - b.faltam.length || a.ap.ts - b.ap.ts; });
  }

  /* candidato se candidata pelo mural */
  function candidatar(vagaId, x) {
    var d = db(), v = porId(d.vagas, vagaId), e = [];
    if (!v || v.status !== 'ativa') return { erro: 'Esta vaga não está mais aberta.' };
    if (String(x.nome || '').trim().length < 3) e.push({ campo: 'nome', msg: 'Escreva seu nome completo.' });
    if (!/^\d{4}$/.test(String(x.tel || '').trim())) e.push({ campo: 'tel', msg: 'Informe os 4 últimos números do celular.' });
    if (!x.certs || !x.certs.length) e.push({ campo: 'certs', msg: 'Marque ao menos uma certificação que você tem.' });
    if (!x.aceite) e.push({ campo: 'aceite', msg: 'Precisamos do seu aceite para passar seus dados à empresa.' });
    if (e.length) return { erros: e };
    var nome = String(x.nome).trim(), ja = d.candidatos.filter(function (c) { return semAcento(c.nome) === semAcento(nome) && c.tel === String(x.tel).trim(); })[0];
    var c = ja || { id: 'c' + d.candidatos.length, nome: nome, bairro: x.bairro || '', cidade: 'campinas', certs: [], turma: x.turma || null, tel: String(x.tel).trim(), anos: +x.anos || 0 };
    c.certs = x.certs.slice(); if (x.turma) c.turma = x.turma;
    if (!ja) d.candidatos.push(c);
    if (d.candidaturas.some(function (a) { return a.vaga === v.id && a.cand === c.id; })) return { erro: 'Você já se candidatou a esta vaga.' };
    var ap = { id: 'ap' + d.candidaturas.length, vaga: v.id, cand: c.id, ts: Date.now(), etapa: 'nova', motivo: null };
    d.candidaturas.push(ap); gravar(d);
    return { ok: true, ap: ap, faltam: faltam(c.certs, v.certs), vaga: v };
  }

  function criarAlerta(x) {
    var e = [];
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(x.email || '').trim())) e.push({ campo: 'email', msg: 'Confira o e-mail.' });
    if (!CIDADES[x.cidade]) e.push({ campo: 'cidade', msg: 'Escolha a cidade.' });
    if (e.length) return { erros: e };
    var d = db(), c = CIDADES[x.cidade];
    if (!c.ativa) { d.espera[x.cidade] = (d.espera[x.cidade] || 0) + 1; gravar(d); return { espera: true, cidade: c, fila: d.espera[x.cidade] }; }
    var al = { id: 'al' + (d.alertas.length + 1), email: String(x.email).trim().toLowerCase(), certs: (x.certs || []).slice(), cidade: x.cidade, ts: Date.now(), confirmado: true };
    d.alertas.push(al); gravar(d);
    return { ok: true, alerta: al, agora: mural().filter(function (v) { return casaAlerta(al, v); }).length };
  }
  function casaAlerta(al, v) { return al.cidade === v.cidade && (!al.certs.length || al.certs.some(function (c) { return v.certs.indexOf(c) >= 0; })); }

  /* recrutador */
  function ativasProprias() { return db().vagas.filter(function (v) { return v.propria && v.status === 'ativa'; }); }
  function conferirVaga(x) {
    var e = [];
    if (String(x.titulo || '').trim().length < 5) e.push({ campo: 'titulo', msg: 'Dê um título com a função, ex.: Técnico de câmara fria.' });
    if (!x.certs || !x.certs.length) e.push({ campo: 'certs', msg: 'Marque ao menos uma certificação exigida. É por ela que a vaga chega ao técnico certo.' });
    var min = +x.min, max = +x.max;
    if (!(min > 0)) e.push({ campo: 'min', msg: 'Informe o salário inicial da faixa.' });
    else if (!(max >= min)) e.push({ campo: 'max', msg: 'O fim da faixa precisa ser igual ou maior que o início.' });
    if (!CIDADES[x.cidade] || !CIDADES[x.cidade].ativa) e.push({ campo: 'cidade', msg: 'Por enquanto a SERPENTINA só publica em Campinas e região, onde há turmas parceiras formando técnicos.' });
    return e;
  }
  function publicar(x) {
    var e = conferirVaga(x); if (e.length) return { erros: e };
    if (ativasProprias().length >= LIMITE_ATIVAS) return { erro: 'O plano mensal tem ' + LIMITE_ATIVAS + ' vagas ativas ao mesmo tempo. Encerre uma para publicar outra.' };
    var d = db(); d.seq++;
    var v = { id: 'VG-' + d.seq, empresa: EMPRESA.nome, propria: true, titulo: String(x.titulo).trim(), certs: x.certs.slice(), min: +x.min, max: +x.max, turno: x.turno || 'Comercial', bairro: 'Jardim do Trevo', cidade: x.cidade, criada: Date.now(), expira: Date.now() + VALIDADE * DIA, status: 'ativa', destaque: !!x.destaque };
    d.vagas.push(v);
    var alvo = d.alertas.filter(function (al) { return casaAlerta(al, v); });
    var turmas = TURMAS.filter(function (t) { return d.candidatos.some(function (c) { return c.turma === t.id && faltam(c.certs, v.certs).length === 0; }); });
    d.disparos.unshift({ ts: Date.now(), vaga: v.id, alertas: alvo.length, turmas: turmas.map(function (t) { return t.id; }) });
    gravar(d);
    return { ok: true, vaga: v, alertas: alvo.length, turmas: turmas };
  }
  function encerrar(id) { var d = db(), v = porId(d.vagas, id); if (v && v.status === 'ativa') { v.status = 'encerrada'; gravar(d); } return v; }
  function renovar(id) {
    var d = db(), v = porId(d.vagas, id);
    if (!v || v.status !== 'expirada') return { erro: 'Só vaga expirada pode ser renovada.' };
    if (ativasProprias().length >= LIMITE_ATIVAS) return { erro: 'Já há ' + LIMITE_ATIVAS + ' vagas ativas. Encerre uma antes de renovar.' };
    v.status = 'ativa'; v.criada = Date.now(); v.expira = Date.now() + VALIDADE * DIA; gravar(d); return { ok: true, vaga: v };
  }
  /* para a demonstração: faz o tempo passar até a vaga vencer */
  function vencer(id) { var d = db(), v = porId(d.vagas, id); if (v && v.status === 'ativa') { v.criada -= VALIDADE * DIA; v.expira = Date.now() - 1000; gravar(d); expirar(d); } return v; }
  function mover(apId, etapa, motivo) {
    var d = db(), a = porId(d.candidaturas, apId);
    if (!a) return { erro: 'Candidatura não encontrada.' };
    if (etapa === 'recusado' && !motivo) return { erro: 'Escolha o motivo. Ele volta para a escola e ajuda a próxima turma.' };
    if (entrevistou(a)) a.entrevistou = true;
    a.etapa = etapa; a.motivo = etapa === 'recusado' ? motivo : null; if (etapa === 'entrevista' || etapa === 'contratado') a.entrevistou = true; gravar(d); return { ok: true, ap: a };
  }

  function entrevistou(a) { return a.entrevistou || a.etapa === 'entrevista' || a.etapa === 'contratado'; }
  function indicador() {
    var d = db(), pagas = d.vagas.filter(function (v) { return v.propria; });
    var ent = d.candidaturas.filter(function (a) { return entrevistou(a) && pagas.some(function (v) { return v.id === a.vaga; }); }).length;
    var contr = d.candidaturas.filter(function (a) { return a.etapa === 'contratado'; }).length;
    var porVaga = pagas.map(function (v) {
      var aps = d.candidaturas.filter(function (a) { return a.vaga === v.id; });
      return { v: v, cand: aps.length, compat: aps.filter(function (a) { return faltam(porId(d.candidatos, a.cand).certs, v.certs).length === 0; }).length, ent: aps.filter(entrevistou).length, contratado: aps.some(function (a) { return a.etapa === 'contratado'; }) };
    });
    return { vagas: pagas.length, entrevistas: ent, contratados: contr, porVaga: ent / Math.max(1, pagas.length), linhas: porVaga };
  }
  function liquidez() {
    var d = db();
    return Object.keys(CIDADES).map(function (k) {
      var c = CIDADES[k], cands = d.candidatos.filter(function (x) { return x.cidade === k; });
      return { id: k, nome: c.nome, ativa: c.ativa, candidatos: cands.length, deTurma: cands.filter(function (x) { return x.turma; }).length, alertas: d.alertas.filter(function (a) { return a.cidade === k; }).length, espera: d.espera[k] || 0 };
    });
  }
  function turmas() {
    var d = db();
    return TURMAS.map(function (t) {
      var cs = d.candidatos.filter(function (c) { return c.turma === t.id; }), ids = cs.map(function (c) { return c.id; });
      var aps = d.candidaturas.filter(function (a) { return ids.indexOf(a.cand) >= 0; });
      return { t: t, escola: porId(ESCOLAS, t.escola), cadastrados: cs.length, ent: aps.filter(entrevistou).length, contratados: aps.filter(function (a) { return a.etapa === 'contratado'; }).length };
    });
  }
  function pedirTeste(x) { var d = db(); var p = { id: 'SP-' + (501 + d.pedidos.length), ts: Date.now(), empresa: x.empresa, vagas: x.vagas, email: x.email }; d.pedidos.unshift(p); gravar(d); return p; }

  window.SERPENTINA = { KEY: KEY, CERTS: CERTS, CIDADES: CIDADES, ESCOLAS: ESCOLAS, TURMAS: TURMAS, EMPRESA: EMPRESA, MOTIVOS: MOTIVOS, VALIDADE: VALIDADE, LIMITE_ATIVAS: LIMITE_ATIVAS,
    brl: brl, dataCurta: dataCurta, db: db, aoMudar: aoMudar, restaurar: restaurar, diasRestantes: diasRestantes, candidato: candidato, faltam: faltam,
    mural: mural, candidaturasDe: candidaturasDe, candidatar: candidatar, criarAlerta: criarAlerta, ativasProprias: ativasProprias, publicar: publicar,
    encerrar: encerrar, renovar: renovar, vencer: vencer, mover: mover, indicador: indicador, liquidez: liquidez, turmas: turmas, pedirTeste: pedirTeste };
})();
