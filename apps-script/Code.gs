/**
 * Penjana Jadual KMB — Apps Script (bound kepada Google Sheet TEMPLATE_DATA_JADUAL_KMB)
 * Unit Digitalisasi KMB
 *
 * GET  ?action=data            → data tab 1–8 (untuk halaman admin)
 * GET  ?action=jadual          → jadual yang telah diterbitkan (untuk halaman guru)
 * GET  ?action=draf&key=...    → draf terakhir admin
 * POST {action:'simpan'|'terbit', key, snap, published?, rows?}
 *
 * Kunci admin disimpan dalam Script Properties (ADMIN_KEY). Jalankan tetapkanKunci() sekali.
 */
const TABS = ['1_WAKTU', '2_TETAPAN', '3_GURU', '4_KELAS', '5_SUBJEK', '6_BILIK', '7_AGIHAN', '8_SLOT_TETAP'];
const CHUNK = 40000;

function doGet(e) {
  try {
    const p = (e && e.parameter) || {};
    const action = p.action || 'data';
    const ss = SpreadsheetApp.getActive();
    const out = { ok: true, sheet: ss.getName() };
    if (action === 'data') {
      out.sheets = {};
      // semua tab data (0_PUSINGAN, 1_WAKTU … 8_SLOT_TETAP, 7_AGIHAN_T2, 8_SLOT_TETAP_T2 …)
      ss.getSheets().forEach(sh => {
        const n = sh.getName();
        if (/^\d_/.test(n)) out.sheets[n] = sh.getDataRange().getDisplayValues().slice(4);
      });
    } else if (action === 'jadual') {
      out.published = readJson_('_TERBIT');
    } else if (action === 'draf') {
      checkKey_(p.key);
      out.draft = readJson_('_DRAF');
    } else {
      throw new Error('Tindakan tidak dikenali: ' + action);
    }
    return json_(out);
  } catch (err) {
    return json_({ ok: false, error: String(err.message || err) });
  }
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000);
    const b = JSON.parse(e.postData.contents);
    checkKey_(b.key);
    const meta = { at: new Date().toISOString(), by: b.by || '' };
    if (b.action === 'simpan') {
      writeJson_('_DRAF', Object.assign({ snap: b.snap }, meta));
    } else if (b.action === 'tulis') {
      Object.keys(b.sheets || {}).forEach(n => writeTab_(n, b.sheets[n], (b.headers || {})[n]));
      return json_({ ok: true, at: meta.at, written: Object.keys(b.sheets || {}) });
    } else if (b.action === 'terbit') {
      writeJson_('_DRAF', Object.assign({ snap: b.snap }, meta));
      writeJson_('_TERBIT', Object.assign({}, b.published, meta));
      if (b.rows && b.rows.length) writeTable_('JADUAL_JANA', b.rows);
      if (b.rowsT2 && b.rowsT2.length) writeTable_('JADUAL_JANA_T2', b.rowsT2);
    } else {
      throw new Error('Tindakan tidak dikenali: ' + b.action);
    }
    return json_({ ok: true, at: meta.at });
  } catch (err) {
    return json_({ ok: false, error: String(err.message || err) });
  } finally {
    try { lock.releaseLock(); } catch (x) {}
  }
}

/* ---------- bantuan ---------- */
function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
function checkKey_(key) {
  const k = PropertiesService.getScriptProperties().getProperty('ADMIN_KEY');
  if (!k) throw new Error('ADMIN_KEY belum ditetapkan. Jalankan tetapkanKunci() dalam editor Apps Script.');
  if (String(key || '') !== k) throw new Error('Kunci admin salah.');
}
function hidden_(name) {
  const ss = SpreadsheetApp.getActive();
  let sh = ss.getSheetByName(name);
  if (!sh) { sh = ss.insertSheet(name); sh.hideSheet(); }
  return sh;
}
function writeJson_(name, obj) {
  const sh = hidden_(name), s = JSON.stringify(obj), parts = [];
  for (let i = 0; i < s.length; i += CHUNK) parts.push([s.slice(i, i + CHUNK)]);
  sh.clearContents();
  sh.getRange(1, 1, parts.length, 1).setValues(parts);
}
function readJson_(name) {
  const sh = SpreadsheetApp.getActive().getSheetByName(name);
  if (!sh || sh.getLastRow() === 0) return null;
  const s = sh.getRange(1, 1, sh.getLastRow(), 1).getValues().map(r => r[0]).join('');
  return s ? JSON.parse(s) : null;
}
function writeTable_(name, rows) {
  const ss = SpreadsheetApp.getActive();
  const sh = ss.getSheetByName(name) || ss.insertSheet(name);
  sh.clearContents();
  sh.getRange(1, 1, rows.length, rows[0].length).setNumberFormat('@').setValues(rows);
  sh.getRange(1, 1, 1, rows[0].length).setFontWeight('bold').setBackground('#1d2b4f').setFontColor('#f7f1e3');
  sh.setFrozenRows(1);
}

