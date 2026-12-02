/* Penjana Jadual KMB — teras: baca template Excel + enjin jana jadual (masa sebenar).
   Dipakai oleh halaman (window.KMBJ), Web Worker (self) dan Node (module.exports). */
(function (root) {
  'use strict';
  const DAYS = ['ISNIN', 'SELASA', 'RABU', 'KHAMIS', 'JUMAAT'];
  const T0 = 7 * 60, TICK = 10, TPD = 66; // 07:00–18:00 dalam blok 10 minit

  const S = v => (v == null ? '' : String(v).trim());
  const U = v => S(v).toUpperCase();
  const num = v => { if (v == null || v === '') return null; const n = Number(v); return isFinite(n) ? n : null; };
  function toMin(v) {
    if (v == null || v === '') return null;
    if (typeof v === 'number') return v >= 0 && v < 1 ? Math.round(v * 1440) : null;
    if (v instanceof Date) return v.getHours() * 60 + v.getMinutes();
    const m = String(v).trim().match(/^(\d{1,2})[:.](\d{2})/);
    return m ? +m[1] * 60 + +m[2] : null;
  }
  const fmt = m => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
  const split = v => S(v).split(/\s*[\/,;]\s*/).map(x => x.trim()).filter(Boolean);
  function dayList(h) {
    h = U(h).replace(/\s+/g, '');
    if (!h) return [];
    if (h === 'ISNIN-KHAMIS') return [0, 1, 2, 3];
    if (h === 'SETIAPHARI' || h === 'SEMUA' || h === 'ISNIN-JUMAAT') return [0, 1, 2, 3, 4];
    return split(h).map(x => DAYS.indexOf(x)).filter(i => i >= 0);
  }

  /* ---------------- baca template ---------------- */
  function parseWorkbook(wb, XLSX) {
    return parseRows(name => {
      const ws = wb.Sheets[name];
      return ws ? XLSX.utils.sheet_to_json(ws, { header: 1, raw: true, defval: null }).slice(4) : [];
    });
  }
  // sheets: {namaTab: [[...baris 5], ...]} — cth daripada Apps Script getDisplayValues()
  function parseSheets(sheets) { return parseRows(name => (sheets[name] || []).map(r => r.map(v => (v === '' ? null : v)))); }
  function parseRows(rows) {
    const warn = [];
    const isExample = note => /contoh/i.test(note) && /padam/i.test(note);

    // 1_WAKTU → jadual loceng
    const generic = {}, specific = {};
    for (const r of rows('1_WAKTU')) {
      const prog = U(r[0]) || 'IB', yr = U(r[2]), s = toMin(r[4]), e = toMin(r[5]);
      const days = dayList(r[1]);
      if (!yr || s == null || e == null || !days.length) continue;
      const key = prog + '|' + yr, bag = U(r[1]) === 'ISNIN-KHAMIS' ? generic : specific;
      for (const d of days) ((bag[key] = bag[key] || {})[d] = bag[key][d] || []).push({ code: S(r[3]), s, e, type: U(r[6]) || 'KELAS' });
    }
    const bells = {};
    for (const key of new Set([...Object.keys(generic), ...Object.keys(specific)])) {
      bells[key] = [0, 1, 2, 3, 4].map(d => ((specific[key] || {})[d] || (generic[key] || {})[d] || []).sort((a, b) => a.s - b.s));
    }

    // 2_TETAPAN
    const t = rows('2_TETAPAN'), ans = i => (t[i] ? t[i][2] : null);
    const settings = {
      maxSubjDay: num(ans(3)) || 2,
      theoryDouble: !/^tidak/i.test(S(ans(4))),
      labDouble: !/^tidak/i.test(S(ans(5))),
      maxHoursDay: num(ans(6)),
      maxConsec: num(ans(7)) || 150,
    };

    // 3_GURU
    const teachers = {};
    for (const r of rows('3_GURU')) {
      const name = S(r[1]); if (!name) continue;
      const restr = [];
      for (const [a, b] of [[4, 5], [6, 7], [8, 9]]) {
        const s = toMin(r[a]), e = toMin(r[b]);
        if (s != null && e != null && e > s) restr.push([s, e]);
        else if (s != null || e != null) warn.push(`3_GURU: incomplete blocked time range for ${name}`);
      }
      teachers[name] = { name, full: S(r[2]), subj: S(r[3]), restr, noDays: dayList(r[10]), maxHours: num(r[11]), note: S(r[12]) };
    }
    // 4_KELAS
    const classes = {};
    for (const r of rows('4_KELAS')) {
      const code = S(r[0]); if (!code || isExample(S(r[6]))) continue;
      classes[code] = { code, prog: U(r[1]) || 'IB', yr: U(r[2]), stream: S(r[3]), room: S(r[4]) };
      if (!bells[classes[code].prog + '|' + classes[code].yr]) warn.push(`Class ${code}: no bell schedule for ${classes[code].prog} ${classes[code].yr} in 1_WAKTU`);
    }
    // 5_SUBJEK
    const subjects = {};
    for (const r of rows('5_SUBJEK')) {
      const code = S(r[0]); if (!code) continue;
      subjects[code] = { code, name: S(r[1]), t: { Y1: num(r[2]) || 0, Y2: num(r[4]) || 0 }, l: { Y1: num(r[3]) || 0, Y2: num(r[5]) || 0 }, labType: S(r[6]), prog: U(r[8]) || 'IB' };
    }
    // 6_BILIK
    const rooms = {};
    for (const r of rows('6_BILIK')) { const n = S(r[0]); if (n) rooms[n] = { name: n, type: S(r[1]) }; }
    // 7_AGIHAN
    const assigns = [];
    rows('7_AGIHAN').forEach((r, i) => {
      const cls = split(r[0]), subj = S(r[2]), note = S(r[8]);
      if (!cls.length || !subj || isExample(note)) return;
      const c0 = classes[cls[0]];
      const yr = U(r[1]) || (c0 && c0.yr) || '';
      const extra = (note.match(/guru tambahan\s*:\s*([^;]+)/i) || [])[1];
      const tch = [...new Set([S(r[3]), S(r[4]), ...split(extra)].filter(Boolean))];
      const sub = subjects[subj];
      const ot = num(r[5]), ol = num(r[6]);
      const T = ot != null ? ot : sub ? sub.t[yr] || 0 : 0;
      const L = ol != null ? ol : sub ? sub.l[yr] || 0 : 0;
      const row = { id: assigns.length, sheetRow: i + 5, classes: cls, yr, prog: c0 ? c0.prog : 'IB', subj, teachers: tch, T, L, room: S(r[7]), block: U(r[11]), note };
      cls.forEach(c => { if (!classes[c]) warn.push(`7_AGIHAN row ${row.sheetRow}: class ${c} is not in 4_KELAS`); });
      tch.forEach(n => { if (!teachers[n]) warn.push(`7_AGIHAN row ${row.sheetRow}: teacher ${n} is not in 3_GURU`); });
      if (!sub) warn.push(`7_AGIHAN row ${row.sheetRow}: subject ${subj} is not in 5_SUBJEK`);
      if (T + L === 0) warn.push(`7_AGIHAN row ${row.sheetRow}: ${subj} ${cls.join('/')} — 0 periods`);
      if (row.room && !rooms[row.room]) warn.push(`7_AGIHAN row ${row.sheetRow}: room ${row.room} is not in 6_BILIK`);
      assigns.push(row);
    });
    // 8_SLOT_TETAP
    const fixed = [];
    for (const r of rows('8_SLOT_TETAP')) {
      const name = S(r[0]), s = toMin(r[5]), e = toMin(r[6]), days = dayList(r[4]);
      if (!name || s == null || e == null || !days.length) continue;
      const yrs = (U(r[1]).match(/Y[12]/g) || ['Y1', 'Y2']);
      const prog = U(r[9]) || 'SEMUA';
      const cls = /^(TIADA|-)$/.test(U(r[2])) ? [] // sekatan guru sahaja, tiada kelas terlibat
        : U(r[2]) === 'SEMUA' || !S(r[2])
        ? Object.values(classes).filter(c => yrs.includes(c.yr) && (prog === 'SEMUA' || c.prog === prog)).map(c => c.code)
        : split(r[2]);
      const tch = U(r[3]) === 'SEMUA' ? Object.keys(teachers) : split(r[3]);
      fixed.push({ id: fixed.length, name, yrs, days, s, e, classes: cls, teachers: tch, allTeachers: U(r[3]) === 'SEMUA', room: S(r[7]) });
    }
    return { bells, settings, teachers, classes, subjects, rooms, assigns, fixed, warnings: [...new Set(warn)] };
  }

  /* ---------------- model ---------------- */
  function buildModel(data) {
    const ent = new Map(), entName = [];
    const eid = k => { if (!ent.has(k)) { ent.set(k, entName.length); entName.push(k); } return ent.get(k); };
    Object.keys(data.classes).forEach(c => eid('C:' + c));
    Object.keys(data.teachers).forEach(t => eid('T:' + t));
    const groups = new Map();
    for (const a of data.assigns) {
      // kunci stabil: tidak bergantung pada nombor baris, supaya draf kekal walaupun baris ditambah/dipadam
      let key = a.block ? `${a.prog}|${a.yr}|${a.block}` : `${a.classes.join('/')}:${a.subj}:${a.teachers.join('/')}`;
      if (!a.block) { let k2 = key, n = 2; while (groups.has(k2)) k2 = `${key}~${n++}`; key = k2; }
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(a);
    }
    const tasks = [], groupList = [];
    for (const [key, rows] of groups) {
      const g = groupList.length;
      const sched = `${rows[0].prog}|${rows[0].yr}`;
      groupList.push({ key, rows: rows.map(r => r.id), sched });
      const pieces = [];
      if (rows.length === 1) {
        const r = rows[0];
        if (r.L > 0 && data.settings.labDouble) { for (let i = 0; i < Math.floor(r.L / 2); i++) pieces.push([2, [r]]); if (r.L % 2) pieces.push([1, [r]]); }
        else for (let i = 0; i < r.L; i++) pieces.push([1, [r]]);
        for (let i = 0; i < r.T; i++) pieces.push([1, [r]]);
      } else {
        const n = Math.max(...rows.map(r => r.T + r.L));
        const allLab = rows.every(r => r.T === 0 && r.L > 0) && data.settings.labDouble;
        let i = 0;
        while (i < n) {
          const len = allLab && n - i >= 2 ? 2 : 1;
          pieces.push([len, rows.filter(r => r.T + r.L > i)]);
          i += len;
        }
      }
      pieces.forEach(([len, mem], k) => {
        const ents = new Set();
        for (const r of mem) {
          r.classes.forEach(c => ents.add(eid('C:' + c)));
          r.teachers.forEach(t => ents.add(eid('T:' + t)));
          if (r.room) ents.add(eid('R:' + r.room));
        }
        tasks.push({ id: tasks.length, key: `${key}#${k}`, group: g, len, rows: mem.map(r => r.id), ents: [...ents], sched, cands: [] });
      });
    }
    // calon slot
    for (const t of tasks) {
      const b = data.bells[t.sched];
      if (!b) continue;
      for (let d = 0; d < 5; d++) {
        const sl = b[d].filter(x => x.type === 'KELAS');
        for (let i = 0; i < sl.length; i++) {
          if (t.len === 1) t.cands.push({ d, s: sl[i].s, e: sl[i].e, codes: [sl[i].code] });
          else if (i + 1 < sl.length && sl[i].e === sl[i + 1].s) t.cands.push({ d, s: sl[i].s, e: sl[i + 1].e, codes: [sl[i].code, sl[i + 1].code] });
        }
      }
    }
    return { data, tasks, groups: groupList, ent, entName, nEnt: entName.length };
  }

  /* ---------------- enjin ---------------- */
  function makeRng(seed) { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
  const tick = m => Math.floor((m - T0) / TICK);

  function Engine(model, opts) {
    opts = opts || {};
    const { data, tasks, nEnt } = model;
    const own = new Int32Array(nEnt * 5 * TPD).fill(-1);
    const BLOCK_R = -2; // sekatan guru; slot tetap = -(100+id)
    const ent = model.ent;
    // sekatan guru
    for (const t of Object.values(data.teachers)) {
      const e = ent.get('T:' + t.name);
      for (let d = 0; d < 5; d++) {
        if (t.noDays.includes(d)) { for (let k = 0; k < TPD; k++) own[(e * 5 + d) * TPD + k] = BLOCK_R; continue; }
        for (const [s, en] of t.restr) for (let k = Math.max(0, tick(s)); k < Math.min(TPD, tick(en)); k++) own[(e * 5 + d) * TPD + k] = BLOCK_R;
      }
    }
    // slot tetap
    for (const f of data.fixed) {
      const es = [...f.classes.map(c => 'C:' + c), ...f.teachers.map(t => 'T:' + t), ...(f.room ? ['R:' + f.room] : [])]
        .map(k => ent.get(k)).filter(x => x != null);
      for (const e of es) for (const d of f.days) for (let k = Math.max(0, tick(f.s)); k < Math.min(TPD, tick(f.e)); k++) {
        const i = (e * 5 + d) * TPD + k; if (own[i] === -1) own[i] = -(100 + f.id);
      }
    }
    const place = new Int32Array(tasks.length).fill(-1);
    const groupDay = new Int16Array(model.groups.length * 5);
    const tMin = new Int32Array(nEnt * 5);
    const isT = model.entName.map(n => n.startsWith('T:'));
    const maxSubj = data.settings.maxSubjDay;
    const maxMin = model.entName.map(n => {
      if (!n.startsWith('T:')) return 1e9;
      const t = data.teachers[n.slice(2)], h = (t && t.maxHours) || data.settings.maxHoursDay;
      return h ? h * 60 : 1e9;
    });
    const locked = new Uint8Array(tasks.length);

    function structOK(t, p) {
      const c = tasks[t].cands[p];
      if (groupDay[tasks[t].group * 5 + c.d] + tasks[t].len > Math.max(maxSubj, tasks[t].len)) return false;
      const dur = c.e - c.s;
      for (const e of tasks[t].ents) if (isT[e] && tMin[e * 5 + c.d] + dur > maxMin[e]) return false;
      return true;
    }
    // senarai tugasan yang bertembung; null jika disekat kekal
    function clash(t, p, out) {
      const c = tasks[t].cands[p], a = tick(c.s), b = tick(c.e);
      for (const e of tasks[t].ents) {
        const base = (e * 5 + c.d) * TPD;
        for (let k = a; k < b; k++) { const o = own[base + k]; if (o === -1 || o === t) continue; if (o < 0) return null; out.add(o); }
      }
      return out;
    }
    function set(t, p, v) {
      const c = tasks[t].cands[p], a = tick(c.s), b = tick(c.e);
      for (const e of tasks[t].ents) { const base = (e * 5 + c.d) * TPD; for (let k = a; k < b; k++) own[base + k] = v; if (isT[e]) tMin[e * 5 + c.d] += (v === -1 ? -1 : 1) * (c.e - c.s); }
      groupDay[tasks[t].group * 5 + c.d] += v === -1 ? -tasks[t].len : tasks[t].len;
    }
    function doPlace(t, p) { set(t, p, t); place[t] = p; }
    function unplace(t) { if (place[t] < 0) return; set(t, place[t], -1); place[t] = -1; }

    function softCost(t, p) {
      const T = tasks[t], c = T.cands[p];
      let cost = 0;
      const g = groupDay[T.group * 5 + c.d];
      if (g > 0) {
        // ada period kumpulan sama hari ini — lebih baik jika bersebelahan
        let adj = false;
        for (const o of T.ents) { const base = (o * 5 + c.d) * TPD; const L = own[base + tick(c.s) - 1], R = own[base + tick(c.e)]; if ((L >= 0 && tasks[L].group === T.group) || (R >= 0 && tasks[R].group === T.group)) { adj = true; break; } }
        cost += adj ? (data.settings.theoryDouble ? 1 : 6) : 5;
      }
      for (const e of T.ents) if (isT[e]) {
        cost += tMin[e * 5 + c.d] / 120;
        // tempoh berturut
        const base = (e * 5 + c.d) * TPD; let run = tick(c.e) - tick(c.s);
        for (let k = tick(c.s) - 1; k >= 0 && own[base + k] >= 0; k--) run++;
        for (let k = tick(c.e); k < TPD && own[base + k] >= 0; k++) run++;
        if (run * TICK > data.settings.maxConsec) cost += 8;
      }
      return cost;
    }

    function load(assignment) { // {taskKey: {d,s}} — kunci & penempatan sedia ada
      for (const t of tasks) {
        const a = assignment && assignment[t.key]; if (!a) continue;
        const p = t.cands.findIndex(c => c.d === a.d && c.s === a.s);
        if (p >= 0 && structOK(t.id, p) && clash(t.id, p, new Set()) && clash(t.id, p, new Set()).size === 0) { doPlace(t.id, p); if (a.lock) locked[t.id] = 1; }
      }
    }

    function solve(seed, maxIter, onProgress) {
      const rnd = makeRng(seed);
      const order = tasks.map(t => t.id).filter(i => place[i] < 0 && tasks[i].cands.length);
      const load = {};
      for (const t of tasks) for (const e of t.ents) load[e] = (load[e] || 0) + t.len;
      const diff = i => tasks[i].len * 40 + tasks[i].ents.reduce((s, e) => s + (load[e] || 0), 0) / 4 - tasks[i].cands.length + rnd() * 6;
      order.sort((a, b) => diff(b) - diff(a));
      const queue = [];
      const tmp = new Set();
      for (const t of order) {
        let best = -1, bc = 1e9;
        for (let p = 0; p < tasks[t].cands.length; p++) {
          if (!structOK(t, p)) continue;
          tmp.clear(); const cl = clash(t, p, tmp); if (!cl || cl.size) continue;
          const c = softCost(t, p) + rnd(); if (c < bc) { bc = c; best = p; }
        }
        if (best >= 0) doPlace(t, best); else queue.push(t);
      }
      // baiki: tolak keluar tugasan yang bertembung (ejection chain)
      const tabu = new Int32Array(tasks.length).fill(-1e9), failed = [];
      let it = 0;
      while (queue.length && it < maxIter) {
        const t = queue.shift(); it++;
        let best = -1, bc = 1e9, bset = null;
        for (let p = 0; p < tasks[t].cands.length; p++) {
          if (!structOK(t, p)) continue;
          const cl = clash(t, p, new Set()); if (!cl) continue;
          let bad = false, c = cl.size * 10 + softCost(t, p) + rnd() * 4;
          for (const o of cl) { if (locked[o]) { bad = true; break; } if (it - tabu[o] < 15) c += 25; }
          if (!bad && c < bc) { bc = c; best = p; bset = cl; }
        }
        if (best < 0) { failed.push(t); continue; }
        for (const o of bset) { unplace(o); tabu[o] = it; queue.push(o); }
        doPlace(t, best); tabu[t] = it;
        if (onProgress && it % 500 === 0) onProgress(it, queue.length);
      }
      return { unplaced: [...new Set([...queue, ...failed])], iters: it };
    }

    function explain(t) { // kenapa tugasan tak dapat diletak
      const why = {};
      const add = k => (why[k] = (why[k] || 0) + 1);
      if (!tasks[t].cands.length) return { 'No KELAS slots in the bell schedule (1_WAKTU)': 1 };
      for (let p = 0; p < tasks[t].cands.length; p++) {
        const c = tasks[t].cands[p];
        if (groupDay[tasks[t].group * 5 + c.d] + tasks[t].len > Math.max(maxSubj, tasks[t].len)) { add(`Limit of ${maxSubj} periods of the same subject per day`); continue; }
        const a = tick(c.s), b = tick(c.e);
        for (const e of tasks[t].ents) {
          const base = (e * 5 + c.d) * TPD, who = model.entName[e].slice(2);
          for (let k = a; k < b; k++) {
            const o = own[base + k]; if (o === -1) continue;
            if (o === BLOCK_R) add(`Teacher blocked time: ${who}`);
            else if (o <= -100) add(`Fixed slot: ${data.fixed[-o - 100].name} (${who})`);
            else add(`${who} busy`);
            break;
          }
        }
      }
      return why;
    }

    function snapshot() {
      const res = {};
      tasks.forEach(t => { if (place[t.id] >= 0) { const c = t.cands[place[t.id]]; res[t.key] = { d: c.d, s: c.s, lock: !!locked[t.id] }; } });
      return res;
    }
    function options(t) { // untuk pindah manual
      const out = [];
      const cur = place[t];
      if (cur >= 0) unplace(t);
      tasks[t].cands.forEach((c, p) => {
        const ok = structOK(t, p); const cl = clash(t, p, new Set());
        out.push({ p, d: c.d, s: c.s, e: c.e, ok: ok && cl && cl.size === 0, blocked: !cl, clashWith: cl ? [...cl] : [], limit: !ok });
      });
      if (cur >= 0) doPlace(t, cur);
      return out;
    }
    return { solve, load, explain, snapshot, options, place, locked, doPlace, unplace, structOK, clash, tasks };
  }

  function run(data, opts) {
    opts = opts || {};
    const model = buildModel(data);
    let best = null;
    const tries = opts.tries || 4;
    for (let k = 0; k < tries; k++) {
      const eng = Engine(model);
      eng.load(opts.locked || null);
      const r = eng.solve((opts.seed || 7) + k * 7919, opts.maxIter || 30000, (it, q) => opts.onProgress && opts.onProgress(k, tries, it, q));
      const score = r.unplaced.reduce((s, t) => s + model.tasks[t].len, 0);
      if (!best || score < best.score) best = { score, unplaced: r.unplaced, snap: eng.snapshot(), why: Object.fromEntries(r.unplaced.map(t => [model.tasks[t].key, eng.explain(t)])), iters: r.iters };
      if (opts.onProgress) opts.onProgress(k + 1, tries, 0, best.score);
      if (best.score === 0) break;
    }
    return { snap: best.snap, unplaced: best.unplaced.map(t => model.tasks[t].key), why: best.why, iters: best.iters };
  }

  const api = { DAYS, toMin, fmt, parseWorkbook, parseSheets, buildModel, Engine, run };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.KMBJ = api;
  // Web Worker
  if (typeof WorkerGlobalScope !== 'undefined' && root instanceof WorkerGlobalScope) {
    root.onmessage = ev => {
      const { data, opts } = ev.data;
      const res = run(data, Object.assign({}, opts, { onProgress: (k, n, it, q) => root.postMessage({ type: 'progress', k, n, it, q }) }));
      root.postMessage({ type: 'done', res });
    };
  }
})(typeof self !== 'undefined' ? self : this);
