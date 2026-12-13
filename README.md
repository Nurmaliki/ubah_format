# Ubah Format File

Konverter file 100% di browser (client-side). Tidak ada file yang diunggah ke server, jadi aman, privat, dan gratis di Vercel.

- **Gambar**: PNG / JPG / WebP → PNG / JPEG / WebP / PDF
- **Audio**: MP3 / WAV / OGG / M4A → WAV
- **Video**: → WebM / MP4 (MediaRecorder)
- **PDF**: → PNG per halaman
- **Dokumen (.docx / .xlsx / .pptx)**: → TXT / HTML / PDF (teks, heading, daftar, baris spreadsheet, teks slide)
- **Alat PDF**: editor PDF interaktif (tempel teks, gambar/tanda tangan, whiteout, coret, putar halaman,
  zoom 50–150%, ketebalan coret, undo/redo, duplikat elemen, impor halaman dari PDF lain, cap tanggal,
  tanda tangan tersimpan, redaksi permanen (piksel dibakar), susun · duplikat · hapus · sisip halaman),
  bandingkan 2 PDF (laporan HTML berdampingan per halaman),
  gabung, pisah per halaman / per N / jadi X file, ambil halaman, hapus halaman, susun/duplikat halaman
  (mis. `3,1,2` atau `1,1,2`), N-up 2/4 halaman per lembar (kertas A4/Letter/A3, lanskap atau potret,
  halaman landscape otomatis diputar,
  jarak Rapat/Sedang/Lega), booklet lipat (urutan cetak 2 sisi),
  tanda tangan gambar di halaman, tambah teks bebas (pilih warna), sisipkan/buang halaman kosong
  (ambang tinta opsional), ekstrak gambar
  jadi PNG, PDF → teks/Word,
  putar 90/180/270°, nomor halaman (format & posisi), watermark teks (ukuran & opasitas),
  kompres (rasterisasi, hitam-putih, target KB), crop margin atau potong otomatis ke konten,
  proteksi password, buka PDF berpassword,
  PDF → JPG, JPG/PNG → PDF
- **Ubah gambar**: batch, ubah format (png/jpg/webp), batasi sisi maks, target ukuran KB
- **Arsip**: bungkus beberapa berkas jadi ZIP, atau buka isi ZIP

Semua library (pdf.js, pdf-lib, fflate) di-vendor di `vendor/` — aplikasi tetap berfungsi
tanpa CDN/internet setelah halaman dimuat.

## Deploy ke Vercel

Situs ini statis murni. Di dashboard Vercel: **Add New → Project → import repo**, framework **Other**, tanpa build command. Atau via CLI:

```bash
npx vercel --prod
```

## Jalankan lokal

```bash
npx serve .      # atau: python3 -m http.server
```

## Uji logika murni

```bash
node lib.test.mjs
```
