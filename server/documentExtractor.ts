import path from 'node:path';
import {
  analyzeTextDensity,
  assemblePageSections,
  cleanSinglePageText,
  type PageSectionInput,
} from './lectureLogic.ts';
import { ServiceError, transcribeAudioWithGemini } from './aiService.ts';

const ALLOWED_DOC_EXTENSIONS = new Set(['.pdf', '.txt', '.docx', '.doc']);
const ALLOWED_AUDIO_EXTENSIONS = new Set([
  '.mp3',
  '.wav',
  '.m4a',
  '.ogg',
  '.oga',
  '.opus',
  '.aac',
  '.flac',
  '.webm',
  '.weba',
  '.aiff',
  '.aif',
  '.mp4',
  '.mpeg',
  '.mpga',
  '.amr',
  '.3gp',
]);

const AUDIO_MIME_MAP: Record<string, string> = {
  mp3: 'audio/mpeg',
  mpeg: 'audio/mpeg',
  mpga: 'audio/mpeg',
  wav: 'audio/wav',
  m4a: 'audio/mp4',
  mp4: 'audio/mp4',
  ogg: 'audio/ogg',
  oga: 'audio/ogg',
  opus: 'audio/ogg',
  aac: 'audio/aac',
  flac: 'audio/flac',
  webm: 'audio/webm',
  weba: 'audio/webm',
  aiff: 'audio/aiff',
  aif: 'audio/aiff',
  amr: 'audio/amr',
  '3gp': 'audio/3gpp',
};

function suggestTitle(filename: string): string {
  const stem = path.basename(filename, path.extname(filename));
  const cleaned = stem.replace(/[_-]+/g, ' ').trim();
  return cleaned ? cleaned.slice(0, 120) : 'Untitled Lecture';
}

function decodeXmlEntities(xml: string): string {
  return xml
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'");
}

async function extractDocxText(rawBytes: Buffer): Promise<string> {
  const { default: JSZip } = await import('jszip');
  const zip = await JSZip.loadAsync(rawBytes);
  const docEntry = zip.file('word/document.xml');
  if (!docEntry) {
    throw new Error('Missing word/document.xml');
  }
  const xml = await docEntry.async('text');
  const blocks: string[] = [];

  // Extract body children in order: paragraphs (<w:p>) and tables (<w:tbl>)
  const bodyMatch = /<w:body>([\s\S]*?)<\/w:body>/.exec(xml);
  const bodyXml = bodyMatch ? bodyMatch[1] : xml;
  const topRegex = /<w:tbl\b[\s\S]*?<\/w:tbl>|<w:p\b[\s\S]*?<\/w:p>/g;
  let match: RegExpExecArray | null;

  while ((match = topRegex.exec(bodyXml)) !== null) {
    const chunk = match[0];
    if (chunk.startsWith('<w:p')) {
      const styleMatch = /<w:pStyle\s+w:val="([^"]+)"/.exec(chunk);
      const isHeading = Boolean(styleMatch && /heading/i.test(styleMatch[1]));
      const texts = Array.from(chunk.matchAll(/<w:t(?:\s[^>]*)?>([\s\S]*?)<\/w:t>/g)).map((m) =>
        decodeXmlEntities(m[1]),
      );
      const line = texts.join('').replace(/\s+/g, ' ').trim();
      if (line) {
        blocks.push(isHeading ? `## ${line}` : line);
      }
    } else if (chunk.startsWith('<w:tbl')) {
      const rows = chunk.match(/<w:tr\b[\s\S]*?<\/w:tr>/g) || [];
      for (const row of rows) {
        const cells = row.match(/<w:tc\b[\s\S]*?<\/w:tc>/g) || [];
        const cellTexts = cells.map((cell) => {
          const texts = Array.from(cell.matchAll(/<w:t(?:\s[^>]*)?>([\s\S]*?)<\/w:t>/g)).map(
            (m) => decodeXmlEntities(m[1]),
          );
          return texts.join('').replace(/\s+/g, ' ').trim();
        });
        if (cellTexts.some(Boolean)) {
          blocks.push(cellTexts.join(' | '));
        }
      }
    }
  }

  return blocks.join('\n\n').trim();
}

