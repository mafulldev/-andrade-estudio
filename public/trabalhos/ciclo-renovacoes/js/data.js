/* CICLO: fila de renovações de contratos de manutenção de climatização.
   A empresa importa os vencimentos (CSV), cada contrato ganha um responsável e uma data de próximo passo,
   e o coordenador mede quantos contratos renovam antes do prazo.
   Demonstração: empresa, clientes e valores fictícios. Tudo fica no navegador. */
(function () {
  'use strict';
  var KEY = 'ciclo-renovacoes:v1';
  var DIA = 864e5;
  var JANELA = 60;           /* dias antes do vencimento em que o contrato entra na fila */
  var BASE_PLANILHA = 0.58;  /* renovados antes do prazo nos 12 meses de planilha, antes do piloto */
  var memory = null;

  var EQUIPE = {
    rita: { nome: 'Rita Campos', ativo: true },
    julio: { nome: 'Júlio Neri', ativo: true },
    bianca: { nome: 'Bianca Prado', ativo: true },
    paulo: { nome: 'Paulo Sena', ativo: false, saiu: 'saiu da empresa em novembro' }
  };
  var STATUS = { aberto: 'Sem contato', contatado: 'Contatado', proposta: 'Proposta enviada', renovado: 'Renovado', perdido: 'Perdido' };
  var MOTIVOS = ['Preço', 'Trocou de empresa', 'Fechou ou mudou de endereço', 'Vai fazer por conta própria', 'Sem resposta'];
  var CANAIS = { ligacao: 'Ligação', whats: 'WhatsApp', email: 'E-mail', visita: 'Visita' };
  var COLUNAS = ['codigo', 'cliente', 'bairro', 'equipamentos', 'valor_mensal', 'vencimento', 'responsavel'];

  function dataBr(ts) { return new Date(ts).toLocaleDateString('pt-BR'); }
  function brl(n) { return 'R$ ' + Number(n).toLocaleString('pt-BR', { minimumFractionDigits: 0, maximumFractionDigits: 0 }); }
  function hoje0() { var d = new Date(); d.setHours(12, 0, 0, 0); return d.getTime(); }
  function dias(ts) { return Math.round((ts - hoje0()) / DIA); }
  function prazo(ts) { var n = dias(ts); return n < 0 ? 'venceu há ' + (-n) + (n === -1 ? ' dia' : ' dias') : n === 0 ? 'vence hoje' : n === 1 ? 'vence amanhã' : 'vence em ' + n + ' dias'; }

  /* ---------- armazenamento ---------- */
  function ler() { try { var raw = localStorage.getItem(KEY); if (raw) return JSON.parse(raw); } catch (x) { if (memory) return memory; } return memory; }
  var ouvintes = [];
  function gravar(d) { memory = d; try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (x) {} ouvintes.forEach(function (fn) { fn(d); }); }
  function aoMudar(fn) { ouvintes.push(fn); window.addEventListener('storage', function (e) { if (e.key === KEY || e.key === null) fn(db()); }); }
  function db() { var d = ler(); if (!d || d.versao !== 1) { d = semear(); gravar(d); } return d; }

  function contrato(cod, d) { return (d || db()).contratos.filter(function (c) { return c.cod === cod; })[0] || null; }
  function semDono(c) { return !c.resp || !EQUIPE[c.resp] || !EQUIPE[c.resp].ativo; }
  function aberto(c) { return c.status === 'aberto' || c.status === 'contatado' || c.status === 'proposta'; }

  /* fila: contratos abertos que vencem em até 60 dias (e os já vencidos sem decisão) */
  function fila(filtro) {
    var lim = hoje0() + JANELA * DIA;
    return db().contratos.filter(function (c) {
      if (!aberto(c) || c.venc > lim) return false;
      if (!filtro || filtro === 'todos') return true;
      if (filtro === 'sem') return semDono(c);
      return c.resp === filtro;
    }).sort(function (a, b) { return a.venc - b.venc; });
  }
  function grupo(c) {
    var n = dias(c.venc);
    if (n < 0) return 'vencido';
    if (n <= 7) return 'semana';
    if (n <= 30) return 'mes';
    return 'depois';
  }

  function log(d, c, txt, quem) { c.hist.push({ ts: Date.now(), txt: txt, quem: quem || 'Marta (coordenação)' }); }
  function atribuir(cod, resp) {
    var d = db(), c = contrato(cod, d); if (!c || !EQUIPE[resp] || !EQUIPE[resp].ativo) return false;
    var antes = c.resp ? EQUIPE[c.resp].nome : 'ninguém'; c.resp = resp;
    log(d, c, 'Responsável: ' + antes + ' → ' + EQUIPE[resp].nome); gravar(d); return true;
  }
  /* troca de vendedor: reparte quem está sem responsável ativo pela menor carga na fila */
  function redistribuir() {
    var d = db(), lim = hoje0() + JANELA * DIA, carga = {}, n = 0;
    Object.keys(EQUIPE).forEach(function (k) { if (EQUIPE[k].ativo) carga[k] = 0; });
    d.contratos.forEach(function (c) { if (aberto(c) && c.venc <= lim && !semDono(c)) carga[c.resp]++; });
    d.contratos.filter(function (c) { return aberto(c) && semDono(c); }).sort(function (a, b) { return a.venc - b.venc; }).forEach(function (c) {
      var k = Object.keys(carga).sort(function (a, b) { return carga[a] - carga[b]; })[0];
      var antes = c.resp ? EQUIPE[c.resp].nome : 'ninguém'; c.resp = k; if (c.venc <= lim) carga[k]++; n++;
      log(d, c, 'Redistribuído: ' + antes + ' → ' + EQUIPE[k].nome);
    });
    gravar(d); return n;
  }
  function registrarContato(cod, canal, nota, prox) {
    var d = db(), c = contrato(cod, d); if (!c || !aberto(c)) return false;
    if (c.status === 'aberto') c.status = 'contatado';
    c.prox = prox || null;
    log(d, c, CANAIS[canal] + ': ' + nota + (prox ? ' · próximo passo em ' + dataBr(prox) : ''), EQUIPE[c.resp] ? EQUIPE[c.resp].nome : null);
    gravar(d); return true;
  }
  function enviarProposta(cod, valor) {
    var d = db(), c = contrato(cod, d); if (!c || !aberto(c)) return false;
    c.status = 'proposta'; c.proposta = valor; log(d, c, 'Proposta enviada: ' + brl(valor) + '/mês (era ' + brl(c.valor) + ')'); gravar(d); return true;
  }
  function renovar(cod, valor) {
    var d = db(), c = contrato(cod, d); if (!c || !aberto(c)) return null;
    var agora = Date.now(), antes = agora <= c.venc + DIA - 1;
    c.fechados.push({ ts: agora, res: 'renovado', antes: antes, vencAnt: c.venc, valorAnt: c.valor });
    c.valor = valor; c.venc = c.venc + 365 * DIA; c.status = 'renovado'; c.proposta = null; c.prox = null;
    log(d, c, 'Renovado por ' + brl(valor) + '/mês ' + (antes ? 'antes do vencimento' : 'depois do vencimento') + '. Novo vencimento ' + dataBr(c.venc));
    gravar(d); return c;
  }
  function perder(cod, motivo) {
    var d = db(), c = contrato(cod, d); if (!c || !aberto(c)) return null;
    c.fechados.push({ ts: Date.now(), res: 'perdido', motivo: motivo, vencAnt: c.venc, valorAnt: c.valor });
    c.status = 'perdido'; c.prox = null; log(d, c, 'Perdido: ' + motivo); gravar(d); return c;
  }

  /* indicador do guia: contratos renovados antes do prazo, entre os vencimentos dos últimos 90 dias */
  function indicador(diasJanela) {
    var lim = hoje0() - (diasJanela || 90) * DIA, ate = hoje0(), total = 0, antes = 0, depois = 0, perdidos = 0, pendentes = 0, salvo = 0;
    db().contratos.forEach(function (c) {
      c.fechados.forEach(function (f) {
        if (f.vencAnt < lim || f.vencAnt > ate + JANELA * DIA) return;
        if (f.vencAnt > ate && !(f.res === 'renovado' && f.antes)) return;
        total++;
        if (f.res === 'renovado' && f.antes) { antes++; salvo += c.valor; }
        else if (f.res === 'renovado') depois++;
        else perdidos++;
      });
      if (aberto(c) && c.venc >= lim && c.venc < ate) { total++; pendentes++; }
    });
    return { total: total, antes: antes, depois: depois, perdidos: perdidos, pendentes: pendentes, taxa: total ? antes / total : 0, base: BASE_PLANILHA, salvo: salvo };
  }

  /* ---------- importação de CSV ---------- */
  function lerCsv(txt) {
    var linhas = String(txt || '').replace(/\r/g, '').split('\n').filter(function (l) { return l.trim(); });
    if (!linhas.length) return { erro: 'Cole o conteúdo da planilha, com a linha de títulos.' };
    var sep = linhas[0].indexOf(';') >= 0 ? ';' : ',';
    var cab = linhas[0].split(sep).map(function (s) { return s.trim().toLowerCase(); });
    var falta = COLUNAS.filter(function (k) { return cab.indexOf(k) < 0 && k !== 'responsavel'; });
    if (falta.length) return { erro: 'Faltam colunas: ' + falta.join(', ') + '.' };
    var d = db(), res = [];
    linhas.slice(1).forEach(function (l, i) {
      var v = l.split(sep).map(function (s) { return s.trim(); }), o = {}, erros = [];
      cab.forEach(function (k, j) { o[k] = v[j] || ''; });
      var m = o.vencimento.match(/^(\d{2})\/(\d{2})\/(\d{4})$/), venc = m ? new Date(+m[3], +m[2] - 1, +m[1], 12).getTime() : NaN;
      var valor = Number(o.valor_mensal.replace(/\./g, '').replace(',', '.')), eq = parseInt(o.equipamentos, 10);
      if (!o.codigo) erros.push('sem código');
      if (!o.cliente) erros.push('sem cliente');
      if (!m || isNaN(venc)) erros.push('data fora do formato dd/mm/aaaa');
      if (!(valor > 0)) erros.push('valor inválido');
      if (!(eq > 0)) erros.push('equipamentos inválido');
      var resp = Object.keys(EQUIPE).filter(function (k) { return EQUIPE[k].nome.toLowerCase().indexOf(o.responsavel.toLowerCase()) === 0 && o.responsavel; })[0] || null;
      var ex = contrato(o.codigo, d);
      res.push({ linha: i + 2, cod: o.codigo, cliente: o.cliente, bairro: o.bairro, equip: eq, valor: valor, venc: venc, resp: resp, respTxt: o.responsavel, erros: erros, existe: !!ex, sem: !resp || !EQUIPE[resp].ativo });
    });
    return { linhas: res };
  }
  function importar(linhas) {
    var d = db(), novos = 0, atual = 0;
    linhas.filter(function (l) { return !l.erros.length; }).forEach(function (l) {
      var c = contrato(l.cod, d);
      if (c) { c.venc = l.venc; c.valor = l.valor; c.equip = l.equip; if (l.resp) c.resp = l.resp; log(d, c, 'Atualizado pela importação de CSV'); atual++; }
      else { d.contratos.push({ cod: l.cod, cliente: l.cliente, tipo: 'Importado', bairro: l.bairro, equip: l.equip, valor: l.valor, venc: l.venc, resp: l.resp, status: 'aberto', prox: null, proposta: null, fechados: [], hist: [{ ts: Date.now(), txt: 'Importado da planilha', quem: 'Marta (coordenação)' }] }); novos++; }
    });
    d.importacoes.unshift({ ts: Date.now(), novos: novos, atual: atual });
    gravar(d); return { novos: novos, atual: atual };
  }
  var CSV_EXEMPLO = 'codigo;cliente;bairro;equipamentos;valor_mensal;vencimento;responsavel\n' +
    'CT-2101;Clínica Raio de Sol;Centro;6;690;' + br(28) + ';Rita\n' +
    'CT-2102;Condomínio Jatobá;Nova Veneza;14;1.240;' + br(9) + ';Paulo\n' +
    'CT-2103;Escritório Moura & Lins;Cambuí;4;380;' + br(45) + ';\n' +
    'CT-2104;Padaria Grão Dourado;Jardim Amanda;2;210;31-02-2027;Júlio\n' +
    'CT-1004;Loja Casa & Cia;Cambuí;3;450;' + br(20) + ';Bianca';
  function br(n) { var x = new Date(hoje0() + n * DIA); return ('0' + x.getDate()).slice(-2) + '/' + ('0' + (x.getMonth() + 1)).slice(-2) + '/' + x.getFullYear(); }

  /* resumo semanal por e-mail (texto pronto, nada é enviado) */
  function resumo(resp) {
    var f = fila(resp), nome = EQUIPE[resp].nome.split(' ')[0];
    if (!f.length) return 'Oi, ' + nome + '. Nenhum contrato seu vence nos próximos 60 dias.';
    return 'Oi, ' + nome + '. Sua fila de renovações desta semana:\n' + f.slice(0, 8).map(function (c) {
      var n = dias(c.venc);
      return '• ' + c.cliente + ' (' + c.cod + '): ' + prazo(c.venc) + ', ' + brl(c.valor) + '/mês, ' + STATUS[c.status].toLowerCase();
    }).join('\n') + (f.length > 8 ? '\n• e mais ' + (f.length - 8) : '') + '\nAbra a fila para registrar cada contato.';
  }

  /* ---------- semente: 80 contratos ---------- */
  function semear() {
    var h = hoje0(), d = { versao: 1, contratos: [], importacoes: [], pilotos: [] };
    var nomes = ['Condomínio Ipê Roxo', 'Clínica Vida Plena', 'Escola Pequeno Saber', 'Loja Casa & Cia', 'Escritório Alvim Contábil', 'Academia Ritmo', 'Restaurante Sabor da Serra', 'Farmácia Bem Estar', 'Condomínio Solar das Palmeiras', 'Laboratório Análise Certa', 'Hotel Estrada Real', 'Igreja Vila Nova', 'Mercado Bom Dia', 'Consultório Dr. Lemos', 'Pet Shop Patinha', 'Condomínio Vale Verde', 'Estúdio Movimento', 'Clínica Sorriso Fácil', 'Galpão Rodrigues', 'Loja Tecido Fino'];
    var tipos = ['Condomínio', 'Clínica', 'Escola', 'Loja', 'Escritório', 'Academia', 'Restaurante', 'Farmácia', 'Condomínio', 'Laboratório', 'Hotel', 'Igreja', 'Mercado', 'Consultório', 'Loja', 'Condomínio', 'Academia', 'Clínica', 'Galpão', 'Loja'];
    var bairros = ['Centro', 'Nova Veneza', 'Jardim Amanda', 'Cambuí', 'Taquaral', 'Maria Antonieta', 'Rosolém', 'Parque Rosa e Silva'];
    var resps = ['rita', 'julio', 'bianca', 'paulo'];
    for (var i = 0; i < 80; i++) {
      var off = ((i * 37) % 200) - 80;          /* vencimento entre 80 dias atrás e 120 dias à frente */
      var nome = nomes[i % 20] + (i >= 20 ? ' ' + ['II', 'Norte', 'Sul', 'Centro'][Math.floor(i / 20) - 1] : '');
      var eq = 2 + (i * 7) % 18, valor = Math.round((120 + eq * 62) / 10) * 10;
      var c = { cod: 'CT-' + (1001 + i), cliente: nome, tipo: tipos[i % 20], bairro: bairros[i % 8], equip: eq, valor: valor, venc: h + off * DIA, resp: resps[i % 4], status: 'aberto', prox: null, proposta: null, fechados: [], hist: [{ ts: h - 400 * DIA, txt: 'Importado da planilha', quem: 'Marta (coordenação)' }] };
      if (i % 13 === 5) c.resp = null;
      if (off < 0) {
        /* vencimento passado: a maioria já decidida */
        var r = i % 10;
        if (r < 7) { var ts = c.venc - (r * 3) * DIA; c.fechados.push({ ts: ts, res: 'renovado', antes: true, vencAnt: c.venc, valorAnt: Math.round(valor * 0.93) }); c.hist.push({ ts: ts, txt: 'Renovado antes do vencimento', quem: EQUIPE[c.resp || 'rita'].nome }); c.venc += 365 * DIA; c.status = 'renovado'; }
        else if (r === 7) { c.fechados.push({ ts: c.venc + 12 * DIA, res: 'renovado', antes: false, vencAnt: c.venc, valorAnt: valor }); c.hist.push({ ts: c.venc + 12 * DIA, txt: 'Renovado 12 dias depois do vencimento', quem: 'Rita Campos' }); c.venc += 365 * DIA; c.status = 'renovado'; }
        else if (r === 8) { c.fechados.push({ ts: c.venc + 5 * DIA, res: 'perdido', motivo: MOTIVOS[Math.floor(i / 10) % 5], vencAnt: c.venc, valorAnt: valor }); c.hist.push({ ts: c.venc + 5 * DIA, txt: 'Perdido: ' + MOTIVOS[Math.floor(i / 10) % 5], quem: 'Júlio Neri' }); c.status = 'perdido'; }
        else { c.status = i % 2 ? 'contatado' : 'aberto'; if (i % 2) c.hist.push({ ts: c.venc - 10 * DIA, txt: 'Ligação: pediu para retornar depois', quem: 'Paulo Sena' }); }
      } else if (off <= JANELA) {
        var s = i % 5;
        if (s === 1 || s === 3) { c.status = 'contatado'; c.prox = h + (2 + i % 6) * DIA; c.hist.push({ ts: h - (3 + i % 4) * DIA, txt: 'WhatsApp: vai ver com o síndico', quem: c.resp ? EQUIPE[c.resp].nome : 'Paulo Sena' }); }
        if (s === 4) { c.status = 'proposta'; c.proposta = Math.round(valor * 1.06 / 10) * 10; c.hist.push({ ts: h - 2 * DIA, txt: 'Proposta enviada: ' + brl(c.proposta) + '/mês', quem: c.resp ? EQUIPE[c.resp].nome : 'Paulo Sena' }); }
      }
      d.contratos.push(c);
    }
    return d;
  }
  function restaurar() { gravar(semear()); }
  function pedirPiloto(x) { var d = db(); var p = { id: 'PL-' + (301 + d.pilotos.length), ts: Date.now(), empresa: x.empresa, nome: x.nome, email: x.email, contratos: x.contratos }; d.pilotos.unshift(p); gravar(d); return p; }

  window.CICLO = { KEY: KEY, DIA: DIA, JANELA: JANELA, EQUIPE: EQUIPE, STATUS: STATUS, MOTIVOS: MOTIVOS, CANAIS: CANAIS, CSV_EXEMPLO: CSV_EXEMPLO,
    dataBr: dataBr, brl: brl, dias: dias, prazo: prazo, hoje0: hoje0, db: db, aoMudar: aoMudar, contrato: contrato, semDono: semDono, aberto: aberto, fila: fila, grupo: grupo,
    atribuir: atribuir, redistribuir: redistribuir, registrarContato: registrarContato, enviarProposta: enviarProposta, renovar: renovar, perder: perder,
    indicador: indicador, lerCsv: lerCsv, importar: importar, resumo: resumo, restaurar: restaurar, pedirPiloto: pedirPiloto };
})();
