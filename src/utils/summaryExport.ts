import { jsPDF } from 'jspdf';
import { normalizeSummaryMarkdown } from './summaryFormat';

export { normalizeSummaryMarkdown };

export type SummaryContentBlock =
  | { type: 'h2'; text: string }
  | { type: 'h3'; text: string }
  | { type: 'ol'; items: string[] }
  | { type: 'ul'; items: string[] }
  | { type: 'p'; text: string };

export interface InlineRun {
  text: string;
  kind: 'normal' | 'bold' | 'code';
}

export interface SummaryPdfPayload {
  title: string;
  subject?: string;
  sourceLanguage: string;
  activeLanguage: string;
  summaryLength?: string;
  createdAt?: string;
  summaryText: string;
  keyPoints: string[];
}

export function parseInlineRuns(text: string): InlineRun[] {
  if (!text) return [];
  const tokens = String(text).split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  const runs: InlineRun[] = [];
  for (const token of tokens) {
    if (!token) continue;
    if (token.startsWith('**') && token.endsWith('**') && token.length > 4) {
      runs.push({ text: token.slice(2, -2), kind: 'bold' });
    } else if (token.startsWith('`') && token.endsWith('`') && token.length > 2) {
      runs.push({ text: token.slice(1, -1), kind: 'code' });
    } else {
      runs.push({ text: token, kind: 'normal' });
    }
  }
  return runs;
}

export function parseSummaryBlocks(text?: string): SummaryContentBlock[] {
  if (!text) return [];
  const normalized = normalizeSummaryMarkdown(text);
  const lines = normalized.split('\n');
  const blocks: SummaryContentBlock[] = [];
  let i = 0;

  while (i < lines.length) {
    const raw = lines[i].trim();
    if (!raw) {
      i += 1;
      continue;
    }

    const h3Match = raw.match(/^#{3,4}\s+(.+)$/);
    if (h3Match) {
      blocks.push({ type: 'h3', text: h3Match[1].trim() });
      i += 1;
      continue;
    }

    const h2Match = raw.match(/^#{1,2}\s+(.+)$/);
    if (h2Match) {
      blocks.push({ type: 'h2', text: h2Match[1].trim() });
      i += 1;
      continue;
    }

    if (/^\d+\.\s+/.test(raw)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ''));
        i += 1;
      }
      blocks.push({ type: 'ol', items });
      continue;
    }

    if (/^[-*•]\s+/.test(raw)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*•]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*•]\s+/, ''));
        i += 1;
      }
      blocks.push({ type: 'ul', items });
      continue;
    }

    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !/^#{1,4}\s+/.test(lines[i].trim()) &&
      !/^\d+\.\s+/.test(lines[i].trim()) &&
      !/^[-*•]\s+/.test(lines[i].trim())
    ) {
      paraLines.push(lines[i].trim());
      i += 1;
    }
    blocks.push({ type: 'p', text: paraLines.join(' ') });
  }

  return blocks;
}

export function buildSummaryPdfFilename(title: string, activeLanguage: string): string {
  const safePart = (value: string) =>
    value
      .replace(/[^\p{L}\p{N}\s-]+/gu, '')
      .trim()
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .slice(0, 60);
  const titlePart = safePart(title) || 'lecture-summary';
  const langPart = safePart(activeLanguage) || 'summary';
  return `LectureMind-${titlePart}-${langPart}.pdf`;
}

// Logical A4 canvas dimensions at 96 DPI (rendered at 2x for crisp print quality)
const PAGE_W = 794;
const PAGE_H = 1123;
const SCALE = 2;
const MARGIN_X = 56;
const CONTENT_W = PAGE_W - MARGIN_X * 2;
const TOP_MARGIN_CONT = 56;
const BOTTOM_LIMIT = PAGE_H - 64;

const COLORS = {
  tealDark: '#2D7BE3',
  teal: '#1798B8',
  lagoon: '#18B88E',
  aquaSoft: '#F1F8FC',
  codeBg: '#E9F5FC',
  border: '#CFE2EC',
  divider: '#E2EDF3',
  navy: '#172B3A',
  slate: '#64748B',
  muted: '#94A3B8',
  white: '#FFFFFF',
};

