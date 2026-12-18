/* NASCENTE: achar refil por aparelho, identificar sem modelo, lembrete de troca, sacola com Pix de demonstração */
(function () {
  'use strict';
  var N = window.NASCENTE;
  var $ = function (s) { return document.querySelector(s); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  /* desenho de cada encaixe (sem fotos) */
  function desenho(enc) {
    var A = '#0B5E5A', C = '#E8644A', s = '<svg viewBox="0 0 120 90" aria-hidden="true" class="refil-svg">';
    if (enc === 'rosca') { s += '<rect x="42" y="22" width="36" height="58" rx="8" fill="#DCEFEC" stroke="' + A + '" stroke-width="3"/><rect x="48" y="8" width="24" height="14" rx="3" fill="' + A + '"/>'; for (var i = 0; i < 4; i++) s += '<path d="M48 ' + (10 + i * 3) + 'h24" stroke="#fff" stroke-width="1.4"/>'; }
    else if (enc === 'baioneta') s += '<rect x="42" y="22" width="36" height="58" rx="8" fill="#DCEFEC" stroke="' + A + '" stroke-width="3"/><rect x="50" y="8" width="20" height="14" rx="3" fill="' + A + '"/><rect x="40" y="12" width="10" height="5" rx="2" fill="' + C + '"/><rect x="70" y="12" width="10" height="5" rx="2" fill="' + C + '"/>';
    else if (enc === 'vela') s += '<path d="M44 70V34a16 16 0 0 1 32 0v36z" fill="#F3E6D8" stroke="#B78B5E" stroke-width="3"/><rect x="54" y="70" width="12" height="14" rx="2" fill="' + A + '"/>';
    else s += '<rect x="30" y="30" width="60" height="30" rx="15" fill="#DCEFEC" stroke="' + A + '" stroke-width="3"/><rect x="52" y="60" width="16" height="16" rx="3" fill="' + A + '"/><path d="M60 80c3 4 4 6 4 7a4 4 0 0 1-8 0c0-1 1-3 4-7z" fill="#5BB7D8"/>';
    return s + '</svg>';
  }

  /* ---------- achador ---------- */
  var est = { modo: 'marca', marca: '', tipo: '' };
  var escolhido = null; /* aparelho escolhido */
  function marcas() { var m = {}; N.APARELHOS.forEach(function (a) { m[a.marca] = (m[a.marca] || 0) + 1; }); return m; }
  function achador() {
    var corpo = '', tit = '', n = '';
    if (est.modo === 'marca') {
      n = 'Passo 1 de 2'; tit = 'Qual a marca do aparelho?';
      var m = marcas(); corpo = '<div class="ops">' + Object.keys(m).map(function (k) { return '<button type="button" class="op" data-marca="' + esc(k) + '"><b>' + esc(k) + '</b><small>' + m[k] + (m[k] === 1 ? ' modelo' : ' modelos') + '</small></button>'; }).join('') + '</div>';
    } else if (est.modo === 'modelo') {
      n = 'Passo 2 de 2'; tit = 'Qual o modelo do ' + est.marca + '?';
      corpo = '<p class="dica">O modelo vem numa etiqueta atrás ou embaixo do aparelho.</p><div class="ops">' + N.APARELHOS.filter(function (a) { return a.marca === est.marca; }).map(function (a) { return '<button type="button" class="op" data-ap="' + a.id + '"><b>' + esc(a.modelo) + '</b><small>' + N.TIPOS[a.tipo] + '</small></button>'; }).join('') + '</div>';
    } else if (est.modo === 'tipo') {
      n = 'Sem modelo · 1 de 2'; tit = 'Que tipo de aparelho é?';
      corpo = '<div class="ops">' + Object.keys(N.TIPOS).map(function (t) { return '<button type="button" class="op" data-tipo="' + t + '"><b>' + N.TIPOS[t] + '</b></button>'; }).join('') + '</div>';
    } else {
      n = 'Sem modelo · 2 de 2'; tit = 'Como o refil sai?';
      var encs = {}; N.APARELHOS.forEach(function (a) { if (a.tipo === est.tipo) encs[a.encaixe] = 1; });
      corpo = '<div class="ops ops--img">' + Object.keys(encs).map(function (e) { return '<button type="button" class="op" data-enc="' + e + '">' + desenho(e) + '<b>' + N.ENCAIXES[e] + '</b></button>'; }).join('') + '</div>';
    }
    $('[data-passo-n]').textContent = n; $('[data-passo-tit]').textContent = tit; $('[data-passo-corpo]').innerHTML = corpo;
    $('[data-voltar]').hidden = est.modo === 'marca';
    $('[data-nao-sei]').hidden = est.modo === 'tipo' || est.modo === 'encaixe';
  }

  function cartaoRefil(r, ap) {
    var pessoas = 4, t = N.proximaTroca(r.id, pessoas);
    return '<li class="refil"><div class="refil__img">' + desenho(r.encaixe) + '</div><div class="refil__txt"><p class="mono">' + r.id + ' · ' + r.cm + ' cm</p><h3>' + esc(r.nome) + '</h3><p>' + esc(r.desc) + '</p>' +
      '<p class="dura">Dura até ' + r.meses + ' meses ou ' + r.litros.toLocaleString('pt-BR') + ' litros. Numa casa de 4 pessoas, troque em cerca de ' + Math.round(t.dias / 30.4) + ' meses.</p>' +
      (r.estoque <= 0 ? '<p class="est est--sem">Sem estoque: chega em 5 dias úteis</p>' : r.estoque < 30 ? '<p class="est est--baixo">Últimas ' + r.estoque + ' unidades</p>' : '<p class="est">Pronta entrega</p>') + '</div>' +
      '<div class="refil__compra"><p class="preco">' + N.brl(r.preco) + '</p><button type="button" class="btn" data-add="' + r.id + '" data-add-ap="' + (ap ? ap.id : '') + '">Pôr na sacola</button></div></li>';
  }
  function mostrarAparelho(ap) {
    escolhido = ap;
    var rs = N.compativeis(ap.id);
    $('#resultado').hidden = false;
    $('[data-res-sobre]').textContent = 'Compatível com ' + ap.marca + ' ' + ap.modelo;
    $('[data-res-tit]').textContent = rs.length === 1 ? 'Este é o refil que encaixa.' : rs.length + ' refis encaixam no seu aparelho.';
    $('[data-res-dica]').textContent = N.TIPOS[ap.tipo] + ' · ' + N.ENCAIXES[ap.encaixe] + '. Só listamos o que testamos neste modelo.';
    $('[data-refis]').innerHTML = rs.map(function (r) { return cartaoRefil(r, ap); }).join('') || '<li class="vazio">Nenhum refil liberado para este modelo agora. Fale com a loja.</li>';
    $('#resultado').scrollIntoView({ behavior: 'smooth' });
  }
  function mostrarEncaixe(enc) {
    escolhido = null;
    var r = N.porEncaixe(est.tipo, enc);
    $('#resultado').hidden = false;
    $('[data-res-sobre]').textContent = N.TIPOS[est.tipo] + ' · ' + N.ENCAIXES[enc];
    $('[data-res-tit]').textContent = r.refis.length === 1 ? 'Um refil tem esse encaixe.' : r.refis.length + ' refis têm esse encaixe.';
    $('[data-res-dica]').textContent = 'Serve nos modelos: ' + r.aparelhos.map(function (a) { return a.marca + ' ' + a.modelo; }).join(', ') + '. Confira a etiqueta para ter certeza.';
    $('[data-refis]').innerHTML = r.refis.map(function (x) { return cartaoRefil(x, null); }).join('');
    $('#resultado').scrollIntoView({ behavior: 'smooth' });
  }

  /* ---------- quando trocar ---------- */
  var calc = $('[data-calc]');
  $('[data-calc-ref]').innerHTML = N.REFIS.map(function (r) { return '<option value="' + r.id + '">' + esc(r.nome) + '</option>'; }).join('');
  calc.elements.desde.value = new Date().toISOString().slice(0, 10);
  function calcula() {
    var desde = new Date(calc.elements.desde.value + 'T12:00').getTime() || Date.now();
    var t = N.proximaTroca(calc.elements.ref.value, +calc.elements.pessoas.value || 1, desde);
    $('[data-calc-res]').innerHTML = '<b>Troque em ' + N.dataBr(t.data) + '</b><span>' + (t.porLitros ? 'Pelos litros: ' + t.litrosDia + ' L por dia acabam antes do prazo.' : 'Pelo prazo: o carvão perde força antes de os litros acabarem.') + '</span>';
  }
  calc.addEventListener('input', calcula); calc.addEventListener('change', calcula); calculo();
  function calculo() { calcula(); }

  /* ---------- sacola ---------- */
  var sacola = [];
  function avisos() {
    var out = [];
    sacola.forEach(function (i) {
      var r = N.refil(i.ref);
      if (i.ap && !N.serve(i.ap, i.ref)) { var a = N.aparelho(i.ap); out.push({ t: 'erro', txt: r.nome + ' não encaixa no ' + a.marca + ' ' + a.modelo + '.' }); }
      if (!i.ap) out.push({ t: 'info', txt: r.nome + ' sem aparelho escolhido: confira o encaixe antes de pagar.' });
      if (r.estoque < i.qtd) out.push({ t: 'info', txt: r.nome + ': ' + (r.estoque ? 'só ' + r.estoque + ' em estoque.' : 'sai em 5 dias úteis.') });
    });
    return out;
  }
  function totais() { var t = sacola.reduce(function (s, i) { return s + N.refil(i.ref).preco * i.qtd; }, 0), k = $('[data-kit]').checked; return { bruto: t, total: k ? t * .9 : t }; }
  function render() {
    $('[data-n]').textContent = sacola.reduce(function (s, i) { return s + i.qtd; }, 0);
    $('[data-itens]').innerHTML = sacola.map(function (i, k) {
      var r = N.refil(i.ref), a = i.ap ? N.aparelho(i.ap) : null;
      return '<li class="linha"><div><p><b>' + esc(r.nome) + '</b></p><small>' + (a ? 'para ' + esc(a.marca + ' ' + a.modelo) : 'sem aparelho escolhido') + ' · ' + N.brl(r.preco) + '</small></div>' +
        '<div class="linha__qtd"><button type="button" data-menos="' + k + '" aria-label="Diminuir ' + esc(r.nome) + '">−</button><span>' + i.qtd + '</span><button type="button" data-mais="' + k + '" aria-label="Aumentar ' + esc(r.nome) + '">+</button></div></li>';
    }).join('') || '<li class="vazio">Sacola vazia. Ache o refil pelo modelo do aparelho.</li>';
    var av = avisos();
    $('[data-avisos]').innerHTML = av.map(function (a) { return '<p class="av av--' + a.t + '">' + esc(a.txt) + '</p>'; }).join('');
    var r0 = sacola[0] ? N.refil(sacola[0].ref) : null;
    $('[data-kit-txt]').textContent = r0 ? '10% menos. Enviamos a cada ' + r0.meses + ' meses; cancela quando quiser.' : '10% menos. Cancela quando quiser.';
    var t = totais();
    $('[data-total]').innerHTML = (t.total !== t.bruto ? '<s>' + N.brl(t.bruto) + '</s> ' : '') + N.brl(t.total);
    var bloqueia = av.some(function (a) { return a.t === 'erro'; });
    $('[data-ir-dados]').disabled = !sacola.length || bloqueia;
    $('[data-ir-dados]').textContent = bloqueia ? 'Tire o refil que não encaixa' : 'Continuar';
  }
  function etapa(nome) { document.querySelectorAll('[data-etapa]').forEach(function (e) { e.hidden = e.getAttribute('data-etapa') !== nome; }); $('[data-sacola-tit]').textContent = { itens: 'Sacola', dados: 'Entrega', pix: 'Pagamento', feito: 'Pedido feito' }[nome]; }
  var aberta = false;
  function abrir(sim) {
    aberta = sim; $('[data-sacola]').hidden = !sim; $('[data-veu]').hidden = !sim;
    $('[data-abrir-sacola]').setAttribute('aria-expanded', String(sim)); document.body.classList.toggle('travado', sim);
    if (sim) { etapa('itens'); render(); $('[data-fechar-sacola]').focus(); } else $('[data-abrir-sacola]').focus();
  }
  function qr(txt) {
    var s = '', h = 0; for (var i = 0; i < txt.length; i++) h = (h * 31 + txt.charCodeAt(i)) >>> 0;
    for (var y = 0; y < 21; y++) for (var x = 0; x < 21; x++) {
      var canto = (x < 7 && y < 7) || (x > 13 && y < 7) || (x < 7 && y > 13);
      var on = canto ? (x % 6 === 0 || y % 6 === 0 || (x % 7 > 1 && x % 7 < 5 && y % 7 > 1 && y % 7 < 5) || (x > 13 && (x - 14) % 6 === 0)) : ((h >> ((x * 3 + y * 7) % 31)) & 1) ^ ((x * y) % 3 === 0 ? 1 : 0);
      if (on) s += '<rect x="' + x + '" y="' + y + '" width="1" height="1"/>';
    }
    return s;
  }

  var form = $('[data-dados]');
  form.elements.whats.addEventListener('input', function (e) {
    var d = e.target.value.replace(/\D/g, '').slice(0, 11);
    e.target.value = d.length > 6 ? '(' + d.slice(0, 2) + ') ' + d.slice(2, 7) + '-' + d.slice(7) : d.length > 2 ? '(' + d.slice(0, 2) + ') ' + d.slice(2) : d;
  });
  function lembreteTxt() { if (!sacola[0]) return; var t = N.proximaTroca(sacola[0].ref, +form.elements.pessoas.value || 1); $('[data-lembrete-txt]').textContent = 'Pelo uso de ' + (+form.elements.pessoas.value || 1) + ' pessoas, avisamos perto de ' + N.dataBr(t.data) + '.'; }
  form.addEventListener('input', function (e) { if (e.target.name === 'pessoas') lembreteTxt(); });
  var pendente = null;
  form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    var el = form.elements, erro = '';
    ['nome', 'email', 'whats', 'bairro'].forEach(function (n) { el[n].removeAttribute('aria-invalid'); });
    if (el.nome.value.trim().length < 2) { erro = 'Escreva o seu nome.'; el.nome.setAttribute('aria-invalid', 'true'); }
    else if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(el.email.value.trim())) { erro = 'Confira o e-mail.'; el.email.setAttribute('aria-invalid', 'true'); }
    else if (el.whats.value.replace(/\D/g, '').length < 10) { erro = 'Confira o WhatsApp com DDD.'; el.whats.setAttribute('aria-invalid', 'true'); }
    else if (el.bairro.value.trim().length < 5) { erro = 'Escreva a rua e o bairro.'; el.bairro.setAttribute('aria-invalid', 'true'); }
    var box = $('[data-dados-erro]'); box.hidden = !erro; box.textContent = erro;
    if (erro) { form.querySelector('[aria-invalid="true"]').focus(); return; }
    var r0 = N.refil(sacola[0].ref);
    pendente = { nome: el.nome.value.trim(), email: el.email.value.trim().toLowerCase(), whats: 'final ' + el.whats.value.replace(/\D/g, '').slice(-4), bairro: el.bairro.value.trim(),
      pessoas: +el.pessoas.value || 1, lembrete: el.lembrete.checked, kit: $('[data-kit]').checked ? r0.meses : 0, ap: sacola[0].ap, itens: sacola.slice() };
    $('[data-pix-total]').textContent = N.brl(totais().total);
    $('[data-qr]').innerHTML = qr(pendente.email + totais().total);
    etapa('pix'); $('[data-pagar]').focus();
  });

  document.addEventListener('click', function (e) {
    var b;
    if ((b = e.target.closest('[data-marca]'))) { est = { modo: 'modelo', marca: b.getAttribute('data-marca') }; achador(); return; }
    if ((b = e.target.closest('[data-ap]'))) { mostrarAparelho(N.aparelho(b.getAttribute('data-ap'))); return; }
    if (e.target.closest('[data-nao-sei]')) { est = { modo: 'tipo' }; achador(); return; }
    if ((b = e.target.closest('[data-tipo]'))) { est = { modo: 'encaixe', tipo: b.getAttribute('data-tipo') }; achador(); return; }
    if ((b = e.target.closest('[data-enc]'))) { mostrarEncaixe(b.getAttribute('data-enc')); return; }
    if (e.target.closest('[data-voltar]')) { est = est.modo === 'encaixe' ? { modo: 'tipo' } : { modo: 'marca' }; achador(); return; }
    if ((b = e.target.closest('[data-add]'))) {
      var ref = b.getAttribute('data-add'), ap = b.getAttribute('data-add-ap') || null, it = sacola.filter(function (x) { return x.ref === ref && x.ap === ap; })[0];
      if (it) it.qtd++; else sacola.push({ ref: ref, qtd: 1, ap: ap });
      render(); aviso(N.refil(ref).nome + ' na sacola.'); return;
    }
    if (e.target.closest('[data-abrir-sacola]')) { abrir(true); return; }
    if (e.target.closest('[data-fechar-sacola]') || e.target.closest('[data-veu]')) { abrir(false); return; }
    if ((b = e.target.closest('[data-mais]'))) { sacola[+b.getAttribute('data-mais')].qtd++; render(); return; }
    if ((b = e.target.closest('[data-menos]'))) { var k = +b.getAttribute('data-menos'); if (--sacola[k].qtd < 1) sacola.splice(k, 1); render(); return; }
    if (e.target.closest('[data-ir-dados]')) { etapa('dados'); lembreteTxt(); form.elements.nome.focus(); return; }
    if (e.target.closest('[data-voltar-itens]')) { etapa('itens'); return; }
    if (e.target.closest('[data-pagar]')) {
      var p = N.fecharPedido(pendente);
      sacola = []; render(); form.reset();
      var f = $('[data-etapa="feito"]');
      f.innerHTML = '<p class="mono">' + p.id + '</p><h3>Pedido pago.</h3><p>Sai amanhã para ' + esc(p.bairro) + '.' + (p.kit ? ' O próximo kit sai em ' + p.kit.meses + ' meses, com 10% a menos.' : '') + (p.lembrete ? ' Avisamos perto de ' + N.dataBr(p.lembrete) + ' para trocar.' : '') + '</p><p class="dica">Guarde o código para acompanhar em "Meu pedido".</p><button type="button" class="btn" data-fechar-sacola>Fechar</button>';
      etapa('feito'); f.focus();
    }
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && aberta) abrir(false); });

  $('[data-busca-ped]').addEventListener('submit', function (e) {
    e.preventDefault();
    var p = N.buscar(e.target.elements.cod.value), out = $('[data-busca-res]');
    if (!p) { out.innerHTML = '<p class="erro">Nenhum pedido com esse código. Confira na confirmação.</p>'; return; }
    out.innerHTML = '<p class="mono">' + p.id + ' · ' + N.dataBr(p.criado) + '</p><p><b>' + N.STATUS[p.status] + '</b> · ' + p.itens.map(function (i) { return i.qtd + '× ' + esc(N.refil(i.ref).nome); }).join(', ') + ' · ' + N.brl(p.total) + '</p>' +
      (p.kit ? '<p>Kit recorrente a cada ' + p.kit.meses + ' meses.</p>' : '') + (p.lembrete ? '<p>Próxima troca perto de ' + N.dataBr(p.lembrete) + '.</p>' : '');
  });

  var tEl = document.createElement('div'); tEl.className = 'toast'; tEl.setAttribute('role', 'status'); document.body.appendChild(tEl);
  var tT;
  function aviso(m) { tEl.textContent = m; tEl.classList.add('on'); clearTimeout(tT); tT = setTimeout(function () { tEl.classList.remove('on'); }, 3000); }

  $('[data-kit]').addEventListener('change', render);
  N.aoMudar(function () { render(); if (escolhido) { var y = scrollY; mostrarAparelho(escolhido); scrollTo(0, y); } });
  achador(); render();
})();
