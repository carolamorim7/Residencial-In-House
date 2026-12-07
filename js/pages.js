/* =========================================================================
 * MÓDULOS (PÁGINAS) — cada página tem estado de filtro próprio e isolado
 * ========================================================================= */
(function () {
  'use strict';
  const { F, kpi, chart, PAL, doughnut, hbar, moneyAxis, table, drawer, evidBadge, statusBadge, EVID } = window.IHUI;
  const E = window.IHEngine;
  const $ = (s, r = document) => r.querySelector(s);
  const CAT_COLORS = { 'Produto': '#2ED3C6', 'Serviço externo': '#7FB6FF', 'Documentação': '#FFA24C', 'Mão de obra': '#FFFFFF' };
  const catColor = c => CAT_COLORS[c] || '#CBCBCB';
  const opts = (arr, sel, all = 'Todos') => `<option value="">${all}</option>` + arr.map(v => `<option ${v === sel ? 'selected' : ''} value="${F.esc(v)}">${F.esc(v)}</option>`).join('');
  const uniq = (arr, k) => [...new Set(arr.map(x => typeof k === 'function' ? k(x) : x[k]))].sort((a, b) => String(a).localeCompare(String(b), 'pt-BR'));
  const sec = (t, p, right = '') => `<div class="sec"><div><h3>${t}</h3>${p ? `<p>${p}</p>` : ''}</div>${right}</div>`;
  const go = h => { location.hash = h; };
  const searchMatch = (e, q) => !q || E.strip(e.descricao + ' ' + e.referencia + ' ' + e.destino + ' ' + e.categoria).includes(E.strip(q));

  const baseCols = L => [
    { key: 'descricao', label: 'Descrição', render: e => `<b style="font-weight:500">${F.esc(e.descricao)}</b>${e.der ? ' <span class="badge b-warn">DER</span>' : ''}` },
    { key: 'categoria', label: 'Categoria', render: e => `<span style="color:${catColor(e.categoria)}">●</span> ${F.esc(e.categoria)}` },
    { key: 'destino', label: 'Destino' },
    { key: 'data', label: 'Data', render: e => F.date(e.data), sortVal: e => e.data ? +e.data : 0 },
    { key: 'valor', label: 'Valor total', num: true, render: e => F.brl(e.valor) },
    { key: 'valorLote', label: 'Por lote', num: true, render: e => F.brl(e.valorLote) },
    { key: 'status', label: 'Situação', render: statusBadge },
    { key: 'evid', label: 'Evidência', render: e => e.link ? `<a href="${F.esc(e.link)}" target="_blank" rel="noopener" onclick="event.stopPropagation()">Abrir ↗</a>` : evidBadge(e) }
  ];

  const P = {};
  const local = { p2: { tab: 'lanc' }, p3: {}, p4: {}, p6: {} }; // estados isolados por módulo

  /* ===================== 1. VISÃO GERAL ===================== */
  P.visao = {
    title: 'Visão Geral', sub: 'Nosso empreendimento',
    render(ctx) {
      const { k, cfg } = ctx, T = cfg.TEXTOS;
      const per = k.periodo ? `${F.date(k.periodo[0])} a ${F.date(k.periodo[1])}` : '—';
      const marcos = E.groupSum(ctx.real, 'marco').map(m => {
        const it = ctx.real.filter(e => e.marco === m.k).map(e => e.data).filter(Boolean).sort((a, b) => a - b);
        return { ...m, ini: it[0], fim: it[it.length - 1] };
      }).sort((a, b) => (a.ini || 0) - (b.ini || 0));
      return `
      <div class="hero">
        <div class="box"><div class="eyebrow">Portal de transparência</div>
          <h2>RESIDENCIAL IN-HOUSE</h2>
          <p>Prestação de contas e acompanhamento do empreendimento coletivo — cada recurso registrado, cada etapa compartilhada.</p>
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:16px">
            <span class="tag">Período de referência: ${per}</span>
            <span class="tag">Parceira técnica e operacional: <b>Lauzer Construtora</b></span>
          </div></div>
        <div class="box"><div class="eyebrow">Composição do investimento realizado</div><div class="chart sm"><canvas id="c-comp"></canvas></div></div>
      </div>
      <div class="grid g4">
        ${kpi('Total arrecadado', F.brl(k.arrecadacao), `${k.L} terrenos principais · ${cfg.ARRECADACAO_RECEBIDA_PCT}% recebido`, 'ok')}
        ${kpi('Total investido', F.brl(k.realizado), `${k.nReal} despesas realizadas e registradas`, 'real')}
        ${kpi(k.diferenca >= 0 ? 'Diferença investida além da arrecadação' : 'Saldo arrecadado ainda não aplicado', F.brl(Math.abs(k.diferenca)), 'Investimento realizado − arrecadação', 'warn')}
        ${kpi('Coberto pelos participantes', F.pct(k.pctArrecadacao), 'Arrecadação ÷ investimento realizado')}
        ${kpi('Recursos próprios Lauzer', F.pct(k.pctLauzer), F.brl(k.lauzer) + ' — forma de recomposição a definir', 'warn', T.lauzerAporte)}
        ${kpi('Investimento ÷ arrecadação', F.num(k.relacao) + '×', 'Para cada R$ 1 arrecadado')}
        ${kpi('Terrenos principais', k.L, `+ ${cfg.TERRENOS_ADICIONAIS.quantidade} adicionais (análise separada)`)}
        ${kpi('Investimento previsto', F.brl(k.previsto), `${k.nPrev} itens · estimativa, não cobrança`, 'prev')}
      </div>
      <div class="grid g2" style="margin-top:14px">
        <div class="card"><h4>Arrecadação × investimento realizado</h4><div class="chart"><canvas id="c-bal"></canvas></div></div>
        <div class="card"><h4>Linha do tempo</h4><div class="tl" style="max-height:280px;overflow:auto">
          ${cfg.ARRECADACAO.map(f => `<div class="it f"><div class="d">Arrecadação</div><div class="t">${f.fase}: ${F.brl(f.porLote)} por lote</div><div class="small muted">${F.brl(f.porLote * k.L)} · ${k.L} lotes</div></div>`).join('')}
          ${marcos.map(m => `<div class="it"><div class="d">${F.date(m.ini)}${m.fim && +m.fim !== +m.ini ? ' – ' + F.date(m.fim) : ''}</div><div class="t">${F.esc(m.k)}</div><div class="small muted">${m.n} lançamentos · ${F.brl(m.v)}</div></div>`).join('')}
        </div></div>
      </div>
      <div class="quote" style="margin-top:20px">${T.destaque}</div>
      ${sec('Acesso rápido')}
      <div class="grid g4">
        ${[['#/prestacao', '◧', 'Prestação de contas', 'Onde cada real foi aplicado'], ['#/planejamento', '◔', 'Investimentos previstos', 'O que ainda será realizado'], ['#/fases', '◷', 'Fases do empreendimento', 'Evolução e realizações'], ['#/evidencias', '▤', 'Central de evidências', 'Documentos e comprovações']]
          .map(s => `<div class="card shortcut" onclick="location.hash='${s[0]}'"><div class="ic">${s[1]}</div><div><b>${s[2]}</b><span>${s[3]}</span></div></div>`).join('')}
      </div>
      <div class="closing">${T.institucional.map(p => `<p>${p}</p>`).join('')}</div>`;
    },
    mount(ctx) {
      const { k } = ctx;
      chart('c-comp', doughnut(['Arrecadação dos participantes', 'Recursos próprios Lauzer'], [Math.min(k.arrecadacao, k.realizado), k.lauzer], ['#2ED3C6', '#FFA24C']));
      chart('c-bal', {
        type: 'bar', data: {
          labels: ['Arrecadação', 'Investimento realizado'],
          datasets: [
            { label: 'Arrecadação dos participantes', data: [k.arrecadacao, Math.min(k.arrecadacao, k.realizado)], backgroundColor: '#2ED3C6', borderRadius: 6, stack: 's' },
            { label: 'Recursos próprios Lauzer', data: [0, k.lauzer], backgroundColor: '#FFA24C', borderRadius: 6, stack: 's' }]
        }, options: { scales: { y: { ...moneyAxis, stacked: true }, x: { stacked: true, grid: { display: false } } } }
      });
    }
  };

  /* ===================== 2. PRESTAÇÃO DE CONTAS ===================== */
  P.prestacao = {
    title: 'Prestação de Contas', sub: 'Onde cada real foi aplicado',
    render(ctx) {
      const s = local.p2;
      return `<div class="tabs">
        ${[['lanc', 'Lançamentos realizados'], ['der', 'Interferências do DER'], ['mat', 'Materiais adquiridos']].map(t => `<button data-tab="${t[0]}" class="${s.tab === t[0] ? 'on' : ''}">${t[1]}</button>`).join('')}
      </div><div id="p2"></div>`;
    },
    mount(ctx) {
      document.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { local.p2.tab = b.dataset.tab; window.IHApp.render(); });
      ({ lanc: p2Lanc, der: p2Der, mat: p2Mat })[local.p2.tab](ctx, $('#p2'));
    }
  };

  function p2Lanc(ctx, root) {
    const s = local.p2, real = ctx.real, L = ctx.k.L;
    const meses = uniq(real, e => E.monthKey(e.data));
    root.innerHTML = `
      <div class="filters">
        <input type="search" id="f-q" placeholder="Pesquisar descrição ou evidência…" value="${F.esc(s.q || '')}">
        <select id="f-cat">${opts(uniq(real, 'categoria'), s.cat, 'Todas as categorias')}</select>
        <select id="f-dest">${opts(uniq(real, 'destino'), s.dest, 'Todos os destinos')}</select>
        <select id="f-marco">${opts(uniq(real, 'marco'), s.marco, 'Todas as frentes')}</select>
        <select id="f-de"><option value="">Desde</option>${meses.map(m => `<option value="${m}" ${s.de === m ? 'selected' : ''}>${F.month(m)}</option>`).join('')}</select>
        <select id="f-ate"><option value="">Até</option>${meses.map(m => `<option value="${m}" ${s.ate === m ? 'selected' : ''}>${F.month(m)}</option>`).join('')}</select>
        <select id="f-ev"><option value="">Qualquer evidência</option>${['disponivel', 'referencia', 'a-disponibilizar', 'sem-comprovante'].map(v => `<option value="${v}" ${s.ev === v ? 'selected' : ''}>${EVID[v][0]}</option>`).join('')}</select>
        <button class="btn" id="f-clear">Limpar filtros</button>
      </div>
      <div id="p2k" class="grid g4"></div>
      <div class="grid g2" style="margin-top:14px">
        <div class="card"><h4>Despesas por categoria <span class="muted small">· clique para filtrar</span></h4><div class="chart"><canvas id="c-cat"></canvas></div></div>
        <div class="card"><h4>Despesas por destino <span class="muted small">· clique para filtrar</span></h4><div class="chart"><canvas id="c-dest"></canvas></div></div>
        <div class="card"><h4>Evolução dos investimentos (mensal e acumulado)</h4><div class="chart"><canvas id="c-mes"></canvas></div></div>
        <div class="card"><h4>Despesas por frente de execução <span class="muted small">· clique para filtrar</span></h4><div class="chart"><canvas id="c-marco"></canvas></div></div>
      </div>
      <div class="card" style="margin-top:14px"><h4>Ranking das maiores despesas (Top 10) <span class="muted small">· clique para detalhar</span></h4><div class="chart lg"><canvas id="c-rank"></canvas></div></div>
      ${sec('Todos os lançamentos realizados', 'Clique em uma linha para ver o detalhamento e a evidência.')}
      <div id="t2"></div>`;
    const apply = () => {
      const f = real.filter(e => (!s.cat || e.categoria === s.cat) && (!s.dest || e.destino === s.dest) && (!s.marco || e.marco === s.marco) && (!s.ev || e.evid === s.ev)
        && (!s.de || E.monthKey(e.data) >= s.de) && (!s.ate || E.monthKey(e.data) <= s.ate) && searchMatch(e, s.q));
      const tot = E.sum(f);
      $('#p2k').innerHTML = kpi('Total realizado (filtro)', F.brl(tot), `${F.pct(ctx.k.realizado ? tot / ctx.k.realizado * 100 : 0)} do total investido`, 'real')
        + kpi('Quantidade de despesas', f.length, `de ${real.length} lançamentos realizados`)
        + kpi('Investimento médio por atividade', F.brl(f.length ? tot / f.length : 0), '')
        + kpi('Investimento por lote', F.brl(tot / L), `÷ ${L} terrenos principais`, 'real');
      const cat = E.groupSum(f, 'categoria'), dest = E.groupSum(f, 'destino'), mar = E.groupSum(f, 'marco');
      chart('c-cat', doughnut(cat.map(x => x.k), cat.map(x => x.v), cat.map(x => catColor(x.k))), i => { s.cat = s.cat === cat[i].k ? '' : cat[i].k; P.prestacao.mount(ctx); });
      chart('c-dest', hbar(dest.map(x => x.k), dest.map(x => x.v), '#2ED3C6', 'Realizado'), i => { s.dest = s.dest === dest[i].k ? '' : dest[i].k; P.prestacao.mount(ctx); });
      chart('c-marco', hbar(mar.map(x => x.k), mar.map(x => x.v), '#7FB6FF', 'Realizado'), i => { s.marco = s.marco === mar[i].k ? '' : mar[i].k; P.prestacao.mount(ctx); });
      const mes = E.groupSum(f, e => E.monthKey(e.data)).sort((a, b) => a.k.localeCompare(b.k)); let acc = 0;
      chart('c-mes', { type: 'bar', data: { labels: mes.map(m => F.month(m.k)), datasets: [
        { type: 'line', label: 'Acumulado', data: mes.map(m => acc += m.v), borderColor: '#FFFFFF', backgroundColor: '#FFFFFF', tension: .3, yAxisID: 'y2', pointRadius: 3 },
        { label: 'No mês', data: mes.map(m => m.v), backgroundColor: '#2ED3C6', borderRadius: 6 }] },
        options: { scales: { y: moneyAxis, y2: { ...moneyAxis, position: 'right', grid: { display: false } }, x: { grid: { display: false } } } } });
      const top = f.slice().sort((a, b) => b.valor - a.valor).slice(0, 10);
      chart('c-rank', hbar(top.map(e => e.descricao + ' (' + F.date(e.data) + ')'), top.map(e => e.valor), top.map(e => catColor(e.categoria)), 'Valor'), i => drawer(top[i]));
      table($('#t2'), { rows: f, columns: baseCols(L), sort: 'data', dir: -1, onRow: drawer, exportName: 'prestacao_de_contas', total: true, lotes: L });
    };
    const bind = (id, key, ev = 'change') => { $(id).addEventListener(ev, e => { s[key] = e.target.value; apply(); }); };
    bind('#f-q', 'q', 'input'); bind('#f-cat', 'cat'); bind('#f-dest', 'dest'); bind('#f-marco', 'marco'); bind('#f-de', 'de'); bind('#f-ate', 'ate'); bind('#f-ev', 'ev');
    $('#f-clear').onclick = () => { Object.keys(s).forEach(k => k !== 'tab' && delete s[k]); P.prestacao.mount(ctx); };
    apply();
  }

  function p2Der(ctx, root) {
    const der = ctx.real.filter(e => e.der), k = ctx.k;
    root.innerHTML = `
      <div class="quote">${ctx.cfg.TEXTOS.der}</div>
      <div class="grid g4" style="margin-top:16px">
        ${kpi('Custos relacionados ao DER', F.brl(k.derTotal), `${k.derN} lançamentos identificados`, 'warn')}
        ${kpi('Participação no investimento', F.pct(k.derPct), 'do total realizado')}
        ${kpi('Impacto por lote', F.brl(k.derTotal / k.L), `÷ ${k.L} terrenos principais`)}
        ${kpi('Valor previsto inicialmente', 'Não informado', 'Sem orçamento prévio registrado — desvio não calculado', '', 'Por decisão de gestão, o portal não controla orçamento prévio dos itens realizados.')}
      </div>
      <div class="grid g2" style="margin-top:14px">
        <div class="card"><h4>Composição dos custos do DER</h4><div class="chart"><canvas id="c-der"></canvas></div></div>
        <div class="card"><h4>DER no investimento total</h4><div class="chart"><canvas id="c-der2"></canvas></div></div>
      </div>
      ${sec('Lançamentos relacionados ao DER', 'Critério: lançamentos da categoria Documentação, vinculados à liberação da ponte (validado pela gestão).')}
      <div id="t-der"></div>`;
    chart('c-der', hbar(der.map(e => e.descricao), der.map(e => e.valor), '#FFA24C', 'Valor'), i => drawer(der[i]));
    chart('c-der2', doughnut(['Exigências DER', 'Demais investimentos'], [k.derTotal, k.realizado - k.derTotal], ['#FFA24C', '#2ED3C6']));
    table($('#t-der'), { rows: der, columns: baseCols(k.L), sort: 'data', dir: 1, onRow: drawer, exportName: 'custos_DER', total: true, lotes: k.L });
  }

  function p2Mat(ctx, root) {
    const mat = ctx.real.filter(e => e.material), k = ctx.k, g = E.groupSum(mat, 'material');
    root.innerHTML = `
      <div class="grid g4">
        ${kpi('Investimento materializado', F.brl(k.matTotal), `${k.matN} aquisições de materiais e equipamentos`, 'real')}
        ${kpi('Participação no realizado', F.pct(k.realizado ? k.matTotal / k.realizado * 100 : 0), 'do investimento total')}
        ${kpi('Por lote', F.brl(k.matTotal / k.L), `÷ ${k.L} terrenos principais`)}
        ${kpi('Situação de utilização', 'Não controlada', 'Sem controle de estoque na planilha', '', 'O portal mostra apenas "material comprado". Saldo disponível e uso não são estimados.')}
      </div>
      <div class="grid g2" style="margin-top:14px">
        <div class="card"><h4>Materiais por grupo</h4><div class="chart"><canvas id="c-mat"></canvas></div></div>
        <div class="card"><h4>Por que isso importa</h4><p class="muted" style="margin:0">Parte do investimento já está materializada em bens adquiridos — reservatório, biodigestor, tubulações, conexões, mourões e equipamentos — preparados para as próximas etapas. Uma compra de material é investimento realizado mesmo antes do uso, e seu valor não é somado novamente quando aplicado na obra.</p>
        <div style="margin-top:14px">${g.map(x => `<div style="margin-bottom:10px"><div style="display:flex;justify-content:space-between"><span>${F.esc(x.k)}</span><b>${F.brl(x.v)}</b></div><div class="bar"><i style="width:${x.v / g[0].v * 100}%;background:#2ED3C6"></i></div></div>`).join('')}</div></div>
      </div>
      ${sec('Materiais e equipamentos adquiridos', 'Situação exibida: material comprado. Quantidades conforme descrição do lançamento.')}
      <div id="t-mat"></div>`;
    chart('c-mat', doughnut(g.map(x => x.k), g.map(x => x.v)));
    const cols = baseCols(k.L).slice(); cols.splice(1, 1, { key: 'material', label: 'Grupo' }); cols.splice(6, 1, { key: 'status', label: 'Situação', render: () => '<span class="badge b-real">Comprado</span>' });
    table($('#t-mat'), { rows: mat, columns: cols, sort: 'valor', onRow: drawer, exportName: 'materiais_adquiridos', total: true, lotes: k.L });
  }

  /* ===================== 3. PLANEJAMENTO ===================== */
  P.planejamento = {
    title: 'Planejamento', sub: 'O que ainda será realizado',
    render(ctx) {
      const s = local.p3;
      return `
      <div class="banner warn" style="margin:0 0 16px">Valores <b>estimados</b> de planejamento. Não constituem cobrança aprovada — qualquer rateio será definido e aprovado com os participantes.</div>
      <div class="filters"><select id="p3-cat">${opts(uniq(ctx.prev, 'categoria'), s.cat, 'Todas as categorias')}</select>
        <input type="search" id="p3-q" placeholder="Pesquisar atividade prevista…" value="${F.esc(s.q || '')}"></div>
      <div id="p3k" class="grid g4"></div>
      <div class="grid g2" style="margin-top:14px">
        <div class="card"><h4>Previsão por destino <span class="muted small">· clique para detalhar</span></h4><div class="chart lg"><canvas id="c-pd"></canvas></div></div>
        <div class="card"><h4>Previsão por categoria</h4><div class="chart lg"><canvas id="c-pc"></canvas></div></div>
      </div>
      ${sec('Detalhamento por destino', 'Selecione um local de execução.')}
      <div class="split"><div class="dest-list" id="p3d"></div><div id="p3t"></div></div>
      ${sec('Previsão por lote', `Referência: ${ctx.k.L} terrenos principais (total previsto ÷ ${ctx.k.L}).`)}
      <div class="grid g2"><div class="card"><h4>Realizado por lote × previsão futura por lote</h4><div class="chart"><canvas id="c-lote"></canvas></div></div>
        <div class="card"><h4>Custo previsto por destino e por lote</h4><div id="p3lt"></div></div></div>
      ${sec('Simulador de cenários', 'Informativo. Não altera a base oficial.')}
      <div class="card" id="sim"></div>`;
    },
    mount(ctx) {
      const s = local.p3, L = ctx.k.L;
      const apply = () => {
        const f = ctx.prev.filter(e => (!s.cat || e.categoria === s.cat) && searchMatch(e, s.q));
        const tot = E.sum(f), dest = E.groupSum(f, 'destino'), cat = E.groupSum(f, 'categoria');
        $('#p3k').innerHTML = kpi('Total previsto', F.brl(tot), 'Estimativa de planejamento', 'prev') + kpi('Atividades planejadas', f.length, `${dest.length} destinos`)
          + kpi('Previsão por lote', F.brl(tot / L), `÷ ${L} terrenos · não é cobrança`, 'prev') + kpi('Maior frente prevista', dest[0] ? F.esc(dest[0].k) : '—', dest[0] ? F.brl(dest[0].v) : '');
        if (!s.sel || !dest.find(d => d.k === s.sel)) s.sel = dest[0] && dest[0].k;
        chart('c-pd', hbar(dest.map(x => x.k), dest.map(x => x.v), '#7FB6FF', 'Previsto'), i => { s.sel = dest[i].k; renderDest(); });
        chart('c-pc', doughnut(cat.map(x => x.k), cat.map(x => x.v), cat.map(x => catColor(x.k))), i => { s.cat = s.cat === cat[i].k ? '' : cat[i].k; $('#p3-cat').value = s.cat; apply(); });
        const renderDest = () => {
          $('#p3d').innerHTML = dest.map(d => `<button data-d="${F.esc(d.k)}" class="${d.k === s.sel ? 'on' : ''}"><span>${F.esc(d.k)}<div class="bar" style="width:140px"><i style="width:${d.v / dest[0].v * 100}%"></i></div></span><span style="text-align:right"><b>${F.brlK(d.v)}</b><br><span class="small muted">${F.brl(d.v / L)}/lote</span></span></button>`).join('');
          $('#p3d').querySelectorAll('button').forEach(b => b.onclick = () => { s.sel = b.dataset.d; renderDest(); });
          const rows = f.filter(e => e.destino === s.sel);
          table($('#p3t'), { rows, pageSize: 10, sort: 'valor', onRow: drawer, exportName: 'previsto_' + E.strip(s.sel || '').replace(/\W+/g, '_'), total: true, lotes: L, columns: [
            { key: 'descricao', label: 'Atividade prevista' }, { key: 'categoria', label: 'Categoria' },
            { key: 'valor', label: 'Valor estimado', num: true, render: e => F.brl(e.valor) }, { key: 'valorLote', label: 'Por lote', num: true, render: e => F.brl(e.valorLote) },
            { key: 'status', label: 'Situação', render: () => '<span class="badge b-prev">Planejada · estimativa</span>' }] });
        };
        renderDest();
        $('#p3lt').innerHTML = `<div class="tbl-wrap"><table><thead><tr><th>Destino</th><th class="num">Previsto</th><th class="num">Por lote</th></tr></thead><tbody>${dest.map(d => `<tr><td>${F.esc(d.k)}</td><td class="num">${F.brl(d.v)}</td><td class="num">${F.brl(d.v / L)}</td></tr>`).join('')}</tbody>
          <tfoot><tr><td>Total</td><td class="num">${F.brl(tot)}</td><td class="num">${F.brl(tot / L)}</td></tr></tfoot></table></div>
          <div class="note">Por categoria e lote: ${cat.map(c => `${F.esc(c.k)} ${F.brl(c.v / L)}`).join(' · ')}</div>`;
        chart('c-lote', { type: 'bar', data: { labels: ['Já investido por lote', 'Previsão futura por lote'], datasets: [{ data: [ctx.k.realizadoLote, tot / L], backgroundColor: ['#2ED3C6', '#7FB6FF'], borderRadius: 8, maxBarThickness: 90 }] },
          options: { plugins: { legend: { display: false } }, scales: { y: moneyAxis, x: { grid: { display: false } } } } });
        sim(f);
      };
      const sim = f => {
        const dest = E.groupSum(f, 'destino');
        const items = [{ id: 'ALL', label: 'Todo o planejamento', v: E.sum(f) }].concat(dest.map(d => ({ id: 'D:' + d.k, label: 'Destino: ' + d.k, v: d.v })), f.map(e => ({ id: e.id, label: 'Atividade: ' + e.descricao + ' (' + e.destino + ')', v: e.valor })));
        if (!items.find(i => i.id === s.simId)) s.simId = 'ALL';
        s.simPct = s.simPct == null ? 0 : s.simPct;
        const it = items.find(i => i.id === s.simId), nv = it.v * (1 + s.simPct / 100);
        $('#sim').innerHTML = `<div class="grid g2"><div>
          <label class="small muted">Item simulado</label><select id="sim-it" class="btn" style="width:100%;margin:6px 0 16px">${items.map(i => `<option value="${F.esc(i.id)}" ${i.id === s.simId ? 'selected' : ''}>${F.esc(i.label)}</option>`).join('')}</select>
          <label class="small muted">Variação de custo em relação à estimativa: <b style="color:#fff">${s.simPct > 0 ? '+' : ''}${s.simPct}%</b></label>
          <input type="range" id="sim-r" min="-50" max="100" step="5" value="${s.simPct}">
          <div class="small muted" style="display:flex;justify-content:space-between"><span>−50%</span><span>0</span><span>+100%</span></div></div>
          <div class="grid g2">${kpi('Estimativa oficial', F.brl(it.v), F.brl(it.v / L) + ' por lote', 'prev')}${kpi('Cenário simulado', F.brl(nv), F.brl(nv / L) + ' por lote', s.simPct > 0 ? 'warn' : 'ok')}
          ${kpi('Diferença total', F.brl(nv - it.v), '')}${kpi('Diferença por lote', F.brl((nv - it.v) / L), `÷ ${L} terrenos`)}</div></div>
          <div class="note">Simulação informativa. Nenhum valor é gravado ou alterado na planilha oficial.</div>`;
        $('#sim-it').onchange = e => { s.simId = e.target.value; sim(f); };
        $('#sim-r').oninput = e => { s.simPct = +e.target.value; sim(f); };
      };
      $('#p3-cat').onchange = e => { s.cat = e.target.value; apply(); };
      $('#p3-q').oninput = e => { s.q = e.target.value; apply(); };
      apply();
    }
  };

  /* ===================== 4. FASES ===================== */
  P.fases = {
    title: 'Fases do Empreendimento', sub: 'Evolução e realizações',
    render(ctx) {
      const s = local.p4, all = ctx.entries.filter(e => e.status);
      return `
      ${sec('Arrecadação', 'Fases de contribuição financeira dos participantes — dimensão distinta da execução.')}
      <div class="grid g3">${ctx.cfg.ARRECADACAO.map(f => kpi(f.fase, F.brl(f.porLote * ctx.k.L), `${F.brl(f.porLote)} por lote × ${ctx.k.L} lotes · recebido`, 'ok')).join('')}
        ${kpi('Total arrecadado', F.brl(ctx.k.arrecadacao), `${F.brl(ctx.k.arrecadacao / ctx.k.L)} por lote`, 'ok')}</div>
      ${sec('Execução por frentes', 'Frentes agrupadas a partir das descrições dos lançamentos. Percentual de conclusão física não é exibido por falta de medição.')}
      <div class="filters">
        <select id="p4-m">${opts(uniq(all, 'marco'), s.marco, 'Todas as frentes')}</select>
        <select id="p4-c">${opts(uniq(all, 'categoria'), s.cat, 'Todas as categorias')}</select>
        <select id="p4-d">${opts(uniq(all, 'destino'), s.dest, 'Todos os destinos')}</select>
      </div>
      <div class="card"><h4>Investimento realizado por mês e frente</h4><div class="chart lg"><canvas id="c-fm"></canvas></div></div>
      <div class="grid g2" style="margin-top:14px" id="p4c"></div>
      ${sec('Frentes previstas', 'Próximas etapas planejadas por destino.')}
      <div class="grid g3" id="p4p"></div>`;
    },
    mount(ctx) {
      const s = local.p4;
      const apply = () => {
        const flt = e => (!s.marco || e.marco === s.marco) && (!s.cat || e.categoria === s.cat) && (!s.dest || e.destino === s.dest);
        const real = ctx.real.filter(flt), prev = ctx.prev.filter(flt);
        const meses = [...new Set(real.map(e => E.monthKey(e.data)))].sort();
        const marcos = E.groupSum(real, 'marco');
        chart('c-fm', { type: 'bar', data: { labels: meses.map(F.month), datasets: marcos.map((m, i) => ({ label: m.k, data: meses.map(mm => E.sum(real.filter(e => e.marco === m.k && E.monthKey(e.data) === mm))), backgroundColor: PAL[i % PAL.length], borderRadius: 3, stack: 's' })) },
          options: { plugins: { legend: { position: 'bottom' } }, scales: { y: { ...moneyAxis, stacked: true }, x: { stacked: true, grid: { display: false } } } } });
        $('#p4c').innerHTML = marcos.map(m => {
          const it = real.filter(e => e.marco === m.k).sort((a, b) => (a.data || 0) - (b.data || 0));
          const top = it.slice().sort((a, b) => b.valor - a.valor).slice(0, 4);
          return `<div class="card"><div style="display:flex;justify-content:space-between;gap:10px"><div><div class="eyebrow">${F.date(it[0] && it[0].data)} – ${F.date(it[it.length - 1] && it[it.length - 1].data)}</div><h4 style="margin:4px 0 0;color:#fff;font-size:15px">${F.esc(m.k)}</h4></div>
            <div style="text-align:right"><b style="color:var(--real);font-size:18px">${F.brl(m.v)}</b><div class="small muted">${m.n} atividades realizadas</div></div></div>
            <div class="small muted" style="margin:10px 0 6px">Destinos: ${uniq(it, 'destino').map(F.esc).join(', ')}</div>
            <ul style="margin:0;padding-left:18px;font-size:13px">${top.map(e => `<li><a href="javascript:void 0" data-id="${e.id}">${F.esc(e.descricao)}</a> — ${F.brl(e.valor)}</li>`).join('')}</ul></div>`;
        }).join('') || '<div class="empty">Sem atividades realizadas para os filtros.</div>';
        $('#p4c').querySelectorAll('[data-id]').forEach(a => a.onclick = () => drawer(ctx.entries.find(e => e.id === a.dataset.id)));
        const pd = E.groupSum(prev, 'destino');
        $('#p4p').innerHTML = pd.map(d => `<div class="card"><h4>${F.esc(d.k)}</h4><div style="font-size:20px;font-weight:800;color:var(--prev)">${F.brl(d.v)}</div><div class="small muted">${d.n} atividades previstas · ${F.brl(d.v / ctx.k.L)}/lote (estimativa)</div></div>`).join('') || '<div class="empty">Sem atividades previstas para os filtros.</div>';
      };
      ['m:marco', 'c:cat', 'd:dest'].forEach(p => { const [id, key] = p.split(':'); $('#p4-' + id).onchange = e => { s[key] = e.target.value; apply(); }; });
      apply();
    }
  };

  /* ===================== 5. LAUZER ===================== */
  P.lauzer = {
    title: 'A Gestão por Trás do Projeto', sub: 'Contribuição da Lauzer Construtora',
    render(ctx) {
      const k = ctx.k, T = ctx.cfg.TEXTOS;
      const feat = (ic, t, d) => `<div class="feature"><div class="ic">${ic}</div><div><b>${t}</b><span>${d}</span></div></div>`;
      return `
      <div class="hero"><div class="box"><div class="eyebrow">Lauzer Construtora · parceira técnica e operacional</div>
        <h2>Conhecimento, estrutura e recursos a serviço de um projeto coletivo</h2>
        <p>A Lauzer não está apenas executando serviços: planeja as intervenções, avalia soluções de engenharia, negocia com fornecedores, mobiliza profissionais, acompanha a execução e disponibilizou recursos financeiros próprios para dar continuidade às etapas.</p></div>
        <div class="box"><div class="eyebrow">Recursos próprios aplicados</div>
          <div style="font-size:34px;font-weight:800;color:var(--warn);margin:8px 0">${F.brl(k.lauzer)}</div>
          <div class="muted">${F.pct(k.pctLauzer)} do investimento realizado · diferença entre ${F.brl(k.realizado)} investidos e ${F.brl(k.arrecadacao)} arrecadados.</div>
          <p class="note" style="color:var(--txt2)">${T.lauzerAporte}</p></div></div>
      <div class="grid g3">
        <div class="card"><h4>Conhecimento técnico</h4><div class="grid" style="gap:12px">
          ${feat('⌂', 'Engenharia civil', 'Avaliação de soluções construtivas e acompanhamento técnico das intervenções.')}
          ${feat('▦', 'Planejamento', 'Organização das atividades e sequenciamento das frentes de trabalho.')}
          ${feat('◎', 'Controle de custos', 'Registro dos lançamentos, gestão de fornecedores e prestação de contas.')}</div></div>
        <div class="card"><h4>Estrutura operacional</h4><div class="grid" style="gap:12px">
          ${feat('⚒', 'Mobilização de profissionais', 'Capacidade de contratar e coordenar mão de obra e serviços.')}
          ${feat('⇄', 'Negociação de materiais', 'Relacionamento com fornecedores e aquisição direta de insumos.')}
          ${feat('▣', 'Estrutura empresarial', 'Aproveitamento da estrutura já existente da construtora.')}</div></div>
        <div class="card"><h4>Eficiência financeira</h4><p class="muted" style="margin:0">A experiência da Lauzer em construção residencial, inclusive no segmento <b style="color:#fff">Minha Casa, Minha Vida</b>, permite aproveitar familiaridade com processos construtivos, fornecedores e contratação de profissionais para buscar condições competitivas — reduzindo custos ao máximo possível, sem comprometer qualidade e segurança.</p>
          <p class="note">Diferencial de gestão e execução. O portal não apresenta percentuais de economia não comprovados.</p></div>
      </div>
      <div class="grid g2" style="margin-top:14px">
        <div class="card"><h4>Origem dos recursos aplicados</h4><div class="chart"><canvas id="c-lz"></canvas></div></div>
        <div class="card"><h4>O esforço que vai além da planilha</h4>${T.alemPlanilha.map(p => `<p class="muted" style="margin:0 0 10px">${p}</p>`).join('')}</div>
      </div>
      <div class="closing">${T.encerramento.map(p => `<p>${p}</p>`).join('')}</div>`;
    },
    mount(ctx) {
      const k = ctx.k;
      chart('c-lz', { type: 'bar', data: { labels: ['Origem dos recursos'], datasets: [
        { label: 'Arrecadação dos participantes', data: [Math.min(k.arrecadacao, k.realizado)], backgroundColor: '#2ED3C6', borderRadius: 6 },
        { label: 'Recursos próprios Lauzer', data: [k.lauzer], backgroundColor: '#FFA24C', borderRadius: 6 }] },
        options: { indexAxis: 'y', plugins: { legend: { position: 'bottom' } }, scales: { x: { ...moneyAxis, stacked: true }, y: { stacked: true, grid: { display: false } } } } });
    }
  };

  /* ===================== 6. EVIDÊNCIAS ===================== */
  P.evidencias = {
    title: 'Central de Evidências', sub: 'Documentos e comprovações',
    render(ctx) {
      const s = local.p6, real = ctx.real;
      const meses = uniq(real, e => E.monthKey(e.data));
      return `
      <div class="grid g4" id="p6k"></div>
      <div class="filters" style="margin-top:14px">
        <input type="search" id="p6-q" placeholder="Pesquisar documento ou lançamento…" value="${F.esc(s.q || '')}">
        <select id="p6-c">${opts(uniq(real, 'categoria'), s.cat, 'Todas as categorias')}</select>
        <select id="p6-d">${opts(uniq(real, 'destino'), s.dest, 'Todos os destinos')}</select>
        <select id="p6-m">${opts(uniq(real, 'marco'), s.marco, 'Todas as frentes')}</select>
        <select id="p6-t"><option value="">Qualquer data</option>${meses.map(m => `<option value="${m}" ${s.mes === m ? 'selected' : ''}>${F.month(m)}</option>`).join('')}</select>
        <select id="p6-e"><option value="">Todas as situações</option>${['disponivel', 'referencia', 'a-disponibilizar', 'sem-comprovante', 'nao-disponibilizada'].map(v => `<option value="${v}" ${s.ev === v ? 'selected' : ''}>${EVID[v][0]}</option>`).join('')}</select>
        <a class="btn pri" href="${F.esc(ctx.cfg.EVIDENCE_FOLDER_URL)}" target="_blank" rel="noopener">Abrir pasta de evidências ↗</a>
      </div>
      <div id="t6"></div>
      <p class="note">O portal exibe somente comprovantes de despesas do empreendimento. Documentos pessoais, dados bancários e informações privadas dos participantes não são publicados.</p>`;
    },
    mount(ctx) {
      const s = local.p6;
      $('#p6k').innerHTML = ctx.k.evid.filter(x => x.n || x.k === 'disponivel').map(x => kpi(EVID[x.k][0], x.n, F.brl(x.v), x.k === 'disponivel' ? 'ok' : x.k === 'referencia' ? 'warn' : '')).join('');
      const apply = () => {
        const f = ctx.real.filter(e => (!s.cat || e.categoria === s.cat) && (!s.dest || e.destino === s.dest) && (!s.marco || e.marco === s.marco) && (!s.mes || E.monthKey(e.data) === s.mes) && (!s.ev || e.evid === s.ev) && searchMatch(e, s.q));
        table($('#t6'), { rows: f, sort: 'data', dir: -1, onRow: drawer, exportName: 'central_evidencias', columns: [
          { key: 'referencia', label: 'Documento / referência', render: e => `<span>${F.esc(e.referencia || '—')}</span>` },
          { key: 'descricao', label: 'Lançamento' }, { key: 'categoria', label: 'Categoria' }, { key: 'destino', label: 'Destino' },
          { key: 'data', label: 'Data', render: e => F.date(e.data), sortVal: e => e.data ? +e.data : 0 },
          { key: 'valor', label: 'Valor', num: true, render: e => F.brl(e.valor) },
          { key: 'evid', label: 'Situação', render: evidBadge },
          { key: 'link', label: 'Acesso', render: e => e.link ? `<a class="btn pri" style="padding:3px 10px" href="${F.esc(e.link)}" target="_blank" rel="noopener" onclick="event.stopPropagation()">Abrir ↗</a>` : '<span class="muted">—</span>' }] });
      };
      [['q', 'q', 'input'], ['c', 'cat'], ['d', 'dest'], ['m', 'marco'], ['t', 'mes'], ['e', 'ev']].forEach(([id, key, ev]) => $('#p6-' + id).addEventListener(ev || 'change', e => { s[key] = e.target.value; apply(); }));
      apply();
    }
  };

  /* ===================== 7. PARTICIPAÇÃO ===================== */
  P.participacao = {
    title: 'Transparência', sub: 'Participação dos terrenos',
    render(ctx) {
      const { cfg, k } = ctx, T = cfg.TEXTOS, porLote = cfg.ARRECADACAO.reduce((a, f) => a + f.porLote, 0);
      return `
      <div class="grid g4">
        ${kpi('Terrenos principais', k.L, 'Participaram das duas fases', 'ok')}
        ${kpi('Contribuição por lote', F.brl(porLote), cfg.ARRECADACAO.map(f => F.brl(f.porLote)).join(' + '))}
        ${kpi('Arrecadação consolidada', F.brl(k.arrecadacao), `${cfg.ARRECADACAO_RECEBIDA_PCT}% recebida`, 'ok')}
        ${kpi('Terrenos adicionais', cfg.TERRENOS_ADICIONAIS.quantidade, 'Participação a definir · fora da arrecadação')}
      </div>
      ${sec('24 terrenos principais', 'Critério de participação financeira.')}
      <div class="tbl-wrap"><table><thead><tr><th>Fase de arrecadação</th><th class="num">Por lote</th><th class="num">Lotes</th><th class="num">Total</th><th>Situação</th></tr></thead><tbody>
        ${cfg.ARRECADACAO.map(f => `<tr><td>${f.fase}</td><td class="num">${F.brl(f.porLote)}</td><td class="num">${k.L}</td><td class="num">${F.brl(f.porLote * k.L)}</td><td><span class="badge b-ok">Recebido</span></td></tr>`).join('')}
      </tbody><tfoot><tr><td>Total</td><td class="num">${F.brl(porLote)}</td><td class="num">${k.L}</td><td class="num">${F.brl(k.arrecadacao)}</td><td></td></tr></tfoot></table></div>
      <div class="grid g2" style="margin-top:20px">
        <div class="card"><h4>Dois terrenos adicionais</h4><p class="muted" style="margin:0 0 10px">Adquiridos posteriormente, menores que os terrenos principais e sem participação nas duas fases iniciais. ${cfg.TERRENOS_ADICIONAIS.texto}</p>
          <span class="badge b-gray">Não incluídos na arrecadação consolidada</span>
          <div class="quote" style="margin-top:14px;font-size:13.5px">${T.adicionais}</div></div>
        <div class="card"><h4>Situações específicas em acompanhamento</h4>
          ${cfg.SITUACOES_ESPECIFICAS.map(x => `<div style="margin-bottom:14px"><b>${x.titulo}</b> <span class="badge b-gray">Em andamento</span><div class="muted">${x.texto}</div></div>`).join('')}
          <p class="note">Situações patrimoniais em andamento — não configuram inadimplência. Valores pendentes não são contabilizados como recebidos.</p></div>
      </div>
      <div class="grid g2" style="margin-top:14px">
        <div class="card"><h4>Por lote principal: arrecadado × investido</h4><div class="chart sm"><canvas id="c-pl"></canvas></div></div>
        <div class="card"><h4>Resumo por lote principal</h4><dl class="kv">
          <dt>Contribuição recebida</dt><dd>${F.brl(k.arrecadacao / k.L)}</dd>
          <dt>Investimento realizado</dt><dd>${F.brl(k.realizadoLote)}</dd>
          <dt>Recursos próprios Lauzer</dt><dd>${F.brl(k.lauzer)} no total · forma de recomposição a definir em reunião</dd>
          <dt>Previsão futura</dt><dd>${F.brl(k.previstoLote)} <span class="muted small">(estimativa, não cobrança)</span></dd></dl></div>
      </div>`;
    },
    mount(ctx) {
      const k = ctx.k;
      chart('c-pl', { type: 'bar', data: { labels: ['Contribuição recebida', 'Investimento realizado'], datasets: [{ data: [k.arrecadacao / k.L, k.realizadoLote], backgroundColor: ['#3DDC84', '#2ED3C6'], borderRadius: 8, maxBarThickness: 80 }] },
        options: { plugins: { legend: { display: false } }, scales: { y: moneyAxis, x: { grid: { display: false } } } } });
    }
  };

  window.IHPages = P;
})();
