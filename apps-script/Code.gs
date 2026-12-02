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

/** Jalankan sekali dari editor: Run ▸ tetapkanKunci. Kunci baru dipaparkan dalam Execution log. */
function tetapkanKunci() {
  const key = Utilities.getUuid().slice(0, 8).toUpperCase();
  PropertiesService.getScriptProperties().setProperty('ADMIN_KEY', key);
  Logger.log('Kunci admin baharu: ' + key + '  — simpan dan kongsi dengan admin jadual sahaja.');
}