/* ---------- tulis data dari app admin (Settings) ---------- */
// lajur yang boleh ditulis (1 = A); lajur formula (cth J, K, M dalam 7_AGIHAN) tidak disentuh
const RANGE_ = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const WRITE = {
  '0_PUSINGAN': { cols: RANGE_(1, 4), text: [2, 3] },
  '1_WAKTU': { cols: RANGE_(1, 8), text: [5, 6] },
  '2_TETAPAN': { cols: [3], text: [] },
  '3_GURU': { cols: RANGE_(1, 13), text: RANGE_(5, 10) },
  '4_KELAS': { cols: RANGE_(1, 7), text: [] },
  '5_SUBJEK': { cols: RANGE_(1, 9), text: [] },
  '6_BILIK': { cols: RANGE_(1, 4), text: [] },
  '7_AGIHAN': { cols: RANGE_(1, 9).concat([12]), text: [] },
  '7_AGIHAN_T2': { cols: RANGE_(1, 9).concat([12]), text: [] },
  '8_SLOT_TETAP': { cols: RANGE_(1, 10), text: [6, 7] },
  '8_SLOT_TETAP_T2': { cols: RANGE_(1, 10), text: [6, 7] }
};
function writeTab_(name, rows, headers) {
  const spec = WRITE[name]; if (!spec) throw new Error('Tab tidak dibenarkan: ' + name);
  const ss = SpreadsheetApp.getActive();
  let sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    sh.getRange(1, 1).setValue(name).setFontWeight('bold').setFontSize(14);
    if (headers && headers.length) sh.getRange(4, 1, 1, headers.length).setValues([headers]).setFontWeight('bold').setBackground('#1d2b4f').setFontColor('#f7f1e3');
    sh.setFrozenRows(4);
  }
  const last = Math.max(sh.getLastRow(), 4);
  // kumpulkan lajur berturutan
  const blocks = []; spec.cols.forEach(c => { const b = blocks[blocks.length - 1]; if (b && c === b[1] + 1) b[1] = c; else blocks.push([c, c]); });
  blocks.forEach(([c0, c1]) => {
    const w = c1 - c0 + 1;
    if (last >= 5) sh.getRange(5, c0, last - 4, w).clearContent();
    for (let c = c0; c <= c1; c++) if (spec.text.indexOf(c) >= 0) sh.getRange(5, c, Math.max(rows.length, 1), 1).setNumberFormat('@');
    if (!rows.length) return;
    const vals = rows.map(r => { const out = []; for (let c = c0; c <= c1; c++) { let v = r[c - 1]; v = v == null ? '' : v;
      if (spec.text.indexOf(c) < 0 && typeof v === 'string' && /^-?\d+(\.\d+)?$/.test(v.trim())) v = Number(v); out.push(v); } return out; });
    sh.getRange(5, c0, rows.length, w).setValues(vals);
  });
}

/** Jalankan sekali dari editor: Run ▸ tetapkanKunci. Kunci baru dipaparkan dalam Execution log. */
function tetapkanKunci() {
  const key = Utilities.getUuid().slice(0, 8).toUpperCase();
  PropertiesService.getScriptProperties().setProperty('ADMIN_KEY', key);
  Logger.log('Kunci admin baharu: ' + key + '  — simpan dan kongsi dengan admin jadual sahaja.');
}
