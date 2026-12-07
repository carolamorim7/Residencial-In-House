/* =========================================================================
 * INTEGRAÇÃO — Google Apps Script (somente leitura) + cache + contingência
 * Prioridade: fonte online  >  última versão válida (cache local)  >  snapshot de contingência
 * ========================================================================= */
(function () {
  'use strict';
  const cfg = window.IH_CONFIG;
  const listeners = [];
  const state = { payload: null, mode: 'loading', lastSync: null, lastAttempt: null, error: null, loading: false };

  const validPayload = p => p && p.ok !== false && Array.isArray(p.rows) && p.rows.length > 0;

  function readCache() {
    try { const c = JSON.parse(localStorage.getItem(cfg.CACHE_KEY) || 'null'); return c && validPayload(c.payload) ? c : null; }
    catch (e) { return null; }
  }
  function writeCache(payload, ts) {
    try { localStorage.setItem(cfg.CACHE_KEY, JSON.stringify({ payload, ts })); } catch (e) { /* armazenamento cheio/bloqueado */ }
  }

  async function fetchOnline() {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 20000);
    try {
      const url = cfg.ENDPOINT_URL + (cfg.ENDPOINT_URL.includes('?') ? '&' : '?') + '_=' + Date.now();
      const res = await fetch(url, { signal: ctrl.signal, redirect: 'follow', cache: 'no-store' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const json = await res.json();
      if (json.ok === false) throw new Error(json.error || 'Erro informado pela fonte');
      if (!validPayload(json)) throw new Error('Resposta sem registros');
      return json;
    } finally { clearTimeout(t); }
  }

  async function refresh() {
    if (state.loading) return;
    state.loading = true; state.lastAttempt = new Date(); emit();
    try {
      if (!cfg.ENDPOINT_URL) throw new Error('Endpoint da planilha ainda não configurado');
      const p = await fetchOnline();
      const changed = !state.payload || JSON.stringify(state.payload.rows) !== JSON.stringify(p.rows);
      state.payload = p; state.mode = 'online'; state.lastSync = new Date(); state.error = null;
      writeCache(p, state.lastSync.toISOString());
      state.changed = changed;
    } catch (err) {
      state.error = err.name === 'AbortError' ? 'Tempo de resposta excedido' : err.message;
      if (state.mode !== 'online' || !state.payload) {
        const c = readCache();
        if (c) { state.payload = c.payload; state.mode = 'cache'; state.lastSync = new Date(c.ts); }
        else if (window.IH_SNAPSHOT) { state.payload = window.IH_SNAPSHOT; state.mode = 'snapshot'; state.lastSync = new Date(window.IH_SNAPSHOT.generatedAt); }
        else state.mode = 'offline';
      } else {
        state.mode = 'stale'; // mantém a última versão válida, sinalizando
      }
      state.changed = true;
    } finally { state.loading = false; emit(); }
  }

  function emit() { listeners.forEach(fn => { try { fn(state); } catch (e) { console.error(e); } }); }

  window.IHData = {
    state,
    onChange: fn => listeners.push(fn),
    refresh,
    start() {
      refresh();
      setInterval(refresh, cfg.REFRESH_MINUTES * 60 * 1000);
      document.addEventListener('visibilitychange', () => {
        if (!document.hidden && state.lastAttempt && Date.now() - state.lastAttempt > cfg.REFRESH_MINUTES * 60 * 1000) refresh();
      });
    }
  };
})();
