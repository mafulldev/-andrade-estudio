/* RISCO — painel do barbeiro: agenda do dia, fila, status e bloqueios */
(function () {
  'use strict';
  var R = window.Risco;
  var params = new URLSearchParams(location.search);
  var current = params.get('d') || R.todayKey();
  var highlightId = params.get('id');

  var grid = document.querySelector('[data-grid]');
  var stats = document.querySelector('[data-stats]');
  var queue = document.querySelector('[data-queue]');
  var dateLabel = document.querySelector('[data-date-label]');
  var detail = document.getElementById('detail');
  var detailBody = detail.querySelector('[data-detail]');
  var blockDlg = document.getElementById('block');
  var blockForm = blockDlg.querySelector('[data-block-form]');

  var STATUS = { confirmado: 'Confirmado', concluido: 'Atendido', faltou: 'Faltou', cancelado: 'Cancelado' };

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function isNew(b) { return !b.seed && b.status === 'confirmado'; }

  function render() {
    var state = R.load();
    var d = R.fromKey(current);
    var day = d.getDay();
    var label = R.dateLabel(current);
    dateLabel.textContent = label.charAt(0).toUpperCase() + label.slice(1);

    var bookings = state.bookings.filter(function (b) { return b.date === current; });
    var active = bookings.filter(function (b) { return b.status !== 'cancelado'; });
    var blocks = state.blocks.filter(function (x) { return x.date === current; });

    /* ---- números do dia ---- */
    var revenue = active.filter(function (b) { return b.status !== 'faltou'; })
      .reduce(function (sum, b) { return sum + R.service(b.serviceId).price; }, 0);
    var workers = R.BARBERS.filter(function (b) { return b.days.indexOf(day) !== -1 && R.isOpenDay(day); });
    var capacity = workers.length * (R.closeFor(day) - R.HOURS.open);
    var used = active.reduce(function (s, b) { return s + b.dur; }, 0);
    var occ = capacity ? Math.round(used / capacity * 100) : 0;
    var fromSite = bookings.filter(function (b) { return !b.seed; }).length;
    var noShow = active.filter(function (b) { return b.status === 'faltou'; }).length;
    stats.innerHTML =
      stat('Agendamentos', active.length, noShow ? noShow + ' falta(s)' : 'nenhuma falta') +
      stat('Faturamento previsto', R.money(revenue), 'serviços do dia') +
      stat('Ocupação', occ + '%', R.isOpenDay(day) ? workers.length + ' barbeiro(s) hoje' : 'fechado') +
      stat('Vindos do site', fromSite, fromSite ? 'marcados por clientes' : 'faça um teste no site', fromSite ? 'signal' : '');

    /* ---- grade da agenda ---- */
    var open = R.HOURS.open, close = R.isOpenDay(day) ? R.closeFor(day) : 19 * 60;
    var rows = (close - open) / 30;
    var rowPx = 46;
    grid.style.gridTemplateColumns = '56px repeat(' + R.BARBERS.length + ', minmax(160px, 1fr))';
    var html = '<div class="p-corner"></div>' + R.BARBERS.map(function (b) {
      var works = R.isOpenDay(day) && b.days.indexOf(day) !== -1;
      var n = active.filter(function (x) { return x.barberId === b.id; }).length;
      return '<div class="p-col-head"><span class="choice__mono" aria-hidden="true">' + b.initials + '</span><span><strong>' + b.name + '</strong><small>' + (works ? n + ' atendimento(s)' : 'folga') + '</small></span></div>';
    }).join('');

    var times = '';
    for (var i = 0; i < rows; i++) times += '<div class="p-time">' + (i % 2 === 0 ? R.minToTime(open + i * 30) : '') + '</div>';
    html += '<div class="p-times">' + times + '</div>';

    var nowLine = '';
    if (current === R.todayKey()) {
      var n = new Date(), m = n.getHours() * 60 + n.getMinutes();
      if (m >= open && m <= close) nowLine = '<div class="p-now" style="top:' + ((m - open) / 30 * rowPx) + 'px" aria-hidden="true"></div>';
    }

    R.BARBERS.forEach(function (b) {
      var works = R.isOpenDay(day) && b.days.indexOf(day) !== -1;
      var col = '<div class="p-col' + (works ? '' : ' p-col--off') + '" style="height:' + rows * rowPx + 'px" aria-label="Agenda de ' + b.name + '">';
      if (!works) col += '<p class="p-col__off">' + (R.isOpenDay(day) ? 'Folga' : 'Barbearia fechada') + '</p>';
      blocks.filter(function (x) { return x.barberId === b.id; }).forEach(function (x) {
        col += '<button type="button" class="p-ev p-ev--block" data-block="' + x.id + '" style="' + pos(x.start, x.dur, open, rowPx) + '">' +
          '<strong>' + esc(x.reason) + '</strong><span>' + R.minToTime(x.start) + '–' + R.minToTime(x.start + x.dur) + '</span></button>';
      });
      active.filter(function (x) { return x.barberId === b.id; }).forEach(function (x) {
        var s = R.service(x.serviceId);
        var cls = 'p-ev p-ev--' + x.status + (isNew(x) ? ' p-ev--new' : '');
        col += '<button type="button" class="' + cls + '" data-id="' + x.id + '" id="ev-' + x.id + '" style="' + pos(x.start, x.dur, open, rowPx) + '" aria-label="' + R.minToTime(x.start) + ', ' + esc(x.name) + ', ' + s.name + ', ' + STATUS[x.status] + '">' +
          (isNew(x) ? '<span class="p-ev__tag">site</span>' : '') +
          '<strong>' + R.minToTime(x.start) + ' · ' + esc(x.name) + '</strong><span>' + s.name + (x.dur >= 30 ? ' · ' + R.money(s.price) : '') + '</span></button>';
      });
      col += (current === R.todayKey() ? nowLine : '') + '</div>';
      html += col;
    });
    grid.innerHTML = html;

    /* ---- fila do dia ---- */
    var sorted = active.slice().sort(function (a, b) { return a.start - b.start; });
    queue.innerHTML = sorted.length ? sorted.map(function (x) {
      var s = R.service(x.serviceId);
      var badge = isNew(x) ? '<span class="p-badge p-badge--new">site</span>' : '<span class="p-badge p-badge--' + x.status + '">' + STATUS[x.status] + '</span>';
      return '<li><button type="button" data-id="' + x.id + '"><time>' + R.minToTime(x.start) + '</time><span><strong>' + esc(x.name) + '</strong><small>' + s.name + ' · ' + R.barber(x.barberId).short + '</small></span>' + badge + '</button></li>';
    }).join('') : '<li class="empty">' + (R.isOpenDay(day) ? 'Nenhum agendamento neste dia.' : 'Barbearia fechada aos domingos.') + '</li>';

    if (highlightId) {
      var el = document.getElementById('ev-' + highlightId);
      if (el) { el.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
      highlightId = null;
    }
  }

  function stat(label, value, note, variant) {
    return '<div class="p-stat' + (variant ? ' p-stat--' + variant : '') + '"><small>' + label + '</small><b>' + value + '</b><span>' + note + '</span></div>';
  }
  function pos(start, dur, open, rowPx) {
    return 'top:' + ((start - open) / 30 * rowPx + 2) + 'px;height:' + Math.max(dur / 30 * rowPx - 4, 26) + 'px';
  }

  /* ---------- detalhe ---------- */
  function openDetail(id) {
    var b = R.load().bookings.filter(function (x) { return x.id === id; })[0];
    if (!b) return;
    var s = R.service(b.serviceId);
    var wa = b.phone ? 'https://wa.me/55' + b.phone + '?text=' + encodeURIComponent('Olá, ' + b.name.split(' ')[0] + '! Lembrete do seu horário na RISCO: ' + R.dateLabel(b.date) + ' às ' + R.minToTime(b.start) + ' (' + s.name + '). Código ' + b.code + '.') : null;
    detailBody.innerHTML =
      '<div class="p-dialog__head"><h2 id="detail-title">' + esc(b.name) + '</h2><button type="button" class="icon-btn" data-close aria-label="Fechar">✕</button></div>' +
      '<p class="p-note">' + (b.seed ? 'Cliente de demonstração (contato fictício).' : 'Marcado pelo site em ' + new Date(b.createdAt).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) + '.') + '</p>' +
      '<dl class="ticket">' +
      '<div><dt>Código</dt><dd>' + b.code + '</dd></div>' +
      '<div><dt>Serviço</dt><dd>' + s.name + ' · ' + s.dur + ' min · ' + R.money(s.price) + '</dd></div>' +
      '<div><dt>Quando</dt><dd>' + R.dateLabel(b.date) + ' · ' + R.minToTime(b.start) + '–' + R.minToTime(b.start + b.dur) + '</dd></div>' +
      '<div><dt>Barbeiro</dt><dd>' + R.barber(b.barberId).name + '</dd></div>' +
      '<div><dt>WhatsApp</dt><dd>' + (b.phone ? fmtPhone(b.phone) : '—') + '</dd></div>' +
      (b.note ? '<div><dt>Observação</dt><dd>' + esc(b.note) + '</dd></div>' : '') +
      '<div><dt>Status</dt><dd>' + STATUS[b.status] + '</dd></div>' +
      '</dl>' +
      '<div class="p-actions">' +
      '<button type="button" class="btn btn--ink" data-status="concluido"' + (b.status === 'concluido' ? ' disabled' : '') + '>Marcar atendido</button>' +
      '<button type="button" class="btn btn--outline-ink" data-status="faltou"' + (b.status === 'faltou' ? ' disabled' : '') + '>Faltou</button>' +
      (b.status !== 'confirmado' ? '<button type="button" class="btn btn--outline-ink btn--wide" data-status="confirmado">Voltar para confirmado</button>' : '') +
      (wa ? '<a class="btn btn--signal btn--wide" href="' + wa + '" target="_blank" rel="noopener">Enviar lembrete no WhatsApp ↗</a>' : '') +
      '<button type="button" class="btn btn--wide" style="color:#A3260F" data-status="cancelado">Cancelar agendamento</button>' +
      '</div>';
    detailBody.setAttribute('data-current', id);
    detail.showModal();
  }
  function fmtPhone(p) { return p.length === 11 ? '(' + p.slice(0, 2) + ') ' + p.slice(2, 7) + '-' + p.slice(7) : '(' + p.slice(0, 2) + ') ' + p.slice(2, 6) + '-' + p.slice(6); }

  detail.addEventListener('click', function (e) {
    if (e.target === detail || e.target.closest('[data-close]')) { detail.close(); return; }
    var t = e.target.closest('[data-status]');
    if (!t) return;
    var st = t.getAttribute('data-status');
    if (st === 'cancelado' && !window.confirm('Cancelar este agendamento? O horário volta a ficar livre no site.')) return;
    R.update(detailBody.getAttribute('data-current'), { status: st });
    detail.close();
    render();
  });

  /* ---------- bloqueios ---------- */
  function fillBlockForm() {
    var day = R.fromKey(current).getDay();
    var works = R.BARBERS.filter(function (b) { return R.isOpenDay(day) && b.days.indexOf(day) !== -1; });
    blockForm.querySelector('[data-barber-select]').innerHTML = works.map(function (b) { return '<option value="' + b.id + '">' + b.name + '</option>'; }).join('');
    var opts = '';
    for (var m = R.HOURS.open; m < R.closeFor(day); m += 30) opts += '<option value="' + m + '">' + R.minToTime(m) + '</option>';
    blockForm.querySelector('[data-start-select]').innerHTML = opts;
    return works.length;
  }
  document.querySelector('[data-open-block]').addEventListener('click', function () {
    if (!fillBlockForm()) { window.alert('Ninguém trabalha neste dia. Escolha outro dia para bloquear horários.'); return; }
    blockForm.querySelector('[data-block-error]').hidden = true;
    blockDlg.showModal();
  });
  blockDlg.addEventListener('click', function (e) { if (e.target === blockDlg || e.target.closest('[data-close]')) blockDlg.close(); });
  blockForm.addEventListener('submit', function (e) {
    e.preventDefault();
    var f = blockForm.elements;
    var start = Number(f.start.value), dur = Number(f.dur.value);
    var errEl = blockForm.querySelector('[data-block-error]');
    var close = R.closeFor(R.fromKey(current).getDay());
    if (start + dur > close) dur = close - start;
    try {
      R.addBlock(current, f.barber.value, start, dur, f.reason.value.trim() || 'Bloqueado');
      blockDlg.close();
      blockForm.reset();
      render();
    } catch (err) { errEl.textContent = err.message; errEl.hidden = false; }
  });

  /* ---------- cliques ---------- */
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-id]');
    if (t && !detail.contains(t)) { openDetail(t.getAttribute('data-id')); return; }
    var bl = e.target.closest('[data-block]');
    if (bl) {
      if (window.confirm('Liberar este horário bloqueado?')) { R.removeBlock(bl.getAttribute('data-block')); render(); }
      return;
    }
    var nav = e.target.closest('[data-day]');
    if (nav) {
      var step = Number(nav.getAttribute('data-day'));
      current = step === 0 ? R.todayKey() : R.toKey(R.addDays(R.fromKey(current), step));
      history.replaceState(null, '', '?d=' + current);
      render();
    }
  });
  document.querySelector('[data-reset]').addEventListener('click', function () {
    if (!window.confirm('Apagar os agendamentos de teste e voltar aos dados de demonstração?')) return;
    R.reset();
    render();
  });

  // atualiza ao vivo quando um agendamento é feito no site em outra aba
  window.addEventListener('storage', function (e) { if (e.key === R.STORAGE_KEY) render(); });
  setInterval(render, 60000);
  render();
})();
