/**
 * RESIDENCIAL IN-HOUSE — Endpoint de leitura (somente leitura) da aba "Gestão de custos".
 *
 * Segurança:
 *  - Lê EXCLUSIVAMENTE a aba definida em SHEET_NAME. As demais abas nunca são acessadas.
 *  - Retorna SOMENTE as colunas da lista branca ALLOWED_COLUMNS.
 *  - Não possui doPost: visitantes não conseguem alterar a planilha.
 *  - A planilha continua privada; apenas o resultado JSON é público.
 *
 * Publicação: Implantar > Nova implantação > Tipo "App da Web"
 *   Executar como: "Eu"   |   Quem pode acessar: "Qualquer pessoa"
 */

const SHEET_NAME = 'Gestão de custos';
const ALLOWED_COLUMNS = [
  'Descrição', 'Categoria', 'Destino', 'Data', 'Valor total',
  'Valor por lote', 'Despesa', 'Evidências referência', 'Link da evidência'
];
const CACHE_SECONDS = 60; // reduz chamadas repetidas; o portal consulta a cada 5 min

function doGet(e) {
  const cache = CacheService.getScriptCache();
  const cached = cache.get('ih_payload');
  if (cached && !(e && e.parameter && e.parameter.nocache)) {
    return json_(cached);
  }
  let payload;
  try {
    payload = JSON.stringify(readSheet_());
    try { cache.put('ih_payload', payload, CACHE_SECONDS); } catch (ignore) { /* payload > 100KB */ }
  } catch (err) {
    payload = JSON.stringify({ ok: false, error: String(err && err.message || err), generatedAt: new Date().toISOString() });
  }
  return json_(payload);
}

function readSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sh = ss.getSheetByName(SHEET_NAME);
  if (!sh) throw new Error('Aba "' + SHEET_NAME + '" não encontrada.');

  const range = sh.getDataRange();
  const values = range.getValues();          // valores calculados (fórmulas já resolvidas)
  const display = range.getDisplayValues();  // texto exibido (para referências)
  if (values.length < 2) return { ok: true, sheet: SHEET_NAME, headers: [], rows: [], generatedAt: new Date().toISOString() };

  const header = values[0].map(h => String(h).trim());
  const idx = {};
  ALLOWED_COLUMNS.forEach(c => { const i = header.indexOf(c); if (i >= 0) idx[c] = i; });

  // Hiperlinks inseridos na coluna de evidência (Inserir > Link) também são aproveitados
  let richLinks = null;
  if (idx['Evidências referência'] !== undefined) {
    const col = idx['Evidências referência'] + 1;
    richLinks = sh.getRange(1, col, values.length, 1).getRichTextValues().map(r => {
      const rt = r[0]; return rt ? (rt.getLinkUrl() || '') : '';
    });
  }

  const tz = ss.getSpreadsheetTimeZone();
  const rows = [];
  for (let r = 1; r < values.length; r++) {
    const row = { _row: r + 1 };
    let empty = true;
    Object.keys(idx).forEach(c => {
      let v = values[r][idx[c]];
      if (v instanceof Date) v = Utilities.formatDate(v, tz, 'yyyy-MM-dd');
      else if (typeof v === 'number') { /* mantém número */ }
      else v = String(display[r][idx[c]] || '').trim();
      if (typeof v === 'string' && /^#(REF|VALUE|DIV\/0|N\/A|NAME|NUM|ERROR)/.test(v)) v = { error: v };
      if (v !== '' && v !== null) empty = false;
      row[c] = v;
    });
    if (richLinks && richLinks[r] && !row['Link da evidência']) row['Link da evidência'] = richLinks[r];
    if (!empty) rows.push(row);
  }
  return {
    ok: true,
    sheet: SHEET_NAME,
    headers: Object.keys(idx),
    missingColumns: ALLOWED_COLUMNS.filter(c => idx[c] === undefined),
    rows: rows,
    generatedAt: new Date().toISOString()
  };
}

function json_(text) {
  return ContentService.createTextOutput(text).setMimeType(ContentService.MimeType.JSON);
}

/** Execute manualmente no editor para testar antes de publicar. */
function testarLeitura() {
  const p = readSheet_();
  Logger.log('Linhas: ' + p.rows.length + ' | Colunas: ' + p.headers.join(', ') + ' | Ausentes: ' + p.missingColumns.join(', '));
}