function getFontFamily(language: string): string {
  if (language === 'Tamil') {
    return '"Noto Sans Tamil", "DM Sans", system-ui, sans-serif';
  }
  if (language === 'Sinhala') {
    return '"Noto Sans Sinhala", "DM Sans", system-ui, sans-serif';
  }
  return '"DM Sans", "Noto Sans Tamil", "Noto Sans Sinhala", system-ui, sans-serif';
}

function getDisplayFont(language: string): string {
  if (language === 'Tamil') {
    return '"Noto Sans Tamil", "Plus Jakarta Sans", system-ui, sans-serif';
  }
  if (language === 'Sinhala') {
    return '"Noto Sans Sinhala", "Plus Jakarta Sans", system-ui, sans-serif';
  }
  return '"Plus Jakarta Sans", "Noto Sans Tamil", "Noto Sans Sinhala", system-ui, sans-serif';
}

const MONO_FONT = '"JetBrains Mono", ui-monospace, SFMono-Regular, monospace';

interface StyledWord {
  text: string;
  kind: 'normal' | 'bold' | 'code';
  isSpace: boolean;
  width: number;
}

function setRunFont(
  ctx: CanvasRenderingContext2D,
  kind: 'normal' | 'bold' | 'code',
  sizePx: number,
  bodyFont: string,
) {
  if (kind === 'code') {
    ctx.font = `500 ${Math.max(10.5, sizePx - 1)}px ${MONO_FONT}`;
  } else if (kind === 'bold') {
    ctx.font = `700 ${sizePx}px ${bodyFont}`;
  } else {
    ctx.font = `400 ${sizePx}px ${bodyFont}`;
  }
}

function wrapRuns(
  ctx: CanvasRenderingContext2D,
  runs: InlineRun[],
  maxWidth: number,
  sizePx: number,
  bodyFont: string,
): StyledWord[][] {
  const tokens: StyledWord[] = [];
  for (const run of runs) {
    setRunFont(ctx, run.kind, sizePx, bodyFont);
    if (run.kind === 'code') {
      const display = run.text.trim();
      if (!display) continue;
      const width = ctx.measureText(display).width + 8;
      if (width <= maxWidth) {
        tokens.push({ text: display, kind: 'code', isSpace: false, width });
        continue;
      }
    }
    const parts = run.text.split(/(\s+)/);
    for (const part of parts) {
      if (!part) continue;
      const isSpace = /^\s+$/.test(part);
      const display = isSpace ? ' ' : part;
      const pad = !isSpace && run.kind === 'code' ? 6 : 0;
      const width = ctx.measureText(display).width + pad;
      tokens.push({ text: display, kind: run.kind, isSpace, width });
    }
  }

  const lines: StyledWord[][] = [];
  let current: StyledWord[] = [];
  let currentWidth = 0;

  const pushCurrent = () => {
    while (current.length > 0 && current[current.length - 1].isSpace) {
      current.pop();
    }
    if (current.length > 0) {
      lines.push(current);
    }
    current = [];
    currentWidth = 0;
  };

  for (const token of tokens) {
    if (token.isSpace) {
      if (current.length === 0) continue;
      if (currentWidth + token.width <= maxWidth) {
        current.push(token);
        currentWidth += token.width;
      } else {
        pushCurrent();
      }
      continue;
    }

    if (currentWidth + token.width <= maxWidth) {
      current.push(token);
      currentWidth += token.width;
      continue;
    }

    if (current.length > 0) {
      pushCurrent();
    }

    if (token.width <= maxWidth) {
      current.push(token);
      currentWidth = token.width;
      continue;
    }

    // Fallback for single very long word/URL: split by Unicode code point
    setRunFont(ctx, token.kind, sizePx, bodyFont);
    const chars = Array.from(token.text);
    let chunk = '';
    let chunkWidth = 0;
    for (const ch of chars) {
      const chW = ctx.measureText(ch).width;
      if (chunk && chunkWidth + chW > maxWidth) {
        current.push({ text: chunk, kind: token.kind, isSpace: false, width: chunkWidth });
        pushCurrent();
        chunk = ch;
        chunkWidth = chW;
      } else {
        chunk += ch;
        chunkWidth += chW;
      }
    }
    if (chunk) {
      current.push({ text: chunk, kind: token.kind, isSpace: false, width: chunkWidth });
      currentWidth = chunkWidth;
    }
  }

  pushCurrent();
  return lines;
}

