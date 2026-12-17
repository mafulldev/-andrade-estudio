/* VEIO: catálogo do lojista (busca, identificação guiada, listas por fazenda, pedido conferido) */
(function () {
  'use strict';
  var V = window.VEIO, D = window.VEIO_DESENHO;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  var cat = '', q = '', listaSel = '', salvando = false;
  var d0 = V.db();
  $('[data-loja]').innerHTML = 'Lojista: <b>' + esc(d0.loja.nome) + '</b>';

  /* ---------- catálogo ---------- */
  $('[data-cats]').innerHTML = '<button type="button" data-cat="" aria-pressed="true">Tudo</button>' + V.CATS.map(function (c) { return '<button type="button" data-cat="' + c.id + '" aria-pressed="false">' + c.nome + '</button>'; }).join('');
  function estoqueTxt(p) { return p.estoque <= 0 ? '<span class="est est--sem">Sob encomenda (7 dias)</span>' : p.estoque < p.emb * 5 ? '<span class="est est--baixo">Últimas ' + p.estoque + '</span>' : '<span class="est">' + p.estoque.toLocaleString('pt-BR') + ' em estoque</span>'; }
  function cartao(p, compacto) {
    return '<li class="item' + (compacto ? ' item--compacto' : '') + '"><div class="item__img">' + D(p) + '<span class="item__diam">' + p.diam + ' mm</span></div>' +
      '<div class="item__txt"><p class="mono">' + p.sku + '</p><h3>' + esc(p.nome) + '</h3><p class="item__emb">' + (p.emb > 1 ? 'Pacote com ' + p.emb + ' · ' : '') + p.un + (p.rosca ? ' · rosca ' + p.rosca : '') + '</p>' + estoqueTxt(p) + '</div>' +
      '<div class="item__compra"><p class="preco">' + V.brl(p.preco) + '<small>/' + (p.un.indexOf('rolo') === 0 ? 'rolo' : 'peça') + '</small></p>' +
      '<div class="qtd"><label class="sr" for="q-' + p.sku + (compacto ? '-c' : '') + '">Quantidade de ' + p.sku + '</label><input id="q-' + p.sku + (compacto ? '-c' : '') + '" type="number" inputmode="numeric" min="' + p.emb + '" step="' + p.emb + '" value="' + p.emb + '" data-qtd-de="' + p.sku + '">' +
      '<button type="button" class="btn btn--sm" data-add="' + p.sku + '">Adicionar</button></div></div></li>';
  }
  function grade() {
    var r = V.buscar(q, cat);
    $('[data-grade]').innerHTML = r.map(function (p) { return cartao(p); }).join('') || '<li class="vazio">Nenhuma peça com "' + esc(q) + '". Tente o diâmetro (ex.: 25 mm) ou use "Não sei o código".</li>';
    $('[data-resultado]').textContent = r.length + (r.length === 1 ? ' peça' : ' peças') + (q ? ' para "' + q + '"' : '') + (cat ? ' em ' + V.CATS.filter(function (c) { return c.id === cat; })[0].nome.toLowerCase() : '');
  }
  $('[data-busca]').addEventListener('submit', function (e) { e.preventDefault(); });
  $('#q').addEventListener('input', function (e) { q = e.target.value; grade(); });

  /* ---------- listas ---------- */
  function listas() {
    var d = V.db();
    $('[data-listas]').innerHTML = d.listas.map(function (l) {
      var ped = d.pedidos.filter(function (p) { return p.id === l.ultimo; })[0];
      return '<li class="lista"><h3>' + esc(l.nome) + '</h3><p class="dica">' + l.itens.length + ' itens · diâmetros ' + (l.diams || []).join(', ') + ' mm</p>' +
        '<p class="lista__ult">' + (ped ? 'Último: <b>' + ped.id + '</b> · ' + V.brl(ped.total) : 'Sem pedido ainda') + '</p>' +
        '<ul class="lista__itens">' + l.itens.slice(0, 4).map(function (i) { return '<li><span class="mono">' + i.sku + '</span> × ' + i.qtd + '</li>'; }).join('') + (l.itens.length > 4 ? '<li>+ ' + (l.itens.length - 4) + ' itens</li>' : '') + '</ul>' +
        '<button type="button" class="btn btn--sm btn--largo" data-repetir="' + l.id + '">Repetir último pedido</button></li>';
    }).join('');
  }

  /* ---------- pedido (sacola) ---------- */
  function carrinho() { return V.db().carrinho || []; }
  function adicionar(sku, qtd) {
    var p = V.porSku(sku), c = carrinho().slice(), it = c.filter(function (x) { return x.sku === sku; })[0];
    qtd = Math.max(1, Math.round(qtd || p.emb));
    if (it) it.qtd += qtd; else c.push({ sku: sku, qtd: qtd });
    V.salvarCarrinho(c);
    aviso(qtd + ' × ' + sku + ' no pedido.');
  }
  function sacola() {
    var d = V.db(), c = d.carrinho || [];
    $('[data-n]').textContent = c.length;
    $('[data-lista-sel]').innerHTML = '<option value="">Sem lista (pedido avulso)</option>' + d.listas.map(function (l) { return '<option value="' + l.id + '"' + (l.id === listaSel ? ' selected' : '') + '>' + esc(l.nome) + '</option>'; }).join('');
    $('[data-itens]').innerHTML = c.map(function (it) {
      var p = V.porSku(it.sku);
      return '<li class="linha"><div><p class="mono">' + p.sku + '</p><p>' + esc(p.nome) + '</p><small>' + V.brl(p.preco) + ' × ' + it.qtd + ' = <b>' + V.brl(p.preco * it.qtd) + '</b></small></div>' +
        '<div class="linha__qtd"><button type="button" data-menos="' + p.sku + '" aria-label="Diminuir ' + p.sku + '">−</button><span>' + it.qtd + '</span><button type="button" data-mais="' + p.sku + '" aria-label="Aumentar ' + p.sku + '">+</button><button type="button" class="tirar" data-tirar="' + p.sku + '" aria-label="Tirar ' + p.sku + ' do pedido">×</button></div></li>';
    }).join('') || '<li class="vazio">Nada no pedido. Busque pelo código, use uma lista ou o "Não sei o código".</li>';
    var lista = d.listas.filter(function (l) { return l.id === listaSel; })[0];
    var av = V.conferir(c, lista ? lista.diams : []);
    $('[data-avisos]').innerHTML = av.length ? '<p class="avisos__tit">Conferência antes de enviar</p><ul>' + av.map(function (a) { return '<li class="av av--' + a.tipo + '">' + esc(a.txt) + '</li>'; }).join('') + '</ul>' : (c.length ? '<p class="av av--ok">Diâmetros e pacotes conferidos.</p>' : '');
    $('[data-total]').textContent = V.brl(V.total(c.map(function (x) { var p = V.porSku(x.sku); return { sku: x.sku, qtd: Math.ceil(x.qtd / p.emb) * p.emb }; })));
    $('[data-enviar]').disabled = !c.length;
    $('[data-enviar]').textContent = av.some(function (a) { return a.tipo === 'diametro'; }) ? 'Enviar para revisão técnica' : 'Enviar pedido';
    $('[data-salvar-lista]').hidden = !c.length;
  }
  var aberta = false;
  function abrirSacola(sim) {
    aberta = sim;
    $('[data-sacola]').hidden = !sim; $('[data-veu]').hidden = !sim;
    $('[data-abrir-sacola]').setAttribute('aria-expanded', String(sim));
    document.body.classList.toggle('travado', sim);
    if (sim) { $('[data-feito]').hidden = true; $('.sacola__corpo').hidden = false; $('.sacola__rodape').hidden = false; $('[data-fechar-sacola]').focus(); }
    else $('[data-abrir-sacola]').focus();
  }
  $('[data-lista-sel]').addEventListener('change', function (e) { listaSel = e.target.value; sacola(); });

  /* ---------- identificação guiada ---------- */
  var dlg = $('#ident'), id = { passo: 1, cat: '', diam: 0, enc: '' };
  function ident() {
    var corpo = '', tit = '', passo = '';
    if (id.passo === 1) {
      passo = 'Passo 1 de 3'; tit = 'Que tipo de peça é?';
      corpo = '<div class="opcoes">' + V.CATS.map(function (c) { var ex = V.SKUS.filter(function (p) { return p.cat === c.id; })[0]; return '<button type="button" class="op" data-id-cat="' + c.id + '">' + D(ex) + '<b>' + c.nome + '</b></button>'; }).join('') + '</div>';
    } else if (id.passo === 2) {
      passo = 'Passo 2 de 3'; tit = 'Qual a medida do tubo?';
      corpo = '<p class="dica">Encoste o tubo na tela (celular com brilho alto) ou meça por fora com uma régua. O número vem impresso no tubo.</p><div class="opcoes opcoes--diam">' + V.diamsDe(id.cat).map(function (dm) {
        var r = dm * 0.9;
        return '<button type="button" class="op op--diam" data-id-diam="' + dm + '"><svg viewBox="0 0 60 60" aria-hidden="true"><circle cx="30" cy="30" r="' + r / 2 + '" fill="#E8EEF4" stroke="#0F4C81" stroke-width="3"/><circle cx="30" cy="30" r="' + (r / 2 - 4) + '" fill="#fff"/></svg><b>' + dm + ' mm</b><small>' + (dm === 16 ? 'gotejo, linha lateral' : dm <= 25 ? 'ramal, jardim' : 'linha principal') + '</small></button>';
      }).join('') + '</div>';
    } else if (id.passo === 3) {
      var encs = V.encaixesDe(id.cat, id.diam);
      if (!encs.length) { id.passo = 4; return ident(); }
      passo = 'Passo 3 de 3'; tit = 'Como ela encaixa?';
      corpo = '<div class="opcoes">' + encs.map(function (e) { var ex = V.identificar(id.cat, id.diam, e)[0]; return '<button type="button" class="op" data-id-enc="' + e + '">' + D(ex) + '<b>' + V.ENCAIXES[e] + '</b></button>'; }).join('') + '</div>';
    } else {
      var r = V.identificar(id.cat, id.diam, id.enc);
      passo = 'Resultado'; tit = r.length === 1 ? 'Encontramos a peça' : r.length + ' peças com essa descrição';
      corpo = '<ul class="grade grade--1">' + r.map(function (p) { return cartao(p, true); }).join('') + '</ul><p class="dica">Ainda em dúvida? Mande o pedido assim mesmo: diâmetro estranho à lista vai para revisão técnica antes da separação.</p>';
    }
    $('[data-ident-passo]').textContent = passo; $('[data-ident-tit]').textContent = tit; $('[data-ident-corpo]').innerHTML = corpo;
    $('[data-ident-voltar]').hidden = id.passo === 1;
  }

  /* ---------- eventos ---------- */
  document.addEventListener('click', function (e) {
    var b;
    if ((b = e.target.closest('[data-cat]'))) { cat = b.getAttribute('data-cat'); document.querySelectorAll('[data-cat]').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); }); grade(); return; }
    if ((b = e.target.closest('[data-add]'))) { var sku = b.getAttribute('data-add'), inp = b.parentNode.querySelector('input'); adicionar(sku, +inp.value); return; }
    if ((b = e.target.closest('[data-repetir]'))) {
      var l = V.db().listas.filter(function (x) { return x.id === b.getAttribute('data-repetir'); })[0];
      listaSel = l.id; V.salvarCarrinho(l.itens.map(function (i) { return { sku: i.sku, qtd: i.qtd }; })); abrirSacola(true); return;
    }
    if (e.target.closest('[data-abrir-sacola]')) { abrirSacola(true); return; }
    if (e.target.closest('[data-fechar-sacola]') || e.target.closest('[data-veu]')) { abrirSacola(false); return; }
    if ((b = e.target.closest('[data-mais]')) || (b = e.target.closest('[data-menos]'))) {
      var s = b.getAttribute('data-mais') || b.getAttribute('data-menos'), p = V.porSku(s), c = carrinho();
      c.forEach(function (it) { if (it.sku === s) it.qtd = Math.max(p.emb, it.qtd + (b.hasAttribute('data-mais') ? p.emb : -p.emb)); });
      V.salvarCarrinho(c); return;
    }
    if ((b = e.target.closest('[data-tirar]'))) { V.salvarCarrinho(carrinho().filter(function (it) { return it.sku !== b.getAttribute('data-tirar'); })); return; }
    if (e.target.closest('[data-enviar]')) {
      var ped = V.enviarPedido(listaSel, carrinho(), $('[data-obs]').value.trim());
      $('[data-obs]').value = '';
      $('.sacola__corpo').hidden = true; $('.sacola__rodape').hidden = true; $('[data-feito]').hidden = false;
      $('[data-feito-cod]').textContent = ped.id + ' · ' + V.brl(ped.total);
      $('[data-feito-tit]').textContent = ped.status === 'revisao' ? 'Pedido na revisão técnica' : 'Pedido recebido';
      $('[data-feito-txt]').textContent = ped.status === 'revisao' ? 'Um técnico confere o diâmetro e confirma pelo canal da loja antes de separar. Nada sai errado do galpão.' : 'Entra na separação ainda hoje se chegou até 15h. A nota segue junto com a carga.';
      $('[data-feito]').focus();
      return;
    }
    if (e.target.closest('[data-novo]')) { abrirSacola(false); return; }
    if (e.target.closest('[data-salvar-lista]')) {
      if (!salvando) { salvando = true; var f = document.createElement('form'); f.className = 'nova-lista'; f.setAttribute('data-nova-lista', ''); f.innerHTML = '<label class="campo"><span>Nome da lista (cliente ou fazenda)</span><input name="nome" maxlength="60" required placeholder="Ex.: Sítio Três Irmãos · maracujá"></label><button class="btn btn--sm">Salvar lista</button>'; $('[data-salvar-lista]').after(f); f.elements.nome.focus(); }
      return;
    }
    if (e.target.closest('[data-identificar]')) { id = { passo: 1, cat: '', diam: 0, enc: '' }; ident(); dlg.showModal(); return; }
    if (e.target.closest('[data-fechar-ident]') || e.target === dlg) { dlg.close(); return; }
    if ((b = e.target.closest('[data-id-cat]'))) { id.cat = b.getAttribute('data-id-cat'); id.passo = 2; ident(); return; }
    if ((b = e.target.closest('[data-id-diam]'))) { id.diam = +b.getAttribute('data-id-diam'); id.passo = 3; ident(); return; }
    if ((b = e.target.closest('[data-id-enc]'))) { id.enc = b.getAttribute('data-id-enc'); id.passo = 4; ident(); return; }
    if (e.target.closest('[data-ident-voltar]')) { if (id.passo === 4 && !id.enc) id.passo = 2; else id.passo--; if (id.passo === 3) id.enc = ''; ident(); }
  });
  document.addEventListener('submit', function (e) {
    if (!e.target.matches('[data-nova-lista]')) return;
    e.preventDefault();
    var nome = e.target.elements.nome.value.trim(); if (!nome) return;
    var c = carrinho(), l = V.salvarLista({ nome: nome, itens: c.map(function (x) { return { sku: x.sku, qtd: x.qtd }; }), diams: [] });
    listaSel = l.id; salvando = false; e.target.remove(); sacola(); listas();
    aviso('Lista "' + nome + '" salva.');
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && aberta) abrirSacola(false); });

  var tEl = document.createElement('div'); tEl.className = 'toast'; tEl.setAttribute('role', 'status'); document.body.appendChild(tEl);
  var tT;
  function aviso(m) { tEl.textContent = m; tEl.classList.add('on'); clearTimeout(tT); tT = setTimeout(function () { tEl.classList.remove('on'); }, 3200); }

  V.aoMudar(function () { sacola(); listas(); grade(); });
  grade(); listas(); sacola();
})();
