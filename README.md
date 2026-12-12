# Ubah Format File

Konverter file 100% di browser (client-side). Tidak ada file yang diunggah ke server, jadi aman, privat, dan gratis di Vercel.

- **Gambar**: PNG / JPG / WebP → PNG / JPEG / WebP / PDF
- **Audio**: MP3 / WAV / OGG / M4A → WAV
- **Video**: → WebM / MP4 (MediaRecorder)
- **PDF**: → PNG per halaman (pdf.js via CDN)
- **Word (.docx)**: → TXT / HTML (teks, heading, daftar; gambar tidak ikut)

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
