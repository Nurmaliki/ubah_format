import { formatBytes, encodeWav, pickVideoMime, baseName, jpegToPdf, ooxmlBlocks, parsePages, pageOrder, bookletOrder } from './lib.mjs';

const $ = (id) => document.getElementById(id);
const drop = $('drop'), input = $('file'), panel = $('panel');
const dropTitle = $('dropTitle'), dropHint = $('dropHint');
const fname = $('fname'), fsize = $('fsize'), opts = $('opts');
const go = $('go'), status = $('status'), result = $('result');
const upload = $('upload'), uploadClose = $('uploadClose'), uploadExit = $('uploadExit'), changeFile = $('changeFile');

/** Convert targets per detected kind. */
const TARGETS = {
  image: ['png', 'jpeg', 'webp', 'pdf'],
  audio: ['wav'],
  video: ['webm', 'mp4'],
  pdf: ['png', 'jpeg'],
  doc: ['txt', 'html', 'pdf'],
};

const MIME = { png: 'image/png', jpeg: 'image/jpeg', webp: 'image/webp', wav: 'audio/wav', webm: 'video/webm', mp4: 'video/mp4', pdf: 'application/pdf', txt: 'text/plain;charset=utf-8', html: 'text/html;charset=utf-8' };

// Extension fallback matters: some OS/browsers report an empty file.type.
const EXT = {
  png: 'image', jpg: 'image', jpeg: 'image', webp: 'image', gif: 'image', bmp: 'image', avif: 'image',
  wav: 'audio', mp3: 'audio', ogg: 'audio', m4a: 'audio', aac: 'audio', flac: 'audio',
  mp4: 'video', webm: 'video', mov: 'video', mkv: 'video', ogv: 'video',
  pdf: 'pdf', docx: 'doc', xlsx: 'doc', pptx: 'doc',
};

const PDF_T = '.pdf,application/pdf';
const IMG_T = 'image/*';

/** Ikon monokrom 24×24 (stroke) per alat. */
const ICONS = {
  convert: '<path d="M4 8h13l-3-3"/><path d="M20 16H7l3 3"/>',
  merge: '<path d="M8 3h5l4 4v12a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1Z"/><path d="M13 3v4h4"/><path d="M9 15h6"/><path d="M12 12v6"/>',
  split: '<path d="M8 3h5l4 4v12a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1Z"/><path d="M13 3v4h4"/><path d="M12 12v6"/>',
  extract: '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M8 10h5"/><path d="M8 14h8"/><path d="m16 8 2 2-2 2"/>',
  remove: '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M8 9h8"/><path d="m9 15 6-3"/>',
  urut: '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M8 9h8"/><path d="M8 13h5"/><path d="m14 16 4-3-4-3"/>',
  nup: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M12 4v16"/><path d="M3 12h18"/>',
  booklet: '<path d="M12 5v14"/><path d="M4 6h7a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1Z"/><path d="M20 6h-7a1 1 0 0 0-1 1v11a1 1 0 0 0 1 1h7a1 1 0 0 0 1-1V7a1 1 0 0 0-1-1Z"/>',
  rotate: '<path d="M20 12a8 8 0 1 1-2.3-5.6"/><path d="M20 4v4h-4"/>',
  numbers: '<path d="M4 5h16"/><path d="M7 19h10"/><path d="M9 12h6"/><path d="M11 9v6"/>',
  watermark: '<path d="m5 19 9-14"/><path d="m14 19 5-8"/><path d="M4 5h7"/>',
  compress: '<path d="M10 4v6H4"/><path d="M14 20v-6h6"/><path d="m4 10 6-6"/><path d="m20 14-6 6"/>',
  crop: '<path d="M6 3v12a1 1 0 0 0 1 1h12"/><path d="M3 6h12a1 1 0 0 1 1 1v12"/>',
  protect: '<rect x="4" y="10" width="16" height="10" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
  unlock: '<rect x="4" y="10" width="16" height="10" rx="2"/><path d="M8 10V7a4 4 0 0 1 7-2.6"/>',
  pdf2jpg: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9.5" r="1.5"/><path d="m21 16-5-5-6 6"/>',
  img2pdf: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 9h4"/><path d="M7 13h10"/><path d="M7 17h7"/>',
  img: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9.5" r="1.5"/><path d="m21 16-5-5-6 6"/>',
  audio: '<path d="M4 10v4"/><path d="M8 7v10"/><path d="M12 4v16"/><path d="M16 7v10"/><path d="M20 10v4"/>',
  video: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m10 9 5 3-5 3Z"/>',
  doc: '<path d="M8 3h5l4 4v12a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1Z"/><path d="M13 3v4h4"/><path d="M9 12h6"/><path d="M9 16h4"/>',
  tanda: '<path d="M4 18c3-6 6-6 8-1s5 4 8-2"/><path d="M4 21h16"/>',
  teks: '<path d="M5 6V4h14v2"/><path d="M12 4v16"/><path d="M9 20h6"/>',
  kosong: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M12 9v6"/><path d="M9 12h6"/>',
  gambar: '<path d="M12 3v10"/><path d="m8 9 4 4 4-4"/><path d="M4 19h16"/>',
  pdf2txt: '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M8 9h8"/><path d="M8 13h5"/><path d="M8 17h3"/>',
  editor: '<path d="M4 20h4l10-10-4-4L4 16v4Z"/><path d="m14 6 4 4"/><path d="M14 20h6"/>',
  zip: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M12 3v3"/><path d="M12 9v2"/><path d="M12 14v2"/><path d="M12 19h.01"/>',
  banding: '<path d="M12 3v18"/><rect x="3" y="5" width="6" height="14" rx="1"/><rect x="15" y="5" width="6" height="14" rx="1"/>',
};

const POS_OPTS = [['Kiri bawah', 'bl'], ['Kanan bawah', 'br'], ['Kiri atas', 'tl'], ['Kanan atas', 'tr'], ['Tengah', 'c']];
/** Landscape sheet sizes in pt, keyed by the `paper` option value. */
const PAPERS = { a4: [841.89, 595.28], letter: [792, 612], a3: [1190.55, 841.89] };
const PAPER_OPTS = [['A4', 'a4'], ['Letter', 'letter'], ['A3', 'a3']];
const ORIENT_OPTS = [['Lanskap', 'l'], ['Potret', 'p']];
const SIZES_SIGN = [['Kecil', '90'], ['Sedang', '140'], ['Besar', '200']];
const SIZES_TEXT = [['Kecil', '12'], ['Sedang', '18'], ['Besar', '28']];

/** Teks `teks`/editor color as "r,g,b" so a select can carry it. */
const COLOR_OPTS = [['Merah', '0.85,0.13,0.11'], ['Hitam', '0,0,0'], ['Biru', '0.1,0.35,0.8'], ['Hijau', '0.05,0.55,0.3']];
const SPLIT_MODES = [['Per halaman', 'page'], ['Per N halaman', 'chunk'], ['Jadi X file', 'count']];
const NUM_FMT = [['1', 'n'], ['1 / 3', 'n/t'], ['- 1 -', 'dash'], ['Hal. 1', 'hal']];
const NUM_POS = [['Kiri', 'l'], ['Tengah', 'c'], ['Kanan', 'r']];
const WM_SIZE = [['Kecil', '36'], ['Sedang', '64'], ['Besar', '96']];
const WM_OPACITY = [['Tipis', '0.15'], ['Sedang', '0.3'], ['Tebal', '0.5']];

/** tool id → UI contract. `convert` auto-detects the file kind. `cat` = filter group. */
const TOOLS = [
  { id: 'convert', cat: 'doc', label: 'Konversi file', hint: 'gambar · audio · video · word', accept: '', multi: false },
  { id: 'editor', cat: 'pdf', label: 'Editor PDF', hint: 'tempel · geser · susun', accept: PDF_T },
  { id: 'merge', cat: 'pdf', label: 'Gabung PDF', hint: '2+ PDF jadi 1', accept: PDF_T, multi: true },
  { id: 'split', cat: 'pdf', label: 'Pisah PDF', hint: 'per halaman · per N · jadi X', accept: PDF_T, opts: [['mode', 'select', 'Mode', SPLIT_MODES], ['n', 'text', 'N / jumlah', 'mis. 2']] },
  { id: 'extract', cat: 'pdf', label: 'Ambil halaman', hint: 'range → PDF baru', accept: PDF_T, opts: [['pages', 'text', 'Halaman', 'mis. 1-3,5']] },
  { id: 'remove', cat: 'pdf', label: 'Hapus halaman', hint: 'range dibuang', accept: PDF_T, opts: [['pages', 'text', 'Halaman', 'mis. 1-3,5']] },
  { id: 'urut', cat: 'pdf', label: 'Susun halaman', hint: 'geser · hapus · duplikat', accept: PDF_T, opts: [['order', 'text', 'Urutan', 'mis. 3,1,2']] },
  { id: 'nup', cat: 'pdf', label: 'N-up per lembar', hint: '2 / 4 halaman per lembar', accept: PDF_T, opts: [['n', 'select', 'Per lembar', ['2', '4']], ['paper', 'select', 'Kertas', PAPER_OPTS], ['orient', 'select', 'Orientasi', ORIENT_OPTS], ['pad', 'select', 'Jarak', [['Rapat', '8'], ['Sedang', '14'], ['Lega', '24']]]] },
  { id: 'booklet', cat: 'pdf', label: 'Booklet lipat', hint: 'urutan cetak 2 sisi', accept: PDF_T, opts: [['paper', 'select', 'Kertas', PAPER_OPTS], ['orient', 'select', 'Orientasi', ORIENT_OPTS]] },
  { id: 'tanda', cat: 'pdf', label: 'Tanda tangan', hint: 'gambar lalu tempel', accept: PDF_T, opts: [['hal', 'text', 'Halaman', 'kosong = terakhir'], ['pos', 'select', 'Posisi', POS_OPTS], ['size', 'select', 'Lebar (pt)', SIZES_SIGN]] },
  { id: 'teks', cat: 'pdf', label: 'Tambah teks', hint: 'cap teks di halaman', accept: PDF_T, opts: [['text', 'text', 'Teks', 'mis. DISETUJUI'], ['hal', 'text', 'Halaman', 'kosong = semua'], ['pos', 'select', 'Posisi', POS_OPTS], ['size', 'select', 'Ukuran', SIZES_TEXT], ['color', 'select', 'Warna', COLOR_OPTS]] },
  { id: 'kosong', cat: 'pdf', label: 'Halaman kosong', hint: 'sisip · buang kosong', accept: PDF_T, opts: [['mode', 'select', 'Aksi', [['Sisipkan kosong', 'add'], ['Buang halaman kosong', 'del']]], ['at', 'text', 'Setelah halaman', 'mis. 3 · kosong = akhir'], ['n', 'select', 'Jumlah', ['1', '2', '3']], ['size', 'select', 'Ukuran', [['Seukuran tetangga', 'same'], ['A4', 'a4']]], ['th', 'text', 'Ambang tinta %', 'mis. 0.05']] },
  { id: 'gambar', cat: 'pdf', label: 'Ekstrak gambar', hint: 'tarik gambar → PNG', accept: PDF_T },
  { id: 'pdf2txt', cat: 'pdf', label: 'PDF → teks', hint: 'ke txt · word', accept: PDF_T, opts: [['fmt', 'select', 'Ke format', [['Teks (.txt)', 'txt'], ['Word (.docx)', 'docx']]]] },
  { id: 'rotate', cat: 'pdf', label: 'Putar PDF', hint: '90° / 180° / 270°', accept: PDF_T, opts: [['deg', 'select', 'Sudut', ['90', '180', '270']], ['pages', 'text', 'Halaman', 'kosong = semua']] },
  { id: 'numbers', cat: 'pdf', label: 'Nomor halaman', hint: 'cap nomor di bawah', accept: PDF_T, opts: [['fmt', 'select', 'Format', NUM_FMT], ['pos', 'select', 'Posisi', NUM_POS], ['start', 'text', 'Mulai dari', 'mis. 1']] },
  { id: 'watermark', cat: 'pdf', label: 'Watermark', hint: 'teks diagonal', accept: PDF_T, opts: [['text', 'text', 'Teks', 'mis. RAHASIA'], ['size', 'select', 'Ukuran', WM_SIZE], ['op', 'select', 'Opasitas', WM_OPACITY]] },
  { id: 'compress', cat: 'pdf', label: 'Kompres PDF', hint: 'perkecil · target KB', accept: PDF_T, opts: [['q', 'select', 'Kualitas', ['0.85', '0.7', '0.5', '0.35']], ['target', 'text', 'Target KB', 'kosong = tanpa batas'], ['gray', 'select', 'Warna', [['Warna', '0'], ['Hitam-putih', '1']]]] },
  { id: 'crop', cat: 'pdf', label: 'Crop PDF', hint: 'margin · otomatis', accept: PDF_T, opts: [['mode', 'select', 'Mode', [['Margin tetap', 'm'], ['Potong otomatis', 'auto']]], ['m', 'text', 'Margin (pt)', 'mis. 20']] },
  { id: 'protect', cat: 'pdf', label: 'Proteksi PDF', hint: 'password', accept: PDF_T, opts: [['pw', 'text', 'Password', 'wajib saat buka']] },
  { id: 'unlock', cat: 'pdf', label: 'Buka PDF', hint: 'hapus password', accept: PDF_T, opts: [['pw', 'text', 'Password', 'kosong bila tak perlu']] },
  { id: 'pdf2jpg', cat: 'pdf', label: 'PDF → JPG', hint: 'per halaman', accept: PDF_T },
  { id: 'img2pdf', cat: 'img', label: 'JPG/PNG → PDF', hint: 'gabung gambar', accept: IMG_T, multi: true },
  { id: 'img', cat: 'img', label: 'Ubah gambar', hint: 'png · jpg · webp · batch', accept: IMG_T, multi: true, opts: [['fmt', 'select', 'Ke format', TARGETS.image.filter((t) => t !== 'pdf')], ['max', 'text', 'Sisi maks (px)', 'kosong = asli'], ['target', 'text', 'Target KB', 'kosong = tanpa batas']] },
  { id: 'audio', cat: 'av', label: 'Ubah audio', hint: '→ WAV', accept: 'audio/*' },
  { id: 'video', cat: 'av', label: 'Ubah video', hint: '→ webm / mp4', accept: 'video/*', opts: [['fmt', 'select', 'Ke format', TARGETS.video]] },
  { id: 'doc', cat: 'doc', label: 'Dokumen → PDF/teks', hint: 'docx · xlsx · pptx', accept: '.docx,.xlsx,.pptx', opts: [['fmt', 'select', 'Ke format', TARGETS.doc]] },
  { id: 'banding', cat: 'pdf', label: 'Bandingkan PDF', hint: '2 file · laporan HTML', accept: PDF_T, multi: true },
  { id: 'zip', cat: 'file', label: 'Arsip ZIP', hint: 'bungkus · buka zip', accept: '', multi: true, opts: [['mode', 'select', 'Aksi', [['Bungkus jadi ZIP', 'zip'], ['Buka isi ZIP', 'unzip']]]] },
];

