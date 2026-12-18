/* CERNE: desenho técnico simples de cada válvula (no lugar de foto) */
(function () {
  'use strict';
  var A = '#1F2933', L = '#E4572E', M = '#C9D2DC', F = '#EEF2F6';
  function flange(x) { return '<rect x="' + x + '" y="62" width="14" height="76" rx="3" fill="' + M + '" stroke="' + A + '" stroke-width="3"/>'; }
  function tubo() { return '<rect x="10" y="84" width="40" height="32" fill="' + F + '" stroke="' + A + '" stroke-width="2.5"/><rect x="190" y="84" width="40" height="32" fill="' + F + '" stroke="' + A + '" stroke-width="2.5"/>'; }
  var D = {
    esfera: function () {
      return tubo() + flange(48) + flange(178) + '<rect x="62" y="70" width="116" height="60" rx="14" fill="' + F + '" stroke="' + A + '" stroke-width="3"/>' +
        '<circle cx="120" cy="100" r="24" fill="' + M + '" stroke="' + A + '" stroke-width="3"/><rect x="100" y="93" width="40" height="14" fill="' + F + '" stroke="' + A + '" stroke-width="2"/>' +
        '<rect x="114" y="40" width="12" height="30" fill="' + M + '" stroke="' + A + '" stroke-width="3"/><rect x="108" y="30" width="96" height="14" rx="7" fill="' + L + '"/>';
    },
    gaveta: function () {
      return tubo() + flange(48) + flange(178) + '<path d="M62 80h116v40H62z" fill="' + F + '" stroke="' + A + '" stroke-width="3"/><path d="M92 80V52h56v28" fill="' + F + '" stroke="' + A + '" stroke-width="3"/>' +
        '<rect x="108" y="72" width="24" height="52" fill="' + M + '" stroke="' + A + '" stroke-width="2.5"/><rect x="116" y="20" width="8" height="40" fill="' + M + '" stroke="' + A + '" stroke-width="2.5"/>' +
        '<ellipse cx="120" cy="24" rx="44" ry="9" fill="none" stroke="' + L + '" stroke-width="6"/>';
    },
    borboleta: function () {
      return tubo() + flange(48) + flange(178) + '<circle cx="120" cy="100" r="54" fill="' + F + '" stroke="' + A + '" stroke-width="3"/><circle cx="120" cy="100" r="40" fill="#fff" stroke="' + A + '" stroke-width="2"/>' +
        '<ellipse cx="120" cy="100" rx="12" ry="40" fill="' + M + '" stroke="' + A + '" stroke-width="2.5" transform="rotate(30 120 100)"/><rect x="115" y="22" width="10" height="26" fill="' + M + '" stroke="' + A + '" stroke-width="2.5"/>' +
        '<rect x="112" y="14" width="88" height="12" rx="6" fill="' + L + '"/>';
    },
    retencao: function () {
      return tubo() + flange(48) + flange(178) + '<path d="M62 76h116v48H62z" fill="' + F + '" stroke="' + A + '" stroke-width="3"/><path d="M84 76c0-28 72-28 72 0" fill="' + F + '" stroke="' + A + '" stroke-width="3"/>' +
        '<circle cx="104" cy="62" r="5" fill="' + A + '"/><path d="M104 62l26 52" stroke="' + L + '" stroke-width="8" stroke-linecap="round"/>' +
        '<path d="M20 100h20M30 94l10 6-10 6" stroke="' + L + '" stroke-width="3" fill="none" stroke-linecap="round"/>';
    }
  };
  window.CERNE_DESENHO = function (tipo) { return '<svg viewBox="0 0 240 160" class="valv" aria-hidden="true">' + (D[tipo] || D.esfera)() + '</svg>'; };
})();
