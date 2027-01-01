export const PLAIN_TEXT_EXTS = [
  'txt',
  'md',
  'markdown',
  'csv',
  'tsv',
  'json',
  'xml',
  'log',
  'yaml',
  'yml',
] as const;

export const MARKUP_EXTS = ['html', 'htm', 'rtf'] as const;

export const OFFICE_ZIP_EXTS = ['docx', 'pptx', 'odt', 'odp', 'xlsx'] as const;

export const DOCUMENT_EXTS = [
  'pdf',
  'doc',
  ...OFFICE_ZIP_EXTS,
  ...MARKUP_EXTS,
  ...PLAIN_TEXT_EXTS,
] as const;

export const IMAGE_EXTS = [
  'png',
  'jpg',
  'jpeg',
  'webp',
  'gif',
  'bmp',
  'tif',
  'tiff',
  'heic',
  'heif',
] as const;

export const AUDIO_EXTS = [
  'mp3',
  'wav',
  'm4a',
  'ogg',
  'oga',
  'opus',
  'aac',
  'flac',
  'webm',
  'weba',
  'aiff',
  'aif',
  'mp4',
  'mpeg',
  'mpga',
  'amr',
  '3gp',
] as const;

export const IMAGE_MIME_MAP: Record<string, string> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  gif: 'image/gif',
  bmp: 'image/bmp',
  tif: 'image/tiff',
  tiff: 'image/tiff',
  heic: 'image/heic',
  heif: 'image/heif',
};

export const AUDIO_MIME_MAP: Record<string, string> = {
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

export const DOCUMENT_EXT_SET = new Set<string>(DOCUMENT_EXTS);
export const PLAIN_TEXT_EXT_SET = new Set<string>(PLAIN_TEXT_EXTS);
export const IMAGE_EXT_SET = new Set<string>(IMAGE_EXTS);
export const AUDIO_EXT_SET = new Set<string>(AUDIO_EXTS);

export const LECTURE_ACCEPT_ATTR = [
  ...DOCUMENT_EXTS.map((ext) => `.${ext}`),
  ...IMAGE_EXTS.map((ext) => `.${ext}`),
  'image/*',
  ...AUDIO_EXTS.map((ext) => `.${ext}`),
  'audio/*',
].join(',');

export const AUDIO_ACCEPT_ATTR = [
  ...AUDIO_EXTS.map((ext) => `.${ext}`),
  'audio/*',
].join(',');

export const SUPPORTED_UPLOAD_LABEL =
  'PDF, Word, PowerPoint, Excel, Notes, Images (max 25 MB) · Audio (max 50 MB)';

export function getFileExtension(filename: string): string {
  const clean = filename.trim();
  const dot = clean.lastIndexOf('.');
  if (dot <= 0 || dot === clean.length - 1) return '';
  return clean.slice(dot + 1).toLowerCase();
}

export function isImageFile(filename: string, mimeType?: string): boolean {
  const ext = getFileExtension(filename);
  const type = (mimeType || '').toLowerCase();
  if (type === 'image/svg+xml') return false;
  return IMAGE_EXT_SET.has(ext) || type.startsWith('image/');
}

export function isAudioFile(filename: string, mimeType?: string): boolean {
  const ext = getFileExtension(filename);
  const type = (mimeType || '').toLowerCase();
  return AUDIO_EXT_SET.has(ext) || type.startsWith('audio/');
}

export function isSupportedDocumentExt(ext: string): boolean {
  return DOCUMENT_EXT_SET.has(ext.toLowerCase().replace(/^\./, ''));
}

export function isPlainTextExt(ext: string): boolean {
  return PLAIN_TEXT_EXT_SET.has(ext.toLowerCase().replace(/^\./, ''));
}
