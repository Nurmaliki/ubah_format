import assert from 'node:assert/strict';
import { encodeWav, pickVideoMime, jpegToPdf, baseName, formatBytes, ooxmlBlocks, pageOrder, bookletOrder } from './lib.mjs';

// baseName / formatBytes
assert.equal(baseName('photo.final.jpg'), 'photo.final');
assert.equal(baseName('noext'), 'noext');
assert.equal(formatBytes(2048), '2.0 KB');

// WAV header: RIFF/WAVE, PCM mono, correct sizes
const wav = encodeWav([new Float32Array([0, 0.5, -0.5]), new Float32Array([0, 0, 0])], 48000);
const buf = new DataView(await wav.arrayBuffer());
const tag = (o) => String.fromCharCode(...new Uint8Array(buf.buffer, o, 4));
assert.equal(tag(0), 'RIFF');
assert.equal(tag(8), 'WAVE');
assert.equal(buf.getUint16(22, true), 2);        // channels
assert.equal(buf.getUint32(24, true), 48000);    // sample rate
assert.equal(buf.getUint16(34, true), 16);       // bits
assert.equal(buf.getUint32(40, true), 3 * 2 * 2); // data bytes

// Video mime selection respects support
assert.equal(pickVideoMime('webm', (m) => m.includes('vp9')), 'video/webm;codecs=vp9,opus');
assert.equal(pickVideoMime('mp4', () => false), null);

// PDF wrapper embeds the JPEG verbatim and ends correctly
const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xd9]);
const pdf = await jpegToPdf(jpeg, 10, 20).text();
assert.ok(pdf.startsWith('%PDF-1.4'));
assert.ok(pdf.includes('/DCTDecode/Length 4'));
assert.ok(pdf.trimEnd().endsWith('%%EOF'));

// Page reorder keeps order and duplicates, drops out-of-range/garbage
assert.deepEqual(pageOrder('3,1,1,9,x', 3), [2, 0, 0]);
assert.deepEqual(pageOrder('', 3), []);
// Booklet imposition: 8 pages → 2 sheets, saddle order, blanks only when short
assert.deepEqual(bookletOrder(8), [[7, 0], [1, 6], [5, 2], [3, 4]]);
assert.deepEqual(bookletOrder(5), [[null, 0], [1, null], [null, 2], [3, 4]]);
assert.deepEqual(bookletOrder(4), [[3, 0], [1, 2]]);

// DOCX paragraph extraction: headings, lists, entities, empty paragraphs dropped
const xml = `<w:body>
<w:p><w:pPr><w:pStyle w:val="Heading1"/></w:pPr><w:r><w:t>Judul &amp; Sub</w:t></w:r></w:p>
<w:p><w:r><w:t xml:space="preserve">Baris </w:t></w:r><w:r><w:t>pertama</w:t></w:r></w:p>
<w:p><w:pPr><w:numPr><w:ilvl w:val="0"/></w:numPr></w:pPr><w:r><w:t>Poin</w:t></w:r></w:p>
<w:p><w:r><w:t> </w:t></w:r></w:p>
</w:body>`;
assert.deepEqual(ooxmlBlocks(xml), [
  ['h1', 'Judul & Sub'],
  ['p', 'Baris pertama'],
  ['li', 'Poin'],
]);

console.log('lib.mjs self-check passed');
