/* Jadual Waktu KMB — Settings: sunting semua tab data terus dalam app admin */
(function (root) {
  'use strict';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const PROG = ['IB', 'FET'], YR = ['Y1', 'Y2'], DAY = ['ISNIN-KHAMIS', 'ISNIN', 'SELASA', 'RABU', 'KHAMIS', 'JUMAAT'];
  const TYPE = ['KELAS', 'REHAT', 'REMEDIAL', 'AKTIVITI', 'SOLAT', 'LAIN'];
  const ROOMT = ['LAB BIO', 'LAB KIMIA', 'LAB FIZIK', 'LAB ESS', 'LAB KOMPUTER', 'BILIK BAHASA', 'DEWAN KULIAH', 'BILIK KELAS'];
  const C = (i, label, type, extra) => Object.assign({ i, label, type: type || 'text' }, extra || {});

  /* tab → lajur yang disunting (i = indeks lajur dalam Sheet, 0 = A) */
  const TABS = {
    '1_WAKTU': { title: 'Bells', help: 'Bell times per programme and year. Use ISNIN-KHAMIS for Monday–Thursday and JUMAAT for Friday. Only KELAS rows get lessons.',
      cols: [C(0, 'Programme', 'sel', { opts: PROG }), C(1, 'Day', 'sel', { opts: DAY }), C(2, 'Year', 'sel', { opts: YR }), C(3, 'Code', 'text', { w: 70 }), C(4, 'Start', 'time'), C(5, 'End', 'time'), C(6, 'Type', 'sel', { opts: TYPE }), C(7, 'Note', 'text', { w: 220 })] },
    '2_TETAPAN': { title: 'General', fixedRows: true, help: 'General rules for the generator. Only the Answer column is used.',
      cols: [C(0, 'No', 'ro', { w: 40 }), C(1, 'Question', 'ro', { w: 360 }), C(2, 'Answer', 'text', { w: 200 }), C(3, 'Note', 'ro', { w: 300 })] },
    '3_GURU': { title: 'Teachers', help: 'Blocked times apply every day (HH:MM). Use Unavailable days for whole days. For a block on one day only, add a fixed slot with Classes = TIADA.',
      cols: [C(1, 'Short name', 'text', { w: 130, key: 1 }), C(2, 'Full name', 'text', { w: 220 }), C(3, 'Subjects / unit', 'text', { w: 150 }), C(4, 'Blocked from', 'time'), C(5, 'to', 'time'), C(6, 'Blocked from (2)', 'time'), C(7, 'to (2)', 'time'), C(8, 'Blocked from (3)', 'time'), C(9, 'to (3)', 'time'), C(10, 'Unavailable days', 'text', { w: 120, ph: 'JUMAAT' }), C(11, 'Max hrs/day', 'num'), C(12, 'Note', 'text', { w: 180 })] },
    '4_KELAS': { title: 'Classes', help: 'Programme decides which bell schedule the class follows.',
      cols: [C(0, 'Class', 'text', { w: 90, key: 1 }), C(1, 'Programme', 'sel', { opts: PROG }), C(2, 'Year', 'sel', { opts: YR }), C(3, 'Stream', 'text', { w: 130 }), C(4, 'Home room', 'list', { list: 'rooms', w: 110 }), C(5, 'Form teacher', 'list', { list: 'teachers', w: 130 }), C(6, 'Note', 'text', { w: 200 })] },
    '5_SUBJEK': { title: 'Subjects', help: 'Periods per week. Lab periods are scheduled as double periods.',
      cols: [C(0, 'Code', 'text', { w: 100, key: 1 }), C(1, 'Full name', 'text', { w: 220 }), C(2, 'Theory Y1', 'num'), C(3, 'Lab Y1', 'num'), C(4, 'Theory Y2', 'num'), C(5, 'Lab Y2', 'num'), C(6, 'Lab type', 'sel', { opts: ROOMT }), C(8, 'Programme', 'sel', { opts: PROG }), C(7, 'Note', 'text', { w: 200 })] },
    '6_BILIK': { title: 'Rooms', help: 'Labs and special rooms that can only hold one class at a time.',
      cols: [C(0, 'Room', 'text', { w: 160, key: 1 }), C(1, 'Type', 'sel', { opts: ROOMT }), C(2, 'Capacity', 'num'), C(3, 'Note', 'text', { w: 240 })] },
    '7_AGIHAN': { title: 'Assignments T1', help: 'One row = one teaching group. Combine classes with "/" (S25A/S25B). Leave overrides empty to use the Subjects tab. Same Block code = taught at the same time (student options).', agihan: 1 },
    '7_AGIHAN_T2': { title: 'Assignments T2', help: 'Assignments for T2 weeks. Same format as T1. If this tab is empty, T2 uses the T1 assignments.', agihan: 1 },
    '8_SLOT_TETAP': { title: 'Fixed slots T1', help: 'Assembly, IAF, CCA, remedial, meetings. Classes: SEMUA = every class of that year, TIADA = teachers only. Teachers: SEMUA or names separated by "/".', slot: 1 },
    '8_SLOT_TETAP_T2': { title: 'Fixed slots T2', help: 'Fixed slots for T2 weeks.', slot: 1 }
  };
  const AGI = [C(0, 'Class(es)', 'list', { list: 'classes', w: 120, key: 1 }), C(1, 'Year', 'sel', { opts: YR }), C(2, 'Subject', 'list', { list: 'subjects', w: 100 }), C(3, 'Teacher 1', 'list', { list: 'teachers', w: 120 }), C(4, 'Teacher 2', 'list', { list: 'teachers', w: 120 }), C(5, 'Theory override', 'num'), C(6, 'Lab override', 'num'), C(7, 'Room', 'list', { list: 'rooms', w: 120 }), C(11, 'Block', 'text', { w: 56 }), C(8, 'Note', 'text', { w: 200 })];
  const SLOT = [C(0, 'Activity', 'text', { w: 160, key: 1 }), C(1, 'Year', 'sel', { opts: ['Y1', 'Y2', 'Y1 & Y2'] }), C(2, 'Classes', 'text', { w: 140, ph: 'SEMUA / TIADA / S25A/S25B' }), C(3, 'Teachers', 'text', { w: 160, ph: 'SEMUA / names' }), C(4, 'Day', 'sel', { opts: DAY }), C(5, 'Start', 'time'), C(6, 'End', 'time'), C(7, 'Room', 'list', { list: 'rooms', w: 110 }), C(9, 'Programme', 'sel', { opts: ['IB', 'FET', 'SEMUA'] }), C(8, 'Note', 'text', { w: 200 })];
  for (const k in TABS) { if (TABS[k].agihan) TABS[k].cols = AGI; if (TABS[k].slot) TABS[k].cols = SLOT; }
  const HEAD_MS = {
    '0_PUSINGAN': ['Perkara', 'Tarikh', 'Hingga', 'Catatan'],
    '7_AGIHAN_T2': ['Kelas', 'Tahun', 'Subjek', 'Guru 1', 'Guru 2 (team teaching)', 'Override period teori', 'Override period lab', 'Bilik khusus (jika ada)', 'Catatan', '', '', 'Blok selari'],
    '8_SLOT_TETAP_T2': ['Aktiviti', 'Tahun', 'Kelas terlibat', 'Guru terlibat', 'Hari', 'Masa mula', 'Masa tamat', 'Bilik', 'Catatan', 'Program']
  };
  const ORDER = ['ROT', '2_TETAPAN', '1_WAKTU', '4_KELAS', '3_GURU', '5_SUBJEK', '6_BILIK', '7_AGIHAN', '7_AGIHAN_T2', '8_SLOT_TETAP', '8_SLOT_TETAP_T2'];
  const NAMES = { ROT: 'T1/T2 rotation' };

  const nonEmpty = (row, cols) => cols.some(c => String(row[c.i] ?? '').trim() !== '');
  const toISO = s => { const m = String(s || '').match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/); return m ? `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}` : ''; };
  const toDMY = s => { const m = String(s || '').match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? `${m[3]}/${m[2]}/${m[1]}` : ''; };

  /* ---------- pengurus ---------- */
  function Settings(host, api) {
    // api: {raw(), markDirty(tab), dirty() → Set, lists() → {classes,subjects,teachers,rooms}, weekType(rot,date), parseRot(rows)}
    let tab = 'ROT', q = '';
    function rowsOf(name) {
      const raw = api.raw(); raw[name] = raw[name] || [];
      const spec = TABS[name];
      if (spec && !spec.fixedRows && !raw[name].__compact) { raw[name] = raw[name].filter(r => nonEmpty(r, spec.cols)); Object.defineProperty(raw[name], '__compact', { value: true }); }
      return raw[name];
    }
    function inputHTML(c, v, r) {
      const val = esc(v ?? ''), a = `data-r="${r}" data-c="${c.i}" aria-label="${esc(c.label)}"`;
      const st = c.w ? ` style="width:${c.w}px"` : '';
      if (c.type === 'ro') return `<span class="ro"${st}>${val}</span>`;
      if (c.type === 'sel') { const o = c.opts.includes(v) || !v ? c.opts : [v, ...c.opts]; return `<select ${a}><option value=""></option>${o.map(x => `<option${x === v ? ' selected' : ''}>${esc(x)}</option>`).join('')}</select>`; }
      if (c.type === 'time') return `<input ${a} type="time" step="300" value="${val}">`;
      if (c.type === 'num') return `<input ${a} inputmode="numeric" value="${val}" style="width:64px">`;
      return `<input ${a}${c.list ? ` list="dl-${c.list}"` : ''}${c.ph ? ` placeholder="${esc(c.ph)}"` : ''} value="${val}"${st}>`;
    }
    function datalists() {
      const L = api.lists();
      return Object.entries(L).map(([k, arr]) => `<datalist id="dl-${k}">${arr.map(x => `<option value="${esc(x)}">`).join('')}</datalist>`).join('');
    }
    function tableHTML(name) {
      const spec = TABS[name], rows = rowsOf(name), ql = q.toLowerCase();
      let h = `<div class="st-help">${esc(spec.help)}</div><div class="st-tools">${spec.fixedRows ? '' : `<label class="search"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg><input type="search" data-sq placeholder="Filter rows…" value="${esc(q)}"></label>`}<span class="st-count">${rows.length} rows</span>${spec.fixedRows ? '' : '<button class="btn" type="button" data-add>+ Add row</button>'}</div>`;
      h += `<div class="st-wrap"><table class="st-tbl"><thead><tr><th class="st-n">#</th>${spec.cols.map(c => `<th>${esc(c.label)}</th>`).join('')}${spec.fixedRows ? '' : '<th></th>'}</tr></thead><tbody>`;
      rows.forEach((row, r) => {
        if (ql && !row.join(' ').toLowerCase().includes(ql)) return;
        h += `<tr><td class="st-n">${r + 1}</td>${spec.cols.map(c => `<td>${inputHTML(c, row[c.i], r)}</td>`).join('')}${spec.fixedRows ? '' : `<td><button class="st-del" type="button" data-del="${r}" aria-label="Delete row">✕</button></td>`}</tr>`;
      });
      return h + '</tbody></table></div>';
    }
    function rotHTML() {
      const raw = api.raw(), rows = raw['0_PUSINGAN'] || [], rot = api.parseRot(rows);
      const breaks = rot.breaks;
      let h = `<div class="st-help">T1 and T2 alternate every week from the first T1 Monday. The rotation pauses during the breaks below and carries on afterwards.</div>
        <div class="kpis"><div class="card"><h3>First T1 week</h3><div class="cs">Monday the rotation starts</div><input type="date" data-rstart value="${esc(rot.start || '')}" class="st-date"></div>
        <div class="card"><h3>Next 10 weeks</h3><div class="cs">Preview with the dates on this page</div><div class="st-prev">${preview(rot)}</div></div></div>
        <div class="sec-h"><h2>Breaks (rotation paused)</h2><button class="btn" type="button" data-badd>+ Add break</button></div>
        <div class="st-wrap"><table class="st-tbl"><thead><tr><th>Name</th><th>From</th><th>To</th><th></th></tr></thead><tbody>`;
      if (!breaks.length) h += '<tr><td colspan="4" class="st-empty">No breaks yet — add the mid-term break dates.</td></tr>';
      breaks.forEach((b, i) => { h += `<tr><td><input data-bn="${i}" value="${esc(b.name)}" style="width:240px"></td><td><input type="date" data-bf="${i}" value="${esc(b.from)}" class="st-date"></td><td><input type="date" data-bt="${i}" value="${esc(b.to)}" class="st-date"></td><td><button class="st-del" type="button" data-bdel="${i}" aria-label="Delete break">✕</button></td></tr>`; });
      return h + '</tbody></table></div>';
    }
    function preview(rot) {
      const m0 = new Date(); m0.setDate(m0.getDate() - (m0.getDay() + 6) % 7);
      const ref = rot.start ? new Date(rot.start + 'T00:00') : null;
      const start = ref && ref > m0 ? ref : m0;
      return [...Array(10)].map((_, i) => { const m = new Date(start); m.setDate(m.getDate() + 7 * i); const r = api.weekType({ start: rot.start || null, breaks: rot.breaks.filter(b => b.from && b.to) }, m);
        return `<span>${m.toLocaleDateString('en-MY', { day: 'numeric', month: 'short' })} ${r === null ? '<i class="tag">—</i>' : r.break ? `<i class="wk brk">${esc(r.break)}</i>` : `<i class="wk ${r.toLowerCase()}">${r}</i>`}</span>`; }).join('');
    }
    function writeRot(rot) {
      const rows = [['Minggu T1 pertama (Isnin)', toDMY(rot.start), '', ''], ['', '', '', ''], ['Cuti (pusingan berhenti)', 'Dari', 'Hingga', 'Catatan']];
      rot.breaks.forEach(b => rows.push([b.name || 'Cuti', toDMY(b.from), toDMY(b.to), '']));
      api.raw()['0_PUSINGAN'] = rows; api.markDirty('0_PUSINGAN');
    }
    function render() {
      const dirty = api.dirty();
      let h = `<div class="st-tabs">${ORDER.map(k => `<button type="button" class="st-tab" data-stab="${k}" aria-pressed="${k === tab}">${esc(NAMES[k] || TABS[k].title)}${dirty.has(k === 'ROT' ? '0_PUSINGAN' : k) ? '<i class="st-dot"></i>' : ''}</button>`).join('')}</div>`;
      h += datalists();
      h += tab === 'ROT' ? rotHTML() : tableHTML(tab);
      host.innerHTML = h;
    }
    host.addEventListener('input', e => {
      const t = e.target;
      if (t.matches('[data-sq]')) { q = t.value; const pos = t.selectionStart; render(); const n = host.querySelector('[data-sq]'); n.focus(); n.setSelectionRange(pos, pos); return; }
      if (t.matches('[data-r]')) { const rows = rowsOf(tab), r = +t.dataset.r, c = +t.dataset.c; while (rows[r].length <= c) rows[r].push(''); rows[r][c] = t.value; api.markDirty(tab); api.onChange(); return; }
      if (t.matches('[data-rstart],[data-bn],[data-bf],[data-bt]')) {
        const rot = api.parseRot(api.raw()['0_PUSINGAN'] || []);
        if (t.matches('[data-rstart]')) rot.start = t.value;
        const i = +(t.dataset.bn ?? t.dataset.bf ?? t.dataset.bt);
        if (t.matches('[data-bn]')) rot.breaks[i].name = t.value;
        if (t.matches('[data-bf]')) rot.breaks[i].from = t.value;
        if (t.matches('[data-bt]')) rot.breaks[i].to = t.value;
        writeRot(rot); api.onChange();
        if (!t.matches('[data-bn]')) { const p = host.querySelector('.st-prev'); if (p) p.innerHTML = preview(api.parseRot(api.raw()['0_PUSINGAN'])); }
      }
    });
    host.addEventListener('change', e => { if (e.target.matches('[data-rstart]') && e.target.value) { const d = new Date(e.target.value + 'T00:00'); if (d.getDay() !== 1) api.toast('Tip: the first T1 week should start on a Monday'); } });
    host.addEventListener('click', e => {
      const t = e.target;
      const sb = t.closest('[data-stab]'); if (sb) { tab = sb.dataset.stab; q = ''; render(); return; }
      if (t.closest('[data-add]')) { const rows = rowsOf(tab); const row = Array(13).fill(''); if (TABS[tab].agihan || TABS[tab].slot) row[9] = TABS[tab].slot ? 'IB' : ''; rows.push(row); api.markDirty(tab); q = ''; render(); const last = host.querySelectorAll('tbody tr'); const inp = last[last.length - 1] && last[last.length - 1].querySelector('input,select'); inp && inp.focus(); return; }
      const d = t.closest('[data-del]'); if (d) { const rows = rowsOf(tab), r = +d.dataset.del; rows.splice(r, 1); api.markDirty(tab); api.onChange(); render(); api.toast('Row deleted — Apply or Save to keep the change'); return; }
      if (t.closest('[data-badd]')) { const rot = api.parseRot(api.raw()['0_PUSINGAN'] || []); rot.breaks.push({ name: 'Mid-term break', from: '', to: '' }); writeRot(rot); render(); return; }
      const bd = t.closest('[data-bdel]'); if (bd) { const rot = api.parseRot(api.raw()['0_PUSINGAN'] || []); rot.breaks.splice(+bd.dataset.bdel, 1); writeRot(rot); api.onChange(); render(); return; }
    });
    return { render, headers: n => HEAD_MS[n] || null };
  }

  /* parseRotation yang juga menyimpan cuti yang belum lengkap (untuk borang) */
  function parseRotForm(rows) {
    const out = { start: '', breaks: [] };
    (rows || []).forEach((r, i) => {
      if (!r) return;
      if (i === 0) { out.start = toISO(r[1]) || (String(r[1] || '').match(/^\d{4}-\d{2}-\d{2}/) || [''])[0]; return; }
      if (i >= 3 && (String(r[0] || '').trim() || r[1] || r[2])) out.breaks.push({ name: String(r[0] || '').trim(), from: toISO(r[1]), to: toISO(r[2]) });
    });
    return out;
  }
  root.KMBS = { Settings, TABS, parseRotForm };
})(typeof self !== 'undefined' ? self : this);