const FILTERS = [['all', 'Semua'], ['pdf', 'PDF'], ['img', 'Gambar'], ['av', 'Audio & Video'], ['doc', 'Dokumen'], ['file', 'Arsip']];

let tool = TOOLS[0];
let filter = 'all';
let picked = [];
/** Live page order for tool `urut`: array of {src: index, id: unique}. */
let order = [];
let dragging = null;
/** Signature PNG bytes for tool `tanda`. */
let signature = null;

// Interactive editor (tool `editor`). Elements live in PDF points, bottom-left origin.
let epages = [];
let elements = [];
let edMode = 'select';
let edSel = null;
let edActive = 0;
let edSeq = 0;
let edScale = +localStorage.getItem('edScale') || 0.7;
let edPageSize = [595.28, 841.89];
let edHandlers = null;
let edRepaint = null;
let edRebuild = null;
let edMark = null;
let edToPdf = null;
let edHist = [];
const clamp = (v, lo, hi) => Math.min(Math.max(v, lo), hi);

function kindOf(file) {
  const t = file.type;
  if (t.startsWith('image/')) return 'image';
  if (t.startsWith('audio/')) return 'audio';
  if (t.startsWith('video/')) return 'video';
  if (t === 'application/pdf') return 'pdf';
  if (/wordprocessingml|spreadsheetml|presentationml/.test(t) || /\.(docx|xlsx|pptx)$/i.test(file.name)) return 'doc';
  return EXT[file.name.split('.').pop()?.toLowerCase()] ?? null;
}

function setStatus(msg, isErr = false) {
  status.textContent = msg;
  status.classList.toggle('err', isErr);
}

