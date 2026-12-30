/**
 * Pure, dependency-free formatter that repairs flattened Markdown summaries
 * (commonly emitted for continuous audio transcripts where Gemini puts `##`
 * headings and `- ` bullets onto a single line without real newlines).
 */

function isBulletContinuation(afterDash: string): boolean {
  const trimmed = afterDash.trim();
  if (trimmed.length < 3) return false;
  // Avoid splitting simple arithmetic like `10 - 5` or `x - y`
  if (/^\d+(\.\d+)?(\s|$)/.test(trimmed) && trimmed.length < 18) return false;
  return true;
}

function splitInlineDashes(line: string, forceIfLong: boolean): string[] {
  const parts = line.split(/[ \t]+-[ \t]+/);
  if (parts.length <= 1) return [line];

  const hasMultipleDashes = parts.length >= 3;
  const result: string[] = [];
  let buffer = parts[0];

  for (let i = 1; i < parts.length; i += 1) {
    const next = parts[i];
    const prevTrimmed = buffer.trimEnd();
    const prevEndsBoundary = /[.!?।:)]$/.test(prevTrimmed);
    const prevIsHeading = /^#{1,4}[ \t]+/.test(prevTrimmed);

    const shouldSplit =
      isBulletContinuation(next) &&
      ((prevIsHeading && (hasMultipleDashes || next.trim().length >= 28 || prevTrimmed.length + next.length > 90)) ||
        hasMultipleDashes ||
        (prevEndsBoundary && (next.trim().length >= 16 || forceIfLong)));

    if (shouldSplit) {
      result.push(buffer.trim());
      buffer = `- ${next.trim()}`;
    } else {
      buffer = `${buffer} - ${next}`;
    }
  }

  if (buffer.trim()) {
    result.push(buffer.trim());
  }
  return result;
}

function splitInlineNumberedList(line: string): string[] {
  // Only split when a line clearly contains `1. ... 2. ...` sequentially
  if (!/(?:^|\s)1\.\s+\S/.test(line) || !/\s2\.\s+\S/.test(line)) {
    return [line];
  }
  const withBreaks = line.replace(
    /((?:^#{1,4}[ \t]+[^\n]+?|[.!?।:)]))[ \t]+(\d{1,2}\.[ \t]+(?=\S))/g,
    '$1\n$2',
  );
  // Also catch heading directly followed by `1. ` without punctuation
  const afterHeading = withBreaks.replace(/^(#{1,4}[ \t]+[^0-9\n]{3,80}?)[ \t]+(1\.[ \t]+)/, '$1\n\n$2');
  return afterHeading.split('\n').map((s) => s.trim()).filter(Boolean);
}

function splitOverlongHeading(line: string): string[] {
  const match = line.match(/^(#{1,4})[ \t]+(.+)$/);
  if (!match) return [line];
  const hashes = match[1];
  const rest = match[2].trim();
  if (rest.length <= 120) return [line];

  // Prefer splitting right after a closing paren or colon or first sentence end
  const boundaryMatch = rest.match(/^(.{6,95}?(?:[.!?।]|\)|:))[ \t]+(.{20,})$/);
  if (boundaryMatch) {
    const heading = boundaryMatch[1].replace(/:$/, '').trim();
    const body = boundaryMatch[2].trim();
    return [`${hashes} ${heading}`, '', body];
  }
  // Last resort: render overly long flattened heading text as body paragraph
  return [rest];
}

export function normalizeSummaryMarkdown(text?: string): string {
  if (!text) return '';

  // 1. Convert escaped literal newline sequences and normalize CRLF
  let normalized = String(text)
    .replace(/\\r\\n/g, '\n')
    .replace(/\\n/g, '\n')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n');

  // 2. Put inline Markdown headings (##, ###, ####) on their own paragraph lines
  // Avoid breaking `C#`, `F#`, or `#1` by requiring whitespace before `#{2,4} `
  normalized = normalized.replace(/([^\n#])[ \t]+(#{2,4}[ \t]+)/g, '$1\n\n$2');

  // 3. Convert inline Unicode bullets (` • `) into Markdown bullet lines
  normalized = normalized.replace(/[ \t]+•[ \t]+/g, '\n- ');

  // 4. Process each line to split inline `- ` bullets, inline numbered lists, and overlong headings
  const rawLines = normalized.split('\n');
  const out: string[] = [];

  for (const rawLine of rawLines) {
    const trimmed = rawLine.trim();
    if (!trimmed) {
      if (out.length > 0 && out[out.length - 1] !== '') {
        out.push('');
      }
      continue;
    }

    const isHeading = /^#{1,4}[ \t]+/.test(trimmed);
    const dashSplit = splitInlineDashes(trimmed, isHeading || trimmed.length > 140);

    for (const part of dashSplit) {
      const numberedSplit = splitInlineNumberedList(part);
      for (const seg of numberedSplit) {
        const safeParts = splitOverlongHeading(seg);
        for (const s of safeParts) {
          if (s === '') {
            if (out.length > 0 && out[out.length - 1] !== '') out.push('');
            continue;
          }
          // Add clean blank line before every section heading for consistent structure
          if (/^#{1,4}[ \t]+/.test(s) && out.length > 0 && out[out.length - 1] !== '') {
            out.push('');
          }
          out.push(s);
          // Add blank line after a heading line if followed by content
          if (/^#{1,4}[ \t]+/.test(s)) {
            out.push('');
          }
        }
      }
    }
  }

  return out.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}
