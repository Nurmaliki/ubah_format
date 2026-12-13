// Pure helpers — no DOM, safe to import from Node for the self-check.

export function formatBytes(b) {
  if (b < 1024) return `${b} B`;
  if (b < 1048576) return `${(b / 1024).toFixed(1)} KB`;
  return `${(b / 1048576).toFixed(1)} MB`;
}

/** Encode planar Float32 channels to 16-bit PCM WAV. */
export function encodeWav(channels, sampleRate) {
  const numCh = channels.length;
  const frames = channels[0].length;
  const dataBytes = frames * numCh * 2;
  const buffer = new ArrayBuffer(44 + dataBytes);
  const view = new DataView(buffer);
  const str = (o, s) => { for (let i = 0; i < s.length; i++) view.setUint8(o + i, s.charCodeAt(i)); };

  str(0, 'RIFF');
  view.setUint32(4, 36 + dataBytes, true);
  str(8, 'WAVE');
  str(12, 'fmt ');
  view.setUint32(16, 16, true);        // fmt chunk size
  view.setUint16(20, 1, true);         // PCM
  view.setUint16(22, numCh, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * numCh * 2, true); // byte rate
  view.setUint16(32, numCh * 2, true); // block align
  view.setUint16(34, 16, true);        // bits per sample
  str(36, 'data');
  view.setUint32(40, dataBytes, true);

  let o = 44;
  for (let i = 0; i < frames; i++) {
    for (let c = 0; c < numCh; c++) {
      const s = Math.max(-1, Math.min(1, channels[c][i]));
      view.setInt16(o, s < 0 ? s * 0x8000 : s * 0x7fff, true);
      o += 2;
    }
  }
  return new Blob([buffer], { type: 'audio/wav' });
}

/** Pick the first supported MediaRecorder mime for a target container. */
export function pickVideoMime(target, isSupported = () => false) {
  const list = target === 'mp4'
    ? ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4']
    : ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
  return list.find(isSupported) || null;
}

export function baseName(name) {
  return name.replace(/\.[^.]+$/, '') || 'file';
}

/** Parse "1-3,5" into 0-based page indexes, clamped to `total`. */
export function parsePages(spec, total) {
  const out = new Set();
  for (const part of String(spec).split(',')) {
    const m = /^\s*(\d+)\s*(?:-\s*(\d+)\s*)?$/.exec(part);
    if (!m) continue;
    const a = +m[1], b = m[2] ? +m[2] : a;
    for (let p = Math.min(a, b); p <= Math.max(a, b); p++) {
      if (p >= 1 && p <= total) out.add(p - 1);
    }
  }
  return [...out].sort((x, y) => x - y);
}

/** Parse "3,1,2" into 0-based page indexes, keeping the given order; invalid entries drop. */
export function pageOrder(spec, total) {
  return String(spec)
    .split(',')
    .map((s) => +s.trim())
    .filter((n) => Number.isInteger(n) && n >= 1 && n <= total)
    .map((n) => n - 1);
}

/**
 * Saddle-stitch imposition: [[frontL, frontR], [backL, backR], ...] as 0-based
 * page indexes, `null` where a blank filler is needed. Pad the page count to a
 * multiple of 4 so every sheet has 4 slots.
 */
export function bookletOrder(total) {
  const n = Math.max(4, Math.ceil(total / 4) * 4);
  const sheets = [];
  for (let s = 0; s < n / 4; s++) {
    const at = (p) => (p < total ? p : null);
    sheets.push([at(n - 1 - 2 * s), at(2 * s)]);
    sheets.push([at(2 * s + 1), at(n - 2 - 2 * s)]);
  }
  return sheets;
}

const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
const decodeEnt = (s) =>
  s.replace(/&(#x[\da-f]+|#\d+|amp|lt|gt|quot|apos);/gi, (_, e) =>
    e[0] === '#' ? String.fromCodePoint(e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : +e.slice(1)) : ENT[e.toLowerCase()]);

/**
 * Extract paragraphs from word/document.xml as [tag, text] blocks.
 * Only headings/numbered lists/paragraphs survive — enough for a readable export.
 */
export function ooxmlBlocks(xml) {
  const blocks = [];
  for (const m of xml.matchAll(/<w:p[ >][\s\S]*?<\/w:p>/g)) {
    const p = m[0];
    const text = decodeEnt([...p.matchAll(/<w:t[^>]*>([\s\S]*?)<\/w:t>/g)].map((t) => t[1]).join('')).trim();
    if (!text) continue;
    const h = /^Heading(\d)/.exec(/<w:pStyle w:val="([^"]+)"/.exec(p)?.[1] || '');
    blocks.push(h ? [`h${Math.min(+h[1], 3)}`, text] : [/<w:numPr>/.test(p) ? 'li' : 'p', text]);
  }
  return blocks;
}

/**
 * Wrap a JPEG (DCTDecode) in a single-page PDF sized to the image's points.
 * Avoids shipping a PDF library for the one direction we need.
 */
export function jpegToPdf(jpeg, pxW, pxH) {
  const enc = new TextEncoder();
  const parts = [];
  const offsets = [];
  let len = 0;
  const push = (chunk) => {
    const b = typeof chunk === 'string' ? enc.encode(chunk) : chunk;
    parts.push(b);
    len += b.length;
  };
  const obj = (body) => {
    offsets.push(len);
    push(body);
  };

  push('%PDF-1.4\n');
  obj('1 0 obj\n<</Type/Catalog/Pages 2 0 R>>\nendobj\n');
  obj('2 0 obj\n<</Type/Pages/Kids[3 0 R]/Count 1>>\nendobj\n');
  obj(`3 0 obj\n<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${pxW} ${pxH}]/Resources<</XObject<</Im0 4 0 R>>>>/Contents 5 0 R>>\nendobj\n`);
  obj(`4 0 obj\n<</Type/XObject/Subtype/Image/Width ${pxW}/Height ${pxH}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${jpeg.length}>>\nstream\n`);
  push(jpeg);
  push('\nendstream\nendobj\n');
  const content = `q ${pxW} 0 0 ${pxH} 0 0 cm /Im0 Do Q`;
  obj(`5 0 obj\n<</Length ${content.length}>>\nstream\n${content}\nendstream\nendobj\n`);

  const xref = len;
  let x = `xref\n0 6\n0000000000 65535 f \n`;
  for (const o of offsets) x += `${String(o).padStart(10, '0')} 00000 n \n`;
  x += `trailer\n<</Size 6/Root 1 0 R>>\nstartxref\n${xref}\n%%EOF\n`;
  push(x);

  return new Blob(parts, { type: 'application/pdf' });
}
