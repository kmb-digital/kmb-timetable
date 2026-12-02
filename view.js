/* Jadual Waktu KMB — paparan grid, senarai hari & cetakan (dikongsi halaman guru, admin & cetak) */
(function (root) {
  'use strict';
  const DN = ['Isnin', 'Selasa', 'Rabu', 'Khamis', 'Jumaat'];
  const DS = ['Isn', 'Sel', 'Rab', 'Kha', 'Jum'];
  const PAL = ['#1F5FAE', '#B3222B', '#2A9174', '#C2720C', '#6B4BB0', '#0E7C8C', '#A3366E', '#4F7A1F', '#8A5A2B', '#3B4FA0', '#B5532F', '#2F6E9E'];
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = m => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
  const colorOf = s => { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return PAL[h % PAL.length]; };
  const LOCK = '<svg class="lk" viewBox="0 0 12 12" aria-label="dikunci"><rect x="2" y="5" width="8" height="6" rx="1" fill="currentColor"/><path d="M4 5V3.5a2 2 0 0 1 4 0V5" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>';
  const todayIdx = () => { const d = new Date().getDay(); return d >= 1 && d <= 5 ? d - 1 : -1; };

  /* o: {items:[{id,d,s,e,title,sub,room,color,lock}], fixed:[{d,s,e,name}], bands:[[{s,e,label}]x5], restr:[[s,e]], noDays, pm, clickable, selId} */
  function gridHTML(o) {
    const A = 8 * 60, B = o.pm ? 17 * 60 + 30 : 13 * 60 + 30, span = B - A;
    const X = m => ((Math.max(A, Math.min(B, m)) - A) / span * 100).toFixed(3) + '%';
    const W = (s, e) => ((Math.min(B, e) - Math.max(A, s)) / span * 100).toFixed(3) + '%';
    const td = o.print ? -1 : todayIdx();
    let h = '<div class="tt-ruler"><div></div><div class="tt-ax">';
    for (let m = A; m <= B; m += 30) if (m % 60 === 0 || !o.pm) h += `<span style="left:${X(m)}">${fmt(m)}</span>`;
    h += '</div></div>';
    for (let d = 0; d < 5; d++) {
      h += `<div class="tt-row"><div class="tt-dn${d === td ? ' today' : ''}">${DN[d]}</div><div class="tt-lane">`;
      for (let m = A + 60 - (A % 60); m < B; m += 60) h += `<i class="tt-hr" style="left:${X(m)}"></i>`;
      for (const b of (o.bands && o.bands[d]) || []) if (b.s < B && b.e > A) h += `<div class="tt-bg" style="left:${X(b.s)};width:${W(b.s, b.e)}">${esc(b.label)}</div>`;
      if (o.noDays && o.noDays.includes(d)) h += '<div class="tt-rs" style="left:0;width:100%">Tak boleh hari ini</div>';
      else for (const [s, e] of o.restr || []) if (s < B && e > A) h += `<div class="tt-rs" style="left:${X(s)};width:${W(s, e)}">Sekatan</div>`;
      for (const f of o.fixed || []) if (f.d === d && f.s < B && f.e > A)
        h += `<div class="tt-card fx" style="left:${X(f.s)};width:${W(f.s, f.e)}"><b>${esc(f.name)}</b><div class="m">${fmt(f.s)}–${fmt(f.e)} · slot tetap</div></div>`;
      for (const it of o.items) if (it.d === d && it.s < B && it.e > A) {
        const tag = o.clickable ? 'button' : 'div';
        h += `<${tag} class="tt-card${it.id != null && it.id === o.selId ? ' sel' : ''}"${o.clickable ? ` data-t="${it.id}"` : ''} style="--c:${it.color || colorOf(it.title)};left:calc(${X(it.s)} + 2px);width:calc(${W(it.s, it.e)} - 4px)" title="${esc(it.title + ' — ' + it.sub)}">`
          + (it.lock ? LOCK : '') + `<b>${esc(it.title)}</b><div class="m">${esc(it.sub)}</div><div class="m">${fmt(it.s)}–${fmt(it.e)}${it.room ? ' · ' + esc(it.room) : ''}</div></${tag}>`;
      }
      h += '</div></div>';
    }
    return h;
  }

  function dayStrip(sel, counts) {
    const td = todayIdx();
    return DN.map((n, d) => `<button type="button" data-day="${d}" aria-pressed="${d === sel}" class="${d === td ? 'today' : ''}">${DS[d]}<b>${counts ? counts[d] : ''}</b></button>`).join('');
  }

  /* senarai satu hari — untuk telefon */
  function agendaHTML(o, d) {
    const now = new Date(), nm = now.getHours() * 60 + now.getMinutes(), isToday = d === todayIdx();
    const L = [...o.items.filter(i => i.d === d).map(i => ({ ...i, k: 0 })),
      ...(o.fixed || []).filter(f => f.d === d).map(f => ({ s: f.s, e: f.e, title: f.name, sub: 'Slot tetap', k: 1 }))]
      .filter(i => o.pm || i.s < 13 * 60 + 30).sort((a, b) => a.s - b.s);
    if (!L.length) return '<div class="empty"><b>Tiada kelas</b>Tiada kelas dijadualkan pada hari ini.</div>';
    let h = '', prev = null;
    for (const i of L) {
      if (prev != null && i.s - prev >= 30) h += `<div class="ag-gap">${fmt(prev)}–${fmt(i.s)} · kosong</div>`;
      const tag = o.clickable && !i.k ? 'button' : 'div', now_ = isToday && nm >= i.s && nm < i.e;
      h += `<${tag} class="ag-it${i.k ? ' fx' : ''}${now_ ? ' now' : ''}"${tag === 'button' ? ` data-t="${i.id}"` : ''} style="--c:${i.k ? '#8794AB' : i.color || colorOf(i.title)}">
        <span class="tm"><b>${fmt(i.s)}</b><span>${fmt(i.e)}</span></span>
        <span class="tx"><b>${esc(i.title)}${now_ ? '<i class="nowtag">SEKARANG</i>' : ''}${i.lock ? ' 🔒' : ''}</b><span>${esc(i.sub)}${i.room ? ' · ' + esc(i.room) : ''}</span></span></${tag}>`;
      prev = Math.max(prev || 0, i.e);
    }
    return '<div class="ag">' + h + '</div>';
  }

  const PRINT_CSS = `:root{--c:#1F5FAE;--ink:#0E1B33;--muted:#5B6983;--faint:#8794AB;--line2:#C6D0E0;--line3:#E6EBF3;--crimson:#B3222B;--sans:'Plus Jakarta Sans',system-ui,sans-serif}
@page{size:A4 landscape;margin:9mm}*{box-sizing:border-box}body{margin:0;color:var(--ink);font:12px/1.4 var(--sans);-webkit-print-color-adjust:exact;print-color-adjust:exact}
section{page-break-after:always}section:last-child{page-break-after:auto}
.hd{display:flex;align-items:center;gap:12px;border-bottom:3px solid #0F2247;padding-bottom:8px;margin-bottom:6px}
.hd img{width:40px;height:40px;object-fit:contain}.hd .t{flex:1}.hd small{display:block;font-size:10px;font-weight:800;letter-spacing:.12em;color:var(--muted)}
.hd h2{margin:0;font-size:20px;font-weight:800;letter-spacing:-.01em}.hd .meta{font-size:11px;color:var(--muted);text-align:right}
.note{color:var(--faint);font-size:9.5px;margin-top:6px}
.tt-ruler,.tt-row{display:grid;grid-template-columns:70px 1fr 14px}.tt-ax{position:relative;height:22px;font-size:10px;font-weight:700;color:var(--faint)}
.tt-ax span{position:absolute;top:4px;transform:translateX(-50%)}.tt-row{border-top:1px solid var(--line3)}
.tt-dn{padding:10px 6px;font-size:11px;font-weight:800;text-transform:uppercase;color:var(--muted)}
.tt-lane{position:relative;height:104px}.tt-hr{position:absolute;top:0;bottom:0;border-left:1px dashed var(--line3)}
.tt-bg{position:absolute;top:0;bottom:0;background:#EEF2F8;font-size:9.5px;font-weight:700;color:var(--faint);padding:4px}
.tt-rs{display:none}
.tt-card{position:absolute;top:5px;bottom:5px;border-radius:7px;padding:5px 6px 5px 8px;overflow:hidden;border-left:3px solid var(--c);background:color-mix(in srgb,var(--c) 12%,white);color:color-mix(in srgb,var(--c) 70%,#0E1B33);font-weight:600;font-size:10.5px;line-height:1.3}
.tt-card b{display:block;font-size:11.5px;font-weight:800}.tt-card .m{color:var(--muted);font-size:10px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tt-card.fx{background:#fff;border:1px dashed var(--line2);border-left:3px dashed var(--faint);color:var(--muted)}.tt-card .lk{display:none}`;

  function printDoc(title, sections, logo) {
    return `<!DOCTYPE html><html lang="ms"><head><meta charset="utf-8"><title>${esc(title)}</title>
<link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap" rel="stylesheet"><style>${PRINT_CSS}</style></head><body>
${sections.map(s => `<section><div class="hd">${logo ? `<img src="${logo}" alt="">` : ''}<div class="t"><small>KOLEJ MARA BANTING · JADUAL WAKTU</small><h2>${esc(s.title)}</h2></div><div class="meta">${esc(s.meta || '')}</div></div>${s.html}<div class="note">${esc(s.note || '')}</div></section>`).join('')}
<script>addEventListener('load',()=>setTimeout(()=>{try{print()}catch(e){}},500))<\/script></body></html>`;
  }

  /* cetak melalui iframe tersembunyi */
  function printOut(title, sections, toast) {
    const logo = new URL('logo.webp', location.href).href;
    const f = document.createElement('iframe');
    f.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0';
    f.srcdoc = printDoc(title, sections, logo).replace(/<script>addEventListener[\s\S]*?<\/script>/, '');
    f.onload = () => setTimeout(() => { try { f.contentWindow.focus(); f.contentWindow.print(); } catch (e) { toast && toast('Tidak dapat membuka dialog cetak'); } setTimeout(() => f.remove(), 60000); }, 600);
    document.body.appendChild(f);
  }

  root.KMBV = { DN, DS, esc, fmt, colorOf, todayIdx, gridHTML, dayStrip, agendaHTML, printDoc, printOut };
})(typeof self !== 'undefined' ? self : this);
