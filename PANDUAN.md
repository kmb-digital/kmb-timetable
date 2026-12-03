# Penjana Jadual Waktu KMB — Panduan Pemasangan

Unit Digitalisasi KMB

## Kandungan

| Fail | Fungsi |
|---|---|
| `index.html` | Paparan guru: jadual yang telah diterbitkan (ikut guru, kelas atau bilik), boleh dicetak/PDF |
| `admin.html` | Penjana jadual untuk penyelaras: jana, pindah/kunci, semak, simpan draf, terbitkan |
| `core.js` | Enjin: baca template dan jana jadual ikut masa sebenar |
| `view.js` | Paparan grid dan cetakan A4 |
| `config.js` | URL Apps Script |
| `sample.json` | Data contoh (aSc T1 24 Ogos 2026), digunakan jika `config.js` kosong |
| `apps-script/Code.gs` | Kod Apps Script untuk Google Sheet |

## Langkah 1 — Google Sheet

1. Log masuk akaun **Unit Digitalisasi** (admin@kmb-digital-unit.net).
2. Muat naik `TEMPLATE_DATA_JADUAL_KMB_v2.xlsx` ke Google Drive. Klik kanan ▸ **Buka dengan ▸ Google Sheets**, kemudian **Fail ▸ Simpan sebagai Google Sheets**.
3. Jangan tukar nama tab (`1_WAKTU` … `8_SLOT_TETAP`) atau susunan lajur.

## Langkah 2 — Apps Script

1. Dalam Google Sheet: **Sambungan ▸ Apps Script**.
2. Padam kod asal, tampal kandungan `apps-script/Code.gs`, kemudian simpan.
3. Pilih fungsi **tetapkanKunci** dan tekan **Run**. Benarkan akses apabila diminta.
4. Buka **Execution log** dan salin **kunci admin** yang dipaparkan. Kongsi dengan penyelaras jadual sahaja.
5. **Deploy ▸ New deployment ▸ Web app**:
   - Execute as: **Me**
   - Who has access: **Anyone**
6. Salin URL Web App (berakhir dengan `/exec`).

## Langkah 3 — GitHub Pages

1. Buka `config.js` dan tampal URL tadi:
   ```js
   window.KMBJ_CONFIG = { API: 'https://script.google.com/macros/s/XXXX/exec' };
   ```
2. Muat naik semua fail ke repo (cth `kmb-digital/kmb-timetable`), kemudian aktifkan **Settings ▸ Pages**.
3. Pautan:
   - Guru: `https://kmb-digital.github.io/kmb-timetable/`
   - Admin: `https://kmb-digital.github.io/kmb-timetable/admin.html`

## Aliran kerja penyelaras

1. Kemas kini data dalam Google Sheet.
2. Buka `admin.html` ▸ **Muat dari Sheet** ▸ **Jana semula**.
3. Semak tab **Semakan**. Pindah/tukar/kunci kad yang perlu.
4. **Simpan draf** (boleh sambung kemudian) atau **Terbitkan kepada guru**.
5. Bila diterbitkan, guru nampak jadual baharu di `index.html`, dan tab `JADUAL_JANA` dalam Google Sheet dikemas kini.

## Nota

- Kunci admin diperlukan untuk simpan dan terbit. Membaca jadual tidak memerlukan kunci.
- Jika data dalam 7_AGIHAN diubah selepas draf disimpan, kad yang berkaitan dijana semula; kad lain kekal.
- Selepas mengubah `Code.gs`, buat **Deploy ▸ Manage deployments ▸ Edit ▸ New version** supaya perubahan berkuat kuasa.

## Kemas kini: T1 & T2 (Disember 2026)

- Template kini ada tab **0_PUSINGAN** (minggu T1 pertama + tarikh cuti), **7_AGIHAN_T2** dan **8_SLOT_TETAP_T2**. Tab 1–6 dikongsi oleh T1 dan T2.
- **Code.gs telah dikemas kini** supaya membaca semua tab data. Tampal Code.gs baharu, kemudian **Deploy ▸ Manage deployments ▸ Edit ▸ Version: New version ▸ Deploy** (URL kekal sama).
- Pusingan: minggu 4 Jan 2027 = T1, minggu seterusnya T2, dan seterusnya. Pusingan berhenti semasa cuti yang disenaraikan dalam 0_PUSINGAN.

## Kemas kini: Settings dalam app admin

- Semua data (pusingan & cuti, loceng, kelas, guru & sekatan, subjek, bilik, agihan T1/T2, slot tetap T1/T2) boleh disunting di **admin.html ▸ Settings**.
- **Apply & regenerate** = cuba perubahan dalam app. **Save to Google Sheet** = simpan ke Sheet (perlu kunci admin).
- Tab yang belum wujud (cth 0_PUSINGAN, 7_AGIHAN_T2) dicipta automatik semasa Save.
- Untuk salin semua tab daripada fail template: menu ⋯ ▸ **Upload template** ▸ Settings ▸ **Save to Google Sheet**.
- Code.gs dikemas kini sekali lagi (tindakan `tulis`). Tampal Code.gs baharu dan **Deploy ▸ Manage deployments ▸ Edit ▸ New version**.
