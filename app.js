import { formatBytes, encodeWav, pickVideoMime, baseName, jpegToPdf, ooxmlBlocks } from './lib.mjs';

const $ = (id) => document.getElementById(id);
const drop = $('drop'), input = $('file'), panel = $('panel');
const fname = $('fname'), fsize = $('fsize'), target = $('target');
const go = $('go'), status = $('status'), result = $('result');

/** Targets offered per detected kind. */
const TARGETS = {
  image: ['png', 'jpeg', 'webp', 'pdf'],
  audio: ['wav'],
  video: ['webm', 'mp4'],
  pdf: ['png'],
  doc: ['txt', 'html'],
};

const MIME = { png: 'image/png', jpeg: 'image/jpeg', webp: 'image/webp', wav: 'audio/wav', webm: 'video/webm', mp4: 'video/mp4', pdf: 'application/pdf', txt: 'text/plain;charset=utf-8', html: 'text/html;charset=utf-8' };

// Extension fallback matters: some OS/browsers report an empty file.type.
const EXT = {
  png: 'image', jpg: 'image', jpeg: 'image', webp: 'image', gif: 'image', bmp: 'image', avif: 'image',
  wav: 'audio', mp3: 'audio', ogg: 'audio', m4a: 'audio', aac: 'audio', flac: 'audio',
  mp4: 'video', webm: 'video', mov: 'video', mkv: 'video', ogv: 'video',
  pdf: 'pdf', docx: 'doc',
};

function kindOf(file) {
  const t = file.type;
  if (t.startsWith('image/')) return 'image';
  if (t.startsWith('audio/')) return 'audio';
  if (t.startsWith('video/')) return 'video';
  if (t === 'application/pdf') return 'pdf';
  if (/wordprocessingml/.test(t) || /\.docx$/i.test(file.name)) return 'doc';
  return EXT[file.name.split('.').pop()?.toLowerCase()] ?? null;
}

function setStatus(msg, isErr = false) {
  status.textContent = msg;
  status.classList.toggle('err', isErr);
}

async function chooseFile(file) {
  if (!file) return;
  const kind = kindOf(file);
  result.innerHTML = '';
  panel.hidden = false;
  fname.textContent = file.name;
  fsize.textContent = formatBytes(file.size);
  target.innerHTML = '';
  if (!kind) {
    target.disabled = go.disabled = true;
    setStatus('Tipe file tidak didukung.', true);
    return;
  }
  target.disabled = go.disabled = false;
  for (const t of TARGETS[kind]) target.append(new Option(t.toUpperCase(), t));
  setStatus('');
  go.onclick = () => run(file, kind, target.value);
}

async function run(file, kind, fmt) {
  go.disabled = true;
  result.innerHTML = '';
  setStatus('Memproses…');
  try {
    const job = { image: convertImage, audio: convertAudio, video: convertVideo, pdf: convertPdf, doc: convertDoc }[kind];
    const out = await job(file, fmt);
    showResult(out.name, out.blob, out.previews);
    setStatus(`Selesai — ${formatBytes(out.blob.size)}`);
  } catch (e) {
    console.error(e);
    setStatus(`Gagal: ${e.message || e}`, true);
  } finally {
    go.disabled = false;
  }
}

function showResult(name, blob, previews) {
  const url = URL.createObjectURL(blob);
  result.innerHTML = '';
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.textContent = `⬇ Unduh ${name}`;
  result.append(link);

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
      const a = document.createElement('a');
      a.href = img.src;
      a.download = `page-${i + 1}.png`;
      a.textContent = 'Unduh PNG';
      fig.append(img, cap, a);
      grid.append(fig);
    });
    result.append(grid);
  }
}

// ---------- Image ----------
async function convertImage(file, fmt) {
  const img = await createImageBitmap(file);
  const base = baseName(file.name);

  if (fmt === 'pdf') {
    // JPEG is the only pixel format a minimal PDF can embed directly.
    const c = document.createElement('canvas');
    c.width = img.width; c.height = img.height;
    c.getContext('2d').drawImage(img, 0, 0);
    const jpegBlob = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.92));
    const blob = jpegToPdf(new Uint8Array(await jpegBlob.arrayBuffer()), img.width, img.height);
    return { name: `${base}.pdf`, blob };
  }

  const c = document.createElement('canvas');
  c.width = img.width; c.height = img.height;
  const ctx = c.getContext('2d');
  ctx.drawImage(img, 0, 0);
  const blob = await new Promise((r) => c.toBlob(r, MIME[fmt], 0.92));
  if (!blob) throw new Error(`Browser tidak mendukung ${fmt.toUpperCase()}`);
  const ext = fmt === 'jpeg' ? 'jpg' : fmt;
  return { name: `${base}.${ext}`, blob };
}

// ---------- Audio ----------
async function convertAudio(file) {
  const data = await file.arrayBuffer();
  const ac = new OfflineAudioContext(1, 1, 44100);
  const buf = await ac.decodeAudioData(data);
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

  const stream = video.captureStream();
  const rec = new MediaRecorder(stream, { mimeType: mime });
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

// ---------- PDF → PNG ----------
async function convertPdf(file) {
  // pdf.js is loaded on demand so the initial page stays tiny.
  const pdfjs = await import('https://cdn.jsdelivr.net/npm/pdfjs-dist@4.7.76/build/pdf.min.mjs');
  pdfjs.GlobalWorkerOptions.workerSrc = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.7.76/build/pdf.worker.min.mjs';

  const doc = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
  const base = baseName(file.name);
  const pngs = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const vp = page.getViewport({ scale: 2 });
    const c = document.createElement('canvas');
    c.width = vp.width; c.height = vp.height;
    await page.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise;
    pngs.push(await new Promise((r) => c.toBlob(r, 'image/png')));
  }
  // Single page → direct download; multiple pages → preview grid.
  if (pngs.length === 1) return { name: `${base}.png`, blob: pngs[0] };
  return { name: `${base}-pages`, blob: pngs[0], previews: pngs };
}

// ---------- DOCX → TXT / HTML ----------
async function convertDoc(file, fmt) {
  // fflate is fetched on demand so first paint stays small.
  const { unzipSync, strFromU8 } = await import('https://cdn.jsdelivr.net/npm/fflate@0.8.2/esm/browser.js');
  const files = unzipSync(new Uint8Array(await file.arrayBuffer()));
  if (!files['word/document.xml']) throw new Error('Bukan file DOCX yang valid');
  const blocks = ooxmlBlocks(strFromU8(files['word/document.xml']));
  if (!blocks.length) throw new Error('Dokumen tidak berisi teks');
  const base = baseName(file.name);

  if (fmt === 'txt') {
    const txt = blocks.map(([, t]) => t).join('\n\n') + '\n';
    return { name: `${base}.txt`, blob: new Blob([txt], { type: MIME.txt }) };
  }

  const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const body = blocks.map(([tag, t]) => `<${tag}>${esc(t)}</${tag}>`).join('\n');
  const html = `<!doctype html>\n<html lang="id">\n<meta charset="utf-8">\n<title>${esc(base)}</title>\n<h1>${esc(base)}</h1>\n${body}\n`;
  return { name: `${base}.html`, blob: new Blob([html], { type: MIME.html }) };
}

// ---------- wiring ----------
input.onchange = (e) => chooseFile(e.target.files[0]);
drop.ondragover = (e) => { e.preventDefault(); drop.classList.add('over'); };
drop.ondragleave = () => drop.classList.remove('over');
drop.ondrop = (e) => {
  e.preventDefault();
  drop.classList.remove('over');
  chooseFile(e.dataTransfer.files[0]);
};
