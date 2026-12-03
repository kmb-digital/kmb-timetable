/* Jadual Waktu KMB — Settings: sunting semua tab data terus dalam app admin */
(function (root) {
  'use strict';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // nilai disimpan dalam Sheet (BM) → label dipaparkan (English)
  const PROG = ['IB', 'FET'], YR = ['Y1', 'Y2'];
  const DAY = [['ISNIN-KHAMIS', 'Mon–Thu'], ['ISNIN', 'Monday'], ['SELASA', 'Tuesday'], ['RABU', 'Wednesday'], ['KHAMIS', 'Thursday'], ['JUMAAT', 'Friday']];
  const TYPE = [['KELAS', 'Class'], ['REHAT', 'Break'], ['REMEDIAL', 'Remedial'], ['AKTIVITI', 'Activity'], ['SOLAT', 'Prayer'], ['LAIN', 'Other']];
  const ROOMT = [['LAB BIO', 'Biology lab'], ['LAB KIMIA', 'Chemistry lab'], ['LAB FIZIK', 'Physics lab'], ['LAB ESS', 'ESS lab'], ['LAB KOMPUTER', 'Computer lab'], ['BILIK BAHASA', 'Language room'], ['DEWAN KULIAH', 'Lecture hall'], ['BILIK KELAS', 'Classroom']];
  const PROG3 = [['IB', 'IB'], ['FET', 'FET'], ['SEMUA', 'All']];
  const YRS = [['Y1', 'Y1'], ['Y2', 'Y2'], ['Y1 & Y2', 'Y1 & Y2']];
  // teks bebas: papar dalam English, enjin terima kedua-dua
  const TXT = { SEMUA: 'ALL', TIADA: 'NONE', ISNIN: 'MONDAY', SELASA: 'TUESDAY', RABU: 'WEDNESDAY', KHAMIS: 'THURSDAY', JUMAAT: 'FRIDAY', YA: 'Yes', TIDAK: 'No' };
  const showTxt = v => String(v ?? '').split(/(\s*\/\s*|\s*,\s*)/).map(p => TXT[p.trim().toUpperCase()] || p).join('');
  const GEN_Q = ['Generate the timetable for which programme/year?', 'Year 1 class codes (batch)', 'Year 2 class codes (batch)', 'Max periods of the same subject per day for one class',
    'Can theory periods be double (2 in a row)?', 'Must lab periods be double (2 in a row)?', 'Default max teaching hours per teacher per day', 'Max consecutive teaching minutes without a break',
    'Avoid the same subject on consecutive days?', 'Afternoon slots: generate remedials too, or locked only?', 'Friday: what time does the morning session end?', 'Friday: any fixed activities (e.g. assembly)?',
    'Any assembly / morning activity on other days?', 'Who will use this web app?', 'Outputs needed', 'FET class codes (batch)', 'FET bell times confirmed?', 'Teachers teaching IB & FET: arrange by time blocks?'];
  const GEN_N = ['Recommended together, since teachers teach more than one programme/year', 'e.g. S26, A26', 'e.g. S25, A25', 'e.g. 2', 'Yes / No', 'Yes / No',
    'In HOURS (e.g. 5) — IB periods are 50 min, FET 60 min. Per-teacher limits go in Teachers', 'e.g. 150 = 3 IB periods, or 2 FET periods + 30 min', 'e.g. spread evenly Monday–Friday', '',
    'For Friday prayers', 'Add them in Fixed slots too', 'Day & time', 'Decides login needs', 'Everything can be exported to PDF/Excel', 'FET starts January 2027',
    'If not, the draft FET bells are used (break 11:00–11:30)', 'e.g. FET before 11:00, IB after 11:00 — fewer wasted slots'];
  const C = (i, label, type, extra) => Object.assign({ i, label, type: type || 'text' }, extra || {});

  /* tab → lajur yang disunting (i = indeks lajur dalam Sheet, 0 = A) */
  const TABS = {
    '1_WAKTU': { title: 'Bells', help: 'Bell times per programme and year (24-hour HH:MM). Use Mon–Thu for Monday to Thursday and Friday for Friday. Only Class rows get lessons.',
      cols: [C(0, 'Programme', 'sel', { opts: PROG }), C(1, 'Day', 'sel', { opts: DAY }), C(2, 'Year', 'sel', { opts: YR }), C(3, 'Code', 'text', { w: 70 }), C(4, 'Start', 'time'), C(5, 'End', 'time'), C(6, 'Type', 'sel', { opts: TYPE }), C(7, 'Note', 'text', { w: 220 })] },
    '2_TETAPAN': { title: 'General', fixedRows: true, help: 'General rules for the generator. Only the Answer column is used.',
      cols: [C(0, 'No', 'ro', { w: 40 }), C(1, 'Question', 'gq', { w: 380 }), C(2, 'Answer', 'text', { w: 200 }), C(3, 'Note', 'gn', { w: 320 })] },
    '3_GURU': { title: 'Teachers', help: 'Blocked times apply every day (24-hour HH:MM). Use Unavailable days for whole days (e.g. FRIDAY). For a block on one day only, add a fixed slot with Classes = NONE.',
      cols: [C(1, 'Short name', 'text', { w: 130, key: 1 }), C(2, 'Full name', 'text', { w: 220 }), C(3, 'Subjects / unit', 'text', { w: 150 }), C(4, 'Blocked from', 'time'), C(5, 'to', 'time'), C(6, 'Blocked from (2)', 'time'), C(7, 'to (2)', 'time'), C(8, 'Blocked from (3)', 'time'), C(9, 'to (3)', 'time'), C(10, 'Unavailable days', 'text', { w: 130, ph: 'FRIDAY' }), C(11, 'Max hrs/day', 'num'), C(12, 'Note', 'text', { w: 180 })] },
    '4_KELAS': { title: 'Classes', help: 'Programme decides which bell schedule the class follows.',
      cols: [C(0, 'Class', 'text', { w: 90, key: 1 }), C(1, 'Programme', 'sel', { opts: PROG }), C(2, 'Year', 'sel', { opts: YR }), C(3, 'Stream', 'text', { w: 130 }), C(4, 'Home room', 'list', { list: 'rooms', w: 110 }), C(5, 'Form teacher', 'list', { list: 'teachers', w: 130 }), C(6, 'Note', 'text', { w: 200 })] },
    '5_SUBJEK': { title: 'Subjects', help: 'Periods per week. Lab periods are scheduled as double periods.',
      cols: [C(0, 'Code', 'text', { w: 100, key: 1 }), C(1, 'Full name', 'text', { w: 220 }), C(2, 'Theory Y1', 'num'), C(3, 'Lab Y1', 'num'), C(4, 'Theory Y2', 'num'), C(5, 'Lab Y2', 'num'), C(6, 'Lab type', 'sel', { opts: ROOMT }), C(8, 'Programme', 'sel', { opts: PROG }), C(7, 'Note', 'text', { w: 200 })] },
    '6_BILIK': { title: 'Rooms', help: 'Labs and special rooms that can only hold one class at a time.',
      cols: [C(0, 'Room', 'text', { w: 160, key: 1 }), C(1, 'Type', 'sel', { opts: ROOMT }), C(2, 'Capacity', 'num'), C(3, 'Note', 'text', { w: 240 })] },
    '7_AGIHAN': { title: 'Assignments T1', help: 'One row = one teaching group. Combine classes with "/" (S25A/S25B). Leave overrides empty to use the Subjects tab. Same Block code = taught at the same time (student options).', agihan: 1 },
    '7_AGIHAN_T2': { title: 'Assignments T2', help: 'Assignments for T2 weeks. Same format as T1. If this tab is empty, T2 uses the T1 assignments.', agihan: 1 },
    '8_SLOT_TETAP': { title: 'Fixed slots T1', help: 'Assembly, IAF, CCA, remedial, meetings. Classes: ALL = every class of that year, NONE = teachers only. Teachers: ALL or names separated by "/".', slot: 1 },
    '8_SLOT_TETAP_T2': { title: 'Fixed slots T2', help: 'Fixed slots for T2 weeks.', slot: 1 }
  };
  const AGI = [C(0, 'Class(es)', 'list', { list: 'classes', w: 120, key: 1 }), C(1, 'Year', 'sel', { opts: YR }), C(2, 'Subject', 'list', { list: 'subjects', w: 100 }), C(3, 'Teacher 1', 'list', { list: 'teachers', w: 120 }), C(4, 'Teacher 2', 'list', { list: 'teachers', w: 120 }), C(5, 'Theory override', 'num'), C(6, 'Lab override', 'num'), C(7, 'Room', 'list', { list: 'rooms', w: 120 }), C(11, 'Block', 'text', { w: 56 }), C(8, 'Note', 'text', { w: 200 })];
  const SLOT = [C(0, 'Activity', 'text', { w: 160, key: 1 }), C(1, 'Year', 'sel', { opts: YRS }), C(2, 'Classes', 'text', { w: 140, ph: 'ALL / NONE / S25A/S25B' }), C(3, 'Teachers', 'text', { w: 160, ph: 'ALL / names' }), C(4, 'Day', 'sel', { opts: DAY }), C(5, 'Start', 'time'), C(6, 'End', 'time'), C(7, 'Room', 'list', { list: 'rooms', w: 110 }), C(9, 'Programme', 'sel', { opts: PROG3 }), C(8, 'Note', 'text', { w: 200 })];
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
    let name0 = '';
    function inputHTML(c, v, r) {
      const val = esc(v ?? ''), a = `data-r="${r}" data-c="${c.i}" aria-label="${esc(c.label)}"`;
      const st = c.w ? ` style="width:${c.w}px"` : '';
      if (c.type === 'ro') return `<span class="ro"${st}>${val}</span>`;
      if (c.type === 'gq') return `<span class="ro"${st}>${esc(GEN_Q[r] || v || '')}</span>`;
      if (c.type === 'gn') return `<span class="ro"${st}>${esc(GEN_N[r] != null ? GEN_N[r] : v || '')}</span>`;
      if (c.type === 'sel') { const opts = c.opts.map(x => Array.isArray(x) ? x : [x, x]); const cur = String(v ?? '').toUpperCase();
        let found = false; const html = opts.map(([val2, lab]) => { const on = val2.toUpperCase() === cur || lab.toUpperCase() === cur; if (on) found = true; return `<option value="${esc(val2)}"${on ? ' selected' : ''}>${esc(lab)}</option>`; }).join('');
        return `<select ${a}><option value=""></option>${!found && v ? `<option selected value="${val}">${val}</option>` : ''}${html}</select>`; }
      if (c.type === 'time') return `<input ${a} data-time inputmode="numeric" placeholder="HH:MM" maxlength="5" value="${val}" style="width:76px">`;
      if (c.type === 'num') return `<input ${a} inputmode="numeric" value="${val}" style="width:64px">`;
      const shown = (name0 === '2_TETAPAN' || c.ph) ? esc(showTxt(v)) : val;
      return `<input ${a}${c.list ? ` list="dl-${c.list}"` : ''}${c.ph ? ` placeholder="${esc(c.ph)}"` : ''} value="${shown}"${st}>`;
    }
    function datalists() {
      const L = api.lists();
      return Object.entries(L).map(([k, arr]) => `<datalist id="dl-${k}">${arr.map(x => `<option value="${esc(x)}">`).join('')}</datalist>`).join('');
    }
    function tableHTML(name) {
      const spec = TABS[name], rows = rowsOf(name), ql = q.toLowerCase(); name0 = name;
      let h = `<div class="st-help">${esc(spec.help)}</div><div class="st-tools">${spec.fixedRows ? '' : `<label class="search"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg><input type="search" data-sq placeholder="Filter rows…" value="${esc(q)}"></label>`}<span class="st-count">${rows.length} rows</span>${spec.fixedRows ? '' : '<button class="btn" type="button" data-add>+ Add row</button>'}</div>`;
      if (name === '6_BILIK') {
        const names = [...new Set(rows.map(r => String(r[0] || '').trim()).filter(Boolean))];
        const known = new Set(names.map(n => n.toUpperCase())), orphan = new Set(), raw = api.raw();
        const scan = (tn, col) => (raw[tn] || []).forEach(r => { const v = String(r[col] || '').trim(); if (v && !known.has(v.toUpperCase())) orphan.add(v); });
        ['7_AGIHAN', '7_AGIHAN_T2', '8_SLOT_TETAP', '8_SLOT_TETAP_T2'].forEach(tn => scan(tn, 7)); scan('4_KELAS', 4);
        const o = names.map(n => `<option value="${esc(n)}">${esc(n)}</option>`).join('') +
          (orphan.size ? `<optgroup label="Used but not in this list">${[...orphan].sort().map(n => `<option value="${esc(n)}">${esc(n)} ⚠</option>`).join('')}</optgroup>` : '');
        h += `<div class="st-merge"><b>Merge or rename a room</b><span>Moves every assignment, fixed slot and home room from one room to another, then removes the old room.</span>
          <label>Replace <select data-mfrom><option value="">choose room…</option>${o}</select></label>
          <label>with <input data-mto list="dl-rooms" placeholder="room name" style="width:160px"></label>
          <button class="btn navy" type="button" data-merge>Merge</button></div>`;
      }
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
      const rows = [['First T1 week (Monday)', toDMY(rot.start), '', ''], ['', '', '', ''], ['Break (rotation paused)', 'From', 'To', 'Note']];
      rot.breaks.forEach(b => rows.push([b.name || 'Break', toDMY(b.from), toDMY(b.to), '']));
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
    const normTime = v => { const d = String(v).replace(/\D/g, ''); if (!d) return ''; let h, m;
      if (/:/.test(v)) { [h, m] = String(v).split(':'); } else if (d.length <= 2) { h = d; m = '0'; } else { h = d.slice(0, d.length - 2); m = d.slice(-2); }
      h = +h; m = +m; if (isNaN(h) || isNaN(m) || h > 23 || m > 59) return null; return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0'); };
    host.addEventListener('change', e => {
      if (e.target.matches('[data-time]')) { const n = normTime(e.target.value); if (n === null) { e.target.classList.add('bad'); api.toast('Use 24-hour time, e.g. 08:00 or 13:30'); return; }
        e.target.classList.remove('bad'); e.target.value = n; const rows = rowsOf(tab); rows[+e.target.dataset.r][+e.target.dataset.c] = n; api.markDirty(tab); api.onChange(); return; }
    });
    host.addEventListener('change', e => { if (e.target.matches('[data-rstart]') && e.target.value) { const d = new Date(e.target.value + 'T00:00'); if (d.getDay() !== 1) api.toast('Tip: the first T1 week should start on a Monday'); } });
    host.addEventListener('click', e => {
      const t = e.target;
      if (t.closest('[data-merge]')) {
        const from = host.querySelector('[data-mfrom]').value.trim(), to = host.querySelector('[data-mto]').value.trim();
        if (!from || !to) return api.toast('Choose the room to replace and type the new name');
        if (from.toUpperCase() === to.toUpperCase()) return api.toast('Pick two different rooms');
        const raw = api.raw(); let n = 0;
        const fix = (tabName, col) => { for (const r of raw[tabName] || []) if (String(r[col] || '').trim().toUpperCase() === from.toUpperCase()) { r[col] = to; n++; api.markDirty(tabName); } };
        ['7_AGIHAN', '7_AGIHAN_T2', '8_SLOT_TETAP', '8_SLOT_TETAP_T2'].forEach(tn => fix(tn, 7)); fix('4_KELAS', 4);
        const rooms = rowsOf('6_BILIK'), has = rooms.some(r => String(r[0] || '').trim().toUpperCase() === to.toUpperCase());
        const i = rooms.findIndex(r => String(r[0] || '').trim().toUpperCase() === from.toUpperCase());
        if (i >= 0) { if (has) rooms.splice(i, 1); else rooms[i][0] = to; }
        api.markDirty('6_BILIK'); api.onChange(); render();
        api.toast(`${from} → ${to}: ${n} row${n === 1 ? '' : 's'} updated${has ? ', old room removed' : ', room renamed'}. Apply or Save to keep it.`);
        return;
      }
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
  /* Tukar catatan template (BM) kepada English dalam data. Pulangkan senarai tab yang berubah. */
  const NOTE_EN = [
    [/^Ikut jadual 2023 — sahkan masa & jenis slot petang$/, 'From the 2023 timetable — confirm afternoon slot times & types'],
    [/^aSc tulis 4:30–5:30 \(bertindih PTG3\) — sahkan$/, 'aSc shows 4:30–5:30 (overlaps PTG3) — confirm'],
    [/^Ikut aSc T1 24 Ogos 2026 \(grid sama Isnin–Khamis\) — sahkan masa sebenar Jumaat$/, 'From aSc T1 24 Aug 2026 (same grid as Mon–Thu) — confirm actual Friday times'],
    [/^DRAF — program FET mula Jan 2027\. Sahkan masa sebenar\.$/, 'DRAFT — FET starts Jan 2027. Confirm the actual times.'],
    [/^Isi period Jumaat FET di sini \(padam baris yang tak perlu\)$/, 'Enter FET Friday periods here (delete unused rows)'],
    [/^Tidak boleh (\d\d:\d\d–\d\d:\d\d)$/, 'Unavailable $1'],
    [/^Contoh — padam \(isi kelas FET Januari 2027\)$/, 'Example — delete (add the FET classes for January 2027)'],
    [/^Bilangan period = nilai paling biasa dalam aSc T1 24 Ogos 2026$/, 'Periods = most common value in aSc T1 24 Aug 2026'],
    [/^FET Sem 1 — isi bilangan period \(period 60 min\); PI 1 & PM 1 diajar serentak — guna Blok selari dalam 7_AGIHAN$/, 'FET Sem 1 — enter periods per week (60-min periods); PI 1 & PM 1 run at the same time — give them the same Block code in Assignments'],
    [/^FET Sem 1 — isi bilangan period \(period 60 min\)$/, 'FET Sem 1 — enter periods per week (60-min periods)'],
    [/^Senarai bilik yang muncul dalam aSc T1 24 Ogos 2026\. Tambah bilik kelas biasa jika perlu\.$/, 'Rooms that appear in aSc T1 24 Aug 2026. Add ordinary classrooms if needed.'],
    [/^Guru tambahan:/, 'Extra teachers:'],
    [/^Contoh — padam$/, 'Example — delete'],
    [/^Diekstrak daripada aSc T1 24 Ogos 2026$/, 'Extracted from aSc T1 24 Aug 2026'],
    [/^Dari jadual T1 2026 — sahkan untuk Januari 2027$/, 'From the 2026 T1 timetable — confirm for January 2027'],
    [/^Dari jadual T2 20 Julai 2026 — sahkan untuk 2027$/, 'From the T2 timetable of 20 Jul 2026 — confirm for 2027'],
    [/^Isi tarikh dari takwim 2027$/, 'Enter the dates from the 2027 calendar'],
    [/^Isnin 4 Januari 2027 = T1$/, 'Monday 4 January 2027 = T1']
  ];
  const NOTE_COL = { '1_WAKTU': 7, '3_GURU': 12, '4_KELAS': 6, '5_SUBJEK': 7, '6_BILIK': 3, '7_AGIHAN': 8, '7_AGIHAN_T2': 8, '8_SLOT_TETAP': 8, '8_SLOT_TETAP_T2': 8 };
  function englishify(raw) {
    const changed = new Set();
    for (const [t, c] of Object.entries(NOTE_COL)) for (const r of raw[t] || []) {
      const v = String(r[c] ?? ''); let n = v;
      for (const [re, en] of NOTE_EN) if (re.test(n)) { n = n.replace(re, en); break; }
      if (n !== v) { r[c] = n; changed.add(t); }
    }
    for (const r of raw['1_WAKTU'] || []) if (String(r[3]).trim().toUpperCase() === 'REHAT') { r[3] = 'BREAK'; changed.add('1_WAKTU'); }
    const P = raw['0_PUSINGAN'];
    if (P && P.length && /minggu|cuti/i.test(P.map(r => r[0]).join(' '))) {
      const rot = parseRotForm(P);
      rot.breaks = rot.breaks.map(b => ({ ...b, name: b.name.replace(/^Cuti pertengahan penggal/i, 'Mid-term break').replace(/^Cuti/i, 'Break') }));
      const rows = [['First T1 week (Monday)', toDMY(rot.start), '', ''], ['', '', '', ''], ['Break (rotation paused)', 'From', 'To', 'Note']];
      rot.breaks.forEach(b => rows.push([b.name, toDMY(b.from), toDMY(b.to), '']));
      raw['0_PUSINGAN'] = rows; changed.add('0_PUSINGAN');
    }
    return [...changed];
  }
  root.KMBS = { Settings, TABS, parseRotForm, englishify };
})(typeof self !== 'undefined' ? self : this);
