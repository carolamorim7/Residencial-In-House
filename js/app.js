/* =========================================================================
 * NAVEGAÇÃO E ORQUESTRAÇÃO — todos os módulos consomem a mesma base
 * ========================================================================= */
(function () {
  'use strict';
  const cfg = window.IH_CONFIG, E = window.IHEngine, { F } = window.IHUI, P = window.IHPages;
  const ROUTES = [['visao', 'Visão Geral'], ['prestacao', 'Prestação de Contas'], ['planejamento', 'Planejamento'], ['fases', 'Fases do Empreendimento'], ['lauzer', 'Gestão Lauzer'], ['evidencias', 'Central de Evidências'], ['participacao', 'Participação dos Terrenos']];
  let ctx = null;
  const $ = s => document.querySelector(s);

  function buildNav() {
    $('#nav').innerHTML = ROUTES.map((r, i) => `<a href="#/${r[0]}" data-r="${r[0]}"><span class="n">${i + 1}</span>${r[1]}</a>`).join('');
    $('#nav').onclick = () => $('#side').classList.remove('on');
    $('#burger').onclick = () => $('#side').classList.toggle('on');
  }
  const route = () => { const r = (location.hash.match(/^#\/(\w+)/) || [])[1]; return P[r] ? r : 'visao'; };

  function syncUI(st) {
    const labels = { online: 'Conectado à planilha', cache: 'Exibindo última versão válida', stale: 'Fonte indisponível — última versão válida', snapshot: 'Dados de contingência', offline: 'Sem dados', loading: 'Conectando…' };
    const mode = st.loading ? 'loading' : st.mode;
    $('#sync').innerHTML = `<span><span class="dot ${mode}"></span>${labels[mode]}</span>
      <span><span class="lbl">Última sincronização: </span><b>${F.dateTime(st.lastSync)}</b></span>
      <span>${ctx ? ctx.entries.length : 0} registros</span>
      <button class="btn" id="btn-ref" ${st.loading ? 'disabled' : ''}>⟳ Atualizar</button>`;
    $('#btn-ref').onclick = () => window.IHData.refresh();
    let b = '';
    if (!st.loading && st.mode === 'stale') b = `<div class="banner warn">Não foi possível atualizar agora (${F.esc(st.error)}). Exibindo a última versão válida, sincronizada em ${F.dateTime(st.lastSync)}. Nova tentativa automática em até ${cfg.REFRESH_MINUTES} min.</div>`;
    if (!st.loading && st.mode === 'cache') b = `<div class="banner warn">Fonte online indisponível (${F.esc(st.error)}). Exibindo a última versão válida armazenada, sincronizada em ${F.dateTime(st.lastSync)} — pode não refletir lançamentos mais recentes.</div>`;
    if (!st.loading && st.mode === 'snapshot') b = `<div class="banner warn">Fonte online indisponível (${F.esc(st.error)}). Exibindo dados de contingência da aba "Gestão de custos" de ${F.dateTime(st.lastSync)}. Estes dados não são atualizados automaticamente.</div>`;
    if (!st.loading && st.mode === 'offline') b = `<div class="banner bad">Não foi possível carregar os dados (${F.esc(st.error)}). Tente novamente em instantes.</div>`;
    $('#banner').innerHTML = b;
    const iss = ctx ? ctx.issues.filter(i => i.tipo !== 'info') : [];
    $('#foot').innerHTML = `<b>Fonte:</b> aba "Gestão de custos"<br>${ctx ? `${ctx.k.nReal} realizados · ${ctx.k.nPrev} previstos<br>` : ''}
      <a href="javascript:void 0" id="lnk-iss">${iss.length} ${iss.length === 1 ? 'ponto de atenção' : 'pontos de atenção'} nos dados</a>`;
    $('#lnk-iss').onclick = showIssues;
  }

  function showIssues() {
    const bg = $('#drawer-bg'), d = $('#drawer');
    const order = { erro: 0, alerta: 1, info: 2 }, cls = { erro: 'b-bad', alerta: 'b-warn', info: 'b-gray' };
    const list = ctx.issues.slice().sort((a, b) => order[a.tipo] - order[b.tipo]);
    d.innerHTML = `<button class="btn" id="dclose" style="float:right">✕</button><div class="eyebrow">Qualidade dos dados</div><h3>Pontos de atenção</h3>
      <p class="muted small">Verificação automática a cada sincronização. Nenhum dado é alterado pelo portal.</p>
      <ul class="issues" style="padding-left:0;list-style:none">${list.map(i => `<li style="margin-bottom:10px"><span class="badge ${cls[i.tipo]}">${i.tipo}</span> <a href="javascript:void 0" data-id="${i.id}">${i.id}</a> — ${F.esc(i.msg)}</li>`).join('') || '<li>Nenhum ponto de atenção.</li>'}</ul>
      ${ctx.ignored.length ? `<p class="small muted">Linhas desconsideradas: ${ctx.ignored.map(x => `L${x.row} (${F.esc(x.motivo)})`).join('; ')}</p>` : ''}`;
    bg.classList.add('on'); d.classList.add('on');
    const close = () => { bg.classList.remove('on'); d.classList.remove('on'); };
    bg.onclick = close; $('#dclose').onclick = close;
    d.querySelectorAll('[data-id]').forEach(a => a.onclick = () => { const e = ctx.entries.find(x => x.id === a.dataset.id); if (e) window.IHUI.drawer(e); });
  }

  function render() {
    const r = route(), p = P[r];
    document.querySelectorAll('#nav a').forEach(a => a.classList.toggle('on', a.dataset.r === r));
    $('#title').textContent = p.title; $('#subtitle').textContent = p.sub;
    document.title = p.title + ' · Residencial In-House';
    const view = $('#view');
    if (!ctx) { view.innerHTML = '<div class="page"><div class="empty">Carregando dados da planilha…</div></div>'; return; }
    view.innerHTML = `<div class="page">${p.render(ctx)}</div>`;
    p.mount && p.mount(ctx);
  }

  function onData(st) {
    if (st.payload && st.changed !== false && !st.loading) {
      const n = E.normalize(st.payload, cfg, new Date());
      const entries = n.entries;
      ctx = { entries, issues: n.issues, ignored: n.ignored, cfg,
        real: entries.filter(e => e.status === 'Realizada'), prev: entries.filter(e => e.status === 'Prevista'),
        k: E.compute(entries, cfg) };
      st.changed = false;
      render();
    } else if (!ctx) render();
    syncUI(st);
  }

  window.IHApp = { render, get ctx() { return ctx; } };
  buildNav();
  window.addEventListener('hashchange', () => { render(); window.scrollTo(0, 0); });
  window.IHData.onChange(onData);
  window.IHData.start();
})();
