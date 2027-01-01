import type JSZip from 'jszip';

export function decodeXmlEntities(input: string): string {
  return input
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#x([0-9a-fA-F]+);/g, (_match, hex) => {
      const code = Number.parseInt(hex, 16);
      return Number.isFinite(code) && code > 0 ? String.fromCodePoint(code) : '';
    })
    .replace(/&#(\d+);/g, (_match, dec) => {
      const code = Number.parseInt(dec, 10);
      return Number.isFinite(code) && code > 0 ? String.fromCodePoint(code) : '';
    });
}

function stripXmlTags(xml: string): string {
  return xml.replace(/<[^>]+>/g, '');
}

function getNumericEntryIndex(filePath: string, pattern: RegExp): number {
  const match = pattern.exec(filePath);
  return match ? Number.parseInt(match[1], 10) : Number.MAX_SAFE_INTEGER;
}

export async function extractDocxFromZip(zip: JSZip): Promise<string> {
  const docEntry = zip.file('word/document.xml');
  if (!docEntry) {
    throw new Error('Missing word/document.xml');
  }
  const xml = await docEntry.async('text');
  const blocks: string[] = [];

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

function extractDrawingMlParagraphs(xml: string): string[] {
  const paragraphs: string[] = [];
  const pMatches = xml.match(/<a:p\b[\s\S]*?<\/a:p>/g) || [];
  for (const p of pMatches) {
    const runs = Array.from(p.matchAll(/<a:t(?:\s[^>]*)?>([\s\S]*?)<\/a:t>/g)).map((m) =>
      decodeXmlEntities(m[1]),
    );
    const line = runs.join('').replace(/\s+/g, ' ').trim();
    if (line) {
      paragraphs.push(line);
    }
  }
  return paragraphs;
}

export async function extractPptxFromZip(zip: JSZip): Promise<{
  text: string;
  slideCount: number;
  slidesWithText: number;
}> {
  const slidePaths = Object.keys(zip.files)
    .filter((name) => /^ppt\/slides\/slide\d+\.xml$/i.test(name))
    .sort(
      (a, b) =>
        getNumericEntryIndex(a, /slide(\d+)\.xml$/i) -
        getNumericEntryIndex(b, /slide(\d+)\.xml$/i),
    );

  if (slidePaths.length === 0) {
    throw new Error('Missing slides in PowerPoint presentation.');
  }

  const sections: string[] = [];
  let slidesWithText = 0;

  for (let i = 0; i < slidePaths.length; i++) {
    const slidePath = slidePaths[i];
    const slideNum = getNumericEntryIndex(slidePath, /slide(\d+)\.xml$/i);
    const labelNum = Number.isFinite(slideNum) && slideNum !== Number.MAX_SAFE_INTEGER ? slideNum : i + 1;
    const entry = zip.file(slidePath);
    if (!entry) continue;

    const slideXml = await entry.async('text');
    const lines = extractDrawingMlParagraphs(slideXml);

    // Include matching speaker notes if present
    const notesPath = `ppt/notesSlides/notesSlide${labelNum}.xml`;
    const notesEntry = zip.file(notesPath);
    if (notesEntry) {
      const notesXml = await notesEntry.async('text');
      const noteLines = extractDrawingMlParagraphs(notesXml).filter(
        (ln) => ln !== String(labelNum),
      );
      if (noteLines.length > 0) {
        lines.push(`Speaker notes: ${noteLines.join(' ')}`);
      }
    }

    const slideBody = lines.join('\n').trim();
    if (slideBody) {
      sections.push(`--- Slide ${labelNum} ---\n${slideBody}`);
      if (slideBody.replace(/\s+/g, '').length >= 10) {
        slidesWithText += 1;
      }
    }
  }

  return {
    text: sections.join('\n\n').trim(),
    slideCount: slidePaths.length,
    slidesWithText,
  };
}

export async function extractOpenDocumentFromZip(zip: JSZip): Promise<string> {
  const entry = zip.file('content.xml');
  if (!entry) {
    throw new Error('Missing content.xml in OpenDocument file.');
  }
  const xml = await entry.async('text');
  const normalized = xml
    .replace(/<text:line-break\s*\/>/g, '\n')
    .replace(/<text:tab\s*\/>/g, '\t')
    .replace(/<text:s\s+text:c="(\d+)"\s*\/>/g, (_m, c) => ' '.repeat(Math.min(16, Number(c) || 1)))
    .replace(/<text:s\s*\/>/g, ' ');

  const blocks: string[] = [];
  const blockRegex = /<text:(h|p)\b[\s\S]*?<\/text:\1>/g;
  let match: RegExpExecArray | null;
  while ((match = blockRegex.exec(normalized)) !== null) {
    const tag = match[1];
    const inner = decodeXmlEntities(stripXmlTags(match[0]))
      .replace(/[ \t]+/g, ' ')
      .trim();
    if (inner) {
      blocks.push(tag === 'h' ? `## ${inner}` : inner);
    }
  }
  return blocks.join('\n\n').trim();
}

export async function extractXlsxFromZip(zip: JSZip): Promise<{
  text: string;
  sheetCount: number;
  sheetsWithText: number;
}> {
  const sharedStrings: string[] = [];
  const sharedEntry = zip.file('xl/sharedStrings.xml');
  if (sharedEntry) {
    const ssXml = await sharedEntry.async('text');
    const siMatches = ssXml.match(/<si\b[\s\S]*?<\/si>/g) || [];
    for (const si of siMatches) {
      const texts = Array.from(si.matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)).map((m) =>
        decodeXmlEntities(m[1]),
      );
      sharedStrings.push(texts.join(''));
    }
  }

  const sheetPaths = Object.keys(zip.files)
    .filter((name) => /^xl\/worksheets\/sheet\d+\.xml$/i.test(name))
    .sort(
      (a, b) =>
        getNumericEntryIndex(a, /sheet(\d+)\.xml$/i) -
        getNumericEntryIndex(b, /sheet(\d+)\.xml$/i),
    );

  if (sheetPaths.length === 0) {
    throw new Error('Missing worksheets in Excel workbook.');
  }

  const sections: string[] = [];
  let sheetsWithText = 0;

  for (let i = 0; i < sheetPaths.length; i++) {
    const sheetPath = sheetPaths[i];
    const entry = zip.file(sheetPath);
    if (!entry) continue;
    const sheetXml = await entry.async('text');
    const rows = sheetXml.match(/<row\b[\s\S]*?<\/row>/g) || [];
    const lines: string[] = [];

    for (const row of rows) {
      const cells = row.match(/<c\b[\s\S]*?(?:\/>|<\/c>)/g) || [];
      const rowValues: string[] = [];
      for (const cell of cells) {
        if (cell.endsWith('/>')) continue;
        const typeMatch = /\bt="([^"]+)"/.exec(cell);
        const cellType = typeMatch ? typeMatch[1] : '';
        let val = '';
        if (cellType === 'inlineStr') {
          const texts = Array.from(cell.matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)).map((m) =>
            decodeXmlEntities(m[1]),
          );
          val = texts.join('');
        } else {
          const vMatch = /<v(?:\s[^>]*)?>([\s\S]*?)<\/v>/.exec(cell);
          const rawVal = vMatch ? decodeXmlEntities(vMatch[1]) : '';
          if (cellType === 's') {
            const idx = Number.parseInt(rawVal, 10);
            val = Number.isFinite(idx) && sharedStrings[idx] !== undefined ? sharedStrings[idx] : '';
          } else if (cellType === 'b') {
            val = rawVal === '1' ? 'TRUE' : 'FALSE';
          } else {
            val = rawVal;
          }
        }
        const cleaned = val.replace(/\s+/g, ' ').trim();
        if (cleaned) rowValues.push(cleaned);
      }
      if (rowValues.length > 0) {
        lines.push(rowValues.join(' | '));
      }
    }

    if (lines.length > 0) {
      const label = sheetPaths.length > 1 ? `--- Sheet ${i + 1} ---\n` : '';
      sections.push(`${label}${lines.join('\n')}`);
      sheetsWithText += 1;
    }
  }

  return {
    text: sections.join('\n\n').trim(),
    sheetCount: sheetPaths.length,
    sheetsWithText,
  };
}