function extractLegacyDoc(rawBytes: Buffer): string {
  const text = rawBytes.toString('utf16le');
  const utf16Matches = text.match(/[\x20-\x7e\r\n\t]{12,}/g) || [];
  let parts = utf16Matches.map((p) => p.trim()).filter((p) => p.split(/\s+/).length >= 3);
  if (parts.length === 0) {
    const latin = rawBytes.toString('latin1');
    const asciiMatches = latin.match(/[\x20-\x7e\r\n\t]{20,}/g) || [];
    parts = asciiMatches.map((p) => p.trim()).filter((p) => p.split(/\s+/).length >= 3);
  }
  const cleaned = parts.join('\n').trim();
  if (cleaned.length < 40) {
    throw new ServiceError(
      422,
      'Unreadable legacy .doc file',
      'This legacy binary .doc file could not be parsed cleanly. Please save it as .docx or .pdf, or paste the lecture text directly.',
    );
  }
  return cleaned;
}

export async function extractLectureFile(file: {
  originalname: string;
  buffer: Buffer;
}) {
  const filename = file.originalname || 'lecture.txt';
  const ext = path.extname(filename).toLowerCase();
  if (!ALLOWED_DOC_EXTENSIONS.has(ext)) {
    throw new ServiceError(
      400,
      'Unsupported file type',
      'Supported lecture file formats: .pdf, .docx, .doc, and .txt.',
    );
  }

  const rawBytes = file.buffer;
  const sizeBytes = rawBytes.length;
  const maxBytes = 25 * 1024 * 1024;
  if (sizeBytes === 0) {
    throw new ServiceError(400, 'Empty file', 'The uploaded file is empty.');
  }
  if (sizeBytes > maxBytes) {
    throw new ServiceError(413, 'File too large', 'Maximum allowed file size is 25 MB.');
  }

  if (ext === '.txt') {
    const text = rawBytes.toString('utf8').trim();
    if (!text) {
      throw new ServiceError(400, 'No readable text', 'The text file contains no readable content.');
    }
    const wordCount = (text.match(/\S+/g) || []).length;
    const isLowText = wordCount < 15 || text.length < 80;
    return {
      filename,
      file_size_bytes: sizeBytes,
      page_count: 1,
      pages_with_text: 1,
      ocr_pages_used: 0,
      word_count: wordCount,
      is_low_text: isLowText,
      warning: isLowText
        ? 'Very little text was found in this file. Please paste additional lecture notes before generating a summary.'
        : null,
      extracted_text: text,
      suggested_title: suggestTitle(filename),
    };
  }

  if (ext === '.docx') {
    if (rawBytes.length < 4 || rawBytes.readUInt32BE(0) !== 0x504b0304) {
      throw new ServiceError(
        400,
        'Invalid DOCX file',
        'File signature does not match a valid .docx document.',
      );
    }
    let extracted = '';
    try {
      extracted = await extractDocxText(rawBytes);
    } catch (err) {
      throw new ServiceError(
        400,
        'Invalid DOCX file',
        `Could not read Word document: ${err instanceof Error ? err.message : String(err)}`,
      );
    }
    if (!extracted) {
      throw new ServiceError(
        422,
        'No text found in DOCX',
        'This Word document contains no extractable paragraphs or tables.',
      );
    }
    const { wordCount, isLowText, warning } = analyzeTextDensity(extracted, 1, 1);
    return {
      filename,
      file_size_bytes: sizeBytes,
      page_count: 1,
      pages_with_text: 1,
      ocr_pages_used: 0,
      word_count: wordCount,
      is_low_text: isLowText,
      warning,
      extracted_text: extracted,
      suggested_title: suggestTitle(filename),
    };
  }

  if (ext === '.doc') {
    const extracted = extractLegacyDoc(rawBytes);
    const { wordCount, isLowText, warning } = analyzeTextDensity(extracted, 1, 1);
    return {
      filename,
      file_size_bytes: sizeBytes,
      page_count: 1,
      pages_with_text: 1,
      ocr_pages_used: 0,
      word_count: wordCount,
      is_low_text: isLowText,
      warning,
      extracted_text: extracted,
      suggested_title: suggestTitle(filename),
    };
  }

  // PDF validation and extraction
  const head = rawBytes.subarray(0, 32).toString('latin1').trimStart();
  if (!head.startsWith('%PDF-')) {
    throw new ServiceError(
      400,
      'Invalid PDF file',
      'File signature does not match a valid PDF document.',
    );
  }

  let pageCount = 0;
  let perPageTexts: string[] = [];
  try {
    const { extractText, getDocumentProxy } = await import('unpdf');
    const pdf = await getDocumentProxy(new Uint8Array(rawBytes));
    try {
      const result = await extractText(pdf, { mergePages: false });
      pageCount = result.totalPages || 0;
      perPageTexts = Array.isArray(result.text) ? result.text : [String(result.text || '')];
    } finally {
      const destroyFn = (pdf as unknown as { destroy?: () => Promise<void> }).destroy;
      if (typeof destroyFn === 'function') {
        await destroyFn.call(pdf).catch(() => undefined);
      }
    }
  } catch (err) {
    throw new ServiceError(
      400,
      'Corrupted or encrypted PDF',
      `Could not read PDF file: ${err instanceof Error ? err.message : String(err)}`,
    );
  }

  if (pageCount === 0) {
    throw new ServiceError(400, 'Empty PDF', 'The uploaded PDF contains zero pages.');
  }

  const rawPages: PageSectionInput[] = perPageTexts.map((txt, idx) => ({
    pageNum: idx + 1,
    text: cleanSinglePageText(txt),
    usedOcr: false,
  }));
  const { assembled, pagesWithText } = assemblePageSections(rawPages);

  if (!assembled || assembled.replace(/\s+/g, '').length < 15) {
    throw new ServiceError(
      422,
      'No selectable text found in PDF',
      'This PDF appears to be scanned images and no readable text could be extracted. Please paste lecture text directly or upload a text-based PDF/DOCX.',
    );
  }

  const { wordCount, isLowText, warning } = analyzeTextDensity(assembled, pageCount, pagesWithText);
  return {
    filename,
    file_size_bytes: sizeBytes,
    page_count: pageCount,
    pages_with_text: pagesWithText,
    ocr_pages_used: 0,
    word_count: wordCount,
    is_low_text: isLowText,
    warning,
    extracted_text: assembled,
    suggested_title: suggestTitle(filename),
  };
}

