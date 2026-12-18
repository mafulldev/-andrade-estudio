/* ESQUADRO: desenho da elevação em SVG, usado no painel, no link do cliente e no site */
(function () {
  'use strict';
  var E = window.ESQUADRO;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  /* v: versão; mud: lista de diff (marca em âmbar o que mudou) */
  function desenho(v, mud, rotulo) {
    var tot = v.base.reduce(function (a, m) { return a + m.l; }, 0), totA = v.aereo.reduce(function (a, m) { return a + m.l; }, 0);
    var W = Math.max(tot, totA, 100), pad = 14, yA = 10, hA = 70, yB = 130, hB = 90, chao = yB + hB;
    var muda = {}; (mud || []).forEach(function (x) { muda[x.zona + x.i] = 1; });
    var s = '<svg class="desenho" viewBox="' + (-pad) + ' -4 ' + (W + pad * 2) + ' ' + (chao + 54) + '" role="img" aria-label="' + esc(rotulo || 'Elevação do móvel, versão ' + v.n) + '">';
    s += '<line x1="' + (-pad) + '" y1="' + chao + '" x2="' + (W + pad) + '" y2="' + chao + '" class="d-chao"/>';
    var x = 0;
    v.aereo.forEach(function (m, i) {
      if (m.t !== 'vazio') {
        var c = muda['aereo' + i] ? ' d-muda' : '';
        s += '<rect x="' + (x + .8) + '" y="' + yA + '" width="' + (m.l - 1.6) + '" height="' + hA + '" class="d-mod' + c + '"/>';
        if (m.t === 'portas') { if (m.l > 50) s += '<line x1="' + (x + m.l / 2) + '" y1="' + (yA + 2) + '" x2="' + (x + m.l / 2) + '" y2="' + (yA + hA - 2) + '" class="d-linha"/>'; s += '<line x1="' + (x + m.l / 2 - (m.l > 50 ? 5 : -m.l / 2 + 8)) + '" y1="' + (yA + hA - 10) + '" x2="' + (x + m.l / 2 - (m.l > 50 ? 5 : -m.l / 2 + 8)) + '" y2="' + (yA + hA - 4) + '" class="d-puxa"/>'; }
        if (m.t === 'basculante') s += '<line x1="' + (x + 6) + '" y1="' + (yA + hA - 6) + '" x2="' + (x + m.l - 6) + '" y2="' + (yA + hA - 6) + '" class="d-puxa"/>';
        if (m.t === 'nicho') s += '<line x1="' + (x + 2) + '" y1="' + (yA + hA / 2) + '" x2="' + (x + m.l - 2) + '" y2="' + (yA + hA / 2) + '" class="d-linha"/>';
      } else if (muda['aereo' + i]) s += '<rect x="' + (x + .8) + '" y="' + yA + '" width="' + (m.l - 1.6) + '" height="' + hA + '" class="d-vazio d-muda"/>';
      x += m.l;
    });
    x = 0;
    v.base.forEach(function (m, i) {
      var c = muda['base' + i] ? ' d-muda' : '', alto = m.t === 'torre', y = alto ? yA : yB, h = alto ? chao - yA : hB;
      s += '<rect x="' + (x + .8) + '" y="' + y + '" width="' + (m.l - 1.6) + '" height="' + (h - 6) + '" class="d-mod' + c + '"/>';
      if (m.t === 'gaveteiro') for (var g = 1; g < 3; g++) s += '<line x1="' + (x + 2) + '" y1="' + (y + g * (h - 6) / 3) + '" x2="' + (x + m.l - 2) + '" y2="' + (y + g * (h - 6) / 3) + '" class="d-linha"/>';
      if (m.t === 'gaveteiro') for (var g2 = 0; g2 < 3; g2++) s += '<line x1="' + (x + m.l / 2 - 6) + '" y1="' + (y + g2 * (h - 6) / 3 + 6) + '" x2="' + (x + m.l / 2 + 6) + '" y2="' + (y + g2 * (h - 6) / 3 + 6) + '" class="d-puxa"/>';
      if (m.t === 'portas' || m.t === 'pia' || m.t === 'cooktop') { if (m.l > 50) s += '<line x1="' + (x + m.l / 2) + '" y1="' + (y + 2) + '" x2="' + (x + m.l / 2) + '" y2="' + (y + h - 8) + '" class="d-linha"/>'; s += '<line x1="' + (x + 6) + '" y1="' + (y + 6) + '" x2="' + (x + 6) + '" y2="' + (y + 14) + '" class="d-puxa"/>'; }
      if (m.t === 'pia') s += '<path d="M' + (x + m.l * .3) + ' ' + (y - 2) + 'h' + (m.l * .4) + '" class="d-tampo"/><path d="M' + (x + m.l / 2) + ' ' + (y - 2) + 'v-12h6" class="d-linha"/>';
      if (m.t === 'cooktop') s += '<path d="M' + (x + m.l * .2) + ' ' + (y - 2) + 'h' + (m.l * .6) + '" class="d-tampo"/>';
      if (m.t === 'torre') { s += '<line x1="' + (x + 2) + '" y1="' + (yA + 62) + '" x2="' + (x + m.l - 2) + '" y2="' + (yA + 62) + '" class="d-linha"/><rect x="' + (x + 8) + '" y="' + (yA + 80) + '" width="' + (m.l - 16) + '" height="38" class="d-forno"/><rect x="' + (x + 8) + '" y="' + (yA + 124) + '" width="' + (m.l - 16) + '" height="34" class="d-forno"/>'; }
      if (m.t === 'nicho') s += '<line x1="' + (x + 2) + '" y1="' + (y + h / 2 - 3) + '" x2="' + (x + m.l - 2) + '" y2="' + (y + h / 2 - 3) + '" class="d-linha"/>';
      s += '<text x="' + (x + m.l / 2) + '" y="' + (chao + 16) + '" class="d-cota' + c + '">' + m.l + '</text>';
      x += m.l;
    });
    s += '<path d="M0 ' + (chao + 26) + 'v8M' + tot + ' ' + (chao + 26) + 'v8M0 ' + (chao + 30) + 'H' + tot + '" class="d-total"/><text x="' + (tot / 2) + '" y="' + (chao + 42) + '" class="d-cota d-cota--tot">' + tot + ' cm</text>';
    return s + '</svg>';
  }
  var ESTADOS = { aguardando: 'Aguardando aceite', reaprovar: 'Versão nova sem aceite', ajuste: 'Ajuste pedido', aprovado: 'Aprovado', cortado: 'Cortado' };
  window.ESQUADRO_UI = { esc: esc, desenho: desenho, ESTADOS: ESTADOS };
})();
