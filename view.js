/* Penjana Jadual KMB — paparan grid (dikongsi halaman admin, halaman guru & cetakan) */
(function (root) {
  'use strict';
  const DN = ['Isnin', 'Selasa', 'Rabu', 'Khamis', 'Jumaat'];
  const PAL = ['#3f6fb5', '#d9822b', '#2f8a6a', '#b5532f', '#7a5bb5', '#c0982b', '#2a8fa3', '#a34d7a', '#5f7f2a', '#8a6a4a', '#4a5fa3', '#b07a2b'];
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = m => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
  const colorOf = s => { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return PAL[h % PAL.length]; };
  const LOCK = '<svg class="lk" viewBox="0 0 12 12" aria-label="dikunci"><rect x="2" y="5" width="8" height="6" rx="1" fill="currentColor"/><path d="M4 5V3.5a2 2 0 0 1 4 0V5" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>';

  /* items: [{id,d,s,e,title,sub,room,color,lock}]  fixed: [{d,s,e,name}]  bands: [[{s,e,label}]x5]  restr: [[s,e]] */
  function gridHTML(o) {
    const A = 8 * 60, B = o.pm ? 17 * 60 + 30 : 13 * 60 + 30, span = B - A;
    const X = m => ((Math.max(A, Math.min(B, m)) - A) / span * 100).toFixed(3) + '%';
    const W = (s, e) => ((Math.min(B, e) - Math.max(A, s)) / span * 100).toFixed(3) + '%';
    let h = '<div class="ruler"><div></div><div class="ax">';
    for (let m = A; m <= B; m += 30) if (m % 60 === 0 || !o.pm) h += `<span style="left:${X(m)}">${fmt(m)}</span>`;
    h += '</div></div>';
    for (let d = 0; d < 5; d++) {
      h += `<div class="row"><div class="dn">${DN[d]}</div><div class="lane">`;
      for (let m = A + 60 - (A % 60); m < B; m += 60) h += `<i class="hr" style="left:${X(m)}"></i>`;
      for (const b of (o.bands && o.bands[d]) || []) if (b.s < B && b.e > A) h += `<div class="bg" style="left:${X(b.s)};width:${W(b.s, b.e)}">${esc(b.label)}</div>`;
      if (o.noDays && o.noDays.includes(d)) h += '<div class="rs" style="left:0;width:100%">Tak boleh hari ini</div>';
      else for (const [s, e] of o.restr || []) if (s < B && e > A) h += `<div class="rs" style="left:${X(s)};width:${W(s, e)}">Sekatan</div>`;
      for (const f of o.fixed || []) if (f.d === d && f.s < B && f.e > A)
        h += `<div class="card fx" style="left:${X(f.s)};width:${W(f.s, f.e)}"><b>${esc(f.name)}</b><div class="m">${fmt(f.s)}–${fmt(f.e)} · slot tetap</div></div>`;
      for (const it of o.items) if (it.d === d && it.s < B && it.e > A) {
        const tag = o.clickable ? 'button' : 'div';
        h += `<${tag} class="card${it.id != null && it.id === o.selId ? ' sel' : ''}"${o.clickable ? ` data-t="${it.id}"` : ''} style="--c:${it.color || colorOf(it.title)};left:${X(it.s)};width:${W(it.s, it.e)}" title="${esc(it.title + ' — ' + it.sub)}">`
          + (it.lock ? LOCK : '') + `<b>${esc(it.title)}</b><div class="m">${esc(it.sub)}</div><div class="m">${fmt(it.s)}–${fmt(it.e)}${it.room ? ' · ' + esc(it.room) : ''}</div></${tag}>`;
      }
      h += '</div></div>';
    }
    return h;
  }

  /* senarai ikut hari — untuk telefon */
  function agendaHTML(o) {
    let h = '';
    for (let d = 0; d < 5; d++) {
      const L = [...o.items.filter(i => i.d === d).map(i => ({ ...i, k: 0 })), ...(o.fixed || []).filter(f => f.d === d).map(f => ({ s: f.s, e: f.e, title: f.name, sub: 'Slot tetap', k: 1 }))]
        .filter(i => o.pm || i.s < 13 * 60 + 30).sort((a, b) => a.s - b.s);
      h += `<div class="ag"><h3>${DN[d]}</h3>`;
      h += L.length ? L.map(i => `<div class="agi${i.k ? ' fx' : ''}" style="--c:${i.color || colorOf(i.title)}"><span class="t">${fmt(i.s)}<br><small>${fmt(i.e)}</small></span><span><b>${esc(i.title)}</b><br><small>${esc(i.sub)}${i.room ? ' · ' + esc(i.room) : ''}</small></span></div>`).join('') : '<p class="mute">Tiada kelas</p>';
      h += '</div>';
    }
    return h;
  }

  const GRID_CSS = `.ruler,.row{display:grid;grid-template-columns:78px 1fr 18px}
.ruler .ax{position:relative;height:22px;font-size:12px;color:var(--mute)}.ruler .ax span{position:absolute;transform:translateX(-50%);white-space:nowrap}
.row{border-top:1px solid var(--line)}.row .dn{font-family:Georgia,serif;font-weight:700;padding:10px 6px;font-size:14px}
.lane{position:relative;height:92px}.lane .hr{position:absolute;top:0;bottom:0;border-left:1px dashed var(--line)}
.lane .bg{position:absolute;top:0;bottom:0;background:var(--shade);font-size:11px;color:var(--mute);padding:3px 4px;overflow:hidden}
.lane .rs{position:absolute;top:0;bottom:0;background:repeating-linear-gradient(135deg,transparent 0 6px,color-mix(in srgb,#b5532f 22%,transparent) 6px 8px);font-size:11px;color:#b5532f;padding:3px 4px}
.card{position:absolute;top:5px;bottom:5px;border-radius:8px;padding:5px 7px;overflow:hidden;border:1px solid color-mix(in srgb,var(--c) 55%,transparent);background:color-mix(in srgb,var(--c) 26%,var(--card));text-align:left;color:var(--ink);font:12px/1.3 system-ui,sans-serif;min-height:0}
button.card{cursor:pointer}button.card:hover{border-color:var(--ink)}.card b{display:block;font-size:13.5px}
.card .m{color:var(--mute);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.card.fx{background:transparent;border:1px dashed var(--mute);color:var(--mute)}
.card .lk{position:absolute;right:5px;top:5px;width:12px;height:12px}.card.sel{outline:3px solid #d9822b}
.ag h3{font-size:17px;margin:14px 0 6px}.agi{display:grid;grid-template-columns:58px 1fr;gap:10px;padding:9px 10px;margin-bottom:6px;border-radius:8px;background:color-mix(in srgb,var(--c) 22%,var(--card));border:1px solid color-mix(in srgb,var(--c) 45%,transparent)}
.agi.fx{background:transparent;border-style:dashed}.agi .t{font-variant-numeric:tabular-nums;font-weight:600}.agi small{color:var(--mute)}`;

  /* dokumen cetak A4 landskap — satu halaman setiap seksyen */
  function printDoc(title, sections) {
    return `<!DOCTYPE html><html lang="ms"><head><meta charset="utf-8"><title>${esc(title)}</title><style>
:root{--bg:#fff;--card:#fff;--ink:#1d2b4f;--mute:#5d6680;--line:#d9cfb8;--shade:#efe6d2}
@page{size:A4 landscape;margin:10mm}*{box-sizing:border-box}body{margin:0;color:var(--ink);font:12px/1.4 system-ui,sans-serif;-webkit-print-color-adjust:exact;print-color-adjust:exact}
h1,h2{font-family:Georgia,serif;margin:0}section{page-break-after:always;padding:2mm 0}section:last-child{page-break-after:auto}
.hd{display:flex;justify-content:space-between;align-items:flex-end;border-bottom:2px solid #1d2b4f;padding-bottom:6px;margin-bottom:8px}
.hd small{color:var(--mute)}.hd h2{font-size:22px}.note{color:var(--mute);font-size:10px;margin-top:6px}
${GRID_CSS}.lane{height:112px}.card b{font-size:12.5px}
</style></head><body>${sections.map(s => `<section><div class="hd"><div><small>KOLEJ MARA BANTING · JADUAL WAKTU</small><h2>${esc(s.title)}</h2></div><small>${esc(s.meta || '')}</small></div>${s.html}<div class="note">${esc(s.note || '')}</div></section>`).join('')}
<script>addEventListener('load',()=>setTimeout(()=>{try{print()}catch(e){}},300))<\/script></body></html>`;
  }

  /* cetak: iframe biasa; dalam artifak Claude (print disekat) → muat turun HTML */
  async function printOut(title, sections, toast, filename) {
    const doc = printDoc(title, sections);
    if (root.claude && root.claude.use) {
      const dl = await root.claude.use('downloads').catch(() => null);
      if (!dl) return toast && toast('Cetakan tidak tersedia dalam paparan ini');
      try { await dl.save({ filename: (filename || 'JADUAL_KMB') + '.html', data: doc }); toast && toast('Buka fail itu — dialog cetak/PDF akan terbuka sendiri'); }
      catch (e) { toast && toast(e && e.code === 'declined' ? 'Dibatalkan' : 'Tidak dapat menyimpan fail cetakan'); }
      return;
    }
    const f = document.createElement('iframe');
    f.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0';
    f.srcdoc = doc.replace(/<script>addEventListener[\s\S]*?<\/script>/, '');
    f.onload = () => { try { f.contentWindow.focus(); f.contentWindow.print(); } catch (e) {} setTimeout(() => f.remove(), 60000); };
    document.body.appendChild(f);
  }

  root.KMBV = { DN, esc, fmt, colorOf, gridHTML, agendaHTML, printDoc, printOut, GRID_CSS };
})(typeof self !== 'undefined' ? self : this);
