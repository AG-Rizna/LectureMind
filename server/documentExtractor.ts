import path from 'node:path';
import {
  AUDIO_EXT_SET,
  AUDIO_MIME_MAP,
  IMAGE_EXT_SET,
  IMAGE_MIME_MAP,
  isPlainTextExt,
  isSupportedDocumentExt,
} from '../src/constants/fileTypes.ts';
import {
  extractDocxFromZip,
  extractHtmlText,
  extractOpenDocumentFromZip,
  extractPlainText,
  extractPptxFromZip,
  extractRtfText,
  extractXlsxFromZip,
} from '../src/utils/officeTextParsers.ts';
import {
  analyzeTextDensity,
  assemblePageSections,
  cleanSinglePageText,
  type PageSectionInput,
} from './lectureLogic.ts';
import {
  extractTextFromImageWithGemini,
  ServiceError,
  transcribeAudioWithGemini,
} from './aiService.ts';

function suggestTitle(filename: string): string {
  const stem = path.basename(filename, path.extname(filename));
  const cleaned = stem.replace(/[_-]+/g, ' ').trim();
  return cleaned ? cleaned.slice(0, 120) : 'Untitled Lecture';
}

function isZipSignature(rawBytes: Buffer): boolean {
  return rawBytes.length >= 4 && rawBytes.readUInt32BE(0) === 0x504b0304;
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

function buildTextResult(params: {
  filename: string;
  sizeBytes: number;
  extracted: string;
  pageCount?: number;
  pagesWithText?: number;
  ocrPagesUsed?: number;
  promptTokens?: number;
  completionTokens?: number;
  modelUsed?: string;
  shortNote?: boolean;
}) {
  const pageCount = params.pageCount ?? 1;
  const pagesWithText = params.pagesWithText ?? 1;
  const ocrPagesUsed = params.ocrPagesUsed ?? 0;

  if (params.shortNote) {
    const wordCount = (params.extracted.match(/\S+/g) || []).length;
    const isLowText = wordCount < 15 || params.extracted.length < 80;
    return {
      filename: params.filename,
      file_size_bytes: params.sizeBytes,
      page_count: pageCount,
      pages_with_text: pagesWithText,
      ocr_pages_used: ocrPagesUsed,
      word_count: wordCount,
      is_low_text: isLowText,
      warning: isLowText
        ? 'Very little text was found in this file. Please paste additional lecture notes before generating a summary.'
        : null,
      extracted_text: params.extracted,
      suggested_title: suggestTitle(params.filename),
      ...(params.promptTokens !== undefined ? { _usage_prompt_tokens: params.promptTokens } : {}),
      ...(params.completionTokens !== undefined
        ? { _usage_completion_tokens: params.completionTokens }
        : {}),
      ...(params.modelUsed ? { _usage_model: params.modelUsed } : {}),
    };
  }

  const { wordCount, isLowText, warning } = analyzeTextDensity(
    params.extracted,
    pageCount,
    pagesWithText,
  );
  return {
    filename: params.filename,
    file_size_bytes: params.sizeBytes,
    page_count: pageCount,
    pages_with_text: pagesWithText,
    ocr_pages_used: ocrPagesUsed,
    word_count: wordCount,
    is_low_text: isLowText,
    warning,
    extracted_text: params.extracted,
    suggested_title: suggestTitle(params.filename),
    ...(params.promptTokens !== undefined ? { _usage_prompt_tokens: params.promptTokens } : {}),
    ...(params.completionTokens !== undefined
      ? { _usage_completion_tokens: params.completionTokens }
      : {}),
    ...(params.modelUsed ? { _usage_model: params.modelUsed } : {}),
  };
}

export async function extractLectureFile(file: {
  originalname: string;
  mimetype?: string;
  buffer: Buffer;
}) {
  const filename = file.originalname || 'lecture.txt';
  const ext = path.extname(filename).toLowerCase();
  const cleanExt = ext.replace(/^\./, '');
  const contentType = (file.mimetype || '').toLowerCase().split(';')[0].trim();
  const isImage =
    contentType !== 'image/svg+xml' && (IMAGE_EXT_SET.has(cleanExt) || contentType.startsWith('image/'));

  if (!isImage && !isSupportedDocumentExt(cleanExt)) {
    throw new ServiceError(
      400,
      'Unsupported file type',
      'Supported lecture formats: PDF, Word (.docx, .doc), PowerPoint (.pptx), Excel (.xlsx), OpenDocument (.odt, .odp), RTF, HTML, Markdown, CSV, JSON, XML, TXT, images (PNG, JPG, WebP, GIF, BMP, TIFF, HEIC), and audio recordings.',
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

  // Image OCR via server-side Gemini Vision
  if (isImage) {
    const mimeType =
      IMAGE_MIME_MAP[cleanExt] ||
      (contentType.startsWith('image/') && contentType !== 'image/svg+xml'
        ? contentType
        : 'image/jpeg');
    const ocr = await extractTextFromImageWithGemini(rawBytes, mimeType);
    if (!ocr.extractedText || ocr.extractedText.replace(/\s+/g, '').length < 5) {
      throw new ServiceError(
        422,
        'No readable text in image',
        'No readable lecture text was detected in this image. Please upload a clearer, well-lit photo or screenshot.',
      );
    }
    return buildTextResult({
      filename,
      sizeBytes,
      extracted: ocr.extractedText,
      pageCount: 1,
      pagesWithText: 1,
      ocrPagesUsed: 1,
      promptTokens: ocr.promptTokens,
      completionTokens: ocr.completionTokens,
      modelUsed: ocr.modelUsed,
      shortNote: true,
    });
  }

  // Plain-text formats (.txt, .md, .markdown, .csv, .tsv, .json, .xml, .log, .yaml, .yml)
  if (isPlainTextExt(cleanExt)) {
    const text = extractPlainText(rawBytes.toString('utf8'));
    if (!text) {
      throw new ServiceError(400, 'No readable text', 'The file contains no readable text content.');
    }
    return buildTextResult({ filename, sizeBytes, extracted: text, shortNote: true });
  }

  if (cleanExt === 'html' || cleanExt === 'htm') {
    const text = extractHtmlText(rawBytes.toString('utf8'));
    if (!text) {
      throw new ServiceError(
        422,
        'No readable text in HTML',
        'The HTML file contains no readable lecture content.',
      );
    }
    return buildTextResult({ filename, sizeBytes, extracted: text, shortNote: true });
  }

  if (cleanExt === 'rtf') {
    const text = extractRtfText(rawBytes.toString('utf8'));
    if (!text) {
      throw new ServiceError(
        422,
        'No readable text in RTF',
        'The RTF file contains no readable lecture content.',
      );
    }
    return buildTextResult({ filename, sizeBytes, extracted: text, shortNote: true });
  }

  if (cleanExt === 'docx') {
    if (!isZipSignature(rawBytes)) {
      throw new ServiceError(
        400,
        'Invalid DOCX file',
        'File signature does not match a valid .docx document.',
      );
    }
    let extracted = '';
    try {
      const { default: JSZip } = await import('jszip');
      const zip = await JSZip.loadAsync(rawBytes);
      extracted = await extractDocxFromZip(zip);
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
    return buildTextResult({ filename, sizeBytes, extracted });
  }

  if (cleanExt === 'pptx') {
    if (!isZipSignature(rawBytes)) {
      throw new ServiceError(
        400,
        'Invalid PPTX file',
        'File signature does not match a valid .pptx presentation.',
      );
    }
    try {
      const { default: JSZip } = await import('jszip');
      const zip = await JSZip.loadAsync(rawBytes);
      const result = await extractPptxFromZip(zip);
      if (!result.text) {
        throw new ServiceError(
          422,
          'No text found in PPTX',
          'This PowerPoint deck contains no extractable slide text. If slides are images, upload screenshots or paste the notes.',
        );
      }
      return buildTextResult({
        filename,
        sizeBytes,
        extracted: result.text,
        pageCount: result.slideCount,
        pagesWithText: result.slidesWithText,
      });
    } catch (err) {
      if (err instanceof ServiceError) throw err;
      throw new ServiceError(
        400,
        'Invalid PPTX file',
        `Could not read PowerPoint presentation: ${err instanceof Error ? err.message : String(err)}`,
      );
    }
  }

  if (cleanExt === 'odt' || cleanExt === 'odp') {
    if (!isZipSignature(rawBytes)) {
      throw new ServiceError(
        400,
        `Invalid ${cleanExt.toUpperCase()} file`,
        `File signature does not match a valid .${cleanExt} document.`,
      );
    }
    try {
      const { default: JSZip } = await import('jszip');
      const zip = await JSZip.loadAsync(rawBytes);
      const extracted = await extractOpenDocumentFromZip(zip);
      if (!extracted) {
        throw new ServiceError(
          422,
          `No text found in ${cleanExt.toUpperCase()}`,
          'This OpenDocument file contains no extractable text.',
        );
      }
      return buildTextResult({ filename, sizeBytes, extracted });
    } catch (err) {
      if (err instanceof ServiceError) throw err;
      throw new ServiceError(
        400,
        `Invalid ${cleanExt.toUpperCase()} file`,
        `Could not read OpenDocument file: ${err instanceof Error ? err.message : String(err)}`,
      );
    }
  }

  if (cleanExt === 'xlsx') {
    if (!isZipSignature(rawBytes)) {
      throw new ServiceError(
        400,
        'Invalid XLSX file',
        'File signature does not match a valid .xlsx workbook.',
      );
    }
    try {
      const { default: JSZip } = await import('jszip');
      const zip = await JSZip.loadAsync(rawBytes);
      const result = await extractXlsxFromZip(zip);
      if (!result.text) {
        throw new ServiceError(
          422,
          'No text found in XLSX',
          'This Excel workbook contains no readable cells.',
        );
      }
      return buildTextResult({
        filename,
        sizeBytes,
        extracted: result.text,
        pageCount: result.sheetCount,
        pagesWithText: result.sheetsWithText,
        shortNote: true,
      });
    } catch (err) {
      if (err instanceof ServiceError) throw err;
      throw new ServiceError(
        400,
        'Invalid XLSX file',
        `Could not read Excel workbook: ${err instanceof Error ? err.message : String(err)}`,
      );
    }
  }

  if (cleanExt === 'doc') {
    const extracted = extractLegacyDoc(rawBytes);
    return buildTextResult({ filename, sizeBytes, extracted });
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
      'This PDF appears to be scanned images and no readable text could be extracted. Please upload page screenshots as images (for OCR), paste lecture text directly, or upload a text-based PDF/DOCX.',
    );
  }

  return buildTextResult({
    filename,
    sizeBytes,
    extracted: assembled,
    pageCount,
    pagesWithText,
  });
}

export async function validateOptionalAudio(file: {
  originalname: string;
  mimetype?: string;
  buffer: Buffer;
}) {
  const filename = file.originalname || 'audio.mp3';
  const ext = path.extname(filename).toLowerCase();
  const cleanExt = ext.replace(/^\./, '');
  const contentType = (file.mimetype || '').toLowerCase();
  if (!AUDIO_EXT_SET.has(cleanExt) && !contentType.startsWith('audio/')) {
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
