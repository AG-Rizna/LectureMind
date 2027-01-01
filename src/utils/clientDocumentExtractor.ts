import { getFileExtension, isPlainTextExt } from '../constants/fileTypes';
import {
  extractDocxFromZip,
  extractHtmlText,
  extractOpenDocumentFromZip,
  extractPlainText,
  extractPptxFromZip,
  extractRtfText,
  extractXlsxFromZip,
} from './officeTextParsers';

export interface ClientExtractResult {
  filename: string;
  file_size_bytes: number;
  page_count: number;
  pages_with_text: number;
  ocr_pages_used: number;
  word_count: number;
  is_low_text: boolean;
  warning: string | null;
  extracted_text: string;
  suggested_title: string;
}

const BULLET_PREFIX_RE =
  /^[\u00b7\u2022\u2023\u25e6\u2043\u2219\u25aa\u25ab\u25cf\u25cb\u25a0\u25a1\uf0b7\uf0a7\uf0d8\uf0fc\u27a2\u27a4\u2794❖➢➔•●▪◦]+\s*/;
const PAGE_NUMBER_LINE_RE = /^(?:(?:page|slide)\s*)?\d{1,4}(?:\s*(?:\/|of)\s*\d{1,4})?$/i;

function suggestTitle(filename: string): string {
  const withoutExt = filename.replace(/\.[^./\\]+$/, '');
  const cleaned = withoutExt.replace(/[_-]+/g, ' ').trim();
  return cleaned ? cleaned.slice(0, 120) : 'Untitled Lecture';
}

function cleanSinglePageText(rawText: string): string {
  if (!rawText) return '';
  let text = rawText.normalize('NFC').replace(/\r\n/g, '\n').replace(/\r/g, '\n').replace(/\0/g, '');
  text = text.replace(/([A-Za-z]{2,})-\n([a-z]{2,})/g, '$1$2');
  const cleanedLines: string[] = [];

  for (const line of text.split('\n')) {
    let ln = line.replace(/[ \t]+/g, ' ').trim();
    if (!ln) {
      if (cleanedLines.length > 0 && cleanedLines[cleanedLines.length - 1] !== '') {
        cleanedLines.push('');
      }
      continue;
    }
    if (PAGE_NUMBER_LINE_RE.test(ln)) continue;
    ln = ln.replace(BULLET_PREFIX_RE, '- ');
    cleanedLines.push(ln);
  }
  return cleanedLines.join('\n').trim();
}

function stripRepeatedHeadersFooters(
  pages: Array<{ pageNum: number; text: string }>,
): Array<{ pageNum: number; text: string }> {
  if (pages.length < 4) return pages;
  const counts = new Map<string, number>();
  for (const page of pages) {
    const uniqueLines = new Set(
      page.text
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean),
    );
    for (const ln of uniqueLines) {
      if (ln.length <= 95 && !ln.startsWith('- ')) {
        counts.set(ln, (counts.get(ln) ?? 0) + 1);
      }
    }
  }
  const threshold = Math.max(3, Math.floor(pages.length * 0.4));
  const boilerplate = new Set<string>();
  for (const [ln, count] of counts.entries()) {
    if (count >= threshold) boilerplate.add(ln);
  }
  if (boilerplate.size === 0) return pages;

  return pages.map((page) => ({
    ...page,
    text: page.text
      .split('\n')
      .filter((ln) => !boilerplate.has(ln.trim()))
      .join('\n')
      .trim(),
  }));
}

function assemblePageSections(pages: Array<{ pageNum: number; text: string }>): {
  assembled: string;
  pagesWithText: number;
} {
  const filtered = stripRepeatedHeadersFooters(pages);
  const sections: string[] = [];
  let pagesWithText = 0;
  for (const page of filtered) {
    if (!page.text) continue;
    sections.push(`--- Slide/Page ${page.pageNum} ---\n${page.text}`);
    if (page.text.replace(/\s+/g, '').length >= 15) {
      pagesWithText += 1;
    }
  }
  return {
    assembled: sections.join('\n\n').trim(),
    pagesWithText,
  };
}

function isMetadataOnly(text: string): boolean {
  const lines = text
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
  const contentLines: string[] = [];
  for (const ln of lines) {
    const low = ln.toLowerCase();
    if (ln.startsWith('--- ') && ln.endsWith(' ---')) continue;
    if (/^(chapter|lecture|unit|week|slide)\s*\d*$/.test(low)) continue;
    if (/^[a-z]{2,6}\s*\d{3,4}/.test(low)) continue;
    if (
      /^(dr|prof|mr|mrs|ms|miss)\b/.test(low) &&
      (low.includes('lecturer') || low.includes('university') || low.includes('|'))
    ) {
      continue;
    }
    if (ln.split(/\s+/).length >= 5) contentLines.push(ln);
  }
  return contentLines.length < 2;
}