// ---------- tool selection ----------
const icon = (id) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[id]}</svg>`;

function buildFilters() {
  const box = $('filters');
  for (const [id, label] of FILTERS) {
    const b = document.createElement('button');
    b.className = 'pill' + (id === filter ? ' active' : '');
    b.type = 'button';
    b.setAttribute('aria-pressed', String(id === filter));
    b.textContent = label;
    b.onclick = () => {
      filter = id;
      [...box.children].forEach((c) => {
        c.classList.toggle('active', c === b);
        c.setAttribute('aria-pressed', String(c === b));
      });
      // Tab yang dipilih langsung menampilkan alat pertama di kelompoknya.
      if (filter !== 'all' && tool.cat !== filter) tool = TOOLS.find((t) => t.cat === filter);
      buildTools();
      resetUI();
    };
    box.append(b);
  }
}

function buildTools() {
  const grid = $('tools');
  grid.innerHTML = '';
  for (const t of TOOLS.filter((t) => filter === 'all' || t.cat === filter)) {
    const b = document.createElement('button');
    b.className = 'tool' + (t === tool ? ' active' : '');
    b.type = 'button';
    b.dataset.id = t.id;
    b.setAttribute('aria-pressed', String(t === tool));
    b.innerHTML = `${icon(t.id)}<span class="txt"><b>${t.label}</b><small>${t.hint}</small></span>`;
    b.onclick = () => {
      tool = t;
      [...grid.children].forEach((c) => {
        c.classList.toggle('active', c === b);
        c.setAttribute('aria-pressed', String(c === b));
      });
      resetUI();
      openUpload();
    };
    grid.append(b);
  }
}

/** Label ramah untuk daftar format yang diterima alat aktif. */
const FORMAT_LABEL = {
  convert: 'gambar · audio · video · word',
  img2pdf: 'PNG · JPG',
  img: 'PNG · JPG · WEBP · GIF · BMP',
  audio: 'MP3 · WAV · OGG · M4A · AAC · FLAC',
  video: 'MP4 · WEBM · MOV · MKV',
  doc: 'DOCX',
};

function acceptLabel() {
  if (tool.accept === PDF_T) return 'PDF';
  return FORMAT_LABEL[tool.id] || '';
}

function resetUI() {
  picked = [];
  order = [];
  dragging = null;
  signature = null;
  epages = [];
  elements = [];
  edMode = 'select';
  edSel = null;
  edActive = 0;
  edHist = [];
  edMark = null;
  opts.innerHTML = '';
  input.value = '';
  input.accept = tool.accept;
  input.multiple = !!tool.multi;
  dropTitle.textContent = tool.multi ? 'Pilih file (boleh banyak)' : 'Pilih file atau tarik & lepas ke sini';
  dropHint.textContent = tool.multi ? 'tarik & lepas beberapa file sekaligus' : 'satu file, diproses di perangkat Anda';
  $('formats').textContent = acceptLabel() ? `Format didukung: ${acceptLabel()}` : '';
  panel.hidden = true;
  drop.hidden = false;
  changeFile.hidden = true;
  result.innerHTML = '';
  go.disabled = false;
  setStatus('');
}

/** Buka popup form unggah untuk alat yang aktif. */
function openUpload() {
  upload.classList.toggle('full', tool.id === 'editor' || tool.id === 'merge');
  if (!upload.open) upload.showModal();
  drop.focus();
}

// Aktifkan area unggah dengan keyboard karena kini bisa difokuskan.
drop.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    input.click();
  }
});

/** Render per-tool option inputs; returns a reader for their values. */
function renderOpts() {
  opts.innerHTML = '';
  const read = {};
  for (const [key, type, label, extra] of tool.opts || []) {
    const wrap = document.createElement('label');
    wrap.className = 'muted';
    wrap.textContent = label;
    let el;
    if (type === 'select') {
      el = document.createElement('select');
      for (const v of extra) el.append(new Option(...(Array.isArray(v) ? v : [v.toUpperCase(), v])));
    } else {
      el = document.createElement('input');
      el.type = 'text';
      el.placeholder = extra || '';
    }
    el.id = `opt-${key}`;
    wrap.append(el);
    opts.append(wrap);
    read[key] = () => el.value;
  }
  return read;
}

// ---------- page order editor (tool `urut`) ----------
/** Thumbnail grid: drag to reorder, ⧉ duplicate, ✕ delete. Mirrors into the text box. */
async function buildOrderEditor(file) {
  const box = document.createElement('div');
  box.className = 'pages';
  opts.append(box);

  const blobs = await renderPages(file, 'image/jpeg', 0.5, 0.6);
  const urls = blobs.map((b) => URL.createObjectURL(b));
  const text = $('opt-order');

  /** Repaint from `order`, then mirror to the text box unless it has focus. */
  const paint = () => {
    box.innerHTML = '';
    order.forEach((o, i) => {
      const fig = document.createElement('figure');
      fig.className = 'page-thumb';
      fig.draggable = true;
      fig.dataset.id = o.id;

      const img = document.createElement('img');
      img.src = urls[o.src];
      img.alt = `Halaman ${o.src + 1}`;

      const cap = document.createElement('figcaption');
      cap.textContent = `${i + 1} · hal ${o.src + 1}`;

      const row = document.createElement('div');
      row.className = 'thumb-btns';
      for (const [label, title, fn] of [
        ['⧉', 'Duplikat', () => order.splice(i + 1, 0, { src: o.src, id: `${o.src}-${Date.now()}${i}` })],
        ['✕', 'Hapus', () => order.splice(i, 1)],
      ]) {
        const b = document.createElement('button');
        b.type = 'button';
        b.textContent = label;
        b.title = title;
        b.onclick = (e) => { e.stopPropagation(); fn(); paint(); };
        row.append(b);
      }

      fig.append(img, cap, row);
      box.append(fig);
    });
    if (text && document.activeElement !== text) text.value = order.map((o) => o.src + 1).join(',');
  };

  // Typing in the text box replaces the whole order.
  text?.addEventListener('input', () => {
    const nums = text.value.split(',').map((s) => parseInt(s, 10));
    order = nums.filter((n) => blobs[n - 1]).map((n, i) => ({ src: n - 1, id: `${n - 1}-${i}` }));
    paint();
  });

  box.addEventListener('dragstart', (e) => {
    const fig = e.target.closest?.('.page-thumb');
    if (!fig) return;
    dragging = fig.dataset.id;
  });
  box.addEventListener('dragover', (e) => e.preventDefault());
  box.addEventListener('drop', (e) => {
    e.preventDefault();
    const fig = e.target.closest?.('.page-thumb');
    if (!dragging || !fig || fig.dataset.id === dragging) return;
    const from = order.findIndex((o) => o.id === dragging);
    const at = order.findIndex((o) => o.id === fig.dataset.id);
    dragging = null;
    if (from < 0 || at < 0) return;
    const [item] = order.splice(from, 1);
    order.splice(at, 0, item);
    paint();
  });

  order = blobs.map((_, i) => ({ src: i, id: `p${i}` }));
  paint();
}

// ---------- merge order editor (tool `merge`) ----------
/** First-page thumbnails per picked PDF; drag or ◀/▶ to reorder. Reorders `picked` in place. */
async function buildMergeEditor(files) {
  const box = document.createElement('div');
  box.className = 'pages';
  opts.append(box);

  const lib = await pdfjs();
  const items = [];
  for (const file of files) {
    const doc = await lib.getDocument({ data: await file.arrayBuffer() }).promise;
    const page = await doc.getPage(1);
    const vp = page.getViewport({ scale: 0.5 });
    const c = document.createElement('canvas');
    c.width = vp.width; c.height = vp.height;
    await page.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise;
    const blob = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.6));
    items.push({ file, url: URL.createObjectURL(blob), id: `m${items.length}` });
  }

  const sync = () => {
    picked.length = 0;
    items.forEach((it) => picked.push(it.file));
  };

  const paint = () => {
    box.innerHTML = '';
    items.forEach((it, i) => {
      const fig = document.createElement('figure');
      fig.className = 'page-thumb';
      fig.draggable = true;
      fig.dataset.id = it.id;

      const img = document.createElement('img');
      img.src = it.url;
      img.alt = it.file.name;

      const cap = document.createElement('figcaption');
      cap.textContent = `${i + 1}. ${it.file.name}`;
      cap.title = it.file.name;

      const row = document.createElement('div');
      row.className = 'thumb-btns';
      for (const [label, title, to] of [['◀', 'Geser kiri', i - 1], ['▶', 'Geser kanan', i + 1]]) {
        const b = document.createElement('button');
        b.type = 'button';
        b.textContent = label;
        b.title = title;
        b.disabled = to < 0 || to >= items.length;
        b.onclick = (e) => {
          e.stopPropagation();
          if (to < 0 || to >= items.length) return;
          const [x] = items.splice(i, 1);
          items.splice(to, 0, x);
          sync();
          paint();
        };
        row.append(b);
      }

      fig.append(img, cap, row);
      box.append(fig);
    });
  };

  box.addEventListener('dragstart', (e) => {
    const fig = e.target.closest?.('.page-thumb');
    if (fig) dragging = fig.dataset.id;
  });
  box.addEventListener('dragover', (e) => e.preventDefault());
  box.addEventListener('drop', (e) => {
    e.preventDefault();
    const fig = e.target.closest?.('.page-thumb');
    if (!dragging || !fig || fig.dataset.id === dragging) return;
    const from = items.findIndex((o) => o.id === dragging);
    const at = items.findIndex((o) => o.id === fig.dataset.id);
    dragging = null;
    if (from < 0 || at < 0) return;
    const [x] = items.splice(from, 1);
    items.splice(at, 0, x);
    sync();
    paint();
  });

  paint();
}

// ---------- interactive editor (tool `editor`) ----------
/**
 * Overlay editor. Page content is never rewritten — source pages are copied verbatim and
 * elements (text, image/signature, whiteout, ink) are drawn on top. Elements are stored in
 * PDF points with a bottom-left origin, so zoom never shifts them.
 */
let measCtx;

/** Approximate single-line text extents in pt; close enough for hit boxes. */
function measureText(text, size) {
  if (!measCtx) measCtx = document.createElement('canvas').getContext('2d');
  measCtx.font = `${size}px Helvetica, Arial, sans-serif`;
  return [Math.ceil(measCtx.measureText(text || ' ').width) + 2, Math.ceil(size * 1.3)];
}

/** Move an element's node to its PDF position. */
function edPlace(el) {
  const n = el._node;
  if (!n) return;
  n.style.left = `${el.x * edScale}px`;
  n.style.top = `${(edPageSize[1] - el.y - el.h) * edScale}px`;
  n.style.width = `${el.w * edScale}px`;
  n.style.height = `${el.h * edScale}px`;
}

async function renderOne(doc, i, scale, extraRot = 0) {
  const page = await doc.getPage(i + 1);
  const vp = page.getViewport({ scale, rotation: page.rotate + extraRot });
  const c = document.createElement('canvas');
  c.width = vp.width;
  c.height = vp.height;
  await page.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise;
  return c;
}

function edMove(e) {
  const d = edHandlers;
  if (!d) return;
  const el = d.el;
  if (d.kind === 'move') {
    el.x = clamp(d.x0 + (e.clientX - d.cx) / edScale, 0, Math.max(0, edPageSize[0] - el.w));
    el.y = clamp(d.y0 - (e.clientY - d.cy) / edScale, 0, Math.max(0, edPageSize[1] - el.h));
    edPlace(el);
  } else if (d.kind === 'resize') {
    el.w = Math.max(12, d.w0 + (e.clientX - d.cx) / edScale);
    el.h = Math.max(12, d.h0 - (e.clientY - d.cy) / edScale);
    el.y = Math.max(0, d.y0 + d.h0 - el.h);
    el.x = clamp(d.x0, 0, Math.max(0, edPageSize[0] - el.w));
    edPlace(el);
  } else {
    const [x, y] = edToPdf(e);
    if (d.kind === 'ink') el.points.push([x, y]);
    const xs = d.kind === 'rect' ? [d.x0, x] : el.points.map((p) => p[0]);
    const ys = d.kind === 'rect' ? [d.y0, y] : el.points.map((p) => p[1]);
    el.x = Math.min(...xs);
    el.y = Math.min(...ys);
    el.w = Math.max(...xs) - el.x;
    el.h = Math.max(...ys) - el.y;
    if (d.kind === 'rect') edPlace(el);
    else edRebuild?.(el);
  }
}

window.addEventListener('pointermove', edMove);
window.addEventListener('pointerup', () => {
  const d = edHandlers;
  edHandlers = null;
  if (!d) return;
  if (d.kind === 'rect' && (d.el.w < 6 || d.el.h < 6)) {
    elements = elements.filter((x) => x !== d.el);
    edSel = null;
  }
  if (d.kind !== 'move' && d.kind !== 'resize') edMode = 'select';
  edRepaint?.();
});

/** Delete removes the selected element, Ctrl/Cmd+D duplicates it (module-level, editor-only). */
function edKey(e) {
  if (!edSel) return;
  const a = document.activeElement;
  if (a?.isContentEditable || a?.tagName === 'INPUT' || a?.tagName === 'SELECT') return;
  if (e.key === 'Delete' || e.key === 'Backspace') {
    edMark?.();
    elements = elements.filter((x) => x !== edSel);
    edSel = null;
    edRepaint?.();
  } else if ((e.ctrlKey || e.metaKey) && (e.key === 'd' || e.key === 'D')) {
    e.preventDefault();
    edMark?.();
    const el = { ...edSel, points: edSel.points?.map((p) => [...p]), x: edSel.x + 12, y: edSel.y - 12, id: `el${++edSeq}` };
    elements.push(el);
    edSel = el;
    edRepaint?.();
  }
}
window.addEventListener('keydown', edKey);

async function buildEditor(file) {
  const lib = await pdfjs();
  // pdf.js transfers (detaches) the buffer it is given, so hand it copies and keep `bytes` intact
  // for re-rendering thumbnails and for pdf-lib on export.
  const bytes = new Uint8Array(await file.arrayBuffer());
  const doc = await lib.getDocument({ data: bytes.slice() }).promise;
  const urlMap = new Map();
  urlMap.set(bytes, (await renderPages({ arrayBuffer: async () => bytes.slice() }, 'image/jpeg', 0.5, 0.6)).map((b) => URL.createObjectURL(b)));

  epages = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const v = (await doc.getPage(i)).view;
    epages.push({ id: `pg${++edSeq}`, src: i - 1, size: [v[2] - v[0], v[3] - v[1]], rot: 0, bytes, pdoc: doc });
  }
  edActive = 0;

  const box = document.createElement('div');
  box.className = 'editor';
  const bar = document.createElement('div');
  bar.className = 'editor-tools';
  const body = document.createElement('div');
  body.className = 'editor-body';
  const rail = document.createElement('div');
  rail.className = 'ed-rail';
  const stage = document.createElement('div');
  stage.className = 'ed-stage';
  const canvas = document.createElement('div');
  canvas.className = 'ed-canvas';
  const layer = document.createElement('div');
  layer.className = 'ed-layer';
  canvas.append(layer);
  stage.append(canvas);
  body.append(rail, stage);

  const sizeSel = document.createElement('select');
  for (const [l, v] of SIZES_TEXT) sizeSel.append(new Option(l, v));
  sizeSel.title = 'Ukuran teks';

  const inkSel = document.createElement('select');
  for (const [l, v] of [['Tipis', '1.2'], ['Sedang', '2'], ['Tebal', '4']]) inkSel.append(new Option(l, v));
  inkSel.title = 'Ketebalan coret';

  const zoomSel = document.createElement('select');
  zoomSel.title = 'Zoom';
  for (const z of [0.5, 0.7, 1, 1.5]) zoomSel.append(new Option(`${z * 100}%`, String(z)));
  zoomSel.value = String(edScale);
  zoomSel.onchange = () => { edScale = +zoomSel.value; localStorage.setItem('edScale', String(edScale)); paint(); };

  const undoBtn = document.createElement('button');
  undoBtn.type = 'button';
  undoBtn.textContent = '↶ Urungkan';
  undoBtn.onclick = () => undo();

  const redoBtn = document.createElement('button');
  redoBtn.type = 'button';
  redoBtn.textContent = '↷ Ulangi';
  redoBtn.onclick = () => redo();

  const dupeBtn = document.createElement('button');
  dupeBtn.type = 'button';
  dupeBtn.textContent = '⧉ Ganda';
  dupeBtn.title = 'Duplikat elemen (Ctrl+D)';
  dupeBtn.onclick = () => dupe();

  const rotBtn = document.createElement('button');
  rotBtn.type = 'button';
  rotBtn.textContent = '↻ 90°';
  rotBtn.title = 'Putar halaman aktif';
  rotBtn.onclick = () => {
    const p = epages[edActive];
    if (!p) return;
    mark();
    // Display coordinates turn a quarter turn with the page: (dx, dy) -> (dy, oldW - dx).
    const oldW = p.rot % 180 ? p.size[1] : p.size[0];
    p.rot = (p.rot + 90) % 360;
    for (const el of elements) {
      if (el.page !== p.id) continue;
      const { x, y, w, h } = el;
      el.x = y;
      el.y = oldW - x - w;
      el.w = h;
      el.h = w;
      if (el.points) el.points = el.points.map(([px, py]) => [py, oldW - px]);
    }
    paint();
  };

  const fileIn = document.createElement('input');
  fileIn.type = 'file';
  fileIn.accept = 'image/*';
  fileIn.hidden = true;

  const pdfIn = document.createElement('input');
  pdfIn.type = 'file';
  pdfIn.accept = '.pdf,application/pdf';
  pdfIn.hidden = true;
  pdfIn.onchange = async () => {
    const f = pdfIn.files?.[0];
    pdfIn.value = '';
    if (!f) return;
    const imp = await pdfjs();
    const b = new Uint8Array(await f.arrayBuffer());
    const d = await imp.getDocument({ data: b.slice() }).promise;
    mark();
    urlMap.set(b, (await renderPages({ arrayBuffer: async () => b.slice() }, 'image/jpeg', 0.5, 0.6)).map((x) => URL.createObjectURL(x)));
    for (let i = 1; i <= d.numPages; i++) {
      const v = (await d.getPage(i)).view;
      epages.push({ id: `pg${++edSeq}`, src: i - 1, size: [v[2] - v[0], v[3] - v[1]], rot: 0, bytes: b, pdoc: d });
    }
    paint();
  };

  const impBtn = document.createElement('button');
  impBtn.type = 'button';
  impBtn.textContent = '＋ Impor PDF';
  impBtn.title = 'Tambah halaman dari PDF lain';
  impBtn.onclick = () => pdfIn.click();

  const dateBtn = document.createElement('button');
  dateBtn.type = 'button';
  dateBtn.textContent = '📅 Tanggal';
  dateBtn.title = 'Cap tanggal hari ini';
  dateBtn.onclick = () => {
    const [W] = dSize(epages[edActive]);
    mark();
    addTo({ page: epages[edActive].id, type: 'text', x: Math.max(0, W - 130), y: 24, w: 100, h: 16, size: 11, text: new Date().toLocaleDateString('id-ID') });
  };

  // Signature pad: pixels stay transparent so the pasted PNG does not white out the page.
  const pad = document.createElement('div');
  pad.className = 'signpad';
  pad.hidden = true;
  const pc = document.createElement('canvas');
  pc.width = 600;
  pc.height = 200;
  const pctx = pc.getContext('2d');
  pctx.lineWidth = 3;
  pctx.lineCap = 'round';
  pctx.strokeStyle = '#111';
  const usePad = document.createElement('button');
  usePad.type = 'button';
  usePad.textContent = 'Tempel ke halaman';
  const sigBox = document.createElement('input');
  sigBox.type = 'checkbox';
  sigBox.id = 'edsig-save';
  sigBox.checked = true;
  const sigLbl = document.createElement('label');
  sigLbl.className = 'muted';
  sigLbl.htmlFor = 'edsig-save';
  sigLbl.append(sigBox, document.createTextNode(' simpan'));
  const sigUse = document.createElement('button');
  sigUse.type = 'button';
  sigUse.textContent = 'Tanda tangan tersimpan';
  sigUse.hidden = !localStorage.getItem('edsig');
  sigUse.onclick = () => {
    const data = localStorage.getItem('edsig')?.split(',')[1];
    if (data) addImage(Uint8Array.from(atob(data), (c) => c.charCodeAt(0)), 300, 100);
  };
  pad.append(pc, usePad, sigLbl, sigUse);

  const btns = {};
  for (const [mode, label] of [['select', 'Pilih'], ['text', 'Teks'], ['rect', 'Whiteout'], ['redact', 'Redaksi'], ['ink', 'Coret'], ['image', 'Gambar'], ['sign', 'Tanda tangan']]) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = label;
    b.onclick = () => {
      if (mode === 'image') return fileIn.click();
      if (mode === 'sign') {
        pad.hidden = !pad.hidden;
        return;
      }
      edMode = mode;
      layer.classList.toggle('draw', mode !== 'select');
      sync();
    };
    btns[mode] = b;
  }
  const del = document.createElement('button');
  del.type = 'button';
  del.textContent = 'Hapus elemen';
  del.onclick = () => {
    if (!edSel) return;
    mark();
    elements = elements.filter((x) => x !== edSel);
    edSel = null;
    paintEls();
  };
  bar.append(...Object.values(btns), del, sizeSel, inkSel, zoomSel, rotBtn, undoBtn, redoBtn, dupeBtn, impBtn, dateBtn, fileIn, pdfIn);
  box.append(bar, body, pad);
  opts.append(box);

  /** Snapshot the editor so `undo` can restore it. Shallow clone; ink point lists are copied. */
  const snap = () => ({
    epages: epages.map((p) => ({ ...p })),
    elements: elements.map((e) => ({ ...e, points: e.points?.map((p) => [...p]) })),
  });
  let edFut = [];
  const mark = () => {
    edHist.push(snap());
    if (edHist.length > 50) edHist.shift();
    edFut = [];
  };
  const undo = () => {
    const s = edHist.pop();
    if (!s) return;
    edFut.push(snap());
    epages = s.epages;
    elements = s.elements;
    edSel = null;
    edActive = clamp(edActive, 0, epages.length - 1);
    paint();
  };
  const redo = () => {
    const s = edFut.pop();
    if (!s) return;
    edHist.push(snap());
    epages = s.epages;
    elements = s.elements;
    edSel = null;
    edActive = clamp(edActive, 0, epages.length - 1);
    paint();
  };
  const dupe = () => {
    if (!edSel) return;
    mark();
    addTo({ ...edSel, points: edSel.points?.map((p) => [...p]), x: edSel.x + 12, y: edSel.y - 12 });
  };
  edMark = mark;

  const sync = () => {
    for (const [mode, b] of Object.entries(btns)) b.classList.toggle('on', mode === edMode);
    del.disabled = !edSel;
    undoBtn.disabled = !edHist.length;
    redoBtn.disabled = !edFut.length;
    dupeBtn.disabled = !edSel;
    rotBtn.disabled = !epages[edActive];
    layer.classList.toggle('draw', edMode !== 'select');
  };

  const toPdf = (e) => {
    const r = canvas.getBoundingClientRect();
    return [(e.clientX - r.left) / edScale, edPageSize[1] - (e.clientY - r.top) / edScale];
  };
  edToPdf = toPdf;

  const startDrag = (e, el) => {
    if (edMode !== 'select') return;
    e.stopPropagation();
    edSel = el;
    edHandlers = { kind: 'move', el, cx: e.clientX, cy: e.clientY, x0: el.x, y0: el.y };
    edRepaint?.();
  };
  const startResize = (e, el) => {
    e.stopPropagation();
    edSel = el;
    edHandlers = { kind: 'resize', el, cx: e.clientX, cy: e.clientY, x0: el.x, y0: el.y, w0: el.w, h0: el.h };
    edRepaint?.();
  };
  const addTo = (el) => {
    el.id = `el${++edSeq}`;
    elements.push(el);
    edSel = el;
    edMode = 'select';
    paintEls();
    return el;
  };
  const addImage = (bytes, nw, nh) => {
    const [W, H] = dSize(epages[edActive]);
    const w = Math.min(W * 0.4, nw);
    const h = (nh / nw) * w;
    addTo({ page: epages[edActive].id, type: 'img', x: (W - w) / 2, y: (H - h) / 2, w, h, bytes });
  };

  /** Build the overlay node for one element (no append). */
  const buildEl = (el) => {
    const n = document.createElement('div');
    n.className = `ed-el ${el.type}${el === edSel ? ' on' : ''}`;
    if (el.type === 'text') {
      n.textContent = el.text;
      n.contentEditable = 'true';
      n.style.fontSize = `${el.size * edScale}px`;
      n.addEventListener('blur', () => {
        el.text = (n.textContent || '').trim() || 'Teks';
        n.textContent = el.text;
        [el.w, el.h] = measureText(el.text, el.size);
        edPlace(el);
      });
      const grip = document.createElement('span');
      grip.className = 'ed-grip';
      grip.textContent = '⠿';
      grip.title = 'Geser';
      grip.onpointerdown = (e) => startDrag(e, el);
      n.append(grip);
    } else if (el.type === 'img') {
      const im = document.createElement('img');
      im.src = URL.createObjectURL(new Blob([el.bytes], { type: 'image/png' }));
      n.append(im);
      n.onpointerdown = (e) => startDrag(e, el);
    } else if (el.type === 'rect' || el.type === 'redact') {
      n.onpointerdown = (e) => startDrag(e, el);
    } else {
      const c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(el.w * edScale));
      c.height = Math.max(1, Math.round(el.h * edScale));
      const cx = c.getContext('2d');
      cx.lineWidth = Math.max(1, (el.th ?? 2) * edScale);
      cx.lineCap = 'round';
      cx.strokeStyle = '#111827';
      cx.beginPath();
      el.points.forEach(([px, py], i) => {
        const sx = (px - el.x) * edScale;
        const sy = (el.y + el.h - py) * edScale;
        if (i) cx.lineTo(sx, sy);
        else cx.moveTo(sx, sy);
      });
      cx.stroke();
      n.append(c);
      n.onpointerdown = (e) => startDrag(e, el);
    }
    if (el.type === 'img' || el.type === 'rect' || el.type === 'redact') {
      const h = document.createElement('div');
      h.className = 'ed-handle';
      h.title = 'Ubah ukuran';
      h.onpointerdown = (e) => startResize(e, el);
      n.append(h);
    }
    return n;
  };

  const paintEls = () => {
    layer.replaceChildren();
    for (const el of elements) {
      if (el.page !== epages[edActive]?.id) continue;
      const n = buildEl(el);
      el._node = n;
      edPlace(el);
      layer.append(n);
    }
    sync();
  };
  edRepaint = paintEls;
  edRebuild = (el) => {
    const n = buildEl(el);
    el._node.replaceWith(n);
    el._node = n;
    edPlace(el);
  };

  const paintRail = () => {
    rail.replaceChildren();
    if (!epages.length) {
      epages.push({ id: `pg${++edSeq}`, src: null, size: [595.28, 841.89] });
      edActive = 0;
    }
    edActive = clamp(edActive, 0, epages.length - 1);
    epages.forEach((p, i) => {
      const fig = document.createElement('figure');
      fig.className = `page-thumb ed-page${i === edActive ? ' on' : ''}`;
      fig.draggable = true;
      fig.dataset.i = i;
      const im = document.createElement('img');
      if (p.src != null) im.src = urlMap.get(p.bytes)?.[p.src];
      im.alt = `Halaman ${i + 1}`;
      const cap = document.createElement('figcaption');
      cap.textContent = `${i + 1}`;
      const row = document.createElement('div');
      row.className = 'thumb-btns';
      for (const [label, title, fn] of [
        ['⧉', 'Duplikat', () => epages.splice(i + 1, 0, { id: `pg${++edSeq}`, src: p.src, size: p.size, rot: p.rot, bytes: p.bytes, pdoc: p.pdoc })],
        ['✕', 'Hapus', () => {
          elements = elements.filter((e) => e.page !== p.id);
          epages.splice(i, 1);
        }],
      ]) {
        const b = document.createElement('button');
        b.type = 'button';
        b.textContent = label;
        b.title = title;
        b.onclick = (ev) => { ev.stopPropagation(); mark(); fn(); paint(); };
        row.append(b);
      }
      fig.append(im, cap, row);
      fig.onclick = () => { edActive = i; edSel = null; paint(); };
      rail.append(fig);
    });
    const add = document.createElement('button');
    add.type = 'button';
    add.className = 'ed-add';
    add.textContent = '+ halaman kosong';
    add.onclick = () => {
      const [W, H] = dSize(epages[edActive]);
      mark();
      epages.splice(edActive + 1, 0, { id: `pg${++edSeq}`, src: null, size: [W, H], rot: 0 });
      edActive += 1;
      paint();
    };
    rail.append(add);
  };

  /** Displayed page size: a quarter turn swaps width and height. */
  const dSize = (p) => (p.rot % 180 ? [p.size[1], p.size[0]] : p.size);

  const paintStage = async () => {
    const pg = epages[edActive];
    if (!pg) return;
    edPageSize = dSize(pg);
    canvas.style.width = `${Math.round(edPageSize[0] * edScale)}px`;
    canvas.style.height = `${Math.round(edPageSize[1] * edScale)}px`;
    const nodes = [];
    if (pg.src != null) nodes.push(await renderOne(pg.pdoc ?? doc, pg.src, 1.5, pg.rot));
    nodes.push(layer);
    canvas.replaceChildren(...nodes);
    paintEls();
  };

  const paint = () => {
    paintRail();
    paintStage();
    sync();
  };

  // Drawing on empty stage space (text / whiteout / ink).
  layer.addEventListener('pointerdown', (e) => {
    if (edMode === 'select' || e.target.closest('.ed-el')) return;
    mark();
    const [x, y] = toPdf(e);
    if (edMode === 'text') {
      const size = +sizeSel.value;
      const [w, h] = measureText('Teks', size);
      const el = addTo({ page: epages[edActive].id, type: 'text', x, y, w, h, size, text: '' });
      const n = el._node;
      if (n) {
        n.focus();
        const sel = document.getSelection();
        sel?.removeAllRanges();
        const r = document.createRange();
        r.selectNodeContents(n);
        sel?.addRange(r);
      }
      return;
    }
    const el = edMode === 'rect' || edMode === 'redact'
      ? { page: epages[edActive].id, type: edMode, x, y, w: 0, h: 0 }
      : { page: epages[edActive].id, type: 'ink', x, y, w: 0, h: 0, th: +inkSel.value, points: [[x, y]] };
    el.id = `el${++edSeq}`;
    elements.push(el);
    edSel = el;
    paintEls();
    edHandlers = { kind: el.type === 'redact' ? 'rect' : edMode, el, cx: e.clientX, cy: e.clientY, x0: x, y0: y };
  });

  fileIn.onchange = async () => {
    const f = fileIn.files?.[0];
    fileIn.value = '';
    if (!f) return;
    const bmp = await createImageBitmap(f);
    const c = document.createElement('canvas');
    c.width = bmp.width;
    c.height = bmp.height;
    c.getContext('2d').drawImage(bmp, 0, 0);
    const blob = await new Promise((r) => c.toBlob(r, 'image/png'));
    addImage(new Uint8Array(await blob.arrayBuffer()), bmp.width, bmp.height);
  };

  let padDown = false;
  const padAt = (e) => {
    const r = pc.getBoundingClientRect();
    return [(e.clientX - r.left) * pc.width / r.width, (e.clientY - r.top) * pc.height / r.height];
  };
  pc.onpointerdown = (e) => {
    padDown = true;
    pc.setPointerCapture(e.pointerId);
    const [x, y] = padAt(e);
    pctx.beginPath();
    pctx.moveTo(x, y);
  };
  pc.onpointermove = (e) => {
    if (!padDown) return;
    const [x, y] = padAt(e);
    pctx.lineTo(x, y);
    pctx.stroke();
  };
  pc.onpointerup = () => { padDown = false; };
  usePad.onclick = async () => {
    const url = pc.toDataURL('image/png');
    if (sigBox.checked) {
      try { localStorage.setItem('edsig', url); sigUse.hidden = false; } catch { /* quota */ }
    }
    addImage(Uint8Array.from(atob(url.split(',')[1]), (c) => c.charCodeAt(0)), 300, 100);
    pad.hidden = true;
  };

  paint();
  setStatus('Tambahkan elemen, geser/ubah ukuran, susun halaman, lalu klik proses.');
}

/** Flatten the editor state into a new PDF: copy pages verbatim, then draw elements on top. */
async function exportEditor(file) {
  const { PDFDocument, StandardFonts, rgb, degrees } = await pdflib();
  const out = await PDFDocument.create();
  const font = await out.embedFont(StandardFonts.Helvetica);
  if (!epages[0]) throw new Error('Tidak ada halaman');
  // Pages may come from several source PDFs (import), so load each distinct one lazily.
  const sources = new Map();
  const srcOf = async (p) => {
    if (!p.bytes) return null;
    if (!sources.has(p.bytes)) sources.set(p.bytes, await PDFDocument.load(p.bytes, { ignoreEncryption: true }));
    return sources.get(p.bytes);
  };
  for (const p of epages) {
    const src = await srcOf(p);
    const boxes = elements.filter((e) => e.page === p.id && e.type === 'redact');
    // Permanent redaction: burn the boxes into the pixels so the original text is gone, not just covered.
    // ponytail: only for unrotated pages; rotated pages keep the black box as vector art.
    if (boxes.length && !p.rot && p.bytes && p.src != null) {
      const [cv] = (await rasterCanvasPages({ arrayBuffer: async () => p.bytes.slice() }, 2)).splice(p.src, 1);
      const cx = cv.getContext('2d');
      cx.fillStyle = '#000';
      for (const e of boxes) cx.fillRect(e.x * 2, (p.size[1] - e.y - e.h) * 2, e.w * 2, e.h * 2);
      const blob = await new Promise((r) => cv.toBlob(r, 'image/jpeg', 0.85));
      out.addPage(p.size).drawImage(await out.embedJpg(new Uint8Array(await blob.arrayBuffer())), { x: 0, y: 0, width: p.size[0], height: p.size[1] });
    } else if (p.src == null || !src) out.addPage(p.size);
    else out.addPage((await out.copyPages(src, [p.src]))[0]);
  }
  epages.forEach((p, i) => { if (p.rot) out.getPage(i).setRotation(degrees(p.rot)); });

  // Elements live in displayed coordinates; map them back into the unrotated page box.
  const invPt = (p, x, y) => {
    const [W, H] = p.size;
    if (!p.rot) return [x, y];
    if (p.rot === 90) return [W - y, x];
    if (p.rot === 180) return [W - x, H - y];
    return [y, H - x];
  };
  const invRect = (p, e) => {
    const [W, H] = p.size;
    if (!p.rot) return e;
    if (p.rot === 90) return { x: W - e.y - e.h, y: e.x, w: e.h, h: e.w };
    if (p.rot === 180) return { x: W - e.x - e.w, y: H - e.y - e.h, w: e.w, h: e.h };
    return { x: e.y, y: H - e.x - e.w, w: e.h, h: e.w };
  };

  const cache = new Map();
  const index = new Map(epages.map((p, i) => [p.id, i]));
  for (const el of elements) {
    const page = out.getPage(index.get(el.page) ?? -1);
    if (!page) continue;
    const p = epages[index.get(el.page)];
    if (el.type === 'text') {
      if (!el.text.trim()) continue;
      const [tx, ty] = invPt(p, el.x, el.y);
      page.drawText(el.text, { x: tx, y: ty, size: el.size, font, color: rgb(0.06, 0.1, 0.2) });
    } else if (el.type === 'rect') {
      const g = invRect(p, el);
      page.drawRectangle({ x: g.x, y: g.y, width: g.w, height: g.h, color: rgb(1, 1, 1) });
    } else if (el.type === 'redact') {
      const g = invRect(p, el);
      page.drawRectangle({ x: g.x, y: g.y, width: g.w, height: g.h, color: rgb(0, 0, 0) });
    } else if (el.type === 'img') {
      if (!cache.has(el.bytes)) cache.set(el.bytes, await out.embedPng(el.bytes));
      const g = invRect(p, el);
      page.drawImage(cache.get(el.bytes), { x: g.x, y: g.y, width: g.w, height: g.h });
    } else {
      const pts = el.points.map(([px, py]) => invPt(p, px, py));
      pts.forEach((pt, i) => {
        if (!i) return;
        page.drawLine({
          start: { x: pts[i - 1][0], y: pts[i - 1][1] },
          end: { x: pt[0], y: pt[1] },
          thickness: el.th ?? 2,
          color: rgb(0.06, 0.1, 0.2),
        });
      });
    }
  }
  return { name: `${baseName(file.name)}-edit.pdf`, blob: await savePdf(out) };
}

/** Cek file cocok dengan accept alat (MIME atau ekstensi). */
function matchesAccept(file) {
  const a = tool.accept;
  if (!a) return true;
  const name = file.name.toLowerCase();
  return a.split(',').some((rule) => {
    const r = rule.trim().toLowerCase();
    if (!r) return false;
    if (r.startsWith('.')) return name.endsWith(r);
    if (r.endsWith('/*')) return file.type.startsWith(r.slice(0, -1));
    return file.type === r || (r === 'application/pdf' && name.endsWith('.pdf'));
  });
}

function chooseFiles(list) {
  picked = [...list];
  if (!picked.length) return;
  result.innerHTML = '';
  order = [];
  epages = [];
  elements = [];
  edSel = null;
  edMode = 'select';
  edHist = [];
  panel.hidden = false;
  fname.textContent = picked.length > 1 ? `${picked.length} file` : picked[0].name;
  fsize.textContent = formatBytes(picked.reduce((s, f) => s + f.size, 0));

  const bad = picked.filter((f) => !matchesAccept(f));
  if (bad.length) {
    go.disabled = true;
    const want = acceptLabel() || 'format yang didukung';
    setStatus(`${bad.length} file tidak cocok dengan alat ini (${want}).`, true);
    return;
  }

  const read = renderOpts();

  if (tool.id === 'convert') {
    const kind = kindOf(picked[0]);
    if (!kind) {
      go.disabled = true;
      setStatus('Tipe file tidak didukung.', true);
      return;
    }
    opts.innerHTML = '';
    const wrap = document.createElement('label');
    wrap.className = 'muted';
    wrap.textContent = 'Ke format';
    const sel = document.createElement('select');
    sel.id = 'opt-fmt';
    for (const t of TARGETS[kind]) sel.append(new Option(t.toUpperCase(), t));
    wrap.append(sel);
    opts.append(wrap);
    read.fmt = () => sel.value;
    go.onclick = () => run(() => convertOne(picked[0], kind, sel.value));
  } else if (tool.id === 'img2pdf') {
    go.onclick = () => run(() => imagesToPdf(picked));
  } else if (tool.id === 'pdf2jpg') {
    go.onclick = () => run(() => pdfToImages(picked[0]));
  } else if (tool.id === 'img') {
    go.onclick = () => run(() => convertImages(picked, read));
  } else if (['video', 'audio', 'doc'].includes(tool.id)) {
    const kind = tool.id;
    go.onclick = () => run(() => convertOne(picked[0], kind, read.fmt?.() ?? TARGETS[kind][0]));
  } else if (tool.id === 'merge') {
    go.onclick = () => run(() => pdfTool('merge', picked, read));
    buildMergeEditor(picked).catch((e) => setStatus(`Pratinjau gagal: ${e.message || e}`, true));
  } else if (tool.id === 'urut') {
    go.onclick = () => run(() => pdfTool('urut', picked, read));
    buildOrderEditor(picked[0]).catch((e) => setStatus(`Pratinjau gagal: ${e.message || e}`, true));
  } else if (tool.id === 'editor') {
    drop.hidden = true;
    changeFile.hidden = false;
    go.onclick = () => run(() => exportEditor(picked[0]));
    buildEditor(picked[0]).catch((e) => setStatus(`Editor gagal dibuka: ${e.message || e}`, true));
  } else if (tool.id === 'tanda') {
    go.onclick = () => run(() => pdfTool('tanda', picked, read));
    buildSignPad();
  } else if (tool.id === 'zip') {
    go.onclick = () => run(() => archive(read.mode()));
  } else if (tool.id === 'banding') {
    go.onclick = () => run(() => comparePdfs(picked));
  } else {
    go.onclick = () => run(() => pdfTool(tool.id, picked, read));
  }
  go.disabled = false;
  setStatus('');
}

async function run(task) {
  go.disabled = true;
  result.innerHTML = '';
  setStatus('Memproses…');
  try {
    const out = await task();
    showResult(out);
    const total = out.links?.length ? out.links.reduce((s, l) => s + l.blob.size, 0) : out.blob?.size ?? 0;
    setStatus(`Selesai — ${formatBytes(total)}`);
  } catch (e) {
    console.error(e);
    setStatus(`Gagal: ${e.message || e}`, true);
  } finally {
    go.disabled = false;
  }
}

function anchors(list, cls) {
  const box = document.createElement('div');
  box.className = cls;
  for (const { name, blob } of list) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.textContent = `⬇ ${name}`;
    box.append(a);
  }
  return box;
}

function showResult({ name, blob, previews, links }) {
  result.innerHTML = '';
  if (blob) result.append(anchors([{ name, blob }], 'main-link'));
  if (links?.length) result.append(anchors(links, 'preview'));

  if (previews?.length) {
    const grid = document.createElement('div');
    grid.className = 'preview';
    previews.forEach((b, i) => {
      const fig = document.createElement('figure');
      const img = document.createElement('img');
      img.alt = `Pratinjau halaman ${i + 1}`;
      img.src = URL.createObjectURL(b);
      const cap = document.createElement('figcaption');
      cap.textContent = `Halaman ${i + 1}`;
      fig.append(img, cap);
      if (!links?.length) {
        const a = document.createElement('a');
        a.href = img.src;
        a.download = `page-${i + 1}.png`;
        a.textContent = 'Unduh PNG';
        fig.append(a);
      }
      grid.append(fig);
    });
    result.append(grid);
  }
}

// ---------- generic convert ----------
function convertOne(file, kind, fmt) {
  const job = { image: convertImage, audio: convertAudio, video: convertVideo, pdf: convertPdf, doc: convertDoc }[kind];
  return job(file, fmt);
}

// ---------- Image ----------
async function convertImage(file, fmt, opt = {}) {
  const img = await createImageBitmap(file);
  const base = baseName(file.name);
  const k = opt.max > 0 ? Math.min(1, opt.max / Math.max(img.width, img.height)) : 1;
  const w = Math.max(1, Math.round(img.width * k));
  const h = Math.max(1, Math.round(img.height * k));

  if (fmt === 'pdf') {
    // JPEG is the only pixel format a minimal PDF can embed directly.
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    c.getContext('2d').drawImage(img, 0, 0, w, h);
    const jpegBlob = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.92));
    return { name: `${base}.pdf`, blob: jpegToPdf(new Uint8Array(await jpegBlob.arrayBuffer()), w, h) };
  }

  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  c.getContext('2d').drawImage(img, 0, 0, w, h);
  const blob = await encodeUnder(c, MIME[fmt], opt.target);
  if (!blob) throw new Error(`Browser tidak mendukung ${fmt.toUpperCase()}`);
  return { name: `${base}.${fmt === 'jpeg' ? 'jpg' : fmt}`, blob };
}

/** Convert one or many images; several inputs come back as a list of downloads. */
async function convertImages(files, read) {
  const fmt = read.fmt?.() ?? 'jpeg';
  const opt = { max: parseInt(read.max?.() ?? '', 10) || 0, target: parseInt(read.target?.() ?? '', 10) || 0 };
  const out = [];
  for (const f of files) out.push(await convertImage(f, fmt, opt));
  return out.length === 1 ? out[0] : { links: out };
}

// ---------- Audio ----------
async function convertAudio(file) {
  const ac = new OfflineAudioContext(1, 1, 44100);
  const buf = await ac.decodeAudioData(await file.arrayBuffer());
  const chans = Array.from({ length: buf.numberOfChannels }, (_, i) => buf.getChannelData(i));
  return { name: `${baseName(file.name)}.wav`, blob: encodeWav(chans, buf.sampleRate) };
}

// ---------- Video ----------
async function convertVideo(file, fmt) {
  const mime = pickVideoMime(fmt, (m) => window.MediaRecorder?.isTypeSupported?.(m));
  if (!mime) throw new Error(`Browser tidak mendukung ekspor ${fmt.toUpperCase()}`);

  const video = document.createElement('video');
  video.src = URL.createObjectURL(file);
  video.muted = true;
  await new Promise((res, rej) => {
    video.onloadedmetadata = res;
    video.onerror = () => rej(new Error('Gagal membaca video'));
  });

  const rec = new MediaRecorder(video.captureStream(), { mimeType: mime });
  const chunks = [];
  rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
  const done = new Promise((res) => { rec.onstop = res; });

  rec.start();
  await video.play();
  await new Promise((res) => { video.onended = res; });
  rec.stop();
  await done;

  return { name: `${baseName(file.name)}.${fmt}`, blob: new Blob(chunks, { type: mime }) };
}

// ---------- pdf.js / pdf-lib, loaded on demand ----------
async function pdfjs() {
  const m = await import('./vendor/pdf.min.mjs');
  m.GlobalWorkerOptions.workerSrc = './vendor/pdf.worker.min.mjs';
  return m;
}

async function pdflib() {
  return import('./vendor/pdf-lib.mjs');
}

/** Render every page of a PDF to a Blob of `type` (image/png | image/jpeg). */
async function renderPages(file, type, scale = 2, quality = 0.92) {
  const lib = await pdfjs();
  const doc = await lib.getDocument({ data: await file.arrayBuffer() }).promise;
  const out = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const vp = page.getViewport({ scale });
    const c = document.createElement('canvas');
    c.width = vp.width; c.height = vp.height;
    await page.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise;
    out.push(await new Promise((r) => c.toBlob(r, type, quality)));
  }
  return out;
}

/** Rasterize every page to a canvas (no encode) so compress can re-encode cheaply. */
async function rasterCanvasPages(file, scale, gray = false) {
  const lib = await pdfjs();
  const doc = await lib.getDocument({ data: await file.arrayBuffer() }).promise;
  const out = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const vp = page.getViewport({ scale });
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.ceil(vp.width));
    c.height = Math.max(1, Math.ceil(vp.height));
    const ctx = c.getContext('2d');
    if (gray) ctx.filter = 'grayscale(1)';
    await page.render({ canvasContext: ctx, viewport: vp }).promise;
    out.push(c);
  }
  return out;
}

/** Bounding box + coverage of non-white pixels on a canvas (scan pages for auto-crop/blank). */
function inkStats(ctx, w, h) {
  const d = ctx.getImageData(0, 0, w, h).data;
  let x0 = w, y0 = h, x1 = -1, y1 = -1, n = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const k = (y * w + x) * 4;
      if (d[k + 3] < 16) continue;
      if (d[k] < 245 || d[k + 1] < 245 || d[k + 2] < 245) {
        n++;
        if (x < x0) x0 = x; if (x > x1) x1 = x;
        if (y < y0) y0 = y; if (y > y1) y1 = y;
      }
    }
  }
  return x1 < 0 ? { n: 0, ratio: 0, x0, y0, x1, y1, w: 0, h: 0 } : { n, ratio: n / (w * h), x0, y0, x1, y1, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}

/** Rasterize given 0-based pages small (one pdf.js load) and measure ink; pt = px / scale. */
async function inkPages(file, pages, scale = 0.5) {
  const lib = await pdfjs();
  const doc = await lib.getDocument({ data: await file.arrayBuffer() }).promise;
  const out = [];
  for (const i of pages) {
    const page = await doc.getPage(i + 1);
    const vp = page.getViewport({ scale });
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.ceil(vp.width)); c.height = Math.max(1, Math.ceil(vp.height));
    const ctx = c.getContext('2d');
    await page.render({ canvasContext: ctx, viewport: vp }).promise;
    out.push({ ...inkStats(ctx, c.width, c.height), scale });
  }
  return out;
}

/** Re-encode a canvas down to <= targetKB by lowering JPEG quality (returns original on give-up). */
async function encodeUnder(canvas, type, targetKB) {
  let blob = await new Promise((r) => canvas.toBlob(r, type, 0.92));
  if (!targetKB) return blob;
  let q = 0.92;
  while (blob && blob.size > targetKB * 1024 && q > 0.28) {
    q -= 0.12;
    blob = await new Promise((r) => canvas.toBlob(r, type, q));
  }
  return blob;
}

async function convertPdf(file, fmt = 'png') {
  const base = baseName(file.name);
  const imgs = await renderPages(file, fmt === 'jpeg' ? 'image/jpeg' : 'image/png');
  const ext = fmt === 'jpeg' ? 'jpg' : 'png';
  if (imgs.length === 1) return { name: `${base}.${ext}`, blob: imgs[0] };
  return { previews: imgs, links: imgs.map((b, i) => ({ name: `${base}-${i + 1}.${ext}`, blob: b })) };
}

async function pdfToImages(file) {
  return convertPdf(file, 'jpeg');
}

// ---------- pdf-lib tools ----------
async function loadPdf(file, password) {
  const { PDFDocument } = await pdflib();
  return PDFDocument.load(await file.arrayBuffer(), { ignoreEncryption: true, ...(password ? { password } : {}) });
}

async function savePdf(doc) {
  return new Blob([await doc.save()], { type: MIME.pdf });
}

async function pdfTool(id, files, read) {
  const { PDFDocument, StandardFonts, degrees, rgb } = await pdflib();
  const first = baseName(files[0].name);

  if (id === 'merge') {
    if (files.length < 2) throw new Error('Pilih minimal 2 file PDF');
    const out = await PDFDocument.create();
    for (const f of files) {
      const src = await loadPdf(f);
      (await out.copyPages(src, src.getPageIndices())).forEach((p) => out.addPage(p));
    }
    return { name: 'gabungan.pdf', blob: await savePdf(out) };
  }

  if (id === 'compress') {
    const gray = read.gray?.() === '1';
    const target = Math.max(0, parseInt(read.target?.() ?? '', 10) || 0);
    const enc = async (cvs, q) => pagesToPdf(await Promise.all(cvs.map((c) => new Promise((r) => c.toBlob(r, 'image/jpeg', q)))));
    let scale = 1.6;
    let canvases = await rasterCanvasPages(files[0], scale, gray);
    let q = +(read.q?.() ?? 0.7);
    let blob = await enc(canvases, q);
    // Canvas is rendered once; only the (cheap) JPEG encode is repeated, with one extra downscale round.
    // ponytail: best-effort — floors at JPEG q0.3 / scale 0.35, so very small targets may be missed.
    for (let round = 0; round < 3 && target && blob.size > target * 1024; round++) {
      while (q > 0.3 && blob.size > target * 1024) {
        q = Math.max(0.3, q - 0.15);
        blob = await enc(canvases, q);
      }
      if (blob.size > target * 1024) {
        scale = Math.max(0.35, scale * 0.6);
        canvases = await rasterCanvasPages(files[0], scale, gray);
        q = 0.5;
        blob = await enc(canvases, q);
      }
    }
    return { name: `${first}-kompres.pdf`, blob };
  }

  if (id === 'crop') {
    const m = Math.max(0, +read.m() || 0);
    const doc = await loadPdf(files[0]);
    const boxes = read.mode?.() === 'auto' ? await inkPages(files[0], [...doc.getPageIndices()]) : null;
    doc.getPages().forEach((p, i) => {
      const { width, height } = p.getMediaBox();
      let box = { x: m, y: m, width: Math.max(1, width - 2 * m), height: Math.max(1, height - 2 * m) };
      const b = boxes?.[i];
      if (b && b.n) {
        const k = 1 / b.scale;
        const x = Math.max(0, b.x0 * k - m);
        const y = Math.max(0, height - (b.y0 + b.h) * k - m);
        box = {
          x,
          y,
          width: Math.max(1, Math.min(width - x, b.w * k + 2 * m)),
          height: Math.max(1, Math.min(height - y, b.h * k + 2 * m)),
        };
      }
      p.setCropBox(box.x, box.y, box.width, box.height);
    });
    return { name: `${first}-crop.pdf`, blob: await savePdf(doc) };
  }

  if (id === 'unlock') {
    const pw = read.pw() || undefined;
    let doc;
    try {
      doc = await loadPdf(files[0], pw);
    } catch (e) {
      throw new Error(/password/i.test(e.message) ? 'Password salah' : e.message);
    }
    return { name: `${first}-terbuka.pdf`, blob: await savePdf(doc) };
  }

  if (id === 'protect') {
    const pw = read.pw().trim();
    if (!pw) throw new Error('Isi password');
    const doc = await loadPdf(files[0]);
    await doc.encrypt({ userPassword: pw, ownerPassword: pw, permissions: { printing: 'highResolution', copying: false, modifying: false } });
    return { name: `${first}-terkunci.pdf`, blob: await savePdf(doc) };
  }

  if (id === 'img2pdf') throw new Error('unreachable');

  const src = await loadPdf(files[0]);
  const total = src.getPageCount();
  const pages = read.pages ? parsePages(read.pages(), total) : [...Array(total).keys()];

  if (id === 'tanda') {
    if (!signature) throw new Error('Gambar tanda tangan dulu di kotak');
    const img = await src.embedPng(signature);
    const w = +(read.size?.() ?? 140);
    const h = (w * img.height) / img.width;
    const page = src.getPage(pagePick(total, read.hal?.()));
    const { width: W, height: H } = page.getSize();
    const { x, y } = cornerXY(w, h, W, H, read.pos?.() ?? 'br');
    page.drawImage(img, { x, y, width: w, height: h });
    return { name: `${first}-tanda.pdf`, blob: await savePdf(src) };
  }

  if (id === 'teks') {
    const txt = (read.text?.() ?? '').trim();
    if (!txt) throw new Error('Isi teksnya dulu');
    const font = await src.embedFont(StandardFonts.Helvetica);
    const size = +(read.size?.() ?? 18);
    const pos = read.pos?.() ?? 'bl';
    const col = (read.color?.() ?? '0.85,0.13,0.11').split(',').map(Number);
    const list = read.hal() ? [pagePick(total, read.hal())] : [...Array(total).keys()];
    for (const i of list) {
      const p = src.getPage(i);
      const { width: W, height: H } = p.getSize();
      const { x, y } = cornerXY(font.widthOfTextAtSize(txt, size), font.heightAtSize(size), W, H, pos);
      p.drawText(txt, { x, y, size, font, color: rgb(...col) });
    }
    return { name: `${first}-teks.pdf`, blob: await savePdf(src) };
  }

  if (id === 'kosong') {
    if ((read.mode?.() ?? 'add') === 'del') {
      const th = Math.max(0, +read.th?.() || 0);
      const ink = th ? await inkPages(files[0], [...Array(total).keys()]) : null;
      const kill = [];
      for (let i = 0; i < total; i++) {
        const blank = ink ? ink[i].ratio * 100 <= th : await pageIsBlank(src, i);
        if (blank) kill.push(i);
      }
      if (!kill.length) throw new Error('Tidak ada halaman kosong yang terdeteksi');
      if (kill.length === total) throw new Error('Semua halaman terdeteksi kosong — dibatalkan');
      for (const i of kill.reverse()) src.removePage(i);
      return { name: `${first}-bersih.pdf`, blob: await savePdf(src) };
    }
    const n = +(read.n?.() ?? 1);
    const at = read.at?.() ? Math.min(total, Math.max(0, parseInt(read.at(), 10))) : total;
    const size = read.size?.() === 'a4' ? [595.28, 841.89] : src.getPage(at ? at - 1 : 0).getSize();
    for (let k = 0; k < n; k++) src.insertPage(at + k, size);
    return { name: `${first}-selip.pdf`, blob: await savePdf(src) };
  }

  if (id === 'gambar') {
    const lib = await pdfjs();
    const doc = await lib.getDocument({ data: await files[0].arrayBuffer() }).promise;
    const links = [];
    for (let p = 1; p <= doc.numPages; p++) {
      const page = await doc.getPage(p);
      const ops = await page.getOperatorList();
      for (let k = 0; k < ops.fnArray.length; k++) {
        const inline = ops.fnArray[k] === lib.OPS.paintInlineImageXObject;
        if (!inline && ops.fnArray[k] !== lib.OPS.paintImageXObject) continue;
        const arg = ops.argsArray[k][0];
        const img = inline || typeof arg !== 'string' ? arg : await new Promise((res) => { try { page.objs.get(arg, res); } catch { res(null); } });
        const canvas = img && pixelsToCanvas(img);
        if (!canvas) continue;
        const blob = await new Promise((res) => canvas.toBlob(res, 'image/png'));
        links.push({ name: `${first}-hal${p}-${links.length + 1}.png`, blob });
      }
    }
    if (!links.length) throw new Error('Tidak ada gambar tertanam yang bisa diambil');
    return { links, previews: links.map((l) => l.blob) };
  }

  if (id === 'pdf2txt') {
    const lib = await pdfjs();
    const doc = await lib.getDocument({ data: await files[0].arrayBuffer() }).promise;
    const parts = [];
    for (let p = 1; p <= doc.numPages; p++) {
      const tc = await (await doc.getPage(p)).getTextContent();
      parts.push(tc.items.map((i) => i.str).join(' ').replace(/\s+/g, ' ').trim());
    }
    const text = parts.join('\n\n').trim();
    if (!text) throw new Error('PDF ini tidak punya teks (mungkin hasil scan)');
    if (read.fmt?.() === 'docx') return { name: `${first}.docx`, blob: await txtToDocx(text) };
    return { name: `${first}.txt`, blob: new Blob([text + '\n'], { type: MIME.txt }) };
  }

  if (id === 'split') {
    const mode = read.mode?.() ?? 'page';
    const nRaw = Math.max(1, parseInt(read.n?.() ?? '1', 10) || 1);
    let groups;
    if (mode === 'chunk') {
      groups = [];
      for (let i = 0; i < total; i += nRaw) groups.push([...Array(Math.min(nRaw, total - i)).keys()].map((k) => i + k));
    } else if (mode === 'count') {
      const per = Math.ceil(total / Math.min(nRaw, total));
      groups = [];
      for (let i = 0; i < total; i += per) groups.push([...Array(Math.min(per, total - i)).keys()].map((k) => i + k));
    } else {
      groups = [...Array(total).keys()].map((i) => [i]);
    }
    const links = [];
    for (let g = 0; g < groups.length; g++) {
      const doc = await PDFDocument.create();
      (await doc.copyPages(src, groups[g])).forEach((p) => doc.addPage(p));
      links.push({ name: `${first}-${mode === 'page' ? `hal${groups[g][0] + 1}` : g + 1}.pdf`, blob: await savePdf(doc) });
    }
    return { links };
  }

  if (id === 'extract' || id === 'remove') {
    if (!pages.length) throw new Error('Isi daftar halaman, mis. 1-3,5');
    const keep = id === 'extract' ? pages : [...Array(total).keys()].filter((i) => !pages.includes(i));
    if (!keep.length) throw new Error('Tidak ada halaman yang tersisa');
    const doc = await PDFDocument.create();
    (await doc.copyPages(src, keep)).forEach((p) => doc.addPage(p));
    return { name: `${first}-${id === 'extract' ? 'halaman' : 'sisa'}.pdf`, blob: await savePdf(doc) };
  }

  if (id === 'urut') {
    // Thumbnail editor state wins; fall back to the text box for keyboard-only use.
    const list = order.length ? order.map((o) => o.src) : pageOrder(read.order(), total);
    if (!list.length) throw new Error('Isi urutan halaman, mis. 3,1,2');
    const doc = await PDFDocument.create();
    (await doc.copyPages(src, list)).forEach((p) => doc.addPage(p));
    return { name: `${first}-susun.pdf`, blob: await savePdf(doc) };
  }

  if (id === 'nup' || id === 'booklet') {
    const sheets = id === 'booklet' ? bookletOrder(total) : [];
    if (id === 'nup') {
      const n = +(read.n?.() ?? 2);
      for (let i = 0; i < total; i += n) sheets.push([...Array(n).keys()].map((k) => (i + k < total ? i + k : null)));
    }
    return {
      name: `${first}-${id === 'booklet' ? 'booklet' : `nup${sheets[0].length}`}.pdf`,
      blob: await gridPdf(src, sheets, +(read.pad?.() ?? 14), read.paper?.() ?? 'a4', read.orient?.() ?? 'l'),
    };
  }

  if (id === 'rotate') {
    const deg = +read.deg();
    const target = read.pages() ? parsePages(read.pages(), total) : [...Array(total).keys()];
    for (const i of target) {
      const p = src.getPage(i);
      p.setRotation(degrees((p.getRotation().angle + deg) % 360));
    }
    return { name: `${first}-putar.pdf`, blob: await savePdf(src) };
  }

  if (id === 'numbers') {
    const font = await src.embedFont(StandardFonts.Helvetica);
    const fmt = read.fmt?.() ?? 'n';
    const pos = read.pos?.() ?? 'c';
    const start = Math.max(0, parseInt(read.start?.() ?? '1', 10) || 1);
    src.getPages().forEach((p, i) => {
      const num = i + start;
      const label = fmt === 'n/t' ? `${num} / ${total}` : fmt === 'dash' ? `- ${num} -` : fmt === 'hal' ? `Hal. ${num}` : String(num);
      const { width } = p.getSize();
      const w = font.widthOfTextAtSize(label, 11);
      const x = pos === 'l' ? 36 : pos === 'r' ? width - w - 36 : (width - w) / 2;
      p.drawText(label, { x, y: 18, size: 11, font, color: rgb(0, 0, 0) });
    });
    return { name: `${first}-nomor.pdf`, blob: await savePdf(src) };
  }

  if (id === 'watermark') {
    const text = (read.text() || '').trim();
    if (!text) throw new Error('Isi teks watermark');
    const font = await src.embedFont(StandardFonts.HelveticaBold);
    src.getPages().forEach((p) => {
      const { width, height } = p.getSize();
      p.drawText(text, {
        x: width * 0.12, y: height * 0.45, size: +(read.size?.() ?? 64),
        font, color: rgb(0.55, 0.55, 0.6), opacity: +(read.op?.() ?? 0.3), rotate: degrees(35),
      });
    });
    return { name: `${first}-watermark.pdf`, blob: await savePdf(src) };
  }

  throw new Error('Alat tidak dikenal');
}

// ---------- zip archive ----------
/** Bundle files into one ZIP, or unpack a ZIP into its entries (fflate, no deps). */
async function archive(mode) {
  const { zipSync, unzipSync } = await import('./vendor/fflate.mjs');
  if (mode === 'unzip') {
    const f = picked[0];
    if (!/\.zip$/i.test(f.name)) throw new Error('Pilih berkas .zip');
    const entries = Object.entries(unzipSync(new Uint8Array(await f.arrayBuffer()))).filter(([, d]) => d.length);
    if (!entries.length) throw new Error('ZIP kosong');
    return { links: entries.map(([name, data]) => ({ name: name.split('/').pop() || name, blob: new Blob([data]) })) };
  }
  if (!picked.length) throw new Error('Pilih minimal 1 berkas');
  const files = {};
  for (const f of picked) files[f.name] = new Uint8Array(await f.arrayBuffer());
  return { name: 'arsip.zip', blob: new Blob([zipSync(files)], { type: 'application/zip' }) };
}

/** Side-by-side page thumbnails + per-page text diff, as a self-contained HTML report. */
async function comparePdfs(files) {
  if (files.length < 2) throw new Error('Pilih 2 file PDF');
  const lib = await pdfjs();
  const texts = async (f) => {
    const doc = await lib.getDocument({ data: new Uint8Array(await f.arrayBuffer()) }).promise;
    const out = [];
    for (let i = 1; i <= doc.numPages; i++) {
      const tc = await (await doc.getPage(i)).getTextContent();
      out.push(tc.items.map((it) => it.str).join(' ').replace(/\s+/g, ' ').trim());
    }
    return out;
  };
  const [ta, tb] = [await texts(files[0]), await texts(files[1])];
  const [pa, pb] = [await renderPages(files[0], 'image/jpeg', 0.5, 0.6), await renderPages(files[1], 'image/jpeg', 0.5, 0.6)];
  const dataUrl = (blob) => new Promise((r) => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(blob); });
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const cards = [];
  for (let i = 0; i < Math.max(ta.length, tb.length); i++) {
    const same = ta[i] != null && ta[i] === tb[i];
    const img = async (list, k) => (list[k] ? `<img src="${await dataUrl(list[k])}">` : '<i>tidak ada</i>');
    cards.push(`<section><h3>Halaman ${i + 1} <span class="b ${same ? 'ok' : 'diff'}">${ta[i] == null || tb[i] == null ? 'jumlah halaman beda' : same ? 'sama' : 'berbeda'}</span></h3>` +
      `<div class="pair">${await img(pa, i)}${await img(pb, i)}</div>` +
      (same ? '' : `<pre>A: ${esc((ta[i] ?? '').slice(0, 400))}\nB: ${esc((tb[i] ?? '').slice(0, 400))}</pre>`) + '</section>');
  }
  const style = 'body{font:14px system-ui;margin:24px;max-width:1100px}h1{font-size:20px}section{border:1px solid #ddd;border-radius:10px;padding:12px;margin:12px 0}.pair{display:grid;grid-template-columns:1fr 1fr;gap:12px}.pair img{width:100%;border:1px solid #eee}.b{padding:2px 8px;border-radius:99px;font-size:12px}.ok{background:#e6f6ec;color:#136c34}.diff{background:#fdeaea;color:#a11}pre{white-space:pre-wrap;background:#f7f7f7;padding:8px;border-radius:8px}';
  const html = `<!doctype html>\n<html lang="id">\n<meta charset="utf-8">\n<title>Perbandingan</title>\n<style>${style}</style>\n<h1>Perbandingan: ${esc(files[0].name)} vs ${esc(files[1].name)}</h1>\n${cards.join('\n')}\n`;
  return { name: 'banding.html', blob: new Blob([html], { type: MIME.html }) };
}

// ---------- images → one PDF ----------
async function imagesToPdf(files) {
  const { PDFDocument } = await pdflib();
  const out = await PDFDocument.create();
  for (const f of files) {
    let bytes = new Uint8Array(await f.arrayBuffer());
    let img;
    if (/jpe?g$/i.test(f.type) || /\.jpe?g$/i.test(f.name)) img = await out.embedJpg(bytes);
    else if (/png$/i.test(f.type) || /\.png$/i.test(f.name)) img = await out.embedPng(bytes);
    else {
      const bmp = await createImageBitmap(f);
      const c = document.createElement('canvas');
      c.width = bmp.width; c.height = bmp.height;
      c.getContext('2d').drawImage(bmp, 0, 0);
      img = await out.embedJpg(new Uint8Array(await (await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.92))).arrayBuffer()));
    }
    const page = out.addPage([img.width, img.height]);
    page.drawImage(img, { x: 0, y: 0, width: img.width, height: img.height });
  }
  return { name: 'gambar.pdf', blob: await savePdf(out) };
}

/**
 * Plaster source pages onto sheets in the given slot layout.
 * `sheets` = [[pageIdx|null, ...], ...]; slots per sheet decide the grid (2 or 4).
 * `pad` = gutter in pt; `paper` = key of `PAPERS`; `orient` = 'l' or 'p'.
 * Sources are turned 90° when their orientation disagrees with the slot.
 */
/** pdf-lib cannot embed a page with no content stream, so such pages are left as blank slots. */
async function hasContents(doc, i) {
  const { PDFName } = await pdflib();
  return !!doc.getPage(i).node.get(PDFName.of('Contents'));
}

async function gridPdf(src, sheets, pad = 14, paper = 'a4', orient = 'l') {
  const { PDFDocument, degrees } = await pdflib();
  const out = await PDFDocument.create();
  let [W, H] = PAPERS[paper] ?? PAPERS.a4;
  if (orient === 'p') [W, H] = [H, W];
  const n = sheets[0].length;
  const cols = n > 2 ? 2 : orient === 'p' ? 1 : 2;
  const rows = n / cols;
  const cellW = (W - pad * (cols + 1)) / cols;
  const cellH = (H - pad * (rows + 1)) / rows;
  const embedded = new Map();

  for (const slots of sheets) {
    const page = out.addPage([W, H]);
    for (let s = 0; s < slots.length; s++) {
      const idx = slots[s];
      if (idx == null || !(await hasContents(src, idx))) continue;
      if (!embedded.has(idx)) embedded.set(idx, await out.embedPage(src.getPage(idx)));
      const ep = embedded.get(idx);
      // Turn a landscape source into a portrait slot so it fills width instead of leaving a band.
      const turn = (ep.width > ep.height) !== (cellW > cellH);
      const { width: sw, height: sh } = turn ? { width: ep.height, height: ep.width } : ep;
      const scale = Math.min(cellW / sw, cellH / sh);
      const w = sw * scale, h = sh * scale;
      const col = s % cols, row = Math.floor(s / cols);
      const x = pad + col * (cellW + pad) + (cellW - w) / 2;
      const y = H - pad - (row + 1) * cellH - row * pad + (cellH - h) / 2;
      if (turn) {
        page.drawPage(ep, { x: x + w, y, width: h, height: w, rotate: degrees(90) });
      } else {
        page.drawPage(ep, { x, y, width: w, height: h });
      }
    }
  }
  return savePdf(out);
}

/** Rebuild a PDF from raster page images (each image = one page at its pixel size). */
/** Bottom-left origin: place a w×h stamp at a corner of a W×H page. */
function cornerXY(w, h, W, H, pos, m = 36) {
  if (pos === 'c') return { x: (W - w) / 2, y: (H - h) / 2 };
  return { x: pos.endsWith('l') ? m : W - w - m, y: pos.startsWith('t') ? H - h - m : m };
}

/** 1-based page number from a text box; empty = last page. Returns a 0-based index. */
function pagePick(total, spec) {
  const n = parseInt(spec ?? '', 10);
  return Number.isInteger(n) ? Math.min(total, Math.max(1, n)) - 1 : total - 1;
}

/** ponytail: blank = content stream has no drawing/text operators. Fails safe (keeps page) on parse gaps. */
async function pageIsBlank(doc, i) {
  const { PDFArray, PDFName, PDFRawStream, decodePDFRawStream } = await pdflib();
  const ref = doc.getPage(i).node.get(PDFName.of('Contents'));
  if (!ref) return true;
  const refs = ref instanceof PDFArray ? ref.asArray() : [ref];
  const dec = new TextDecoder('latin1');
  let s = '';
  for (const r of refs) {
    const st = doc.context.lookup(r);
    if (!st) continue;
    s += dec.decode(st instanceof PDFRawStream ? decodePDFRawStream(st).decode() : st.contents || []);
  }
  return !/(?:Tj|TJ|Do|\bTd\b|\bTm\b|\bre\b|\bm\b|\bl\b|\bd0\b)/.test(s);
}

/** pdf.js decoded image → canvas. Newer pdf.js hands back an ImageBitmap; older one raw pixels. */
function pixelsToCanvas(img) {
  const w = img.width;
  const h = img.height;
  if (!w || !h) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (img.bitmap) {
    ctx.drawImage(img.bitmap, 0, 0);
    return c;
  }
  const data = img.data;
  if (!data || !(data instanceof Uint8Array || data instanceof Uint8ClampedArray)) return null;
  const kind = img.kind ?? (data.length === w * h * 4 ? 3 : data.length === w * h * 3 ? 2 : 1);
  const out = ctx.createImageData(w, h);
  const px = out.data;
  if (kind === 3) px.set(data);
  else if (kind === 2) for (let i = 0, j = 0; i < px.length; i += 4, j += 3) { px[i] = data[j]; px[i + 1] = data[j + 1]; px[i + 2] = data[j + 2]; px[i + 3] = 255; }
  else if (kind === 1) {
    const row = (w + 7) >> 3;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const v = ((data[y * row + (x >> 3)] >> (7 - (x & 7))) & 1) ? 255 : 0;
      const i = (y * w + x) * 4;
      px[i] = px[i + 1] = px[i + 2] = v;
      px[i + 3] = 255;
    }
  } else return null;
  ctx.putImageData(out, 0, 0);
  return c;
}

/** Minimal .docx: one paragraph per line. ponytail: no styles, add if needed. */
async function txtToDocx(text) {
  const { zipSync, strToU8 } = await import('./vendor/fflate.mjs');
  const esc = (s) => s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  const body = text.split('\n').map((l) => `<w:p><w:r><w:t xml:space="preserve">${esc(l)}</w:t></w:r></w:p>`).join('');
  const H = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
  const files = {
    '[Content_Types].xml': `${H}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>`,
    '_rels/.rels': `${H}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>`,
    'word/document.xml': `${H}<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${body}</w:body></w:document>`,
  };
  const zipped = zipSync(Object.fromEntries(Object.entries(files).map(([k, v]) => [k, strToU8(v)])));
  return new Blob([zipped], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
}

/** White drawing pad → PNG bytes in module `signature`. ponytail: fixed 600×200. */
function buildSignPad() {
  const box = document.createElement('div');
  box.className = 'signpad';
  const c = document.createElement('canvas');
  c.width = 600;
  c.height = 200;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#111';
  const at = (e) => {
    const r = c.getBoundingClientRect();
    return [(e.clientX - r.left) * c.width / r.width, (e.clientY - r.top) * c.height / r.height];
  };
  let down = false;
  c.onpointerdown = (e) => {
    down = true;
    c.setPointerCapture(e.pointerId);
    const [x, y] = at(e);
    ctx.beginPath();
    ctx.moveTo(x, y);
  };
  c.onpointermove = (e) => {
    if (!down) return;
    const [x, y] = at(e);
    ctx.lineTo(x, y);
    ctx.stroke();
  };
  c.onpointerup = () => {
    if (!down) return;
    down = false;
    signature = Uint8Array.from(atob(c.toDataURL('image/png').split(',')[1]), (ch) => ch.charCodeAt(0));
  };
  const clear = document.createElement('button');
  clear.type = 'button';
  clear.textContent = 'Bersihkan';
  clear.onclick = () => {
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, c.width, c.height);
    signature = null;
  };
  box.append(c, clear);
  opts.append(box);
  setStatus('Gambar tanda tangan di kotak putih, lalu klik proses.');
}

async function pagesToPdf(blobs) {
  const { PDFDocument } = await pdflib();
  const out = await PDFDocument.create();
  for (const b of blobs) {
    const img = await out.embedJpg(new Uint8Array(await b.arrayBuffer()));
    const page = out.addPage([img.width, img.height]);
    page.drawImage(img, { x: 0, y: 0, width: img.width, height: img.height });
  }
  return savePdf(out);
}

// ---------- DOCX / XLSX / PPTX → TXT / HTML / PDF ----------
const unxml = (s) => String(s).replace(/&(#x[\da-f]+|#\d+|amp|lt|gt|quot|apos);/gi, (_, e) => (e[0] === '#' ? String.fromCodePoint(parseInt(e.slice(1).replace(/^x/i, ''), /^#x/i.test(e) ? 16 : 10)) : { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" }[e]));

/** Spreadsheet rows as one text block per row (shared strings resolved). */
function xlsxBlocks(files, strFromU8) {
  const sheet = Object.keys(files).filter((k) => /^xl\/worksheets\/sheet\d+\.xml$/.test(k)).sort()[0];
  if (!sheet) throw new Error('Bukan file XLSX yang valid');
  const shared = [];
  if (files['xl/sharedStrings.xml']) {
    for (const si of strFromU8(files['xl/sharedStrings.xml']).split('<si>').slice(1)) {
      shared.push([...si.matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map((m) => unxml(m[1])).join(''));
    }
  }
  const out = [];
  for (const row of strFromU8(files[sheet]).split('<row').slice(1)) {
    const cells = [];
    for (const m of row.matchAll(/<c([^>]*)>([\s\S]*?)<\/c>/g)) {
      const t = (/t="([^"]+)"/.exec(m[1]) || [])[1];
      if (t === 'inlineStr') { cells.push(unxml((/<t[^>]*>([\s\S]*?)<\/t>/.exec(m[2]) || [, ''])[1])); continue; }
      const v = (/<v>([\s\S]*?)<\/v>/.exec(m[2]) || [, ''])[1];
      cells.push(t === 's' ? (shared[+v] ?? '') : unxml(v));
    }
    if (cells.some(Boolean)) out.push(['p', cells.join(' | ')]);
  }
  return out;
}

/** One h2 + paragraphs per slide, in numeric slide order. */
function pptxBlocks(files, strFromU8) {
  const slides = Object.keys(files).filter((k) => /^ppt\/slides\/slide\d+\.xml$/.test(k))
    .sort((a, b) => +/(\d+)/.exec(a)[1] - +/(\d+)/.exec(b)[1]);
  if (!slides.length) throw new Error('Bukan file PPTX yang valid');
  const out = [];
  slides.forEach((k, i) => {
    out.push(['h2', `Slide ${i + 1}`]);
    for (const p of strFromU8(files[k]).split('<a:p>').slice(1)) {
      const t = [...p.matchAll(/<a:t>([\s\S]*?)<\/a:t>/g)].map((m) => unxml(m[1])).join('').trim();
      if (t) out.push(['p', t]);
    }
  });
  return out;
}

async function convertDoc(file, fmt) {
  const { unzipSync, strFromU8 } = await import('./vendor/fflate.mjs');
  const files = unzipSync(new Uint8Array(await file.arrayBuffer()));
  const base = baseName(file.name);
  const blocks = /\.xlsx$/i.test(file.name) ? xlsxBlocks(files, strFromU8)
    : /\.pptx$/i.test(file.name) ? pptxBlocks(files, strFromU8)
    : files['word/document.xml'] ? ooxmlBlocks(strFromU8(files['word/document.xml'])) : [];
  if (!blocks.length) throw new Error('Dokumen tidak berisi teks');

  if (fmt === 'txt') {
    const txt = blocks.map(([, t]) => t).join('\n\n') + '\n';
    return { name: `${base}.txt`, blob: new Blob([txt], { type: MIME.txt }) };
  }

  const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

  if (fmt === 'pdf') {
    const { PDFDocument, StandardFonts, rgb } = await pdflib();
    const doc = await PDFDocument.create();
    const font = await doc.embedFont(StandardFonts.Helvetica);
    const bold = await doc.embedFont(StandardFonts.HelveticaBold);
    const W = 595.28, H = 841.89, M = 56, maxW = W - 2 * M;
    let page = doc.addPage([W, H]);
    let y = H - M;
    const wrap = (text, size, f) => {
      const lines = [];
      let line = '';
      for (const word of text.split(/\s+/)) {
        const next = line ? line + ' ' + word : word;
        if (f.widthOfTextAtSize(next, size) > maxW && line) { lines.push(line); line = word; }
        else line = next;
      }
      if (line) lines.push(line);
      return lines;
    };
    for (const [tag, text] of blocks) {
      const size = tag === 'h1' ? 20 : tag === 'h2' ? 16 : tag === 'h3' ? 14 : 11;
      const f = size > 11 ? bold : font;
      const lead = size * 1.45;
      const lines = wrap((tag === 'li' ? '• ' : '') + text, size, f);
      for (const l of lines) {
        if (y - lead < M) { page = doc.addPage([W, H]); y = H - M; }
        y -= lead;
        page.drawText(l, { x: M, y, size, font: f, color: rgb(0, 0, 0) });
      }
      y -= lead * 0.35;
    }
    return { name: `${base}.pdf`, blob: await savePdf(doc) };
  }

  const body = blocks.map(([tag, t]) => `<${tag}>${esc(t)}</${tag}>`).join('\n');
  const html = `<!doctype html>\n<html lang="id">\n<meta charset="utf-8">\n<title>${esc(base)}</title>\n<h1>${esc(base)}</h1>\n${body}\n`;
  return { name: `${base}.html`, blob: new Blob([html], { type: MIME.html }) };
}

// ---------- wiring ----------
buildFilters();
buildTools();
resetUI();
drop.onclick = null;
[uploadClose, uploadExit].forEach((b) => { b.onclick = () => upload.close(); });
changeFile.onclick = () => { input.value = ''; input.click(); };
input.onchange = (e) => chooseFiles(e.target.files);
drop.ondragover = (e) => { e.preventDefault(); drop.classList.add('over'); };
drop.ondragleave = () => drop.classList.remove('over');
drop.ondrop = (e) => {
  e.preventDefault();
  drop.classList.remove('over');
  chooseFiles(e.dataTransfer.files);
};