export function extractHtmlText(html: string): string {
  const withoutHidden = html
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<(script|style|noscript|svg|head)\b[\s\S]*?<\/\1>/gi, ' ');

  const withBreaks = withoutHidden
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(?:p|div|li|tr|h[1-6]|section|article|blockquote|pre|header|footer)>/gi, '\n')
    .replace(/<\/(?:td|th)>/gi, ' | ')
    .replace(/<h[1-6][^>]*>/gi, '\n## ');

  const stripped = decodeXmlEntities(withBreaks.replace(/<[^>]+>/g, ''));
  return stripped
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .map((line) => line.replace(/[ \t]+/g, ' ').trim())
    .filter((line, idx, arr) => line !== '' || (idx > 0 && arr[idx - 1] !== ''))
    .join('\n')
    .trim();
}

export function extractRtfText(rtf: string): string {
  if (!rtf) return '';
  let text = rtf;

  // Remove common non-content RTF destination groups
  const ignoredGroups = [
    'fonttbl',
    'colortbl',
    'stylesheet',
    'info',
    'pict',
    'object',
    'xmlnstbl',
    'expandedcolortbl',
    'generator',
  ];
  for (const name of ignoredGroups) {
    const startRe = new RegExp(`\\{\\\\${name}\\b`, 'g');
    let match: RegExpExecArray | null;
    while ((match = startRe.exec(text)) !== null) {
      let depth = 0;
      let end = match.index;
      for (; end < text.length; end++) {
        if (text[end] === '{') depth += 1;
        else if (text[end] === '}') {
          depth -= 1;
          if (depth === 0) break;
        }
      }
      if (depth === 0) {
        text = `${text.slice(0, match.index)} ${text.slice(end + 1)}`;
        startRe.lastIndex = match.index + 1;
      } else {
        break;
      }
    }
  }

  // Handle escaped literals and structure commands
  text = text
    .replace(/\\par[d]?\b ?/g, '\n')
    .replace(/\\line\b ?/g, '\n')
    .replace(/\\tab\b ?/g, '\t')
    .replace(/\\u(-?\d+)\??/g, (_m, n) => {
      let code = Number.parseInt(n, 10);
      if (code < 0) code += 65536;
      return Number.isFinite(code) && code > 0 ? String.fromCharCode(code) : '';
    })
    .replace(/\\'([0-9a-fA-F]{2})/g, (_m, hex) => String.fromCharCode(Number.parseInt(hex, 16)))
    .replace(/\\([{}\\])/g, '$1')
    .replace(/\\\*\\[a-zA-Z]+[^;{}]*;?/g, '')
    .replace(/\\[a-zA-Z]+-?\d* ?/g, '')
    .replace(/[{}]/g, '');

  return text
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .map((line) => line.replace(/[ \t]+/g, ' ').trim())
    .filter((line, idx, arr) => line !== '' || (idx > 0 && arr[idx - 1] !== ''))
    .join('\n')
    .trim();
}

export function extractPlainText(raw: string): string {
  return raw.replace(/^\uFEFF/, '').replace(/\0/g, '').replace(/\r\n/g, '\n').replace(/\r/g, '\n').trim();
}
