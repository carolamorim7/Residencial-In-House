/* =========================================================================
 * MOTOR DE DADOS E CÁLCULOS — puro (sem DOM). Testável em Node.
 * ========================================================================= */
(function (root) {
  'use strict';

  const strip = s => String(s == null ? '' : s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

  /** Converte números no padrão brasileiro ("R$ 1.234,56") ou numéricos nativos. */
  function parseBRNumber(v) {
    if (v == null || v === '') return null;
    if (typeof v === 'number') return isFinite(v) ? v : null;
    if (typeof v === 'object') return null; // erro de fórmula
    let s = String(v).replace(/R\$|\s/g, '');
    if (!s) return null;
    if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
    else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
    const n = Number(s);
    return isFinite(n) ? n : null;
  }

  /** Converte "2026-05-08", "08/05/2026", "08.05.2026" ou serial Excel em Date local. */
  function parseDate(v) {
    if (v == null || v === '') return null;
    if (v instanceof Date) return isNaN(v) ? null : v;
    if (typeof v === 'number') { const d = new Date(Math.round((v - 25569) * 864e5)); return new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()); }
    const s = String(v).trim();
    let m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (m) return new Date(+m[1], +m[2] - 1, +m[3]);
    m = s.match(/^(\d{1,2})[\/.](\d{1,2})[\/.](\d{2,4})/);
    if (m) { let y = +m[3]; if (y < 100) y += 2000; return new Date(y, +m[2] - 1, +m[1]); }
    return null;
  }

  /** Data no início do nome da evidência (dd.mm.aaaa, dd/mm/aaaa ou dd.mm.aa). */
  function evidenceDate(ref) {
    if (!ref) return null;
    const m = String(ref).trim().match(/^(\d{1,2})[\/.](\d{1,2})[\/.](\d{2,4})(?=[_\s]|$)/);
    if (!m) return null;
    let y = +m[3]; if (y < 100) y += 2000;
    const d = new Date(y, +m[2] - 1, +m[1]);
    return (d.getMonth() === +m[2] - 1) ? d : null;
  }

  const isURL = s => /^https?:\/\//i.test(String(s || '').trim());
  const sameDay = (a, b) => a && b && a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

  /**
   * Normaliza o payload bruto em lançamentos.
   * Regras: ignora linhas sem descrição (total/subtotal), cabeçalhos repetidos e situações desconhecidas
   * (estas são reportadas como inconsistência).
   */
  function normalize(payload, cfg, today) {
    today = today || new Date();
    const out = [], issues = [], ignored = [];
    const rows = (payload && payload.rows) || [];
    const lotes = cfg.LOTES_PRINCIPAIS;
    const seen = new Map();

    rows.forEach(r => {
      const desc = String(r['Descrição'] || '').trim();
      const statusRaw = String(r['Despesa'] || '').trim();
      const row = r._row;
      if (!desc) { ignored.push({ row, motivo: 'Linha sem descrição (total/subtotal ou vazia)' }); return; }
      if (strip(desc) === 'descricao') { ignored.push({ row, motivo: 'Cabeçalho repetido' }); return; }

      const st = strip(statusRaw);
      const status = st.startsWith('realiz') ? 'Realizada' : st.startsWith('previs') ? 'Prevista' : null;
      const valor = parseBRNumber(r['Valor total']);
      const ref = String(r['Evidências referência'] || '').trim();
      const link = String(r['Link da evidência'] || '').trim();
      const dataPlan = parseDate(r['Data']);
      const dataEvid = evidenceDate(ref);
      const data = dataEvid || dataPlan; // regra aprovada: data da evidência prevalece

      const e = {
        id: 'L' + row, row, descricao: desc,
        categoria: String(r['Categoria'] || '').trim() || '(sem categoria)',
        destino: String(r['Destino'] || '').trim() || '(sem destino)',
        status, statusRaw, valor: valor == null ? 0 : valor,
        valorLote: valor == null ? 0 : valor / lotes,
        data, dataPlanilha: dataPlan, dataEvidencia: dataEvid,
        referencia: ref, link: isURL(link) ? link : (isURL(ref) ? ref : ''),
        flags: []
      };

      if (!status) { issues.push({ id: e.id, tipo: 'erro', msg: `Situação "${statusRaw || 'vazia'}" não reconhecida — lançamento fora dos totais.` }); e.flags.push('situacao'); }
      if (valor == null) { issues.push({ id: e.id, tipo: 'erro', msg: 'Valor total ausente ou inválido — considerado R$ 0,00.' }); e.flags.push('valor'); }
      if (status === 'Realizada' && !data) { issues.push({ id: e.id, tipo: 'alerta', msg: 'Despesa realizada sem data.' }); e.flags.push('data'); }
      if (status === 'Realizada' && dataEvid && dataPlan && !sameDay(dataEvid, dataPlan))
        { issues.push({ id: e.id, tipo: 'info', msg: 'Data da planilha difere da data da evidência — prevalece a data da evidência.' }); }

      // Situação da evidência
      if (status === 'Prevista') e.evid = 'nao-aplica';
      else if (e.link) e.evid = 'disponivel';
      else if (!ref) e.evid = 'nao-disponibilizada';
      else if (/^sem comprovante/i.test(ref)) e.evid = 'sem-comprovante';
      else if (dataEvid && dataEvid > today) e.evid = 'a-disponibilizar';
      else e.evid = 'referencia';
      if (status === 'Realizada' && (e.evid === 'sem-comprovante' || e.evid === 'nao-disponibilizada'))
        issues.push({ id: e.id, tipo: 'alerta', msg: 'Despesa realizada sem comprovante disponível.' });

      // Possível duplicidade (mesma descrição, data e valor) — apenas sinaliza, nunca remove
      const key = [strip(desc), data ? data.toDateString() : '', e.valor, status].join('|');
      if (seen.has(key)) issues.push({ id: e.id, tipo: 'alerta', msg: `Possível duplicidade com ${seen.get(key)} (mesma descrição, data e valor). Verificar.` });
      else seen.set(key, e.id);

      e.der = !!(status === 'Realizada' && cfg.DER_RULE && e.categoria === cfg.DER_RULE.categoria);
      e.material = null;
      if (status === 'Realizada' && e.categoria === 'Produto') {
        const d = strip(desc);
        const g = (cfg.MATERIAIS || []).find(g => g.termos.some(t => d.includes(strip(t))));
        if (g) e.material = g.grupo;
      }
      e.marco = 'Outras atividades';
      const d2 = strip(desc);
      const mk = (cfg.MARCOS || []).find(m => m.termos.some(t => d2.includes(strip(t))));
      if (mk) e.marco = mk.nome;
      out.push(e);
    });
    return { entries: out, issues, ignored };
  }

  const sum = (arr, f = x => x.valor) => arr.reduce((a, x) => a + f(x), 0);
  function groupSum(arr, key) {
    const m = new Map();
    arr.forEach(x => { const k = typeof key === 'function' ? key(x) : x[key]; m.set(k, (m.get(k) || 0) + x.valor); });
    return [...m.entries()].map(([k, v]) => ({ k, v, n: arr.filter(x => (typeof key === 'function' ? key(x) : x[key]) === k).length })).sort((a, b) => b.v - a.v);
  }
  const monthKey = d => d ? d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') : 'sem-data';

  /** Indicadores consolidados (todos dinâmicos). */
  function compute(entries, cfg) {
    const real = entries.filter(e => e.status === 'Realizada');
    const prev = entries.filter(e => e.status === 'Prevista');
    const L = cfg.LOTES_PRINCIPAIS;
    const arrecadacaoPrevista = cfg.ARRECADACAO.reduce((a, f) => a + f.porLote * L, 0);
    const arrecadacao = arrecadacaoPrevista * (cfg.ARRECADACAO_RECEBIDA_PCT / 100);
    const realizado = sum(real), previsto = sum(prev);
    const diferenca = realizado - arrecadacao;
    const lauzer = Math.max(diferenca, 0);
    const der = real.filter(e => e.der);
    const mat = real.filter(e => e.material);
    const datas = real.map(e => e.data).filter(Boolean).sort((a, b) => a - b);
    return {
      L, arrecadacao, realizado, previsto, diferenca, lauzer,
      saldoNaoAplicado: diferenca < 0 ? -diferenca : 0,
      pctArrecadacao: realizado ? arrecadacao / realizado * 100 : 0,
      pctLauzer: realizado ? lauzer / realizado * 100 : 0,
      relacao: arrecadacao ? realizado / arrecadacao : 0,
      realizadoLote: realizado / L, previstoLote: previsto / L,
      nReal: real.length, nPrev: prev.length,
      mediaReal: real.length ? realizado / real.length : 0,
      derTotal: sum(der), derN: der.length, derPct: realizado ? sum(der) / realizado * 100 : 0,
      matTotal: sum(mat), matN: mat.length,
      periodo: datas.length ? [datas[0], datas[datas.length - 1]] : null,
      porCategoria: groupSum(real, 'categoria'),
      porDestino: groupSum(real, 'destino'),
      porMes: groupSum(real, e => monthKey(e.data)).sort((a, b) => a.k.localeCompare(b.k)),
      prevCategoria: groupSum(prev, 'categoria'),
      prevDestino: groupSum(prev, 'destino'),
      evid: ['disponivel', 'referencia', 'a-disponibilizar', 'sem-comprovante', 'nao-disponibilizada']
        .map(k => ({ k, n: real.filter(e => e.evid === k).length, v: sum(real.filter(e => e.evid === k)) }))
    };
  }

  root.IHEngine = { parseBRNumber, parseDate, evidenceDate, normalize, compute, groupSum, sum, monthKey, strip };
  if (typeof module !== 'undefined') module.exports = root.IHEngine;
})(typeof window !== 'undefined' ? window : globalThis);