function analyzeTextDensity(
  text: string,
  pageCount: number,
  pagesWithText: number,
): { wordCount: number; isLowText: boolean; warning: string | null } {
  const words = text.match(/\S+/g) || [];
  const wordCount = words.length;
  const charCount = text.trim().length;
  const avgCharsPerPage = charCount / Math.max(1, pageCount);
  const isLowText =
    wordCount < 40 ||
    charCount < 220 ||
    isMetadataOnly(text) ||
    (pageCount >= 3 && (pagesWithText / pageCount < 0.4 || avgCharsPerPage < 55));

  const warning = isLowText
    ? `Very little lecture content could be extracted (${wordCount} words across ${pagesWithText} of ${pageCount} pages — mostly title/header lines or image-based slides). Please paste your lecture text below or upload screenshots as images for OCR.`
    : null;

  return { wordCount, isLowText, warning };
}

function isZipSignature(bytes: Uint8Array): boolean {
  return (
    bytes.length >= 4 &&
    bytes[0] === 0x50 &&
    bytes[1] === 0x4b &&
    bytes[2] === 0x03 &&
    bytes[3] === 0x04
  );
}

function buildShortResult(filename: string, sizeBytes: number, text: string): ClientExtractResult {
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

/**
 * Compresses/resizes large browser-renderable images before sending to /lectures/extract
 * so high-resolution phone photos stay comfortably below serverless body limits.
 */
export async function prepareImageForUpload(
  file: File,
  maxBytes = 3 * 1024 * 1024,
  maxDimension = 2048,
): Promise<File> {
  if (file.size <= maxBytes) {
    return file;
  }

  const ext = getFileExtension(file.name);
  if (ext === 'heic' || ext === 'heif' || ext === 'tif' || ext === 'tiff') {
    throw new Error(
      `This .${ext} image is ${(file.size / (1024 * 1024)).toFixed(1)} MB. Please convert it to JPG or PNG (or resize it under 3 MB) before uploading.`,
    );
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not decode this image in the browser.'));
      el.src = objectUrl;
    });

    const largest = Math.max(img.naturalWidth, img.naturalHeight);
    let scale = largest > maxDimension ? maxDimension / largest : 1;
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Browser canvas is unavailable to resize this large image.');
    }

    const baseName = file.name.replace(/\.[^./\\]+$/, '') || 'lecture-image';
    for (const quality of [0.86, 0.72, 0.58]) {
      const w = Math.max(1, Math.round(img.naturalWidth * scale));
      const h = Math.max(1, Math.round(img.naturalHeight * scale));
      canvas.width = w;
      canvas.height = h;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, w, h);
      ctx.drawImage(img, 0, 0, w, h);

      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((b) => resolve(b), 'image/jpeg', quality),
      );
      if (blob && blob.size <= maxBytes) {
        return new File([blob], `${baseName}.jpg`, { type: 'image/jpeg' });
      }
      scale *= 0.78;
    }

    throw new Error(
      'This image is still too large after compression. Please crop or resize it under 3 MB and try again.',
    );
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export async function extractLectureFileInBrowser(
  file: File,
  onProgress?: (pct: number) => void,
): Promise<ClientExtractResult> {
  const filename = file.name || 'lecture.txt';
  const ext = getFileExtension(filename);
  const sizeBytes = file.size;

  if (sizeBytes === 0) {
    throw new Error('The uploaded file is empty.');
  }

  onProgress?.(15);

  if (isPlainTextExt(ext)) {
    const text = extractPlainText(await file.text());
    if (!text) {
      throw new Error('The file contains no readable text content.');
    }
    onProgress?.(100);
    return buildShortResult(filename, sizeBytes, text);
  }

  if (ext === 'html' || ext === 'htm') {
    const text = extractHtmlText(await file.text());
    if (!text) {
      throw new Error('The HTML file contains no readable lecture content.');
    }
    onProgress?.(100);
    return buildShortResult(filename, sizeBytes, text);
  }

  if (ext === 'rtf') {
    const text = extractRtfText(await file.text());
    if (!text) {
      throw new Error('The RTF file contains no readable lecture content.');
    }
    onProgress?.(100);
    return buildShortResult(filename, sizeBytes, text);
  }

  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  onProgress?.(40);

  if (ext === 'docx') {
    if (!isZipSignature(bytes)) {
      throw new Error('File signature does not match a valid .docx document.');
    }
    const { default: JSZip } = await import('jszip');
    const zip = await JSZip.loadAsync(bytes);
    const extracted = await extractDocxFromZip(zip);
    onProgress?.(100);
    if (!extracted) {
      throw new Error('This Word document contains no extractable paragraphs or tables.');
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

  if (ext === 'pptx') {
    if (!isZipSignature(bytes)) {
      throw new Error('File signature does not match a valid .pptx presentation.');
    }
    const { default: JSZip } = await import('jszip');
    const zip = await JSZip.loadAsync(bytes);
    const result = await extractPptxFromZip(zip);
    onProgress?.(100);
    if (!result.text) {
      throw new Error(
        'This PowerPoint deck contains no extractable slide text. If slides are images, upload screenshots or paste the notes.',
      );
    }
    const { wordCount, isLowText, warning } = analyzeTextDensity(
      result.text,
      result.slideCount,
      result.slidesWithText,
    );
    return {
      filename,
      file_size_bytes: sizeBytes,
      page_count: result.slideCount,
      pages_with_text: result.slidesWithText,
      ocr_pages_used: 0,
      word_count: wordCount,
      is_low_text: isLowText,
      warning,
      extracted_text: result.text,
      suggested_title: suggestTitle(filename),
    };
  }

  if (ext === 'odt' || ext === 'odp') {
    if (!isZipSignature(bytes)) {
      throw new Error(`File signature does not match a valid .${ext} document.`);
    }
    const { default: JSZip } = await import('jszip');
    const zip = await JSZip.loadAsync(bytes);
    const extracted = await extractOpenDocumentFromZip(zip);
    onProgress?.(100);
    if (!extracted) {
      throw new Error('This OpenDocument file contains no extractable text.');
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

  if (ext === 'xlsx') {
    if (!isZipSignature(bytes)) {
      throw new Error('File signature does not match a valid .xlsx workbook.');
    }
    const { default: JSZip } = await import('jszip');
    const zip = await JSZip.loadAsync(bytes);
    const result = await extractXlsxFromZip(zip);
    onProgress?.(100);
    if (!result.text) {
      throw new Error('This Excel workbook contains no readable cells.');
    }
    const base = buildShortResult(filename, sizeBytes, result.text);
    return {
      ...base,
      page_count: result.sheetCount,
      pages_with_text: result.sheetsWithText,
    };
  }

  if (ext === 'pdf') {
    const header = new TextDecoder('latin1').decode(bytes.subarray(0, 32)).trimStart();
    if (!header.startsWith('%PDF-')) {
      throw new Error('File signature does not match a valid PDF document.');
    }
    const { extractText, getDocumentProxy } = await import('unpdf');
    let pdf: Awaited<ReturnType<typeof getDocumentProxy>> | null = null;
    try {
      pdf = await getDocumentProxy(bytes);
      onProgress?.(65);
      const result = await extractText(pdf, { mergePages: false });
      const pageCount = result.totalPages || 0;
      const perPageTexts = Array.isArray(result.text) ? result.text : [String(result.text || '')];
      onProgress?.(90);

      if (pageCount === 0) {
        throw new Error('The uploaded PDF contains zero pages.');
      }

      const rawPages = perPageTexts.map((txt, idx) => ({
        pageNum: idx + 1,
        text: cleanSinglePageText(txt),
      }));
      const { assembled, pagesWithText } = assemblePageSections(rawPages);

      if (!assembled || assembled.replace(/\s+/g, '').length < 15) {
        throw new Error(
          'This PDF appears to be scanned images and no readable text could be extracted. Please upload page screenshots as images (for OCR), paste lecture text directly, or upload a text-based PDF/DOCX.',
        );
      }

      const { wordCount, isLowText, warning } = analyzeTextDensity(
        assembled,
        pageCount,
        pagesWithText,
      );
      onProgress?.(100);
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
    } finally {
      const destroyFn = pdf
        ? (pdf as unknown as { destroy?: () => Promise<void> }).destroy
        : undefined;
      if (typeof destroyFn === 'function') {
        await destroyFn.call(pdf).catch(() => undefined);
      }
    }
  }

  throw new Error('Unsupported format for browser extraction.');
}
