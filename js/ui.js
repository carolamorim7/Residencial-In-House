/* =========================================================================
 * COMPONENTES DE INTERFACE — formatação, KPIs, gráficos, tabela, painel
 * ========================================================================= */
(function () {
  'use strict';
  const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
  const num = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 });
  const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

  const F = {
    brl: v => brl.format(v || 0),
    brlK: v => Math.abs(v) >= 1000 ? 'R$ ' + num.format(v / 1000) + ' mil' : brl.format(v),
    pct: v => num.format(v || 0) + '%',
    num: v => num.format(v || 0),
    date: d => d ? d.toLocaleDateString('pt-BR') : '—',
    dateTime: d => d ? d.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) : '—',
    month: k => { if (!k || k === 'sem-data') return 'Sem data'; const [y, m] = k.split('-'); return MESES[+m - 1] + '/' + y.slice(2); },
    esc: s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
  };

  const EVID = {
    'disponivel': ['Evidência disponível', 'b-ok'],
    'referencia': ['Referência informada — link pendente', 'b-warn'],
    'a-disponibilizar': ['Evidência a disponibilizar', 'b-gray'],
    'sem-comprovante': ['Sem comprovante', 'b-bad'],
    'nao-disponibilizada': ['Evidência ainda não disponibilizada', 'b-bad'],
    'nao-aplica': ['Não se aplica (previsto)', 'b-gray']
  };
  const evidBadge = e => `<span class="badge ${EVID[e.evid][1]}">${EVID[e.evid][0]}</span>`;
  const statusBadge = e => e.status === 'Realizada' ? '<span class="badge b-real">Realizada</span>' : e.status === 'Prevista' ? '<span class="badge b-prev">Prevista</span>' : `<span class="badge b-bad">${F.esc(e.statusRaw || '—')}</span>`;

  const kpi = (label, value, hint, cls = '', tip = '') =>
    `<div class="card kpi ${cls}"><div class="l">${label}${tip ? ` <span class="i" title="${F.esc(tip)}">i</span>` : ''}</div><div class="v">${value}</div>${hint ? `<div class="h">${hint}</div>` : ''}</div>`;

  /* ---------------- Gráficos ---------------- */
  const PAL = ['#2ED3C6', '#7FB6FF', '#FFFFFF', '#FFA24C', '#3DDC84', '#B49CFF', '#FF8FB1', '#CBCBCB', '#5EE6FF', '#FFD66B', '#8FA3C7', '#FF5C6C', '#A7F3D0'];
  const charts = new Map();
  if (window.Chart) {
    Chart.defaults.color = '#D5DCE8';
    Chart.defaults.font.family = "Inter, Roboto, system-ui, sans-serif";
    Chart.defaults.borderColor = 'rgba(203,203,203,.1)';
    Chart.defaults.plugins.legend.labels.boxWidth = 10;
    Chart.defaults.plugins.legend.labels.usePointStyle = true;
    Chart.defaults.plugins.tooltip.backgroundColor = '#000f33';
    Chart.defaults.plugins.tooltip.borderColor = 'rgba(255,255,255,.2)';
    Chart.defaults.plugins.tooltip.borderWidth = 1;
    Chart.defaults.plugins.tooltip.padding = 10;
    Chart.defaults.animation.duration = 600;
  }
  function chart(id, config, onPick) {
    const el = document.getElementById(id);
    if (!el || !window.Chart) { if (el) el.parentElement.innerHTML = '<div class="empty">Biblioteca de gráficos indisponível.</div>'; return; }
    if (charts.has(id)) charts.get(id).destroy();
    config.options = config.options || {};
    config.options.responsive = true; config.options.maintainAspectRatio = false;
    const cb = config.options.plugins?.tooltip?.callbacks;
    config.options.plugins = Object.assign({ tooltip: {} }, config.options.plugins);
    config.options.plugins.tooltip.callbacks = cb || {
      label: c => {
        const v = c.parsed && typeof c.parsed === 'object' ? (config.options.indexAxis === 'y' ? c.parsed.x : c.parsed.y) : c.parsed;
        const ds = c.dataset.data.reduce((a, b) => a + (+b || 0), 0);
        const share = (config.type === 'doughnut' && ds) ? ` (${F.pct(v / ds * 100)})` : '';
        return ` ${c.dataset.label ? c.dataset.label + ': ' : ''}${F.brl(v)}${share}`;
      }
    };
    if (onPick) {
      config.options.onClick = (evt, els) => { if (els.length) onPick(els[0].index, els[0].datasetIndex); };
      config.options.onHover = (evt, els) => { evt.native.target.style.cursor = els.length ? 'pointer' : 'default'; };
    }
    charts.set(id, new Chart(el, config));
  }
  const moneyAxis = { ticks: { callback: v => F.brlK(v) }, grid: { color: 'rgba(203,203,203,.08)' } };
  const doughnut = (labels, data, colors) => ({ type: 'doughnut', data: { labels, datasets: [{ data, backgroundColor: colors || PAL, borderColor: '#0b2a5e', borderWidth: 2 }] }, options: { cutout: '64%', plugins: { legend: { position: window.innerWidth < 820 ? 'bottom' : 'right' } } } });
  const hbar = (labels, data, color, label) => ({ type: 'bar', data: { labels, datasets: [{ label, data, backgroundColor: color, borderRadius: 6, maxBarThickness: 22 }] }, options: { indexAxis: 'y', plugins: { legend: { display: false } }, scales: { x: moneyAxis, y: { grid: { display: false }, ticks: { callback(v) { const s = this.getLabelForValue(v); return s.length > 38 ? s.slice(0, 36) + '…' : s; } } } } } });

  /* ---------------- Tabela ---------------- */
  function table(container, opts) {
    const st = { sort: opts.sort || null, dir: opts.dir || -1, page: 0, size: opts.pageSize || 15 };
    function render() {
      let rows = opts.rows.slice();
      if (st.sort) { const c = opts.columns.find(c => c.key === st.sort); const g = c.sortVal || (r => r[c.key]); rows.sort((a, b) => { const x = g(a), y = g(b); return (x > y ? 1 : x < y ? -1 : 0) * st.dir; }); }
      const pages = Math.max(1, Math.ceil(rows.length / st.size)); st.page = Math.min(st.page, pages - 1);
      const slice = rows.slice(st.page * st.size, st.page * st.size + st.size);
      const total = opts.total ? opts.rows.reduce((a, r) => a + r.valor, 0) : null;
      container.innerHTML = `
        <div class="tbl-wrap"><table><thead><tr>${opts.columns.map(c => `<th class="${c.num ? 'num' : ''}" data-k="${c.key}">${c.label}<span class="ar">${st.sort === c.key ? (st.dir > 0 ? '▲' : '▼') : '⇅'}</span></th>`).join('')}</tr></thead>
        <tbody>${slice.length ? slice.map((r, i) => `<tr data-i="${i}">${opts.columns.map(c => `<td class="${c.num ? 'num' : ''}">${c.render ? c.render(r) : F.esc(r[c.key])}</td>`).join('')}</tr>`).join('') : `<tr><td colspan="${opts.columns.length}" class="empty">Nenhum lançamento encontrado com os filtros aplicados.</td></tr>`}</tbody>
        ${total != null && rows.length ? `<tfoot><tr>${opts.columns.map((c, i) => `<td class="${c.num ? 'num' : ''}">${i === 0 ? `Total (${rows.length} lançamentos)` : c.key === 'valor' ? F.brl(total) : c.key === 'valorLote' ? F.brl(total / opts.lotes) : ''}</td>`).join('')}</tr></tfoot>` : ''}
        </table></div>
        <div class="pager"><span>Exibindo ${rows.length ? st.page * st.size + 1 : 0}–${Math.min(rows.length, (st.page + 1) * st.size)} de ${rows.length}</span>
        <span style="display:flex;gap:6px;align-items:center"><select class="btn" data-size>${[10, 15, 25, 50, 100].map(n => `<option ${n === st.size ? 'selected' : ''}>${n}</option>`).join('')}</select>
        <button class="btn" data-p="-1" ${st.page === 0 ? 'disabled' : ''}>‹</button><span>${st.page + 1}/${pages}</span><button class="btn" data-p="1" ${st.page >= pages - 1 ? 'disabled' : ''}>›</button>
        ${opts.exportName ? `<button class="btn" data-exp>⇩ Exportar CSV</button>` : ''}</span></div>`;
      container.querySelectorAll('th').forEach(th => th.onclick = () => { const k = th.dataset.k; st.dir = st.sort === k ? -st.dir : (opts.columns.find(c => c.key === k).num ? -1 : 1); st.sort = k; render(); });
      container.querySelectorAll('tbody tr[data-i]').forEach(tr => tr.onclick = () => opts.onRow && opts.onRow(slice[+tr.dataset.i]));
      container.querySelectorAll('[data-p]').forEach(b => b.onclick = () => { st.page += +b.dataset.p; render(); });
      container.querySelector('[data-size]').onchange = e => { st.size = +e.target.value; st.page = 0; render(); };
      const ex = container.querySelector('[data-exp]'); if (ex) ex.onclick = () => exportCSV(opts.exportName, rows);
    }
    render();
    return { update(rows) { opts.rows = rows; st.page = 0; render(); } };
  }

  function exportCSV(name, rows) {
    const cols = [['id', 'ID (linha)'], ['descricao', 'Descrição'], ['categoria', 'Categoria'], ['destino', 'Destino'], ['data', 'Data'], ['valor', 'Valor total'], ['valorLote', 'Valor por lote'], ['status', 'Situação'], ['referencia', 'Evidência referência'], ['link', 'Link da evidência']];
    const fmt = (r, k) => { const v = r[k]; if (k === 'data') return F.date(v); if (typeof v === 'number') return v.toFixed(2).replace('.', ','); return String(v == null ? '' : v); };
    const csv = [cols.map(c => c[1]).join(';')].concat(rows.map(r => cols.map(c => '"' + fmt(r, c[0]).replace(/"/g, '""') + '"').join(';'))).join('\r\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' }));
    a.download = name + '_' + new Date().toISOString().slice(0, 10) + '.csv'; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  /* ---------------- Painel de detalhe ---------------- */
  function drawer(e) {
    const bg = document.getElementById('drawer-bg'), d = document.getElementById('drawer');
    const folder = window.IH_CONFIG.EVIDENCE_FOLDER_URL;
    d.innerHTML = `<button class="btn" id="dclose" style="float:right">✕</button>
      <div class="eyebrow">Lançamento ${e.id}</div><h3>${F.esc(e.descricao)}</h3>
      <dl class="kv">
        <dt>Situação</dt><dd>${statusBadge(e)}</dd>
        <dt>Categoria</dt><dd>${F.esc(e.categoria)}</dd>
        <dt>Destino</dt><dd>${F.esc(e.destino)}</dd>
        <dt>Valor total</dt><dd><b>${F.brl(e.valor)}</b></dd>
        <dt>Valor por lote (÷${window.IH_CONFIG.LOTES_PRINCIPAIS})</dt><dd>${F.brl(e.valorLote)}</dd>
        ${e.status === 'Realizada' ? `<dt>Data considerada</dt><dd>${F.date(e.data)}${e.dataEvidencia ? ' <span class="muted small">(data da evidência)</span>' : ''}</dd>
        <dt>Data na planilha</dt><dd>${F.date(e.dataPlanilha)}</dd>` : ''}
        ${e.der ? '<dt>Classificação</dt><dd><span class="badge b-warn">Exigência DER</span></dd>' : ''}
        ${e.material ? `<dt>Material adquirido</dt><dd>${F.esc(e.material)}</dd>` : ''}
        <dt>Frente / marco</dt><dd>${F.esc(e.marco)}</dd>
        ${e.status === 'Realizada' ? `<dt>Evidência</dt><dd>${evidBadge(e)}<div class="small muted" style="margin-top:6px">${F.esc(e.referencia || '—')}</div></dd>` : ''}
      </dl>
      ${e.status === 'Realizada' ? `<div style="margin-top:20px;display:flex;gap:8px;flex-wrap:wrap">
        ${e.link ? `<a class="btn pri" href="${F.esc(e.link)}" target="_blank" rel="noopener">Abrir evidência ↗</a>` : ''}
        <a class="btn" href="${F.esc(folder)}" target="_blank" rel="noopener">Pasta de evidências ↗</a></div>` : '<p class="note">Valor estimado de planejamento. Não representa cobrança aprovada.</p>'}`;
    bg.classList.add('on'); d.classList.add('on');
    const close = () => { bg.classList.remove('on'); d.classList.remove('on'); };
    bg.onclick = close; document.getElementById('dclose').onclick = close;
    document.onkeydown = ev => { if (ev.key === 'Escape') close(); };
  }

  window.IHUI = { F, EVID, evidBadge, statusBadge, kpi, chart, PAL, doughnut, hbar, moneyAxis, table, drawer, exportCSV };
})();
