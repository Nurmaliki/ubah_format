# MEMORY — ubah_file

- **[2026-12-13] Stack:** situs statis 100% client-side (index.html + app.js + lib.mjs), tanpa build step, Vercel auto-deploy dari branch main (`Nurmaliki/ubah_format`), live https://ubahformat.vercel.app/.
- **[2026-12-13] Library vendored:** `vendor/` berisi pdf-lib (@cantoo fork, dukung encrypt/password), pdf.js + worker, fflate, dan `vendor/deps/` hasil vendorize. Nol CDN; jangan tambahkan import https.
- **[2026-12-13] Tool routing:** di `chooseFiles()` semua tool non-PDF wajib lewat cabang `['img','video','audio','doc']` dengan pemetaan `img → image`; kalau jatuh ke `pdfTool()` file dibaca sebagai PDF dan gagal "No PDF header found".
- **[2026-12-13] Test:** `python3 -m http.server 8931` + Playwright di /tmp/uf_pw (harness: test.mjs, tools.mjs, docs.mjs, live3.mjs). Test `node lib.test.mjs` untuk helper.
- **[2026-12-13] Batas:** Office→PDF hanya Word (teks/polos), audio hanya WAV, video butuh encoder MediaRecorder.
- **[2026-12-13] UI:** kartu alat punya `data-id`, ikon di konstanta `ICONS` (app.js), filter pil `#filters` dengan state `filter` dan `tool.cat` (all/pdf/img/av/doc); badge privasi + `#formats` ada di dalam `#drop`.
- **[2026-12-13] Guard:** `matchesAccept()` menolak file yang tak cocok accept (drag&drop juga), `#go` dinonaktifkan; filter pil pakai `aria-pressed` + `role="group"` (bukan tablist palsu).
- **[2026-12-13] SEO:** title/description/canonical + OG/Twitter (og.png 1200x630), JSON-LD WebApplication & FAQPage, `robots.txt`, `sitemap.xml`, `site.webmanifest`, `favicon.svg`; logo SVG inline `.logo` di header memakai CSS var (ikut tema). Domain kanonik: https://ubahformat.vercel.app/