export async function validateOptionalAudio(file: {
  originalname: string;
  mimetype?: string;
  buffer: Buffer;
}) {
  const filename = file.originalname || 'audio.mp3';
  const ext = path.extname(filename).toLowerCase();
  const contentType = (file.mimetype || '').toLowerCase();
  if (!ALLOWED_AUDIO_EXTENSIONS.has(ext) && !contentType.startsWith('audio/')) {
    throw new ServiceError(
      400,
      'Unsupported audio format',
      'Supported audio formats: .mp3, .wav, .m4a, .ogg, .opus, .aac, .flac, .webm, .aiff, .mp4, .amr, and .3gp.',
    );
  }

  const sizeBytes = file.buffer.length;
  if (sizeBytes === 0) {
    throw new ServiceError(400, 'Empty audio file', 'The uploaded audio file is empty.');
  }
  if (sizeBytes > 50 * 1024 * 1024) {
    throw new ServiceError(413, 'Audio file too large', 'Maximum audio size is 50 MB.');
  }

  const cleanExt = ext.replace(/^\./, '');
  const mimeType =
    AUDIO_MIME_MAP[cleanExt] ||
    (contentType.startsWith('audio/') ? contentType.split(';')[0].trim() : 'audio/mpeg');

  const { transcribedText, message, errorCode } = await transcribeAudioWithGemini(file.buffer, mimeType);
  return {
    filename,
    file_size_bytes: sizeBytes,
    suggested_title: suggestTitle(filename),
    status: transcribedText ? 'transcribed' : 'attached_optional',
    transcribed_text: transcribedText,
    message,
    ...(errorCode ? { error_code: errorCode } : {}),
  };
}
