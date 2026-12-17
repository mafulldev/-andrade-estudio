/* VEIO: desenho técnico simples de cada peça (SVG), usado no catálogo e no painel */
(function () {
  'use strict';
  var A = '#0F4C81', T = '#C4561E', L = '#14202B';
  function rosca(x, y, h) { var s = ''; for (var i = 0; i < 4; i++) s += '<path d="M' + x + ' ' + (y + i * h / 4) + 'l8 ' + h / 8 + '" stroke="' + L + '" stroke-width="1.5"/>'; return s; }
  window.VEIO_DESENHO = function (p) {
    var e = 6 + p.diam / 5; /* espessura proporcional ao diâmetro */
    var s = '<svg viewBox="0 0 120 80" aria-hidden="true" class="peca">';
    if (p.cat === 'tubo') {
      s += '<ellipse cx="60" cy="40" rx="44" ry="26" fill="none" stroke="' + A + '" stroke-width="' + e + '"/><ellipse cx="60" cy="40" rx="30" ry="15" fill="none" stroke="' + A + '" stroke-width="' + (e - 2) + '" opacity=".55"/>';
      if (/gotejador/i.test(p.nome)) for (var i = 0; i < 5; i++) s += '<circle cx="' + (30 + i * 15) + '" cy="' + (16 + (i % 2) * 48) + '" r="3" fill="' + T + '"/>';
    } else if (p.cat === 'conector') {
      var m = p.encaixe;
      if (m === 'te') s += '<path d="M14 46h92M60 46V12" stroke="' + A + '" stroke-width="' + e + '" stroke-linecap="round"/>';
      else if (m === 'cotovelo') s += '<path d="M20 58h40V16" fill="none" stroke="' + A + '" stroke-width="' + e + '" stroke-linecap="round" stroke-linejoin="round"/>';
      else if (m === 'fim') s += '<path d="M20 40h34" stroke="' + A + '" stroke-width="' + e + '" stroke-linecap="round"/><path d="M54 40c10-18 40-18 40 0s-30 18-40 0" fill="none" stroke="' + A + '" stroke-width="5"/>';
      else if (m === 'inicial') s += '<rect x="44" y="18" width="16" height="44" rx="3" fill="' + T + '"/><path d="M60 40h46" stroke="' + A + '" stroke-width="' + e + '" stroke-linecap="round"/>';
      else if (m === 'rosca') s += '<path d="M14 40h50" stroke="' + A + '" stroke-width="' + e + '" stroke-linecap="round"/><rect x="64" y="' + (40 - e) + '" width="40" height="' + 2 * e + '" rx="3" fill="#E8EEF4" stroke="' + L + '"/>' + rosca(72, 40 - e, 2 * e) + rosca(88, 40 - e, 2 * e);
      else s += '<path d="M14 40h92" stroke="' + A + '" stroke-width="' + e + '" stroke-linecap="round"/><rect x="50" y="' + (40 - e - 3) + '" width="20" height="' + (2 * e + 6) + '" rx="4" fill="' + A + '"/>';
    } else if (p.cat === 'registro') {
      s += '<path d="M10 48h100" stroke="' + A + '" stroke-width="' + e + '" stroke-linecap="round"/><rect x="44" y="34" width="32" height="28" rx="6" fill="' + A + '"/><path d="M60 34V16h26" stroke="' + T + '" stroke-width="6" stroke-linecap="round" fill="none"/>';
    } else if (p.cat === 'gotejador') {
      s += '<path d="M36 40h20" stroke="' + L + '" stroke-width="4"/><rect x="56" y="26" width="28" height="28" rx="8" fill="' + A + '"/><path d="M98 34c4 6 6 9 6 12a6 6 0 0 1-12 0c0-3 2-6 6-12z" fill="#5AA9E6"/>';
    } else if (p.cat === 'aspersor') {
      s += '<path d="M60 74V36" stroke="' + L + '" stroke-width="4"/><rect x="50" y="26" width="20" height="14" rx="4" fill="' + A + '"/><path d="M60 26C40 8 20 10 8 18M60 26c20-18 40-16 52-8" fill="none" stroke="#5AA9E6" stroke-width="3" stroke-dasharray="4 5"/>';
    } else {
      s += '<rect x="40" y="14" width="40" height="56" rx="10" fill="' + A + '"/><rect x="46" y="24" width="28" height="36" rx="4" fill="#E8EEF4"/>';
      for (var k = 0; k < 5; k++) s += '<path d="M48 ' + (28 + k * 7) + 'h24" stroke="' + A + '" stroke-width="2"/>';
      s += '<path d="M14 42h26M80 42h26" stroke="' + L + '" stroke-width="6"/>';
    }
    return s + '</svg>';
  };
})();
