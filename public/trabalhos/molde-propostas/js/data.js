/* MOLDE: biblioteca de propostas para instaladores que orçam em campo.
   O profissional escolhe um modelo licenciado do seu ofício, ajusta itens e preços no celular,
   e entrega a proposta com a marca dele. Cada modelo tem revisão datada ("o que mudou"),
   cada folha sai com a marca d'água da licença, e o indicador é quantos modelos voltam a ser usados.
   Demonstração: licença, clientes e preços fictícios. */
(function () {
  'use strict';
  var KEY = 'molde-propostas:v1';
  var DIA = 864e5;
  var memory = null;
  var MAX_ASSENTOS = 3;

  function brl(n) { return 'R$ ' + Number(n).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function brl0(n) { return 'R$ ' + Math.round(n).toLocaleString('pt-BR'); }
  function dataBr(ts) { return new Date(ts).toLocaleDateString('pt-BR'); }
  function hoje0() { var d = new Date(); d.setHours(12, 0, 0, 0); return d.getTime(); }

  var OFICIOS = { clima: 'Climatização', eletrica: 'Elétrica', seguranca: 'Segurança', hidraulica: 'Hidráulica', solar: 'Aquecimento solar' };

  function it(desc, un, qtd, preco, opcional) { return { desc: desc, un: un, qtd: qtd, preco: preco, opcional: !!opcional, incluido: !opcional }; }
  var MODELOS = [
    { id: 'split-inst', oficio: 'clima', nome: 'Instalação de split 9.000 a 12.000 BTU', rev: '2026.12', mudou: 'Tubulação de cobre reajustada e item de dreno com bomba separado como opcional.', usoTipico: 'Apartamento ou casa, até 3 m de tubulação',
      itens: [it('Mão de obra de instalação (evaporadora e condensadora)', 'serv', 1, 480), it('Tubulação de cobre 1/4 e 3/8 com isolamento', 'm', 3, 78), it('Suporte de condensadora com parafusos', 'un', 1, 95), it('Cabo PP 3x2,5 mm²', 'm', 5, 9.5), it('Metro adicional de tubulação', 'm', 2, 78, true), it('Bomba de dreno', 'un', 1, 390, true)],
      cond: { prazo: 'Execução em 1 dia, agendada em até 5 dias úteis', garantia: '90 dias da instalação, sem cobrir defeito do aparelho', pagamento: '50% no aceite e 50% na entrega, Pix ou cartão' } },
    { id: 'split-higi', oficio: 'clima', nome: 'Higienização completa de split', rev: '2026.11', mudou: 'Incluído laudo com fotos de antes e depois.', usoTipico: 'Manutenção semestral',
      itens: [it('Higienização da evaporadora com bolsa coletora', 'un', 1, 180), it('Limpeza da condensadora', 'un', 1, 90), it('Bactericida e aplicação de antifúngico', 'un', 1, 35), it('Laudo com fotos de antes e depois', 'un', 1, 0), it('Carga de gás R-410A (completar)', 'serv', 1, 260, true)],
      cond: { prazo: 'Atendimento em até 3 dias úteis', garantia: '30 dias do serviço', pagamento: 'Na conclusão, Pix ou cartão' } },
    { id: 'quadro', oficio: 'eletrica', nome: 'Troca de quadro de distribuição', rev: '2026.12', mudou: 'DR de 30 mA passou a item fixo, conforme a norma de instalações residenciais.', usoTipico: 'Casa de até 12 circuitos',
      itens: [it('Quadro de embutir 12 disjuntores', 'un', 1, 210), it('Disjuntores termomagnéticos', 'un', 10, 24), it('Dispositivo DR 30 mA', 'un', 1, 230), it('DPS classe II', 'un', 1, 120), it('Mão de obra de troca e identificação dos circuitos', 'serv', 1, 650), it('Barramento de terra novo', 'un', 1, 85, true)],
      cond: { prazo: 'Execução em 1 dia com desligamento de 4 horas', garantia: '1 ano da mão de obra', pagamento: '30% no aceite e 70% na entrega' } },
    { id: 'cftv', oficio: 'seguranca', nome: 'Kit de 4 câmeras com gravador', rev: '2026.10', mudou: 'Gravador com acesso pelo celular e HD de 1 TB como padrão.', usoTipico: 'Comércio pequeno ou casa',
      itens: [it('Câmera bullet 1080p com infravermelho', 'un', 4, 189), it('Gravador digital de 4 canais', 'un', 1, 420), it('HD de 1 TB para vigilância', 'un', 1, 380), it('Cabo coaxial com alimentação', 'm', 60, 3.9), it('Mão de obra de instalação e configuração no celular', 'serv', 1, 700), it('Nobreak para o gravador', 'un', 1, 450, true)],
      cond: { prazo: 'Execução em 1 a 2 dias', garantia: '1 ano dos equipamentos pelo fabricante, 90 dias da instalação', pagamento: '50% no aceite e 50% na entrega' } },
    { id: 'portao', oficio: 'seguranca', nome: 'Motor para portão deslizante', rev: '2026.09', mudou: 'Cremalheira de nylon trocada por aço em portões acima de 300 kg.', usoTipico: 'Portão de garagem até 400 kg',
      itens: [it('Motor deslizante 1/4 HP com central', 'un', 1, 890), it('Cremalheira de aço', 'm', 4, 65), it('Controle remoto', 'un', 2, 45), it('Mão de obra de instalação e regulagem', 'serv', 1, 450), it('Fotocélula antiesmagamento', 'un', 1, 160, true)],
      cond: { prazo: 'Execução em 1 dia', garantia: '1 ano do motor, 90 dias da instalação', pagamento: '50% no aceite e 50% na entrega' } },
    { id: 'caixa', oficio: 'hidraulica', nome: 'Troca de caixa d\'água 1.000 L', rev: '2026.08', mudou: 'Boia elétrica separada como opcional.', usoTipico: 'Casa térrea com acesso ao forro',
      itens: [it('Caixa d\'água de polietileno 1.000 L', 'un', 1, 560), it('Registro, boia e conexões', 'un', 1, 140), it('Retirada e descarte da caixa antiga', 'serv', 1, 150), it('Mão de obra de troca e teste de vazamento', 'serv', 1, 380), it('Boia elétrica', 'un', 1, 120, true)],
      cond: { prazo: 'Execução em 1 dia com 3 horas sem água', garantia: '6 meses da mão de obra', pagamento: 'Na conclusão' } },
    { id: 'solar', oficio: 'solar', nome: 'Aquecedor solar para 4 pessoas', rev: '2026.12', mudou: 'Coletor de 2 m² trocado por 2 de 1,5 m² para telhados com pouca área livre.', usoTipico: 'Casa com telhado voltado ao norte',
      itens: [it('Reservatório térmico 300 L baixa pressão', 'un', 1, 2100), it('Coletor solar 1,5 m²', 'un', 2, 620), it('Tubulação de cobre e isolamento térmico', 'm', 12, 48), it('Mão de obra de instalação', 'serv', 1, 1200), it('Resistência elétrica de apoio', 'un', 1, 240, true)],
      cond: { prazo: 'Execução em 2 dias', garantia: '5 anos do reservatório pelo fabricante, 1 ano da instalação', pagamento: '40% no aceite, 60% na entrega, ou cartão em até 10 vezes' } },
    { id: 'tomadas', oficio: 'eletrica', nome: 'Pontos novos de tomada e iluminação', rev: '2026.07', mudou: 'Preço por ponto com eletroduto aparente separado do embutido.', usoTipico: 'Reforma de cômodo',
      itens: [it('Ponto de tomada embutido', 'pt', 4, 95), it('Ponto de iluminação embutido', 'pt', 2, 110), it('Cabo 2,5 mm²', 'm', 30, 3.8), it('Ponto aparente com canaleta', 'pt', 2, 75, true)],
      cond: { prazo: 'Execução em 1 dia', garantia: '1 ano da mão de obra', pagamento: 'Na conclusão' } }
  ];

  function valor(p) { return p.itens.reduce(function (s, x) { return s + (x.incluido ? x.qtd * x.preco : 0); }, 0); }
  function modelo(id) { return MODELOS.filter(function (m) { return m.id === id; })[0]; }

  /* ---------- armazenamento ---------- */
  function ler() { try { var raw = localStorage.getItem(KEY); if (raw) return JSON.parse(raw); } catch (x) { return memory; } return memory; }
  var ouvintes = [];
  function gravar(d) { memory = d; try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (x) {} ouvintes.forEach(function (fn) { fn(d); }); }
  function aoMudar(fn) { ouvintes.push(fn); window.addEventListener('storage', function (e) { if (e.key === KEY || e.key === null) fn(db()); }); }
  function db() { var d = ler(); if (!d || d.versao !== 1) { d = semear(); gravar(d); } return d; }

  var CLIENTES = ['Helena Prado', 'Padaria Trigo Bom', 'Marcos Ueda', 'Clínica Respira', 'Joana Ribeiro', 'Ateliê Linha Fina', 'Rogério Lins', 'Mercado Bom Preço', 'Carla Nunes', 'Escola Pequeno Passo', 'Diego Moura', 'Farmácia Vida Leve', 'Sílvia Okada', 'Oficina Torque', 'Paulo Batista'];
  var BAIRROS = ['Jardim Nova Veneza', 'Centro', 'Parque Rosa e Silva', 'Vila Menuzzo', 'Jardim Bela Vista', 'Picerno', 'Matão', 'Jardim Dall\'Orto'];

  function semear() {
    var h = hoje0(), d = { versao: 1, seq: 231, propostas: [], downloads: [], pedidos: [], vistas: {},
      licenca: { id: 'ML-2207', titular: 'Ricardo Alves Instalações', cidade: 'Sumaré', plano: 'equipe', desde: h - 210 * DIA, assentos: [{ nome: 'Ricardo Alves', papel: 'Titular' }, { nome: 'Júnior Teles', papel: 'Ajudante' }] } };
    /* uso concentrado: split, higienização, quadro e CFTV se repetem; portão e caixa aparecem uma vez; tomadas nunca */
    var plano = ['split-inst', 'split-higi', 'split-inst', 'quadro', 'split-higi', 'cftv', 'split-inst', 'quadro', 'split-higi', 'cftv', 'portao', 'split-inst', 'solar', 'split-higi', 'quadro', 'split-inst', 'caixa', 'cftv', 'split-higi', 'split-inst', 'quadro', 'split-higi', 'split-inst', 'cftv', 'split-higi', 'split-inst'];
    var STS = ['aceita', 'enviada', 'aceita', 'recusada', 'aceita', 'enviada', 'aceita', 'aceita', 'rascunho', 'aceita', 'recusada', 'enviada'];
    plano.forEach(function (mid, i) {
      var m = modelo(mid), p = { id: 'RA-0' + (d.seq - plano.length + i + 1), modelo: mid, rev: m.rev, cliente: CLIENTES[i % CLIENTES.length], bairro: BAIRROS[i % BAIRROS.length], criada: h - (plano.length - i) * 2.2 * DIA - 3600e3 * (i % 7), minutos: [11, 8, 14, 9, 7, 12, 6, 10, 9, 8, 13, 7, 18, 6, 9, 7, 12, 10, 6, 8, 9, 5, 7, 11, 6, 7][i],
        itens: JSON.parse(JSON.stringify(m.itens)), cond: JSON.parse(JSON.stringify(m.cond)), status: STS[i % STS.length], por: i % 4 === 3 ? 'Júnior Teles' : 'Ricardo Alves' };
      if (i % 3 === 0) p.itens.forEach(function (x) { if (x.opcional && x.preco < 400) x.incluido = true; });
      if (i % 5 === 1) p.itens[0].preco = Math.round(p.itens[0].preco * 1.08);
      if (i < 12 && (mid === 'split-inst' || mid === 'quadro' || mid === 'solar')) p.rev = '2026.10';
      d.propostas.unshift(p);
    });
    d.propostas.slice(0, 18).forEach(function (p, i) { if (p.status !== 'rascunho') d.downloads.unshift({ ts: p.criada + 600e3, proposta: p.id, por: p.por, formato: i % 3 ? 'PDF' : 'Link' }); });
    d.vistas = { 'split-higi': true, cftv: true, portao: true, caixa: true, tomadas: true };
    return d;
  }
  function restaurar() { gravar(semear()); }

  /* ---------- regras ---------- */
  function nova(mid) {
    var m = modelo(mid);
    return { id: null, modelo: mid, rev: m.rev, cliente: '', bairro: '', inicio: Date.now(), itens: JSON.parse(JSON.stringify(m.itens)), cond: JSON.parse(JSON.stringify(m.cond)), status: 'rascunho', por: 'Ricardo Alves' };
  }
  function conferir(p) {
    if (!p.cliente || p.cliente.trim().length < 2) return { campo: 'cliente', erro: 'Escreva o nome do cliente.' };
    var inc = p.itens.filter(function (x) { return x.incluido; });
    if (!inc.length) return { campo: 'itens', erro: 'Inclua pelo menos um item na proposta.' };
    for (var i = 0; i < p.itens.length; i++) {
      var x = p.itens[i];
      if (!x.incluido) continue;
      if (!x.desc || x.desc.trim().length < 3) return { campo: 'itens', erro: 'O item ' + (i + 1) + ' está sem descrição.' };
      if (!(x.qtd > 0)) return { campo: 'itens', erro: 'Quantidade do item "' + x.desc + '" precisa ser maior que zero.' };
      if (!(x.preco >= 0)) return { campo: 'itens', erro: 'Preço do item "' + x.desc + '" não pode ser negativo.' };
    }
    if (!(valor(p) > 0)) return { campo: 'itens', erro: 'A proposta está com valor zero.' };
    return null;
  }
  function salvar(p, status) {
    var e = conferir(p); if (e) return e;
    var d = db();
    if (!p.id) { d.seq++; p.id = 'RA-0' + d.seq; p.criada = Date.now(); p.minutos = Math.max(1, Math.round((Date.now() - (p.inicio || Date.now())) / 60000)); delete p.inicio; d.propostas.unshift(p); }
    else d.propostas = d.propostas.map(function (x) { return x.id === p.id ? p : x; });
    p.status = status || p.status;
    if (status === 'enviada') d.downloads.unshift({ ts: Date.now(), proposta: p.id, por: p.por, formato: 'PDF' });
    gravar(d);
    return { proposta: p };
  }
  function status(id, st) { var d = db(); d.propostas.forEach(function (p) { if (p.id === id) p.status = st; }); gravar(d); }
  function duplicar(id) {
    var d = db(), o = d.propostas.filter(function (p) { return p.id === id; })[0], m = modelo(o.modelo), c = JSON.parse(JSON.stringify(o));
    c.id = null; c.cliente = ''; c.bairro = ''; c.status = 'rascunho'; c.inicio = Date.now(); c.rev = m.rev; delete c.criada; delete c.minutos;
    return c;
  }
  function marcarVisto(mid) { var d = db(); d.vistas[mid] = true; gravar(d); }
  function novidades() { var d = db(); return MODELOS.filter(function (m) { return !d.vistas[m.id]; }); }
  function addAssento(nome) {
    var d = db(), n = String(nome || '').trim();
    if (n.length < 3) return { erro: 'Escreva o nome de quem vai usar a licença.' };
    var ja = d.licenca.assentos.filter(function (a) { return a.nome.toLowerCase() === n.toLowerCase(); })[0];
    if (ja) return { erro: ja.nome + ' já está na licença.' };
    if (d.licenca.assentos.length >= MAX_ASSENTOS) return { erro: 'A licença de equipe tem ' + MAX_ASSENTOS + ' lugares. Tire alguém antes de incluir.' };
    d.licenca.assentos.push({ nome: n, papel: 'Equipe' }); gravar(d); return { ok: true };
  }
  function tirarAssento(nome) { var d = db(); d.licenca.assentos = d.licenca.assentos.filter(function (a) { return a.nome !== nome || a.papel === 'Titular'; }); gravar(d); }

  /* indicador do produto: modelos usados duas vezes ou mais nos últimos 30 dias */
  function indicador() {
    var d = db(), lim = Date.now() - 30 * DIA, uso = {}, uso30 = {};
    d.propostas.forEach(function (p) { if (!p.criada) return; uso[p.modelo] = (uso[p.modelo] || 0) + 1; if (p.criada >= lim) uso30[p.modelo] = (uso30[p.modelo] || 0) + 1; });
    var reus = MODELOS.filter(function (m) { return (uso30[m.id] || 0) >= 2; });
    var fechadas = d.propostas.filter(function (p) { return p.status === 'aceita' || p.status === 'recusada'; }), aceitas = d.propostas.filter(function (p) { return p.status === 'aceita'; });
    var com = d.propostas.filter(function (p) { return p.minutos; });
    return { modelos: MODELOS.length, reutilizados: reus.length, nomes: reus.map(function (m) { return m.nome; }), uso: uso, uso30: uso30, nunca: MODELOS.filter(function (m) { return !uso[m.id]; }),
      propostas: d.propostas.length, aceitas: aceitas.length, taxa: fechadas.length ? aceitas.length / fechadas.length : 0, valorAceito: aceitas.reduce(function (s, p) { return s + valor(p); }, 0),
      minutos: com.length ? com.reduce(function (s, p) { return s + p.minutos; }, 0) / com.length : 0 };
  }
  function pedirTeste(x) { var d = db(); var p = { id: 'MO-' + (701 + d.pedidos.length), ts: Date.now(), oficio: x.oficio, nome: x.nome, email: x.email }; d.pedidos.unshift(p); gravar(d); return p; }

  window.MOLDE = { KEY: KEY, OFICIOS: OFICIOS, MODELOS: MODELOS, MAX_ASSENTOS: MAX_ASSENTOS, brl: brl, brl0: brl0, dataBr: dataBr, db: db, aoMudar: aoMudar, modelo: modelo, valor: valor,
    nova: nova, conferir: conferir, salvar: salvar, status: status, duplicar: duplicar, marcarVisto: marcarVisto, novidades: novidades, addAssento: addAssento, tirarAssento: tirarAssento,
    indicador: indicador, restaurar: restaurar, pedirTeste: pedirTeste };
})();