function wrapPlainText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  font: string,
): string[] {
  ctx.font = font;
  const words = text.trim().split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = '';

  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      line = candidate;
    } else {
      if (line) lines.push(line);
      if (ctx.measureText(word).width <= maxWidth) {
        line = word;
      } else {
        let chunk = '';
        for (const ch of Array.from(word)) {
          if (chunk && ctx.measureText(chunk + ch).width > maxWidth) {
            lines.push(chunk);
            chunk = ch;
          } else {
            chunk += ch;
          }
        }
        line = chunk;
      }
    }
  }
  if (line) lines.push(line);
  return lines;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function drawStyledLine(
  ctx: CanvasRenderingContext2D,
  line: StyledWord[],
  x: number,
  baselineY: number,
  sizePx: number,
  bodyFont: string,
) {
  let cursorX = x;
  for (const token of line) {
    setRunFont(ctx, token.kind, sizePx, bodyFont);
    if (!token.isSpace && token.kind === 'code') {
      const textW = ctx.measureText(token.text).width;
      drawRoundedRect(ctx, cursorX, baselineY - sizePx + 1, textW + 6, sizePx + 4, 3);
      ctx.fillStyle = COLORS.codeBg;
      ctx.fill();
      ctx.strokeStyle = '#BCEEE7';
      ctx.lineWidth = 0.75;
      ctx.stroke();
      ctx.fillStyle = COLORS.teal;
      ctx.fillText(token.text, cursorX + 3, baselineY);
      cursorX += textW + 6;
    } else {
      ctx.fillStyle = COLORS.navy;
      ctx.fillText(token.text, cursorX, baselineY);
      cursorX += token.width;
    }
  }
}

async function ensureFontsReady(language: string) {
  if (typeof document === 'undefined' || !('fonts' in document)) return;
  try {
    const loads: Promise<unknown>[] = [
      document.fonts.load('400 13px "DM Sans"'),
      document.fonts.load('700 13px "DM Sans"'),
      document.fonts.load('700 22px "Plus Jakarta Sans"'),
    ];
    if (language === 'Tamil') {
      loads.push(document.fonts.load('400 13px "Noto Sans Tamil"'));
      loads.push(document.fonts.load('700 13px "Noto Sans Tamil"'));
    } else if (language === 'Sinhala') {
      loads.push(document.fonts.load('400 13px "Noto Sans Sinhala"'));
      loads.push(document.fonts.load('700 13px "Noto Sans Sinhala"'));
    }
    await Promise.race([
      Promise.allSettled(loads).then(() => document.fonts.ready),
      new Promise((resolve) => setTimeout(resolve, 2500)),
    ]);
  } catch {
    // Proceed with available system fallback fonts
  }
}

function createPageCanvas(): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
  const canvas = document.createElement('canvas');
  canvas.width = PAGE_W * SCALE;
  canvas.height = PAGE_H * SCALE;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not initialize PDF canvas renderer.');
  }
  ctx.scale(SCALE, SCALE);
  ctx.fillStyle = COLORS.white;
  ctx.fillRect(0, 0, PAGE_W, PAGE_H);
  return { canvas, ctx };
}

function drawTopAccentBar(ctx: CanvasRenderingContext2D, height: number) {
  const grad = ctx.createLinearGradient(0, 0, PAGE_W, 0);
  grad.addColorStop(0, COLORS.tealDark);
  grad.addColorStop(0.5, COLORS.teal);
  grad.addColorStop(1, COLORS.lagoon);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, PAGE_W, height);
}

