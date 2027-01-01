import assert from 'node:assert/strict';
import test from 'node:test';
import JSZip from 'jszip';
import {
  extractHtmlText,
  extractOpenDocumentFromZip,
  extractPlainText,
  extractPptxFromZip,
  extractRtfText,
  extractXlsxFromZip,
} from './officeTextParsers.ts';
import {
  isAudioFile,
  isImageFile,
  isPlainTextExt,
  isSupportedDocumentExt,
} from '../constants/fileTypes.ts';

test('fileTypes helpers classify images, audio, and documents accurately', () => {
  assert.equal(isImageFile('notes.png', 'image/png'), true);
  assert.equal(isImageFile('board.JPG'), true);
  assert.equal(isImageFile('slide.heic'), true);
  assert.equal(isImageFile('vector.svg', 'image/svg+xml'), false);
  assert.equal(isImageFile('lecture.pdf', 'application/pdf'), false);

  assert.equal(isAudioFile('recording.m4a'), true);
  assert.equal(isAudioFile('voice.opus'), true);
  assert.equal(isAudioFile('clip.3gp'), true);
  assert.equal(isAudioFile('clip.bin', 'audio/mpeg'), true);
  assert.equal(isAudioFile('notes.md'), false);

  assert.equal(isSupportedDocumentExt('pptx'), true);
  assert.equal(isSupportedDocumentExt('xlsx'), true);
  assert.equal(isSupportedDocumentExt('odt'), true);
  assert.equal(isSupportedDocumentExt('odp'), true);
  assert.equal(isSupportedDocumentExt('md'), true);
  assert.equal(isSupportedDocumentExt('rtf'), true);
  assert.equal(isSupportedDocumentExt('html'), true);
  assert.equal(isSupportedDocumentExt('exe'), false);

  assert.equal(isPlainTextExt('md'), true);
  assert.equal(isPlainTextExt('csv'), true);
  assert.equal(isPlainTextExt('json'), true);
  assert.equal(isPlainTextExt('yaml'), true);
  assert.equal(isPlainTextExt('pdf'), false);
});

test('extractPptxFromZip sorts slides numerically and includes speaker notes', async () => {
  const zip = new JSZip();
  zip.file(
    'ppt/slides/slide10.xml',
    '<p:sld><p:cSld><p:spTree><a:p><a:r><a:t>Summary Slide Ten</a:t></a:r></a:p></p:spTree></p:cSld></p:sld>',
  );
  zip.file(
    'ppt/slides/slide2.xml',
    '<p:sld><p:cSld><p:spTree><a:p><a:r><a:t>Database </a:t></a:r><a:r><a:t>Normalization &amp; 3NF</a:t></a:r></a:p></p:spTree></p:cSld></p:sld>',
  );
  zip.file(
    'ppt/notesSlides/notesSlide2.xml',
    '<p:notes><a:p><a:r><a:t>2</a:t></a:r></a:p><a:p><a:r><a:t>Explain transitive dependency.</a:t></a:r></a:p></p:notes>',
  );

  const result = await extractPptxFromZip(zip);
  assert.equal(result.slideCount, 2);
  assert.equal(result.slidesWithText, 2);
  assert.ok(result.text.indexOf('--- Slide 2 ---') < result.text.indexOf('--- Slide 10 ---'));
  assert.ok(result.text.includes('Database Normalization & 3NF'));
  assert.ok(result.text.includes('Speaker notes: Explain transitive dependency.'));
});

test('extractOpenDocumentFromZip extracts headings and paragraphs', async () => {
  const zip = new JSZip();
  zip.file(
    'content.xml',
    '<office:document-content><office:body><office:text><text:h>Operating Systems</text:h><text:p>Processes<text:tab/>share<text:s text:c="2"/>memory carefully.</text:p></office:text></office:body></office:document-content>',
  );
  const text = await extractOpenDocumentFromZip(zip);
  assert.equal(text, '## Operating Systems\n\nProcesses share memory carefully.');
});

test('extractXlsxFromZip reads shared strings, inline strings, numbers, and booleans', async () => {
  const zip = new JSZip();
  zip.file(
    'xl/sharedStrings.xml',
    '<sst><si><t>Topic</t></si><si><t>Hours</t></si><si><t>SQL Joins</t></si></sst>',
  );
  zip.file(
    'xl/worksheets/sheet1.xml',
    '<worksheet><sheetData>' +
      '<row r="1"><c r="A1" t="s"><v>0</v></c><c r="B1" t="s"><v>1</v></c></row>' +
      '<row r="2"><c r="A2" t="s"><v>2</v></c><c r="B2"><v>4</v></c><c r="C2" t="inlineStr"><is><t>Reviewed</t></is></c><c r="D2" t="b"><v>1</v></c></row>' +
      '</sheetData></worksheet>',
  );

  const result = await extractXlsxFromZip(zip);
  assert.equal(result.sheetCount, 1);
  assert.equal(result.sheetsWithText, 1);
  assert.equal(result.text, 'Topic | Hours\nSQL Joins | 4 | Reviewed | TRUE');
});

test('extractHtmlText removes scripts/styles and preserves readable structure', () => {
  const html =
    '<html><head><title>Ignored</title><style>.a{color:red}</style></head>' +
    '<body><script>console.log(1)</script><h1>Unit 1</h1><p>TCP &amp; UDP basics.</p>' +
    '<table><tr><td>TCP</td><td>Reliable</td></tr></table></body></html>';
  const text = extractHtmlText(html);
  assert.ok(!text.includes('console.log'));
  assert.ok(!text.includes('color:red'));
  assert.ok(text.includes('## Unit 1'));
  assert.ok(text.includes('TCP & UDP basics.'));
  assert.ok(text.includes('TCP | Reliable'));
});

test('extractRtfText strips metadata groups and preserves content', () => {
  const rtf =
    '{\\rtf1\\ansi{\\fonttbl{\\f0 Arial;}}{\\colortbl;\\red0\\green0\\blue0;}Lecture Notes\\par Point 1: Indexing\\par Caf\\\'e9}';
  const text = extractRtfText(rtf);
  assert.ok(!text.includes('Arial'));
  assert.ok(text.includes('Lecture Notes'));
  assert.ok(text.includes('Point 1: Indexing'));
  assert.ok(text.includes('Café'));
});

test('extractPlainText strips BOM and normalizes newlines', () => {
  assert.equal(extractPlainText('\uFEFFLine 1\r\nLine 2\rLine 3\0'), 'Line 1\nLine 2\nLine 3');
});