export async function downloadSummaryAsPdf(payload: SummaryPdfPayload): Promise<string> {
  await ensureFontsReady(payload.activeLanguage);

  const bodyFont = getFontFamily(payload.activeLanguage);
  const displayFont = getDisplayFont(payload.activeLanguage);
  const isIndic = payload.activeLanguage === 'Tamil' || payload.activeLanguage === 'Sinhala';
  const bodySize = isIndic ? 12.5 : 12.5;
  const bodyLineH = isIndic ? 23 : 21;

  const formattedDate = payload.createdAt
    ? new Date(payload.createdAt).toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
    : new Date().toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      });

  const fullTitle = payload.subject ? `${payload.subject} – ${payload.title}` : payload.title;
  const metaParts = [
    `Source: ${payload.sourceLanguage}`,
    `Language: ${payload.activeLanguage}`,
    payload.summaryLength
      ? `Length: ${payload.summaryLength.charAt(0).toUpperCase()}${payload.summaryLength.slice(1)}`
      : '',
  ].filter(Boolean);

  const pages: { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D }[] = [];
  let current = createPageCanvas();
  pages.push(current);

  const newPage = () => {
    current = createPageCanvas();
    drawTopAccentBar(current.ctx, 3);
    pages.push(current);
    return TOP_MARGIN_CONT;
  };

  let y = 0;

  const ensureSpace = (needed: number) => {
    if (y + needed > BOTTOM_LIMIT) {
      y = newPage();
    }
  };

  // --- First-page branded header ---
  drawTopAccentBar(current.ctx, 6);
  y = 38;

  // Brand mark pill + wordmark
  drawRoundedRect(current.ctx, MARGIN_X, y - 13, 24, 24, 6);
  const logoGrad = current.ctx.createLinearGradient(MARGIN_X, y - 13, MARGIN_X + 24, y + 11);
  logoGrad.addColorStop(0, COLORS.tealDark);
  logoGrad.addColorStop(1, COLORS.lagoon);
  current.ctx.fillStyle = logoGrad;
  current.ctx.fill();

  current.ctx.fillStyle = COLORS.white;
  current.ctx.font = '700 12px "Plus Jakarta Sans", system-ui, sans-serif';
  current.ctx.textAlign = 'center';
  current.ctx.fillText('LM', MARGIN_X + 12, y + 3.5);
  current.ctx.textAlign = 'left';

  current.ctx.font = '700 15px "Plus Jakarta Sans", system-ui, sans-serif';
  current.ctx.fillStyle = COLORS.navy;
  current.ctx.fillText('Lecture', MARGIN_X + 33, y + 4);
  const lectureW = current.ctx.measureText('Lecture').width;
  current.ctx.fillStyle = COLORS.teal;
  current.ctx.fillText('Mind', MARGIN_X + 33 + lectureW, y + 4);

  current.ctx.font = '500 10.5px "DM Sans", system-ui, sans-serif';
  current.ctx.fillStyle = COLORS.slate;
  current.ctx.textAlign = 'right';
  current.ctx.fillText(formattedDate, PAGE_W - MARGIN_X, y + 3);
  current.ctx.textAlign = 'left';

  y += 30;

  // Subtle eyebrow label
  current.ctx.font = '700 9.5px "DM Sans", system-ui, sans-serif';
  current.ctx.fillStyle = COLORS.teal;
  current.ctx.fillText('MULTILINGUAL LECTURE SUMMARY', MARGIN_X, y);
  y += 26;

  // Lecture Title
  const titleFont = `700 22px ${displayFont}`;
  const titleLines = wrapPlainText(current.ctx, fullTitle, CONTENT_W, titleFont);
  current.ctx.font = titleFont;
  current.ctx.fillStyle = COLORS.navy;
  for (const tLine of titleLines) {
    ensureSpace(30);
    current.ctx.font = titleFont;
    current.ctx.fillStyle = COLORS.navy;
    current.ctx.fillText(tLine, MARGIN_X, y);
    y += 29;
  }

  y += 4;

  // Metadata bar
  const metaText = metaParts.join('  ·  ');
  current.ctx.font = '500 11px "DM Sans", system-ui, sans-serif';
  drawRoundedRect(current.ctx, MARGIN_X, y, CONTENT_W, 28, 7);
  current.ctx.fillStyle = COLORS.aquaSoft;
  current.ctx.fill();
  current.ctx.strokeStyle = COLORS.border;
  current.ctx.lineWidth = 1;
  current.ctx.stroke();

  current.ctx.fillStyle = COLORS.slate;
  current.ctx.fillText(metaText, MARGIN_X + 12, y + 18);
  y += 48;

  // --- Summary section heading ---
  const drawSectionHeading = (label: string) => {
    ensureSpace(56);
    current.ctx.fillStyle = COLORS.teal;
    drawRoundedRect(current.ctx, MARGIN_X, y - 12, 4, 16, 2);
    current.ctx.fill();

    current.ctx.font = '700 14.5px "Plus Jakarta Sans", system-ui, sans-serif';
    current.ctx.fillStyle = COLORS.navy;
    current.ctx.fillText(label, MARGIN_X + 11, y + 1);
    y += 12;

    current.ctx.strokeStyle = COLORS.divider;
    current.ctx.lineWidth = 1;
    current.ctx.beginPath();
    current.ctx.moveTo(MARGIN_X, y);
    current.ctx.lineTo(PAGE_W - MARGIN_X, y);
    current.ctx.stroke();
    y += 20;
  };

  drawSectionHeading('Summary');

  const blocks = parseSummaryBlocks(payload.summaryText);
  for (const block of blocks) {
    if (block.type === 'h2') {
      const headingLines = wrapPlainText(
        current.ctx,
        block.text.replace(/\*\*/g, ''),
        CONTENT_W,
        `700 13.5px ${displayFont}`,
      );
      ensureSpace(headingLines.length * 22 + 34);
      y += 6;
      for (const hLine of headingLines) {
        current.ctx.font = `700 13.5px ${displayFont}`;
        current.ctx.fillStyle = COLORS.teal;
        current.ctx.fillText(hLine, MARGIN_X, y);
        y += 21;
      }
      current.ctx.strokeStyle = COLORS.divider;
      current.ctx.lineWidth = 0.85;
      current.ctx.beginPath();
      current.ctx.moveTo(MARGIN_X, y - 12);
      current.ctx.lineTo(PAGE_W - MARGIN_X, y - 12);
      current.ctx.stroke();
      y += 4;
      continue;
    }

    if (block.type === 'h3') {
      const headingLines = wrapPlainText(
        current.ctx,
        block.text.replace(/\*\*/g, ''),
        CONTENT_W,
        `700 12.5px ${displayFont}`,
      );
      ensureSpace(headingLines.length * 20 + 28);
      y += 4;
      for (const hLine of headingLines) {
        current.ctx.font = `700 12.5px ${displayFont}`;
        current.ctx.fillStyle = COLORS.navy;
        current.ctx.fillText(hLine, MARGIN_X, y);
        y += 19;
      }
      y += 4;
      continue;
    }

    if (block.type === 'ul' || block.type === 'ol') {
      for (let idx = 0; idx < block.items.length; idx += 1) {
        const indent = 22;
        const wrapped = wrapRuns(
          current.ctx,
          parseInlineRuns(block.items[idx]),
          CONTENT_W - indent,
          bodySize,
          bodyFont,
        );
        if (wrapped.length === 0) continue;
        ensureSpace(Math.min(wrapped.length, 2) * bodyLineH + 6);

        if (block.type === 'ul') {
          current.ctx.fillStyle = COLORS.lagoon;
          current.ctx.beginPath();
          current.ctx.arc(MARGIN_X + 7, y - 4.5, 2.5, 0, Math.PI * 2);
          current.ctx.fill();
        } else {
          current.ctx.font = '700 11.5px "DM Sans", system-ui, sans-serif';
          current.ctx.fillStyle = COLORS.teal;
          current.ctx.fillText(`${idx + 1}.`, MARGIN_X + 1, y);
        }

        for (const wLine of wrapped) {
          ensureSpace(bodyLineH);
          drawStyledLine(current.ctx, wLine, MARGIN_X + indent, y, bodySize, bodyFont);
          y += bodyLineH;
        }
        y += 5;
      }
      y += 6;
      continue;
    }

    const wrapped = wrapRuns(
      current.ctx,
      parseInlineRuns(block.text),
      CONTENT_W,
      bodySize,
      bodyFont,
    );
    for (const wLine of wrapped) {
      ensureSpace(bodyLineH);
      drawStyledLine(current.ctx, wLine, MARGIN_X, y, bodySize, bodyFont);
      y += bodyLineH;
    }
    y += 10;
  }

  // --- Key Points section ---
  if (payload.keyPoints && payload.keyPoints.length > 0) {
    y += 12;
    drawSectionHeading('Key Points');

    for (let idx = 0; idx < payload.keyPoints.length; idx += 1) {
      const badgeSize = 20;
      const gap = 12;
      const textX = MARGIN_X + badgeSize + gap;
      const wrapped = wrapRuns(
        current.ctx,
        parseInlineRuns(payload.keyPoints[idx]),
        CONTENT_W - badgeSize - gap,
        bodySize,
        bodyFont,
      );
      if (wrapped.length === 0) continue;

      const blockHeight = Math.max(badgeSize + 4, wrapped.length * bodyLineH + 6);
      ensureSpace(Math.min(blockHeight, bodyLineH * 3 + 10));

      // Numbered badge matching the web UI
      drawRoundedRect(current.ctx, MARGIN_X, y - 14, badgeSize, badgeSize, 5);
      current.ctx.fillStyle = '#EAF4FC';
      current.ctx.fill();
      current.ctx.strokeStyle = '#CFE2EC';
      current.ctx.lineWidth = 0.85;
      current.ctx.stroke();

      current.ctx.font = '700 10.5px "DM Sans", system-ui, sans-serif';
      current.ctx.fillStyle = COLORS.teal;
      current.ctx.textAlign = 'center';
      current.ctx.fillText(String(idx + 1), MARGIN_X + badgeSize / 2, y - 0.5);
      current.ctx.textAlign = 'left';

      for (const wLine of wrapped) {
        ensureSpace(bodyLineH);
        drawStyledLine(current.ctx, wLine, textX, y, bodySize, bodyFont);
        y += bodyLineH;
      }
      y += 9;
    }
  }

  // --- Footers & PDF assembly ---
  const totalPages = pages.length;
  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  for (let p = 0; p < totalPages; p += 1) {
    const { canvas, ctx } = pages[p];
    ctx.strokeStyle = COLORS.divider;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(MARGIN_X, PAGE_H - 42);
    ctx.lineTo(PAGE_W - MARGIN_X, PAGE_H - 42);
    ctx.stroke();

    ctx.font = '500 9.5px "DM Sans", system-ui, sans-serif';
    ctx.fillStyle = COLORS.muted;
    ctx.fillText('Generated by LectureMind · AI-Powered Multilingual Revision System', MARGIN_X, PAGE_H - 25);

    ctx.textAlign = 'right';
    ctx.fillText(`Page ${p + 1} of ${totalPages}`, PAGE_W - MARGIN_X, PAGE_H - 25);
    ctx.textAlign = 'left';

    if (p > 0) pdf.addPage('a4', 'portrait');
    const imgData = canvas.toDataURL('image/png');
    pdf.addImage(imgData, 'PNG', 0, 0, 210, 297, undefined, 'FAST');
  }

  const filename = buildSummaryPdfFilename(payload.title, payload.activeLanguage);
  pdf.save(filename);
  return filename;
}
